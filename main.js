/* ==========================================================================
   BRAIN : main.js
   Chargé sur toutes les pages. Contient :
   1. les RÉGLAGES (couleurs, vitesses, analytics) : c'est ici qu'on modifie ;
   2. les TEXTES de la landing et des parties communes, en 4 langues ;
   3. la gestion de la langue et du bandeau cookies ;
   4. la scène 3D et l'animation au scroll (seulement sur index.html).
   ========================================================================== */

/* ==========================================================================
   1. RÉGLAGES
   ========================================================================== */
const CONFIG = {
  // Adresse publique du site (sert aux liens de partage)
  siteUrl: 'https://brain.example.com',

  // Analytics respectueux de la vie privée (Plausible).
  // Mets ici ton domaine déclaré sur plausible.io, par ex. 'brain.example.com'.
  // Laisse vide pour ne rien charger du tout.
  analytics: {
    plausibleDomain: '',
    plausibleSrc: 'https://plausible.io/js/script.js',
  },

  defaultLang: 'fr',
  langs: ['fr', 'en', 'ru', 'es'],
  locales: { fr: 'fr-FR', en: 'en-GB', ru: 'ru-RU', es: 'es-ES' },

  // Couleurs du cerveau 3D
  colors: {
    sulcus: '#3a3036',   // fond des sillons
    gyrus: '#f1e4da',    // sommet des circonvolutions
    rim: '#8b93f0',      // liseré lavande autour de la silhouette
    graph: '#8b93f0',    // réseau de liens (section notes)
    particles: '#b9b3a8',
    pickIdle: '#8b93f0',
    pickChosen: '#e3a33b',
    // Couleur d'allumage de chaque zone
    lobes: {
      frontal: '#8b93f0',
      parietal: '#e3a33b',
      temporal: '#b7bcf7',
      occipital: '#f0c77a',
      cerebellum: '#8b93f0',
    },
  },

  // Vitesses
  speeds: {
    follow: 3.2,        // vitesse à laquelle le cerveau rejoint sa pose (plus haut = plus nerveux)
    idle: 0.35,         // oscillation au repos
    heroSway: 0.45,     // amplitude de rotation dans le hero
    counter: 1.8,       // durée du comptage des chiffres (secondes)
    pulse: 2.4,         // pulsation du lobe occipital
  },

  // Version mobile allégée
  mobile: { breakpoint: 760, segments: [96, 70], particles: 160, graphNodes: 40 },
  desktop: { segments: [180, 130], particles: 520, graphNodes: 70 },

  /* Pose du cerveau pour chaque section (dans l'ordre de la page).
     x, y : position en fraction de la demi-largeur / demi-hauteur de l'écran
     rx, ry, rz : rotations en radians ; scale : taille
     tint : teinte de la surface ; bg : couleur de fond de la page
     glow : allumage [frontal, pariétal, temporal, occipital, cervelet] de 0 à 1
     graph : réseau de liens ; spread : particules éparpillées ; rim : force du liseré */
  sections: [
    { x: 0.42, y: 0.02, scale: 1.12, rx: 0.1, ry: -1.35, rz: 0.04, tint: '#d8ccc2', bg: '#0f1014', glow: [0.22, 0.22, 0.22, 0.22, 0.12], graph: 0, spread: 0, rim: 0.55 },
    { x: -0.42, y: 0.0, scale: 0.95, rx: -0.35, ry: 0.65, rz: 0.38, tint: '#8f8b89', bg: '#18191d', glow: [0, 0, 0, 0, 0], graph: 0, spread: 1, rim: 0.22 },
    { x: 0.42, y: 0.0, scale: 1.08, rx: 0.12, ry: 1.5708, rz: 0, tint: '#c4c1d6', bg: '#10122a', glow: [1, 0.08, 0.15, 0.05, 0.05], graph: 1, spread: 0, rim: 0.5 },
    { x: -0.42, y: 0.0, scale: 1.08, rx: 0.6, ry: 2.45, rz: 0, tint: '#d8c3a6', bg: '#1b150c', glow: [0.05, 1, 0.05, 0.1, 0], graph: 0, spread: 0, rim: 0.45 },
    { x: 0.4, y: 0.02, scale: 1.18, rx: 0.55, ry: 2.35, rz: 0, tint: '#c3cdc3', bg: '#0d1714', glow: [0.05, 0.12, 0.05, 1, 0.3], graph: 0, spread: 0, rim: 0.45 },
    { x: 0, y: 0.42, scale: 0.64, rx: 0.22, ry: -0.55, rz: 0, tint: '#cfc4bc', bg: '#150f1a', glow: [0.18, 0.18, 0.18, 0.18, 0.18], graph: 0.35, spread: 0, rim: 0.6 },
    { x: 0, y: 0.38, scale: 0.78, rx: 0.18, ry: -0.75, rz: 0, tint: '#e2d6cb', bg: '#0f1014', glow: [0.8, 0.8, 0.8, 0.8, 0.6], graph: 0.6, spread: 0, rim: 0.85 },
  ],
};

/* ==========================================================================
   2. TEXTES (dictionnaire maison, sans librairie)
   ========================================================================== */
