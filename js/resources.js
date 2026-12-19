// The renderer and the loader must use the same objects. Registration is cheap:
// importing a renderer doesn't put every character and map on the network.
const entries=new Map();
let started=false;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export const artURL=key=>new URL('../assets/'+key+(key.endsWith('.png')?'':'.webp'),import.meta.url).href;

export function source(key,prepare){
  let entry=entries.get(key);
  if(!entry){
    const image=new Image();
    image.decoding='async';
    entry={key,image,prepare,ready:false,pending:null};
    entries.set(key,entry);
    if(started)load(key).catch(()=>{});
  }else if(prepare)entry.prepare=prepare;
  return entry.image;
}
export function available(key){return entries.get(key)?.ready===true}

// A slow stream may take minutes. Cancel only a *silent* stream, counting time
// in the foreground. Decoding and preparing a sheet also have a deadline.
async function download(entry,report,attempt,critical){
  const {image,key}=entry;
  const controller=new AbortController();
  let lastByte=performance.now(),timer;
  const reset=()=>{lastByte=performance.now()};
  const deadline=new Promise((_,reject)=>{
    timer=setInterval(()=>{
      if(document.hidden){reset();return}
      if(performance.now()-lastByte>18000){
        controller.abort();
        reject(new Error('等待资源超时'));
      }
    },1000);
  });
  document.addEventListener('visibilitychange',reset);
  async function run(){
    // Leave CSS-backed files in the browser image cache for reuse by the UI.
    if(['eclipse/title','eclipse/city','eternal/legacy','eternal/spells','atlas/runes'].includes(key)){
      image.fetchPriority='high';
      image.src=artURL(key)+(attempt?'?retry='+attempt:'');
      await image.decode();
      if(!image.naturalWidth)throw new Error(key);
      if(key==='eclipse/title'||key==='eclipse/city'){
        document.documentElement.style.setProperty('--'+key.slice(8)+'-art','url("'+image.src+'")');
      }
      return;
    }
    const response=await fetch(artURL(key),{signal:controller.signal,
      priority:critical?'high':'low',cache:attempt?'reload':'default'});
    if(!response.ok)throw new Error('HTTP '+response.status);
    const total=Number(response.headers.get('Content-Length'));
    const reader=response.body?.getReader();
    let blob;
    if(reader){
      const chunks=[];
      let received=0;
      while(true){
        const {done,value}=await reader.read();
        if(done)break;
        reset();chunks.push(value);received+=value.length;
        if(total>0)report(.83*Math.min(1,received/total));
      }
      blob=new Blob(chunks,{type:key.endsWith('.png')?'image/png':'image/webp'});
    }else blob=await response.blob();
    if(!blob.size)throw new Error('空文件');
    reset();report(.84);
    const url=URL.createObjectURL(blob);
    try{
      image.src=url;
      await image.decode();
      if(!image.naturalWidth)throw new Error(key);
      report(.94);
      entry.prepare?.(image);
    }finally{URL.revokeObjectURL(url)}
  }
  try{await Promise.race([run(),deadline])}
  finally{
    clearInterval(timer);
    document.removeEventListener('visibilitychange',reset);
  }
}
export function load(key,report=()=>{},critical=false){
  const entry=entries.get(key);
  if(entry.ready)return Promise.resolve();
  if(entry.pending)return entry.pending;
  entry.pending=(async()=>{
    for(let attempt=0;;attempt++){
      try{
        await download(entry,report,attempt,critical);
        entry.ready=true;
        return;
      }catch(err){
        if(attempt>=(critical?3:1))throw err;
        await sleep(320*2**attempt+Math.random()*130);
      }
    }
  })().finally(()=>{entry.pending=null});
  return entry.pending;
}

export async function parallel(items,limit,task){
  let index=0;
  async function worker(){
    while(index<items.length)await task(items[index++]);
  }
  await Promise.all(Array.from({length:Math.min(limit,items.length)},worker));
}
export function background(priority=[]){
  started=true;
  const remaining=[...new Set([...priority,...entries.keys()])].filter(key=>!available(key));
  // A missing optional illustration cannot hold up play.
  parallel(remaining,3,key=>load(key).catch(()=>{}));
}
