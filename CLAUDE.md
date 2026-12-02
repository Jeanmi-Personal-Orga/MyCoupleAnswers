# MyCoupleAnswers

App iOS privée pour un couple à distance (Barcelone ↔ La Rochelle), distribuée via TestFlight.
Échéances : build externe soumis à la Beta App Review le **14/12**, code gelé le **17/12**, lien offert le **25/12**.

Le dev travaille sur **Fedora, sans Mac**, et débute en Swift : tout passe par Expo + EAS (builds dans le cloud).
Pas de simulateur iOS : on teste sur iPhone avec Expo Go (`npm run go`) tant que possible, et avec un development build
pour le widget et les modules natifs absents d'Expo Go. `expo-widgets` n'existe pas dans Expo Go : passer par `src/lib/widget-sync.ts`
(garde `isRunningInExpoGo()` de `expo` + import dynamique ; pas `executionEnvironment`, qui vaut aussi
`storeClient` dans un development build).

## Stack

- **Expo SDK 58**, React Native 0.88, TypeScript strict, **expo-router** (routes dans `src/app/`), React Compiler activé.
- **expo-widgets** : widgets écrits en composants `@expo/ui/swift-ui`. Le plugin crée la cible `ExpoWidgetsTarget`
  (`com.jeanmi.mycoupleanswers.widgets`) et l'App Group `group.com.jeanmi.mycoupleanswers`.
- **Supabase** : Auth (Sign in with Apple via `signInWithIdToken`), Postgres + RLS, Storage, Realtime, Edge Functions (push Expo).
- **EAS Build + EAS Submit** uniquement. Bundle id `com.jeanmi.mycoupleanswers`. iOS seulement.

## Structure

```
src/app/            routes expo-router (_layout.tsx = aiguillage par Stack.Protected)
  sign-in.tsx       connexion Apple
  couple.tsx        créer un couple (affiche le code) / rejoindre avec un code
  (app)/            écrans réservés aux membres d'un couple (pile : réglages, question, photo, musique…)
    (tabs)/         onglets du bas : index (accueil), chat (conversation), pet, challenges, shop
src/components/     composants UI partagés (ui.tsx, item-card, pet-card…)
  pet3d/            compagnon 3D (React Three Fiber + expo-gl) : modèles en primitives, scène, gestes
src/lib/            supabase.ts (client), auth.tsx, items.ts, questions.ts, pet.ts, music.ts, widget.ts, database.types.ts
src/hooks/          use-partner, use-last-partner-item, use-daily-question, use-pet (chargement au focus + Realtime)
src/widgets/        composants widget (directive 'widget')
src/theme.tsx       palettes claire/sombre, ThemeProvider, useColors, makeStyles, polices, rayons, espacements
supabase/migrations SQL versionné (schéma + RLS + Storage + logique du compagnon en triggers)
supabase/dev/       scripts DEV : faux partenaire « Test 💛 » (créer, envoyer, répondre, voter, supprimer), reset-pet
```

## Conventions

- **Interface 100 % en français**, ton chaleureux et tutoiement. Apostrophes typographiques (’) dans les textes affichés.
- Style cosy : utiliser `src/theme.tsx` (crème `#FBF5EC`, terracotta `#C96F4A`, sauge `#8FA98A`, police Nunito, coins très arrondis).
  Pas de couleur ni de police en dur hors du thème (sauf dans les widgets et la scène 3D).
- **Thème clair / sombre / automatique** (Réglages, gardé dans AsyncStorage) : jamais de `colors` statique.
  Styles : `const useStyles = makeStyles((colors) => ({ … }))` puis `const styles = useStyles()` dans chaque composant ;
  couleur dans le JSX : `const colors = useColors()`. Jetons : `card` = cartes/champs, `onAccent` = texte sur terracotta.
