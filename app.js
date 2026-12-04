/* ==========================================================================
   BRAIN : app.js (l'appli)
   Tâches, notes reliées, liens et fichiers, budget, épargne, rappels .ics.
   Tout est stocké dans le localStorage du navigateur : aucun serveur, aucune clé.
   La langue et le bandeau cookies viennent de main.js (window.BRAIN).
   ========================================================================== */

const B = window.BRAIN;
const t = (k, v) => B.t(k, v);

/* ==========================================================================
   TEXTES DE L'APPLI
   ========================================================================== */
B.extend({
  fr: {
    'app.skip': 'Aller au contenu', 'app.sections': 'Sections',
    'nav.today': "Aujourd'hui", 'nav.notes': 'Notes', 'nav.links': 'Liens et fichiers', 'nav.budget': 'Budget', 'nav.goals': 'Épargne', 'nav.reminders': 'Rappels', 'nav.settings': 'Réglages',
    'nav.short.links': 'Liens', 'side.local': 'Tout est enregistré sur cet appareil.',
    'hello.morning': 'Bonjour', 'hello.evening': 'Bonsoir',
    'stat.tasks': 'Tâches à faire', 'stat.left': 'Reste ce mois-ci', 'stat.next': 'Prochain rappel', 'stat.none': 'Aucun', 'stat.noBudget': 'Pas de budget',
    'tasks.list': 'Tâches', 'tasks.filter': 'Filtre', 'tasks.add': 'Ajouter une tâche', 'tasks.label': 'Nouvelle tâche', 'tasks.placeholder': 'Ex. rendre le TD de compta', 'tasks.due': 'Pour le', 'tasks.prio': 'Priorité',
    'prio.low': 'Basse', 'prio.normal': 'Normale', 'prio.high': 'Haute', 'btn.add': 'Ajouter',
    'filter.all': 'Toutes', 'filter.active': 'À faire', 'filter.done': 'Faites',
    'tasks.empty': "Rien ici pour l'instant.", 'tasks.emptyActive': 'Plus rien à faire. Profite.',
    'tasks.propose': "Propose-m'en 3", 'tasks.focus': 'Ta tâche du moment', 'tasks.focusDone': "C'est fait", 'tasks.focusClear': 'Changer',
    'task.delete': 'Supprimer', 'task.toggle': 'Terminée', 'task.overdue': 'En retard', 'task.today': "Aujourd'hui",
    'pick.title': "Propose-m'en 3, j'en choisis un.", 'pick.sub': 'Choisis celle que tu attaques maintenant.', 'pick.notEnough': 'Ajoute au moins une tâche à faire et je te fais des propositions.', 'pick.close': 'Fermer',
    'why.overdue': 'en retard', 'why.today': "prévue aujourd'hui", 'why.soon': 'à faire bientôt', 'why.high': 'priorité haute', 'why.any': 'pour avancer',
    'notes.new': 'Nouvelle note', 'notes.search': 'Rechercher une note', 'notes.empty': 'Aucune note trouvée.', 'notes.titlePh': 'Titre', 'notes.body': 'Contenu',
    'notes.bodyPh': "Écris ici. [[Titre d'une note]] crée un lien, #mot crée une étiquette.", 'notes.mode': 'Mode', 'notes.edit': 'Écrire', 'notes.preview': 'Lire',
    'notes.backlinks': 'Notes qui pointent ici', 'notes.noBacklinks': 'Aucune note ne pointe ici pour le moment.', 'notes.delete': 'Supprimer la note', 'notes.untitled': 'Sans titre',
    'notes.saved': 'Enregistré', 'notes.confirmDelete': 'Supprimer cette note ?', 'notes.missing': 'Cette note n\'existe pas encore. Clique pour la créer.',
    'seed.title': 'Bienvenue dans BRAIN',
    'seed.body': "Ceci est une note. Ce que tu écris ici reste sur ton appareil.\n\n## Les liens\nÉcris [[Idées en vrac]] puis passe en mode Lire et clique dessus : la note se crée.\n\n## Les étiquettes\nAjoute #cours ou #argent pour retrouver tes notes plus vite.\n\n**Astuce** : dans Aujourd'hui, le bouton « Propose-m'en 3 » t'aide à choisir par quoi commencer.",
    'links.title': 'Liens', 'links.name': 'Nom', 'links.url': 'Adresse', 'links.tag': 'Étiquette (facultatif)', 'links.empty': 'Aucun lien enregistré.', 'links.open': 'Ouvrir',
    'files.title': 'Fichiers', 'files.pick': 'Choisir un fichier', 'files.save': 'Enregistrer', 'files.hint': '1,5 Mo maximum par fichier. Le navigateur garde environ 5 Mo en tout.',
    'files.empty': 'Aucun fichier.', 'files.tooBig': 'Ce fichier dépasse 1,5 Mo.', 'files.download': 'Télécharger', 'files.none': 'Choisis un fichier.',
    'budget.monthly': 'Budget du mois', 'budget.monthlyLabel': 'Montant mensuel', 'budget.set': 'Enregistrer', 'budget.spent': 'Dépensé', 'budget.left': 'Reste', 'budget.over': 'Dépassement', 'budget.budget': 'Budget',
    'budget.addTitle': 'Nouvelle dépense', 'budget.label': 'Libellé', 'budget.amount': 'Montant', 'budget.cat': 'Catégorie', 'budget.date': 'Date',
    'budget.byCat': 'Par catégorie', 'budget.list': 'Dépenses du mois', 'budget.empty': 'Aucune dépense ce mois-ci.', 'budget.prev': 'Mois précédent', 'budget.next': 'Mois suivant',
    'budget.tips': "Propose-m'en 3 économies", 'budget.tipsSub': 'Voici tes plus grosses catégories du mois. Choisis-en une et BRAIN en fait une tâche.',
    'budget.tip': '{a} de gagnés par mois en baissant de 20 %', 'budget.tipTask': 'Baisser mes dépenses « {c} » de 20 %', 'budget.tipsEmpty': 'Ajoute quelques dépenses ce mois-ci pour avoir des pistes.', 'budget.saved': 'Budget enregistré',
    'cat.food': 'Courses', 'cat.eat': 'Sorties et restos', 'cat.transport': 'Transports', 'cat.home': 'Logement', 'cat.study': 'Études', 'cat.subs': 'Abonnements', 'cat.health': 'Santé', 'cat.other': 'Autre',
    'goals.new': 'Nouvel objectif', 'goals.name': 'Nom', 'goals.namePh': 'Ex. Vacances à Lisbonne', 'goals.target': 'Montant visé', 'goals.saved': 'Déjà de côté', 'goals.deadline': 'Pour quand (facultatif)', 'goals.theme': 'Thème', 'goals.create': "Créer l'objectif",
    'theme.travel': 'Voyage', 'theme.car': 'Voiture', 'theme.home': 'Logement', 'theme.study': 'Études', 'theme.safety': 'Coussin de sécurité', 'theme.gift': 'Cadeau',
    'goals.empty': "Pas encore d'objectif. Les vacances, peut-être ?", 'goals.perMonth': '{a} par mois pour y arriver à temps', 'goals.reached': 'Objectif atteint, bravo.', 'goals.late': 'La date est passée. On en choisit une autre ?', 'goals.noDate': 'Sans date limite',
    'goals.add': 'Verser', 'goals.addLabel': 'Montant à verser', 'goals.delete': "Supprimer l'objectif", 'goals.remind': 'Rappel mensuel (.ics)', 'goals.remindTitle': 'Mettre {a} de côté pour « {g} »', 'goals.confirmDelete': 'Supprimer cet objectif ?',
    'rem.list': 'À venir', 'rem.new': 'Nouveau rappel', 'rem.title': 'Quoi', 'rem.titlePh': 'Ex. Payer le loyer', 'rem.date': 'Date', 'rem.time': 'Heure', 'rem.duration': 'Durée (min)', 'rem.repeat': 'Répéter',
    'rep.none': 'Jamais', 'rep.weekly': 'Chaque semaine', 'rep.monthly': 'Chaque mois', 'rem.alarm': 'Alerte', 'alarm.0': 'Aucune', 'alarm.15': '15 min avant', 'alarm.60': '1 h avant', 'alarm.1440': 'La veille',
    'rem.note': 'Note (facultatif)', 'rem.empty': 'Aucun rappel pour le moment.', 'rem.export': 'Ajouter au calendrier', 'rem.exportAll': 'Tout exporter (.ics)', 'rem.past': 'Passé', 'rem.nothing': 'Aucun rappel à exporter.',
    'rem.hint': "Le fichier .ics s'ouvre dans Calendrier sur iPhone et Mac. Google Agenda et Outlook le lisent aussi.",
    'set.appearance': 'Apparence', 'set.theme': 'Thème', 'set.themeA': 'Encre et ambre', 'set.themeB': 'Papier et sauge', 'set.currency': 'Devise', 'set.data': 'Tes données',
    'set.export': 'Exporter une sauvegarde', 'set.import': 'Importer une sauvegarde', 'set.importOk': 'Sauvegarde importée.', 'set.importBad': "Ce fichier n'est pas une sauvegarde BRAIN valide.",
    'set.wipe': 'Tout effacer', 'set.wipeConfirm': 'Tout effacer sur cet appareil ? Impossible de revenir en arrière.', 'set.wiped': 'Données effacées.', 'set.cookies': 'Revoir mon choix sur les cookies', 'set.storage': 'Espace utilisé dans ce navigateur : {n}.',
    'err.required': 'Ce champ est obligatoire.', 'err.amount': 'Indique un montant positif, avec deux décimales au plus.', 'err.url': 'Indique une adresse qui commence par http:// ou https://.',
    'err.date': 'Date invalide.', 'err.time': 'Heure invalide.', 'err.int': 'Indique un nombre entre {min} et {max}.', 'err.tooLong': '{n} caractères maximum.', 'err.rate': "Doucement : beaucoup d'ajouts d'un coup. Réessaie dans une minute.",
    'err.storage': "Impossible d'enregistrer : le stockage du navigateur est plein. Supprime un fichier ou exporte tes données.", 'err.savedLess': 'Le montant déjà de côté dépasse le montant visé.',
    'toast.added': 'Ajouté', 'toast.deleted': 'Supprimé', 'toast.focus': "C'est parti.", 'toast.done': 'Bien joué.', 'toast.ics': 'Fichier calendrier téléchargé',
  },
  en: {
    'app.skip': 'Skip to content', 'app.sections': 'Sections',
    'nav.today': 'Today', 'nav.notes': 'Notes', 'nav.links': 'Links & files', 'nav.budget': 'Budget', 'nav.goals': 'Savings', 'nav.reminders': 'Reminders', 'nav.settings': 'Settings',
    'nav.short.links': 'Links', 'side.local': 'Everything is saved on this device.',
    'hello.morning': 'Good morning', 'hello.evening': 'Good evening',
    'stat.tasks': 'Tasks to do', 'stat.left': 'Left this month', 'stat.next': 'Next reminder', 'stat.none': 'None', 'stat.noBudget': 'No budget set',
    'tasks.list': 'Tasks', 'tasks.filter': 'Filter', 'tasks.add': 'Add a task', 'tasks.label': 'New task', 'tasks.placeholder': 'E.g. hand in the accounting homework', 'tasks.due': 'Due', 'tasks.prio': 'Priority',
    'prio.low': 'Low', 'prio.normal': 'Normal', 'prio.high': 'High', 'btn.add': 'Add',
    'filter.all': 'All', 'filter.active': 'To do', 'filter.done': 'Done',
    'tasks.empty': 'Nothing here yet.', 'tasks.emptyActive': 'Nothing left to do. Enjoy it.',
    'tasks.propose': 'Give me 3', 'tasks.focus': 'Your task right now', 'tasks.focusDone': 'Done', 'tasks.focusClear': 'Change',
    'task.delete': 'Delete', 'task.toggle': 'Done', 'task.overdue': 'Overdue', 'task.today': 'Today',
    'pick.title': "Give me 3, I'll pick one.", 'pick.sub': "Choose the one you're tackling now.", 'pick.notEnough': "Add at least one task to do and I'll suggest some.", 'pick.close': 'Close',
    'why.overdue': 'overdue', 'why.today': 'due today', 'why.soon': 'due soon', 'why.high': 'high priority', 'why.any': 'to keep moving',
    'notes.new': 'New note', 'notes.search': 'Search notes', 'notes.empty': 'No notes found.', 'notes.titlePh': 'Title', 'notes.body': 'Content',
    'notes.bodyPh': 'Write here. [[Note title]] makes a link, #word makes a tag.', 'notes.mode': 'Mode', 'notes.edit': 'Write', 'notes.preview': 'Read',
    'notes.backlinks': 'Notes linking here', 'notes.noBacklinks': 'No note links here yet.', 'notes.delete': 'Delete note', 'notes.untitled': 'Untitled',
    'notes.saved': 'Saved', 'notes.confirmDelete': 'Delete this note?', 'notes.missing': "This note doesn't exist yet. Click to create it.",
    'seed.title': 'Welcome to BRAIN',
    'seed.body': "This is a note. What you write here stays on your device.\n\n## Links\nType [[Random ideas]], switch to Read mode and click it: the note gets created.\n\n## Tags\nAdd #classes or #money to find your notes faster.\n\n**Tip**: in Today, the \"Give me 3\" button helps you decide where to start.",
    'links.title': 'Links', 'links.name': 'Name', 'links.url': 'Address', 'links.tag': 'Tag (optional)', 'links.empty': 'No links saved.', 'links.open': 'Open',
    'files.title': 'Files', 'files.pick': 'Choose a file', 'files.save': 'Save', 'files.hint': 'Up to 1.5 MB per file. The browser keeps about 5 MB in total.',
    'files.empty': 'No files.', 'files.tooBig': 'This file is over 1.5 MB.', 'files.download': 'Download', 'files.none': 'Choose a file.',
    'budget.monthly': 'Monthly budget', 'budget.monthlyLabel': 'Amount per month', 'budget.set': 'Save', 'budget.spent': 'Spent', 'budget.left': 'Left', 'budget.over': 'Over budget', 'budget.budget': 'Budget',
    'budget.addTitle': 'New expense', 'budget.label': 'Label', 'budget.amount': 'Amount', 'budget.cat': 'Category', 'budget.date': 'Date',
    'budget.byCat': 'By category', 'budget.list': "This month's expenses", 'budget.empty': 'No expenses this month.', 'budget.prev': 'Previous month', 'budget.next': 'Next month',
    'budget.tips': 'Give me 3 ways to save', 'budget.tipsSub': 'These are your biggest categories this month. Pick one and BRAIN turns it into a task.',
    'budget.tip': '{a} saved per month by cutting 20%', 'budget.tipTask': 'Cut my "{c}" spending by 20%', 'budget.tipsEmpty': 'Add a few expenses this month to get ideas.', 'budget.saved': 'Budget saved',
    'cat.food': 'Groceries', 'cat.eat': 'Eating out', 'cat.transport': 'Transport', 'cat.home': 'Housing', 'cat.study': 'Studies', 'cat.subs': 'Subscriptions', 'cat.health': 'Health', 'cat.other': 'Other',
    'goals.new': 'New goal', 'goals.name': 'Name', 'goals.namePh': 'E.g. Trip to Lisbon', 'goals.target': 'Target amount', 'goals.saved': 'Already saved', 'goals.deadline': 'By when (optional)', 'goals.theme': 'Theme', 'goals.create': 'Create goal',
    'theme.travel': 'Travel', 'theme.car': 'Car', 'theme.home': 'Home', 'theme.study': 'Studies', 'theme.safety': 'Safety net', 'theme.gift': 'Gift',
    'goals.empty': 'No goals yet. Holidays, maybe?', 'goals.perMonth': '{a} per month to get there on time', 'goals.reached': 'Goal reached, well done.', 'goals.late': 'The date has passed. Pick a new one?', 'goals.noDate': 'No deadline',
    'goals.add': 'Add', 'goals.addLabel': 'Amount to add', 'goals.delete': 'Delete goal', 'goals.remind': 'Monthly reminder (.ics)', 'goals.remindTitle': 'Set aside {a} for "{g}"', 'goals.confirmDelete': 'Delete this goal?',
    'rem.list': 'Upcoming', 'rem.new': 'New reminder', 'rem.title': 'What', 'rem.titlePh': 'E.g. Pay the rent', 'rem.date': 'Date', 'rem.time': 'Time', 'rem.duration': 'Duration (min)', 'rem.repeat': 'Repeat',
    'rep.none': 'Never', 'rep.weekly': 'Every week', 'rep.monthly': 'Every month', 'rem.alarm': 'Alert', 'alarm.0': 'None', 'alarm.15': '15 min before', 'alarm.60': '1 hour before', 'alarm.1440': 'The day before',
    'rem.note': 'Note (optional)', 'rem.empty': 'No reminders yet.', 'rem.export': 'Add to calendar', 'rem.exportAll': 'Export all (.ics)', 'rem.past': 'Past', 'rem.nothing': 'No reminders to export.',
    'rem.hint': 'The .ics file opens in Calendar on iPhone and Mac. Google Calendar and Outlook read it too.',
    'set.appearance': 'Appearance', 'set.theme': 'Theme', 'set.themeA': 'Ink and amber', 'set.themeB': 'Paper and sage', 'set.currency': 'Currency', 'set.data': 'Your data',
    'set.export': 'Export a backup', 'set.import': 'Import a backup', 'set.importOk': 'Backup imported.', 'set.importBad': "This file isn't a valid BRAIN backup.",
    'set.wipe': 'Erase everything', 'set.wipeConfirm': "Erase everything on this device? This can't be undone.", 'set.wiped': 'Data erased.', 'set.cookies': 'Review my cookie choice', 'set.storage': 'Space used in this browser: {n}.',
    'err.required': 'This field is required.', 'err.amount': 'Enter a positive amount, with two decimals at most.', 'err.url': 'Enter an address starting with http:// or https://.',
    'err.date': 'Invalid date.', 'err.time': 'Invalid time.', 'err.int': 'Enter a number between {min} and {max}.', 'err.tooLong': '{n} characters max.', 'err.rate': 'Easy there: lots of entries at once. Try again in a minute.',
    'err.storage': "Couldn't save: browser storage is full. Delete a file or export your data.", 'err.savedLess': 'The amount already saved is higher than the target.',
    'toast.added': 'Added', 'toast.deleted': 'Deleted', 'toast.focus': "Let's go.", 'toast.done': 'Nice work.', 'toast.ics': 'Calendar file downloaded',
  },
  ru: {
    'app.skip': 'К содержимому', 'app.sections': 'Разделы',
    'nav.today': 'Сегодня', 'nav.notes': 'Заметки', 'nav.links': 'Ссылки и файлы', 'nav.budget': 'Бюджет', 'nav.goals': 'Накопления', 'nav.reminders': 'Напоминания', 'nav.settings': 'Настройки',
    'nav.short.links': 'Ссылки', 'side.local': 'Всё хранится на этом устройстве.',
    'hello.morning': 'Доброе утро', 'hello.evening': 'Добрый вечер',
    'stat.tasks': 'Задач осталось', 'stat.left': 'Остаток на месяц', 'stat.next': 'Ближайшее напоминание', 'stat.none': 'Нет', 'stat.noBudget': 'Бюджет не задан',
    'tasks.list': 'Задачи', 'tasks.filter': 'Фильтр', 'tasks.add': 'Добавить задачу', 'tasks.label': 'Новая задача', 'tasks.placeholder': 'Напр. сдать задание по бухучёту', 'tasks.due': 'Срок', 'tasks.prio': 'Приоритет',
    'prio.low': 'Низкий', 'prio.normal': 'Обычный', 'prio.high': 'Высокий', 'btn.add': 'Добавить',
    'filter.all': 'Все', 'filter.active': 'Сделать', 'filter.done': 'Готово',
    'tasks.empty': 'Пока пусто.', 'tasks.emptyActive': 'Всё сделано. Отдыхай.',
    'tasks.propose': 'Предложи три', 'tasks.focus': 'Твоя задача сейчас', 'tasks.focusDone': 'Готово', 'tasks.focusClear': 'Сменить',
    'task.delete': 'Удалить', 'task.toggle': 'Готово', 'task.overdue': 'Просрочено', 'task.today': 'Сегодня',
    'pick.title': 'Предложи три, я выберу одно.', 'pick.sub': 'Выбери, за что берёшься сейчас.', 'pick.notEnough': 'Добавь хотя бы одну задачу, и я что-нибудь предложу.', 'pick.close': 'Закрыть',
    'why.overdue': 'просрочено', 'why.today': 'на сегодня', 'why.soon': 'скоро срок', 'why.high': 'высокий приоритет', 'why.any': 'чтобы двигаться дальше',
    'notes.new': 'Новая заметка', 'notes.search': 'Поиск заметок', 'notes.empty': 'Заметок не найдено.', 'notes.titlePh': 'Заголовок', 'notes.body': 'Текст',
    'notes.bodyPh': 'Пиши здесь. [[Название заметки]] создаёт ссылку, #слово создаёт метку.', 'notes.mode': 'Режим', 'notes.edit': 'Писать', 'notes.preview': 'Читать',
    'notes.backlinks': 'Заметки со ссылкой сюда', 'notes.noBacklinks': 'Пока ни одна заметка сюда не ссылается.', 'notes.delete': 'Удалить заметку', 'notes.untitled': 'Без названия',
    'notes.saved': 'Сохранено', 'notes.confirmDelete': 'Удалить эту заметку?', 'notes.missing': 'Такой заметки ещё нет. Нажми, чтобы создать.',
    'seed.title': 'Добро пожаловать в BRAIN',
    'seed.body': 'Это заметка. Всё, что ты здесь пишешь, остаётся на твоём устройстве.\n\n## Ссылки\nНапиши [[Идеи вразброс]], перейди в режим «Читать» и нажми на ссылку: заметка создастся.\n\n## Метки\nДобавь #учёба или #деньги, чтобы быстрее находить заметки.\n\n**Совет**: в разделе «Сегодня» кнопка «Предложи три» помогает решить, с чего начать.',
    'links.title': 'Ссылки', 'links.name': 'Название', 'links.url': 'Адрес', 'links.tag': 'Метка (необязательно)', 'links.empty': 'Ссылок пока нет.', 'links.open': 'Открыть',
    'files.title': 'Файлы', 'files.pick': 'Выбрать файл', 'files.save': 'Сохранить', 'files.hint': 'До 1,5 МБ на файл. Браузер хранит около 5 МБ в сумме.',
    'files.empty': 'Файлов нет.', 'files.tooBig': 'Файл больше 1,5 МБ.', 'files.download': 'Скачать', 'files.none': 'Выбери файл.',
    'budget.monthly': 'Бюджет на месяц', 'budget.monthlyLabel': 'Сумма в месяц', 'budget.set': 'Сохранить', 'budget.spent': 'Потрачено', 'budget.left': 'Осталось', 'budget.over': 'Перерасход', 'budget.budget': 'Бюджет',
    'budget.addTitle': 'Новый расход', 'budget.label': 'Описание', 'budget.amount': 'Сумма', 'budget.cat': 'Категория', 'budget.date': 'Дата',
    'budget.byCat': 'По категориям', 'budget.list': 'Расходы за месяц', 'budget.empty': 'В этом месяце расходов нет.', 'budget.prev': 'Предыдущий месяц', 'budget.next': 'Следующий месяц',
    'budget.tips': 'Предложи три способа сэкономить', 'budget.tipsSub': 'Это твои самые крупные категории за месяц. Выбери одну, и BRAIN сделает из неё задачу.',
    'budget.tip': '{a} в месяц, если сократить на 20 %', 'budget.tipTask': 'Сократить расходы «{c}» на 20 %', 'budget.tipsEmpty': 'Добавь несколько расходов за месяц, чтобы получить идеи.', 'budget.saved': 'Бюджет сохранён',
    'cat.food': 'Продукты', 'cat.eat': 'Кафе и развлечения', 'cat.transport': 'Транспорт', 'cat.home': 'Жильё', 'cat.study': 'Учёба', 'cat.subs': 'Подписки', 'cat.health': 'Здоровье', 'cat.other': 'Другое',
    'goals.new': 'Новая цель', 'goals.name': 'Название', 'goals.namePh': 'Напр. Поездка в Лиссабон', 'goals.target': 'Нужная сумма', 'goals.saved': 'Уже отложено', 'goals.deadline': 'К какому сроку (необязательно)', 'goals.theme': 'Тема', 'goals.create': 'Создать цель',
    'theme.travel': 'Путешествие', 'theme.car': 'Машина', 'theme.home': 'Жильё', 'theme.study': 'Учёба', 'theme.safety': 'Подушка безопасности', 'theme.gift': 'Подарок',
    'goals.empty': 'Целей пока нет. Может, отпуск?', 'goals.perMonth': '{a} в месяц, чтобы успеть', 'goals.reached': 'Цель достигнута, отлично.', 'goals.late': 'Срок прошёл. Выберем новый?', 'goals.noDate': 'Без срока',
    'goals.add': 'Внести', 'goals.addLabel': 'Сумма взноса', 'goals.delete': 'Удалить цель', 'goals.remind': 'Ежемесячное напоминание (.ics)', 'goals.remindTitle': 'Отложить {a} на «{g}»', 'goals.confirmDelete': 'Удалить эту цель?',
    'rem.list': 'Предстоящие', 'rem.new': 'Новое напоминание', 'rem.title': 'Что', 'rem.titlePh': 'Напр. Оплатить аренду', 'rem.date': 'Дата', 'rem.time': 'Время', 'rem.duration': 'Длительность (мин)', 'rem.repeat': 'Повтор',
    'rep.none': 'Никогда', 'rep.weekly': 'Каждую неделю', 'rep.monthly': 'Каждый месяц', 'rem.alarm': 'Оповещение', 'alarm.0': 'Нет', 'alarm.15': 'За 15 мин', 'alarm.60': 'За 1 час', 'alarm.1440': 'Накануне',
    'rem.note': 'Заметка (необязательно)', 'rem.empty': 'Напоминаний пока нет.', 'rem.export': 'Добавить в календарь', 'rem.exportAll': 'Экспортировать всё (.ics)', 'rem.past': 'Прошло', 'rem.nothing': 'Нечего экспортировать.',
    'rem.hint': 'Файл .ics открывается в Календаре на iPhone и Mac. Google Календарь и Outlook тоже его понимают.',
    'set.appearance': 'Внешний вид', 'set.theme': 'Тема', 'set.themeA': 'Чернила и янтарь', 'set.themeB': 'Бумага и шалфей', 'set.currency': 'Валюта', 'set.data': 'Твои данные',
    'set.export': 'Сохранить резервную копию', 'set.import': 'Загрузить резервную копию', 'set.importOk': 'Резервная копия загружена.', 'set.importBad': 'Это не резервная копия BRAIN.',
    'set.wipe': 'Стереть всё', 'set.wipeConfirm': 'Стереть всё на этом устройстве? Отменить будет нельзя.', 'set.wiped': 'Данные стёрты.', 'set.cookies': 'Изменить выбор по cookies', 'set.storage': 'Занято в этом браузере: {n}.',
    'err.required': 'Обязательное поле.', 'err.amount': 'Укажи положительную сумму, не больше двух знаков после запятой.', 'err.url': 'Адрес должен начинаться с http:// или https://.',
    'err.date': 'Неверная дата.', 'err.time': 'Неверное время.', 'err.int': 'Укажи число от {min} до {max}.', 'err.tooLong': 'Не больше {n} символов.', 'err.rate': 'Не так быстро: слишком много записей подряд. Попробуй через минуту.',
    'err.storage': 'Не удалось сохранить: хранилище браузера заполнено. Удали файл или экспортируй данные.', 'err.savedLess': 'Отложенная сумма больше нужной.',
    'toast.added': 'Добавлено', 'toast.deleted': 'Удалено', 'toast.focus': 'Вперёд.', 'toast.done': 'Отлично.', 'toast.ics': 'Файл календаря скачан',
  },
  es: {
    'app.skip': 'Ir al contenido', 'app.sections': 'Secciones',
    'nav.today': 'Hoy', 'nav.notes': 'Notas', 'nav.links': 'Enlaces y archivos', 'nav.budget': 'Presupuesto', 'nav.goals': 'Ahorro', 'nav.reminders': 'Recordatorios', 'nav.settings': 'Ajustes',
    'nav.short.links': 'Enlaces', 'side.local': 'Todo se guarda en este dispositivo.',
    'hello.morning': 'Buenos días', 'hello.evening': 'Buenas tardes',
    'stat.tasks': 'Tareas pendientes', 'stat.left': 'Te queda este mes', 'stat.next': 'Próximo recordatorio', 'stat.none': 'Ninguno', 'stat.noBudget': 'Sin presupuesto',
    'tasks.list': 'Tareas', 'tasks.filter': 'Filtro', 'tasks.add': 'Añadir una tarea', 'tasks.label': 'Nueva tarea', 'tasks.placeholder': 'Ej. entregar el trabajo de contabilidad', 'tasks.due': 'Para el', 'tasks.prio': 'Prioridad',
    'prio.low': 'Baja', 'prio.normal': 'Normal', 'prio.high': 'Alta', 'btn.add': 'Añadir',
    'filter.all': 'Todas', 'filter.active': 'Pendientes', 'filter.done': 'Hechas',
    'tasks.empty': 'Nada por aquí todavía.', 'tasks.emptyActive': 'No queda nada pendiente. Disfruta.',
    'tasks.propose': 'Proponme 3', 'tasks.focus': 'Tu tarea de ahora', 'tasks.focusDone': 'Hecha', 'tasks.focusClear': 'Cambiar',
    'task.delete': 'Eliminar', 'task.toggle': 'Hecha', 'task.overdue': 'Atrasada', 'task.today': 'Hoy',
    'pick.title': 'Proponme 3, yo elijo una.', 'pick.sub': 'Elige la que vas a empezar ahora.', 'pick.notEnough': 'Añade al menos una tarea pendiente y te propongo algo.', 'pick.close': 'Cerrar',
    'why.overdue': 'atrasada', 'why.today': 'para hoy', 'why.soon': 'vence pronto', 'why.high': 'prioridad alta', 'why.any': 'para avanzar',
    'notes.new': 'Nueva nota', 'notes.search': 'Buscar notas', 'notes.empty': 'No hay notas.', 'notes.titlePh': 'Título', 'notes.body': 'Contenido',
    'notes.bodyPh': 'Escribe aquí. [[Título de una nota]] crea un enlace, #palabra crea una etiqueta.', 'notes.mode': 'Modo', 'notes.edit': 'Escribir', 'notes.preview': 'Leer',
    'notes.backlinks': 'Notas que enlazan aquí', 'notes.noBacklinks': 'Ninguna nota enlaza aquí todavía.', 'notes.delete': 'Eliminar la nota', 'notes.untitled': 'Sin título',
    'notes.saved': 'Guardado', 'notes.confirmDelete': '¿Eliminar esta nota?', 'notes.missing': 'Esta nota aún no existe. Haz clic para crearla.',
    'seed.title': 'Bienvenido a BRAIN',
    'seed.body': 'Esto es una nota. Lo que escribes aquí se queda en tu dispositivo.\n\n## Enlaces\nEscribe [[Ideas sueltas]], pasa al modo Leer y haz clic: la nota se crea.\n\n## Etiquetas\nAñade #clases o #dinero para encontrar tus notas más rápido.\n\n**Truco**: en Hoy, el botón «Proponme 3» te ayuda a decidir por dónde empezar.',
    'links.title': 'Enlaces', 'links.name': 'Nombre', 'links.url': 'Dirección', 'links.tag': 'Etiqueta (opcional)', 'links.empty': 'No hay enlaces guardados.', 'links.open': 'Abrir',
    'files.title': 'Archivos', 'files.pick': 'Elegir un archivo', 'files.save': 'Guardar', 'files.hint': 'Hasta 1,5 MB por archivo. El navegador guarda unos 5 MB en total.',
    'files.empty': 'No hay archivos.', 'files.tooBig': 'Este archivo pasa de 1,5 MB.', 'files.download': 'Descargar', 'files.none': 'Elige un archivo.',
    'budget.monthly': 'Presupuesto del mes', 'budget.monthlyLabel': 'Importe mensual', 'budget.set': 'Guardar', 'budget.spent': 'Gastado', 'budget.left': 'Queda', 'budget.over': 'Te has pasado', 'budget.budget': 'Presupuesto',
    'budget.addTitle': 'Nuevo gasto', 'budget.label': 'Concepto', 'budget.amount': 'Importe', 'budget.cat': 'Categoría', 'budget.date': 'Fecha',
    'budget.byCat': 'Por categoría', 'budget.list': 'Gastos del mes', 'budget.empty': 'No hay gastos este mes.', 'budget.prev': 'Mes anterior', 'budget.next': 'Mes siguiente',
    'budget.tips': 'Proponme 3 ahorros', 'budget.tipsSub': 'Estas son tus categorías más grandes del mes. Elige una y BRAIN la convierte en tarea.',
    'budget.tip': '{a} ahorrados al mes si bajas un 20 %', 'budget.tipTask': 'Bajar un 20 % mis gastos en «{c}»', 'budget.tipsEmpty': 'Añade algunos gastos este mes para tener ideas.', 'budget.saved': 'Presupuesto guardado',
    'cat.food': 'Compras', 'cat.eat': 'Salidas y restaurantes', 'cat.transport': 'Transporte', 'cat.home': 'Vivienda', 'cat.study': 'Estudios', 'cat.subs': 'Suscripciones', 'cat.health': 'Salud', 'cat.other': 'Otros',
    'goals.new': 'Nuevo objetivo', 'goals.name': 'Nombre', 'goals.namePh': 'Ej. Viaje a Lisboa', 'goals.target': 'Importe objetivo', 'goals.saved': 'Ya ahorrado', 'goals.deadline': 'Para cuándo (opcional)', 'goals.theme': 'Tema', 'goals.create': 'Crear objetivo',
    'theme.travel': 'Viaje', 'theme.car': 'Coche', 'theme.home': 'Vivienda', 'theme.study': 'Estudios', 'theme.safety': 'Colchón de seguridad', 'theme.gift': 'Regalo',
    'goals.empty': 'Aún no hay objetivos. ¿Unas vacaciones?', 'goals.perMonth': '{a} al mes para llegar a tiempo', 'goals.reached': 'Objetivo cumplido, enhorabuena.', 'goals.late': 'La fecha ya pasó. ¿Elegimos otra?', 'goals.noDate': 'Sin fecha límite',
    'goals.add': 'Añadir', 'goals.addLabel': 'Importe a añadir', 'goals.delete': 'Eliminar el objetivo', 'goals.remind': 'Recordatorio mensual (.ics)', 'goals.remindTitle': 'Apartar {a} para «{g}»', 'goals.confirmDelete': '¿Eliminar este objetivo?',
    'rem.list': 'Próximos', 'rem.new': 'Nuevo recordatorio', 'rem.title': 'Qué', 'rem.titlePh': 'Ej. Pagar el alquiler', 'rem.date': 'Fecha', 'rem.time': 'Hora', 'rem.duration': 'Duración (min)', 'rem.repeat': 'Repetir',
    'rep.none': 'Nunca', 'rep.weekly': 'Cada semana', 'rep.monthly': 'Cada mes', 'rem.alarm': 'Aviso', 'alarm.0': 'Ninguno', 'alarm.15': '15 min antes', 'alarm.60': '1 h antes', 'alarm.1440': 'El día antes',
    'rem.note': 'Nota (opcional)', 'rem.empty': 'Aún no hay recordatorios.', 'rem.export': 'Añadir al calendario', 'rem.exportAll': 'Exportar todo (.ics)', 'rem.past': 'Pasado', 'rem.nothing': 'No hay recordatorios para exportar.',
    'rem.hint': 'El archivo .ics se abre en Calendario en iPhone y Mac. Google Calendar y Outlook también lo leen.',
    'set.appearance': 'Apariencia', 'set.theme': 'Tema', 'set.themeA': 'Tinta y ámbar', 'set.themeB': 'Papel y salvia', 'set.currency': 'Moneda', 'set.data': 'Tus datos',
    'set.export': 'Exportar una copia', 'set.import': 'Importar una copia', 'set.importOk': 'Copia importada.', 'set.importBad': 'Este archivo no es una copia válida de BRAIN.',
    'set.wipe': 'Borrarlo todo', 'set.wipeConfirm': '¿Borrar todo en este dispositivo? No se puede deshacer.', 'set.wiped': 'Datos borrados.', 'set.cookies': 'Revisar mi elección de cookies', 'set.storage': 'Espacio usado en este navegador: {n}.',
    'err.required': 'Este campo es obligatorio.', 'err.amount': 'Indica un importe positivo, con dos decimales como mucho.', 'err.url': 'Indica una dirección que empiece por http:// o https://.',
    'err.date': 'Fecha no válida.', 'err.time': 'Hora no válida.', 'err.int': 'Indica un número entre {min} y {max}.', 'err.tooLong': '{n} caracteres como máximo.', 'err.rate': 'Despacio: muchas entradas seguidas. Vuelve a intentarlo en un minuto.',
    'err.storage': 'No se pudo guardar: el almacenamiento del navegador está lleno. Borra un archivo o exporta tus datos.', 'err.savedLess': 'Lo ahorrado supera el importe objetivo.',
    'toast.added': 'Añadido', 'toast.deleted': 'Eliminado', 'toast.focus': 'Vamos allá.', 'toast.done': 'Bien hecho.', 'toast.ics': 'Archivo de calendario descargado',
  },
});
// Réapplique la langue maintenant que les textes de l'appli sont connus
B.setLang(B.lang);

