'use strict';
/* ============================================================================
   ISSACHANEL : application de télévision et de radio gratuites.
   Aucun serveur applicatif : tout se passe dans le navigateur.
   ============================================================================ */

/* ----------------------------------------------------------------------------
   RÉGLAGES PRINCIPAUX : c'est ici que l'on change le nom, les couleurs,
   les durées et les limites. Les textes sont dans textes.js.
   ---------------------------------------------------------------------------- */
const CONFIG = {
  // Nom de l'application, affiché partout (toujours en majuscules).
  nom: 'ISSACHANEL',

  // Couleurs (palette A). Contrastes calculés sur le fond encre :
  // ivoire 17,3:1, champagne 8,8:1, pierre 5,5:1 (niveau AA atteint pour tous les textes).
  couleurs: { encre: '#0A0A0B', ivoire: '#F4EFE6', champagne: '#C8A96A', pierre: '#8C877E' },

  // Couleurs proposées pour les profils (texte posé dessus : encre ou ivoire selon le contraste).
  couleursProfils: [
    { fond: '#F4EFE6', texte: '#0A0A0B' }, { fond: '#C8A96A', texte: '#0A0A0B' },
    { fond: '#8C877E', texte: '#0A0A0B' }, { fond: '#8A3B45', texte: '#F4EFE6' },
    { fond: '#6F7D63', texte: '#0A0A0B' }, { fond: '#34405C', texte: '#F4EFE6' }
  ],

  profilsMax: 6,                 // nombre de profils par appareil
  historiqueMax: 60,             // chaînes gardées dans « Récents »
  sautMax: 5,                    // essais maximum du saut automatique
  delaiSaut: 2500,               // attente avant de passer à la chaîne suivante (ms)
  delaiDemarrage: 15000,         // une chaîne qui ne démarre pas dans ce délai est en échec (ms)
  enregistrementMax: 90 * 60,    // durée maximale d'un enregistrement (secondes) : 1 h 30
  lignesParSection: 150,         // chaînes affichées par pays avant « Afficher plus »
  resultatsRechercheMax: 300,    // résultats affichés pour une recherche
  dureeCache: 7 * 864e5,         // une chaîne signalée reste cachée 7 jours (ms)
  testParalleles: 10,            // tests simultanés pour « Tester depuis ma connexion »
  testDelai: 8000,               // délai d'un test de chaîne (ms)
  pixelRatioMax: 2,              // limite la résolution demandée sur les écrans très denses
  osdDuree: 3200,                // affichage du numéro de chaîne (ms)
  paysOuvertsParDefaut: ['be', 'ma'],

  // Bibliothèque de lecture HLS : version précise, avec empreinte de sécurité, et copie locale de secours.
  hls: {
    cdn: 'https://cdn.jsdelivr.net/npm/hls.js@1.7.4/dist/hls.min.js',
    integrite: 'sha384-p9vgU/7IYJWd3I4STrtqxqR/2cAQlhIX7D/HrTnIMEjjcUox165b7se7sxmm3zDg',
    local: 'assets/vendor/hls.min.js'
  },

  // Service radio gratuit (Radio Browser) : plusieurs serveurs, essayés dans l'ordre.
  // Seuls les serveurs qui autorisent l'appel depuis une page web (en-tête CORS) sont utiles ici ;
  // la vérification des liens sur GitHub le contrôle chaque semaine.
  radio: ['https://de2.api.radio-browser.info', 'https://de1.api.radio-browser.info'],

  // Applications et services officiels (liens externes).
  applications: [
    { nom: 'RTBF Auvio', url: 'https://auvio.rtbf.be/', note: 'Belgique' },
    { nom: 'RTL Play', url: 'https://www.rtlplay.be/', note: 'Belgique' },
    { nom: 'VRT MAX', url: 'https://www.vrt.be/vrtmax/', note: 'Belgique' },
    { nom: 'VTM GO', url: 'https://www.vtmgo.be/', note: 'Belgique' },
    { nom: 'ARTE', url: 'https://www.arte.tv/fr/', note: 'Europe' },
    { nom: 'RTS Play', url: 'https://www.rts.ch/play/', note: 'Suisse' },
    { nom: 'YouTube', url: 'https://www.youtube.com/', note: 'Lien' },
    { nom: 'Netflix', url: 'https://www.netflix.com/', note: 'Lien, compte payant' },
    { nom: 'Disney+', url: 'https://www.disneyplus.com/', note: 'Lien, compte payant' },
    { nom: 'Prime Vidéo', url: 'https://www.primevideo.com/', note: 'Lien, compte payant' }
  ],

  // Adresse de contact pour les demandes de retrait (page « Signaler un contenu »). À compléter.
  contact: '',
  signalementsParHeure: 3,       // limite d'envois du formulaire de signalement

  // Pages d'information (chemins depuis la racine du site).
  pages: [
    ['confidentialite', 'pages/confidentialite.html'], ['conditions', 'pages/conditions.html'],
    ['cookies', 'pages/cookies.html'], ['mentions', 'pages/mentions-legales.html'],
    ['signalerContenu', 'pages/signaler.html']
  ]
};

