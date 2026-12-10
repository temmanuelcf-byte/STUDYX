export const DEFAULT_COMFORT={size:17,font:'serif',leading:1.85,night:false};
export function readerComfort(value){const v=value&&typeof value==='object'?value:{};return {size:typeof v.size==='number'&&Number.isFinite(v.size)?Math.round(Math.min(26,Math.max(14,v.size))):17,font:v.font==='sans'?'sans':'serif',leading:[1.65,1.85,2.1].includes(v.leading)?v.leading:1.85,night:v.night===true};}