/* ==========================================================================
   DONNÉES (localStorage)
   ========================================================================== */
const DATA_KEY = 'brain.data.v1';
const FILES_KEY = 'brain.files.v1';
const MAX_FILE = 1.5 * 1024 * 1024;

const emptyData = () => ({
  version: 1,
  tasks: [], focusId: null, notes: [], links: [], expenses: [], goals: [], reminders: [],
  budget: { monthly: 0 },
  settings: { theme: 'a', currency: 'EUR' },
});

function loadData() {
  try {
    const raw = localStorage.getItem(DATA_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    return sanitizeData(d);
  } catch { return null; }
}

/** Vérifie la forme des données (au chargement et à l'import). */
function sanitizeData(d) {
  if (!d || typeof d !== 'object') return null;
  const base = emptyData();
  for (const k of ['tasks', 'notes', 'links', 'expenses', 'goals', 'reminders']) base[k] = Array.isArray(d[k]) ? d[k].filter((x) => x && typeof x === 'object' && typeof x.id === 'string') : [];
  base.focusId = typeof d.focusId === 'string' ? d.focusId : null;
  base.budget.monthly = Number.isFinite(+d?.budget?.monthly) ? Math.max(0, +d.budget.monthly) : 0;
  base.settings.theme = d?.settings?.theme === 'b' ? 'b' : 'a';
  base.settings.currency = typeof d?.settings?.currency === 'string' && /^[A-Z]{3}$/.test(d.settings.currency) ? d.settings.currency : 'EUR';
  return base;
}

let data = loadData();
const firstVisit = !data;
if (!data) data = emptyData();

function save() {
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
    return true;
  } catch {
    toast(t('err.storage'));
    return false;
  }
}

