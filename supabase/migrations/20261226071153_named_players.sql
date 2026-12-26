-- A name selects one shared room. The device ID only deduplicates its queued moves.
create table tomori.players (
  name text primary key check (char_length(name) between 1 and 20 and name !~ '[[:cntrl:]]'),
  room_id uuid not null unique default gen_random_uuid()
);
create table tomori.device_sync (
  room_id uuid not null references tomori.players(room_id) on delete cascade,
  device uuid not null,
  ack bigint not null check (ack > 0),
  accepted boolean not null,
  primary key (room_id, device)
);

with first_player as (
  insert into tomori.players(name) values ('ともり') returning room_id
)
insert into tomori.rooms(save_key) select room_id from first_player;

alter table tomori.players enable row level security;
alter table tomori.device_sync enable row level security;
grant select, insert on tomori.players to anon;
grant select, insert, update on tomori.device_sync to anon;

create policy selected_name on tomori.players for all to anon
  using (name = (select current_setting('tomori.player', true)));
create policy selected_device on tomori.device_sync for all to anon
  using (room_id = nullif((select current_setting('tomori.save_key', true)), '')::uuid
     and device = nullif((select current_setting('tomori.device', true)), '')::uuid);

-- Place current_setting directly inside the subquery for the RLS advisor.
alter policy current_room on tomori.rooms
  using (save_key = nullif((select current_setting('tomori.save_key', true)), '')::uuid)
  with check (save_key = nullif((select current_setting('tomori.save_key', true)), '')::uuid);

create function public.tomori_sync(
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
