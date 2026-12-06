# ISSACHANEL

Toutes vos chaînes gratuites, uniquement celles qui fonctionnent.

Site statique (HTML, CSS, JavaScript, sans serveur d'application ni compilation). Les chaînes viennent de listes publiques de flux gratuits (iptv-org, Free-TV) et ne sont affichées qu'après des tests automatiques. Les chiffres affichés (nombre de chaînes, date du dernier test) sont lus dans les fichiers produits par ces tests, jamais écrits à la main.

## 1. Ouvrir le site

- **Sur votre ordinateur, sans rien installer** : double-cliquez sur `index.html`. Tout fonctionne, sauf l'installation comme application (elle demande une adresse `https://`).
- **Avec un petit serveur local** (recommandé pour essayer comme en ligne) : installez [Node.js](https://nodejs.org) (version 20 ou plus), puis dans ce dossier :
  ```
  npm run serveur
  ```
  et ouvrez <http://localhost:8080>.
- **En ligne avec GitHub Pages** : sur GitHub, *Settings* › *Pages* › *Build and deployment* : *Deploy from a branch*, branche `main`, dossier `/ (root)`. Cochez *Enforce HTTPS*. L'adresse sera `https://yoyi667.github.io/iptv1/`. Le domaine `github.io` est servi uniquement en HTTPS, avec HSTS. Avec votre propre nom de domaine, GitHub Pages ne permet pas de régler l'en-tête HSTS : il faut alors un hébergeur ou un intermédiaire (par exemple un CDN) qui le permet.

Tant que le premier test des chaînes n'est pas terminé, le dossier `data/` ne contient pas encore `catalogue.js` : l'accueil affiche alors « Le catalogue est en cours de vérification ».
- **En ligne avec Netlify** : voir la partie 2 ci-dessous.
- **Aperçu dans Claude** : `node scripts/preparer.mjs --apercu` prépare une copie dans `dist/apercu`, publiable comme page Claude. Claude y bloque les vidéos, logos et radios d'autres sites : on peut parcourir le catalogue, pas regarder.

## 2. Mettre en ligne sur Netlify

Tout est prêt : `netlify.toml` (réglages), `_headers` (HTTPS strict, politique de sécurité), `scripts/preparer.mjs` (copie des seuls fichiers publics) et `scripts/netlify-publier.mjs` (rythme des mises à jour).

**Méthode conseillée : relier Netlify au dépôt GitHub.** Le catalogue se met alors à jour tout seul.

1. Créez un compte sur [netlify.com](https://www.netlify.com) avec votre compte GitHub.
2. *Add new project* › *Import an existing project* › *GitHub* › choisissez `yoyi667/iptv1`.
3. *Branch to deploy* : `main` une fois ce travail fusionné (sinon `claude/nice-hopper-a1ozlq`). Ne changez rien d'autre : les réglages viennent de `netlify.toml`.
4. *Deploy*. Ensuite, *Project configuration* › *Change project name* pour une adresse comme `issachanel.netlify.app` (si elle est libre). L'adresse du site est inscrite automatiquement dans les pages à chaque mise en ligne.

**Crédits Netlify (offre gratuite)** : 300 crédits par mois ; chaque mise en ligne en coûte 15, et les visites en consomment aussi. Quand il n'y en a plus, Netlify suspend le site jusqu'au mois suivant. Le test des chaînes enregistre un catalogue 3 fois par jour : le publier à chaque fois épuiserait les crédits en une semaine. `scripts/netlify-publier.mjs` ne publie donc un nouveau catalogue que si celui en ligne a au moins 3 jours (environ 10 mises en ligne par mois, 150 crédits) ; une modification du site lui-même est publiée tout de suite. Pour changer ce délai : `ISSACHANEL_JOURS` dans `netlify.toml`. Surveillez la consommation dans Netlify (*Usage*), surtout si le site a beaucoup de visiteurs.

**Méthode rapide : glisser-déposer.** Ouvrez [app.netlify.com/drop](https://app.netlify.com/drop) et déposez le fichier `issachanel-netlify.zip` (ou le dossier `dist/site` créé par `node scripts/preparer.mjs`). Le site est en ligne en quelques secondes, mais son catalogue reste figé : il faut redéposer une nouvelle copie pour le mettre à jour. Dans ce mode, l'adresse du site est inconnue au moment de la préparation : la page n'indique donc pas d'adresse officielle.

## 3. Changer les textes, le nom et les couleurs

| Quoi | Où |
|---|---|
| Tous les textes de l'application et des pages | `textes.js` (une ligne par texte ; `{app}` est remplacé par le nom) |
| Le nom affiché dans l'application | `main.js`, tout en haut : `CONFIG.nom` |
| Les couleurs | `main.js` : `CONFIG.couleurs` (appliquées au démarrage) et `style.css`, bloc `:root` (valeurs de départ, à garder identiques) |
| Les couleurs des profils | `main.js` : `CONFIG.couleursProfils` |
| L'adresse de contact (page « Signaler un contenu ») | `main.js` : `CONFIG.contact`. Vide pour l'instant : le formulaire affiche alors qu'aucune adresse n'est configurée. |
| Les liens vers les sites officiels et applications | `main.js` : `CONFIG.applications` |
| Les pages légales | `pages/*.html` : complétez chaque passage marqué **[à compléter : …]** (identité de l'éditeur, adresse, hébergeur…). Rien n'y a été inventé. |

Le nom apparaît aussi, en dur, dans le titre et la description des pages (`index.html`, `pages/*.html`, `404.html`), dans `manifest.webmanifest` et `sw.js`, car les moteurs de recherche et l'installation sur téléphone ne lisent pas le JavaScript. Pour renommer partout d'un coup :

```
grep -rl ISSACHANEL index.html 404.html manifest.webmanifest sw.js main.js pages | xargs sed -i 's/ISSACHANEL/NOUVEAU NOM/g'
```

Si vous changez les couleurs de fond, changez aussi `theme-color` dans `index.html`, `404.html` et `manifest.webmanifest`, et vérifiez le contraste (au moins 4,5 pour 1 pour le texte).

## 4. Le test des chaînes

### Comment une chaîne est choisie

1. **Collecte** (`scripts/collecter.mjs`) : listes par pays d'iptv-org, base de données iptv-org, listes Free-TV. Les pays francophones passent en premier. Sont écartés d'office : adresses IP brutes, liens de type compte IPTV (`/utilisateur/motdepasse/numéro`), pages YouTube, Twitch ou Dailymotion, flux qui exigent des en-têtes spéciaux, chaînes fermées, remplacées ou pour adultes, chaînes payantes connues (`scripts/payantes.txt`), retraits demandés par un ayant droit (`scripts/retraits-manuels.txt`). La liste des écartées et la raison sont dans `data/ecartees.json`.
2. **Test technique** (`scripts/tester.mjs`, 8 secondes par étape) : liste de lecture, liste des segments, deux premiers segments, puis vérification de l'image et du son avec ffprobe. Résultat : fonctionne, limitée à son pays, instable ou morte.
3. **Test dans un vrai navigateur** (`scripts/tester-navigateur.mjs`) : Chrome sans écran avec hls.js, 10 secondes ; la vidéo doit vraiment avancer.
4. **Décision** (`scripts/construire.mjs`) : une chaîne est affichée si elle a réussi au moins 2 de ses 3 derniers tests (3 passages par jour, donc sur 24 heures). Une chaîne limitée à son pays reste affichée avec la mention « Limitée à son pays ». Après 3 échecs de suite, elle est retirée ; elle revient dès qu'un test réussit de nouveau. Chaque retrait et retour est noté dans `data/retraits.json`.
5. **Rapport** (`scripts/rapport.mjs`) : `data/rapport.md`, avec le nombre de chaînes gardées et écartées par pays, l'état de 2M et ce qui n'a pas pu être testé.

Fichiers produits dans `data/` : `chaines.json` (le catalogue complet), `stats.json` (les chiffres), `catalogue.js` et `pays/*.js` (ce que lit l'application, un fichier par pays chargé à la demande), `sites.js`, `etat-tests.json` (historique), `retraits.json`, `ecartees.json`, `rapport.md`.

### Relancer le test

- **Automatiquement** : le fichier `.github/workflows/catalogue.yml` lance le test trois fois par jour (00 h 23, 08 h 23 et 16 h 23, heure UTC) et enregistre les résultats dans `data/`. GitHub ne lance les tâches planifiées que depuis la branche principale : **le test automatique quotidien ne démarre qu'une fois ce travail fusionné dans `main`.**
- **À la demande** : sur GitHub, onglet *Actions* › *Test des chaînes* › *Run workflow*. Vous pouvez limiter à quelques pays (`be,ma,fr`) ou à `francophones`. Comptez plusieurs heures pour le monde entier.
- **Sur votre ordinateur** : `npm install`, puis `npm run catalogue`. Le test technique a besoin de ffprobe (fourni avec [FFmpeg](https://ffmpeg.org)) ; sans lui, seul le test navigateur est fait.

### Tester depuis la Belgique (votre PC)

Les serveurs de GitHub sont aux États-Unis : certaines chaînes belges ou françaises y sont bloquées alors qu'elles marchent chez vous.

1. Installez [Node.js](https://nodejs.org) et, si possible, [FFmpeg](https://ffmpeg.org).
2. Sous Windows, double-cliquez sur `scripts/tester-chez-moi.bat`. Ailleurs : `npm install` puis `node scripts/tester-chez-moi.mjs`.
3. Le script teste les chaînes des pays francophones depuis votre connexion (environ 600 flux, comptez 20 à 40 minutes) et écrit `data/resultats-belgique.json`.
4. Envoyez ce fichier sur GitHub : page du dépôt › dossier `data` › *Add file* › *Upload files* › *Commit changes*.

Le test automatique suivant en tient compte pendant 3 jours : une chaîne qui échoue depuis GitHub mais fonctionne chez vous compte comme une réussite.

## 5. Retirer une chaîne à la demande d'un ayant droit

Ajoutez une ligne dans `scripts/retraits-manuels.txt` : `id:2M.ma` (identifiant iptv-org) ou une partie du nom. Elle disparaît au test suivant et apparaît dans `data/ecartees.json` avec la raison « retirée à la demande d'un ayant droit ».

## 6. Organisation des fichiers

```
index.html            page unique de l'application
style.css             présentation (couleurs, polices, mise en page téléphone, tablette, ordinateur, télé)
main.js               fonctionnement ; réglages principaux tout en haut (CONFIG)
textes.js             tous les textes
manifest.webmanifest  installation comme application
sw.js                 fonctionnement hors ligne de l'interface (le réseau d'abord, la copie locale en secours)
404.html, robots.txt, sitemap.xml
netlify.toml, _headers réglages Netlify et en-têtes de sécurité
pages/                confidentialité, conditions, cookies, mentions légales, signaler un contenu
assets/fonts/         Bodoni Moda et Jost (licence SIL OFL, fichiers inclus)
assets/img/           icônes, image de partage
assets/vendor/        copie locale de hls.js 1.7.4 (licence Apache 2.0), utilisée si le CDN ne répond pas
data/                 résultats des tests (générés, ne pas modifier à la main)
scripts/              collecte, tests, construction du catalogue, serveur local
```

## 7. Données personnelles

Aucun compte, aucun cookie, aucune mesure d'audience. Les profils, favoris, historiques et enregistrements restent dans le navigateur de l'appareil (stockage local et IndexedDB). En revanche, en regardant une chaîne ou une radio, votre adresse IP est envoyée au serveur de cette chaîne, au service Radio Browser et au CDN jsDelivr (qui fournit hls.js) : c'est indiqué dans la page Confidentialité.