function loadFiles() { try { return JSON.parse(localStorage.getItem(FILES_KEY) || '[]'); } catch { return []; } }
function saveFiles(files) {
  try { localStorage.setItem(FILES_KEY, JSON.stringify(files)); return true; } catch { toast(t('err.storage')); return false; }
}

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

/* ==========================================================================
   OUTILS : dates, montants, DOM
   ========================================================================== */
const pad = (n) => String(n).padStart(2, '0');
const isoDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseDay = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const daysBetween = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 86400000);
const validDay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(parseDay(s).getTime()) && isoDay(parseDay(s)) === s;

function money(n, opts = {}) {
  try {
    return new Intl.NumberFormat(B.locale, { style: 'currency', currency: data.settings.currency, maximumFractionDigits: opts.round ? 0 : 2, minimumFractionDigits: opts.round ? 0 : undefined }).format(n);
  } catch { return `${n.toFixed(2)} ${data.settings.currency}`; }
}
const fmtDate = (s, o = { day: 'numeric', month: 'short' }) => new Intl.DateTimeFormat(B.locale, o).format(parseDay(s));
/** Lit un montant saisi à la française (1 234,50) ou à l'anglaise (1234.50). */
function parseAmount(raw) {
  const s = String(raw).trim().replace(/[\s\u00a0\u202f]/g, '').replace(/[€$£₽]/g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return NaN;
  return Number(s);
}

/** Crée un élément DOM sans jamais injecter de HTML venant de l'utilisateur. */
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v; // réservé aux icônes SVG internes
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(c));
  return el;
}

