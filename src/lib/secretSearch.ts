// Hidden shortcuts: typing one of these exact words in the shop search box jumps
// straight to the matching private page. Nothing is shown or stored — the input is
// cleared and the visitor is simply redirected. (This only hides the door; the
// real protection is still each page's login.)
const SHORTCUTS: Record<string, string> = {
  theownerofpts1: '/theownerofpts1',
  adminsofpitsiky: '/adminsofpitsiky',
};

/** Returns the private route for a secret search word, or null for a normal search. */
export const resolveSecretRoute = (query: string): string | null => {
  const key = query.trim().toLowerCase().replace(/^\/+/, '').replace(/\s+/g, '');
  return Object.prototype.hasOwnProperty.call(SHORTCUTS, key) ? SHORTCUTS[key] : null;
};
