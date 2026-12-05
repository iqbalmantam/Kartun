/* Video komik: panel muncul bergantian dengan efek suara buatan (tanpa file audio) */
const VS=1.2;
/* Perangkat bisa mengaku mendukung suatu format lalu gagal saat merekam: tiap format dicoba, dari 1080p lalu 720p */
const videoTypes=()=>window.MediaRecorder?['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4;codecs=avc1.42E028,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus','video/webm'].filter(t=>MediaRecorder.isTypeSupported(t)):[];
let Q=1;
function sounds(ac,outs){
 const send=(node,vol,dur,at)=>{const g=ac.createGain();g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(vol,at+.012);g.gain.exponentialRampToValueAtTime(.0001,at+dur);node.connect(g);outs.forEach(o=>g.connect(o))};
 const tone=(type,a,b,dur,vol,wait=0)=>{const at=ac.currentTime+wait,o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(a,at);o.frequency.exponentialRampToValueAtTime(b,at+dur);send(o,vol,dur,at);o.start(at);o.stop(at+dur+.02)};
 const buf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const noise=(a,b,dur,vol)=>{const at=ac.currentTime,s=ac.createBufferSource(),f=ac.createBiquadFilter();s.buffer=buf;f.type='bandpass';f.frequency.setValueAtTime(a,at);f.frequency.exponentialRampToValueAtTime(b,at+dur);s.connect(f);send(f,vol,dur,at);s.start(at);s.stop(at+dur+.02)};
 return{title:()=>{tone('triangle',523,523,.18,.25);tone('triangle',784,784,.35,.25,.13)},
  panel:()=>{noise(300,3500,.28,.35);tone('sine',180,70,.22,.5,.14)},
  sfx:()=>{tone('sine',150,35,.6,.8);noise(900,90,.5,.6)},
  teriak:()=>{tone('square',260,720,.2,.16);tone('square',720,420,.18,.12,.16)},
  bicara:()=>{tone('triangle',330,560,.11,.35);tone('triangle',420,620,.1,.25,.11)},
  pikir:()=>{tone('sine',500,900,.14,.3);tone('sine',700,1200,.14,.25,.15)},
  narasi:()=>tone('triangle',660,640,.3,.25),
  bisik:()=>noise(4000,6000,.35,.2),
  end:()=>[523,659,784,1047].forEach((f,i)=>tone('triangle',f,f,.4,.2,i*.09))}}
/* susun urutan kejadian untuk semua halaman */
function timeline(scenes){
 let t=0;const cues=[];
 for(const s of scenes){s.start=t;cues.push([t+.05,'title']);t+=.7;s.at=[];s.balls=[];
  s.rects.forEach((r,i)=>{s.at[i]=t;cues.push([t,'panel']);t+=.65;for(const b of s.balloons.filter(b=>b.p===i)){s.balls.push([t,b]);cues.push([t,b.t]);t+=.8}t+=.45});
  cues.push([t,'end']);t+=1.8;s.end=t}
 return{cues,total:t}}
const pop=v=>{v=Math.max(0,Math.min(1,v))-1;return 1+2.7*v*v*v+1.7*v*v};
function frame(g,s,t){
 g.setTransform(Q,0,0,Q,0,0);g.fillStyle=s.color;g.fillRect(0,0,1080,1440);
 const part=(X,Y,W,H,k)=>{if(k<=0)return;const cx=(X+W/2)*VS,cy=(Y+H/2)*VS;g.drawImage(s.page,X*VS,Y*VS,W*VS,H*VS,cx-W*VS*k/2,cy-H*VS*k/2,W*VS*k,H*VS*k)};
 part(24,22,852,112,pop((t-s.start)/.4));
 s.rects.forEach(([X,Y,W,H],i)=>{if(t>=s.at[i])part(X-4,Y-4,W+8,H+8,.4+.6*pop((t-s.at[i])/.4))});
 for(const[at,b]of s.balls){if(t<at)continue;const k=Math.max(.05,pop((t-at)/.35)),old=x;x=g;
  try{g.setTransform(Q*VS*k,0,0,Q*VS*k,Q*b.x*VS*(1-k),Q*b.y*VS*(1-k));balloon(b,false)}finally{x=old;g.setTransform(Q,0,0,Q,0,0)}}}
async function collect(all){
 const back=pr.i,keep=[hist,cur],scenes=[];
 try{for(const i of all?pr.pages.map((_,i)=>i):[back]){const pg=pr.pages[i],list=await hydrate(pg.ph);apply(pg);ph=list;await loadFonts();const balls=bl;let page;bl=[];try{page=exportPage(VS)}finally{bl=balls}
   scenes.push({page,color:(TEMA[tema]||TEMA.Polos)[1],rects:L[layout],balloons:balls.filter(b=>b.p<L[layout].length).map(b=>{const i=L[layout].findIndex(([X,Y,W,H])=>b.x>=X&&b.x<=X+W&&b.y>=Y&&b.y<=Y+H);return{...b,p:i<0?b.p:i}})})}}
 finally{pr.i=back;await show_page();[hist,cur]=keep;ui()}
 return scenes}