const ICONS = {
  today: '<path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="9"/>',
  notes: '<path d="M6 3h9l3 3v15H6z"/><path d="M9 9h6M9 13h6M9 17h4"/>',
  links: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  budget: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M16 14.5h2"/>',
  goals: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
  reminders: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  settings: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
  travel: '<path d="M2.5 13.5l19-7.5-5.5 15-3-6.5z"/><path d="M13 14.5l8.5-8.5"/>',
  car: '<path d="M4 16v-4l2.2-5h11.6l2.2 5v4z"/><path d="M4 12h16"/><circle cx="8" cy="16.5" r="1.8"/><circle cx="16" cy="16.5" r="1.8"/>',
  home: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/>',
  study: '<path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4z"/><path d="M20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/>',
  safety: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  gift: '<rect x="4" y="9" width="16" height="11" rx="1"/><path d="M3 9h18M12 9v11"/><path d="M12 9c-1.5-3.5-5.5-4-5.5-1.5S12 9 12 9s5.5 0 5.5-1.5S13.5 5.5 12 9z"/>',
};
const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

let toastTimer;
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-on'), 2600);
}

/* ==========================================================================
   FORMULAIRES : validation, champ piège, limite d'envoi
   ========================================================================== */
const RATE = { max: 25, windowMs: 60000, key: 'brain.rate' };

