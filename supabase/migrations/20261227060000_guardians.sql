-- Only an administrator can link a Supabase Auth user to an existing player.
create table tomori.guardians (
  user_id uuid not null references auth.users(id) on delete cascade,
  room_id uuid not null references tomori.players(room_id) on delete cascade,
  primary key(user_id,room_id)
);

create table tomori.mail (
  id uuid primary key default gen_random_uuid(),
  sender uuid not null,
  room_id uuid not null,
  request_id uuid not null,
  due_at timestamptz not null,
  delivered_at timestamptz,
  payload jsonb not null,
  unique(sender,request_id),
  foreign key(sender,room_id) references tomori.guardians(user_id,room_id) on delete cascade
);
create index pending_mail on tomori.mail(room_id,due_at) where delivered_at is null;
alter table tomori.guardians enable row level security;
alter table tomori.mail enable row level security;
revoke all on tomori.guardians, tomori.mail from public, anon, authenticated;

create function public.tomori_parent(
  p_name text default null, p_kind text default 'list', p_text text default '',
  p_who text default 'purin', p_item text default null,
  p_due timestamptz default null, p_request uuid default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  target uuid;
  available jsonb;
  body text := btrim(coalesce(p_text,''));
  balance jsonb := tomori.game_balance();
begin
  if actor is null then raise exception 'Forbidden' using errcode = '42501'; end if;
  if p_kind = 'list' then
    select jsonb_agg(p.name order by p.name) into available
    from tomori.guardians g join tomori.players p using (room_id) where g.user_id = actor;
    return coalesce(available,'[]');
  end if;
  select p.room_id into target from tomori.guardians g join tomori.players p using (room_id)
    where p.name = p_name and g.user_id = actor;
  if not found then raise exception 'Forbidden' using errcode = '42501'; end if;
  if p_request is null or p_kind is null or p_kind not in ('letter','speech','gift','party','treasure','birthday')
     or p_who is null or p_who not in ('purin','muffin')
     or char_length(body) > 200 or (p_kind in ('letter','speech') and body = '')
     or (p_kind = 'speech' and char_length(body) > 60)
     or (p_kind in ('gift','treasure') and (p_item is null or not (balance->'prices' ? p_item)
        or balance->'furniture' ? p_item or balance->'clothes' ? p_item))
     or p_due > now() + interval '2 years' then raise exception 'Invalid mail'; end if;
  insert into tomori.mail(sender,room_id,request_id,due_at,payload)
    values (actor,target,p_request,coalesce(p_due,now()),jsonb_build_object(
      'kind',p_kind,'who',p_who,'text',body,'item',case when p_kind in ('gift','treasure') then p_item end))
    on conflict (sender,request_id) do nothing;
  return jsonb_build_object('sent',true);
end
$$;
revoke all on function public.tomori_parent(text,text,text,text,text,timestamptz,uuid) from public, anon;
grant execute on function public.tomori_parent(text,text,text,text,text,timestamptz,uuid) to authenticated;

-- Called after tomori_play has locked the room. No email, Auth ID or future message leaves this schema.
create function tomori.receive_due(target uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  arrivals jsonb;
  previous jsonb;
begin
  if not exists(select 1 from tomori.players where room_id = target
    and name = current_setting('tomori.player',true))
    or target::text is distinct from current_setting('tomori.save_key',true)
    then raise exception 'Forbidden' using errcode = '42501'; end if;
  with delivered as (
    update tomori.mail set delivered_at = now()
      where room_id = target and due_at <= now() and delivered_at is null
      returning payload,id,due_at
  )
  select jsonb_agg(payload || jsonb_build_object('id',id) order by due_at desc,id)
    into arrivals from delivered;
  if arrivals is null then return false; end if;
  select jsonb_agg(m order by n) into previous
    from tomori.rooms r, jsonb_array_elements(r.life->'inbox') with ordinality x(m,n)
    where r.save_key = target and (n <= 40 or m->>'opened' is distinct from 'true');
  update tomori.rooms set revision = revision + 1,
    life = jsonb_set(life,'{inbox}',arrivals || coalesce(previous,'[]'))
    where save_key = target;
  return true;
end
$$;
revoke all on function tomori.receive_due(uuid) from public, authenticated;
grant execute on function tomori.receive_due(uuid) to anon;

create or replace function public.tomori_sync(
  p_name text, p_device uuid, p_seq bigint default 0, p_action text default 'read',
  p_item text default null, p_target text default null
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  player_name text := btrim(normalize(p_name, NFKC));
  room_key uuid;
  state jsonb;
  last_seq bigint;
  ok boolean;
begin
  if p_device is null or player_name is null or char_length(player_name) not between 1 and 20
      or player_name ~ '[[:cntrl:]]' then
    raise exception 'Invalid player';
  end if;
  perform set_config('tomori.player', player_name, true);
  perform set_config('tomori.device', p_device::text, true);
  select room_id into room_key from tomori.players where name = player_name;
  if not found then
    insert into tomori.players(name) values (player_name) on conflict (name) do nothing;
    select room_id into strict room_key from tomori.players where name = player_name;
  end if;

  -- tomori_play locks this room until commit, serializing all tablets.
  state := public.tomori_play(room_key);
  if tomori.receive_due(room_key) then
    state := public.tomori_play(room_key);
  end if;
  select ack, accepted into last_seq, ok from tomori.device_sync
    where room_id = room_key and device = p_device;
  last_seq := coalesce(last_seq, 0);

  if p_action <> 'read' and p_seq = last_seq + 1 then
    ok := true;
    begin
      state := public.tomori_play(room_key, (state ->> 'revision')::bigint + 1, p_action, p_item, p_target);
    exception when raise_exception then
      -- Another tablet may already have used the last item or spent the coins.
      -- Acknowledge a rejected move so it cannot block subsequent rewards.
      if sqlerrm not in ('Unavailable item','Invalid present','Invalid furniture') then raise; end if;
      ok := false;
    end;
    last_seq := p_seq;
    insert into tomori.device_sync (room_id, device, ack, accepted)
      values (room_key, p_device, last_seq, ok)
      on conflict (room_id, device) do update set ack = excluded.ack, accepted = excluded.accepted;
  end if;
  return jsonb_build_object('room', state, 'ack', last_seq, 'accepted', coalesce(ok, true));
end
$$;

revoke execute on function public.tomori_sync(text,uuid,bigint,text,text,text) from public, authenticated;
grant execute on function public.tomori_sync(text,uuid,bigint,text,text,text) to anon;
notify pgrst, 'reload schema';