const TEXTS = {
  fr: {
    'common.skip': "Aller directement à l'appli",
    'common.skipContent': 'Aller au contenu',
    'common.loading': 'Chargement',
    'common.language': 'Langue',
    'common.legalNav': 'Liens légaux',
    'common.privacy': 'Confidentialité',
    'common.terms': "Conditions d'utilisation",
    'common.cookies': 'Cookies',
    'common.home': 'Accueil',
    'common.openApp': "Ouvrir l'appli",
    'consent.text': "On aimerait compter les visites avec Plausible. L'outil ne dépose aucun cookie et ne te suit pas d'un site à l'autre. Tu es d'accord ?",
    'consent.accept': 'Accepter',
    'consent.refuse': 'Refuser',
    'consent.more': 'En savoir plus',
    'consent.saved': 'Choix enregistré',

    'page.home.title': 'BRAIN, le deuxième cerveau pour tes tâches et ton budget',
    'page.home.desc': 'Range tes tâches, tes notes et tes dépenses au même endroit. Gratuit, sans compte : tout reste sur ton appareil. Pensé pour les étudiants.',
    'page.app.title': 'Mon espace · BRAIN',
    'page.app.desc': "L'appli BRAIN : tâches, notes, budget et épargne, enregistrés sur ton appareil.",
    'page.privacy.title': 'Confidentialité · BRAIN',
    'page.terms.title': "Conditions d'utilisation · BRAIN",
    'page.404.title': 'Page introuvable · BRAIN',

    'hero.kicker': 'Ton deuxième cerveau',
    'hero.title': "Ta tête n'est pas faite pour tout retenir.",
    'hero.lead': 'BRAIN range tes tâches et ton argent au même endroit. Toi, tu gardes la tête libre pour le reste.',
    'hero.hint': 'Fais défiler',
    'chaos.kicker': '01 · Le bazar',
    'chaos.title': 'Une idée sur un post-it, un ticket au fond du sac.',
    'chaos.lead': "Le rendu de mardi est noté quelque part, mais où ? Et ce resto, tu l'as peut-être payé deux fois.",
    'notes.kicker': '02 · Notes et tâches',
    'notes.title': 'Tout se relie, comme dans ta tête.',
    'notes.lead': 'Écris <span class="wikilink">[[Partiel de stats]]</span> dans une note et le lien se crée tout seul. Ta liste de tâches, elle, sait ce qui presse.',
    'money.kicker': '03 · Budget',
    'money.title': "L'argent qui part sans bruit finit par se voir.",
    'money.pre': 'Un café à 2,40 € chaque jour de semaine, ça fait',
    'money.post': 'sur une année.',
    'money.lead': "Tu notes une dépense en deux gestes. Ce qu'il te reste pour le mois s'affiche tout seul.",
    'goals.kicker': '04 · Épargne',
    'goals.title': "Les vacances d'été ou ta première voiture : chaque projet a sa couleur.",
    'goals.pre': '15 € mis de côté chaque semaine, ça donne',
    'goals.post': "au bout d'un an.",
    'goals.lead': "BRAIN calcule ce qu'il faut poser chaque mois pour arriver à temps. Les rappels partent dans ton calendrier en un clic.",
    'three.kicker': '05 · La méthode',
    'three.title': "Propose-m'en 3, j'en choisis un.",
    'three.lead': "Quand tout a l'air urgent, BRAIN sort trois tâches de ta liste. Tu en gardes une et tu t'y mets. Les autres attendront sans rancune.",
    'three.p1': 'Réviser le chapitre 4',
    'three.p2': 'Payer le loyer',
    'three.p3': 'Rappeler mamie',
    'cta.title': 'Ton deuxième cerveau est prêt.',
    'cta.button': 'Ouvrir BRAIN',
    'cta.note': 'Gratuit et sans compte. Tes données restent sur ton appareil.',

    'nf.title': "Ce souvenir n'existe pas.",
    'nf.text': "La page que tu cherches a été rangée ailleurs. Ou alors elle n'a jamais existé.",
    'nf.home': "Retour à l'accueil",
  },

  en: {
    'common.skip': 'Skip to the app',
    'common.skipContent': 'Skip to content',
    'common.loading': 'Loading',
    'common.language': 'Language',
    'common.legalNav': 'Legal links',
    'common.privacy': 'Privacy',
    'common.terms': 'Terms of use',
    'common.cookies': 'Cookies',
    'common.home': 'Home',
    'common.openApp': 'Open the app',
    'consent.text': "We'd like to count visits with Plausible. It sets no cookies and doesn't follow you around the web. Is that okay?",
    'consent.accept': 'Accept',
    'consent.refuse': 'Decline',
    'consent.more': 'Learn more',
    'consent.saved': 'Choice saved',

    'page.home.title': 'BRAIN, a second brain for your tasks and budget',
    'page.home.desc': 'Keep your tasks, notes and spending in one place. Free, no account: everything stays on your device. Made with students in mind.',
    'page.app.title': 'My space · BRAIN',
    'page.app.desc': 'The BRAIN app: tasks, notes, budget and savings, stored on your device.',
    'page.privacy.title': 'Privacy · BRAIN',
    'page.terms.title': 'Terms of use · BRAIN',
    'page.404.title': 'Page not found · BRAIN',

    'hero.kicker': 'Your second brain',
    'hero.title': "Your head wasn't built to remember everything.",
    'hero.lead': 'BRAIN keeps your tasks and your money in one place, so your mind stays free for the rest.',
    'hero.hint': 'Scroll',
    'chaos.kicker': '01 · The mess',
    'chaos.title': 'An idea on a sticky note, a receipt at the bottom of your bag.',
    'chaos.lead': "Tuesday's deadline is written down somewhere, but where? And you may have paid for that dinner twice.",
    'notes.kicker': '02 · Notes and tasks',
    'notes.title': 'Everything connects, the way it does in your head.',
    'notes.lead': 'Type <span class="wikilink">[[Stats exam]]</span> in a note and the link appears on its own. Your task list knows what can\'t wait.',
    'money.kicker': '03 · Budget',
    'money.title': 'Money that slips away quietly ends up showing.',
    'money.pre': 'A €2.40 coffee every weekday adds up to',
    'money.post': 'over a year.',
    'money.lead': "Logging an expense takes two taps. What's left for the month updates by itself.",
    'goals.kicker': '04 · Savings',
    'goals.title': 'Summer holidays or your first car: every plan gets its own colour.',
    'goals.pre': "Put €15 aside each week and you'll have",
    'goals.post': 'after one year.',
    'goals.lead': 'BRAIN works out how much to set aside each month to get there on time. Reminders go to your calendar in one click.',
    'three.kicker': '05 · The method',
    'three.title': "Give me 3, I'll pick one.",
    'three.lead': 'When everything feels urgent, BRAIN pulls three tasks from your list. You keep one and get going. The others can wait, no hard feelings.',
    'three.p1': 'Revise chapter 4',
    'three.p2': 'Pay the rent',
    'three.p3': 'Call grandma back',
    'cta.title': 'Your second brain is ready.',
    'cta.button': 'Open BRAIN',
    'cta.note': 'Free, no account needed. Your data stays on your device.',

    'nf.title': "That memory doesn't exist.",
    'nf.text': 'The page you want has been filed somewhere else. Or it never existed.',
    'nf.home': 'Back to home',
  },

  ru: {
    'common.skip': 'Сразу к приложению',
    'common.skipContent': 'К содержимому',
    'common.loading': 'Загрузка',
    'common.language': 'Язык',
    'common.legalNav': 'Правовая информация',
    'common.privacy': 'Конфиденциальность',
    'common.terms': 'Условия использования',
    'common.cookies': 'Cookies',
    'common.home': 'Главная',
    'common.openApp': 'Открыть приложение',
    'consent.text': 'Мы хотели бы считать посещения через Plausible. Он не ставит cookies и не следит за тобой на других сайтах. Ты не против?',
    'consent.accept': 'Согласен(на)',
    'consent.refuse': 'Отказаться',
    'consent.more': 'Подробнее',
    'consent.saved': 'Выбор сохранён',

    'page.home.title': 'BRAIN, второй мозг для задач и бюджета',
    'page.home.desc': 'Задачи, заметки и расходы в одном месте. Бесплатно и без регистрации: всё хранится на твоём устройстве. Сделано для студентов.',
    'page.app.title': 'Моё пространство · BRAIN',
    'page.app.desc': 'Приложение BRAIN: задачи, заметки, бюджет и накопления на твоём устройстве.',
    'page.privacy.title': 'Конфиденциальность · BRAIN',
    'page.terms.title': 'Условия использования · BRAIN',
    'page.404.title': 'Страница не найдена · BRAIN',

    'hero.kicker': 'Твой второй мозг',
    'hero.title': 'Голова не создана, чтобы помнить всё.',
    'hero.lead': 'BRAIN держит твои задачи и деньги в одном месте. А голова остаётся свободной для остального.',
    'hero.hint': 'Листай вниз',
    'chaos.kicker': '01 · Хаос',
    'chaos.title': 'Идея на стикере, чек на дне рюкзака.',
    'chaos.lead': 'Дедлайн во вторник где-то записан, но где? А тот ужин, кажется, оплачен дважды.',
    'notes.kicker': '02 · Заметки и задачи',
    'notes.title': 'Всё связано, как у тебя в голове.',
    'notes.lead': 'Напиши <span class="wikilink">[[Экзамен по статистике]]</span> в заметке, и ссылка появится сама. А список задач знает, что горит.',
    'money.kicker': '03 · Бюджет',
    'money.title': 'Деньги, которые уходят тихо, рано или поздно заметны.',
    'money.pre': 'Кофе за 2,40 € по будням обходится в',
    'money.post': 'за год.',
    'money.lead': 'Расход записывается в два касания. Остаток на месяц пересчитывается сам.',
    'goals.kicker': '04 · Накопления',
    'goals.title': 'Летний отпуск или первая машина: у каждой цели свой цвет.',
    'goals.pre': 'Откладывай 15 € в неделю, и через год у тебя будет',
    'goals.post': 'на счету.',
    'goals.lead': 'BRAIN считает, сколько откладывать каждый месяц, чтобы успеть. Напоминания уходят в календарь одним нажатием.',
    'three.kicker': '05 · Метод',
    'three.title': 'Предложи три, я выберу одно.',
    'three.lead': 'Когда всё кажется срочным, BRAIN достаёт из списка три задачи. Ты берёшь одну и начинаешь. Остальные подождут, без обид.',
    'three.p1': 'Повторить главу 4',
    'three.p2': 'Оплатить аренду',
    'three.p3': 'Перезвонить бабушке',
    'cta.title': 'Твой второй мозг готов.',
    'cta.button': 'Открыть BRAIN',
    'cta.note': 'Бесплатно и без регистрации. Данные остаются на твоём устройстве.',

    'nf.title': 'Такого воспоминания нет.',
    'nf.text': 'Страницу, которую ты ищешь, убрали в другое место. Или её никогда не было.',
    'nf.home': 'На главную',
  },

  es: {
    'common.skip': 'Ir directamente a la app',
    'common.skipContent': 'Ir al contenido',
    'common.loading': 'Cargando',
    'common.language': 'Idioma',
    'common.legalNav': 'Enlaces legales',
    'common.privacy': 'Privacidad',
    'common.terms': 'Condiciones de uso',
    'common.cookies': 'Cookies',
    'common.home': 'Inicio',
    'common.openApp': 'Abrir la app',
    'consent.text': 'Nos gustaría contar las visitas con Plausible. No instala cookies y no te sigue de una web a otra. ¿Te parece bien?',
    'consent.accept': 'Aceptar',
    'consent.refuse': 'Rechazar',
    'consent.more': 'Más información',
    'consent.saved': 'Elección guardada',

    'page.home.title': 'BRAIN, el segundo cerebro para tus tareas y tu presupuesto',
    'page.home.desc': 'Tus tareas, notas y gastos en un solo sitio. Gratis y sin cuenta: todo se queda en tu dispositivo. Pensado para estudiantes.',
    'page.app.title': 'Mi espacio · BRAIN',
    'page.app.desc': 'La app BRAIN: tareas, notas, presupuesto y ahorro, guardados en tu dispositivo.',
    'page.privacy.title': 'Privacidad · BRAIN',
    'page.terms.title': 'Condiciones de uso · BRAIN',
    'page.404.title': 'Página no encontrada · BRAIN',

    'hero.kicker': 'Tu segundo cerebro',
    'hero.title': 'Tu cabeza no está hecha para acordarse de todo.',
    'hero.lead': 'BRAIN guarda tus tareas y tu dinero en un solo sitio. Tú te quedas con la cabeza libre para lo demás.',
    'hero.hint': 'Desliza',
    'chaos.kicker': '01 · El caos',
    'chaos.title': 'Una idea en un pósit, un tique en el fondo de la mochila.',
    'chaos.lead': 'La entrega del martes está apuntada en algún sitio, ¿pero dónde? Y esa cena quizá la pagaste dos veces.',
    'notes.kicker': '02 · Notas y tareas',
    'notes.title': 'Todo se conecta, como en tu cabeza.',
    'notes.lead': 'Escribe <span class="wikilink">[[Examen de estadística]]</span> en una nota y el enlace aparece solo. Tu lista de tareas sabe qué corre prisa.',
    'money.kicker': '03 · Presupuesto',
    'money.title': 'El dinero que se va sin hacer ruido acaba notándose.',
    'money.pre': 'Un café de 2,40 € cada día laborable suma',
    'money.post': 'en un año.',
    'money.lead': 'Apuntas un gasto en dos toques. Lo que te queda del mes se actualiza solo.',
    'goals.kicker': '04 · Ahorro',
    'goals.title': 'Las vacaciones de verano o tu primer coche: cada plan tiene su color.',
    'goals.pre': 'Si apartas 15 € cada semana, tendrás',
    'goals.post': 'al cabo de un año.',
    'goals.lead': 'BRAIN calcula cuánto apartar cada mes para llegar a tiempo. Los recordatorios van a tu calendario con un clic.',
    'three.kicker': '05 · El método',
    'three.title': 'Proponme 3, yo elijo una.',
    'three.lead': 'Cuando todo parece urgente, BRAIN saca tres tareas de tu lista. Te quedas con una y te pones. Las otras pueden esperar, sin rencor.',
    'three.p1': 'Repasar el tema 4',
    'three.p2': 'Pagar el alquiler',
    'three.p3': 'Llamar a la abuela',
    'cta.title': 'Tu segundo cerebro está listo.',
    'cta.button': 'Abrir BRAIN',
    'cta.note': 'Gratis y sin cuenta. Tus datos se quedan en tu dispositivo.',

    'nf.title': 'Ese recuerdo no existe.',
    'nf.text': 'La página que buscas se ha guardado en otro sitio. O nunca existió.',
    'nf.home': 'Volver al inicio',
  },
};