/** Limite d'envoi côté navigateur : 25 ajouts par minute au maximum. */
function rateOk() {
  const now = Date.now();
  let hits = [];
  try { hits = JSON.parse(sessionStorage.getItem(RATE.key) || '[]'); } catch { /* rien */ }
  hits = hits.filter((x) => now - x < RATE.windowMs);
  if (hits.length >= RATE.max) return false;
  hits.push(now);
  try { sessionStorage.setItem(RATE.key, JSON.stringify(hits)); } catch { /* rien */ }
  return true;
}

/**
 * Valide un formulaire selon des règles simples.
 * Renvoie les valeurs nettoyées, ou null si une erreur est affichée.
 */
function validate(form, rules) {
  const msg = form.querySelector('.form-msg');
  msg.textContent = '';
  // Champ piège : un robot le remplit, un humain ne le voit pas
  if (form.elements.website && form.elements.website.value) return null;

  const out = {};
  let firstBad = null;
  for (const [name, r] of Object.entries(rules)) {
    const el = form.elements[name];
    const errEl = form.querySelector(`.field-error[data-for="${name}"]`);
    let raw = (el.value ?? '').trim();
    let err = '';
    if (r.required && !raw) err = t('err.required');
    else if (raw && r.max && raw.length > r.max) err = t('err.tooLong', { n: r.max });
    else if (raw && r.type === 'amount') { const v = parseAmount(raw); if (!(v > 0) || v > 1e9) err = t('err.amount'); else raw = v; }
    else if (raw && r.type === 'amount0') { const v = parseAmount(raw); if (!(v >= 0) || v > 1e9) err = t('err.amount'); else raw = v; }
    else if (raw && r.type === 'url') { try { const u = new URL(raw); if (!/^https?:$/.test(u.protocol)) throw 0; raw = u.href; } catch { err = t('err.url'); } }
    else if (raw && r.type === 'date') { if (!validDay(raw)) err = t('err.date'); }
    else if (raw && r.type === 'time') { if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(raw)) err = t('err.time'); }
    else if (raw && r.type === 'int') { const v = Number(raw); if (!Number.isInteger(v) || v < r.min || v > r.maxNum) err = t('err.int', { min: r.min, max: r.maxNum }); else raw = v; }
    if (r.type === 'amount0' && !raw) raw = 0;
    if (errEl) errEl.textContent = err;
    el.setAttribute('aria-invalid', err ? 'true' : 'false');
    if (err && !firstBad) firstBad = el;
    out[name] = raw;
  }
  if (firstBad) { firstBad.focus(); return null; }
  if (!rateOk()) { msg.textContent = t('err.rate'); return null; }
  return out;
}

function clearErrors(form) {
  form.querySelectorAll('.field-error').forEach((e) => { e.textContent = ''; });
  form.querySelectorAll('[aria-invalid]').forEach((e) => e.setAttribute('aria-invalid', 'false'));
  const m = form.querySelector('.form-msg'); if (m) m.textContent = '';
}

/* ==========================================================================
   NAVIGATION
   ========================================================================== */
const VIEWS = ['today', 'notes', 'links', 'budget', 'goals', 'reminders', 'settings'];
let view = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today';

function buildNav() {
  const side = document.getElementById('side-nav');
  const tabs = document.getElementById('tab-nav');
  side.innerHTML = '';
  tabs.innerHTML = '';
  VIEWS.forEach((v) => {
    const label = t(`nav.${v}`);
    side.append(h('button', { type: 'button', 'data-view': v, html: icon(v), onclick: () => go(v) }, label));
    const short = v === 'links' ? t('nav.short.links') : label;
    tabs.append(h('button', { type: 'button', 'data-view': v, html: icon(v), onclick: () => go(v), 'aria-label': label }, h('span', { text: short })));
  });
  markNav();
}
function markNav() {
  document.querySelectorAll('[data-view]').forEach((b) => {
    if (b.dataset.view === view) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
}
function go(v) {
  view = v;
  history.replaceState(null, '', `#${v}`);
  VIEWS.forEach((x) => { document.getElementById(`view-${x}`).hidden = x !== v; });
  markNav();
  render();
  document.getElementById('main').focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
addEventListener('hashchange', () => { const v = location.hash.slice(1); if (VIEWS.includes(v) && v !== view) go(v); });

/* ==========================================================================
   AUJOURD'HUI : tâches et « propose-m'en 3 »
   ========================================================================== */
let taskFilter = 'active';

function renderToday() {
  const now = new Date();
  document.getElementById('h-today').textContent = t(now.getHours() < 18 ? 'hello.morning' : 'hello.evening');
  document.getElementById('today-date').textContent = new Intl.DateTimeFormat(B.locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(now);

  // Statistiques
  const active = data.tasks.filter((x) => !x.done);
  const month = isoDay().slice(0, 7);
  const spent = data.expenses.filter((e) => e.date.startsWith(month)).reduce((s, e) => s + e.amount, 0);
  const next = upcomingReminders()[0];
  const stats = document.getElementById('today-stats');
  stats.innerHTML = '';
  stats.append(
    stat(t('stat.tasks'), String(active.length)),
    stat(t('stat.left'), data.budget.monthly ? money(data.budget.monthly - spent) : t('stat.noBudget')),
    stat(t('stat.next'), next ? `${fmtDate(next.date)} · ${next.time}` : t('stat.none')),
  );

  // Tâche du moment
  const focusBox = document.getElementById('focus-box');
  focusBox.innerHTML = '';
  const focus = data.tasks.find((x) => x.id === data.focusId && !x.done);
  if (focus) {
    focusBox.append(h('div', { class: 'card', style: 'margin-bottom:1.2rem;border-color:var(--amber)' },
      h('div', { class: 'card-head' },
        h('div', {}, h('p', { class: 'muted', style: 'margin:0', text: t('tasks.focus') }), h('h2', { style: 'margin:.2rem 0 0;font-size:1.2rem', text: focus.text })),
        h('div', { class: 'form-actions' },
          h('button', { type: 'button', class: 'btn btn-primary btn-sm', text: t('tasks.focusDone'), onclick: () => { toggleTask(focus.id); toast(t('toast.done')); } }),
          h('button', { type: 'button', class: 'btn btn-sm', text: t('tasks.focusClear'), onclick: openPicker })))));
  }

  // Liste
  document.querySelectorAll('#task-filter button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === taskFilter)));
  const list = document.getElementById('task-list');
  list.innerHTML = '';
  const today = isoDay();
  const prioRank = { high: 0, normal: 1, low: 2 };
  const shown = data.tasks
    .filter((x) => taskFilter === 'all' || (taskFilter === 'done' ? x.done : !x.done))
    .sort((a, b) => (a.done - b.done) || ((a.due || '9999') < (b.due || '9999') ? -1 : (a.due || '9999') > (b.due || '9999') ? 1 : 0) || prioRank[a.prio] - prioRank[b.prio] || b.created - a.created);
  if (!shown.length) list.append(h('li', { class: 'empty', text: taskFilter === 'active' && data.tasks.length ? t('tasks.emptyActive') : t('tasks.empty') }));
  shown.forEach((x) => {
    const overdue = !x.done && x.due && x.due < today;
    const meta = [];
    if (x.due) meta.push(x.due === today ? t('task.today') : fmtDate(x.due));
    list.append(h('li', { class: `item${x.done ? ' is-done' : ''}${x.id === data.focusId && !x.done ? ' is-focus' : ''}` },
      h('input', { type: 'checkbox', class: 'check', checked: x.done, 'aria-label': `${t('task.toggle')} : ${x.text}`, onchange: () => toggleTask(x.id) }),
      h('div', { class: 'grow' },
        h('div', { class: 'title', text: x.text }),
        (meta.length || overdue || x.prio !== 'normal') ? h('div', { class: 'meta' },
          overdue ? h('span', { class: 'tag tag-high', text: t('task.overdue') }) : null, overdue ? ' ' : null,
          x.prio === 'high' ? h('span', { class: 'tag tag-high', text: t('prio.high') }) : null,
          x.prio === 'low' ? h('span', { class: 'tag tag-low', text: t('prio.low') }) : null,
          meta.length ? ` ${meta.join(' · ')}` : null) : null),
      h('button', { type: 'button', class: 'icon-btn', html: icon('trash'), 'aria-label': `${t('task.delete')} : ${x.text}`, title: t('task.delete'), onclick: () => removeTask(x.id) })));
  });
}

function stat(label, value) {
  return h('div', { class: 'stat' }, h('div', { class: 'label', text: label }), h('div', { class: 'value', text: value }));
}

function toggleTask(id) {
  const x = data.tasks.find((y) => y.id === id);
  if (!x) return;
  x.done = !x.done;
  x.doneAt = x.done ? Date.now() : null;
  if (x.done && data.focusId === id) data.focusId = null;
  save(); render();
}
function removeTask(id) {
  data.tasks = data.tasks.filter((x) => x.id !== id);
  if (data.focusId === id) data.focusId = null;
  save(); render(); toast(t('toast.deleted'));
}

document.getElementById('form-task').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.currentTarget;
  const v = validate(f, { text: { required: true, max: 140 }, due: { type: 'date' } });
  if (!v) return;
  data.tasks.push({ id: uid(), text: v.text, due: v.due || '', prio: ['low', 'normal', 'high'].includes(f.elements.prio.value) ? f.elements.prio.value : 'normal', done: false, created: Date.now() });
  if (save()) { f.reset(); clearErrors(f); render(); toast(t('toast.added')); f.elements.text.focus(); }
});
document.getElementById('task-filter').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-filter]');
  if (b) { taskFilter = b.dataset.filter; renderToday(); }
});

/** Choisit 3 tâches : retard, échéance proche, priorité, puis un peu de hasard. */
function proposeThree() {
  const today = isoDay();
  return data.tasks.filter((x) => !x.done).map((x) => {
    let score = Math.random() * 2;
    let why = 'any';
    if (x.prio === 'high') { score += 4; why = 'high'; }
    if (x.prio === 'low') score -= 2;
    if (x.due) {
      const d = daysBetween(today, x.due);
      if (d < 0) { score += 8; why = 'overdue'; } else if (d === 0) { score += 6; why = 'today'; } else if (d <= 3) { score += 4 - d; if (why === 'any') why = 'soon'; }
    }
    return { x, score, why };
  }).sort((a, b) => b.score - a.score).slice(0, 3);
}