let cancelled=false,clip='';
$('#rcancel').onclick=()=>cancelled=true;
const stopCheck=()=>{if(cancelled||document.hidden)throw new Error('batal')};
async function record(type,rc,audio,draw,seconds){
 let stream,rec,failed=null;const parts=[];
 try{draw(0);stream=rc.captureStream(30);stream.addTrack(audio.clone());
  rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:Math.round(6e6*Q*Q)});rec.ondataavailable=e=>e.data.size&&parts.push(e.data);
  const stopped=new Promise(ok=>rec.onstop=ok);rec.onerror=e=>failed=e.error||new Error('perekam');rec.start(500);
  await new Promise((ok,no)=>{const t0=performance.now();const step=()=>{try{stopCheck();if(failed)throw failed;const t=(performance.now()-t0)/1000;draw(t);t<seconds?requestAnimationFrame(step):ok()}catch(e){no(e)}};step()});
  if(rec.state!=='inactive')rec.stop();await Promise.race([stopped,new Promise((_,no)=>setTimeout(()=>no(new Error('perekam macet')),8000))]);
  if(failed)throw failed;const blob=new Blob(parts,{type:rec.mimeType||type});if(blob.size<1000)throw new Error('hasil kosong');return blob}
 finally{if(rec&&rec.state!=='inactive')try{rec.stop()}catch{}stream&&stream.getTracks().forEach(t=>t.stop())}}
$('#video').onclick=async()=>{
 if(busy)return;const types=videoTypes(),rc=$('#rc'),AC=window.AudioContext||window.webkitAudioContext;
 if(!types.length||!rc.captureStream||!AC)return say('Browser ini belum mendukung pembuatan video. Coba Chrome atau Safari versi terbaru.');
 const ac=new AC();ac.resume();flush();cancelled=false;say('Menyiapkan video...');lock(true);
 let blob=null,last=null;
 try{const scenes=await collect($('#vscope').value==='all');lock(true);$('#rec').hidden=false;
  const g=rc.getContext('2d'),dest=ac.createMediaStreamDestination(),play=sounds(ac,[dest,ac.destination]),audio=dest.stream.getAudioTracks()[0];
  const quiet=ac.createOscillator(),zero=ac.createGain();zero.gain.value=0;quiet.connect(zero);zero.connect(dest);quiet.start();
  const {cues,total}=timeline(scenes);
  for(const q of [1,2/3]){for(const type of types){stopCheck();Q=q;rc.width=Math.round(1080*q);rc.height=Math.round(1440*q);
    try{$('#rinfo').textContent='Memeriksa kemampuan perangkat...';await record(type,rc,audio,t=>frame(g,scenes[0],.3+t),1.2);
     let n=0;blob=await record(type,rc,audio,t=>{while(n<cues.length&&cues[n][0]<=t){const f=play[cues[n++][1]];f&&f()}
      frame(g,scenes.find(s=>t<s.end)||scenes[scenes.length-1],t);$('#rinfo').textContent='Merekam '+Math.min(100,t/total*100|0)+'% ('+Math.ceil(Math.max(0,total-t))+' detik lagi). Jangan tutup layar ini.'},total)}
    catch(e){if(e.message==='batal')throw e;last=e}
    if(blob)break}
   if(blob)break}
  if(!blob)throw last||new Error('perekam')
 }catch(e){say(e.message==='batal'?'Pembuatan video dibatalkan.':'Video gagal dibuat di perangkat ini. Kode: '+(e.name||'Error')+' '+(e.message||'').slice(0,80))}
 finally{ac.close();Q=1;$('#rec').hidden=true;lock(false);ui()}
 if(blob)showVideo(blob)};
/* hasil tampil satu layar penuh supaya tidak tersembunyi di dalam panel alat */
function showVideo(blob){
 const ext=blob.type.includes('mp4')?'mp4':'webm',name='komik-video.'+ext,file=new File([blob],name,{type:blob.type.split(';')[0]}),info=ext.toUpperCase()+', '+(blob.size/1048576).toFixed(1)+' MB';
 URL.revokeObjectURL(clip);clip=URL.createObjectURL(blob);
 let poster='';try{poster=$('#rc').toDataURL('image/jpeg',.8)}catch{}
 const el=(tag,props)=>Object.assign(document.createElement(tag),props);
 const open=()=>{
  const box=el('div',{id:'vresult'});box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Hasil video komik');
  const v=el('video',{src:clip,poster,controls:true,playsInline:true,preload:'auto'}),note=el('p',{textContent:'Video siap ('+info+').'});note.setAttribute('role','status');
  v.onerror=()=>note.textContent='Video sudah terekam ('+info+') tetapi tidak bisa diputar di sini. Tetap bisa diunduh atau dibagikan.';
  const row=el('div',{className:'row'});
  const down=el('button',{type:'button',className:'main',textContent:'Unduh video'});down.onclick=()=>{const l=el('a',{href:clip,download:name});document.body.append(l);l.click();l.remove();note.textContent='Unduhan dimulai. Cari '+name+' di folder Unduhan.';celebrate()};row.append(down);
  if(navigator.canShare&&navigator.canShare({files:[file]})){const b=el('button',{type:'button',textContent:'Bagikan video'});b.onclick=()=>navigator.share({files:[file]}).catch(e=>{if(e.name!=='AbortError')note.textContent='Tidak bisa membagikan. Pakai Unduh video.'});row.append(b)}
  const close=el('button',{type:'button',textContent:'Tutup'});row.append(close);
  const done=()=>{v.pause();box.remove();$('main').inert=false};close.onclick=done;box.onkeydown=e=>{if(e.key==='Escape')done()};
  box.append(v,note,row);document.body.append(box);$('main').inert=true;down.focus()};
 const again=el('button',{type:'button',className:'main',textContent:'Lihat video'});again.onclick=open;
 $('#out').replaceChildren(again);say('Video siap ('+info+').');open()}