/* ==========================================================================
   3. LANGUE ET CONSENTEMENT
   ========================================================================== */
const LANG_KEY = 'brain.lang';
const CONSENT_KEY = 'brain.consent';
const langListeners = [];

// Lecture prudente du stockage (Safari en navigation privée peut refuser)
function storeGet(key) { try { return localStorage.getItem(key); } catch { return null; } }
function storeSet(key, val) { try { localStorage.setItem(key, val); } catch { /* stockage indisponible */ } }

let currentLang = (() => {
  const saved = storeGet(LANG_KEY);
  return CONFIG.langs.includes(saved) ? saved : CONFIG.defaultLang;
})();

/** Traduit une clé ; repli sur le français si la clé manque. */
function t(key, vars) {
  let s = (TEXTS[currentLang] && TEXTS[currentLang][key]) ?? TEXTS.fr[key] ?? key;
  if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
  return s;
}

/** Applique la langue à tous les éléments marqués data-i18n. */
function applyLang(lang) {
  if (!CONFIG.langs.includes(lang)) lang = CONFIG.defaultLang;
  currentLang = lang;
  storeSet(LANG_KEY, lang);
  const root = document.documentElement;
  root.lang = lang;

  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  // Seules nos propres chaînes (jamais une saisie) passent par innerHTML
  document.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  document.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    el.dataset.i18nAttr.split(';').forEach((pair) => {
      const [attr, key] = pair.split(':');
      if (attr && key) el.setAttribute(attr.trim(), t(key.trim()));
    });
  });
  // Blocs entiers traduits (pages légales)
  document.querySelectorAll('[data-lang-block]').forEach((el) => {
    const has = document.querySelector(`[data-lang-block="${lang}"]`);
    el.hidden = el.dataset.langBlock !== (has ? lang : 'fr');
  });
  // Titre et description de la page
  const page = document.body.dataset.page;
  if (page) {
    document.title = t(`page.${page}.title`);
    const desc = document.querySelector('meta[name="description"]');
    if (desc && TEXTS.fr[`page.${page}.desc`]) desc.setAttribute('content', t(`page.${page}.desc`));
  }
  document.querySelectorAll('[data-lang-switch] button').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
  });
  renderConsent();
  langListeners.forEach((fn) => fn(lang));
}

