const $=id=>document.getElementById(id);
const esc=s=>(s||'').replace(/([\\;,:"])/g,'\\$1');
const T={
text:{l:'Text / URL',f:[['text','Text oder URL','area']],b:v=>v.text},
wifi:{l:'WLAN',f:[['ssid','Netzwerkname (SSID)'],['pw','Passwort','password'],['enc','Verschlüsselung','sel',['WPA','WEP','nopass']],['hid','Verstecktes Netzwerk','chk']],
 b:v=>v.ssid?`WIFI:T:${v.enc};S:${esc(v.ssid)};P:${v.enc==='nopass'?'':esc(v.pw)};H:${v.hid?'true':'false'};;`:''},
vcard:{l:'Kontakt',f:[['fn','Vorname'],['ln','Nachname'],['org','Firma'],['tel','Telefon','tel'],['em','E-Mail','email'],['url','Webseite','url']],
 b:v=>(v.fn||v.ln)?`BEGIN:VCARD\nVERSION:3.0\nN:${v.ln};${v.fn};;;\nFN:${v.fn} ${v.ln}\n${v.org?'ORG:'+v.org+'\n':''}${v.tel?'TEL:'+v.tel+'\n':''}${v.em?'EMAIL:'+v.em+'\n':''}${v.url?'URL:'+v.url+'\n':''}END:VCARD`:''},
mail:{l:'E-Mail',f:[['to','Empfänger','email'],['sub','Betreff'],['body','Nachricht','area']],
 b:v=>v.to?`mailto:${v.to}?subject=${encodeURIComponent(v.sub||'')}&body=${encodeURIComponent(v.body||'')}`:''},
tel:{l:'Telefon',f:[['n','Telefonnummer','tel']],b:v=>v.n?'tel:'+v.n.replace(/\s/g,''):''},
sms:{l:'SMS',f:[['n','Telefonnummer','tel'],['m','Nachricht','area']],b:v=>v.n?`SMSTO:${v.n.replace(/\s/g,'')}:${v.m||''}`:''},
geo:{l:'Standort',f:[['lat','Breitengrad (z. B. 52.5200)'],['lng','Längengrad (z. B. 13.4050)']],b:v=>(v.lat&&v.lng)?`geo:${v.lat.replace(',','.')},${v.lng.replace(',','.')}`:''}
};
let cur='text',vals={},logo=null;

function tabs(){
 $('tabs').innerHTML='';
 for(const k in T){const b=document.createElement('button');b.textContent=T[k].l;b.setAttribute('aria-pressed',k===cur);
  b.onclick=()=>{cur=k;tabs();form();draw()};$('tabs').appendChild(b)}
}
function form(){
 const w=$('fields');w.innerHTML='';vals={};
 T[cur].f.forEach(([k,lab,t,opts])=>{
  const l=document.createElement('label');l.textContent=lab;l.htmlFor='f_'+k;
  let e;
  if(t==='area')e=document.createElement('textarea');
  else if(t==='sel'){e=document.createElement('select');opts.forEach(o=>e.add(new Option(o,o)))}
  else{e=document.createElement('input');e.type=t==='chk'?'checkbox':(t||'text')}
  e.id='f_'+k;vals[k]=t==='chk'?false:(t==='sel'?opts[0]:'');
  e.oninput=()=>{vals[k]=t==='chk'?e.checked:e.value;draw()};
  if(t==='chk'){const r=document.createElement('div');r.append(e,' ',l);l.style.display='inline';w.appendChild(r)}
  else{w.append(l,e)}
 });
}
function lum(h){const c=[1,3,5].map(i=>{let v=parseInt(h.substr(i,2),16)/255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*c[0]+.7152*c[1]+.0722*c[2]}
let qr=null,n=0;
function make(){
 const data=T[cur].b(vals);
 if(!data)return null;
 const ec=logo?'H':$('ec').value;
 const q=qrcode(0,ec);q.addData(data);q.make();return q;
}
const f3=v=>+v.toFixed(3);
function rr(x,y,w,h,r){
 x=f3(x);y=f3(y);w=f3(w);h=f3(h);
 const [a,b,c,d]=r.map(v=>f3(Math.min(v,w/2,h/2)));
 return `M${f3(x+a)} ${y}H${f3(x+w-b)}`+(b?`A${b} ${b} 0 0 1 ${f3(x+w)} ${f3(y+b)}`:'')+`V${f3(y+h-c)}`+(c?`A${c} ${c} 0 0 1 ${f3(x+w-c)} ${f3(y+h)}`:'')+`H${f3(x+d)}`+(d?`A${d} ${d} 0 0 1 ${x} ${f3(y+h-d)}`:'')+`V${f3(y+a)}`+(a?`A${a} ${a} 0 0 1 ${f3(x+a)} ${y}`:'')+'Z';
}
function geom(){
 const m=+$('mg').value,tot=n+2*m,sh=$('st').value,R=+$('rd').value/100*.5,gap=+$('ms').value/100;
 const dark=(r,c)=>r>=0&&c>=0&&r<n&&c<n&&qr.isDark(r,c);
 const inEye=(r,c)=>(r<7&&c<7)||(r<7&&c>=n-7)||(r>=n-7&&c<7);
 let mods='';
 for(let r=0;r<n;r++)for(let c=0;c<n;c++){
  if(!dark(r,c)||inEye(r,c))continue;
  let sz=sh==='liquid'?1.02:(sh==='sq'&&gap>=1?1.02:gap),rad;
  if(sh==='sq')rad=[0,0,0,0];
  else if(sh==='round')rad=[R,R,R,R];
  else if(sh==='dots')rad=[sz/2,sz/2,sz/2,sz/2];
  else{const u=dark(r-1,c),d=dark(r+1,c),l=dark(r,c-1),ri=dark(r,c+1);rad=[!u&&!l?R:0,!u&&!ri?R:0,!d&&!ri?R:0,!d&&!l?R:0]}
  mods+=rr(c+m+(1-sz)/2,r+m+(1-sz)/2,sz,sz,rad);
 }
 const E={sq:[0,0,0],soft:[1,.3,.5],round:[2,1.2,1],circle:[3.5,2.5,1.5]}[$('ey').value],ro=E[0],ri=E[1],rp=E[2];
 let eyes='';
 [[0,0],[0,n-7],[n-7,0]].forEach(([r,c])=>{const x=c+m,y=r+m;
  eyes+=rr(x,y,7,7,[ro,ro,ro,ro])+rr(x+1,y+1,5,5,[ri,ri,ri,ri])+rr(x+2,y+2,3,3,[rp,rp,rp,rp])});
 const br=+$('br').value/100*tot;
 return{tot,mods,eyes,bgp:rr(0,0,tot,tot,[br,br,br,br])};
}
function render(cv,size){
 const G=geom(),fg=$('fg').value,bg=$('bg').value,tr=$('tr').checked;
 cv.width=cv.height=size;const c=cv.getContext('2d');c.clearRect(0,0,size,size);
 c.save();c.scale(size/G.tot,size/G.tot);
 if(!tr){c.fillStyle=bg;c.fill(new Path2D(G.bgp))}
 let st=fg;if($('gr').checked){st=c.createLinearGradient(0,0,G.tot,G.tot);st.addColorStop(0,fg);st.addColorStop(1,$('fg2').value)}
 c.fillStyle=st;c.fill(new Path2D(G.mods));
 c.fillStyle=$('eys').checked?st:$('eyc').value;c.fill(new Path2D(G.eyes),'evenodd');
 c.restore();
 if(logo){const L=size*.22,x=(size-L)/2;c.fillStyle=bg;c.fillRect(x-L*.08,x-L*.08,L*1.16,L*1.16);
  const a=logo.width/logo.height,w=a>=1?L:L*a,h=a>=1?L/a:L;c.drawImage(logo,(size-w)/2,(size-h)/2,w,h)}
}
function draw(){
 const msg=$('msg');msg.className='msg';
 try{qr=make()}catch(e){qr=null;msg.textContent='Inhalt zu lang für einen QR-Code.';msg.classList.add('warn');return}
 const cv=$('cv');
 if(!qr){cv.getContext('2d').clearRect(0,0,cv.width,cv.height);cv.width=cv.height=300;msg.textContent='Gib Inhalte ein, um den Code zu erzeugen.';return}
 n=qr.getModuleCount();render(cv,300);
 const lf=lum($('fg').value),lb=($('tr').checked?1:lum($('bg').value)),ratio=(Math.max(lf,lb)+.05)/(Math.min(lf,lb)+.05);
 let t=`Version ${qr.typeNumber?qr.typeNumber:''} · ${n}×${n} Module`;
 const strong=['round','circle'].includes($('ey').value)||$('st').value==='dots'&&+$('ms').value<80;
 if(lf>lb){t='⚠ Invertierte Farben werden von manchen Scannern nicht gelesen.';msg.classList.add('warn')}
 else if(ratio<3){t='⚠ Kontrast zu gering – Code evtl. nicht scanbar.';msg.classList.add('warn')}
 else if(logo)t+=' · Fehlerkorrektur H durch Logo';
 if(strong&&!msg.classList.contains('warn')){t='⚠ Stark gerundete Augen / kleine Punkte: bitte vor dem Drucken mit dem iPhone testen.';msg.classList.add('warn')}
 msg.textContent=t;
}
function dl(url,name){const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();}
function ready(){if(!qr){$('msg').textContent='Zuerst Inhalte eingeben.';return false}return true}
$('bpng').onclick=()=>{if(!ready())return;const c=document.createElement('canvas');render(c,+$('sz').value);c.toBlob(b=>{const u=URL.createObjectURL(b);dl(u,'qrcode.png');setTimeout(()=>URL.revokeObjectURL(u),2000)})};
$('bcopy').onclick=()=>{if(!ready())return;const c=document.createElement('canvas');render(c,+$('sz').value);
 try{const p=new Promise(r=>c.toBlob(r));navigator.clipboard.write([new ClipboardItem({'image/png':p})]).then(()=>{$('msg').textContent='In die Zwischenablage kopiert.'},()=>{$('msg').textContent='Kopieren nicht möglich – nutze „Teilen“.'})}catch(e){$('msg').textContent='Kopieren nicht möglich – nutze „Teilen“.'}};
$('bshare').onclick=async()=>{if(!ready())return;const c=document.createElement('canvas');render(c,+$('sz').value);
 const b=await new Promise(r=>c.toBlob(r)),f=new File([b],'qrcode.png',{type:'image/png'});
 try{if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f]});else $('msg').textContent='Teilen wird hier nicht unterstützt – nutze „PNG laden“.'}catch(e){if(e.name!=='AbortError')$('msg').textContent='Teilen fehlgeschlagen.'}};
$('bsvg').onclick=()=>{if(!ready())return;
 const G=geom(),fg=$('fg').value,bg=$('bg').value,tr=$('tr').checked,gr=$('gr').checked,T=G.tot,sz=$('sz').value;
 const fill=gr?'url(#g)':fg,efill=$('eys').checked?fill:$('eyc').value;
 let lg='';
 if(logo){const c=document.createElement('canvas');c.width=c.height=256;const a=logo.width/logo.height,w=a>=1?256:256*a,h=a>=1?256/a:256;c.getContext('2d').drawImage(logo,(256-w)/2,(256-h)/2,w,h);
  const L=T*.22,x=(T-L)/2;lg=`<rect x="${f3(x-L*.08)}" y="${f3(x-L*.08)}" width="${f3(L*1.16)}" height="${f3(L*1.16)}" fill="${bg}"/><image x="${f3(x)}" y="${f3(x)}" width="${f3(L)}" height="${f3(L)}" href="${c.toDataURL()}"/>`}
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${T} ${T}" width="${sz}" height="${sz}">`+
  (gr?`<defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${T}" y2="${T}"><stop offset="0" stop-color="${fg}"/><stop offset="1" stop-color="${$('fg2').value}"/></linearGradient></defs>`:'')+
  (tr?'':`<path d="${G.bgp}" fill="${bg}"/>`)+`<path d="${G.mods}" fill="${fill}"/><path d="${G.eyes}" fill="${efill}" fill-rule="evenodd"/>${lg}</svg>`;
 const u=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));dl(u,'qrcode.svg');setTimeout(()=>URL.revokeObjectURL(u),2000)};
$('logo').onchange=e=>{const f=e.target.files[0];if(!f)return;const im=new Image();const u=URL.createObjectURL(f);
 im.onload=()=>{logo=im;$('rlogo').hidden=false;draw();URL.revokeObjectURL(u)};im.src=u};
$('rlogo').onclick=()=>{logo=null;$('logo').value='';$('rlogo').hidden=true;draw()};
['fg','bg','ec','st','rd','ms','ey','br','tr','gr','fg2','eyc','eys','mg'].forEach(i=>{const e=$(i);const h=()=>{const s=$(i+'v');if(s)s.textContent=e.value;draw()};e.addEventListener('input',h);e.addEventListener('change',h)});
tabs();form();draw();

if('serviceWorker' in navigator){addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}))}