const dialog = document.getElementById('pick-dialog');
function openPicker() {
  const picks = proposeThree();
  showChoices(t('pick.title'), picks.length ? t('pick.sub') : t('pick.notEnough'), picks.map(({ x, why }) => ({
    title: x.text,
    sub: t(`why.${why}`) + (x.due ? ` · ${fmtDate(x.due)}` : ''),
    onPick: () => { data.focusId = x.id; save(); render(); toast(t('toast.focus')); },
  })));
}
function showChoices(title, sub, choices) {
  document.getElementById('pick-title').textContent = title;
  document.getElementById('pick-sub').textContent = sub;
  const box = document.getElementById('pick-choices');
  box.innerHTML = '';
  choices.forEach((c) => box.append(h('button', { type: 'button', class: 'choice', onclick: () => { dialog.close(); c.onPick(); } },
    h('strong', { text: c.title }), h('small', { text: c.sub }))));
  if (dialog.showModal) dialog.showModal(); else dialog.setAttribute('open', '');
  (box.querySelector('button') || document.getElementById('pick-close')).focus();
}
document.getElementById('btn-propose').addEventListener('click', openPicker);
document.getElementById('pick-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

/* ==========================================================================
   NOTES reliées façon Obsidian
   ========================================================================== */
let currentNoteId = null;
let noteMode = 'edit';
let noteSearch = '';
let saveTimer;

const findNoteByTitle = (title) => data.notes.find((n) => n.title.trim().toLowerCase() === title.trim().toLowerCase());

function createNote(title = '', body = '') {
  const n = { id: uid(), title, body, updated: Date.now() };
  data.notes.unshift(n);
  save();
  return n;
}

function renderNotes() {
  if (!data.notes.length) createNote(t('seed.title'), t('seed.body'));
  if (!data.notes.find((n) => n.id === currentNoteId)) currentNoteId = data.notes[0].id;
  const note = data.notes.find((n) => n.id === currentNoteId);

  // Liste
  const list = document.getElementById('note-list');
  list.innerHTML = '';
  const q = noteSearch.toLowerCase();
  const notes = [...data.notes].sort((a, b) => b.updated - a.updated).filter((n) => !q || n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q));
  if (!notes.length) list.append(h('li', { class: 'empty', text: t('notes.empty') }));
  notes.forEach((n) => list.append(h('li', { class: 'item', 'aria-current': n.id === currentNoteId ? 'true' : null },
    h('button', { type: 'button', onclick: () => { currentNoteId = n.id; renderNotes(); } },
      h('div', { class: 'title', text: n.title || t('notes.untitled') }),
      h('div', { class: 'meta', text: new Intl.DateTimeFormat(B.locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(n.updated) })))));

  // Éditeur
  const title = document.getElementById('note-title');
  const body = document.getElementById('note-body');
  if (document.activeElement !== title) title.value = note.title;
  if (document.activeElement !== body) body.value = note.body;
  document.querySelectorAll('#note-editor [data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === noteMode)));
  body.hidden = noteMode !== 'edit';
  const prev = document.getElementById('note-preview');
  prev.hidden = noteMode !== 'read';
  if (noteMode === 'read') prev.innerHTML = renderMarkdown(note.body);

  // Rétroliens
  const bl = document.getElementById('note-backlinks');
  bl.innerHTML = '';
  const back = note.title ? data.notes.filter((n) => n.id !== note.id && n.body.toLowerCase().includes(`[[${note.title.toLowerCase()}]]`)) : [];
  bl.append(h('strong', { text: t('notes.backlinks') }), h('br'));
  if (!back.length) bl.append(h('span', { class: 'muted', text: t('notes.noBacklinks') }));
  back.forEach((n, i) => bl.append(i ? ' · ' : '', h('button', { type: 'button', text: n.title || t('notes.untitled'), onclick: () => { currentNoteId = n.id; renderNotes(); } })));
}

const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Markdown minimal et sûr : le texte est échappé AVANT toute mise en forme. */
function renderMarkdown(src) {
  const inline = (s) => s
    .replace(/\[\[([^\]\n]{1,120})\]\]/g, (_, title) => {
      const raw = title.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
      const exists = !!findNoteByTitle(raw);
      return `<button type="button" class="wikilink${exists ? '' : ' missing'}"${exists ? '' : ` title="${escapeHtml(t('notes.missing'))}"`}>${title}</button>`;
    })
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    .replace(/`([^`\n]+)`/g, '<code>$1</code>')
    .replace(/\bhttps?:\/\/[^\s<]+/g, (u) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`)
    .replace(/(^|\s)#([\p{L}\p{N}_-]{1,40})/gu, '$1<span class="hashtag">#$2</span>');

  const lines = escapeHtml(src).split('\n');
  let html = '';
  let inList = false;
  let para = [];
  const flush = () => { if (para.length) { html += `<p>${para.map(inline).join('<br>')}</p>`; para = []; } };
  for (const line of lines) {
    const m = line.match(/^(#{1,3})\s+(.*)$/);
    const li = line.match(/^\s*[-*]\s+(.*)$/);
    if (m) { flush(); if (inList) { html += '</ul>'; inList = false; } const lvl = m[1].length + 1; html += `<h${lvl}>${inline(m[2])}</h${lvl}>`; }
    else if (li) { flush(); if (!inList) { html += '<ul>'; inList = true; } html += `<li>${inline(li[1])}</li>`; }
    else if (!line.trim()) { flush(); if (inList) { html += '</ul>'; inList = false; } }
    else { if (inList) { html += '</ul>'; inList = false; } para.push(line); }
  }
  flush();
  if (inList) html += '</ul>';
  return html || `<p class="muted">${escapeHtml(t('notes.bodyPh'))}</p>`;
}

function scheduleNoteSave() {
  const status = document.getElementById('note-status');
  status.textContent = '';
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const n = data.notes.find((x) => x.id === currentNoteId);
    if (!n) return;
    n.title = document.getElementById('note-title').value.slice(0, 120);
    n.body = document.getElementById('note-body').value.slice(0, 20000);
    n.updated = Date.now();
    if (save()) status.textContent = t('notes.saved');
    renderNotes();
  }, 450);
}
document.getElementById('note-title').addEventListener('input', scheduleNoteSave);
document.getElementById('note-body').addEventListener('input', scheduleNoteSave);
document.getElementById('note-search').addEventListener('input', (e) => { noteSearch = e.target.value; renderNotes(); });
document.getElementById('btn-new-note').addEventListener('click', () => {
  if (!rateOk()) return toast(t('err.rate'));
  const n = createNote();
  currentNoteId = n.id; noteMode = 'edit'; renderNotes();
  document.getElementById('note-title').focus();
});
document.getElementById('btn-del-note').addEventListener('click', () => {
  if (!confirm(t('notes.confirmDelete'))) return;
  data.notes = data.notes.filter((n) => n.id !== currentNoteId);
  currentNoteId = null; save(); renderNotes(); toast(t('toast.deleted'));
});
document.querySelectorAll('#note-editor [data-mode]').forEach((b) => b.addEventListener('click', () => {
  clearTimeout(saveTimer);
  const n = data.notes.find((x) => x.id === currentNoteId);
  if (n) { n.title = document.getElementById('note-title').value; n.body = document.getElementById('note-body').value; n.updated = Date.now(); save(); }
  noteMode = b.dataset.mode; renderNotes();
}));
// Clic sur un [[lien]] : ouvre la note, ou la crée si elle n'existe pas
document.getElementById('note-preview').addEventListener('click', (e) => {
  const b = e.target.closest('button.wikilink');
  if (!b) return;
  const title = b.textContent;
  const existing = findNoteByTitle(title);
  const target = existing || createNote(title, '');
  currentNoteId = target.id;
  // Une note toute neuve s'ouvre directement en écriture
  if (!existing || !target.body) noteMode = 'edit';
  renderNotes();
  if (noteMode === 'edit') document.getElementById('note-body').focus();
});

/* ==========================================================================
   LIENS ET FICHIERS
   ========================================================================== */
function renderLinks() {
  const list = document.getElementById('link-list');
  list.innerHTML = '';
  if (!data.links.length) list.append(h('li', { class: 'empty', text: t('links.empty') }));
  [...data.links].sort((a, b) => b.created - a.created).forEach((l) => {
    let host = '';
    try { host = new URL(l.url).hostname.replace(/^www\./, ''); } catch { /* rien */ }
    list.append(h('li', { class: 'item' },
      h('div', { class: 'grow' },
        h('a', { href: l.url, target: '_blank', rel: 'noopener noreferrer', class: 'title', text: l.name }),
        h('div', { class: 'meta' }, host, l.tag ? ' · ' : '', l.tag ? h('span', { class: 'tag', text: l.tag }) : null)),
      h('button', { type: 'button', class: 'icon-btn', html: icon('trash'), 'aria-label': `${t('task.delete')} : ${l.name}`, title: t('task.delete'), onclick: () => { data.links = data.links.filter((x) => x.id !== l.id); save(); renderLinks(); toast(t('toast.deleted')); } })));
  });

  const files = loadFiles();
  const fl = document.getElementById('file-list');
  fl.innerHTML = '';
  if (!files.length) fl.append(h('li', { class: 'empty', text: t('files.empty') }));
  files.forEach((f) => fl.append(h('li', { class: 'item' },
    h('div', { class: 'grow' }, h('div', { class: 'title', text: f.name }), h('div', { class: 'meta', text: `${fmtSize(f.size)} · ${new Intl.DateTimeFormat(B.locale, { day: 'numeric', month: 'short' }).format(f.created)}` })),
    h('a', { class: 'icon-btn', href: f.data, download: f.name, html: icon('download'), 'aria-label': `${t('files.download')} : ${f.name}`, title: t('files.download') }),
    h('button', { type: 'button', class: 'icon-btn', html: icon('trash'), 'aria-label': `${t('task.delete')} : ${f.name}`, title: t('task.delete'), onclick: () => { saveFiles(loadFiles().filter((x) => x.id !== f.id)); renderLinks(); toast(t('toast.deleted')); } }))));
}
const fmtSize = (b) => (b < 1024 ? `${b} o` : b < 1048576 ? `${(b / 1024).toFixed(0)} Ko` : `${(b / 1048576).toFixed(1)} Mo`).replace(/ o$/, ' B').replace(/Ko$/, 'KB').replace(/Mo$/, 'MB');

