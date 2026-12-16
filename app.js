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
qrcode.stringToBytes=qrcode.stringToBytesFuncs['UTF-8'];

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
function render(cv,size){
 const m=+$('mg').value,tot=n+2*m,s=size/tot,fg=$('fg').value,bg=$('bg').value,dot=$('st').value==='dot';
 cv.width=cv.height=size;const c=cv.getContext('2d');
 c.fillStyle=bg;c.fillRect(0,0,size,size);c.fillStyle=fg;
 for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(qr.isDark(r,k)){
  const x=(k+m)*s,y=(r+m)*s;
  if(dot){c.beginPath();c.arc(x+s/2,y+s/2,s*.46,0,7);c.fill()}
  else c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(s)+(s<1?0:0),Math.ceil(s));
 }
 if(logo){const L=size*.22,x=(size-L)/2;c.fillStyle=bg;c.fillRect(x-L*.08,x-L*.08,L*1.16,L*1.16);
  const a=logo.width/logo.height,w=a>=1?L:L*a,h=a>=1?L/a:L;c.drawImage(logo,(size-w)/2,(size-h)/2,w,h)}
}
function draw(){
 const msg=$('msg');msg.className='msg';
 try{qr=make()}catch(e){qr=null;msg.textContent='Inhalt zu lang für einen QR-Code.';msg.classList.add('warn');return}
 const cv=$('cv');
 if(!qr){cv.getContext('2d').clearRect(0,0,cv.width,cv.height);cv.width=cv.height=300;msg.textContent='Gib Inhalte ein, um den Code zu erzeugen.';return}
 n=qr.getModuleCount();render(cv,300);
 const lf=lum($('fg').value),lb=lum($('bg').value),ratio=(Math.max(lf,lb)+.05)/(Math.min(lf,lb)+.05);
 let t=`Version ${qr.typeNumber?qr.typeNumber:''} · ${n}×${n} Module`;
 if(lf>lb){t='⚠ Invertierte Farben werden von manchen Scannern nicht gelesen.';msg.classList.add('warn')}
 else if(ratio<3){t='⚠ Kontrast zu gering – Code evtl. nicht scanbar.';msg.classList.add('warn')}
 else if(logo)t+=' · Fehlerkorrektur H durch Logo';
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
 const m=+$('mg').value,tot=n+2*m,fg=$('fg').value,bg=$('bg').value,dot=$('st').value==='dot';let p='';
 for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(qr.isDark(r,k)){const x=k+m,y=r+m;p+=dot?`<circle cx="${x+.5}" cy="${y+.5}" r=".46"/>`:`<rect x="${x}" y="${y}" width="1.02" height="1.02"/>`}
 let lg='';
 if(logo){const c=document.createElement('canvas');c.width=c.height=256;const a=logo.width/logo.height,w=a>=1?256:256*a,h=a>=1?256/a:256;c.getContext('2d').drawImage(logo,(256-w)/2,(256-h)/2,w,h);
  const L=tot*.22,x=(tot-L)/2;lg=`<rect x="${x-L*.08}" y="${x-L*.08}" width="${L*1.16}" height="${L*1.16}" fill="${bg}"/><image x="${x}" y="${x}" width="${L}" height="${L}" href="${c.toDataURL()}"/>`}
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${tot} ${tot}" width="${$('sz').value}" height="${$('sz').value}"><rect width="${tot}" height="${tot}" fill="${bg}"/><g fill="${fg}">${p}</g>${lg}</svg>`;
 const u=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));dl(u,'qrcode.svg');setTimeout(()=>URL.revokeObjectURL(u),2000)};
$('logo').onchange=e=>{const f=e.target.files[0];if(!f)return;const im=new Image();const u=URL.createObjectURL(f);
 im.onload=()=>{logo=im;$('rlogo').hidden=false;draw();URL.revokeObjectURL(u)};im.src=u};
$('rlogo').onclick=()=>{logo=null;$('logo').value='';$('rlogo').hidden=true;draw()};
['fg','bg','ec','st'].forEach(i=>$(i).oninput=draw);
$('mg').oninput=()=>{$('mgv').textContent=$('mg').value;draw()};
tabs();form();draw();

if('serviceWorker' in navigator){addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}))}
