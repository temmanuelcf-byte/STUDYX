// Safari/WebKit can reject file-backed Blob records. Keep private bytes in IndexedDB.
export function isStoredBlob(value){return value instanceof Blob||value?.format==='studyx-binary-v1'&&value.data instanceof ArrayBuffer;}
export async function packBlob(blob){return {format:'studyx-binary-v1',type:blob.type,data:await blob.arrayBuffer()};}
export function unpackBlob(value){return value?.format==='studyx-binary-v1'&&value.data instanceof ArrayBuffer?new Blob([value.data],{type:value.type||'application/octet-stream'}):value;}
