-- Add optional life.investments. No table backfill, reset or permissions changes.
-- Match investments.ts: five residents' interests, one copy available per treasure.
create or replace function tomori.treasure_price(r bigint, id text)
returns integer language sql immutable security invoker set search_path = '' as $$
  select case id when 'jewel' then 100 when 'painting' then 150 when 'crown' then 200 end - 40
    + 20 * count(*) filter (where substr(preference, (r % 7)::integer+1,1)=left(id,1))::integer
  from unnest(array['cjppccj','jpjccpj','pjpjjcc','cjpcjpp','cpjcpjc']) preference
$$;
revoke execute on function tomori.treasure_price(bigint,text) from public, authenticated;
grant execute on function tomori.treasure_price(bigint,text) to anon;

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
  household constant text[] := people || array['elephant','zebra','koala'];
  reusable boolean := (decor ? p_item) or (clothes ? p_item);
  who text;
  food boolean := (balance -> 'food') ? p_item;
  base text := case when p_action in ('place','ship') then split_part(p_item,'#',1) else p_item end;
  cost integer := (balance -> 'prices' ->> base)::integer;
  owned jsonb;
  copies jsonb;
  ids jsonb;
  acquired text;
  piece text;
  serial_no integer;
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
  pot text;
  ingredient text;
  stock text;
  supplies jsonb;
  needed jsonb;
  units int;
  total int := 0;
  work_id text;
  stall jsonb;
  shelf text;
  seed text;
  crop jsonb;
  crops jsonb;
  watered integer;
  action_at bigint;
  econ jsonb;
  investment jsonb; vending jsonb; holding jsonb; market_round bigint; collected_through bigint; accrued integer;
  buyer text; mode text;
  build_count int := 1;
  project jsonb; req jsonb; required_count int;
  selected_pieces text[]; selected_piece text;
  buyer_list constant text[] := array['purin','muffin','elephant','zebra','koala'];
  equip_prices constant jsonb := '{"tools":100,"bench":250,"machine":300,"store":500}';
  projects constant jsonb := '{"picnic":{"price":400,"goods":{"bench":2}},"splash":{"price":800,"goods":{"pool":1,"bench":2}},"aquarium":{"price":1500,"goods":{"tank":3,"bench":2}}}';