document.getElementById('form-link').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.currentTarget;
  const v = validate(f, { name: { required: true, max: 80 }, url: { required: true, type: 'url', max: 2000 }, tag: { max: 30 } });
  if (!v) return;
  data.links.push({ id: uid(), name: v.name, url: v.url, tag: v.tag || '', created: Date.now() });
  if (save()) { f.reset(); clearErrors(f); renderLinks(); toast(t('toast.added')); }
});

document.getElementById('form-file').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.currentTarget;
  const err = f.querySelector('.field-error[data-for="file"]');
  const input = f.elements.file;
  err.textContent = '';
  if (f.elements.website.value) return;
  const file = input.files && input.files[0];
  if (!file) { err.textContent = t('files.none'); input.focus(); return; }
  if (file.size > MAX_FILE) { err.textContent = t('files.tooBig'); input.focus(); return; }
  if (!rateOk()) { f.querySelector('.form-msg').textContent = t('err.rate'); return; }
  const reader = new FileReader();
  reader.onload = () => {
    const files = loadFiles();
    files.unshift({ id: uid(), name: file.name.slice(0, 120), size: file.size, type: file.type, data: reader.result, created: Date.now() });
    if (saveFiles(files)) { f.reset(); renderLinks(); toast(t('toast.added')); }
  };
  reader.readAsDataURL(file);
});

/* ==========================================================================
   BUDGET
   ========================================================================== */
const CATS = ['food', 'eat', 'transport', 'home', 'study', 'subs', 'health', 'other'];
let budgetMonth = isoDay().slice(0, 7);

function shiftMonth(delta) {
  const [y, m] = budgetMonth.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  budgetMonth = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  renderBudget();
}

function renderBudget() {
  const [y, m] = budgetMonth.split('-').map(Number);
  document.getElementById('month-label').textContent = new Intl.DateTimeFormat(B.locale, { month: 'long', year: 'numeric' }).format(new Date(y, m - 1, 1));

  const sel = document.getElementById('exp-cat');
  const keep = sel.value;
  sel.innerHTML = '';
  CATS.forEach((c) => sel.append(h('option', { value: c, text: t(`cat.${c}`) })));
  if (keep) sel.value = keep;
  const dateIn = document.getElementById('exp-date');
  if (!dateIn.value) dateIn.value = isoDay();
  const bIn = document.getElementById('budget-amount');
  if (document.activeElement !== bIn) bIn.value = data.budget.monthly ? String(data.budget.monthly).replace('.', B.lang === 'en' ? '.' : ',') : '';

  const items = data.expenses.filter((e) => e.date.startsWith(budgetMonth)).sort((a, b) => (a.date < b.date ? 1 : -1) || b.created - a.created);
  const spent = items.reduce((s, e) => s + e.amount, 0);
  const left = data.budget.monthly - spent;
  const stats = document.getElementById('budget-stats');
  stats.innerHTML = '';
  stats.append(...[
    stat(t('budget.budget'), data.budget.monthly ? money(data.budget.monthly) : t('stat.noBudget')),
    stat(t('budget.spent'), money(spent)),
    data.budget.monthly ? stat(left < 0 ? t('budget.over') : t('budget.left'), money(Math.abs(left))) : null,
  ].filter(Boolean));
  if (data.budget.monthly) {
    const pct = Math.min(100, (spent / data.budget.monthly) * 100);
    stats.append(h('div', { class: `bar${left < 0 ? ' is-over' : ''}`, style: 'grid-column:1/-1', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(pct)), 'aria-label': t('budget.spent') }, h('span', { style: `width:${pct}%` })));
  }

  const list = document.getElementById('expense-list');
  list.innerHTML = '';
  if (!items.length) list.append(h('li', { class: 'empty', text: t('budget.empty') }));
  items.forEach((e) => list.append(h('li', { class: 'item' },
    h('div', { class: 'grow' }, h('div', { class: 'title', text: e.label }), h('div', { class: 'meta', text: `${t(`cat.${e.cat}`)} · ${fmtDate(e.date)}` })),
    h('span', { class: 'amount', text: money(e.amount) }),
    h('button', { type: 'button', class: 'icon-btn', html: icon('trash'), 'aria-label': `${t('task.delete')} : ${e.label}`, title: t('task.delete'), onclick: () => { data.expenses = data.expenses.filter((x) => x.id !== e.id); save(); render(); toast(t('toast.deleted')); } }))));

  const bars = document.getElementById('cat-bars');
  bars.innerHTML = '';
  const byCat = catTotals(items);
  const max = Math.max(1, ...byCat.map((c) => c[1]));
  if (!byCat.length) bars.append(h('p', { class: 'empty', text: t('budget.empty') }));
  byCat.forEach(([c, v]) => bars.append(h('div', { class: 'cat-row' },
    h('span', { text: t(`cat.${c}`) }), h('span', { class: 'amount', text: money(v) }),
    h('div', { class: 'bar', 'aria-hidden': 'true' }, h('span', { style: `width:${(v / max) * 100}%` })))));
}
const catTotals = (items) => Object.entries(items.reduce((acc, e) => { acc[e.cat] = (acc[e.cat] || 0) + e.amount; return acc; }, {})).sort((a, b) => b[1] - a[1]);

document.getElementById('month-prev').addEventListener('click', () => shiftMonth(-1));
document.getElementById('month-next').addEventListener('click', () => shiftMonth(1));
document.getElementById('form-expense').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.currentTarget;
  const v = validate(f, { label: { required: true, max: 80 }, amount: { required: true, type: 'amount' }, date: { required: true, type: 'date' } });
  if (!v) return;
  const cat = CATS.includes(f.elements.cat.value) ? f.elements.cat.value : 'other';
  data.expenses.push({ id: uid(), label: v.label, amount: Math.round(v.amount * 100) / 100, cat, date: v.date, created: Date.now() });
  if (save()) {
    budgetMonth = v.date.slice(0, 7);
    f.elements.label.value = ''; f.elements.amount.value = '';
    clearErrors(f); render(); toast(t('toast.added')); f.elements.label.focus();
  }
});
document.getElementById('form-budget').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.currentTarget;
  const v = validate(f, { amount: { required: true, type: 'amount' } });
  if (!v) return;
  data.budget.monthly = Math.round(v.amount * 100) / 100;
  if (save()) { clearErrors(f); render(); toast(t('budget.saved')); }
});
document.getElementById('btn-tips').addEventListener('click', () => {
  const top = catTotals(data.expenses.filter((e) => e.date.startsWith(budgetMonth))).slice(0, 3);
  showChoices(t('budget.tips'), top.length ? t('budget.tipsSub') : t('budget.tipsEmpty'), top.map(([c, v]) => ({
    title: t(`cat.${c}`),
    sub: t('budget.tip', { a: money(v * 0.2) }),
    onPick: () => {
      data.tasks.push({ id: uid(), text: t('budget.tipTask', { c: t(`cat.${c}`) }), due: '', prio: 'normal', done: false, created: Date.now() });
      save(); toast(t('toast.added'));
    },
  })));
});

/* ==========================================================================
   ÉPARGNE : objectifs à thème
   ========================================================================== */
const THEMES = ['travel', 'car', 'home', 'study', 'safety', 'gift'];

function renderGoalThemes() {
  const box = document.getElementById('goal-themes');
  const checked = box.querySelector('input:checked')?.value || 'travel';
  box.innerHTML = '';
  THEMES.forEach((th) => box.append(h('label', { class: `g-${th}` },
    h('input', { type: 'radio', name: 'theme', value: th, checked: th === checked }),
    h('span', {}, h('i', { 'aria-hidden': 'true' }), t(`theme.${th}`)))));
}

function renderGoals() {
  renderGoalThemes();
  const box = document.getElementById('goal-list');
  box.innerHTML = '';
  if (!data.goals.length) box.append(h('p', { class: 'empty', text: t('goals.empty') }));
  const today = isoDay();
  data.goals.forEach((g) => {
    const pct = Math.min(100, (g.saved / g.target) * 100);
    const rest = Math.max(0, g.target - g.saved);
    let hint;
    if (rest <= 0) hint = t('goals.reached');
    else if (!g.deadline) hint = t('goals.noDate');
    else if (g.deadline < today) hint = t('goals.late');
    else {
      const months = Math.max(1, monthsUntil(g.deadline));
      hint = t('goals.perMonth', { a: money(Math.ceil((rest / months) * 100) / 100) });
    }
    const inputId = `goal-add-${g.id}`;
    const form = h('form', { class: 'goal-add', novalidate: true, onsubmit: (e) => {
      e.preventDefault();
      const input = e.currentTarget.elements.amount;
      const v = parseAmount(input.value);
      if (!(v > 0) || v > 1e9) { input.setAttribute('aria-invalid', 'true'); toast(t('err.amount')); input.focus(); return; }
      if (!rateOk()) return toast(t('err.rate'));
      g.saved = Math.round((g.saved + v) * 100) / 100;
      save(); renderGoals(); toast(g.saved >= g.target ? t('goals.reached') : t('toast.added'));
    } },
    h('label', { class: 'visually-hidden', for: inputId, text: `${t('goals.addLabel')} : ${g.name}` }),
    h('input', { class: 'input', id: inputId, name: 'amount', inputmode: 'decimal', autocomplete: 'off', placeholder: money(20, { round: true }) }),
    h('button', { type: 'submit', class: 'btn btn-sm', text: t('goals.add') }));

    box.append(h('article', { class: `goal g-${THEMES.includes(g.theme) ? g.theme : 'travel'}` },
      h('div', { class: 'goal-head' },
        h('span', { class: 'goal-icon', html: icon(THEMES.includes(g.theme) ? g.theme : 'travel') }),
        h('div', { class: 'grow' }, h('h3', { text: g.name }), h('div', { class: 'meta muted', text: g.deadline ? fmtDate(g.deadline, { day: 'numeric', month: 'long', year: 'numeric' }) : t(`theme.${g.theme}`) })),
        h('button', { type: 'button', class: 'icon-btn', html: icon('calendar'), 'aria-label': `${t('goals.remind')} : ${g.name}`, title: t('goals.remind'), onclick: () => goalReminder(g), disabled: rest <= 0 }),
        h('button', { type: 'button', class: 'icon-btn', html: icon('trash'), 'aria-label': `${t('goals.delete')} : ${g.name}`, title: t('goals.delete'), onclick: () => { if (confirm(t('goals.confirmDelete'))) { data.goals = data.goals.filter((x) => x.id !== g.id); save(); renderGoals(); } } })),
      h('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(pct)), 'aria-label': g.name }, h('span', { style: `width:${pct}%` })),
      h('div', { class: 'nums' }, h('span', { class: 'amount', text: money(g.saved) }), h('span', { class: 'muted', text: money(g.target) })),
      h('p', { class: 'hint', text: hint }),
      rest > 0 ? form : null));
  });
}
function monthsUntil(day) {
  const a = new Date(); const b = parseDay(day);
  return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) + (b.getDate() >= a.getDate() ? 0 : -1);
}