/** Construit les boutons FR / EN / RU / ES. */
function buildLangSwitches() {
  const names = { fr: 'Français', en: 'English', ru: 'Русский', es: 'Español' };
  document.querySelectorAll('[data-lang-switch]').forEach((box) => {
    box.innerHTML = '';
    CONFIG.langs.forEach((code) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.lang = code;
      b.textContent = code.toUpperCase();
      b.title = names[code];
      b.setAttribute('lang', code);
      b.addEventListener('click', () => applyLang(code));
      box.appendChild(b);
    });
  });
}

/* ---------- Bandeau cookies : Plausible n'est chargé qu'après « Accepter » ---------- */
function loadAnalytics() {
  const domain = CONFIG.analytics.plausibleDomain;
  if (!domain || document.getElementById('plausible-script')) return;
  const s = document.createElement('script');
  s.id = 'plausible-script';
  s.defer = true;
  s.dataset.domain = domain;
  s.src = CONFIG.analytics.plausibleSrc;
  document.head.appendChild(s);
}

function renderConsent(forceOpen = false) {
  const box = document.getElementById('consent');
  if (!box) return;
  const choice = storeGet(CONSENT_KEY);
  const open = forceOpen || (!box.hidden && box.dataset.open === '1') || !choice;
  box.innerHTML = `
    <p id="consent-text">${t('consent.text')} <a href="privacy.html">${t('consent.more')}</a></p>
    <div class="consent-actions">
      <button type="button" class="btn btn-primary btn-sm" data-consent="yes">${t('consent.accept')}</button>
      <button type="button" class="btn btn-sm" data-consent="no">${t('consent.refuse')}</button>
    </div>`;
  box.querySelectorAll('[data-consent]').forEach((b) => b.addEventListener('click', () => {
    storeSet(CONSENT_KEY, b.dataset.consent);
    box.hidden = true;
    box.dataset.open = '0';
    if (b.dataset.consent === 'yes') loadAnalytics();
  }));
  box.hidden = !open;
  box.dataset.open = open ? '1' : '0';
}

function initConsent() {
  if (storeGet(CONSENT_KEY) === 'yes') loadAnalytics();
  document.querySelectorAll('[data-consent-open]').forEach((b) => b.addEventListener('click', () => {
    renderConsent(true);
    document.querySelector('#consent [data-consent="yes"]')?.focus();
  }));
}

/* ---------- API partagée avec app.js ---------- */
window.BRAIN = {
  CONFIG,
  t,
  get lang() { return currentLang; },
  get locale() { return CONFIG.locales[currentLang]; },
  setLang: applyLang,
  extend(dict) { for (const l in dict) TEXTS[l] = Object.assign(TEXTS[l] || {}, dict[l]); },
  onLang(fn) { langListeners.push(fn); },
  storeGet, storeSet,
};

buildLangSwitches();
initConsent();
applyLang(currentLang);

/* ---------- Mesure de vitesse : ajoute ?perf à l'URL pour voir LCP et CLS en console ---------- */
if (location.search.includes('perf') && 'PerformanceObserver' in window) {
  try {
    new PerformanceObserver((list) => {
      const last = list.getEntries().at(-1);
      console.info('[perf] LCP', Math.round(last.startTime), 'ms', last.element);
    }).observe({ type: 'largest-contentful-paint', buffered: true });
    let cls = 0;
    new PerformanceObserver((list) => {
      list.getEntries().forEach((e) => { if (!e.hadRecentInput) cls += e.value; });
      console.info('[perf] CLS', cls.toFixed(3));
    }).observe({ type: 'layout-shift', buffered: true });
    addEventListener('load', () => {
      const nav = performance.getEntriesByType('navigation')[0];
      if (nav) console.info('[perf] DOMContentLoaded', Math.round(nav.domContentLoadedEventEnd), 'ms, load', Math.round(nav.loadEventEnd), 'ms');
    });
  } catch { /* navigateur ancien */ }
}

/* ==========================================================================
   4. LANDING : cerveau 3D et scrollytelling
   ========================================================================== */
if (document.getElementById('brain-canvas')) initLanding();