begin
  if p_key is null then raise exception 'Missing save key'; end if;
  perform set_config('tomori.save_key', p_key::text, true);
  insert into tomori.rooms (save_key) values (p_key) on conflict do nothing;
  select * into strict room from tomori.rooms where save_key = p_key for update;

  -- Project whole hours on reads, and persist the new anchor only with a move.
  -- Frequent reads from multiple tablets neither write nor lose partial hours.
  elapsed_hours := floor(extract(epoch from (now() - room.care_at)) / 3600);
  if elapsed_hours > 0 then
    foreach who in array household loop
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
  -- Expand the catalog counts to individual keys for placement, gardening and photos.
  copies := coalesce(room.life->'copies','{}');
  owned := room.bag;
  for key_id, ids in select key,value from jsonb_each(copies) loop
    owned := owned - key_id;
    for piece in select jsonb_array_elements_text(ids) loop
      owned := jsonb_set(owned,array[piece],'1');
    end loop;
  end loop;
  econ := room.life->'economy';
  qty := coalesce((room.bag ->> base)::integer, 0);
  case p_action
    when 'earn','ship' then
      if p_action = 'ship' then
        buyer := nullif(split_part(p_target,':',3),''); mode := nullif(split_part(p_target,':',4),'');
        if econ is not null then
          if buyer is null or not buyer=any(buyer_list) or mode not in ('order','shop') or mode is null
            or (decor ? base and coalesce(econ->'owned'->buyer,'[]') ? base)
            or (mode='order' and (econ->'orders'->buyer->>'accepted' is distinct from 'true' or econ->'orders'->buyer->>'item' is distinct from base))
            or (mode='shop' and (econ->'visits'->>buyer is distinct from base or not exists(select 1 from jsonb_each_text(room.life->'stall') where value=p_item))) then raise exception 'Unavailable item'; end if;
        elsif buyer is not null or mode is not null then raise exception 'Unavailable item'; end if;
        if position(':' in p_target) > 0 then
          work_id := nullif(split_part(p_target,':',2),'');
          if work_id is not null and not exists(select 1 from jsonb_array_elements(room.life->'works') w
            where w->>'stock'=p_item and w->>'id'=work_id and w->>'eaten' is distinct from 'true')
            then raise exception 'Unavailable item'; end if;
          p_target := split_part(p_target,':',1);
        end if;
        if qty < 1 or coalesce((owned->>p_item)::int,0) < 1 or p_target is distinct from cost::text or room.life->'crops' ? p_item
          or exists(select 1 from jsonb_each_text(room.outfits) where value = p_item)
          or exists(select 1 from jsonb_each_text(room.furniture) where value = p_item)
          or exists(select 1 from jsonb_each(room.life->'rooms') r, lateral jsonb_each_text(r.value) f
                    where f.value = p_item) then raise exception 'Unavailable item'; end if;
        if econ is not null then
          if mode='order' then econ := jsonb_set(econ,'{orders}',(econ->'orders')-buyer); else econ := jsonb_set(econ,'{visits}',(econ->'visits')-buyer); end if;
          if decor ? base then
            econ := jsonb_set(econ,array['owned',buyer],coalesce(econ->'owned'->buyer,'[]')||jsonb_build_array(base));
            if econ->'orders'->buyer->>'item'=base then econ := jsonb_set(econ,'{orders}',(econ->'orders')-buyer); end if;
            if econ->'visits'->>buyer=base then econ := jsonb_set(econ,'{visits}',(econ->'visits')-buyer); end if;
          end if;
          room.life := jsonb_set(room.life,'{economy}',econ);
        end if;
        room.coins := room.coins + cost;
        room.bag := jsonb_set(room.bag, array[base], to_jsonb(qty - 1));
        if copies ? base then
          ids := (copies->base) - p_item;
          copies := case when ids = '[]' or ids = jsonb_build_array(base) then copies - base
                         else jsonb_set(copies,array[base],ids) end;
          room.life := jsonb_set(room.life,'{copies}',copies);
        end if;
        room.life := room.life #- array['paints',p_item];
        delta := balance->'playCare'->'delivery';
        partner := 'both';
      else
        -- A missing event is a pre-upgrade offline reward, worth one coin.
        if reusable or (balance->'seeds' ? p_item) or (p_target is not null and (payout ->> 'item') is distinct from p_item) then
          raise exception 'Unavailable item';
        end if;
        if partner not in ('purin','muffin','solo','both') then raise exception 'Unavailable item'; end if;
        if econ is not null then room.life := jsonb_set(room.life,'{economy,play}',to_jsonb(coalesce((econ->>'play')::int,0)+1)); end if;
        room.coins := room.coins + coalesce((payout ->> 'coins')::integer, 1);
        -- Missing suffixes belong to earlier clients with a guaranteed item.
        if split_part(p_target, ':', 3) is distinct from 'coins' then
          room.bag := jsonb_set(room.bag, array[p_item], to_jsonb(qty + 1));
        end if;
      end if;
      foreach who in array people loop
        continue when who <> 'tomori' and partner <> 'both' and partner <> who;
        room.care := jsonb_set(room.care, array[who], jsonb_build_object(
          'hunger', least(100, greatest(0, coalesce((room.care -> who ->> 'hunger')::int, 40) + coalesce((delta->>0)::int,0))),
          'happiness', least(100, coalesce((room.care -> who ->> 'happiness')::int, 60) + coalesce((delta->>1)::int,2))));
      end loop;
      if p_action='ship' and buyer is not null and balance->'food' ? base then
        room.care := jsonb_set(room.care,array[buyer],jsonb_build_object('hunger',greatest(0,coalesce((room.care->buyer->>'hunger')::int,40)-50),'happiness',least(100,coalesce((room.care->buyer->>'happiness')::int,60)+15)));
      end if;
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
      if cost is null or room.coins < cost or ((clothes ? p_item or (p_target is null and reusable)) and qty > 0) then
        raise exception 'Unavailable item';
      end if;
      if decor ? p_item then acquired := p_item; end if;
      room.coins := room.coins - cost;
      room.bag := jsonb_set(room.bag, array[p_item], to_jsonb(qty + 1));
    when 'give' then
      if qty < 1 or reusable or (balance->'seeds' ? p_item) or p_target is null or not (p_target = any(household)) then
        raise exception 'Invalid present';
      end if;
      if p_target in ('purin','muffin') and p_item in ('flan','cake','donut','ice','macaron','pancake','waffle','cookie') then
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
        if p_item in ('look','eat') and (who is null or not who = any(household)) then
          raise exception 'Unavailable item';
        end if;
        works := coalesce(room.life->'works','[]');
        supplies := coalesce(room.life->'materials','{}');
        if p_item = 'produce' then
          case input#>>'{work,kind}'
            when 'flan' then needed := '["egg","milk","sugar"]';
            when 'sweet' then needed := jsonb_build_array('box') || (input#>'{work,line}');
            else raise exception 'Unavailable item';
          end case;
        elsif p_item = 'build' then
          build_count := coalesce((input->>'quantity')::int,1);
          if build_count not in (1,2) or (input ? 'quantity' and input->'quantity' is distinct from to_jsonb(build_count)) or (build_count=2 and econ#>>'{equipment,bench}' is distinct from 'true') then raise exception 'Unavailable item'; end if;
          needed := to_jsonb(string_to_array(replace(input->>'board','.',''),null));
          if build_count=2 then needed := needed || needed; end if;
        end if;
        if p_item in ('produce','build') then
          if jsonb_typeof(needed) is distinct from 'array' then raise exception 'Unavailable item'; end if;
          for ingredient in select jsonb_array_elements_text(needed) loop
            continue when ingredient is null;
            qty := coalesce((supplies->>ingredient)::int,0);
            if qty < 1 then raise exception 'Unavailable item'; end if;
            supplies := jsonb_set(supplies,array[ingredient],to_jsonb(qty-1));
          end loop;
          room.life := jsonb_set(room.life,'{materials}',supplies);
        end if;
        case p_item
          when 'vendingInstall','vendingCollect','treasureBuy','treasureSell' then
            if econ is null then raise exception 'Unavailable item'; end if;
            market_round := greatest(0,floor(extract(epoch from room.care_at)/3600)::bigint)
              + coalesce((econ->>'play')::bigint,0)/3;
            investment := coalesce(room.life->'investments','{}');
            vending := investment->'vending';
            if p_item='vendingInstall' then
              if vending is not null or input->'price' is distinct from '500'::jsonb or room.coins<500 then
                raise exception 'Unavailable item';
              end if;
              room.coins := room.coins-500;
              investment := jsonb_set(investment,'{vending}',jsonb_build_object('through',market_round,'earned',0));
            elsif p_item='vendingCollect' then
              if vending is null then raise exception 'Unavailable item'; end if;
              collected_through := greatest((vending->>'through')::bigint,least(market_round,(vending->>'through')::bigint+24));
              select coalesce(sum((r%6)*4),0)::integer into accrued
                from generate_series((vending->>'through')::bigint+1,collected_through) r;
              if accrued<=0 or input->'amount' is distinct from to_jsonb(accrued)
                or input->'through' is distinct from to_jsonb(collected_through) then
                raise exception 'Unavailable item';
              end if;
              room.coins := room.coins+accrued;
              investment := jsonb_set(investment,'{vending}',jsonb_build_object('through',market_round,'earned',(vending->>'earned')::bigint+accrued));
            else
              key_id := input->>'id';
              if key_id is null or key_id not in ('jewel','painting','crown') then raise exception 'Unavailable item'; end if;
              cost := tomori.treasure_price(market_round,key_id);
              if input->'price' is distinct from to_jsonb(cost) then raise exception 'Unavailable item'; end if;
              holding := investment->'treasures'->key_id;
              if p_item='treasureBuy' then
                if holding is not null or room.coins<cost then raise exception 'Unavailable item'; end if;
                room.coins := room.coins-cost;
                investment := jsonb_set(investment,'{treasures}',coalesce(investment->'treasures','{}') ||
                  jsonb_build_object(key_id,jsonb_build_object('paid',cost,'round',market_round)));
              else
                if holding is null or input->'paid' is distinct from holding->'paid'
                  or input->'boughtRound' is distinct from holding->'round' then raise exception 'Unavailable item'; end if;
                room.coins := room.coins+cost;
                investment := jsonb_set(investment,'{treasures}',(investment->'treasures')-key_id);
              end if;
            end if;
            room.life := jsonb_set(room.life,'{investments}',investment);
          when 'economyRefresh' then
            project := tomori.economy_refresh(econ,room.care,room.care_at);
            if project is not distinct from econ then raise exception 'Unavailable item'; end if;
            room.life := jsonb_set(room.life,'{economy}',project);
          when 'economyAccept' then
            if econ is null or who is null or not who=any(buyer_list) or econ->'orders'->who->>'item' is distinct from input->>'item' or econ->'orders'->who->>'accepted' is distinct from 'false' then raise exception 'Unavailable item'; end if;
            room.life := jsonb_set(room.life,array['economy','orders',who,'accepted'],'true');
          when 'economyBuy','economyGoal','economyBuild' then
            key_id := input->>'id';
            if econ is null or key_id is null then raise exception 'Unavailable item'; end if;
            if p_item='economyGoal' then
              if not (equip_prices ? key_id or projects ? key_id) then raise exception 'Unavailable item'; end if;
              room.life := jsonb_set(room.life,'{economy,goal}',to_jsonb(key_id));
            elsif p_item='economyBuy' then
              cost := (equip_prices->>key_id)::int;
              if cost is null or input->'price' is distinct from to_jsonb(cost) or room.coins<cost or econ->'equipment' ? key_id then raise exception 'Unavailable item'; end if;
              room.coins := room.coins-cost;
              room.life := jsonb_set(room.life,array['economy','equipment',key_id],'true');
            else
              project := projects->key_id; cost := (project->>'price')::int;
              if cost is null or input->'price' is distinct from to_jsonb(cost) or room.coins<cost or econ->'buildings' ? key_id then raise exception 'Unavailable item'; end if;
              for base,required_count in select key,value::int from jsonb_each_text(project->'goods') loop
                ids := coalesce(copies->base,case when coalesce((room.bag->>base)::int,0)>0 then jsonb_build_array(base) else '[]'::jsonb end);
                select array_agg(v order by n) into selected_pieces from (select v,n from jsonb_array_elements_text(ids) with ordinality a(v,n)
                  where room.life->'paints' ? v and not coalesce(room.life->'crops','{}') ? v and not exists(select 1 from jsonb_each_text(room.furniture) where value=v)
                  and not exists(select 1 from jsonb_each(room.life->'rooms') r,lateral jsonb_each_text(r.value) f where f.value=v) order by n limit required_count) q;
                if coalesce(cardinality(selected_pieces),0)<>required_count then raise exception 'Unavailable item'; end if;
                foreach selected_piece in array selected_pieces loop
                  ids := ids-selected_piece; room.life := room.life #- array['paints',selected_piece];
                end loop;
                copies := case when ids='[]' or ids=jsonb_build_array(base) then copies-base else jsonb_set(copies,array[base],ids) end;
                room.bag := jsonb_set(room.bag,array[base],to_jsonb(jsonb_array_length(ids)));
              end loop;
              room.life := jsonb_set(room.life,'{copies}',copies);
              room.life := jsonb_set(room.life,array['economy','buildings',key_id],'true'); room.coins:=room.coins-cost;
            end if;
          when 'stock' then
            if jsonb_typeof(input->'order') is distinct from 'object' then raise exception 'Unavailable item'; end if;
            for ingredient,units in select key,value::int from jsonb_each_text(input->'order') loop
              if units is null or units not between 1 and (case when econ#>>'{equipment,bench}'='true' and ingredient in ('W','F','C','M','B','D') then 32 else 16 end) or (input->'order'->ingredient) is distinct from to_jsonb(units)
                or not (balance->'materialPrices' ? ingredient)
                then raise exception 'Unavailable item'; end if;
              total := total + units * (balance->'materialPrices'->>ingredient)::int;
              supplies := jsonb_set(supplies,array[ingredient],to_jsonb(coalesce((supplies->>ingredient)::int,0)+units));
            end loop;
            if total <= 0 or input->'price' is distinct from to_jsonb(total) or room.coins < total then raise exception 'Unavailable item'; end if;
            room.coins := room.coins-total;
            room.life := jsonb_set(room.life,'{materials}',supplies);
          when 'divide' then
            ingredient := input->>'item';
            qty := coalesce((room.bag->>ingredient)::int,0);
            if not (balance->'portions' ? ingredient) or qty < 1 then raise exception 'Unavailable item'; end if;
            room.bag := jsonb_set(room.bag,array[ingredient],to_jsonb(qty-1));
            units := (balance->'portions'->>ingredient)::int;
            supplies := jsonb_set(supplies,array[ingredient],to_jsonb(coalesce((supplies->>ingredient)::int,0)+units));
            room.life := jsonb_set(room.life,'{materials}',supplies);
          when 'cook' then
            key_id := input->>'dish';
            work := balance->'cooking'->key_id;
            if work is null or work->'steps' is distinct from input->'steps' then
              raise exception 'Unavailable item';
            end if;
            for ingredient in select jsonb_array_elements_text(work->'ingredients') loop
              qty := coalesce((room.bag->>ingredient)::int,0);
              if qty < 1 then raise exception 'Unavailable item'; end if;
              room.bag := jsonb_set(room.bag,array[ingredient],to_jsonb(qty-1));
            end loop;
            room.bag := jsonb_set(room.bag,array[key_id],to_jsonb(coalesce((room.bag->>key_id)::int,0)+1));
          when 'craft','build' then
            key_id := input->>'product';
            work := balance->'workshop'->key_id;
            if key_id in ('tank','piano') and econ#>>'{equipment,tools}' is distinct from 'true' then raise exception 'Unavailable item'; end if;
            cost := case when p_item='build' then 0 else (work->>'price')::integer end;
            if work is null or work->'board' is distinct from input->'board'
              or (p_item='craft' and work->'price' is distinct from input->'price')
              or jsonb_typeof(input->'paint') is distinct from 'string'
              or not (balance->'paints' ? (input->>'paint'))
              or room.coins < cost
              then raise exception 'Unavailable item'; end if;
            room.coins := room.coins - cost;
            acquired := key_id;
            qty := coalesce((room.bag->>acquired)::int,0);
            room.bag := jsonb_set(room.bag,array[acquired],to_jsonb(qty+1));
          when 'sow','water','harvest' then
            pot := input->>'pot';
            seed := input->>'seed';
            if pot is null or seed is null or not (balance->'pots' ? split_part(pot,'#',1)) or not (balance->'seeds' ? seed)
              or coalesce((owned->>pot)::int,0) < 1
              or not exists(select 1 from jsonb_each_text(room.life#>'{rooms,garden}') where value = pot)
              then raise exception 'Unavailable item'; end if;
            crops := coalesce(room.life->'crops','{}');
            crop := crops->pot;
            if p_item = 'sow' then
              qty := coalesce((room.bag->>seed)::int,0);
              if crop is not null or qty < 1 then raise exception 'Unavailable item'; end if;
              room.bag := jsonb_set(room.bag,array[seed],to_jsonb(qty - 1));
              crops := jsonb_set(crops,array[pot],jsonb_build_object('seed',seed,'watered',0,'readyAt',0));
            else
              -- Use the original action time for queued offline moves, never a future completion.
              action_at := (input->>'at')::bigint;
              watered := (crop->>'watered')::int;
              if crop->>'seed' is distinct from seed or action_at is null
                or action_at > floor(extract(epoch from clock_timestamp()) * 1000) + 5000
                or action_at < (crop->>'readyAt')::bigint
                or (p_item = 'harvest') <> (watered = 2) then raise exception 'Unavailable item'; end if;
              if p_item = 'water' then
                crops := jsonb_set(crops,array[pot],jsonb_build_object('seed',seed,'watered',watered+1,
                  'readyAt',action_at + (balance->>'growthMs')::int));
              else
                key_id := balance->'seeds'->>seed;
                qty := coalesce((room.bag->>key_id)::int,0) + (balance->'harvest'->>seed)::int;
                room.bag := jsonb_set(room.bag,array[key_id],to_jsonb(qty));
                crops := crops - pot;
              end if;
            end if;
            room.life := jsonb_set(room.life,'{crops}',crops);
          when 'list' then
            shelf := input->>'slot';
            piece := input->>'item';
            stall := coalesce(room.life->'stall','{}');
            if (coalesce(shelf,'') not in ('left','middle','right') and (coalesce(shelf,'') not in ('extraLeft','extraRight') or econ#>>'{equipment,store}' is distinct from 'true')) or piece is null then
              raise exception 'Unavailable item';
            end if;
            if input->'remove' = 'true'::jsonb then
              if stall->>shelf is distinct from piece then raise exception 'Unavailable item'; end if;
              stall := stall - shelf;
            else
              if stall ? shelf or exists(select 1 from jsonb_each_text(stall) where value=piece)
                or coalesce((owned->>piece)::int,0) < 1
                or room.life->'crops' ? piece
                or exists(select 1 from jsonb_each_text(room.outfits) where value=piece)
                or exists(select 1 from jsonb_each_text(room.furniture) where value=piece)
                or exists(select 1 from jsonb_each(room.life->'rooms') r, lateral jsonb_each_text(r.value) f
                  where f.value=piece) then raise exception 'Unavailable item'; end if;
              stall := jsonb_set(stall,array[shelf],to_jsonb(piece));
            end if;
            room.life := jsonb_set(room.life,'{stall}',stall);
          when 'save','produce' then
            work := (input->'work') - 'stock' - 'servings' - 'eaten' - 'favorite';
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
                    or value is null or not decor ? split_part(value,'#',1) or coalesce((owned->>value)::int,0) < 1)
                  or exists(select 1 from jsonb_each_text(work->'furniture') group by value having count(*) > 1)
                  then raise exception 'Unavailable item'; end if;
            end case;
            if p_item = 'produce' then
              if work->>'kind' = 'flan' then
                stock := 'flan';
              elsif work->>'kind' = 'sweet' then
                if not exists(select 1 from jsonb_array_elements_text(work->'line') v where v is not null)
                  then raise exception 'Unavailable item'; end if;
                select case v when 'sponge' then 'cake' when 'mint' then 'ice' else v end into stock
                  from jsonb_array_elements_text(work->'line') with ordinality a(v,n)
                  where v in ('sponge','donut','cookie','waffle','macaron','pancake','mint','ice') order by n limit 1;
                stock := coalesce(stock,'cake');
                if econ#>>'{equipment,machine}'='true' and (select jsonb_agg(v order by n) from jsonb_array_elements(work->'line') with ordinality a(v,n) where v<>'null'::jsonb)='["sponge","cream","sponge","cream","star"]'::jsonb then stock:='partyCake'; end if;
              else raise exception 'Unavailable item';
              end if;
              qty := coalesce((room.bag->>stock)::int,0) + 1;
              room.bag := jsonb_set(room.bag,array[stock],to_jsonb(qty));
              work := jsonb_set(work,'{stock}',to_jsonb(stock));
            end if;
            if jsonb_array_length(works) >= 60 then
              select (n-1)::int into pos from jsonb_array_elements(works) with ordinality a(w,n)
                where w->>'favorite' is distinct from 'true' and w->>'id' is distinct from room.life->>'display'
                order by n desc limit 1;
              if pos is not null then works := works - pos;
              elsif p_item = 'save' then raise exception 'Unavailable item';
              end if;
            end if;
            if jsonb_array_length(works) < 60 then
              room.life := jsonb_set(room.life,'{works}',jsonb_build_array(work) || works);
            end if;
          when 'restore' then
            select w into work from jsonb_array_elements(works) w where w->>'id' = input->>'id';
            if work is null or work->>'kind' not in ('outfit','layout','photo') then raise exception 'Unavailable item'; end if;
            if work->>'kind' <> 'layout' then
              select coalesce(jsonb_object_agg(key,value),'{}') into room.outfits
                from jsonb_each_text(work->'outfits') where (room.bag->>value)::int > 0;
            end if;
            if work->>'kind' <> 'outfit' then
              -- Old photos keep their original contents, but cannot recreate shipped items.
              work := jsonb_set(work,'{furniture}',coalesce((
                select jsonb_object_agg(key,value) from jsonb_each_text(work->'furniture')
                  where (owned->>value)::int > 0),'{}'));
              locations := coalesce(room.life->'rooms','{}') || jsonb_build_object('living',room.furniture);
              for key_id in select jsonb_object_keys(locations) loop
                locations := jsonb_set(locations,array[key_id],coalesce((
                  select jsonb_object_agg(key,value) from jsonb_each_text(locations->key_id)
                    where value not in (select value from jsonb_each_text(work->'furniture'))
                ),'{}'));
              end loop;
              area := work->>'area';
              if area not in ('living','kitchen','garden') then area := 'living'; end if;
              locations := jsonb_set(locations,array[area],work->'furniture');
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
              stock := work->>'stock';
              if stock is not null then
                qty := coalesce((room.bag->>stock)::int,0);
                if qty < 1 then raise exception 'Unavailable item'; end if;
                room.bag := jsonb_set(room.bag,array[stock],to_jsonb(qty-1));
                work_id := work->>'id';
              else
                room.life := jsonb_set(room.life,array['works',pos::text,'eaten'],'true');
              end if;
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
        if p_item = 'look' or (p_item = 'eat' and who in ('purin','muffin')) then
          if who not in ('purin','muffin') then input := input #- '{look,dirty}'; end if;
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
      if coalesce((owned->>p_item)::int,0) < 1 or not (decor ? base) or p_target is null
        or p_target not in ('left','right','frontLeft','frontRight','backA','backB','backC',
          'sideA','sideB','frontA','frontB','frontC','bag') then
        raise exception 'Invalid furniture';
      end if;
      locations := coalesce(room.life->'rooms','{}') || jsonb_build_object('living',room.furniture);
      for key_id in select jsonb_object_keys(locations) loop
        select key into old_slot from jsonb_each_text(locations->key_id) where value = p_item;
        if old_slot is not null then locations := locations #- array[key_id,old_slot]; end if;
      end loop;
      if p_target <> 'bag' and area in ('living','kitchen','garden') then
        locations := jsonb_set(locations,array[area],coalesce(locations->area,'{}') || jsonb_build_object(p_target,p_item));
      end if;
      room.furniture := locations->'living';
      room.life := jsonb_set(room.life,'{rooms}',locations - 'living');
    else raise exception 'Unknown move';
  end case;

  if acquired is not null then
    for units in 1..build_count loop
    piece := acquired;
    if qty > 0 then
      ids := coalesce(copies->acquired,jsonb_build_array(acquired));
      serial_no := 1;
      while ids ? piece loop
        serial_no := serial_no + 1;
        piece := acquired || '#' || serial_no;
      end loop;
      copies := jsonb_set(copies,array[acquired],ids || jsonb_build_array(piece));
      room.life := jsonb_set(room.life,'{copies}',copies);
    end if;
    if p_action = 'life' then
      room.life := jsonb_set(room.life,'{paints}',coalesce(room.life->'paints','{}')
        || jsonb_build_object(piece,input->'paint'));
    end if;
    if units<build_count then qty:=qty+1;room.bag:=jsonb_set(room.bag,array[acquired],to_jsonb(qty+1)); end if;
    end loop;
  end if;

  -- Consume one serving of the same handmade batch across all uses.
  if p_action in ('give','ship') or (p_action='life' and p_item in ('cook','eat')) then
    select (n-1)::int,w into pos,work from jsonb_array_elements(room.life->'works') with ordinality a(w,n)
      where w->>'stock' is not null and w->>'eaten' is distinct from 'true'
        and (work_id is null or w->>'id'=work_id)
        and (room.bag->>(w->>'stock'))::int < (owned->>(w->>'stock'))::int
      order by n limit 1;
    if pos is not null then
      if (work->>'servings')::int > 1 then
        room.life := jsonb_set(room.life,array['works',pos::text,'servings'],to_jsonb((work->>'servings')::int-1));
      else
        room.life := jsonb_set(room.life,array['works',pos::text,'eaten'],'true');
      end if;
    end if;
  end if;

  if room.life ? 'stall' then
    stall := room.life->'stall';
    for shelf,piece in select key,value from jsonb_each_text(stall) loop
      if (p_action='ship' and piece=p_item) or room.life->'crops' ? piece
        or coalesce((room.bag->>split_part(piece,'#',1))::int,0) < 1
        or (decor ? split_part(piece,'#',1) and not coalesce(room.life->'copies'->split_part(piece,'#',1),jsonb_build_array(split_part(piece,'#',1))) ? piece)
        or exists(select 1 from jsonb_each_text(room.outfits) where value=piece)
        or exists(select 1 from jsonb_each_text(room.furniture) where value=piece)
        or exists(select 1 from jsonb_each(room.life->'rooms') r, lateral jsonb_each_text(r.value) f
                  where f.value=piece) then stall := stall - shelf; end if;
    end loop;
    room.life := jsonb_set(room.life,'{stall}',stall);
  end if;

  update tomori.rooms set revision = p_revision, coins = room.coins, bag = room.bag,
    life = room.life, outfits = room.outfits, care = room.care, care_at = room.care_at, gifts = room.gifts, furniture = room.furniture
    where save_key = p_key returning * into room;
  return to_jsonb(room) - 'save_key';
end
$$;
revoke execute on function public.tomori_play(uuid,bigint,text,text,text) from public, authenticated;
grant execute on function public.tomori_play(uuid,bigint,text,text,text) to anon;
notify pgrst, 'reload schema';