- Imports via l'alias `@/` (= `src/`).
- Ajouter une dépendance avec `npx expo install <pkg>` (jamais `npm install <pkg>` directement) pour des versions compatibles SDK.
- Pas de dossier `ios/` dans le repo (Continuous Native Generation) : toute config native passe par `app.json` et les config plugins.
  Une lib avec du code natif ⇒ nouveau development build.
- Commits petits et clairs, messages en français.

### Sécurité / secrets

- Le repo est sur GitHub : **aucun secret dans le code**. Seules `EXPO_PUBLIC_SUPABASE_URL` et
  `EXPO_PUBLIC_SUPABASE_ANON_KEY` sont embarquées (dans `.env` en local, variables EAS pour les builds).
- **Jamais** la clé `service_role` côté app : elle ne vit que dans les secrets des Edge Functions (`supabase secrets set`).
- Toute nouvelle table a ses **RLS limitées au couple** via `public.my_couple_id()`. Un client ne choisit jamais son `couple_id` :
  on passe par les fonctions `create_couple()` / `join_couple(code)` (SECURITY DEFINER).
- Le reveal des réponses est garanti par la RLS de `answers` (on ne voit la réponse de l'autre qu'après avoir répondu).

### Base de données

- Une migration = un fichier `supabase/migrations/<timestamp>_<nom>.sql` (`npx supabase migration new <nom>`). Ne jamais modifier
  une migration déjà poussée : en ajouter une nouvelle.
- Après un changement de schéma : régénérer `src/lib/database.types.ts`.
- Projet Supabase récent : les tables de `public` ne sont **pas** exposées par défaut → chaque nouvelle table a besoin
  de `grant select/insert/… to authenticated` explicites (voir `20261129170000_grants.sql`), en plus de ses RLS.
- La CLI vise la base **locale** par défaut : `--remote` pour le projet en ligne (`db push --remote`, `db query --remote`).
- Défis / succès / or / boutique (`20261201090000_challenges_shop.sql`) : tables en **lecture seule** pour le couple ;
  la progression vient de triggers (`record_event`) sur items, answers, pet, pet_messes et de `pet_play` ; l'or ne bouge
  que par `claim_challenge`, `claim_achievement`, `buy_item`. Un nouvel article = une ligne dans `shop_items` (migration)
  + son modèle 3D dans `pet3d/wardrobe.tsx` / `wardrobe-extras.tsx` (tête, cou, yeux, dos) ou `pet3d/scenes.tsx` /
  `pet3d/extras.tsx` (panier, lieu, déco ;
  les plus anciens sont dans `pet3d/place.tsx`).
- Couleurs du compagnon : `pet.look` (jsonb, via `set_pet_look`), palettes et défauts dans `src/lib/pet-look.ts`
  (fichier pur, importé par les modèles 3D : pas de réseau dedans).
- Le compagnon (`pet`) n'est modifié que par la base (triggers `feed_pet`, fonctions `vote_pet`, `rename_pet`) :
  garder `FEED_RULES` (src/lib/pet.ts) aligné avec `feed_pet()`.

### React Compiler (lint)

- Pas de `useRef(x).current` lu pendant le rendu : objets stables via `useState(() => …)`.
- Une ref passée en prop doit s'appeler `…Ref` ; gestes via les props `onResponder*` des `View`
  (pas de `PanResponder.create` dans le rendu) ; pas de `Date.now()` dans un handler défini au rendu
  (utiliser `nativeEvent.timestamp`).

### Notifications push

- App : `src/lib/notifications.ts` enregistre le jeton Expo dans `profiles.expo_push_token` ; `(app)/_layout.tsx`
  ouvre `data.url` au toucher d'une notification.
- Serveur : trigger `notify_partner()` (pg_net) → Edge Function `supabase/functions/notify` → Expo Push.
  URL + secret dans le **Vault** (`notify_url`, `notify_secret`), même secret dans `NOTIFY_SECRET` de la fonction.
