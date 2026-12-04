/* Mode Photobooth Acara: jepret berurutan, bingkai dan logo klien, galeri hasil */
const BF={komik:{nama:'Komik',bg:'#ffd426',ink:'#141b4d',font:'400 {s}px Bangers,Impact'},elegan:{nama:'Elegan',bg:'#f8f2e4',ink:'#7a5b1e',font:'700 {s}px Georgia,serif'},malam:{nama:'Malam neon',bg:'#171030',ink:'#9ff0cd',font:'800 {s}px Unbounded,sans-serif'},warna:{nama:'Warna klien',font:'800 {s}px "Plus Jakarta Sans",sans-serif'}};
let cfg={name:'Pesta Kita',sub:'',frame:'komik',color:'#0b5fff',layout:'4 panel',fx:'Kartun',story:'',sec:'3',auto:false,logo:'',overlay:''},logoImg=null,overImg=null,memory=[];
const bq=s=>$('#b-'+s);
const dbReq=(mode,fn)=>new Promise((ok,no)=>{const t=db.transaction('k',mode),q=fn(t.objectStore('k'));t.oncomplete=()=>ok(q.result);t.onabort=t.onerror=no});
const range=()=>IDBKeyRange.bound('booth:','booth:￿');
async function results(){let a=[];try{if(db)a=await dbReq('readonly',o=>o.getAll(range()))}catch{}return a.concat(memory)}
async function keepResult(blob){const item={name:'foto-'+new Date().toLocaleString('sv').replace(/\D/g,'')+'-'+uid().slice(-3)+'.jpg',blob};try{if(!db)throw 0;await dbReq('readwrite',o=>o.put(item,'booth:'+item.name))}catch{memory.push(item)}count();return item}
async function count(){let n=memory.length;try{if(db)n+=await dbReq('readonly',o=>o.count(range()))}catch{}bq('count').textContent='Hasil tamu tersimpan: '+n;bq('zip').disabled=bq('wipe').disabled=!n}
const saveCfg=()=>write(o=>o.put({...cfg},'booth-cfg'));
async function loadImgs(){logoImg=cfg.logo?await decode(cfg.logo).catch(()=>null):null;overImg=cfg.overlay?await decode(cfg.overlay).catch(()=>null):null;bq('nologo').disabled=!cfg.logo;bq('noover').disabled=!cfg.overlay}
function fillForm(){for(const k of ['name','sub','frame','color','layout','fx','story','sec'])bq(k).value=cfg[k];bq('auto').checked=cfg.auto;bq('colorbox').hidden=cfg.frame!=='warna'}
async function initBooth(){const opt=(id,list)=>bq(id).replaceChildren(...list.map(([v,n])=>new Option(n,v)));
 opt('frame',Object.entries(BF).map(([k,v])=>[k,v.nama]));opt('layout',Object.keys(L).map(k=>[k,k+' ('+L[k].length+' jepretan)']));opt('fx',FX.map(f=>[f,f]));opt('story',[['','Tanpa balon'],...Object.keys(CERITA).map(k=>[k,k])]);
 for(let i=0;i<40&&!db;i++)await new Promise(r=>setTimeout(r,100));
 try{if(db)cfg={...cfg,...await dbReq('readonly',o=>o.get('booth-cfg'))}}catch{}
 fillForm();await loadImgs();count()}
for(const k of ['name','sub','frame','color','layout','fx','story','sec'])bq(k).oninput=bq(k).onchange=e=>{cfg[k]=e.target.value;bq('colorbox').hidden=cfg.frame!=='warna';saveCfg()};
bq('auto').onchange=e=>{cfg.auto=e.target.checked;saveCfg()};
function pickImage(key,max){return async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const img=await openImage(f),k=Math.min(1,max/Math.max(img.width,img.height)),a=document.createElement('canvas');a.width=Math.max(1,img.width*k|0);a.height=Math.max(1,img.height*k|0);a.getContext('2d').drawImage(img,0,0,a.width,a.height);cfg[key]=a.toDataURL('image/png');await loadImgs();saveCfg();say(key==='logo'?'Logo klien dipasang.':'Bingkai PNG dipasang.')}catch{say('Gambar tidak bisa dibuka.')}}}
bq('logofile').onchange=pickImage('logo',800);bq('overfile').onchange=pickImage('overlay',2700);
bq('logo').onclick=()=>bq('logofile').click();bq('over').onclick=()=>bq('overfile').click();
for(const[id,key]of[['nologo','logo'],['noover','overlay']])bq(id).onclick=async()=>{cfg[key]='';await loadImgs();saveCfg()};

