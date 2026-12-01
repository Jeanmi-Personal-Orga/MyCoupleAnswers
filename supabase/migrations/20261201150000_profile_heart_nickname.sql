-- Personnalisation du profil :
-- - heart : le cœur affiché après son prénom (emoji) ;
-- - partner_nickname : le surnom qu'on donne à sa moitié (visible seulement par soi).
alter table public.profiles
  add column heart text not null default '💛' check (char_length(heart) between 1 and 16),
  add column partner_nickname text check (char_length(partner_nickname) <= 40);

-- Chacun ne modifie que son propre profil (policy « profiles: modification de soi »), et seulement ces colonnes.
grant update (heart, partner_nickname) on public.profiles to authenticated;
