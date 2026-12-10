export const presets = [
 ['ocean','Ocean Glass','#1674c4','#b8dcf3','#d9d9f5'],
 ['aurora','Aurora','#207b70','#a2d9d0','#d9cbef'],
 ['sunset','Sunset','#b34d32','#f4c5aa','#edbed4'],
 ['midnight','Midnight','#657be5','#142549','#2f2650'],
 ['pearl','Pearl White','#566677','#eff1f6','#dce4ed'],
 ['lavender','Lavender','#7960ba','#ded3f6','#ebdfef'],
 ['obsidian','Obsidian','#8b96b0','#111725','#303442'],
 ['crystal','Crystal','#277c96','#c8eff0','#e6e9fa'],
 ['titanium','Titanium','#657180','#bfc8d1','#e3ddd4'],
 ['rose','Rose Gold','#ad516d','#f2d2db','#ebd5bf'],
].map(([id,name,accent,start,end])=>({id,name,accent,start,end}));
export function appearanceSettings(value={}) {
 if(!value||typeof value!=='object')value={};
 const bounded=(v,defaultValue,min,max)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):defaultValue;
 return {preset:presets.some(p=>p.id===value.preset)?value.preset:'ocean',glass:bounded(value.glass,18,0,30),radius:bounded(value.radius,22,12,32),wallpaper:value.wallpaper===true};
}