/* susun lembar 4x6 (900x1350) berisi panel komik, judul acara, dan logo */
function sheetOf(shots){
 const old={tema,layout,fx,ph,bl,sel,cur},S=2;let page;
 try{layout=cfg.layout;tema=cfg.story||'Polos';ph=shots.map(img=>({img,fx:cfg.fx,li:0,m:false,z:1,ox:0,oy:0}));sel=null;
  const q=CERITA[cfg.story];bl=q?L[layout].slice(0,4).map((r,i)=>({t:['narasi','teriak','pikir','bicara'][i],s:q[i+1],x:r[0]+r[2]/2,y:i?r[1]+r[3]-Math.min(115,r[3]*.3):r[1]+45,z:Math.min(.85,r[2]/460),f:1,p:i})):[];
  page=exportPage(S)}
 finally{({tema,layout,fx,ph,bl,sel,cur}=old)}
 const k=document.createElement('canvas');k.width=900*S;k.height=1350*S;const g=k.getContext('2d');g.scale(S,S);g.imageSmoothingQuality='high';
 const f=BF[cfg.frame]||BF.komik,bg=f.bg||cfg.color,rgb=parseInt(cfg.color.slice(1),16),light=.3*(rgb>>16)+.59*(rgb>>8&255)+.11*(rgb&255)>150,ink=f.ink||(light?'#141b4d':'#ffffff');
 g.fillStyle=bg;g.fillRect(0,0,900,1350);
 if(cfg.frame==='komik'){g.fillStyle='#ff8a3d55';for(let y=0;y<1350;y+=22)for(let X=(y/22%2)*11;X<900;X+=22){g.beginPath();g.arc(X,y,4,0,7);g.fill()}}
 if(cfg.frame==='malam'){g.fillStyle='#ff8ab5';for(let i=0;i<90;i++){g.beginPath();g.arc(i*137%900,i*211%1350,2,0,7);g.fill()}}
 g.drawImage(page,22*S,142*S,856*S,1036*S,22,142,856,1036);
 g.strokeStyle=ink;g.lineWidth=4;g.strokeRect(22,142,856,1036);if(cfg.frame==='elegan'){g.lineWidth=2;g.strokeRect(10,10,880,1330);g.strokeRect(16,16,868,1318)}
 g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';
 const text=(s,X,y,size,max)=>{g.font=f.font.replace('{s}',size);g.fillText(s,X,y,max)};
 text(cfg.name||'Photobooth',450,76,60,830);
 const date=cfg.sub||new Date().toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'});
 if(logoImg){const s=Math.min(330/logoImg.width,122/logoImg.height),w=logoImg.width*s,h=logoImg.height*s;g.fillStyle='#fff';g.beginPath();g.roundRect?g.roundRect(34,1192,w+28,h+16,14):g.rect(34,1192,w+28,h+16);g.fill();g.drawImage(logoImg,48,1200,w,h);g.fillStyle=ink;const left=w+90;text(date,(left+870)/2,1264,34,870-left)}
 else text(date,450,1264,36,830);
 if(overImg)g.drawImage(overImg,0,0,900,1350);
 return k}

/* alur layar tamu */
let live=null,run=0,ac=null,fxs=null,wake=null,result=null,idle=0,facing='user';
const show_=id=>{for(const s of ['b-ready','b-done','b-error'])$('#'+s).hidden=s!==id};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function stopCam(){live&&live.getTracks().forEach(t=>t.stop());live=null;bq('video').srcObject=null}
async function startCam(){stopCam();const me=run;try{const m=await navigator.mediaDevices.getUserMedia({video:{facingMode:facing,width:{ideal:1920},height:{ideal:1440}},audio:false});if(me!==run){m.getTracks().forEach(t=>t.stop());return false}live=m;const v=bq('video');v.srcObject=m;v.style.transform=facing==='user'?'scaleX(-1)':'';await v.play();return true}catch{if(me===run)show_('b-error');return false}}
function aspect(i){const r=L[cfg.layout][i];$('#booth').style.setProperty('--ar',r[2]/r[3])}
function ready(){run++;clearTimeout(idle);result=null;aspect(0);bq('view').hidden=false;bq('shot').hidden=true;bq('big').textContent='';bq('step').textContent=cfg.name+': '+L[cfg.layout].length+' jepretan';show_('b-ready');if(!live)startCam()}
async function sequence(){
 const me=++run,n=L[cfg.layout].length,shots=[];show_();
 if(!live&&!await startCam())return;
 for(let i=0;i<n;i++){aspect(i);bq('step').textContent='Foto '+(i+1)+' dari '+n;
  for(let s=+cfg.sec+(i?0:1);s>0;s--){if(me!==run)return;bq('big').textContent=s;fxs&&fxs.narasi();await sleep(1000)}
  if(me!==run)return;const v=bq('video');if(!v.videoWidth){show_('b-error');return}
  shots.push(shrink(v,facing==='user'));fxs&&fxs.panel();bq('big').textContent='';const fl=bq('flash');fl.animate&&fl.animate([{opacity:1},{opacity:0}],{duration:450});await sleep(900)}
 bq('step').textContent='Menyusun hasil...';await sleep(60);
 try{await Promise.all([document.fonts.load('60px Bangers'),document.fonts.load('800 60px Unbounded')]).catch(()=>{});const sheet=sheetOf(shots),blob=await new Promise((ok,no)=>sheet.toBlob(b=>b?ok(b):no(),'image/jpeg',.92));
  if(me!==run)return;const item=await keepResult(blob);result=item;URL.revokeObjectURL(bq('shot').src);bq('shot').src=URL.createObjectURL(blob);bq('view').hidden=true;bq('shot').hidden=false;bq('step').textContent='Hasil siap!';show_('b-done');
  const file=new File([blob],item.name,{type:'image/jpeg'});bq('share').hidden=!(navigator.canShare&&navigator.canShare({files:[file]}));
  fxs&&fxs.end();celebrate();if(cfg.auto)download(blob,item.name);idle=setTimeout(ready,60000)}
 catch{if(me===run){ready();bq('step').textContent='Gagal menyusun hasil. Coba lagi.'}}}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
