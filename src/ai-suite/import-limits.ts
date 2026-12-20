const limits = { bytes: 12 * 1024 * 1024, docxExpandedBytes: 16 * 1024 * 1024, entries: 500 };

export async function assertSuiteFile(file: File) {
  if (!file.size || file.size > limits.bytes) throw new Error('Choisis un fichier non vide de 12 Mo maximum.');
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (!['pdf','docx','pptx','txt','md','markdown','csv'].includes(ext ?? '')) {
    throw new Error('Formats acceptés ici : PDF, DOCX, PPTX, TXT, Markdown et CSV.');
  }
  if (ext !== 'docx') return;
  const bytes = new DataView(await file.arrayBuffer());
  const text = new TextDecoder();
  let end = bytes.byteLength - 22;
  const start = Math.max(0, end - 65_535);
  while (end >= start && (bytes.getUint32(end,true) !== 0x06054b50 || end + 22 + bytes.getUint16(end+20,true) !== bytes.byteLength)) end--;
  const invalid = () => new Error('Le conteneur DOCX est illisible, chiffré ou dépasse les limites de traitement.');
  if (end < start || bytes.getUint16(end+4,true) || bytes.getUint16(end+6,true)) throw invalid();
  const count = bytes.getUint16(end+10,true);
  let position = bytes.getUint32(end+16,true);
  const endDirectory = position + bytes.getUint32(end+12,true);
  if (!count || count > limits.entries || endDirectory !== end) throw invalid();
  let size = 0;
  let document = false;
  for (let current=0;current<count;current++) {
    if (position+46>end || bytes.getUint32(position,true)!==0x02014b50 || bytes.getUint16(position+8,true)&1) throw invalid();
    const length = bytes.getUint16(position+28,true);
    const next = position+46+length+bytes.getUint16(position+30,true)+bytes.getUint16(position+32,true);
    size += bytes.getUint32(position+24,true);
    if (next>end || size>limits.docxExpandedBytes) throw invalid();
    const name = text.decode(new Uint8Array(bytes.buffer,position+46,length));
    document ||= name==='word/document.xml';
    position=next;
  }
  if (!document || position!==endDirectory) throw invalid();
}
