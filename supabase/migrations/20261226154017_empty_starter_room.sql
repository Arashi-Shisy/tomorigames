alter table tomori.rooms
  alter column bag set default '{}'::jsonb,
  alter column furniture set default '{}'::jsonb;
