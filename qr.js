// Eigener, abhängigkeitsfreier QR-Encoder (Byte-Modus, UTF-8, Version 1–40, EC L/M/Q/H).
// Schnittstelle kompatibel zu "qrcode-generator": qrcode(0, 'M') → addData / make / getModuleCount / isDark
(function(g){
var ECC=[[-1,7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30],
[-1,10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26,26,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28],
[-1,13,22,18,26,18,24,18,22,20,24,28,26,24,20,30,24,28,28,26,30,28,30,30,30,30,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30],
[-1,17,28,22,16,22,28,26,26,24,28,24,28,22,24,24,30,28,28,26,28,30,24,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30]];
var BLK=[[-1,1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12,12,12,13,14,15,16,17,18,19,19,20,21,22,24,25],
[-1,1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,17,17,18,20,21,23,25,26,28,29,31,33,35,37,38,40,43,45,47,49],
[-1,1,1,2,2,4,4,6,6,8,8,8,10,12,16,12,17,16,18,21,20,23,23,25,27,29,34,34,35,38,40,43,45,48,51,53,56,59,62,65,68],
[-1,1,1,2,4,4,4,5,6,8,8,11,11,16,16,18,16,19,21,25,25,25,34,30,32,35,37,40,42,45,48,51,54,57,60,63,66,70,74,77,81]];
var LV={L:0,M:1,Q:2,H:3},FB=[1,0,3,2];
function raw(v){var r=(16*v+128)*v+64;if(v>=2){var a=Math.floor(v/7)+2;r-=(25*a-10)*a-55;if(v>=7)r-=36}return r}
function mul(x,y){var z=0;for(var i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x}return z}
function rs(data,d){var div=[],i,j;for(i=0;i<d-1;i++)div.push(0);div.push(1);var root=1;
 for(i=0;i<d;i++){for(j=0;j<d;j++){div[j]=mul(div[j],root);if(j+1<d)div[j]^=div[j+1]}root=mul(root,2)}
 var res=[];for(i=0;i<d;i++)res.push(0);
 data.forEach(function(b){var f=b^res.shift();res.push(0);div.forEach(function(c,k){res[k]^=mul(c,f)})});return res}
function utf8(s){return Array.prototype.slice.call(new TextEncoder().encode(s))}
g.qrcode=function(t,ec){
 var L=LV[ec]!=null?LV[ec]:1,buf='',M=null,size=0,self={typeNumber:0};
 self.addData=function(s){buf+=s};
 self.getModuleCount=function(){return size};
 self.isDark=function(r,c){return M[r][c]};
 self.make=function(){
  var bytes=utf8(buf),v,cap;
  for(v=1;v<=40;v++){cap=Math.floor(raw(v)/8)-ECC[L][v]*BLK[L][v];if(4+(v<10?8:16)+8*bytes.length<=cap*8)break}
  if(v>40)throw new Error('too long');
  self.typeNumber=v;size=v*4+17;
  var bits=[];function put(val,n){for(var i=n-1;i>=0;i--)bits.push((val>>>i)&1)}
  put(4,4);put(bytes.length,v<10?8:16);bytes.forEach(function(b){put(b,8)});
  for(var i=0;i<4&&bits.length<cap*8;i++)bits.push(0);
  while(bits.length%8)bits.push(0);
  var data=[];for(i=0;i<bits.length;i+=8){var x=0;for(var j=0;j<8;j++)x=x<<1|bits[i+j];data.push(x)}
  for(var p=0xEC;data.length<cap;p^=0xEC^0x11)data.push(p);
  // Blöcke + Reed-Solomon
  var nb=BLK[L][v],el=ECC[L][v],rc=Math.floor(raw(v)/8),ns=nb-rc%nb,sl=Math.floor(rc/nb),blocks=[],k=0;
  for(i=0;i<nb;i++){var dat=data.slice(k,k+sl-el+(i<ns?0:1));k+=dat.length;var e=rs(dat,el);if(i<ns)dat.push(0);blocks.push(dat.concat(e))}
  var out=[];for(i=0;i<blocks[0].length;i++)blocks.forEach(function(b,j){if(i!=sl-el||j>=ns)out.push(b[i])});
  // Matrix
  M=[];var F=[];for(i=0;i<size;i++){M.push(new Array(size).fill(false));F.push(new Array(size).fill(false))}
  function set(x,y,d){M[y][x]=d;F[y][x]=true}
  for(i=0;i<size;i++){set(6,i,i%2==0);set(i,6,i%2==0)}
  [[3,3],[size-4,3],[3,size-4]].forEach(function(c){for(var dy=-4;dy<=4;dy++)for(var dx=-4;dx<=4;dx++){var d=Math.max(Math.abs(dx),Math.abs(dy)),xx=c[0]+dx,yy=c[1]+dy;if(xx>=0&&xx<size&&yy>=0&&yy<size)set(xx,yy,d!=2&&d!=4)}});
  var pos=[];if(v>1){var na=Math.floor(v/7)+2,st=v==32?26:Math.ceil((v*4+4)/(na*2-2))*2;pos=[6];for(var q=size-7;pos.length<na;q-=st)pos.splice(1,0,q)}
  pos.forEach(function(a,ia){pos.forEach(function(b,ib){if((ia==0&&ib==0)||(ia==0&&ib==pos.length-1)||(ia==pos.length-1&&ib==0))return;
   for(var dy=-2;dy<=2;dy++)for(var dx=-2;dx<=2;dx++)set(a+dx,b+dy,Math.max(Math.abs(dx),Math.abs(dy))!=1)})});
  function fmt(m){var d=(FB[L]<<3)|m,r=d;for(var i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);var b=((d<<10)|r)^0x5412;function B(i){return((b>>>i)&1)!=0}
   for(i=0;i<=5;i++)set(8,i,B(i));set(8,7,B(6));set(8,8,B(7));set(7,8,B(8));for(i=9;i<15;i++)set(14-i,8,B(i));
   for(i=0;i<8;i++)set(size-1-i,8,B(i));for(i=8;i<15;i++)set(8,size-15+i,B(i));set(8,size-8,true)}
  fmt(0);
  if(v>=7){var r=v;for(i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);var vb=(v<<12)|r;for(i=0;i<18;i++){var c=((vb>>>i)&1)!=0,a=size-11+i%3,b=Math.floor(i/3);set(a,b,c);set(b,a,c)}}
  // Daten platzieren
  var n=0,tot=out.length*8;
  for(var right=size-1;right>=1;right-=2){if(right==6)right=5;
   for(var vert=0;vert<size;vert++)for(j=0;j<2;j++){var xx=right-j,up=((right+1)&2)==0,yy=up?size-1-vert:vert;
    if(!F[yy][xx]&&n<tot){M[yy][xx]=((out[n>>>3]>>>(7-(n&7)))&1)!=0;n++}}}
  // Maske wählen
  var MF=[function(x,y){return(x+y)%2==0},function(x,y){return y%2==0},function(x,y){return x%3==0},function(x,y){return(x+y)%3==0},
   function(x,y){return(Math.floor(x/3)+Math.floor(y/2))%2==0},function(x,y){return x*y%2+x*y%3==0},function(x,y){return(x*y%2+x*y%3)%2==0},function(x,y){return((x+y)%2+x*y%3)%2==0}];
  function apply(m){for(var y=0;y<size;y++)for(var x=0;x<size;x++)if(!F[y][x]&&MF[m](x,y))M[y][x]=!M[y][x]}
  function pen(){var s=0,y,x,run,dk=0;
   for(var tr=0;tr<2;tr++)for(y=0;y<size;y++){run=1;for(x=1;x<size;x++){var a=tr?M[x][y]:M[y][x],b=tr?M[x-1][y]:M[y][x-1];if(a==b){run++;if(run==5)s+=3;else if(run>5)s++}else run=1}}
   for(y=0;y<size;y++)for(x=0;x<size;x++){if(M[y][x])dk++;if(x&&y&&M[y][x]==M[y][x-1]&&M[y][x]==M[y-1][x]&&M[y][x]==M[y-1][x-1])s+=3}
   s+=Math.floor(Math.abs(dk*20-size*size*10)/(size*size))*10;return s}
  var best=0,bp=1e9;for(i=0;i<8;i++){apply(i);fmt(i);var pp=pen();if(pp<bp){bp=pp;best=i}apply(i)}
  apply(best);fmt(best);
 };
 return self;
};
})(window);
