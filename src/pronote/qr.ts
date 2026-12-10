export async function decodeQRImage(file:File):Promise<any>{
 if(file.size>12*1024*1024)throw Error('L’image doit faire moins de 12 Mo.');
 if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Choisis une image PNG, JPEG ou WebP du QR code.');
 const url=URL.createObjectURL(file),image=new Image();
 try{
  image.src=url;await image.decode();
  if(!image.naturalWidth||image.naturalWidth*image.naturalHeight>40000000)throw Error('Image trop grande. Recadre-la autour du QR code.');
  const canvas=document.createElement('canvas'),scale=Math.min(1,1800/Math.max(image.naturalWidth,image.naturalHeight));canvas.width=Math.round(image.naturalWidth*scale);canvas.height=Math.round(image.naturalHeight*scale);
  const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Lecture d’image indisponible.');
  ctx.drawImage(image,0,0,canvas.width,canvas.height);const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
  const{default:jsQR}=await import('./vendor/jsQR.mjs');const result=jsQR(pixels.data,pixels.width,pixels.height,{inversionAttempts:'attemptBoth'});
  pixels.data.fill(0);canvas.width=0;canvas.height=0;
  if(!result?.data)throw Error('Aucun QR lisible. Recadre l’image autour du code et réessaie.');
  let data;try{data=JSON.parse(result.data)}catch{throw Error('Ce QR code ne contient pas une connexion PRONOTE.');}
  if(!data||typeof data!=='object'||typeof data.login!=='string'||typeof data.jeton!=='string'||typeof data.url!=='string')throw Error('Le QR code PRONOTE est incomplet.');
  return {login:data.login,jeton:data.jeton,url:data.url};
 }finally{URL.revokeObjectURL(url);image.src='';}
}
