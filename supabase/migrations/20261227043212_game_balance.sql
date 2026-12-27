-- Generated from src/room/balance.ts by npm run balance -- --migration
create or replace function tomori.game_balance()
returns jsonb language sql immutable security invoker set search_path = '' as $$
  select '{"prices":{"flan":10,"donut":12,"cake":16,"cookie":11,"waffle":14,"macaron":15,"ice":13,"pancake":18,"apple":12,"melon":16,"banana":11,"berry":12,"peach":15,"pear":12,"persimmon":11,"cherry":14,"rice":13,"milk":11,"juice":12,"shrimp":16,"sushi":20,"egg":11,"carrot":11,"tomato":11,"bear":16,"star":10,"duck":12,"plane":18,"rocket":20,"boat":15,"car":17,"robot":24,"dog":18,"cat":18,"rabbit":17,"squirrel":16,"elephant":21,"giraffe":20,"tanuki":16,"bird":13,"sofa":42,"bench":32,"futon":40,"cushion":20,"berryChair":48,"orangeSeat":38,"bed":62,"daisyMat":26,"kitchen":70,"fridge":48,"teaTable":44,"vanity":55,"tub":60,"tank":45,"plant":24,"tulips":25,"horse":40,"slide":70,"castle":90,"blocks":28,"balls":38,"house":60,"tent":65,"chest":35,"books":36,"piano":75,"radio":34,"tv":58,"easel":36,"scope":52,"train":42,"drums":56,"chef":42,"farmer":36,"fire":52,"doctor":48,"pilot":45,"space":75,"yukata":55,"winter":38,"pajamas":28,"rain":32,"school":30,"fairy":68,"wizard":70,"dino":58,"mermaid":80,"royal":65},"payouts":{"snow":{"coins":1,"item":"star"},"snowBuild":{"coins":2,"item":"star"},"pudding":{"coins":3,"item":"flan"},"delivery":{"coins":3,"item":"plane"},"dance":{"coins":1,"item":"donut"},"doctor":{"coins":2,"item":"bear"},"hide":{"coins":2,"item":"cake"},"bath":{"coins":1,"item":"duck"},"bedtime":{"coins":3,"item":"bear"},"blocks":{"coins":3,"item":"rocket"},"kindergarten":{"coins":2,"item":"duck"},"meal":{"coins":1,"item":"flan"},"shoot":{"coins":4,"item":"rocket"},"study":{"coins":5,"item":"star"},"factoryFree":{"coins":2,"item":"donut"},"factory":{"coins":5,"item":"donut"},"restaurant":{"coins":4,"item":"cake"}},"playCare":{"snow":[4,4],"snowBuild":[6,8],"pudding":[-8,5],"delivery":[5,6],"dance":[8,9],"doctor":[0,6],"hide":[6,7],"bath":[1,4],"bedtime":[0,7],"blocks":[2,5],"kindergarten":[3,6],"meal":[-30,8],"shoot":[3,5],"study":[2,7],"factoryFree":[1,4],"factory":[2,7],"restaurant":[2,7]},"food":["flan","donut","cake","cookie","waffle","macaron","ice","pancake","apple","melon","banana","berry","peach","pear","persimmon","cherry","rice","milk","juice","shrimp","sushi","egg","carrot","tomato"],"furniture":["sofa","bench","futon","cushion","berryChair","orangeSeat","bed","daisyMat","kitchen","fridge","teaTable","vanity","tub","tank","plant","tulips","horse","slide","castle","blocks","balls","house","tent","chest","books","piano","radio","tv","easel","scope","train","drums"],"clothes":["chef","farmer","fire","doctor","pilot","space","yukata","winter","pajamas","rain","school","fairy","wizard","dino","mermaid","royal"]}'::jsonb
$$;
revoke execute on function tomori.game_balance() from public, authenticated;
grant execute on function tomori.game_balance() to anon;

alter table tomori.rooms add column life jsonb not null default '{}';

