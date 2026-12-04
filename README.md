# BRAIN

Un deuxième cerveau pour organiser sa vie et son argent. Site statique : HTML, CSS et JS, sans build.

## Ouvrir en local
Les modules JS ne marchent pas en double-cliquant sur le fichier. Lance un petit serveur :

```bash
python3 -m http.server 8080
# puis ouvre http://localhost:8080
```

## Où changer quoi
- **Couleurs, vitesses, poses du cerveau, ID analytics** : bloc `CONFIG` en haut de `main.js`.
- **Textes de la landing** (4 langues) : objet `TEXTS` dans `main.js`.
- **Textes de l'appli** : appel `B.extend({...})` en haut de `app.js`.
- **Palette CSS et thème clair** : variables `:root` en haut de `style.css`.
- **Pages légales** : `privacy.html` et `cgu.html` (un bloc par langue). Remplace l'adresse `contact@brain.example.com`.
- **Domaine** : remplace `https://brain.example.com` dans les balises meta, `sitemap.xml` et `robots.txt`.

## Mettre en ligne
- **Netlify** : glisse le dossier sur app.netlify.com/drop. `netlify.toml` force HTTPS et ajoute les en-têtes de sécurité.
- **Hébergeur Apache** (OVH, o2switch...) : envoie les fichiers par FTP, `.htaccess` force HTTPS et sert `404.html`.
- **GitHub Pages** : active Pages sur la branche, puis coche « Enforce HTTPS ».

## Vitesse de page
- Ajoute `?perf` à l'URL : LCP, CLS et temps de chargement s'affichent dans la console.
- Mesure Lighthouse faite en local (sans compression gzip, rendu 3D logiciel) : bureau 89 en performance ; mobile 46 en performance ; 100 en accessibilité, bonnes pratiques et SEO. En ligne, la compression du CDN et de l'hébergeur fait mieux.

L'ancienne appli IPTV est rangée dans `legacy-iptv/`.
