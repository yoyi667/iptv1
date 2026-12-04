# BRAIN : choix validés (mémoire du projet)

Ce fichier garde les décisions déjà prises, pour ne pas les redemander.

## Identité
- Nom : BRAIN, un deuxième cerveau inspiré d'Obsidian pour organiser sa vie et son argent.
- Public : étudiants d'abord, puis actifs et parents.
- Slogan : « Propose-m'en 3, j'en choisis un. »
- Langues : français par défaut, puis EN, RU, ES (dictionnaire JS maison).

## Palette retenue : A « Encre et ambre »
| Rôle | Couleur |
|---|---|
| Fond | `#0F1014` |
| Texte | `#EEE8DC` |
| Accent ambre | `#E3A33B` |
| Réseau lavande | `#8B93F0` |

La palette B « Papier et sauge » (`#F3EFE6`, `#1C1E1A`, `#3E7A5A`, `#B9543A`) existe seulement comme thème clair dans l'appli.

## Typographies (auto-hébergées, licence OFL)
- Titres : Unbounded (latin + cyrillique).
- Texte : Onest (latin + cyrillique).

## Plan de la landing (7 sections)
1. Hero : cerveau de trois quarts, rotation lente.
2. Le bazar : le cerveau penche, fond gris froid, particules qui s'éparpillent.
3. Notes et tâches : profil gauche, lobe frontal allumé, graphe de liens.
4. Budget : vue arrière de trois quarts, lobe pariétal ambre, compteur.
5. Épargne : cerveau plus gros vu de dessus, lobe occipital qui pulse, compteur.
6. « Propose-m'en 3 » : trois synapses sortent, une seule reste.
7. CTA : cerveau de face, toutes les zones allumées, bouton unique vers `app.html`.

## Anatomie du cerveau 3D (plan avant code)
Repère : +Z = avant (front), +Y = haut, X = gauche/droite.
- Deux hémisphères : sphères déformées en ellipsoïdes (demi-largeur 0,58, demi-hauteur 0,78 en haut et 0,55 en bas, demi-longueur 1), face interne aplatie, fissure longitudinale de 0,04 entre les deux.
- Circonvolutions : bruit simplex « en crêtes » (deux octaves, domaine déformé) appliqué le long de la normale ; les sillons sont teintés plus sombres.
- Sillons marqués : scissure latérale (sépare le temporal) et sillon central (sépare frontal et pariétal).
- Lobes, attribués par sommet : frontal (devant le sillon central), pariétal (haut arrière), temporal (sous la scissure latérale, bombé vers le bas), occipital (pointe arrière).
- Cervelet : ellipsoïde aplati sous l'occipital, lamelles horizontales fines, encoche au milieu.
- Tronc cérébral : cylindre effilé incliné vers l'arrière.
- Chaque lobe peut s'allumer seul (couleur émissive par sommet) ; un liseré lavande (effet Fresnel) détache la silhouette du fond.

## Hébergement
- Site statique, aucun serveur. HTTPS forcé via `netlify.toml` ou `.htaccess`.
- Domaine provisoire : `https://brain.example.com` (à remplacer dans les balises meta, `sitemap.xml` et `robots.txt`).
- Analytics : Plausible, chargé seulement après accord, ID à renseigner en haut de `main.js`.
