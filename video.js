/* Video komik: panel muncul bergantian dengan efek suara buatan (tanpa file audio) */
const VS=1.2;
const videoType=()=>window.MediaRecorder&&['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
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
 g.setTransform(1,0,0,1,0,0);g.fillStyle=s.color;g.fillRect(0,0,1080,1440);
 const part=(X,Y,W,H,k)=>{if(k<=0)return;const cx=(X+W/2)*VS,cy=(Y+H/2)*VS;g.drawImage(s.page,X*VS,Y*VS,W*VS,H*VS,cx-W*VS*k/2,cy-H*VS*k/2,W*VS*k,H*VS*k)};
 part(24,22,852,112,pop((t-s.start)/.4));
 s.rects.forEach(([X,Y,W,H],i)=>{if(t>=s.at[i])part(X-4,Y-4,W+8,H+8,.4+.6*pop((t-s.at[i])/.4))});
 for(const[at,b]of s.balls){if(t<at)continue;const k=Math.max(.05,pop((t-at)/.35)),old=x;x=g;
  try{g.setTransform(VS*k,0,0,VS*k,b.x*VS*(1-k),b.y*VS*(1-k));balloon(b,false)}finally{x=old;g.setTransform(1,0,0,1,0,0)}}}
async function collect(all){
 const back=pr.i,keep=[hist,cur],scenes=[];
 try{for(const i of all?pr.pages.map((_,i)=>i):[back]){const pg=pr.pages[i],list=await hydrate(pg.ph);apply(pg);ph=list;await loadFonts();const balls=bl;let page;bl=[];try{page=exportPage(VS)}finally{bl=balls}
   scenes.push({page,color:(TEMA[tema]||TEMA.Polos)[1],rects:L[layout],balloons:balls.filter(b=>b.p<L[layout].length).map(b=>{const i=L[layout].findIndex(([X,Y,W,H])=>b.x>=X&&b.x<=X+W&&b.y>=Y&&b.y<=Y+H);return{...b,p:i<0?b.p:i}})})}}
 finally{pr.i=back;await show_page();[hist,cur]=keep;ui()}
 return scenes}
let cancelled=false,clip='';
$('#rcancel').onclick=()=>cancelled=true;
$('#video').onclick=async()=>{
 if(busy)return;const type=videoType(),rc=$('#rc'),AC=window.AudioContext||window.webkitAudioContext;
 if(!type||!rc.captureStream||!AC)return say('Browser ini belum mendukung pembuatan video. Coba Chrome atau Safari versi terbaru.');
 const ac=new AC();ac.resume();flush();cancelled=false;say('Menyiapkan video...');lock(true);
 let stream,rec,blob=null;
 try{const scenes=await collect($('#vscope').value==='all');lock(true);$('#rec').hidden=false;
  const g=rc.getContext('2d'),{cues,total}=timeline(scenes),dest=ac.createMediaStreamDestination(),play=sounds(ac,[dest,ac.destination]);
  const quiet=ac.createOscillator(),zero=ac.createGain();zero.gain.value=0;quiet.connect(zero);zero.connect(dest);quiet.start();
  frame(g,scenes[0],0);stream=rc.captureStream(30);dest.stream.getAudioTracks().forEach(t=>stream.addTrack(t));
  const parts=[];rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:6e6});rec.ondataavailable=e=>e.data.size&&parts.push(e.data);
  const stopped=new Promise((ok,no)=>{rec.onstop=ok;rec.onerror=no});rec.start();
  await new Promise((ok,no)=>{const t0=performance.now();let n=0;const step=()=>{try{
     if(cancelled||document.hidden)return no(new Error('batal'));const t=(performance.now()-t0)/1000;
     while(n<cues.length&&cues[n][0]<=t){const f=play[cues[n++][1]];f&&f()}
     frame(g,scenes.find(s=>t<s.end)||scenes[scenes.length-1],t);$('#rinfo').textContent='Merekam '+Math.min(100,t/total*100|0)+'% ('+Math.ceil(Math.max(0,total-t))+' detik lagi). Jangan tutup layar ini.';
     t<total?requestAnimationFrame(step):ok()}catch(e){no(e)}};step()});
  rec.stop();await stopped;blob=new Blob(parts,{type:rec.mimeType||type});
 }catch(e){say(e.message==='batal'?'Pembuatan video dibatalkan.':'Video gagal dibuat di perangkat ini.')}
 finally{if(rec&&rec.state!=='inactive')rec.stop();stream&&stream.getTracks().forEach(t=>t.stop());ac.close();$('#rec').hidden=true;lock(false);ui()}
 if(blob&&blob.size)showVideo(blob)};
function showVideo(blob){
 const ext=blob.type.includes('mp4')?'mp4':'webm',name='komik-video.'+ext,file=new File([blob],name,{type:blob.type.split(';')[0]});
 URL.revokeObjectURL(clip);clip=URL.createObjectURL(blob);
 const v=document.createElement('video');v.src=clip;v.controls=v.playsInline=true;
 const row=document.createElement('div');row.className='row';
 const a=document.createElement('button');a.type='button';a.className='main';a.textContent='Unduh video';a.onclick=()=>{const l=document.createElement('a');l.href=clip;l.download=name;l.click();celebrate()};row.append(a);
 if(navigator.canShare&&navigator.canShare({files:[file]})){const s=document.createElement('button');s.type='button';s.textContent='Bagikan video';s.onclick=()=>navigator.share({files:[file]}).catch(e=>{if(e.name!=='AbortError')say('Tidak bisa membagikan. Pakai Unduh video.')});row.append(s)}
 $('#out').replaceChildren(v,row);say('Video siap ('+ext.toUpperCase()+', '+(blob.size/1048576).toFixed(1)+' MB).');v.scrollIntoView({block:'nearest'})}