bq('open').onclick=async()=>{if(busy)return;if(!navigator.mediaDevices?.getUserMedia)return say('Perangkat ini tidak mendukung kamera langsung.');
 const AC=window.AudioContext||window.webkitAudioContext;if(AC){ac=new AC();ac.resume();fxs=sounds(ac,[ac.destination])}
 closeCam();flush();lock(true);$('#booth').hidden=false;$('#booth').requestFullscreen?.().catch(()=>{});ready();
 try{wake=await navigator.wakeLock?.request('screen')}catch{}};
function leave(){run++;clearTimeout(idle);stopCam();$('#booth').hidden=true;document.fullscreenElement&&document.exitFullscreen().catch(()=>{});wake?.release().catch(()=>{});wake=null;ac&&ac.close();ac=fxs=null;lock(false);ui();count()}
let armedExit=0;bq('exit').onclick=()=>{if(!armedExit){bq('exit').textContent='Ketuk lagi';armedExit=setTimeout(()=>{armedExit=0;bq('exit').textContent='Keluar'},2500);return}clearTimeout(armedExit);armedExit=0;bq('exit').textContent='Keluar';leave()};
bq('go').onclick=sequence;bq('next').onclick=ready;bq('again').onclick=sequence;bq('retry').onclick=ready;
bq('flip').onclick=()=>{facing=facing==='user'?'environment':'user';stopCam();ready()};
bq('save').onclick=()=>result&&download(result.blob,result.name);
bq('share').onclick=()=>{if(!result)return;clearTimeout(idle);navigator.share({files:[new File([result.blob],result.name,{type:'image/jpeg'})]}).catch(()=>{}).finally(()=>idle=setTimeout(ready,60000))};
bq('print').onclick=async()=>{if(!result)return;clearTimeout(idle);const i=$('#printimg');i.src=bq('shot').src;await i.decode().catch(()=>{});window.print();idle=setTimeout(ready,60000)};
document.addEventListener('visibilitychange',()=>{if($('#booth').hidden)return;if(document.hidden){run++;stopCam()}else if(result){startCam()}else ready()});

/* unduh semua hasil sebagai satu ZIP (tanpa kompresi, JPG sudah padat) */
const CRC=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
const crc32=u=>{let c=-1;for(let i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^(c>>>8);return(c^-1)>>>0};
async function zip(items){
 const parts=[],dir=[],enc=new TextEncoder();let at=0;
 const rec=list=>{const u=new Uint8Array(list.reduce((s,[n])=>s+n,0)),d=new DataView(u.buffer);let o=0;for(const[n,v]of list){n===2?d.setUint16(o,v,true):d.setUint32(o,v,true);o+=n}return u};
 for(const{name,blob}of items){const data=new Uint8Array(await blob.arrayBuffer()),nm=enc.encode(name),c=crc32(data),meta=[[2,20],[2,0x800],[2,0],[2,0],[2,33],[4,c],[4,data.length],[4,data.length],[2,nm.length],[2,0]];
  const head=rec([[4,0x04034b50],...meta]);parts.push(head,nm,blob);dir.push(rec([[4,0x02014b50],[2,20],...meta,[2,0],[2,0],[2,0],[4,0],[4,at]]),nm);at+=head.length+nm.length+data.length}
 const size=dir.reduce((s,u)=>s+u.length,0);return new Blob([...parts,...dir,rec([[4,0x06054b50],[2,0],[2,0],[2,items.length],[2,items.length],[4,size],[4,at],[2,0]])],{type:'application/zip'})}
bq('zip').onclick=async()=>{say('Membuat ZIP...');try{const a=await results();download(await zip(a),'photobooth.zip');say(a.length+' foto diunduh dalam satu ZIP.')}catch{say('Gagal membuat ZIP.')}};
let armedWipe=0;bq('wipe').onclick=()=>{const b=bq('wipe');if(!armedWipe){b.textContent='Ketuk lagi untuk hapus';armedWipe=setTimeout(()=>{armedWipe=0;b.textContent='Hapus semua hasil'},3000);return}clearTimeout(armedWipe);armedWipe=0;b.textContent='Hapus semua hasil';memory=[];write(o=>o.delete(range()));setTimeout(count,200);say('Hasil tamu dihapus.')};
initBooth();
