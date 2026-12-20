/** Parse a "find a byte" query: accepts hex (7B, 0x7b, 0a) or decimal (0-255). */
export function parseByteQuery(query: string): number | null {
  const q = query.trim();
  if (q === "") return null;
  if (/^(0x)?[0-9a-fA-F]{1,2}$/i.test(q)) {
    if (/^0x/i.test(q) || /[a-fA-F]/.test(q)) return parseInt(q.replace(/^0x/i, ""), 16);
    const dec = Number(q);
    return dec <= 255 ? dec : parseInt(q, 16);
  }
  const dec = Number(q);
  return Number.isInteger(dec) && dec >= 0 && dec <= 255 ? dec : null;
}