(function () {
  /* --------------------------------------------------------------------------
     Outils
     -------------------------------------------------------------------------- */
  const TX = window.TEXTES || {};
  const racine = document.documentElement;
  const $ = id => document.getElementById(id);
  // Texte traduit, avec remplacement des {variables} ; {app} vaut toujours le nom.
  function t(cle, vars) {
    const s = TX[cle];
    if (s == null) return cle;
    return String(s).replace(/\{(\w+)\}/g, (m, k) => k === 'app' ? CONFIG.nom : (vars && vars[k] != null ? vars[k] : m));
  }
  const normaliser = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const nombre = n => Number(n).toLocaleString(TX.langue || 'fr-BE');
  const dateLongue = d => new Date(d).toLocaleDateString(TX.langue || 'fr-BE', { day: 'numeric', month: 'long', year: 'numeric' });

  // Stockage sur l'appareil (préférences). Rien n'est envoyé à un serveur.
  const PREFIXE = 'issachanel.';
  const stock = {
    lire(k, d) { try { const v = localStorage.getItem(PREFIXE + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    ecrire(k, v) { try { localStorage.setItem(PREFIXE + k, JSON.stringify(v)); } catch (e) { /* stockage plein ou interdit */ } },
    suppr(k) { try { localStorage.removeItem(PREFIXE + k); } catch (e) {} }
  };
  const session = {
    lire(k) { try { return sessionStorage.getItem(PREFIXE + k); } catch (e) { return null; } },
    ecrire(k, v) { try { sessionStorage.setItem(PREFIXE + k, v); } catch (e) {} }
  };

  // Création rapide d'un élément.
  function el(tag, attrs, ...enfants) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of enfants) if (c != null) e.append(c);
    return e;
  }
  const ETOILE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.8l2.75 5.95 6.5.7-4.85 4.4 1.35 6.4L12 17l-5.75 3.25 1.35-6.4L2.75 9.45l6.5-.7z"/></svg>';

  /* --------------------------------------------------------------------------
     Nom, couleurs et textes (aussi sur les pages d'information)
     -------------------------------------------------------------------------- */
  Object.entries(CONFIG.couleurs).forEach(([k, v]) => racine.style.setProperty('--' + k, v));
  document.querySelectorAll('[data-nom]').forEach(e => { e.textContent = CONFIG.nom; });
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); });
  document.querySelectorAll('[data-t-placeholder]').forEach(e => { e.placeholder = t(e.dataset.tPlaceholder); });
  document.querySelectorAll('[data-t-title]').forEach(e => { e.title = t(e.dataset.tTitle); });
  document.querySelectorAll('[data-t-aria]').forEach(e => { e.setAttribute('aria-label', t(e.dataset.tAria)); });
  const base = document.body.dataset.base || '';
  document.querySelectorAll('[data-pied]').forEach(nav => {
    nav.replaceChildren(...CONFIG.pages.map(([cle, href]) => el('a', { href: base + href, text: t(cle) })));
  });

  // Modes télé et léger : réglages de l'appareil, communs à tous les profils.
  const ua = navigator.userAgent;
  const estTele = /Tizen|Web0S|WebOS|SMART-?TV|SmartTV|Android TV|AFT[A-Z]|GoogleTV|BRAVIA|VIDAA|HbbTV|CrKey|NetCast/i.test(ua);
  let tele = stock.lire('tele', estTele);
  let leger = stock.lire('leger', estTele || (navigator.deviceMemory > 0 && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 2));
  racine.classList.toggle('tele', !!tele);
  racine.classList.toggle('leger', !!leger);

  // Copie d'aperçu publiée dans Claude (scripts/preparer.mjs --apercu) : le cadre sécurisé de Claude
  // bloque toute vidéo, image ou donnée venant d'un autre site. On peut parcourir, pas regarder.
  const APERCU = window.ISSACHANEL_APERCU === true;

  if (!APERCU && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register(base + 'sw.js').catch(() => {});
  }

  // Pages d'information : rien d'autre à faire.
  if (!$('app')) { if ($('form-signaler')) formulaireSignalement(); return; }

  // Formulaire « Signaler un contenu » : validation, champ piège, délai minimal et limite d'envois.
  function formulaireSignalement() {
    const f = $('form-signaler'), ouvert = Date.now();
    const adr = $('contact-adresse');
    if (CONFIG.contact) adr.replaceChildren(el('a', { href: 'mailto:' + CONFIG.contact, text: CONFIG.contact }));
    else adr.replaceChildren(el('span', { class: 'a-completer', text: t('sgContactManquant') }));
    f.addEventListener('submit', e => {
      e.preventDefault();
      const champs = { nom: $('sg-nom'), email: $('sg-email'), chaine: $('sg-chaine'), message: $('sg-message') };
      Object.values(champs).forEach(c => c.removeAttribute('aria-invalid'));
      const erreur = (c, cle) => { $('sg-erreur').textContent = t(cle); if (c) { c.setAttribute('aria-invalid', 'true'); c.focus(); } };
      $('sg-erreur').textContent = ''; $('sg-etat').textContent = '';
      if ($('sg-site').value) { $('sg-etat').textContent = t('sgPrepare'); return; }            // robot : on ne fait rien
      if (champs.nom.value.trim().length < 2) return erreur(champs.nom, 'sgNom');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(champs.email.value.trim())) return erreur(champs.email, 'sgEmail');
      if (champs.chaine.value.trim().length < 2) return erreur(champs.chaine, 'sgChaine');
      if (champs.message.value.trim().length < 10) return erreur(champs.message, 'sgMessage');
      if (Date.now() - ouvert < 4000) return erreur(null, 'sgTropVite');
      const envois = stock.lire('signalements', []).filter(x => Date.now() - x < 36e5);
      if (envois.length >= CONFIG.signalementsParHeure) return erreur(null, 'sgLimite');
      if (!CONFIG.contact) return erreur(null, 'sgContactManquant');
      stock.ecrire('signalements', envois.concat(Date.now()));
      const corps = [t('sgCorpsIntro', { app: CONFIG.nom }), '', 'Nom : ' + champs.nom.value.trim(), 'E-mail : ' + champs.email.value.trim(),
        'Chaîne : ' + champs.chaine.value.trim(), 'Qualité : ' + $('sg-qualite').value, '', champs.message.value.trim()].join('\n');
      location.href = 'mailto:' + CONFIG.contact + '?subject=' + encodeURIComponent(t('sgSujet', { chaine: champs.chaine.value.trim() })) + '&body=' + encodeURIComponent(corps);
      $('sg-etat').textContent = t('sgPrepare');
    });
  }

  /* --------------------------------------------------------------------------
     Catalogue (généré chaque jour par les scripts de test)
     -------------------------------------------------------------------------- */
  const CAT = window.ISSACHANEL_CATALOGUE || { date: null, total: 0, pays: [], cartes: [] };
  const PAYS = CAT.pays.map(p => Object.assign({}, p));
  let cumul = 0;
  PAYS.forEach(p => { p.debut = cumul + 1; cumul += p.n; });
  const paysParCode = new Map(PAYS.map(p => [p.code, p]));
  const donnees = {};          // code pays -> liste des chaînes
  const parId = new Map();     // identifiant -> chaîne
  const enChargement = {};
  const version = encodeURIComponent(CAT.date || '0');

  // Charge les chaînes d'un pays (fichier data/pays/xx.js), une seule fois.
  function chargerPays(code) {
    if (donnees[code]) return Promise.resolve(donnees[code]);
    if (enChargement[code]) return enChargement[code];
    const p = paysParCode.get(code);
    if (!p) return Promise.resolve([]);
    if (!p.n) { donnees[code] = []; return Promise.resolve([]); }
    enChargement[code] = new Promise(ok => {
      const s = el('script', { src: 'data/pays/' + code + '.js?v=' + version });
      s.onload = () => {
        const l = ((window.ISSACHANEL_PAYS || {})[code] || []).map((c, k) => Object.assign(c, { pays: code, num: p.debut + k }));
        l.forEach(c => parId.set(c.i, c));
        donnees[code] = l; delete enChargement[code]; ok(l);
      };
      s.onerror = () => { delete enChargement[code]; ok([]); };
      document.head.append(s);
    });
    return enChargement[code];
  }

  /* --------------------------------------------------------------------------
     Parcours : chargement, accueil, profils, application
     -------------------------------------------------------------------------- */
  let profils = stock.lire('profils', []);
  let profilActif = null;
  const ecrans = { accueil: $('accueil'), profils: $('profils'), app: $('app') };

  function montrer(nom) {
    Object.entries(ecrans).forEach(([k, e]) => { e.hidden = k !== nom; });
    session.ecrire('etape', nom);
    document.body.className = 'etat-' + nom;
  }
  function finChargement() { const c = $('chargement'); c.classList.add('fini'); setTimeout(() => c.remove(), 900); }

  // Accueil : nombre réel de chaînes vérifiées et date du dernier test.
  function preparerAccueil() {
    const n = CAT.total || 0;
    $('accueil-nombre').textContent = !n || !CAT.date ? t('accueilAucune')
      : t(n === 1 ? 'accueilNombreUn' : 'accueilNombre', { n: nombre(n), date: dateLongue(CAT.date) });
    if (APERCU) $('accueil-nombre').after(el('p', { class: 'accueil-nombre note-apercu', text: t('apercuAccueil') }));
    if (!leger) $('accueil').classList.add('anime');
  }
  $('btn-entrer').addEventListener('click', () => { montrer('profils'); dessinerProfils(); focusPremier($('profils')); });

  function focusPremier(zone) { const b = zone.querySelector('button, [href], input, select'); if (b) b.focus(); }

  // Profils (prénom et couleur, enregistrés sur l'appareil)
  let edition = false, profilEdite = null, couleurChoisie = 0;
  function monogramme(p, classe) {
    const c = CONFIG.couleursProfils[p.c] || CONFIG.couleursProfils[0];
    const m = el('span', { class: 'monogramme' + (classe ? ' ' + classe : ''), 'aria-hidden': 'true', text: (p.nom.trim()[0] || '?').toUpperCase() });
    m.style.background = c.fond; m.style.color = c.texte;
    return m;
  }
  function dessinerProfils() {
    const ul = $('profils-liste'); ul.replaceChildren();
    $('profils').classList.toggle('edition', edition);
    profils.forEach(p => {
      ul.append(el('li', null, el('button', {
        class: 'profil', type: 'button', 'aria-label': t(edition ? 'modifierProfil' : 'ouvrirProfil', { nom: p.nom }),
        onclick: () => edition ? ouvrirProfil(p) : choisirProfil(p)
      }, monogramme(p), el('span', { class: 'profil-nom', text: p.nom }))));
    });
    if (profils.length < CONFIG.profilsMax) {
      ul.append(el('li', null, el('button', { class: 'profil', type: 'button', onclick: () => ouvrirProfil(null) },
        el('span', { class: 'monogramme ajout', 'aria-hidden': 'true', text: '+' }), el('span', { class: 'profil-nom', text: t('ajouterProfil') }))));
    }
    $('btn-gerer').textContent = edition ? t('terminer') : t('gererProfils');
    $('btn-gerer').hidden = !profils.length;
  }
  $('btn-gerer').addEventListener('click', () => { edition = !edition; dessinerProfils(); });

  function dessinerCouleurs() {
    const z = $('profil-couleurs'); z.replaceChildren();
    CONFIG.couleursProfils.forEach((c, i) => {
      const b = el('button', { type: 'button', class: 'pastille', 'aria-pressed': String(i === couleurChoisie), 'aria-label': (TX.couleurNom || [])[i] || String(i + 1),
        onclick: () => { couleurChoisie = i; dessinerCouleurs(); z.children[i].focus(); } });
      b.style.background = c.fond; z.append(b);
    });
  }
  function ouvrirProfil(p) {
    profilEdite = p; couleurChoisie = p ? p.c : profils.length % CONFIG.couleursProfils.length;
    $('profil-titre').textContent = p ? t('modifierCeProfil') : t('nouveauProfil');
    $('profil-nom').value = p ? p.nom : ''; $('profil-erreur').textContent = '';
    $('btn-suppr-profil').hidden = !p;
    dessinerCouleurs(); $('dlg-profil').showModal(); $('profil-nom').focus();
  }
  $('form-profil').addEventListener('submit', e => {
    e.preventDefault();
    const nom = $('profil-nom').value.trim();
    if (!nom) { $('profil-erreur').textContent = t('prenomManquant'); $('profil-nom').focus(); return; }
    let premier = false;
    if (profilEdite) { profilEdite.nom = nom; profilEdite.c = couleurChoisie; }
    else { premier = !profils.length; profils.push({ id: 'p' + Date.now().toString(36), nom, c: couleurChoisie }); }
    stock.ecrire('profils', profils); $('dlg-profil').close();
    if (premier) { choisirProfil(profils[0]); return; }
    dessinerProfils();
  });
  $('btn-suppr-profil').addEventListener('click', () => {
    const p = profilEdite; if (!p || !confirm(t('confirmerSuppressionProfil', { nom: p.nom }))) return;
    try { Object.keys(localStorage).filter(k => k.startsWith(PREFIXE + 'p.' + p.id + '.')).forEach(k => localStorage.removeItem(k)); } catch (e) {}
    supprimerEnregsProfil(p.id);
    profils = profils.filter(x => x !== p); stock.ecrire('profils', profils);
    if (stock.lire('profil', '') === p.id) stock.suppr('profil');
    if (!profils.length) edition = false;
    $('dlg-profil').close(); dessinerProfils();
  });
  function choisirProfil(p) { stock.ecrire('profil', p.id); session.ecrire('etape', 'app'); demarrerApp(p); }

  // Fermeture des fenêtres par leurs boutons « Fermer » ou « Annuler »
  document.querySelectorAll('dialog').forEach(d => {
    d.addEventListener('click', e => {
      if (e.target.closest('[data-fermer]')) d.close();
      else if (e.target === d && !d.classList.contains('sommaire')) d.close(); // clic sur le fond
    });
  });

  /* --------------------------------------------------------------------------
     Application
     -------------------------------------------------------------------------- */
  const video = $('video'), liste = $('liste');
  let pk = k => k;                       // clé de stockage propre au profil
  let onglet = 'chaines', courante = null, hls = null, hlsPret = null;
  let favListes = {}, listeActive = '', favIds = new Set();
  let ouverts = new Set(), cachees = {}, voirCachees = false, perso = [];
  let affiches = [];                     // chaînes affichées dans l'onglet en cours (pour zapper)
  let lignesMontrees = {};               // pays -> nombre de lignes affichées
  let demarre = false;

  function demarrerApp(p) {
    if (demarre) { location.reload(); return; }
    demarre = true; profilActif = p;
    pk = k => 'p.' + p.id + '.' + k;
    favListes = stock.lire(pk('listes'), null) || { [t('listeParDefaut')]: [] };
    listeActive = stock.lire(pk('listeActive'), Object.keys(favListes)[0]);
    if (!favListes[listeActive]) listeActive = Object.keys(favListes)[0];
    favIds = new Set(favListes[listeActive].map(f => f.i));
    const ouv = stock.lire(pk('ouverts'), null);
    ouverts = new Set(ouv || CONFIG.paysOuvertsParDefaut.filter(c => paysParCode.has(c)));
    if (!ouverts.size && PAYS[0]) ouverts.add(PAYS[0].code);
    cachees = stock.lire('cachees', {});
    Object.keys(cachees).forEach(k => { if (Date.now() - cachees[k] > CONFIG.dureeCache) delete cachees[k]; });
    perso = stock.lire('perso', []);
    autoSaut = stock.lire('auto', true);
    $('btn-auto').setAttribute('aria-pressed', String(autoSaut));

    const m = monogramme(p); const b = $('btn-profil');
    b.replaceChildren(m.textContent); b.style.background = m.style.background; b.style.color = m.style.color;
    b.setAttribute('aria-label', t('changerProfil', { nom: p.nom }));
    $('menu-catalogue').textContent = CAT.date ? t('catalogueInfo', { date: dateLongue(CAT.date), n: nombre(CAT.total) }) : t('accueilAucune');
    majMenuBascules();
    majListes();
    montrer('app');
    detecterOutils();
    Promise.all([...ouverts].map(chargerPays)).then(() => { dessiner(); reprendre(); });
    dessiner();
  }

  /* ---------- Liste des chaînes ---------- */
  const estCachee = c => !!cachees[c.i];
  const nomPays = code => (paysParCode.get(code) || {}).nom || code.toUpperCase();
  function infoChaine(c) {
    const parties = [];
    if (onglet !== 'chaines' || rechercheActive()) parties.push(c.pays === 'perso' ? t('mesChaines') : nomPays(c.pays));
    if (c.c) parties.push(c.c);
    const span = el('span', { class: 'chaine-info', text: parties.join(', ') });
    if (c.x) { if (parties.length) span.append(', '); span.append(el('span', { class: 'marque-limitee', title: t('limiteeAide'), text: t('limitee') })); }
    return span;
  }
  function logo(c) {
    const initiales = (c.n || '?').replace(/[^A-Za-z0-9À-ÿ ]/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map(m => m[0]).join('').toUpperCase() || 'TV';
    if (!c.l) return el('span', { class: 'logo sans', 'aria-hidden': 'true', text: initiales });
    // Les initiales restent visibles tant que le logo n'est pas arrivé, et remplacent un logo introuvable.
    const img = el('img', { src: c.l, alt: '', loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer', width: '44', height: '44' });
    const texte = el('span', { text: initiales });
    const cadre = el('span', { class: 'logo sans attente', 'aria-hidden': 'true' }, texte, img);
    img.addEventListener('load', () => { cadre.className = 'logo'; texte.remove(); }, { once: true });
    img.addEventListener('error', () => { cadre.className = 'logo sans'; img.remove(); }, { once: true });
    return cadre;
  }
  function ligne(c) {
    const fav = favIds.has(c.i), courant = courante && courante.i === c.i;
    const li = el('li', { class: 'chaine' + (courant ? ' courante' : '') + (estCachee(c) ? ' cachee' : ''), 'data-id': c.i });
    li.append(el('button', { class: 'chaine-lire', type: 'button', 'data-action': 'lire', 'aria-current': courant ? 'true' : null },
      el('span', { class: 'chaine-num', text: c.num ? String(c.num) : '' }), logo(c),
      el('span', null, el('span', { class: 'chaine-nom', text: c.n }), infoChaine(c))));
    const etoile = el('button', { class: 'etoile', type: 'button', 'data-action': 'fav', 'aria-pressed': String(fav),
      'aria-label': t(fav ? 'retirerFavori' : 'ajouterFavori', { nom: c.n }) });
    etoile.innerHTML = ETOILE; li.append(etoile);
    if (c.pays === 'perso') li.append(el('button', { class: 'etoile', type: 'button', 'data-action': 'suppr', 'aria-label': t('supprimerMaChaine', { nom: c.n }), text: '×' }));
    return li;
  }
  function vide(texte) { return el('p', { class: 'vide-liste', text: texte }); }
  const rechercheActive = () => !!$('recherche').value.trim();

  function majBilan() {
    const n = Object.values(donnees).flat().concat(perso).filter(estCachee).length;
    const b = $('bilan');
    if (testEnCours) return;
    b.hidden = !n || onglet !== 'chaines';
    if (n) b.replaceChildren(t('cachees', { n }), el('button', { class: 'lien', type: 'button', 'data-action': 'voir-cachees', text: voirCachees ? t('recacher') : t('voirCachees') }));
  }

  function dessiner() {
    if (!demarre) return;
    const haut = liste.scrollTop;
    $('choix-liste').hidden = onglet !== 'favoris';
    majBilan();
    if (onglet === 'enregs') { dessinerEnregs(); return; }
    const q = normaliser($('recherche').value.trim());
    const frag = document.createDocumentFragment();
    affiches = [];
    const garde = c => voirCachees || !estCachee(c);

    if (onglet === 'favoris' || onglet === 'recents') {
      const source = onglet === 'favoris' ? favListes[listeActive] : stock.lire(pk('histo'), []);
      const l = source.map(f => parId.get(f.i) || f).filter(c => !q || normaliser(c.n).includes(q));
      if (!l.length) frag.append(vide(q ? t('aucunResultat') : t(onglet === 'favoris' ? 'aucunFavori' : 'aucunRecent')));
      else frag.append(el('ul', { class: 'section-corps' }, ...l.map(ligne)));
      affiches = l;
    } else if (q) {
      // Recherche : charge progressivement tous les pays, puis filtre sans accents.
      const manquants = PAYS.filter(p => !donnees[p.code] && p.n);
      if (manquants.length) {
        frag.append(el('p', { class: 'attente', text: t('rechercheEnCours', { n: PAYS.length - manquants.length, total: PAYS.length }) }));
        Promise.all(manquants.slice(0, 8).map(p => chargerPays(p.code))).then(() => { if (normaliser($('recherche').value.trim()) === q) dessiner(); });
      }
      const res = perso.concat(...PAYS.map(p => donnees[p.code] || [])).filter(c => garde(c) && normaliser(c.n + ' ' + (c.c || '')).includes(q));
      if (!res.length && !manquants.length) frag.append(vide(t('aucunResultat')));
      affiches = res.slice(0, CONFIG.resultatsRechercheMax);
      if (affiches.length) frag.append(el('ul', { class: 'section-corps' }, ...affiches.map(ligne)));
    } else {
      if (!CAT.total && !perso.length) frag.append(vide(t('catalogueVide')));
      if (perso.length) frag.append(section({ code: 'perso', nom: t('mesChaines'), n: perso.length }, perso.filter(garde), 'h3'));
      let titre = null;
      PAYS.forEach(p => {
        const groupe = p.fr ? t('chainesFrancophones') : t('chainesMonde');
        if (groupe !== titre) { titre = groupe; frag.append(el('h3', { class: 'groupe-titre', text: groupe })); }
        frag.append(section(p, donnees[p.code] ? donnees[p.code].filter(garde) : null));
      });
    }
    liste.replaceChildren(frag);
    liste.scrollTop = haut;
  }

  // Une section repliable par pays, avec son nombre de chaînes.
  function section(p, chaines, niveau) {
    const ouvert = ouverts.has(p.code), idCorps = 'corps-' + p.code;
    const frag = document.createDocumentFragment();
    frag.append(el(niveau || 'h4', { class: 'section-tete' }, el('button', {
      class: 'section-bouton', type: 'button', 'data-action': 'section', 'data-pays': p.code, 'aria-expanded': String(ouvert), 'aria-controls': idCorps
    }, el('span', { class: 'section-nom', text: p.nom }), el('span', { class: 'section-n', text: nombre(p.n) }), el('span', { class: 'section-signe', 'aria-hidden': 'true' }))));
    if (!ouvert) return frag;
    const corps = el('ul', { class: 'section-corps', id: idCorps });
    (CAT.cartes || []).filter(c => c.pays === p.code).forEach(c => corps.append(carteOfficielle(c)));
    if (!chaines) {
      corps.append(el('li', { class: 'attente', text: t('chargementPays', { pays: p.nom }) }));
      chargerPays(p.code).then(dessiner);
    } else {
      const max = lignesMontrees[p.code] || CONFIG.lignesParSection;
      chaines.slice(0, max).forEach(c => { corps.append(ligne(c)); affiches.push(c); });
      if (chaines.length > max) corps.append(el('li', null, el('button', { class: 'bouton plus', type: 'button', 'data-action': 'plus', 'data-pays': p.code,
        text: t('afficherPlus', { n: nombre(Math.min(CONFIG.lignesParSection, chaines.length - max)) }) })));
    }
    frag.append(corps);
    return frag;
  }
  // Carte vers le direct officiel d'une chaîne exigée sans flux vérifié (ex. 2M).
  function carteOfficielle(c) {
    return el('li', { class: 'chaine chaine-officielle' }, el('a', { class: 'chaine-lire', href: c.site, target: '_blank', rel: 'noopener', title: t('carteOfficielleAide', { nom: c.nom }) },
      el('span', { class: 'chaine-num' }), el('span', { class: 'logo sans', 'aria-hidden': 'true', text: c.nom.slice(0, 2) }),
      el('span', null, el('span', { class: 'chaine-nom', text: c.nom }), el('span', { class: 'chaine-info', text: t('carteOfficielle') + ' ' + t('nouvelOnglet') }))));
  }

  liste.addEventListener('click', e => {
    const b = e.target.closest('[data-action]'); if (!b) return;
    const a = b.dataset.action, li = b.closest('.chaine'), id = li && li.dataset.id;
    const c = id ? trouver(id) : null;
    if (a === 'section') {
      const code = b.dataset.pays;
      ouverts.has(code) ? ouverts.delete(code) : ouverts.add(code);
      stock.ecrire(pk('ouverts'), [...ouverts]); dessiner();
      const nb = liste.querySelector('[data-pays="' + code + '"]'); if (nb) nb.focus();
    } else if (a === 'plus') {
      const code = b.dataset.pays; lignesMontrees[code] = (lignesMontrees[code] || CONFIG.lignesParSection) + CONFIG.lignesParSection; dessiner();
    } else if (a === 'lire' && c) { jouer(c); if (tele) $('ecran-video').focus(); }
    else if (a === 'fav' && c) basculerFav(c);
    else if (a === 'suppr' && c) { perso = perso.filter(x => x.i !== c.i); stock.ecrire('perso', perso); dessiner(); }
    else if (a === 'voir-cachees') { voirCachees = !voirCachees; dessiner(); }
  });
  $('bilan').addEventListener('click', e => { if (e.target.closest('[data-action="voir-cachees"]')) { voirCachees = !voirCachees; dessiner(); } });
  function trouver(id) {
    return parId.get(id) || perso.find(c => c.i === id) || (favListes[listeActive] || []).find(c => c.i === id) || stock.lire(pk('histo'), []).find(c => c.i === id) || null;
  }

  let minuteurRecherche = null;
  $('recherche').addEventListener('input', () => {
    clearTimeout(minuteurRecherche);
    minuteurRecherche = setTimeout(() => { if (onglet === 'enregs') choisirOnglet('chaines'); else dessiner(); }, 180);
  });

  // Onglets (avec les flèches gauche et droite, comme le veut le modèle des onglets accessibles)
  const onglets = [...document.querySelectorAll('.onglet')];
  function choisirOnglet(nom, focus) {
    onglet = nom;
    onglets.forEach(o => { const s = o.dataset.onglet === nom; o.setAttribute('aria-selected', String(s)); o.tabIndex = s ? 0 : -1; if (s && focus) o.focus(); });
    liste.setAttribute('aria-labelledby', 'tab-' + nom);
    liste.scrollTop = 0; dessiner();
  }
  onglets.forEach((o, k) => {
    o.addEventListener('click', () => choisirOnglet(o.dataset.onglet));
    o.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault(); e.stopPropagation();
      choisirOnglet(onglets[(k + (e.key === 'ArrowRight' ? 1 : onglets.length - 1)) % onglets.length].dataset.onglet, true);
    });
  });

  /* ---------- Favoris (plusieurs listes nommées) ---------- */
  const resume = c => ({ i: c.i, n: c.n, u: c.u, l: c.l || '', pays: c.pays, num: c.num || 0, c: c.c || '', x: c.x || 0, s: c.s });
  function sauverFavs() { stock.ecrire(pk('listes'), favListes); stock.ecrire(pk('listeActive'), listeActive); }
  function basculerFav(c) {
    const l = favListes[listeActive];
    if (favIds.has(c.i)) { favListes[listeActive] = l.filter(f => f.i !== c.i); favIds.delete(c.i); }
    else { l.push(resume(c)); favIds.add(c.i); }
    sauverFavs(); majEtoileCourante();
    if (onglet === 'favoris') dessiner();
    else liste.querySelectorAll('.chaine[data-id="' + CSS.escape(c.i) + '"] [data-action="fav"]').forEach(b => {
      const on = favIds.has(c.i); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', t(on ? 'retirerFavori' : 'ajouterFavori', { nom: c.n }));
    });
  }
  function majListes() {
    const s = $('sel-liste'); s.replaceChildren();
    Object.keys(favListes).forEach(n => s.append(el('option', { value: n, text: n })));
    s.append(el('option', { value: '__nouvelle', text: t('nouvelleListe') }));
    if (Object.keys(favListes).length > 1) s.append(el('option', { value: '__suppr', text: t('supprimerListe') }));
    s.value = listeActive;
  }
  $('sel-liste').addEventListener('change', e => {
    const v = e.target.value;
    if (v === '__nouvelle') { const n = (prompt(t('nomNouvelleListe')) || '').trim(); if (n && !favListes[n]) { favListes[n] = []; listeActive = n; } }
    else if (v === '__suppr') { if (confirm(t('confirmerSuppressionListe', { nom: listeActive }))) { delete favListes[listeActive]; listeActive = Object.keys(favListes)[0]; } }
    else listeActive = v;
    favIds = new Set(favListes[listeActive].map(f => f.i));
    sauverFavs(); majListes(); dessiner(); majEtoileCourante();
  });
  const etoileCourante = $('btn-fav-courant');
  etoileCourante.innerHTML = ETOILE;
  etoileCourante.addEventListener('click', () => { if (courante && !courante.radio) basculerFav(courante); });
  function majEtoileCourante() {
    etoileCourante.hidden = !courante || !!courante.radio;
    if (!courante || courante.radio) return;
    const on = favIds.has(courante.i);
    etoileCourante.setAttribute('aria-pressed', String(on));
    etoileCourante.setAttribute('aria-label', t(on ? 'retirerFavori' : 'ajouterFavori', { nom: courante.n }));
  }

  /* ---------- Lecteur ---------- */
  const appleNatif = /iP(hone|ad|od)/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    || /^((?!chrome|chromium|android|crios|fxios|edg|opr).)*safari/i.test(ua);
  let autoSaut = true, echecs = 0, minuteurSaut = null, minuteurDemarrage = null, jeton = 0;

  // Charge hls.js à la première lecture (pas sur Safari, qui lit le HLS lui-même).
  function chargerHls() {
    if (window.Hls) return Promise.resolve(true);
    if (hlsPret) return hlsPret;
    const essayer = (src, integrite) => new Promise(ok => {
      const s = el('script', { src, integrity: integrite || null, crossorigin: integrite ? 'anonymous' : null });
      s.onload = () => ok(!!window.Hls); s.onerror = () => ok(false); document.head.append(s);
    });
    hlsPret = essayer(CONFIG.hls.cdn, CONFIG.hls.integrite).then(r => r || essayer(CONFIG.hls.local)).then(r => { if (!r) hlsPret = null; return r; });
    return hlsPret;
  }

  function message(txt) { $('message').textContent = txt || ''; }
  let minuteurOsd = null;
  function osd(num, nom) {
    $('osd-num').textContent = num; $('osd-nom').textContent = nom || '';
    const o = $('osd'); o.classList.remove('visible'); void o.offsetWidth; o.classList.add('visible');
    clearTimeout(minuteurOsd); minuteurOsd = setTimeout(() => o.classList.remove('visible'), CONFIG.osdDuree);
  }
  function majCartel(c) {
    $('cartel-num').textContent = c.radio ? '' : (c.num ? String(c.num) : '');
    const h = $('cartel-nom'); h.textContent = c.n;
    const info = $('cartel-info'); info.replaceChildren();
    const parties = [c.radio ? t('radioTitre') : c.pays === 'perso' ? t('mesChaines') : nomPays(c.pays), c.c].filter(Boolean);
    info.append(parties.join(', '));
    if (c.x) info.append(', ', el('span', { class: 'marque-limitee', text: t('limitee') }));
    majEtoileCourante();
  }
  function majCourante() {
    liste.querySelectorAll('.chaine').forEach(li => {
      const on = !!courante && li.dataset.id === courante.i;
      li.classList.toggle('courante', on);
      const b = li.querySelector('.chaine-lire'); if (b) { if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }
    });
    const actif = liste.querySelector('.chaine.courante');
    if (actif && !tele) actif.scrollIntoView({ block: 'nearest' });
  }

  // Lance une chaîne : vérifie qu'elle est toujours au catalogue, puis la lit.
  async function jouer(c, depuisZapping) {
    if (!c) return;
    if (c.pays && c.pays !== 'perso' && !c.radio && !parId.has(c.i)) {
      await chargerPays(c.pays);
      if (!parId.has(c.i)) { message(t('chaineAbsente')); return; }
      c = parId.get(c.i);
    }
    c = parId.get(c.i) || c;
    if (multi) { affecterTuile(c); return; }
    if (!depuisZapping) echecs = 0;
    courante = c; $('vide').hidden = true; video.controls = true; // barre de lecture affichée à partir de la première chaîne
    message(''); majCartel(c); majCourante();
    osd(c.num ? String(c.num) : 'FM', c.n);
    if (!c.radio) {
      stock.ecrire(pk('derniere'), resume(c));
      const h = stock.lire(pk('histo'), []).filter(x => x.i !== c.i);
      h.unshift(Object.assign(resume(c), { t: Date.now() }));
      stock.ecrire(pk('histo'), h.slice(0, CONFIG.historiqueMax));
    }
    lireFlux(c, 0);
  }

  async function lireFlux(c, k) {
    const monJeton = ++jeton;
    arreterRec(); detruireHls(); clearTimeout(minuteurSaut); clearTimeout(minuteurDemarrage);
    if (APERCU) { video.removeAttribute('src'); message(t('apercuLecture')); return; }
    ['choix-qualite', 'choix-son', 'choix-sous'].forEach(id => { $(id).hidden = true; });
    const adresses = [c.u].concat(c.s || []);
    let url = adresses[k], monte = false;
    if (location.protocol === 'https:' && /^http:/i.test(url)) { url = 'https:' + url.slice(5); monte = true; }
    // Lecture directe pour les fichiers et la plupart des radios ; hls.js pour tout flux HLS (.m3u8), radio comprise.
    const direct = !/\.m3u8?(\?|$)/i.test(url) && (c.radio || /\.(mp4|webm|mp3|aac|ogg|opus)(\?|$)/i.test(url));
    const natif = appleNatif && video.canPlayType('application/vnd.apple.mpegurl');
    const enEchec = () => {
      if (monJeton !== jeton) return;
      if (k + 1 < adresses.length) { message(t('erreurSecours')); lireFlux(c, k + 1); return; }
      message(monte ? t('erreurHttp') : t('erreurFlux')); detruireHls(); echec(c);
    };
    const lancer = () => video.play().catch(e => { if (e && e.name === 'NotAllowedError') message(t('appuyerLecture')); });
    minuteurDemarrage = setTimeout(() => { if (monJeton === jeton && !(video.currentTime > 0)) enEchec(); }, CONFIG.delaiDemarrage);
    video.onerror = null;
    if (!direct && !natif && await chargerHls() && window.Hls.isSupported()) {
      if (monJeton !== jeton) return;
      let recup = 0, reseau = 0;
      hls = new window.Hls({ capLevelToPlayerSize: true, maxDevicePixelRatio: CONFIG.pixelRatioMax, lowLatencyMode: false, backBufferLength: 30 });
      hls.on(window.Hls.Events.ERROR, (e, d) => {
        if (!d.fatal || monJeton !== jeton) return;
        if (d.type === window.Hls.ErrorTypes.MEDIA_ERROR && recup++ < 1) { hls.recoverMediaError(); return; }
        if (d.type === window.Hls.ErrorTypes.NETWORK_ERROR && !/manifest/i.test(d.details) && reseau++ < 2) { hls.startLoad(); return; }
        enEchec();
      });
      hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
        const niveaux = hls.levels.map((l, i) => [i, l.height ? l.height + 'p' : Math.round(l.bitrate / 1000) + ' kb/s']);
        remplir('sel-qualite', 'choix-qualite', niveaux, t('qualiteAuto'), 2);
        lancer();
      });
      hls.on(window.Hls.Events.AUDIO_TRACKS_UPDATED, () => remplir('sel-son', 'choix-son', hls.audioTracks.map((p, i) => [i, p.name || p.lang || t('piste', { n: i + 1 })]), null, 2));
      hls.on(window.Hls.Events.SUBTITLE_TRACKS_UPDATED, () => remplir('sel-sous', 'choix-sous', hls.subtitleTracks.map((p, i) => [i, p.name || p.lang || t('piste', { n: i + 1 })]), t('sansSousTitres'), 1));
      hls.loadSource(url); hls.attachMedia(video);
    } else {
      if (monJeton !== jeton) return;
      video.src = url; video.onerror = enEchec; lancer();
    }
  }
  function detruireHls() { if (hls) { try { hls.destroy(); } catch (e) {} hls = null; } }
  function remplir(idSel, idChoix, options, premier, min) {
    const s = $(idSel); s.replaceChildren();
    if (premier) s.append(el('option', { value: '-1', text: premier }));
    options.forEach(([v, txt]) => s.append(el('option', { value: String(v), text: txt })));
    $(idChoix).hidden = options.length < min;
  }
  $('sel-qualite').addEventListener('change', e => { if (hls) hls.currentLevel = +e.target.value; });
  $('sel-son').addEventListener('change', e => { if (hls) hls.audioTrack = +e.target.value; });
  $('sel-sous').addEventListener('change', e => { if (hls) hls.subtitleTrack = +e.target.value; });
  video.addEventListener('playing', () => { echecs = 0; clearTimeout(minuteurDemarrage); });

  // Saut automatique vers la chaîne suivante (5 essais au plus)
  function echec(c) {
    if (c.radio || !autoSaut) return;
    if (echecs >= CONFIG.sautMax) { message(t('sautStop', { n: CONFIG.sautMax })); return; }
    const ici = courante;
    message($('message').textContent + ' ' + t('sautEnCours'));
    minuteurSaut = setTimeout(() => { if (courante === ici) { echecs++; zapper(1, true); } }, CONFIG.delaiSaut);
  }
  $('btn-auto').addEventListener('click', () => { autoSaut = !autoSaut; stock.ecrire('auto', autoSaut); $('btn-auto').setAttribute('aria-pressed', String(autoSaut)); });

  // Zapping : dans la liste affichée (favoris, récents, recherche) ou dans tout le catalogue, pays après pays.
  async function zapper(delta, auto) {
    const garde = c => voirCachees || !estCachee(c);
    if (onglet !== 'chaines' || rechercheActive() || !courante || !paysParCode.has(courante.pays)) {
      const l = affiches.filter(garde);
      if (!l.length) return;
      const i = courante ? l.findIndex(c => c.i === courante.i) : -1;
      jouer(l[i < 0 ? (delta > 0 ? 0 : l.length - 1) : (i + delta + l.length) % l.length], auto);
      return;
    }
    let ip = PAYS.findIndex(p => p.code === courante.pays);
    if (ip < 0) return;
    let l = await chargerPays(PAYS[ip].code), i = l.findIndex(c => c.i === courante.i);
    for (let tours = 0; tours < 2000; tours++) {
      i += delta;
      while (i < 0 || i >= l.length) {
        ip = (ip + delta + PAYS.length) % PAYS.length;
        l = await chargerPays(PAYS[ip].code); i = delta > 0 ? 0 : l.length - 1;
      }
      if (garde(l[i])) { jouer(l[i], auto); return; }
    }
  }
  // Aller à un numéro de chaîne (chiffres de la télécommande ou du clavier)
  let chiffres = '', minuteurChiffres = null;
  function taperChiffre(ch) {
    chiffres = (chiffres + ch).slice(-5);
    osd(chiffres, t('telecommandeChiffre', { num: chiffres }));
    clearTimeout(minuteurChiffres);
    minuteurChiffres = setTimeout(async () => {
      const num = +chiffres; chiffres = '';
      const p = PAYS.find(x => num >= x.debut && num < x.debut + x.n);
      if (!p) { message(t('numeroInconnu', { num })); return; }
      const l = await chargerPays(p.code); jouer(l[num - p.debut]);
    }, 1400);
  }

  // Reprise de la dernière chaîne regardée
  async function reprendre() {
    const d = stock.lire(pk('derniere'), null);
    if (!d) return;
    if (d.pays === 'perso') { const c = perso.find(x => x.i === d.i); if (c) jouer(c); return; }
    if (!paysParCode.has(d.pays)) return;
    await chargerPays(d.pays);
    const c = parId.get(d.i);
    if (c) jouer(c);
  }

  /* ---------- Outils du lecteur ---------- */
  function detecterOutils() {
    if (document.pictureInPictureEnabled || video.webkitSetPresentationMode) $('btn-pip').hidden = false;
    if (window.WebKitPlaybackTargetAvailabilityEvent) {
      $('btn-cast').textContent = t('airplay');
      video.addEventListener('webkitplaybacktargetavailabilitychanged', e => { $('btn-cast').hidden = e.availability !== 'available'; });
    } else if (video.remote && video.remote.watchAvailability) {
      video.remote.watchAvailability(a => { $('btn-cast').hidden = !a; }).catch(() => {});
    }
    const pc = window.matchMedia && matchMedia('(pointer: fine)').matches;
    if (pc && (video.captureStream || video.mozCaptureStream) && typeof MediaRecorder !== 'undefined') $('btn-rec').hidden = false;
  }
  $('btn-pip').addEventListener('click', () => {
    try {
      if (document.pictureInPictureElement) document.exitPictureInPicture();
      else if (video.requestPictureInPicture) video.requestPictureInPicture().catch(() => {});
      else video.webkitSetPresentationMode(video.webkitPresentationMode === 'picture-in-picture' ? 'inline' : 'picture-in-picture');
    } catch (e) {}
  });
  $('btn-cast').addEventListener('click', () => {
    if (video.webkitShowPlaybackTargetPicker) video.webkitShowPlaybackTargetPicker();
    else if (video.remote) video.remote.prompt().catch(() => {});
  });
  function pleinEcran() {
    const s = $('ecran-video');
    if (document.fullscreenElement || document.webkitFullscreenElement) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    if (s.requestFullscreen) s.requestFullscreen().catch(() => {});
    else if (s.webkitRequestFullscreen) s.webkitRequestFullscreen();
    else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
  }
  $('btn-plein').addEventListener('click', pleinEcran);
  video.addEventListener('dblclick', pleinEcran);

  $('btn-signal').addEventListener('click', () => {
    if (!courante || courante.radio) { toast(t('lancerDabord')); return; }
    const c = courante; cachees[c.i] = Date.now(); stock.ecrire('cachees', cachees);
    toast(t('signalee', { nom: c.n })); zapper(1);
    dessiner();
  });

  /* ---------- Multi-vue (2 ou 4 chaînes) ---------- */
  let multi = 0, tuiles = [], tuileActive = 0;
  function detruireTuile(tu) { if (tu.hls) { try { tu.hls.destroy(); } catch (e) {} tu.hls = null; } tu.v.pause(); tu.v.removeAttribute('src'); tu.v.load(); tu.nom = ''; }
  function marquerTuiles() {
    tuiles.forEach((tu, k) => { tu.el.setAttribute('aria-pressed', String(k === tuileActive)); tu.v.muted = k !== tuileActive; tu.son.textContent = k === tuileActive && tu.nom ? t('son') : ''; });
  }
  function lancerMulti(n) {
    tuiles.forEach(detruireTuile); tuiles = []; multi = n;
    const zone = $('multi'); zone.replaceChildren(); zone.hidden = !n; zone.className = 'multi n' + n;
    $('btn-multi').textContent = n ? t('multiVueN', { n }) : t('multiVue');
    $('btn-multi').setAttribute('aria-pressed', String(!!n));
    if (!n) { $('vide').hidden = !!courante; return; }
    arreterRec(); video.pause(); detruireHls(); $('vide').hidden = true;
    for (let k = 0; k < n; k++) {
      const v = el('video', { playsinline: true, muted: true, autoplay: true });
      const nom = el('span', { class: 'tuile-nom', text: t('multiVueChoisir') }), son = el('span', { class: 'tuile-son' });
      const b = el('button', { class: 'tuile', type: 'button', onclick: () => { tuileActive = k; marquerTuiles(); } }, v, nom, son);
      zone.append(b); tuiles.push({ el: b, v, etiq: nom, son, hls: null, nom: '' });
    }
    tuileActive = 0; marquerTuiles();
    if (courante && !courante.radio) affecterTuile(courante);
  }
  async function affecterTuile(c) {
    const tu = tuiles[tuileActive]; if (!tu) return;
    detruireTuile(tu); tu.nom = c.n; tu.etiq.textContent = c.n;
    if (APERCU) { message(t('apercuLecture')); return; }
    let url = c.u; if (location.protocol === 'https:' && /^http:/i.test(url)) url = 'https:' + url.slice(5);
    const jouerTuile = () => tu.v.play().catch(() => {});
    if (!(appleNatif && tu.v.canPlayType('application/vnd.apple.mpegurl')) && await chargerHls() && window.Hls.isSupported()) {
      tu.hls = new window.Hls({ capLevelToPlayerSize: true, maxDevicePixelRatio: CONFIG.pixelRatioMax });
      tu.hls.on(window.Hls.Events.MANIFEST_PARSED, jouerTuile);
      tu.hls.on(window.Hls.Events.ERROR, (e, d) => { if (d.fatal) { tu.etiq.textContent = t('multiVueIndispo', { nom: c.n }); detruireTuile(tu); } });
      tu.hls.loadSource(url); tu.hls.attachMedia(tu.v);
    } else { tu.v.src = url; jouerTuile(); }
    const libre = tuiles.findIndex(x => !x.nom); if (libre >= 0) tuileActive = libre;
    marquerTuiles();
  }
  $('btn-multi').addEventListener('click', () => lancerMulti(multi === 0 ? 2 : multi === 2 ? 4 : 0));

  /* ---------- Enregistrement (ordinateur), stocké par profil ---------- */
  let rec = null, morceaux = [], debutRec = 0, minuteurRec = null, nomRec = '';
  $('btn-rec').addEventListener('click', () => { rec ? arreterRec() : demarrerRec(); });
  function demarrerRec() {
    if (multi) { message(t('enregPasMulti')); return; }
    if (!courante) { message(t('lancerDabord')); return; }
    let flux = null;
    try { flux = (video.captureStream || video.mozCaptureStream).call(video); } catch (e) {}
    if (!flux || !flux.getTracks().length) { message(t('enregImpossible')); return; }
    const type = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find(x => MediaRecorder.isTypeSupported(x)) || '';
    try { rec = new MediaRecorder(flux, type ? { mimeType: type } : undefined); } catch (e) { rec = null; message(t('enregImpossible')); return; }
    morceaux = []; nomRec = courante.n;
    rec.ondataavailable = e => { if (e.data && e.data.size) morceaux.push(e.data); };
    rec.onstop = sauverRec; rec.onerror = () => message(t('enregErreur'));
    rec.start(2000); debutRec = Date.now();
    $('btn-rec').classList.add('enregistre');
    const tic = () => {
      const s = Math.floor((Date.now() - debutRec) / 1000);
      $('btn-rec').textContent = t('arreterEnreg', { temps: String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0') });
      if (s >= CONFIG.enregistrementMax) { arreterRec(); message(t('enregLimite', { min: Math.round(CONFIG.enregistrementMax / 60) })); }
    };
    tic(); minuteurRec = setInterval(tic, 500);
  }
  function arreterRec() { if (rec && rec.state !== 'inactive') rec.stop(); }
  function sauverRec() {
    clearInterval(minuteurRec); $('btn-rec').classList.remove('enregistre'); $('btn-rec').textContent = t('enregistrerVideo');
    const type = (rec && rec.mimeType) || 'video/webm', blob = new Blob(morceaux, { type });
    const o = { id: 'r' + Date.now(), profil: profilActif.id, nom: nomRec, date: debutRec, duree: Math.max(1, Math.round((Date.now() - debutRec) / 1000)), type, blob };
    rec = null; morceaux = [];
    if (!blob.size) return;
    bd('readwrite', s => s.put(o)).then(() => { message(t('enregAjoute')); if (onglet === 'enregs') dessiner(); }).catch(() => telecharger(o));
  }
  function ouvrirBd() {
    return new Promise((ok, ko) => {
      const r = indexedDB.open('issachanel', 1);
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('enreg')) r.result.createObjectStore('enreg', { keyPath: 'id' }); };
      r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
    });
  }
  async function bd(mode, action) {
    const db = await ouvrirBd();
    return new Promise((ok, ko) => { const tx = db.transaction('enreg', mode); const r = action(tx.objectStore('enreg')); tx.oncomplete = () => ok(r && r.result); tx.onerror = () => ko(tx.error); });
  }
  async function listerEnregs() { try { return (await bd('readonly', s => s.getAll())).filter(r => r.profil === profilActif.id).sort((a, b) => b.date - a.date); } catch (e) { return []; } }
  function supprimerEnregsProfil(id) {
    ouvrirBd().then(db => { const s = db.transaction('enreg', 'readwrite').objectStore('enreg'); s.openCursor().onsuccess = e => { const c = e.target.result; if (c) { if (c.value.profil === id) c.delete(); c.continue(); } }; }).catch(() => {});
  }
  function telecharger(r) {
    const d = new Date(r.date), z = n => String(n).padStart(2, '0');
    const a = el('a', { href: URL.createObjectURL(r.blob), download: r.nom.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') + '_' + d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + '-' + z(d.getHours()) + z(d.getMinutes()) + (r.type.includes('mp4') ? '.mp4' : '.webm') });
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  let urlEnreg = null;
  async function dessinerEnregs() {
    affiches = [];
    const l = await listerEnregs();
    if (onglet !== 'enregs') return;
    if (!l.length) { liste.replaceChildren(vide(t('aucunEnreg'))); return; }
    liste.replaceChildren(...l.map(r => {
      const duree = Math.floor(r.duree / 60) + ' min ' + String(r.duree % 60).padStart(2, '0') + ' s';
      const date = new Date(r.date).toLocaleString(TX.langue || 'fr-BE', { dateStyle: 'medium', timeStyle: 'short' });
      return el('div', { class: 'enreg' }, el('p', { class: 'enreg-nom', text: r.nom }),
        el('p', { class: 'enreg-info', text: t('enregDetails', { date, duree, taille: Math.max(1, Math.round(r.blob.size / 1048576)) }) }),
        el('div', { class: 'rangee' },
          el('button', { class: 'bouton', type: 'button', text: t('enregLire'), onclick: () => lireEnreg(r) }),
          el('button', { class: 'bouton', type: 'button', text: t('enregTelecharger'), onclick: () => telecharger(r) }),
          el('button', { class: 'bouton bouton-discret', type: 'button', text: t('enregSupprimer'), onclick: async () => { if (confirm(t('enregConfirmer'))) { await bd('readwrite', s => s.delete(r.id)); dessiner(); } } })));
    }));
  }
  function lireEnreg(r) {
    if (multi) lancerMulti(0);
    arreterRec(); detruireHls(); jeton++; clearTimeout(minuteurDemarrage);
    if (urlEnreg) URL.revokeObjectURL(urlEnreg);
    urlEnreg = URL.createObjectURL(r.blob);
    courante = null; majCourante(); $('vide').hidden = true; video.controls = true;
    video.onerror = null; video.src = urlEnreg; video.play().catch(() => {});
    $('cartel-num').textContent = ''; $('cartel-nom').textContent = r.nom; $('cartel-info').textContent = t('ongletEnregs'); etoileCourante.hidden = true;
    message('');
  }

  /* ---------- Menu ---------- */
  $('btn-menu').addEventListener('click', () => $('dlg-menu').showModal());
  $('btn-profil').addEventListener('click', changerProfil);
  $('m-profil').addEventListener('click', changerProfil);
  function changerProfil() { session.ecrire('etape', 'profils'); location.reload(); }
  function majMenuBascules() {
    [['m-tele', tele], ['m-leger', leger]].forEach(([id, on]) => {
      $(id).setAttribute('aria-pressed', String(!!on)); $(id).querySelector('.etat-bascule').textContent = on ? t('active') : t('desactive');
    });
  }
  $('m-tele').addEventListener('click', () => {
    tele = !tele; stock.ecrire('tele', tele); racine.classList.toggle('tele', tele); majMenuBascules(); toast(t(tele ? 'modeTeleOn' : 'modeTeleOff'));
  });
  $('m-leger').addEventListener('click', () => {
    leger = !leger; stock.ecrire('leger', leger); racine.classList.toggle('leger', leger); majMenuBascules(); toast(t(leger ? 'modeLegerOn' : 'modeLegerOff'));
  });
  const ouvrirDepuisMenu = (id, apres) => () => { $('dlg-menu').close(); $(id).showModal(); if (apres) apres(); };
  $('m-mes').addEventListener('click', ouvrirDepuisMenu('dlg-mes'));
  $('m-radio').addEventListener('click', ouvrirDepuisMenu('dlg-radio', () => $('radio-pays').focus()));
  $('m-sites').addEventListener('click', ouvrirDepuisMenu('dlg-sites', ouvrirSites));
  $('m-tester').addEventListener('click', () => { $('dlg-menu').close(); testerTout(); });

  let minuteurToast = null;
  function toast(txt, ms) {
    const e = $('toast'); e.textContent = txt; e.hidden = false;
    clearTimeout(minuteurToast); minuteurToast = setTimeout(() => { e.hidden = true; }, ms || 6000);
  }
  window.addEventListener('offline', () => toast(t('horsLigne')));

  /* ---------- Tester depuis ma connexion ---------- */
  let testEnCours = false, arretTest = false;
  async function testerTout() {
    if (testEnCours) { arretTest = true; return; }
    if (APERCU) { toast(t('apercuLecture')); return; }
    const file = Object.values(donnees).flat().concat(perso);
    if (!file.length) { toast(t('testRien')); return; }
    testEnCours = true; arretTest = false;
    const total = file.length; let fait = 0, ko = 0;
    $('m-tester').textContent = t('testArreter');
    const b = $('bilan'); b.hidden = false;
    async function ouvrier() {
      while (file.length && !arretTest) {
        const c = file.shift();
        if (!(await testerUne(c))) { cachees[c.i] = Date.now(); ko++; } else delete cachees[c.i];
        fait++; b.textContent = t('testEnCours', { fait, total });
      }
    }
    await Promise.all(Array.from({ length: CONFIG.testParalleles }, ouvrier));
    testEnCours = false; stock.ecrire('cachees', cachees);
    $('m-tester').textContent = t('menuTester');
    toast(t('testFini', { ok: fait - ko, ko }), 9000);
    dessiner();
  }
  async function testerUne(c) {
    let url = c.u; if (location.protocol === 'https:' && /^http:/i.test(url)) url = 'https:' + url.slice(5);
    const ctl = new AbortController(), minuteur = setTimeout(() => ctl.abort(), CONFIG.testDelai);
    try {
      const r = await fetch(url, { signal: ctl.signal, cache: 'no-store' });
      if (!r.ok) return false;
      const type = (r.headers.get('content-type') || '').toLowerCase();
      let debut = '';
      if (r.body && r.body.getReader) { const lecteur = r.body.getReader(); const { value } = await lecteur.read(); debut = new TextDecoder().decode(value || new Uint8Array()); lecteur.cancel().catch(() => {}); }
      else debut = await r.text();
      return debut.includes('#EXTM3U') || /video|mpegurl|audio|mp2t/.test(type);
    } catch (e) { return false; } finally { clearTimeout(minuteur); }
  }

  /* ---------- Mes chaînes, playlists et sauvegarde ---------- */
  // Mêmes règles que le catalogue : pas de relais à IP brute, pas de liens de comptes IPTV, pas d'en-têtes imposés.
  function adresseRefusee(url, options) {
    let u; try { u = new URL(url); } catch (e) { return true; }
    if (!/^https?:$/.test(u.protocol)) return true;
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(u.hostname) || u.hostname.includes(':')) return true;
    if (/^\/(live\/|movie\/|series\/)?[^/]+\/[^/]+\/\d+(\.(ts|m3u8?))?$/i.test(u.pathname)) return true;
    return !!(options && options.length);
  }
  function lireM3u(texte) {
    const sortie = []; let meta = null;
    for (const brut of texte.split(/\r?\n/)) {
      const l = brut.trim(); if (!l) continue;
      if (l.startsWith('#EXTINF')) {
        const attr = k => { const m = l.match(new RegExp(k + '="([^"]*)"', 'i')); return m ? m[1] : ''; };
        let v = -1, g = false; for (let i = 0; i < l.length; i++) { if (l[i] === '"') g = !g; else if (l[i] === ',' && !g) v = i; }
        meta = { n: (v >= 0 ? l.slice(v + 1).trim() : '') || attr('tvg-name') || '—', l: attr('tvg-logo'), c: attr('group-title'), options: [] };
      } else if (/^#(EXTVLCOPT|EXTHTTP|KODIPROP)/i.test(l)) { if (meta) meta.options.push(l); }
      else if (!l.startsWith('#')) { if (meta && !adresseRefusee(l, meta.options)) sortie.push({ n: meta.n, u: l, l: meta.l, c: meta.c }); meta = null; }
    }
    return sortie;
  }
  function ajouterPerso(l) {
    const connues = new Set(perso.map(c => c.u)); let n = 0;
    l.forEach(c => { if (!connues.has(c.u)) { perso.push({ i: 'm' + Date.now().toString(36) + n, n: c.n, u: c.u, l: c.l || '', c: c.c || '', pays: 'perso' }); connues.add(c.u); n++; } });
    stock.ecrire('perso', perso); dessiner(); return n;
  }
  const etatMes = txt => { $('mes-etat').textContent = txt; };
  $('form-ajout').addEventListener('submit', e => {
    e.preventDefault();
    const nom = $('aj-nom').value.trim(), url = $('aj-url').value.trim();
    if (!nom || !/^https?:\/\//i.test(url) || adresseRefusee(url)) { etatMes(t('ajErreur')); return; }
    ajouterPerso([{ n: nom, u: url }]); $('aj-nom').value = ''; $('aj-url').value = ''; etatMes(t('ajoutee', { nom }));
  });
  $('form-playlist').addEventListener('submit', async e => {
    e.preventDefault();
    const url = $('pl-url').value.trim(); if (!url) return;
    try { const r = await fetch(url); if (!r.ok) throw 0; const l = lireM3u(await r.text()); etatMes(l.length ? t('playlistOk', { n: ajouterPerso(l) }) : t('playlistVide')); }
    catch (x) { etatMes(t('playlistErreur')); }
  });
  $('pl-fichier').addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => { const l = lireM3u(String(r.result)); etatMes(l.length ? t('playlistOk', { n: ajouterPerso(l) }) : t('playlistVide')); };
    r.readAsText(f);
  });
  const coder = s => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
  const decoder = s => new TextDecoder().decode(Uint8Array.from(atob(s.trim()), ch => ch.charCodeAt(0)));
  $('btn-code').addEventListener('click', () => {
    const code = coder(JSON.stringify({ v: 3, perso, listes: favListes }));
    $('code').value = code; $('code').select();
    if (navigator.clipboard) navigator.clipboard.writeText(code).then(() => etatMes(t('codeCopie')), () => etatMes(t('codeACopier')));
    else etatMes(t('codeACopier'));
  });
  $('btn-import').addEventListener('click', () => {
    let o; try { o = JSON.parse(decoder($('code').value)); if (!o || o.v !== 3) throw 0; } catch (e) { etatMes(t('codeInvalide')); return; }
    const n = ajouterPerso((o.perso || []).filter(c => c && c.u && !adresseRefusee(c.u)));
    Object.keys(o.listes || {}).forEach(nm => {
      const l = favListes[nm] || (favListes[nm] = []), ids = new Set(l.map(f => f.i));
      (o.listes[nm] || []).forEach(f => { if (f && f.i && !ids.has(f.i)) l.push(f); });
    });
    favIds = new Set(favListes[listeActive].map(f => f.i)); sauverFavs(); majListes(); dessiner();
    etatMes(t('codeImporte', { n }));
  });

  /* ---------- Radio (Radio Browser) ---------- */
  (function () {
    const s = $('radio-pays');
    const codes = PAYS.length ? PAYS : CONFIG.paysOuvertsParDefaut.map(c => ({ code: c, nom: c.toUpperCase() }));
    codes.forEach(p => s.append(el('option', { value: p.code === 'uk' ? 'GB' : p.code.toUpperCase(), text: p.nom })));
  })();
  $('form-radio').addEventListener('submit', async e => {
    e.preventDefault();
    const cible = $('radio-liste'), nom = $('radio-nom').value.trim();
    if (APERCU) { cible.replaceChildren(el('li', { class: 'info', text: t('apercuLecture') })); return; }
    cible.replaceChildren(el('li', { class: 'info', text: t('radioRecherche') }));
    const q = '/json/stations/search?hidebroken=true&order=votes&reverse=true&limit=80&countrycode=' + $('radio-pays').value + (nom ? '&name=' + encodeURIComponent(nom) : '');
    let l = null;
    for (const srv of CONFIG.radio) { try { const r = await fetch(srv + q, { signal: AbortSignal.timeout ? AbortSignal.timeout(10000) : undefined }); if (r.ok) { l = await r.json(); break; } } catch (x) {} }
    if (!l) { cible.replaceChildren(el('li', { class: 'info', text: t('radioErreur') })); return; }
    if (!l.length) { cible.replaceChildren(el('li', { class: 'info', text: t('radioAucune') })); return; }
    cible.replaceChildren(...l.map(st => {
      const n = (st.name || '').trim() || '—';
      return el('li', null, el('button', { type: 'button', 'aria-label': t('radioEcouter', { nom: n }), onclick: () => {
        $('dlg-radio').close(); if (multi) lancerMulti(0);
        jouer({ i: 'radio-' + st.stationuuid, n, u: st.url_resolved || st.url, radio: true, c: (st.tags || '').split(',').filter(Boolean).slice(0, 2).join(', ') });
      } }, el('span', { text: n }), el('small', { text: (st.tags || '').split(',').filter(Boolean).slice(0, 3).join(', ') })));
    }));
  });

  /* ---------- Sites officiels et applications ---------- */
  $('apps').replaceChildren(...CONFIG.applications.map(a => el('li', null,
    el('a', { href: a.url, target: '_blank', rel: 'noopener' }, el('strong', { text: a.nom }), el('small', { text: a.note + ' ' + t('nouvelOnglet') })))));
  let sitesCharges = null;
  function ouvrirSites() {
    if (!sitesCharges) sitesCharges = new Promise(ok => { const s = el('script', { src: 'data/sites.js?v=' + version }); s.onload = () => ok(window.ISSACHANEL_SITES || {}); s.onerror = () => ok({}); document.head.append(s); })
      .then(sites => {
        const sel = $('sites-pays');
        Object.keys(sites).sort((a, b) => (paysParCode.get(a) || { nom: a }).nom.localeCompare((paysParCode.get(b) || { nom: b }).nom, 'fr'))
          .forEach(code => sel.append(el('option', { value: code, text: nomPays(code) + ' (' + sites[code].length + ')' })));
        if (sites.be) sel.value = 'be';
        return sites;
      });
    sitesCharges.then(dessinerSites);
  }
  function dessinerSites() {
    sitesCharges.then(sites => {
      const q = normaliser($('sites-nom').value.trim());
      const l = (sites[$('sites-pays').value] || []).filter(r => !q || normaliser(r[0]).includes(q));
      const cible = $('sites-liste');
      if (!l.length) { cible.replaceChildren(el('li', { class: 'info', text: t('sitesAucun') })); return; }
      cible.replaceChildren(...l.slice(0, 300).map(r => el('li', null, el('a', { href: r[1], target: '_blank', rel: 'noopener' },
        el('span', { text: r[0] }), el('small', { text: [r[2], t('nouvelOnglet')].filter(Boolean).join(' ') })))));
      if (l.length > 300) cible.append(el('li', { class: 'info', text: t('sitesPlus', { n: l.length - 300 }) }));
    });
  }
  $('sites-pays').addEventListener('change', dessinerSites);
  $('sites-nom').addEventListener('input', dessinerSites);

  /* ---------- Clavier, télécommandes, mode télé ---------- */
  if (window.tizen && window.tizen.tvinputdevice) {
    ['ChannelUp', 'ChannelDown', 'MediaPlayPause', 'MediaPlay', 'MediaPause', 'MediaStop', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
      .forEach(k => { try { window.tizen.tvinputdevice.registerKey(k); } catch (e) {} });
  }
  // Élément voisin dans une direction (navigation aux flèches de la télécommande)
  function voisin(dir) {
    const d = document.querySelector('dialog[open]');
    const tous = [...(d || document).querySelectorAll('button, select, input, textarea, a[href], [tabindex="0"]')]
      .filter(e => !e.disabled && e.offsetParent !== null && !e.closest('[hidden]') && (!d || d.contains(e)) && !(!d && e.closest('dialog')));
    const cur = document.activeElement;
    if (!cur || cur === document.body) return tous[0];
    const r = cur.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let meilleur = null, md = Infinity;
    tous.forEach(e => {
      if (e === cur) return;
      const q = e.getBoundingClientRect(), dx = q.left + q.width / 2 - cx, dy = q.top + q.height / 2 - cy;
      const prim = dir === 'ArrowLeft' ? -dx : dir === 'ArrowRight' ? dx : dir === 'ArrowUp' ? -dy : dy;
      if (prim <= 2) return;
      const dist = prim + 2.5 * (dir === 'ArrowLeft' || dir === 'ArrowRight' ? Math.abs(dy) : Math.abs(dx));
      if (dist < md) { md = dist; meilleur = e; }
    });
    return meilleur;
  }
  const RETOUR = [10009, 461, 8]; // Samsung, LG, retour arrière
  document.addEventListener('keydown', e => {
    if (!demarre || $('app').hidden) return;
    const act = document.activeElement, tag = act ? act.tagName : '';
    const champ = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    const dialogue = document.querySelector('dialog[open]');
    const k = e.key, code = e.keyCode;
    const retour = RETOUR.includes(code) && !(champ && code === 8) || k === 'GoBack' || k === 'BrowserBack';
    if (retour) {
      e.preventDefault();
      if (dialogue) dialogue.close();
      else if (document.fullscreenElement) document.exitFullscreen();
      else { const f = liste.querySelector('.chaine.courante .chaine-lire') || liste.querySelector('.chaine-lire, .section-bouton'); if (f) f.focus(); }
      return;
    }
    if (champ) { if (k === 'Escape') act.blur(); return; }
    if (dialogue) { if (tele && k.startsWith('Arrow')) { e.preventDefault(); const n = voisin(k); if (n) n.focus(); } return; }
    // Touches des télécommandes
    if (k === 'ChannelUp' || code === 427 || k === 'PageUp') { e.preventDefault(); zapper(-1); return; }
    if (k === 'ChannelDown' || code === 428 || k === 'PageDown') { e.preventDefault(); zapper(1); return; }
    if (k === 'MediaPlayPause' || code === 10252 || code === 179) { e.preventDefault(); video.paused ? video.play() : video.pause(); return; }
    if (k === 'MediaPlay' || code === 415) { e.preventDefault(); video.play(); return; }
    if (k === 'MediaPause' || code === 19) { e.preventDefault(); video.pause(); return; }
    if (k === 'MediaStop' || code === 413) { e.preventDefault(); video.pause(); return; }
    if (/^[0-9]$/.test(k) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); taperChiffre(k); return; }
    const surVideo = $('ecran-video').contains(act);
    if (surVideo) {
      if (k === 'ArrowUp') zapper(-1); else if (k === 'ArrowDown') zapper(1);
      else if (k === 'ArrowLeft') video.volume = Math.max(0, video.volume - .1);
      else if (k === 'ArrowRight') video.volume = Math.min(1, video.volume + .1);
      else if (k === 'Enter') pleinEcran();
      else if (k === ' ') video.paused ? video.play() : video.pause();
      else if (k === 'Escape' && !document.fullscreenElement) { const f = liste.querySelector('.chaine.courante .chaine-lire') || liste.querySelector('.chaine-lire'); if (f) f.focus(); }
      else if (k === 'f' || k === 'F') pleinEcran();
      else if (k === 'm' || k === 'M') video.muted = !video.muted;
      else return;
      e.preventDefault(); return;
    }
    if (tele && k.startsWith('Arrow') && !act.closest('[role="tablist"]')) {
      e.preventDefault(); const n = voisin(k); if (n) { n.focus(); n.scrollIntoView({ block: 'nearest' }); } return;
    }
    // Dans la liste : flèches haut et bas pour passer d'une ligne à l'autre
    if ((k === 'ArrowDown' || k === 'ArrowUp') && liste.contains(act)) {
      e.preventDefault();
      const elems = [...liste.querySelectorAll('.chaine-lire, .section-bouton, .plus')];
      const i = elems.indexOf(act.closest('.chaine-lire, .section-bouton, .plus') || act);
      const n = elems[Math.max(0, Math.min(elems.length - 1, i + (k === 'ArrowDown' ? 1 : -1)))];
      if (n) n.focus();
      return;
    }
    if (k === '/') { e.preventDefault(); $('recherche').focus(); return; }
    if (k === 'ArrowUp' || k === 'ArrowDown') { if (tag === 'BUTTON' || tag === 'A') return; e.preventDefault(); zapper(k === 'ArrowUp' ? -1 : 1); return; }
    if (k === 'f' || k === 'F') pleinEcran();
    else if (k === 'm' || k === 'M') video.muted = !video.muted;
    else if ((k === 's' || k === 'S') && courante && !courante.radio) basculerFav(courante);
  });

  /* --------------------------------------------------------------------------
     Démarrage
     -------------------------------------------------------------------------- */
  preparerAccueil();
  const etape = session.lire('etape');
  const actif = profils.find(p => p.id === stock.lire('profil', ''));
  if (etape === 'app' && actif) demarrerApp(actif);
  else if (etape === 'profils') { montrer('profils'); dessinerProfils(); }
  else montrer('accueil');
  requestAnimationFrame(finChargement);
  window.__issachanel = { CONFIG, t, chargerPays, jouer: c => jouer(c), zapper }; // pour les tests automatisés
})();