async function initLanding() {
  const canvas = document.getElementById('brain-canvas');
  const loader = document.getElementById('loader');
  const loaderFill = document.getElementById('loader-fill');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = matchMedia(`(max-width: ${CONFIG.mobile.breakpoint}px)`).matches;
  const Q = isMobile ? CONFIG.mobile : CONFIG.desktop;
  const chapters = [...document.querySelectorAll('.chapter')];

  const setLoad = (v) => { if (loaderFill) loaderFill.style.width = `${Math.round(v * 100)}%`; };
  const hideLoader = () => loader && loader.classList.add('is-done');
  setLoad(0.15);
  // L'indicateur de chargement occupe la place du cerveau (8 s au plus),
  // puis le cerveau apparaît en fondu dès que la 3D est prête.
  const loaderTimeout = setTimeout(hideLoader, 8000);
  canvas.style.opacity = '0';
  canvas.style.transition = 'opacity .9s ease';

  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  if (gsap && ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  initTextAnimations(gsap, ScrollTrigger, reduceMotion);
  initCounters(gsap, ScrollTrigger, reduceMotion);

  // La 3D démarre une fois le texte et les polices affichés, pour que le titre apparaisse vite
  await new Promise((r) => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })));
  if (document.fonts) await document.fonts.ready;
  await new Promise((r) => ('requestIdleCallback' in window ? requestIdleCallback(r, { timeout: 700 }) : setTimeout(r, 120)));

  // Chargement de Three.js ; si ça échoue, on affiche une image fixe
  let THREE, mergeVertices;
  try {
    THREE = await import('three');
    setLoad(0.5);
    ({ mergeVertices } = await import('three/addons/utils/BufferGeometryUtils.js'));
    setLoad(0.65);
  } catch (err) {
    console.warn('Three.js indisponible, image de secours affichée.', err);
    return showFallback();
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, alpha: true, powerPreference: 'high-performance' });
  } catch (err) {
    console.warn('WebGL indisponible, image de secours affichée.', err);
    return showFallback();
  }

  function showFallback() {
    canvas.hidden = true;
    const img = document.getElementById('brain-fallback');
    if (img) img.hidden = false;
    clearTimeout(loaderTimeout);
    setLoad(1);
    hideLoader();
    initScrollState(null);
  }

  // Pixel ratio plafonné pour ménager les GPU
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0, 6.2);

  /* ---------- Lumières ---------- */
  scene.add(new THREE.HemisphereLight(0xf6e7d2, 0x1c1e2a, 0.75));
  const key = new THREE.DirectionalLight(0xfff1de, 2.1);
  key.position.set(-3, 4, 5);
  scene.add(key);
  const back = new THREE.DirectionalLight(0x8b93f0, 1.6);
  back.position.set(3, 1.5, -4);
  scene.add(back);
  const fill = new THREE.DirectionalLight(0xe3a33b, 0.45);
  fill.position.set(4, -3, 2);
  scene.add(fill);

  /* ---------- Groupes : root (position, taille) > brain (rotation) ---------- */
  const root = new THREE.Group();
  const brain = new THREE.Group();
  root.add(brain);
  scene.add(root);

  /* ---------- Matériau : couleurs par sommet + allumage par zone + liseré ---------- */
  const uRim = { value: new THREE.Color(CONFIG.colors.rim) };
  const uRimStrength = { value: 0.5 };
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, metalness: 0.0 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRim = uRim;
    shader.uniforms.uRimStrength = uRimStrength;
    shader.vertexShader = 'attribute vec3 emis;\nvarying vec3 vEmis;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n  vEmis = emis;');
    shader.fragmentShader = 'uniform vec3 uRim;\nuniform float uRimStrength;\nvarying vec3 vEmis;\n' + shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       float fres = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.6);
       totalEmissiveRadiance += vEmis + uRim * fres * uRimStrength;`);
  };

  /* ---------- Bruit simplex 3D (pour les circonvolutions) ---------- */
  const noise3 = makeSimplex3(7);
  const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const C_SULCUS = new THREE.Color(CONFIG.colors.sulcus);
  const C_GYRUS = new THREE.Color(CONFIG.colors.gyrus);
  const LOBE = { FRONTAL: 0, PARIETAL: 1, TEMPORAL: 2, OCCIPITAL: 3, CEREBELLUM: 4, STEM: 5 };

  /** Zone anatomique d'un point de la sphère unité (voir DECISIONS.md). */
  // Frontières légèrement ondulées, comme de vrais sillons
  const fissureY = (x, y, z) => -0.12 + 0.32 * z + 0.035 * noise3(x * 2 + 5, y * 2, z * 3);
  const centralZ = (x, y, z) => 0.05 - 0.28 * y + 0.05 * noise3(x * 2, y * 3 + 9, z * 2);
  function classify(x, y, z) {
    if (y < fissureY(x, y, z) && z > -0.6 && z < 0.72 && y < 0.12) return LOBE.TEMPORAL;
    if (z > centralZ(x, y, z)) return LOBE.FRONTAL;
    if (z < -0.6 + 0.15 * y) return LOBE.OCCIPITAL;
    return LOBE.PARIETAL;
  }

  /** Prépare une sphère soudée (sans couture) pour pouvoir la déformer. */
  function weldedSphere(w, h) {
    const g = new THREE.SphereGeometry(1, w, h);
    g.deleteAttribute('normal');
    g.deleteAttribute('uv');
    return mergeVertices(g);
  }

  /** Ajoute les attributs couleur / émission et retient la zone de chaque sommet. */
  function finishPart(geo, lobes, folds) {
    const n = geo.attributes.position.count;
    const col = new Float32Array(n * 3);
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      c.copy(C_SULCUS).lerp(C_GYRUS, folds[i]);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('emis', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.computeVertexNormals();
    geo.userData = { lobes, folds };
    return geo;
  }

  /** Hémisphère : ellipsoïde aplati côté interne, lobe temporal tombant, sillons. */
  function buildHemisphere(side) {
    const geo = weldedSphere(Q.segments[0], Q.segments[1]);
    const pos = geo.attributes.position;
    const n = pos.count;
    const lobes = new Uint8Array(n);
    const folds = new Float32Array(n);
    const OFFSET = 0.15;
    for (let i = 0; i < n; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const medial = x * side < 0;
      lobes[i] = classify(x, y, z);

      // Forme de base
      // (transitions adoucies pour éviter les plis artificiels)
      const medialK = 1 - 0.8 * smooth(-0.15, 0.15, -x * side);
      let px = x * medialK * 0.6;
      let py = y * (0.56 + 0.2 * smooth(-0.35, 0.35, y));
      let pz = z;
      // Le front s'abaisse un peu, l'arrière s'affine
      py -= smooth(0.2, 1, z) * 0.1 * (0.4 + 0.6 * smooth(-0.3, 0.3, y));
      px *= 1 - smooth(-0.45, -1, z) * 0.16;
      // Lobe temporal qui descend et ressort sur le côté
      const temporal = (1 - smooth(-0.1, 0.25, -x * side)) * Math.exp(-((z - 0.12) ** 2) / 0.14) * smooth(-0.05, 0.7, -y) * 0.75;
      py -= temporal * 0.16;
      px += side * temporal * 0.05;

      // Circonvolutions : bruit en crêtes avec domaine déformé
      const warp = noise3(x * 1.4 + 11.3, y * 1.4, z * 1.4) * 0.7;
      const n1 = noise3(x * 2.7 + warp, y * 2.7 - warp, z * 2.7 + warp * 0.5);
      const n2 = noise3(x * 5.6 - warp, y * 5.6 + 3.1, z * 5.6);
      let f = smooth(0.0, 0.36, Math.abs(n1)) * 0.84 + smooth(0.0, 0.45, Math.abs(n2)) * 0.16;

      // Sillons principaux : scissure latérale et sillon central
      const fissY = fissureY(x, y, z);
      const lat = (!medial && z > -0.6 && z < 0.7) ? Math.exp(-((y - fissY) ** 2) / 0.0022) : 0;
      const zc = centralZ(x, y, z);
      const cen = y > -0.2 ? Math.exp(-((z - zc) ** 2) / 0.0016) : 0;
      const groove = Math.max(lat, cen * 0.85);
      f = Math.min(f, 1 - groove);

      let disp = (f - 0.62) * 0.085 - groove * 0.045;
      disp *= 1 - 0.7 * smooth(-0.1, 0.1, -x * side);

      // Déplacement le long de la direction radiale de l'ellipsoïde
      const len = Math.hypot(px, py, pz) || 1;
      px += (px / len) * disp;
      py += (py / len) * disp;
      pz += (pz / len) * disp;
      pos.setXYZ(i, px + side * OFFSET, py, pz);
      folds[i] = f;
    }
    return finishPart(geo, lobes, folds);
  }

  /** Cervelet : petit ellipsoïde à lamelles horizontales, encoche au milieu. */
  function buildCerebellum() {
    const geo = weldedSphere(Math.round(Q.segments[0] * 0.6), Math.round(Q.segments[1] * 0.6));
    const pos = geo.attributes.position;
    const n = pos.count;
    const lobes = new Uint8Array(n).fill(LOBE.CEREBELLUM);
    const folds = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const notch = 1 - 0.22 * Math.exp(-(x * x) / 0.012);
      let px = x * 0.52, py = y * 0.3 * notch, pz = z * 0.36;
      const lam = Math.sin(y * 34 + noise3(x * 3, y * 3, z * 3) * 1.6);
      const f = 0.5 + 0.5 * lam;
      const disp = (f - 0.5) * 0.022;
      const len = Math.hypot(px, py, pz) || 1;
      px += (px / len) * disp; py += (py / len) * disp; pz += (pz / len) * disp;
      pos.setXYZ(i, px, py - 0.43, pz - 0.6);
      folds[i] = 0.35 + 0.65 * f;
    }
    return finishPart(geo, lobes, folds);
  }

  /** Tronc cérébral : cylindre effilé incliné. */
  function buildStem() {
    const geo = new THREE.CylinderGeometry(0.12, 0.08, 0.5, 24, 6, true);
    geo.rotateX(0.38);
    geo.translate(0, -0.6, -0.26);
    const n = geo.attributes.position.count;
    geo.deleteAttribute('uv');
    return finishPart(geo, new Uint8Array(n).fill(LOBE.STEM), new Float32Array(n).fill(0.3));
  }

  // Construction en plusieurs étapes pour ne pas bloquer la page (on rend la main entre chaque pièce)
  const yieldFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  const parts = [];
  for (const build of [() => buildHemisphere(-1), () => buildHemisphere(1), buildCerebellum, buildStem]) {
    parts.push(build());
    await yieldFrame();
  }
  parts.forEach((g) => brain.add(new THREE.Mesh(g, material)));
  setLoad(0.85);

  /* ---------- Réseau de liens façon Obsidian ---------- */
  const rand = mulberry32(42);
  const graphNodes = [];
  {
    const src = [parts[0], parts[1]];
    let guard = 0;
    while (graphNodes.length < Q.graphNodes && guard++ < 5000) {
      const g = src[graphNodes.length % 2];
      const p = g.attributes.position;
      const i = Math.floor(rand() * p.count);
      const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i));
      if (v.y < -0.25 || Math.abs(v.x) < 0.12) continue;
      graphNodes.push(v.multiplyScalar(1.07));
    }
  }
  const linePos = [];
  graphNodes.forEach((a, ai) => {
    const near = graphNodes.map((b, bi) => [a.distanceToSquared(b), bi]).filter(([, bi]) => bi !== ai).sort((u, v) => u[0] - v[0]).slice(0, 2);
    near.forEach(([, bi]) => { if (bi > ai || rand() > 0.5) linePos.push(a.x, a.y, a.z, graphNodes[bi].x, graphNodes[bi].y, graphNodes[bi].z); });
  });
  const graphLinesGeo = new THREE.BufferGeometry();
  graphLinesGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3));
  const graphLineMat = new THREE.LineBasicMaterial({ color: CONFIG.colors.graph, transparent: true, opacity: 0, depthWrite: false });
  brain.add(new THREE.LineSegments(graphLinesGeo, graphLineMat));

  const dotTex = makeDotTexture(THREE);
  const graphPtsGeo = new THREE.BufferGeometry().setFromPoints(graphNodes);
  const graphPtsMat = new THREE.PointsMaterial({ color: CONFIG.colors.graph, size: 0.07, map: dotTex, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true });
  brain.add(new THREE.Points(graphPtsGeo, graphPtsMat));

  /* ---------- Particules du « bazar » ---------- */
  const PN = Q.particles;
  const pStart = new Float32Array(PN * 3);
  const pEnd = new Float32Array(PN * 3);
  const pRand = new Float32Array(PN);
  for (let i = 0; i < PN; i++) {
    const g = parts[i % 2].attributes.position;
    const j = Math.floor(rand() * g.count);
    const sx = g.getX(j), sy = g.getY(j), sz = g.getZ(j);
    const d = 1.7 + rand() * 1.8;
    pStart.set([sx, sy, sz], i * 3);
    pEnd.set([sx * d + (rand() - 0.5) * 0.8, sy * d + (rand() - 0.5) * 0.8, sz * d + (rand() - 0.5) * 0.8], i * 3);
    pRand[i] = rand();
  }
  const partGeo = new THREE.BufferGeometry();
  partGeo.setAttribute('position', new THREE.BufferAttribute(pStart, 3));
  partGeo.setAttribute('aEnd', new THREE.BufferAttribute(pEnd, 3));
  partGeo.setAttribute('aRand', new THREE.BufferAttribute(pRand, 1));
  const partMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uMix: { value: 0 }, uOpacity: { value: 0 }, uSize: { value: 26 }, uPR: { value: renderer.getPixelRatio() }, uColor: { value: new THREE.Color(CONFIG.colors.particles) } },
    vertexShader: `
      uniform float uMix, uSize, uPR, uOpacity; attribute vec3 aEnd; attribute float aRand; varying float vA;
      void main(){
        vec3 p = mix(position, aEnd, uMix * (0.55 + 0.45 * aRand));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * uPR * (0.5 + aRand) / -mv.z;
        vA = uOpacity * (0.35 + 0.65 * aRand);
      }`,
    fragmentShader: `
      uniform vec3 uColor; varying float vA;
      void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(uColor, vA * smoothstep(0.5, 0.15, d)); }`,
  });
  const particles = new THREE.Points(partGeo, partMat);
  particles.frustumCulled = false;
  brain.add(particles);

  /* ---------- Trois synapses « propose-m'en 3 » ---------- */
  const picksGroup = new THREE.Group();
  root.add(picksGroup);
  const pickPos = [new THREE.Vector3(-1.15, 0.95, 0.2), new THREE.Vector3(0, 1.3, 0.35), new THREE.Vector3(1.15, 0.95, 0.2)];
  const pickIdle = new THREE.Color(CONFIG.colors.pickIdle);
  const pickChosen = new THREE.Color(CONFIG.colors.pickChosen);
  const haloTex = makeDotTexture(THREE, true);
  const picks = pickPos.map((p) => {
    const mat = new THREE.MeshBasicMaterial({ color: pickIdle.clone(), transparent: true });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 16), mat);
    ball.position.copy(p);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: pickIdle.clone(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.setScalar(0.6);
    ball.add(halo);
    const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.35, 0), p]);
    const lineMat = new THREE.LineBasicMaterial({ color: pickIdle.clone(), transparent: true, opacity: 0 });
    const line = new THREE.Line(lineGeo, lineMat);
    picksGroup.add(ball, line);
    return { ball, halo, mat, line, lineMat };
  });

  /* ---------- État courant (interpolé) et cible (selon le scroll) ---------- */
  const S = CONFIG.sections.map((s) => ({ ...s, tintC: new THREE.Color(s.tint), bgC: new THREE.Color(s.bg) }));
  const cur = { x: S[0].x, y: S[0].y, scale: S[0].scale, rx: S[0].rx, ry: S[0].ry, rz: S[0].rz, graph: 0, spread: 0, rim: S[0].rim, glow: [...S[0].glow], tint: S[0].tintC.clone(), bg: S[0].bgC.clone(), appear: 0, choose: 0, hero: 1 };
  const tgt = JSON.parse(JSON.stringify({ ...cur, tint: null, bg: null }));
  tgt.tint = cur.tint.clone();
  tgt.bg = cur.bg.clone();

  const lobeColors = ['frontal', 'parietal', 'temporal', 'occipital', 'cerebellum'].map((k) => new THREE.Color(CONFIG.colors.lobes[k]));
  const lastGlow = new Float32Array(5).fill(-1);

  /** Met à jour l'émission par sommet quand l'allumage des zones change. */
  function updateEmission(glow) {
    let changed = false;
    for (let k = 0; k < 5; k++) if (Math.abs(glow[k] - lastGlow[k]) > 0.004) changed = true;
    if (!changed) return;
    lastGlow.set(glow);
    parts.forEach((geo) => {
      const { lobes, folds } = geo.userData;
      const e = geo.attributes.emis.array;
      for (let i = 0; i < lobes.length; i++) {
        const L = lobes[i];
        if (L > 4) { e[i * 3] = e[i * 3 + 1] = e[i * 3 + 2] = 0; continue; }
        const k = glow[L] * (0.25 + 0.75 * folds[i]) * 0.55;
        const c = lobeColors[L];
        e[i * 3] = c.r * k; e[i * 3 + 1] = c.g * k; e[i * 3 + 2] = c.b * k;
      }
      geo.attributes.emis.needsUpdate = true;
    });
  }

  /* ---------- Taille de l'écran ---------- */
  let halfW = 1, halfH = 1, mobileLayout = isMobile;
  function resize() {
    const w = canvas.clientWidth || innerWidth;
    const h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    halfH = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    halfW = halfH * camera.aspect;
    mobileLayout = w <= CONFIG.mobile.breakpoint;
  }
  resize();
  addEventListener('resize', resize, { passive: true });

  /* ---------- Parallaxe légère à la souris (ordinateur seulement) ---------- */
  const mouse = { x: 0, y: 0 };
  if (!isMobile && !reduceMotion) {
    addEventListener('pointermove', (e) => {
      mouse.x = (e.clientX / innerWidth) * 2 - 1;
      mouse.y = (e.clientY / innerHeight) * 2 - 1;
    }, { passive: true });
  }

  const scrollState = initScrollState(S);
  const picksHtml = document.getElementById('picks');

  /* ---------- Boucle de rendu ---------- */
  const clock = new THREE.Clock();
  let firstFrame = true;
  const glowNow = [0, 0, 0, 0, 0];

  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const time = clock.elapsedTime;
    scrollState.computeTarget(tgt);

    const k = reduceMotion ? 1 : 1 - Math.exp(-dt * CONFIG.speeds.follow);
    for (const p of ['x', 'y', 'scale', 'rx', 'ry', 'rz', 'graph', 'spread', 'rim', 'appear', 'choose', 'hero']) cur[p] += (tgt[p] - cur[p]) * k;
    for (let i = 0; i < 5; i++) cur.glow[i] += (tgt.glow[i] - cur.glow[i]) * k;
    cur.tint.lerp(tgt.tint, k);
    cur.bg.lerp(tgt.bg, k);

    // Position : sur mobile le cerveau reste centré en haut de l'écran
    const sx = mobileLayout ? 0 : cur.x * halfW;
    const sy = mobileLayout ? halfH * 0.42 : cur.y * halfH;
    const sc = cur.scale * (mobileLayout ? Math.min(0.7, (halfW * 2) / 3.4) : 1);
    root.position.set(sx, sy, 0);
    root.scale.setScalar(sc);

    // Rotation : pose de la section + oscillation au repos + souris
    const idle = reduceMotion ? 0 : CONFIG.speeds.idle;
    const sway = reduceMotion ? 0 : Math.sin(time * 0.32) * CONFIG.speeds.heroSway * cur.hero;
    brain.rotation.set(
      cur.rx + Math.sin(time * 0.21) * 0.05 * idle + mouse.y * 0.08,
      cur.ry + sway + Math.sin(time * 0.17) * 0.12 * idle + mouse.x * 0.12,
      cur.rz,
    );

    // Lobe occipital qui pulse dans la section épargne
    for (let i = 0; i < 5; i++) glowNow[i] = cur.glow[i];
    if (!reduceMotion) glowNow[3] = cur.glow[3] * (0.72 + 0.28 * Math.sin(time * CONFIG.speeds.pulse));
    updateEmission(glowNow);

    material.color.copy(cur.tint);
    uRimStrength.value = cur.rim;
    graphLineMat.opacity = cur.graph * 0.55;
    graphPtsMat.opacity = cur.graph * 0.95;
    partMat.uniforms.uMix.value = cur.spread;
    partMat.uniforms.uOpacity.value = Math.min(1, cur.spread * 1.4);
    particles.visible = cur.spread > 0.01;

    // Synapses : apparition puis choix d'une seule
    picks.forEach((p, i) => {
      const winner = i === 1;
      const s = cur.appear * (winner ? 1 + 0.6 * cur.choose : 1 - cur.choose);
      p.ball.visible = s > 0.01;
      p.ball.scale.setScalar(Math.max(0.0001, s));
      p.mat.color.copy(pickIdle).lerp(pickChosen, winner ? cur.choose : 0);
      p.halo.material.color.copy(p.mat.color);
      p.halo.material.opacity = 0.85;
      p.lineMat.color.copy(p.mat.color);
      p.lineMat.opacity = cur.appear * (winner ? 0.7 : 0.5 * (1 - cur.choose));
    });
    picksGroup.rotation.y = reduceMotion ? 0 : Math.sin(time * 0.4) * 0.08;
    if (picksHtml) picksHtml.classList.toggle('is-chosen', cur.choose > 0.5);

    document.body.style.backgroundColor = `#${cur.bg.getHexString()}`;

    renderer.render(scene, camera);
    if (firstFrame) {
      firstFrame = false;
      setLoad(1);
      hideLoader();
      canvas.style.opacity = '1';
    }
  }
  renderer.setAnimationLoop(frame);
}

