-- Start the clock for existing and new rooms without retroactive changes.
alter table tomori.rooms add column care_at timestamptz not null default now();

create or replace function public.tomori_play(
  p_key uuid, p_revision bigint default 0, p_action text default 'read',
  p_item text default null, p_target text default null
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  room tomori.rooms%rowtype;
  prices constant jsonb := '{"bear":5,"flan":3,"star":2,"duck":4,"plane":6,"donut":3,"rocket":6,"cake":5,
    "sofa":10,"plant":5,"books":10,"piano":15,"blocks":5,"balls":10,"house":15,"tent":15,
    "bench":8,"futon":10,"chest":8,"cushion":5,"school":5,"pilot":8,"royal":10,"space":10}';
  decor constant text[] := array['sofa','plant','books','piano','blocks','balls','house','tent','bench','futon','chest','cushion'];
  clothes constant text[] := array['school','pilot','royal','space'];
  people constant text[] := array['purin','tomori','muffin'];
  reusable boolean := p_item = any(decor || clothes);
  who text;
  food boolean := p_item in ('flan','cake','donut');
  cost integer := (prices ->> p_item)::integer;
  qty integer;
  old_slot text;
  received integer;
  elapsed_hours integer;
begin
  if p_key is null then raise exception 'Missing save key'; end if;
  perform set_config('tomori.save_key', p_key::text, true);
  insert into tomori.rooms (save_key) values (p_key) on conflict do nothing;
  select * into strict room from tomori.rooms where save_key = p_key for update;

  -- Project whole hours on reads, and persist the new anchor only with a move.
  -- Frequent reads from multiple tablets neither write nor lose partial hours.
  elapsed_hours := floor(extract(epoch from (now() - room.care_at)) / 3600);
  if elapsed_hours > 0 then
    foreach who in array people loop
      room.care := jsonb_set(room.care, array[who], jsonb_build_object(
        'hunger', least(100, coalesce((room.care -> who ->> 'hunger')::int, 40) + elapsed_hours * 2),
        'happiness', greatest(0, coalesce((room.care -> who ->> 'happiness')::int, 60) - elapsed_hours)));
    end loop;
    room.care_at := room.care_at + elapsed_hours * interval '1 hour';
  end if;

  -- An already committed request may be retried after losing the response.
  if p_action = 'read' or p_revision <= room.revision then
    return to_jsonb(room) - 'save_key';
  end if;
  if p_revision is distinct from room.revision + 1 or
     (cost is null and (p_action is distinct from 'dress' or p_item is distinct from 'usual')) then
    raise exception 'Invalid move';
  end if;
  qty := coalesce((room.bag ->> p_item)::integer, 0);
  case p_action
    when 'earn' then
      if reusable then raise exception 'Invalid prize'; end if;
      foreach who in array people loop
        room.care := jsonb_set(room.care, array[who], jsonb_build_object(
          'hunger', least(100, coalesce((room.care -> who ->> 'hunger')::int, 40) + 10),
          'happiness', greatest(0, coalesce((room.care -> who ->> 'happiness')::int, 60) - 5)));
      end loop;
      room.coins := room.coins + 1;
      room.bag := jsonb_set(room.bag, array[p_item], to_jsonb(qty + 1));
    when 'buy' then
      if room.coins < cost or (reusable and qty > 0) then
        raise exception 'Unavailable item';
      end if;
      room.coins := room.coins - cost;
      room.bag := jsonb_set(room.bag, array[p_item], to_jsonb(qty + 1));
    when 'give' then
      if qty < 1 or reusable or p_target is null or not (p_target = any(people)) then
        raise exception 'Invalid present';
      end if;
      room.bag := jsonb_set(room.bag, array[p_item], to_jsonb(qty - 1));
      room.care := jsonb_set(room.care, array[p_target], jsonb_build_object(
        'hunger', greatest(0, coalesce((room.care -> p_target ->> 'hunger')::int, 40) - case when food then 50 else 0 end),
        'happiness', least(100, coalesce((room.care -> p_target ->> 'happiness')::int, 60) + case when food then 15 else 35 end)));
      received := coalesce((room.gifts -> p_target ->> 'count')::integer, 0);
      room.gifts := jsonb_set(room.gifts, array[p_target],
        jsonb_build_object('last', p_item, 'count', received + 1));
    when 'dress' then
      if p_target is null or not (p_target = any(people)) then
        raise exception 'Unavailable item';
      elsif p_item = 'usual' then
        room.outfits := room.outfits - p_target;
      elsif qty > 0 and p_item = any(clothes) then
        room.outfits := jsonb_set(room.outfits, array[p_target], to_jsonb(p_item));
      else
        raise exception 'Unavailable item';
      end if;
    when 'place' then
      if qty < 1 or not (p_item = any(decor)) or p_target is null
        or p_target not in ('left','right','frontLeft','frontRight','backA','backB','backC',
          'sideA','sideB','frontA','frontB','frontC','bag') then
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
    outfits = room.outfits, care = room.care, care_at = room.care_at, gifts = room.gifts, furniture = room.furniture
    where save_key = p_key returning * into room;
  return to_jsonb(room) - 'save_key';
end
$$;
revoke execute on function public.tomori_play(uuid,bigint,text,text,text) from public, authenticated;
grant execute on function public.tomori_play(uuid,bigint,text,text,text) to anon;
notify pgrst, 'reload schema';