create or replace function public.tomori_play(
  p_key uuid, p_revision bigint default 0, p_action text default 'read',
  p_item text default null, p_target text default null
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  room tomori.rooms%rowtype;
  balance constant jsonb := tomori.game_balance();
  event text := split_part(p_target, ':', 1);
  partner text := coalesce(nullif(split_part(p_target, ':', 2), ''), case when event = 'meal' then 'purin' else 'both' end);
  payout jsonb := balance -> 'payouts' -> event;
  delta jsonb := balance -> 'playCare' -> event;
  decor constant jsonb := balance -> 'furniture';
  clothes constant jsonb := balance -> 'clothes';
  people constant text[] := array['purin','tomori','muffin'];
  reusable boolean := (decor ? p_item) or (clothes ? p_item);
  who text;
  food boolean := (balance -> 'food') ? p_item;
  cost integer := (balance -> 'prices' ->> p_item)::integer;
  qty integer;
  old_slot text;
  input jsonb;
  work jsonb;
  works jsonb;
  pos integer;
  key_id text;
  area text := 'living';
  locations jsonb;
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
        'happiness', greatest(least(30, coalesce((room.care -> who ->> 'happiness')::int, 60)), coalesce((room.care -> who ->> 'happiness')::int, 60) - elapsed_hours)));
    end loop;
    room.care_at := room.care_at + elapsed_hours * interval '1 hour';
  end if;

  -- An already committed request may be retried after losing the response.
  if p_action = 'read' or p_revision <= room.revision then
    return to_jsonb(room) - 'save_key';
  end if;
  if p_revision is distinct from room.revision + 1 or
     (p_action <> 'life' and cost is null and (p_action is distinct from 'dress' or p_item is distinct from 'usual')) then
    raise exception 'Invalid move';
  end if;
  qty := coalesce((room.bag ->> p_item)::integer, 0);
  case p_action
    when 'earn' then
      -- A missing event is a pre-upgrade offline reward, worth one coin.
      if reusable or (p_target is not null and (payout ->> 'item') is distinct from p_item) then
        raise exception 'Unavailable item';
      end if;
      if partner not in ('purin','muffin','solo','both') then raise exception 'Unavailable item'; end if;
      foreach who in array people loop
        continue when who <> 'tomori' and partner <> 'both' and partner <> who;
        room.care := jsonb_set(room.care, array[who], jsonb_build_object(
          'hunger', least(100, greatest(0, coalesce((room.care -> who ->> 'hunger')::int, 40) + coalesce((delta->>0)::int,0))),
          'happiness', least(100, coalesce((room.care -> who ->> 'happiness')::int, 60) + coalesce((delta->>1)::int,2))));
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
      if p_item in ('flan','cake','donut','ice','macaron','pancake','waffle','cookie') then
        room.life := jsonb_set(room.life,'{looks}',coalesce(room.life->'looks','{}') ||
          jsonb_build_object(p_target,coalesce(room.life->'looks'->p_target,'{}') || '{"dirty":true,"clean":false}'::jsonb));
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
    when 'life' then
      begin
        if length(p_target) > 49000 then raise exception 'Unavailable item'; end if;
        input := p_target::jsonb;
        if input->>'op' is distinct from p_item then raise exception 'Unavailable item'; end if;
        who := input->>'who';
        if p_item in ('look','eat') and (who is null or not who = any(people)) then
          raise exception 'Unavailable item';
        end if;
        works := coalesce(room.life->'works','[]');
        case p_item
          when 'save' then
            work := input->'work';
            if coalesce(work->>'kind','') not in ('flan','sweet','drawing','snow','outfit','layout','photo')
              or coalesce(work->>'id','') = '' or works @> jsonb_build_array(jsonb_build_object('id',work->>'id')) then
              raise exception 'Unavailable item';
            end if;
            if jsonb_typeof(work->'id') is distinct from 'string' or length((work->>'id')) > 80 then
              raise exception 'Unavailable item';
            end if;
            case work->>'kind'
              when 'sweet' then
                if jsonb_typeof(work->'line') is distinct from 'array' or jsonb_array_length(work->'line') not between 1 and 6
                  or exists(select 1 from jsonb_array_elements_text(work->'line') v
                    where v not in ('sponge','donut','cookie','cream','choco','berry','banana','sprinkles','candle',
                      'waffle','pancake','macaron','ice','mint','glaze','cherry','blueberry','star'))
                  then raise exception 'Unavailable item'; end if;
              when 'drawing' then
                if jsonb_typeof(work->'strokes') is distinct from 'array' or exists(
                  select 1 from jsonb_array_elements(work->'strokes') v where coalesce(v->>'color','') !~ '^#[a-fA-F0-9]{3,6}$'
                    or coalesce(v->>'path','') !~ '^[mMlLcCzZ0-9. -]+$') then raise exception 'Unavailable item'; end if;
              when 'flan' then
                if coalesce(work#>>'{dish,color}','') !~ '^[0-3]$' or coalesce(work#>>'{dish,shape}','') !~ '^[0-3]$'
                  or coalesce(work#>>'{dish,extra}','0') !~ '^[0-4]$' then raise exception 'Unavailable item'; end if;
              when 'snow' then
                if jsonb_typeof(work->'size') is distinct from 'number' or (work->>'size')::numeric not between 1 and 53
                  then raise exception 'Unavailable item'; end if;
              else
                if coalesce(work->>'area','') not in ('living','kitchen','bath','bedroom','garden','entrance','studio')
                  or jsonb_typeof(work->'furniture') is distinct from 'object'
                  or jsonb_typeof(work->'outfits') is distinct from 'object'
                  or exists(select 1 from jsonb_each_text(work->'outfits')
                    where key <> all(people) or value is null or not clothes ? value or coalesce((room.bag->>value)::int,0) < 1)
                  or exists(select 1 from jsonb_each_text(work->'furniture')
                    where key not in ('left','right','frontLeft','frontRight','backA','backB','backC',
                      'sideA','sideB','frontA','frontB','frontC')
                    or value is null or not decor ? value or coalesce((room.bag->>value)::int,0) < 1)
                  or exists(select 1 from jsonb_each_text(work->'furniture') group by value having count(*) > 1)
                  then raise exception 'Unavailable item'; end if;
            end case;
            if jsonb_array_length(works) >= 60 then
              select (n-1)::int into pos from jsonb_array_elements(works) with ordinality a(w,n)
                where w->>'favorite' is distinct from 'true' and w->>'id' is distinct from room.life->>'display'
                order by n desc limit 1;
              if pos is null then raise exception 'Unavailable item'; end if;
              works := works - pos;
            end if;
            room.life := jsonb_set(room.life,'{works}',jsonb_build_array(work - 'eaten' - 'favorite') || works);
          when 'restore' then
            select w into work from jsonb_array_elements(works) w where w->>'id' = input->>'id';
            if work is null or work->>'kind' not in ('outfit','layout','photo') then raise exception 'Unavailable item'; end if;
            if work->>'kind' <> 'layout' then room.outfits := work->'outfits'; end if;
            if work->>'kind' <> 'outfit' then
              -- Furniture and clothing are permanent. The owned, validated snapshot can be restored in one revision.
              locations := coalesce(room.life->'rooms','{}') || jsonb_build_object('living',room.furniture);
              for key_id in select jsonb_object_keys(locations) loop
                locations := jsonb_set(locations,array[key_id],coalesce((
                  select jsonb_object_agg(key,value) from jsonb_each_text(locations->key_id)
                    where value not in (select value from jsonb_each_text(work->'furniture'))
                ),'{}'));
              end loop;
              locations := jsonb_set(locations,array[work->>'area'],work->'furniture');
              room.furniture := locations->'living';
              room.life := jsonb_set(room.life,'{rooms}',locations - 'living');
            end if;
          when 'display','favorite','eat' then
            select (n-1)::int,w into pos,work from jsonb_array_elements(works) with ordinality a(w,n)
              where w->>'id' = input->>'id';
            if work is null then raise exception 'Unavailable item'; end if;
            if p_item = 'display' then
              room.life := jsonb_set(room.life,'{display}',case when room.life->>'display' = work->>'id' then '""'::jsonb else work->'id' end);
            elsif p_item = 'favorite' then
              room.life := jsonb_set(room.life,array['works',pos::text,'favorite'],to_jsonb(work->>'favorite' is distinct from 'true'));
            else
              if work->>'kind' not in ('sweet','flan') or work->>'eaten' = 'true' then raise exception 'Unavailable item'; end if;
              room.life := jsonb_set(room.life,array['works',pos::text,'eaten'],'true');
              room.care := jsonb_set(room.care,array[who],jsonb_build_object(
                'hunger', greatest(0,coalesce((room.care->who->>'hunger')::int,40)-50),
                'happiness', least(100,coalesce((room.care->who->>'happiness')::int,60)+20)));
              input := '{"look":{"dirty":true,"clean":false}}';
            end if;
          when 'look' then
            if jsonb_typeof(input->'look') is distinct from 'object' then raise exception 'Unavailable item'; end if;
          when 'deliver' then
            key_id := input->>'furniture';
            if not decor ? key_id or coalesce((room.bag->>key_id)::int,0)<1 or (room.life->'delivered') ? key_id then
              raise exception 'Unavailable item';
            end if;
            room.life := jsonb_set(room.life,'{delivered}',coalesce(room.life->'delivered','{}') || jsonb_build_object(key_id,true));
          when 'open' then
            select m,n-1 into work,pos from jsonb_array_elements(room.life->'inbox') with ordinality x(m,n)
              where m->>'id' = input->>'id';
            if work is null or work->>'opened' = 'true' then raise exception 'Unavailable item'; end if;
            room.life := jsonb_set(room.life,array['inbox',pos::text,'opened'],'true');
            key_id := work->>'item';
            if key_id is not null then
              room.bag := jsonb_set(room.bag,array[key_id],to_jsonb(coalesce((room.bag->>key_id)::int,0)+1));
            end if;
          when 'birthday' then
            key_id := input->>'date';
            if key_id is null or (key_id <> '' and (key_id !~ '^[0-9]{2}-[0-9]{2}$'
              or to_char(('2000-'||key_id)::date,'MM-DD') <> key_id)) then raise exception 'Unavailable item'; end if;
            room.life := jsonb_set(room.life,'{birthday}',to_jsonb(key_id));
          when 'daily' then
            key_id := input->>'date';
            if key_id is distinct from to_char(now() at time zone 'Asia/Tokyo','YYYY-MM-DD')
              or room.life->>'daily' >= key_id then raise exception 'Unavailable item'; end if;
            room.life := jsonb_set(room.life,'{daily}',to_jsonb(key_id));
            key_id := '{"visitor":"rabbit","treasure":"star","chef":"pancake","parcel":"plane","shower":"duck",
              "party":"donut","newYear":"rice","beans":"egg","flowers":"cherry","wish":"star","festival":"melon",
              "costume":"cookie","winter":"bear","birthday":"cake"}'::jsonb ->> (input->>'event');
            if key_id is null then raise exception 'Unavailable item'; end if;
            room.bag := jsonb_set(room.bag,array[key_id],to_jsonb(coalesce((room.bag->>key_id)::int,0)+1));
          when 'seen' then
            key_id := input->>'id';
            if key_id is null or (room.life->'seen') ? key_id then raise exception 'Unavailable item'; end if;
            room.life := jsonb_set(room.life,'{seen}',(jsonb_build_array(key_id) || coalesce(room.life->'seen','[]')) - 60);
          else raise exception 'Unavailable item';
        end case;
        if p_item in ('look','eat') then
          room.life := jsonb_set(room.life,'{looks}',coalesce(room.life->'looks','{}') ||
            jsonb_build_object(who,coalesce(room.life->'looks'->who,'{}') || (input->'look')));
        end if;
      exception when data_exception then raise exception 'Unavailable item';
      end;
    when 'place' then
      if position(':' in p_target) > 0 then
        area := split_part(p_target, ':', 1);
        p_target := split_part(p_target, ':', 2);
      end if;
      if area not in ('living','kitchen','bath','bedroom','garden','entrance','studio') then raise exception 'Invalid furniture'; end if;
      if qty < 1 or not (decor ? p_item) or p_target is null
        or p_target not in ('left','right','frontLeft','frontRight','backA','backB','backC',
          'sideA','sideB','frontA','frontB','frontC','bag') then
        raise exception 'Invalid furniture';
      end if;
      locations := coalesce(room.life->'rooms','{}') || jsonb_build_object('living',room.furniture);
      for key_id in select jsonb_object_keys(locations) loop
        select key into old_slot from jsonb_each_text(locations->key_id) where value = p_item;
        if old_slot is not null then locations := locations #- array[key_id,old_slot]; end if;
      end loop;
      if p_target <> 'bag' then
        locations := jsonb_set(locations,array[area],coalesce(locations->area,'{}') || jsonb_build_object(p_target,p_item));
      end if;
      room.furniture := locations->'living';
      room.life := jsonb_set(room.life,'{rooms}',locations - 'living');
    else raise exception 'Unknown move';
  end case;

  update tomori.rooms set revision = p_revision, coins = room.coins, bag = room.bag,
    life = room.life, outfits = room.outfits, care = room.care, care_at = room.care_at, gifts = room.gifts, furniture = room.furniture
    where save_key = p_key returning * into room;
  return to_jsonb(room) - 'save_key';
end
$$;
revoke execute on function public.tomori_play(uuid,bigint,text,text,text) from public, authenticated;
grant execute on function public.tomori_play(uuid,bigint,text,text,text) to anon;
notify pgrst, 'reload schema';
