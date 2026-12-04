/* Hapus latar foto di perangkat (foto tidak dikirim ke server) dan latar komik pengganti */
const BG=[['','Asli'],['sinar','Sinar'],['titik','Titik pop'],['langit','Langit'],['pantai','Pantai'],['kota','Kota malam'],['aksi','Aksi'],['foto','Foto sendiri']];
const MP=new URL('models/selfie/',document.baseURI).href;
let segP=null,answer=null;
const segmenter=()=>segP||(segP=(async()=>{await new Promise((ok,no)=>{const s=document.createElement('script');s.src=MP+'selfie_segmentation.js';s.onload=ok;s.onerror=()=>{s.remove();no(new Error('muat'))};document.head.append(s)});
 const m=new SelfieSegmentation({locateFile:f=>MP+f});m.setOptions({modelSelection:0});m.onResults(r=>answer&&answer(r.segmentationMask));await limit(m.initialize(),60000);return m})().catch(e=>{segP=null;throw e}));
const limit=(p,ms)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error('waktu')),ms))]);
const canvasOf=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a};
/* hasil: PNG transparan berisi bentuk orang, atau null bila tidak ada orang */
async function cutout(img){
 const seg=await segmenter(),k=Math.min(1,640/Math.max(img.width,img.height)),src=canvasOf(img.width*k|0,img.height*k|0);src.getContext('2d').drawImage(img,0,0,src.width,src.height);
 const out=canvasOf(src.width,src.height),g=out.getContext('2d',{willReadFrequently:true});let got=false;
 answer=mask=>{got=true;g.drawImage(mask,0,0,out.width,out.height)};
 try{await limit(seg.send({image:src}),30000)}catch(e){segP=null;throw e}finally{answer=null}
 if(!got)throw new Error('kosong');
 const q=g.getImageData(0,0,out.width,out.height),d=q.data;let found=0;
 for(let i=0;i<d.length;i+=4){let t=Math.max(0,Math.min(1,(d[i]/255-.25)/.5));t=t*t*(3-2*t);d[i]=d[i+1]=d[i+2]=255;d[i+3]=t*255;if(t>.5)found++}
 g.putImageData(q,0,0);
 return found/(d.length/4)<.02?null:out.toDataURL('image/png')}
function drawBg(g,w,h,key,own){
 const L=Math.max(w,h),fill=c=>{g.fillStyle=c;g.fillRect(0,0,w,h)},grad=(a,b)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,a);q.addColorStop(1,b);fill(q)};
 const dot=(X,Y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(X,Y,r,0,7);g.fill()};
 let n=7;const rnd=()=>(n=(n*16807)%2147483647)/2147483647;
 if(key==='foto'&&own){const s=Math.max(w/own.width,h/own.height);g.drawImage(own,(w-own.width*s)/2,(h-own.height*s)/2,own.width*s,own.height*s)}
 else if(key==='sinar'){fill('#ffd426');g.fillStyle='#ff8a3d';for(let a=0;a<6.28;a+=.42){g.beginPath();g.moveTo(w/2,h/2);g.arc(w/2,h/2,L,a,a+.21);g.fill()}}
 else if(key==='titik'){fill('#ff77a8');const s=L/36;for(let y=0,r=0;y<h+s;y+=s,r++)for(let X=r%2*s/2;X<w+s;X+=s)dot(X,y,s*(.12+.28*y/h),'#7a2f9e')}
 else if(key==='langit'){grad('#3fa9f5','#d8f3ff');for(let i=0;i<6;i++){const X=rnd()*w,Y=rnd()*h*.6,r=L*(.04+rnd()*.03);for(let j=-2;j<=2;j++)dot(X+j*r*.8,Y+Math.abs(j)*r*.2,r*(1-Math.abs(j)*.18),'#fff')}}
 else if(key==='pantai'){grad('#59c8ff','#fff0c2');dot(w*.8,h*.18,L*.07,'#ffe45c');g.fillStyle='#1f9fc4';g.fillRect(0,h*.55,w,h*.2);g.fillStyle='#f6d48b';g.fillRect(0,h*.72,w,h*.28);g.strokeStyle='#fff';g.lineWidth=L/180;for(let i=0;i<14;i++){const X=rnd()*w,Y=h*(.58+rnd()*.12);g.beginPath();g.arc(X,Y,L*.025,3.5,5.9);g.stroke()}}
 else if(key==='kota'){grad('#120b3d','#7b3a8f');for(let i=0;i<70;i++)dot(rnd()*w,rnd()*h*.55,L*.002,'#fff');dot(w*.2,h*.16,L*.055,'#fff4c4');for(let X=0;X<w;){const bw=w*(.08+rnd()*.1),bh=h*(.2+rnd()*.38);g.fillStyle='#171233';g.fillRect(X,h-bh,bw,bh);g.fillStyle='#ffd75e';for(let y=h-bh+L*.015;y<h;y+=L*.03)for(let q=X+L*.01;q<X+bw-L*.015;q+=L*.025)if(rnd()>.55)g.fillRect(q,y,L*.01,L*.014);X+=bw}}
 else{fill('#fff');g.fillStyle='#141b4d';for(let i=0;i<110;i++){const a=i/110*6.283+rnd()*.04,r=L*(.28+rnd()*.15),t=.006+rnd()*.012;g.beginPath();g.moveTo(w/2+Math.cos(a)*r,h/2+Math.sin(a)*r);g.lineTo(w/2+Math.cos(a-t)*L,h/2+Math.sin(a-t)*L);g.lineTo(w/2+Math.cos(a+t)*L,h/2+Math.sin(a+t)*L);g.fill()}}}
/* gabungkan latar, garis stiker putih, dan orang */
function compose(p){
 const w=p.img.width,h=p.img.height,out=canvasOf(w,h),g=out.getContext('2d');drawBg(g,w,h,p.bg,p.bgImg);
 const edge=canvasOf(w,h),e=edge.getContext('2d');e.drawImage(p.maskImg,0,0,w,h);const r=Math.max(w,h)*.006;
 for(let i=0;i<12;i++)g.drawImage(edge,Math.cos(i/12*6.283)*r,Math.sin(i/12*6.283)*r);
 e.clearRect(0,0,w,h);e.drawImage(p.img,0,0,w,h);e.globalCompositeOperation='destination-in';e.drawImage(p.maskImg,0,0,w,h);g.drawImage(edge,0,0);edge.width=1;return out}
