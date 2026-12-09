let n = 0;
/** Identifiant court et unique. */
export const uid = () => Date.now().toString(36) + (n++).toString(36) + Math.random().toString(36).slice(2, 6);
