const maxFileBytes = 15 * 1024 * 1024;
const maxXmlBytes = 12 * 1024 * 1024;
const slidePath = /^ppt\/slides\/slide[0-9]+\.xml$/;
const orderPath = 'ppt/presentation.xml';
const linksPath = 'ppt/_rels/presentation.xml.rels';

function xml(bytes: Uint8Array | undefined) {
  if (!bytes) throw new Error('Structure PowerPoint incomplète.');
  const raw = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  if (/<!DOCTYPE|<!ENTITY/i.test(raw)) throw new Error('Déclaration XML externe non prise en charge.');
  const doc = new DOMParser().parseFromString(raw, 'application/xml');
  if (doc.getElementsByTagNameNS('*','parsererror').length) throw new Error('XML PowerPoint illisible.');
  return doc;
}

export async function readPptx(file: Blob, {maxSlides = 100, signal}: {maxSlides?: number; signal?: AbortSignal} = {}) {
  if (!file.size || file.size > maxFileBytes) throw new Error('Choisis un diaporama non vide de 15 Mo maximum.');
  const {unzipSync}=await import('fflate');
  const bytes=new Uint8Array(await file.arrayBuffer());
  signal?.throwIfAborted();
  const names=new Set<string>();
  let total=0;
  let count=0;
  const archive=unzipSync(bytes,{filter: entry=>{
    if (!slidePath.test(entry.name) && entry.name!==orderPath && entry.name!==linksPath) return false;
    if(names.has(entry.name))throw new Error('Le diaporama contient des entrées en double.');
    names.add(entry.name);
    total+=entry.originalSize;
    if(slidePath.test(entry.name))count++;
    if(total>maxXmlBytes||count>maxSlides)throw new Error('Diaporama trop volumineux. Importe un extrait de 100 diapositives maximum.');
    return true;
  }});
  const presentation=xml(archive[orderPath]);
  const relationships=xml(archive[linksPath]);
  const links=new Map<string,string>();
  for (const link of relationships.getElementsByTagNameNS('*','Relationship')) {
    if (!link.getAttribute('Type')?.endsWith('/slide') || link.getAttribute('TargetMode')==='External') continue;
    const target=link.getAttribute('Target')??'';
    const name=target.startsWith('/') ? target.slice(1) : 'ppt/'+target.replace(/^\.\//,'');
    const id=link.getAttribute('Id');
    if(id&&slidePath.test(name))links.set(id,name);
  }
  const list=[...presentation.documentElement.children].find(element=>element.localName==='sldIdLst');
  const ids=[...(list?.children??[])].filter(element=>element.localName==='sldId');
  if(!ids.length||ids.length>maxSlides)throw new Error('Nombre de diapositives non pris en charge.');
  return ids.map((item,index)=>{
    signal?.throwIfAborted();
    const id=[...item.attributes].find(attribute=>attribute.localName==='id'&&attribute.namespaceURI?.endsWith('/relationships'))?.value;
    const path=id&&links.get(id);
    const doc=xml(path?archive[path]:undefined);
    const text=[...doc.getElementsByTagNameNS('*','p')].map(paragraph=>
      [...paragraph.getElementsByTagNameNS('*','t')].map(run=>run.textContent??'').join('').trim()
    ).filter(Boolean).join('\n');
    return {page:index+1,text,failed:!text,reason:text?null:'diapositive sans texte'};
  });
}
