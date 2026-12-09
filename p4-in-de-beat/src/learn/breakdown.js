/** « Décortiquer un beat » : ce que fait chaque couche du beat de départ, par style. */
export const LAYERS = [
  { id: 'drums', label: 'Batterie seule', keep: ['kick', 'snare', 'clap', 'hat', 'openhat', 'perc'] },
  { id: 'bass', label: '+ Basse', keep: ['kick', 'snare', 'clap', 'hat', 'openhat', 'perc', 'bass'] },
  { id: 'melody', label: '+ Mélodie', keep: null },
];

export const BREAKDOWN = {
  drill: {
    drums: 'Kick rare (cases 1 et 11), snare seule sur le 3e temps, charley découpé avec des rafales x3 et x2. Le demi-temps rend tout lourd et menaçant.',
    bass: 'La 808 suit la note grave de chaque accord et glisse vers la suivante (slide). Elle remplit tout le bas du spectre.',
    melody: 'Accords en Do mineur harmonique, i → VI → iv → V : une couleur sombre, presque orientale, tenue 3 temps sur 4.',
  },
  rnb: {
    drums: 'Kick souple (cases 1, 8 et 11), snare et clap ensemble sur les temps 2 et 4, charley en croches avec du swing.',
    bass: 'Une basse ronde sur la note grave de l’accord, qui respire avec le kick au lieu de le couvrir.',
    melody: 'Accords en Ré# majeur, I → vi → ii → V, tenus toute la mesure. Lent, doux : la place est faite pour la voix.',
  },
  rapfr: {
    drums: 'Boom bap : kick sur les cases 1, 8 et 11, snare sur 2 et 4, charley en croches, un charley ouvert en fin de mesure.',
    bass: 'La basse double le kick : elle joue quand il frappe. Le groove devient compact.',
    melody: 'La mineur, i → iv → VI → v, chaque accord rejoué à la moitié de la mesure. Mélancolique, parfait pour le texte.',
  },
  rapus: {
    drums: 'Trap : kick en syncope (cases 1, 4, 8, 12), snare et clap sur le 3e temps, charley en croches avec des rafales x2 et x4.',
    bass: 'Une 808 qui suit le kick, avec un glissé sur la 2e note pour l’effet « qui tombe ».',
    melody: 'Sol mineur, i → VI → III → VII, tenus toute la mesure : large, sombre, cinématique.',
  },
  reggaeton: {
    drums: 'Le dembow : kick sur chaque temps, snare sur les cases 4, 7, 12 et 15, percus en réponse. Le rebond vient de ce décalage.',
    bass: 'La basse épouse exactement le rythme du dembow : 3 + 5, 3 + 5.',
    melody: 'Si mineur, i → VI → III → VII, accords rejoués sur le même rebond 3 + 5 que la basse.',
  },
  shatta: {
    drums: 'Kick cassé (cases 1, 4, 9, 12), clap sur 2 et 4, snare en contretemps (cases 8 et 16), charley ouvert entre les temps.',
    bass: 'Même rebond que le reggaeton, plus serré, qui colle au kick cassé.',
    melody: 'Fa mineur, i → iv → VII → III : ensoleillé malgré le mineur, grâce au rythme.',
  },
};