/* ---------- Progression du récit : position continue de 0 à 6 selon le scroll ---------- */
function initScrollState(S) {
  const chapters = [...document.querySelectorAll('.chapter')];
  const progFill = document.getElementById('progress-fill');
  const progNum = document.getElementById('progress-num');
  let anchors = [];

  function measure() {
    const vh = innerHeight;
    anchors = chapters.map((c, i) => {
      if (i === 0) return 0;
      const top = c.getBoundingClientRect().top + scrollY;
      return Math.max(0, top + c.offsetHeight * 0.5 - vh * 0.5);
    });
    const max = document.documentElement.scrollHeight - vh;
    anchors[anchors.length - 1] = Math.min(anchors[anchors.length - 1], max);
  }
  measure();
  addEventListener('resize', measure, { passive: true });
  addEventListener('load', measure);
  if (document.fonts) document.fonts.ready.then(measure);

  function progress() {
    const y = scrollY;
    if (y <= anchors[0]) return 0;
    for (let i = 1; i < anchors.length; i++) {
      if (y <= anchors[i]) {
        const tRaw = (y - anchors[i - 1]) / Math.max(1, anchors[i] - anchors[i - 1]);
        // Petit palier sur chaque section : la pose tient avant de changer
        const tt = Math.min(1, Math.max(0, (tRaw - 0.12) / 0.76));
        return i - 1 + tt * tt * (3 - 2 * tt);
      }
    }
    return anchors.length - 1;
  }

  function updateUi() {
    const max = document.documentElement.scrollHeight - innerHeight;
    if (progFill) progFill.style.transform = `scaleY(${max > 0 ? scrollY / max : 0})`;
    if (progNum) progNum.textContent = String(Math.round(progress()) + 1).padStart(2, '0');
  }
  addEventListener('scroll', updateUi, { passive: true });
  updateUi();

  const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

  return {
    computeTarget(tgt) {
      if (!S) return;
      const p = progress();
      const i = Math.min(S.length - 2, Math.floor(p));
      const f = p - i;
      const A = S[i], B = S[i + 1];
      for (const k of ['x', 'y', 'scale', 'rx', 'ry', 'rz', 'graph', 'spread', 'rim']) tgt[k] = A[k] + (B[k] - A[k]) * f;
      for (let g = 0; g < 5; g++) tgt.glow[g] = A.glow[g] + (B.glow[g] - A.glow[g]) * f;
      tgt.tint.copy(A.tintC).lerp(B.tintC, f);
      tgt.bg.copy(A.bgC).lerp(B.bgC, f);
      tgt.hero = 1 - smooth(0, 0.7, p);
      // Section 6 : les trois synapses apparaissent, puis une seule reste
      tgt.appear = smooth(4.3, 4.65, p) * (1 - smooth(5.55, 5.95, p));
      tgt.choose = smooth(4.7, 4.98, p);
    },
  };
}