document.getElementById('form-goal').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.currentTarget;
  const v = validate(f, { name: { required: true, max: 60 }, target: { required: true, type: 'amount' }, saved: { type: 'amount0' }, deadline: { type: 'date' } });
  if (!v) return;
  if (v.saved > v.target) { f.querySelector('.form-msg').textContent = t('err.savedLess'); return; }
  const theme = THEMES.includes(f.elements.theme.value) ? f.elements.theme.value : 'travel';
  data.goals.push({ id: uid(), name: v.name, target: v.target, saved: v.saved || 0, deadline: v.deadline || '', theme, created: Date.now() });
  if (save()) { f.reset(); clearErrors(f); renderGoals(); toast(t('toast.added')); }
});

/** Rappel mensuel d'épargne : le 1er de chaque mois à 10 h. */
function goalReminder(g) {
  const today = new Date();
  const first = new Date(today.getFullYear(), today.getMonth() + 1, 1);
  const rest = Math.max(0, g.target - g.saved);
  const months = g.deadline && g.deadline >= isoDay() ? Math.max(1, monthsUntil(g.deadline)) : 12;
  const amount = money(Math.ceil((rest / months) * 100) / 100);
  downloadIcs([{
    id: `goal-${g.id}`, title: t('goals.remindTitle', { a: amount, g: g.name }), date: isoDay(first), time: '10:00', duration: 15,
    repeat: 'monthly', alarm: 60, note: '', until: g.deadline || '',
  }], `brain-${slug(g.name)}.ics`);
}

/* ==========================================================================
   RAPPELS et export .ics (calendrier Apple, sans API)
   ========================================================================== */
function upcomingReminders() {
  const now = `${isoDay()}T${pad(new Date().getHours())}:${pad(new Date().getMinutes())}`;
  return data.reminders.filter((r) => r.repeat !== 'none' || `${r.date}T${r.time}` >= now).sort((a, b) => (`${a.date}T${a.time}` < `${b.date}T${b.time}` ? -1 : 1));
}

function renderReminders() {
  const dIn = document.getElementById('rem-date');
  if (!dIn.value) dIn.value = isoDay();
  const list = document.getElementById('rem-list');
  list.innerHTML = '';
  const now = `${isoDay()}T${pad(new Date().getHours())}:${pad(new Date().getMinutes())}`;
  const all = [...data.reminders].sort((a, b) => (`${a.date}T${a.time}` < `${b.date}T${b.time}` ? -1 : 1));
  if (!all.length) list.append(h('li', { class: 'empty', text: t('rem.empty') }));
  all.forEach((r) => {
    const past = r.repeat === 'none' && `${r.date}T${r.time}` < now;
    list.append(h('li', { class: `item${past ? ' is-done' : ''}` },
      h('div', { class: 'grow' },
        h('div', { class: 'title', text: r.title }),
        h('div', { class: 'meta' }, `${fmtDate(r.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${r.time}`, r.repeat !== 'none' ? ` · ${t(`rep.${r.repeat}`)}` : '', past ? ' · ' : '', past ? h('span', { class: 'tag tag-low', text: t('rem.past') }) : null)),
      h('button', { type: 'button', class: 'icon-btn', html: icon('calendar'), 'aria-label': `${t('rem.export')} : ${r.title}`, title: t('rem.export'), onclick: () => downloadIcs([r], `brain-${slug(r.title)}.ics`) }),
      h('button', { type: 'button', class: 'icon-btn', html: icon('trash'), 'aria-label': `${t('task.delete')} : ${r.title}`, title: t('task.delete'), onclick: () => { data.reminders = data.reminders.filter((x) => x.id !== r.id); save(); render(); toast(t('toast.deleted')); } })));
  });
}

document.getElementById('form-rem').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.currentTarget;
  const v = validate(f, { title: { required: true, max: 100 }, date: { required: true, type: 'date' }, time: { required: true, type: 'time' }, duration: { required: true, type: 'int', min: 5, maxNum: 1440 }, note: { max: 300 } });
  if (!v) return;
  const repeat = ['none', 'weekly', 'monthly'].includes(f.elements.repeat.value) ? f.elements.repeat.value : 'none';
  const alarm = [0, 15, 60, 1440].includes(+f.elements.alarm.value) ? +f.elements.alarm.value : 15;
  data.reminders.push({ id: uid(), title: v.title, date: v.date, time: v.time, duration: v.duration, repeat, alarm, note: v.note || '', created: Date.now() });
  if (save()) { f.elements.title.value = ''; f.elements.note.value = ''; clearErrors(f); render(); toast(t('toast.added')); }
});
document.getElementById('btn-export-all').addEventListener('click', () => {
  const list = upcomingReminders();
  if (!list.length) return toast(t('rem.nothing'));
  downloadIcs(list, 'brain-rappels.ics');
});

const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'rappel';

/** Échappe le texte selon la norme iCalendar (RFC 5545). */
const icsText = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Coupe les lignes à 75 octets sans casser un caractère UTF-8. */
function icsFold(line) {
  const enc = new TextEncoder();
  const out = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    const limit = out.length ? 74 : 75;
    if (bytes + b > limit) { out.push(cur); cur = ''; bytes = 0; }
    cur += ch; bytes += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}

/** Heure locale « flottante » : Calendrier l'affiche à l'heure du fuseau de l'appareil. */
function icsLocal(date, time, addMin = 0) {
  const [y, mo, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const dt = new Date(y, mo - 1, d, hh, mm + addMin);
  return `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}T${pad(dt.getHours())}${pad(dt.getMinutes())}00`;
}

function buildIcs(reminders) {
  const now = new Date();
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BRAIN//Deuxieme cerveau//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  reminders.forEach((r) => {
    lines.push('BEGIN:VEVENT',
      `UID:${r.id}@brain.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${icsLocal(r.date, r.time)}`,
      `DTEND:${icsLocal(r.date, r.time, r.duration || 30)}`,
      `SUMMARY:${icsText(r.title)}`);
    if (r.note) lines.push(`DESCRIPTION:${icsText(r.note)}`);
    if (r.repeat === 'weekly' || r.repeat === 'monthly') {
      let rule = `RRULE:FREQ=${r.repeat === 'weekly' ? 'WEEKLY' : 'MONTHLY'}`;
      if (r.until) rule += `;UNTIL=${r.until.replace(/-/g, '')}T235959`;
      lines.push(rule);
    }
    if (r.alarm > 0) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(r.title)}`, `TRIGGER:-PT${r.alarm}M`, 'END:VALARM');
    lines.push('END:VEVENT');
  });
  lines.push('END:VCALENDAR');
  return lines.map(icsFold).join('\r\n') + '\r\n';
}

function downloadIcs(reminders, filename) {
  const blob = new Blob([buildIcs(reminders)], { type: 'text/calendar;charset=utf-8' });
  downloadBlob(blob, filename);
  toast(t('toast.ics'));
}
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/* ==========================================================================
   RÉGLAGES : thème, devise, sauvegarde
   ========================================================================== */
function applyTheme() {
  if (data.settings.theme === 'b') document.documentElement.dataset.theme = 'b';
  else delete document.documentElement.dataset.theme;
  document.querySelector('meta[name="theme-color"]').setAttribute('content', data.settings.theme === 'b' ? '#f3efe6' : '#0f1014');
}

function renderSettings() {
  document.querySelectorAll('[data-theme-set]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.themeSet === data.settings.theme)));
  document.getElementById('set-currency').value = data.settings.currency;
  let used = 0;
  try { for (const k of [DATA_KEY, FILES_KEY]) used += (localStorage.getItem(k) || '').length * 2; } catch { /* rien */ }
  document.getElementById('storage-info').textContent = t('set.storage', { n: fmtSize(used) });
}

document.getElementById('theme-switch').addEventListener('click', (e) => {
  const b = e.target.closest('[data-theme-set]');
  if (!b) return;
  data.settings.theme = b.dataset.themeSet === 'b' ? 'b' : 'a';
  save(); applyTheme(); renderSettings();
});
document.getElementById('set-currency').addEventListener('change', (e) => {
  data.settings.currency = /^[A-Z]{3}$/.test(e.target.value) ? e.target.value : 'EUR';
  save(); render();
});
document.getElementById('btn-export').addEventListener('click', () => {
  const backup = { app: 'BRAIN', exported: new Date().toISOString(), data, files: loadFiles() };
  downloadBlob(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }), `brain-sauvegarde-${isoDay()}.json`);
});
document.getElementById('import-file').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (parsed.app !== 'BRAIN') throw new Error('format');
      const clean = sanitizeData(parsed.data);
      if (!clean) throw new Error('format');
      data = clean;
      save();
      if (Array.isArray(parsed.files)) saveFiles(parsed.files.filter((f) => f && typeof f.data === 'string' && f.data.startsWith('data:')));
      applyTheme(); render(); toast(t('set.importOk'));
    } catch { toast(t('set.importBad')); }
    e.target.value = '';
  };
  reader.readAsText(file);
});
document.getElementById('btn-wipe').addEventListener('click', () => {
  if (!confirm(t('set.wipeConfirm'))) return;
  try { localStorage.removeItem(DATA_KEY); localStorage.removeItem(FILES_KEY); } catch { /* rien */ }
  data = emptyData();
  save(); applyTheme(); render(); toast(t('set.wiped'));
});

/* ==========================================================================
   RENDU GLOBAL
   ========================================================================== */
function render() {
  if (view === 'today') renderToday();
  if (view === 'notes') renderNotes();
  if (view === 'links') renderLinks();
  if (view === 'budget') renderBudget();
  if (view === 'goals') renderGoals();
  if (view === 'reminders') renderReminders();
  if (view === 'settings') renderSettings();
}

B.onLang(() => { buildNav(); render(); });
applyTheme();
buildNav();
VIEWS.forEach((x) => { document.getElementById(`view-${x}`).hidden = x !== view; });
if (firstVisit) { createNote(t('seed.title'), t('seed.body')); }
render();
