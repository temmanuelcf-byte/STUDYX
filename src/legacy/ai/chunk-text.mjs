export function chunkText(pages, { size = 900, overlap = 120 } = {}) {
  const chunks = [];
  let i = 0;
  for (const page of pages) {
    const text = String(page.text || '').replace(/\s+\n/g, '\n').replace(/[ \t]{2,}/g, ' ').trim();
    if (!text) continue;
    const paragraphs = text.split(/\n{2,}/);
    let buf = '';
    const flush = () => {
      const t = buf.trim();
      if (t) chunks.push({ i: i++, text: t, page: page.page ?? null, heading: page.heading || null });
      buf = '';
      return t;
    };
    for (const p of paragraphs) {
      if ((buf + '\n\n' + p).length > size) {
        if (buf) {
          const tail = flush().slice(-overlap);
          buf = tail ? `${tail}\n\n` : '';
        }
      }
      buf += p + '\n\n';
      while (buf.length > size * 2) {
        const cut = buf.slice(0, size);
        chunks.push({ i: i++, text: cut.trim(), page: page.page ?? null, heading: page.heading || null });
        buf = buf.slice(size - overlap);
      }
    }
    flush();
  }
  return chunks;
}
