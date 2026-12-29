// [[token]] substitution. Content and templates write [[brand_name]], [[phone]], [[legal_entity]]...
// Empty values render as a visible "[TO COMPLETE: …]" marker so blanks are never silently shipped.
// Tolerates what visual editors do to brackets: \[\[brand\_name\]\] and URL-encoded %5B%5B…%5D%5D.
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const TOKEN_RE = /(?:\\?\[\\?\[|%5B%5B)\s*([a-z0-9_\\]+?)\s*(?:\\?\]\\?\]|%5D%5D)/gi;

export function applyTokens(text, tokens, { html = true, blank } = {}) {
  return text.replace(TOKEN_RE, (m, raw) => {
    const key = raw.replace(/\\/g, "").toLowerCase();
    const v = tokens[key];
    if (v === undefined) return m; // unknown token: leave as-is so the link/TODO check reports it
    const val = v === "" || v === null ? (blank ? blank(key) : `[TO COMPLETE: ${key.replace(/_/g, " ")}]`) : v;
    return html ? esc(val) : String(val);
  });
}

// Readable blanks used in a center's own copy (see handover-export.mjs). If the owner fills in the
// matching field in "My center", the build swaps the note for the value, so the legal name is typed once.
export const BLANKS = {
  legal_entity: "[TO COMPLETE: your legal business name]",
  legal_entity_state: "[TO COMPLETE: state where your company is registered]",
  legal_address: "[TO COMPLETE: your legal mailing address]",
  policy_effective_date: "[TO COMPLETE: effective date]",
  phone: "[TO COMPLETE: phone]",
  email: "[TO COMPLETE: email]",
};
export function fillBlanks(text, tokens, { html = true } = {}) {
  for (const [k, note] of Object.entries(BLANKS)) if (tokens[k]) text = text.split(note).join(html ? esc(tokens[k]) : tokens[k]);
  return text;
}
