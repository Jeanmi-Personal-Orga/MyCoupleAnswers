-- Couleurs payantes : chaque nouvelle couleur appliquée coûte 20 pièces (revenir à la couleur d'origine est gratuit).
-- Garder LOOK_COLOR_PRICE (src/lib/pet-look.ts) aligné.
-- Le lit royal devient un château (il y entre pour dormir).

update public.shop_items set name = 'Château', emoji = '🏰', price = 300 where id = 'royal';

create or replace function public.set_pet_look(new_look jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  cid uuid := public.my_couple_id();
  old_look jsonb;
  k text;
  v jsonb;
  clean jsonb := '{}'::jsonb;
  changes integer := 0;
  cost integer;
  balance integer;
begin
  if cid is null then
    raise exception 'Tu ne fais partie d''aucun couple' using errcode = 'P0001';
  end if;
  if jsonb_typeof(new_look) <> 'object' then
    raise exception 'Couleurs invalides' using errcode = '22023';
  end if;
  select look into old_look from public.pet where couple_id = cid for update;
  for k, v in select * from jsonb_each(new_look) loop
    if k not in ('coat', 'belly', 'tail', 'accent', 'eyes') then
      raise exception 'Partie inconnue : %', k using errcode = '22023';
    end if;
    if jsonb_typeof(v) <> 'string' or (v #>> '{}') !~ '^#[0-9A-Fa-f]{6}$' then
      raise exception 'Couleur invalide pour %', k using errcode = '22023';
    end if;
    clean := clean || jsonb_build_object(k, upper(v #>> '{}'));
    if (old_look ->> k) is distinct from upper(v #>> '{}') then
      changes := changes + 1;
    end if;
  end loop;

  cost := changes * 20;
  if cost > 0 then
    insert into public.wallets (couple_id) values (cid) on conflict do nothing;
    update public.wallets set gold = gold - cost, updated_at = now()
    where couple_id = cid and gold >= cost
    returning gold into balance;
    if balance is null then
      raise exception 'Pas assez d''or : il faut % pièces', cost using errcode = 'P0001';
    end if;
  end if;

  update public.pet set look = clean where couple_id = cid;
  return clean;
end;
$$;
