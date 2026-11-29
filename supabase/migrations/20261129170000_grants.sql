-- Les nouveaux projets Supabase n'accordent plus automatiquement les droits sur les tables
-- de public aux rôles de l'API. On les donne explicitement, au plus juste ; les RLS
-- restent la vraie barrière (limitation au couple).
-- anon (non connecté) : aucun droit.

grant select on public.couples to authenticated;

grant select on public.profiles to authenticated;
-- update limité à display_name et expo_push_token : déjà accordé dans la migration init.

grant select, insert, delete on public.items to authenticated;

grant select, update on public.pet to authenticated;

grant select, insert on public.questions to authenticated;

grant select, insert, update on public.answers to authenticated;
