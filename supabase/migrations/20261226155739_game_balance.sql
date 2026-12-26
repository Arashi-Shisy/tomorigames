-- Generated from src/room/balance.ts by npm run balance -- --migration
create or replace function tomori.game_balance()
returns jsonb language sql immutable security invoker set search_path = '' as $$
  select '{"prices":{"flan":10,"donut":12,"cake":16,"cookie":11,"waffle":14,"macaron":15,"ice":13,"pancake":18,"apple":12,"melon":16,"banana":11,"berry":12,"peach":15,"pear":12,"persimmon":11,"cherry":14,"rice":13,"milk":11,"juice":12,"shrimp":16,"sushi":20,"egg":11,"carrot":11,"tomato":11,"bear":16,"star":10,"duck":12,"plane":18,"rocket":20,"boat":15,"car":17,"robot":24,"dog":18,"cat":18,"rabbit":17,"squirrel":16,"elephant":21,"giraffe":20,"tanuki":16,"bird":13,"sofa":42,"bench":32,"futon":40,"cushion":20,"berryChair":48,"orangeSeat":38,"bed":62,"daisyMat":26,"kitchen":70,"fridge":48,"teaTable":44,"vanity":55,"tub":60,"tank":45,"plant":24,"tulips":25,"horse":40,"slide":70,"castle":90,"blocks":28,"balls":38,"house":60,"tent":65,"chest":35,"books":36,"piano":75,"radio":34,"tv":58,"easel":36,"scope":52,"train":42,"drums":56,"chef":42,"farmer":36,"fire":52,"doctor":48,"pilot":45,"space":75,"yukata":55,"winter":38,"pajamas":28,"rain":32,"school":30,"fairy":68,"wizard":70,"dino":58,"mermaid":80,"royal":65},"payouts":{"snow":{"coins":1,"item":"star"},"snowBuild":{"coins":2,"item":"star"},"pudding":{"coins":3,"item":"flan"},"delivery":{"coins":3,"item":"plane"},"dance":{"coins":1,"item":"donut"},"doctor":{"coins":2,"item":"bear"},"hide":{"coins":2,"item":"cake"},"bath":{"coins":1,"item":"duck"},"bedtime":{"coins":3,"item":"bear"},"blocks":{"coins":3,"item":"rocket"},"kindergarten":{"coins":2,"item":"duck"},"meal":{"coins":1,"item":"flan"},"shoot":{"coins":4,"item":"rocket"},"study":{"coins":5,"item":"star"},"factoryFree":{"coins":2,"item":"donut"},"factory":{"coins":5,"item":"donut"},"restaurant":{"coins":4,"item":"cake"}},"food":["flan","donut","cake","cookie","waffle","macaron","ice","pancake","apple","melon","banana","berry","peach","pear","persimmon","cherry","rice","milk","juice","shrimp","sushi","egg","carrot","tomato"],"furniture":["sofa","bench","futon","cushion","berryChair","orangeSeat","bed","daisyMat","kitchen","fridge","teaTable","vanity","tub","tank","plant","tulips","horse","slide","castle","blocks","balls","house","tent","chest","books","piano","radio","tv","easel","scope","train","drums"],"clothes":["chef","farmer","fire","doctor","pilot","space","yukata","winter","pajamas","rain","school","fairy","wizard","dino","mermaid","royal"]}'::jsonb
$$;
revoke execute on function tomori.game_balance() from public, authenticated;
grant execute on function tomori.game_balance() to anon;

create or replace function public.tomori_play(
  p_key uuid, p_revision bigint default 0, p_action text default 'read',
  p_item text default null, p_target text default null
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  room tomori.rooms%rowtype;
  balance constant jsonb := tomori.game_balance();
  payout jsonb := balance -> 'payouts' -> p_target;
  decor constant jsonb := balance -> 'furniture';
  clothes constant jsonb := balance -> 'clothes';
  people constant text[] := array['purin','tomori','muffin'];
  reusable boolean := (decor ? p_item) or (clothes ? p_item);
  who text;
  food boolean := (balance -> 'food') ? p_item;
  cost integer := (balance -> 'prices' ->> p_item)::integer;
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
      -- A missing event is a pre-upgrade offline reward, worth one coin.
      if reusable or (p_target is not null and (payout ->> 'item') is distinct from p_item) then
        raise exception 'Unavailable item';
      end if;
      foreach who in array people loop
        room.care := jsonb_set(room.care, array[who], jsonb_build_object(
          'hunger', least(100, coalesce((room.care -> who ->> 'hunger')::int, 40) + 10),
          'happiness', greatest(0, coalesce((room.care -> who ->> 'happiness')::int, 60) - 5)));
      end loop;
      room.coins := room.coins + coalesce((payout ->> 'coins')::integer, 1);
      room.bag := jsonb_set(room.bag, array[p_item], to_jsonb(qty + 1));
    when 'buy' then
      -- Pre-upgrade clients never sent a quote. Honor their frozen price list
      -- for older tablets and queued purchases during the rollout.
      if p_target is null then
        cost := ('{"bear":5,"flan":3,"star":2,"duck":4,"plane":6,"donut":3,"rocket":6,"cake":5,
    "sofa":10,"plant":5,"books":10,"piano":15,"blocks":5,"balls":10,"house":15,"tent":15,
    "bench":8,"futon":10,"chest":8,"cushion":5,"school":5,"pilot":8,"royal":10,"space":10}'::jsonb ->> p_item)::integer;
      elsif p_target <> cost::text then
        raise exception 'Unavailable item';
      end if;
      if cost is null or room.coins < cost or (reusable and qty > 0) then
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
      elsif qty > 0 and (clothes ? p_item) then
        room.outfits := jsonb_set(room.outfits, array[p_target], to_jsonb(p_item));
      else
        raise exception 'Unavailable item';
      end if;
    when 'place' then
      if qty < 1 or not (decor ? p_item) or p_target is null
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
