/** "Sevgiyle *özenle* tedavi" → vurgu parçaları. Eşleşmeyen yıldız düz metin kalır. */
export function splitEmphasis(text: string): Array<{ text: string; em: boolean }> {
  const out: Array<{ text: string; em: boolean }> = [];
  const re = /\*([^*]+)\*/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index), em: false });
    out.push({ text: m[1], em: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), em: false });
  return out.length ? out : [{ text, em: false }];
}