- Déployer : `npx supabase functions deploy notify --no-verify-jwt` (la fonction vérifie `x-notify-secret`).
- iOS : clé APNs créée par EAS au build (répondre oui à « set up Push Notifications »).
- Push dans Expo Go sur iOS non garanti : tester dans un development build.

### Widgets (pièges)

- La fonction du widget commence par `'widget';` et tourne dans un **runtime isolé** : pas de hooks, pas d'état, pas d'async,
  pas d'import depuis `src/`, pas de constante de module. Seulement `@expo/ui/swift-ui` (+ `modifiers`). Les couleurs sont recopiées.
- La racine doit avoir `containerBackground(couleur, 'widget')`.
- Les images doivent être copiées dans `widgetsDirectory` (App Group) : utiliser `updateLastItemWidget()` de `src/lib/widget.ts`.
  Garder les images petites (mémoire du widget limitée).
- Le tap ouvre `mycoupleanswers:///chat` (la conversation ; modifier `widgetURL`).

## Partage sans licence Apple (Expo Go + EAS Update)

- Tant qu'il n'y a pas de compte Apple Developer payant, le couple utilise l'app dans **Expo Go**, chargée depuis
  EAS Update (branche `main`, runtime `exposdk:58.0.0` via `runtimeVersion.policy = "sdkVersion"`).
- Publier une nouvelle version : `npm run publish:go -- --message "…"` (variables EAS `production`).
- Lien stable (suit la dernière publication, canal `main`) :
  `exp://u.expo.dev/ac08c36c-cca0-4ba7-b132-4b641b2e7575?channel-name=main&runtime-version=exposdk:58.0.0`
  (un lien `exp://u.expo.dev/update/<groupId>` reste figé sur une publication).
- Expo Go n'ouvre une app publiée que pour son propriétaire ou les membres de son organisation : le projet doit
  appartenir à une organisation dont les deux sont membres.
- Quand Expo Go passe à un nouveau SDK, l'app ne s'ouvre plus : mettre à niveau le SDK puis republier.
- Le jour d'un vrai build (dev/TestFlight), repasser `runtimeVersion` à `{ "policy": "appVersion" }`.

## Commandes utiles

```bash
npm start                       # serveur Metro (development build)
npm run go                      # serveur Metro en mode Expo Go (sans widget ; Apple Sign-In = host.exp.Exponent)
npm run typecheck               # tsc --noEmit
npm run lint                    # expo lint
npx expo-doctor                 # diagnostic deps / config
npx expo install --fix          # réaligne les versions sur le SDK

# EAS
npx eas-cli@latest build --profile development --platform ios   # dev client pour l'iPhone
npx eas-cli@latest build --profile production --platform ios    # build App Store / TestFlight
npx eas-cli@latest submit --platform ios --latest               # envoi sur App Store Connect
npx eas-cli@latest env:list                                     # variables d'environnement EAS
npx eas-cli@latest device:create                                # enregistrer un iPhone (build interne)

# Supabase
npx supabase db start           # Postgres local (Docker) + applique les migrations
npx supabase db reset           # repart de zéro en local
npx supabase db push --remote   # pousse les migrations sur le projet distant (après supabase link)
npx supabase db query --remote --read-only "select …"           # lire la base en ligne
npx supabase gen types typescript --local > src/lib/database.types.ts   # après db start
npx supabase db query --remote --yes -f supabase/dev/fake-partner-send-note.sql   # tester « à deux »
npx supabase functions deploy <nom>
```

Avant de déclarer une tâche finie : `npm run typecheck && npm run lint`.

## Docs à consulter (l'API Expo change à chaque SDK)

- Expo SDK 58 : https://docs.expo.dev/versions/v58.0.0/ — widgets : https://docs.expo.dev/versions/v58.0.0/sdk/widgets/
- Index pour LLM : https://docs.expo.dev/llms.txt
- Lire aussi les `.d.ts` dans `node_modules` en cas de doute (ex. `@expo/ui/build/swift-ui/modifiers/index.d.ts`).