/* ---------- Textes qui entrent et sortent au scroll ---------- */
function initTextAnimations(gsap, ScrollTrigger, reduceMotion) {
  if (!gsap || !ScrollTrigger) return; // sans GSAP, tout reste simplement visible
  const chapters = [...document.querySelectorAll('.chapter')];
  const dy = reduceMotion ? 0 : 46;
  chapters.forEach((ch, i) => {
    const items = ch.querySelectorAll('.panel > *');
    const isFirst = i === 0;
    const isLast = i === chapters.length - 1;
    const tl = gsap.timeline({
      scrollTrigger: { trigger: ch, start: isFirst ? 'top top' : 'top 78%', end: isLast ? 'center 55%' : 'bottom 30%', scrub: reduceMotion ? true : 0.6 },
      defaults: { ease: 'none' },
    });
    if (!isFirst) tl.fromTo(items, { autoAlpha: 0, y: dy }, { autoAlpha: 1, y: 0, stagger: 0.06, duration: 0.3 });
    else tl.to({}, { duration: 0.3 });
    tl.to({}, { duration: 0.4 });
    if (!isLast) tl.to(items, { autoAlpha: 0, y: -dy * 0.8, stagger: 0.04, duration: 0.3 });
  });
}

/* ---------- Chiffres qui se comptent ---------- */
function initCounters(gsap, ScrollTrigger, reduceMotion) {
  const els = [...document.querySelectorAll('[data-count]')];
  const fmt = (v) => new Intl.NumberFormat(window.BRAIN.locale, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(Math.round(v));
  els.forEach((el) => { el.dataset.shown = el.dataset.count; el.textContent = fmt(+el.dataset.count); });
  window.BRAIN.onLang(() => els.forEach((el) => { el.textContent = fmt(+el.dataset.shown); }));
  if (!gsap || !ScrollTrigger || reduceMotion) return;
  els.forEach((el) => {
    const obj = { v: 0 };
    el.dataset.shown = 0;
    el.textContent = fmt(0);
    ScrollTrigger.create({
      trigger: el,
      start: 'top 85%',
      once: true,
      onEnter: () => gsap.to(obj, {
        v: +el.dataset.count, duration: CONFIG.speeds.counter, ease: 'power2.out',
        onUpdate: () => { el.dataset.shown = obj.v; el.textContent = fmt(obj.v); },
      }),
    });
  });
}

/* ==========================================================================
   Outils
   ========================================================================== */

/** Générateur pseudo-aléatoire reproductible. */
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bruit simplex 3D (d'après Stefan Gustavson, domaine public). Renvoie environ -1..1. */
function makeSimplex3(seed) {
  const grad = [[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]];
  const r = mulberry32(seed);
  const p = new Uint8Array(256).map((_, i) => i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  const perm = new Uint8Array(512), pm12 = new Uint8Array(512);
  for (let i = 0; i < 512; i++) { perm[i] = p[i & 255]; pm12[i] = perm[i] % 12; }
  const F3 = 1 / 3, G3 = 1 / 6;
  return function (xin, yin, zin) {
    let n0, n1, n2, n3;
    const s = (xin + yin + zin) * F3;
    const i = Math.floor(xin + s), j = Math.floor(yin + s), k = Math.floor(zin + s);
    const t = (i + j + k) * G3;
    const x0 = xin - (i - t), y0 = yin - (j - t), z0 = zin - (k - t);
    let i1, j1, k1, i2, j2, k2;
    if (x0 >= y0) {
      if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
      else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; }
      else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; }
    } else {
      if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; }
      else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; }
      else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
    }
    const x1 = x0 - i1 + G3, y1 = y0 - j1 + G3, z1 = z0 - k1 + G3;
    const x2 = x0 - i2 + 2 * G3, y2 = y0 - j2 + 2 * G3, z2 = z0 - k2 + 2 * G3;
    const x3 = x0 - 1 + 3 * G3, y3 = y0 - 1 + 3 * G3, z3 = z0 - 1 + 3 * G3;
    const ii = i & 255, jj = j & 255, kk = k & 255;
    const dot = (g, x, y, z) => g[0] * x + g[1] * y + g[2] * z;
    let t0 = 0.6 - x0 * x0 - y0 * y0 - z0 * z0;
    n0 = t0 < 0 ? 0 : (t0 *= t0, t0 * t0 * dot(grad[pm12[ii + perm[jj + perm[kk]]]], x0, y0, z0));
    let t1 = 0.6 - x1 * x1 - y1 * y1 - z1 * z1;
    n1 = t1 < 0 ? 0 : (t1 *= t1, t1 * t1 * dot(grad[pm12[ii + i1 + perm[jj + j1 + perm[kk + k1]]]], x1, y1, z1));
    let t2 = 0.6 - x2 * x2 - y2 * y2 - z2 * z2;
    n2 = t2 < 0 ? 0 : (t2 *= t2, t2 * t2 * dot(grad[pm12[ii + i2 + perm[jj + j2 + perm[kk + k2]]]], x2, y2, z2));
    let t3 = 0.6 - x3 * x3 - y3 * y3 - z3 * z3;
    n3 = t3 < 0 ? 0 : (t3 *= t3, t3 * t3 * dot(grad[pm12[ii + 1 + perm[jj + 1 + perm[kk + 1]]]], x3, y3, z3));
    return 32 * (n0 + n1 + n2 + n3);
  };
}

/** Petite texture ronde (points du graphe, halos). */
function makeDotTexture(THREE, soft = false) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  if (soft) {
    grd.addColorStop(0, 'rgba(255,255,255,0.9)');
    grd.addColorStop(0.25, 'rgba(255,255,255,0.35)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
  } else {
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.55, 'rgba(255,255,255,1)');
    grd.addColorStop(0.7, 'rgba(255,255,255,0)');
  }
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
