// Export an engine-neutral manifest and optionally extract independent PNGs.
// No game initialization, build step, or network access.
import {fileURLToPath} from 'node:url';
import {resolve,join} from 'node:path';
import {mkdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {sheets,rect} from '../assets/atlas/frames.js';
import {lands} from '../js/atlas.js';
import {allies} from '../js/scrolls.js';

const dest=resolve(process.argv[2]||'atlas-export');
const png=process.argv.includes('--png');
const sprites=[];
for(const [key,sheet] of Object.entries(sheets)){
  const count=(sheet.x.length-1)*(sheet.y.length-1);
  for(let i=0;i<count;i++){
    const crew=key.startsWith('crew'),arena=key.startsWith('realm');
    const label=crew?allies[12+Number(key.at(-1))*12+i][1]:
      arena?lands[Number(key.at(-1))*4+i][0]:key==='crowns'?lands[i][1]:null;
    const [x,y,w,h]=rect(key,i,arena?4:key==='runes'?3:0);
    const id=key+'-'+String(i).padStart(2,'0');
    sprites.push({id,label,sheet:key+'.webp',x,y,w,h,pivot:sheet.pivot,facing:sheet.facing});
  }
}
mkdirSync(dest,{recursive:true});
if(png){
  for(const {id,sheet,x,y,w,h} of sprites){
    const src=fileURLToPath(new URL('../assets/atlas/'+sheet,import.meta.url));
    execFileSync('ffmpeg',['-v','error','-nostdin','-n','-i',src,'-vf',
      'format=rgba,crop='+[w,h,x,y].join(':'),'-frames:v','1',join(dest,id+'.png')]);
  }
}
writeFileSync(join(dest,'atlas.json'),JSON.stringify(sprites,null,2)+'\n',{flag:'wx'});
console.log(sprites.length+' sprites · '+dest);
