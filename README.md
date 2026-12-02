# MyCoupleAnswers 💛

Une petite app iPhone privée pour un couple (à distance ou pas) : on s'envoie des mots, des photos et des
musiques, on répond chaque jour à une question, et on s'occupe ensemble d'un compagnon en 3D.

Ce dépôt est public pour que tu puisses **faire ta propre version** pour ton couple, sans savoir coder :
**Claude Code** s'occupe de l'installation avec toi (voir plus bas).

## Ce que fait l'app

- **Accueil** : « Coucou [prénom] 💛 », depuis combien de jours vous êtes reliés, le **petit mot** que ta
  moitié t'a laissé, la question du jour, vos défis et votre compagnon.
- **Conversation** : messages, photos et musiques (extraits de 30 s + lien pour écouter en entier) ; un
  historique de toutes vos photos et musiques.
- **Question du jour** : chacun répond ; on ne voit la réponse de l'autre qu'après avoir répondu.
  Historique « Nos questions ».
- **Compagnon 3D** à choisir ensemble parmi 16 animaux (chat, chien, renard, lapin, panda, panda roux, koala, dinosaure,
  ourson, hamster, cochon, mouton, hérisson, tigre, souris, axolotl) :
  - il vit sa vie (marche, dort, fait des bêtises) et a un caractère tiré au hasard ;
  - on le caresse, on le nourrit et on nettoie derrière lui ;
  - il a ses jauges (humeur, énergie, câlins, propreté, rondeur) ;
  - on peut changer ses couleurs, l'habiller, et changer d'animal avec l'accord des deux.
- **Défis du jour, succès et pièces d’or** (pot commun), et une **boutique** de plus de 130 articles : chapeaux, colliers, ailes, jetpack, lunettes,
  paniers (château, igloo, lit voiture…), 23 lieux (forêt, sous l’océan, Paris, volcan, fête foraine…) et décos animées.
- **Réglages** : prénom, cœur après le prénom, surnom de sa moitié, thème clair / sombre / automatique.
- Interface en français, style cosy (crème, terracotta, vert sauge).

## Ce qu'il te faut

| Compte | Prix | Pour quoi |
| --- | --- | --- |
| [GitHub](https://github.com) | gratuit | récupérer le projet |
| [Claude Code](https://claude.com/claude-code) | selon ton abonnement Claude | qu'il fasse l'installation pour toi |
| [Expo](https://expo.dev) | gratuit | publier l'app pour vos iPhone |
| [Supabase](https://supabase.com) | gratuit | la base de données, les photos, la connexion |
| **Expo Go** sur chaque iPhone | gratuit (App Store) | ouvrir l'app |

Un ordinateur (Mac, Windows ou Linux) suffit : **pas besoin de Mac ni de licence Apple** pour l'utiliser
dans Expo Go. La licence Apple Developer (99 €/an) n'est utile que pour le widget et une vraie app via
TestFlight.

## Faire ta version avec Claude Code

1. Fais un **fork** de ce dépôt sur GitHub (bouton « Fork »), puis récupère-le sur ton ordinateur :
   ```bash
   git clone https://github.com/<ton-pseudo>/MyCoupleAnswers.git
   cd MyCoupleAnswers
   ```
2. Lance Claude Code dans ce dossier (`claude`) et colle-lui ce message :

   > Je veux installer ce projet pour mon couple, à partir de zéro, sans rien casser. Lis d'abord
   > `CLAUDE.md` et `README.md`. Puis guide-moi pas à pas, une étape à la fois, en m'expliquant simplement
   > ce que je dois faire moi-même dans le navigateur :
   > 1. Installe les dépendances (`npm install`).
   > 2. Rends le projet à moi : dans `app.json`, change `bundleIdentifier` (et celui du widget + le
   >    `groupIdentifier`) avec un identifiant à mon nom, enlève `owner`, `extra.eas.projectId` et
   >    `updates.url`, puis lance `npx eas-cli@latest init` pour créer mon projet Expo (je me connecte avec
   >    `npx eas-cli@latest login`).
   > 3. Aide-moi à créer mon projet Supabase, à le lier (`npx supabase link`), puis pousse toutes les
   >    migrations sur ma base en ligne (`npx supabase db push --remote`).
   > 4. Crée mon fichier `.env` à partir de `.env.example` (URL du projet + clé anon / publishable — jamais
   >    la clé secrète) et les mêmes variables sur EAS (`npx eas-cli@latest env:set`, environnements development et
   >    production).
   > 5. Explique-moi comment activer la connexion **Apple** dans Supabase (Authentication → Sign In /
   >    Providers → Apple) avec comme Client IDs `host.exp.Exponent` (pour Expo Go) et mon bundle id.
   > 6. Lance l'app en local (`npm run go`) pour que je la teste sur mon iPhone avec Expo Go.
   > 7. Publie-la pour qu'elle marche sans mon ordinateur (`npm run publish:go`) et donne-moi le lien.
   > 8. Explique-moi comment ma moitié peut l'avoir : un compte Expo à elle, une organisation Expo où je
   >    l'invite (rôle Viewer), le transfert du projet dans cette organisation, puis le lien à ouvrir dans
   >    Expo Go.
   >
   > Ne mets jamais de secret dans le code ni dans git. Pose-moi la question avant toute action sur ma
   > base en ligne ou sur Expo.

3. Suis ses instructions. Une fois l'app ouverte, crée votre couple et envoie le **code d'invitation**
   (6 caractères) à ta moitié : elle choisit « Rejoindre » et le saisit.

Ensuite, tu peux lui demander n'importe quelle modification en français (« ajoute un animal »,
« change les couleurs », « mets une nouvelle question »…) : `CLAUDE.md` lui explique comment le projet est
organisé et quelles règles respecter.

## Ce que tu fais toi-même (Claude ne peut pas le faire à ta place)

- Créer tes comptes (Expo, Supabase) et te connecter quand il te le demande.
- Créer le projet Supabase dans le navigateur et lui donner son **URL** et sa **clé anon** (jamais la clé
  `service_role` / secrète).
- Activer Apple dans Supabase (quelques clics, il t'explique).
- Installer **Expo Go** sur vos deux iPhone et vous y connecter.

## Sécurité

- **Aucun secret dans le dépôt** : `.env` est ignoré par git. Seules l'URL Supabase et la clé « anon » sont
  dans l'app, et elles sont faites pour ça.
- Toutes les données sont protégées par des règles de la base (RLS) : chaque couple ne voit que ses
  propres données, et l'or ou les achats ne peuvent pas être trichés depuis l'app.
- Ne partage jamais ta clé `service_role` (secrète), ni avec Claude ni ailleurs.

## Pour les curieux : la technique

- **Expo SDK 58** (React Native, TypeScript, expo-router), compagnon en 3D avec **React Three Fiber**.
- **Supabase** : connexion Apple, Postgres avec RLS, stockage des photos, temps réel, fonctions SQL
  (défis, boutique, compagnon…), migrations dans `supabase/migrations/`.
- Distribution sans licence Apple : **Expo Go + EAS Update** (`npm run publish:go`).
- Détails, conventions et commandes : [`CLAUDE.md`](CLAUDE.md).

```bash
npm run go          # lancer en local pour Expo Go
npm run typecheck   # vérifier les types
npm run lint        # vérifier le code
npm run publish:go  # publier une nouvelle version pour Expo Go
```

Fait avec amour (et avec Claude Code) 💛
