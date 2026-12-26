-- The browser keeps a random save key. No player names, accounts or play log.
create schema tomori;
revoke all on schema tomori from public;
grant usage on schema tomori to anon;

create table tomori.rooms (
  save_key uuid primary key,
  revision bigint not null default 0,
  coins integer not null default 10 check (coins >= 0),
  bag jsonb not null default '{"bear":1,"sofa":1,"plant":1}',
  gifts jsonb not null default '{}',
  furniture jsonb not null default '{"left":"sofa","right":"plant"}'
);
alter table tomori.rooms enable row level security;
grant select, insert, update on tomori.rooms to anon;

-- Only the transaction handling this save can see or change its row.
create policy current_room on tomori.rooms for all to anon
  using (save_key = (select nullif(current_setting('tomori.save_key', true), '')::uuid))
  with check (save_key = (select nullif(current_setting('tomori.save_key', true), '')::uuid));

create function public.tomori_play(
  p_key uuid, p_revision bigint default 0, p_action text default 'read',
  p_item text default null, p_target text default null
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  room tomori.rooms%rowtype;
  prices constant jsonb := '{"bear":5,"flan":3,"star":2,"duck":4,"plane":6,"donut":3,"rocket":6,"cake":5,
    "sofa":10,"plant":5,"books":10,"piano":15,"blocks":5,"balls":10,"house":15,"tent":15}';
  decor constant text[] := array['sofa','plant','books','piano','blocks','balls','house','tent'];
  cost integer := (prices ->> p_item)::integer;
  qty integer;
  old_slot text;
  received integer;
begin
  if p_key is null then raise exception 'Missing save key'; end if;
  perform set_config('tomori.save_key', p_key::text, true);
  insert into tomori.rooms (save_key) values (p_key) on conflict do nothing;
  select * into strict room from tomori.rooms where save_key = p_key for update;

  -- An already committed request may be retried after losing the response.
  if p_action = 'read' or p_revision <= room.revision then
    return to_jsonb(room) - 'save_key';
  end if;
  if p_revision is distinct from room.revision + 1 or cost is null then
    raise exception 'Invalid move';
  end if;
  qty := coalesce((room.bag ->> p_item)::integer, 0);
  case p_action
    when 'earn' then
      if p_item = any(decor) then raise exception 'Invalid prize'; end if;
      room.coins := room.coins + 5;
      room.bag := jsonb_set(room.bag, array[p_item], to_jsonb(qty + 1));
    when 'buy' then
      if room.coins < cost or (p_item = any(decor) and qty > 0) then
        raise exception 'Unavailable item';
      end if;
      room.coins := room.coins - cost;
      room.bag := jsonb_set(room.bag, array[p_item], to_jsonb(qty + 1));
    when 'give' then
      if qty < 1 or p_item = any(decor) or p_target is null or p_target not in ('purin','muffin') then
        raise exception 'Invalid present';
      end if;
      room.bag := jsonb_set(room.bag, array[p_item], to_jsonb(qty - 1));
      received := coalesce((room.gifts -> p_target ->> 'count')::integer, 0);
      room.gifts := jsonb_set(room.gifts, array[p_target],
        jsonb_build_object('last', p_item, 'count', received + 1));
    when 'place' then
      if qty < 1 or not (p_item = any(decor)) or p_target is null
        or p_target not in ('left','right','frontLeft','frontRight','bag') then
        raise exception 'Invalid furniture';
      end if;
      select key into old_slot from jsonb_each_text(room.furniture) where value = p_item;
      if old_slot is not null then room.furniture := room.furniture - old_slot; end if;
      if p_target <> 'bag' then
        room.furniture := jsonb_set(room.furniture, array[p_target], to_jsonb(p_item));
      end if;
    else raise exception 'Unknown move';
  end case;

  update tomori.rooms set revision = p_revision, coins = room.coins, bag = room.bag,
    gifts = room.gifts, furniture = room.furniture
    where save_key = p_key returning * into room;
  return to_jsonb(room) - 'save_key';
end
$$;
revoke execute on function public.tomori_play(uuid,bigint,text,text,text) from public, authenticated;
grant execute on function public.tomori_play(uuid,bigint,text,text,text) to anon;
notify pgrst, 'reload schema';
