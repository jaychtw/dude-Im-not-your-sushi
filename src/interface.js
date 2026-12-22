(function(){
'use strict';
const R=River,{min,max,sin,cos,PI,floor,ceil,round}=Math;
const gold='#ffde87',ice='#91fff6',ivory='#fff3cf',ink='#2d170e';
const names=window.fishNames=[['SOCKEYE SALMON','紅鮭'],['CHINOOK SALMON','帝王鮭'],['SILVER COHO','銀鮭'],['PINK SALMON','粉紅鮭'],['WHITE STURGEON','白鱘']];
const roles=[['ALL-ROUNDER','全能型'],['POWERHOUSE','重裝型'],['SPEEDSTER','疾速型'],['STUNT JUMPER','飛躍型'],['ARMORED TANK','裝甲型']];
const zones=window.zoneNames=[['RIVER MOUTH','河口'],['ANGLER’S BEND','釣客灣'],['BOULDER RAPIDS','巨石激流'],['BEAR FALLS','棕熊瀑布'],['HYDRO DAM','水力大壩'],['CRYSTAL SHALLOWS','水晶淺灘'],['FINISH','終點']];
const labels=[['SPEED','速度'],['LEAP','跳躍'],['STAMINA','體力'],['POWER','力量']];
const time=sec=>('0'+floor(sec/60)).slice(-2)+':'+('0'+floor(sec%60)).slice(-2);
const suffix=n=>['','ST','ND','RD'][n]||'TH';
function grain(){
 const cv=document.createElement('canvas');cv.width=768;cv.height=272;
 const b=cv.getContext('2d'),g=b.createLinearGradient(0,0,0,272);
 ['#a06740','#7c4928','#754424','#5c351f','#492510'].forEach((v,j)=>g.addColorStop(j*.25,v));
 b.fillStyle=g;b.fillRect(0,0,768,272);
 let seed=589,rnd=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
 for(let j=0;j<380;j++){
   b.lineWidth=.3+rnd()*3.8;b.strokeStyle=rnd()<.52?'#fed08b16':'#29060026';b.beginPath();
   let y=rnd()*300-20,phase=rnd()*.88,x0=rnd()*1200-480;
   for(let i=0;i<540;i+=6){let x=i+x0;
    b.lineTo(x,y+sin(x*.022+y*.019+phase)*3+sin(.012*x-y*.04)*3+sin(x*.071+y*.015)+sin(y*.04)*14*Math.exp(-Math.pow((x-177)/51,2)));
   }b.stroke();
 }
 for(let j=0;j<42000;j++){b.fillStyle=rnd()<.5?'#1500001a':'#ffc48b1c';b.fillRect(rnd()*768,rnd()*272,rnd()*4,rnd()*1.5);}
 return cv;
}
window.makeUI=function(canvas,pool,logo){
 const c=canvas.getContext('2d'),wood=grain();
 let w,h,S,z,t,touch,portrait,buttons,models;
 const tr=(a,b)=>z?b:a;
 const col=(x,y,X,Y,...stops)=>{const g=c.createLinearGradient(x,y,X,Y);stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g};
 function dot(x,y,r,f,b,d=1){
  c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=f;c.fill();if(b){c.strokeStyle=b;c.lineWidth=d;c.stroke()}
 }
 function rect(x,y,W,H,r,f,b,d=1){
  c.beginPath();c.roundRect(x,y,W,H,r);
  if(f){c.fillStyle=f;c.fill()}if(b){c.strokeStyle=b;c.lineWidth=d;c.stroke()}
 }
 function path(a,b,d,f){
  c.beginPath();for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);
  if(f){c.fillStyle=f;c.fill()}if(b){c.lineWidth=d;c.strokeStyle=b;c.stroke()}
 }
 function type(txt,x,y,sz,fill=ivory,limit,align='center',outline=ink,face='Barlow'){
  sz=max(8,sz);c.font='800 '+sz+'px '+face+', "PingFang TC","Microsoft JhengHei",sans-serif';
  c.textAlign=align;c.textBaseline='middle';let base=y+sz*(z&&/[\u4e00-\u9fff]/.test(txt)?.038:-.006);
  if(!limit)limit=w;
  if(outline){
   c.lineWidth=max(1.8,sz*.139);c.strokeStyle=outline;c.strokeText(txt,x,base+sz*.048,limit);c.strokeText(txt,x,base,limit);
  }
  c.fillStyle=fill;c.fillText(txt,x,base,limit);
 }
 function rope(x,y1,y2,r){
  let d=max(2,r);
  path([x,y1,x,y2],'#301a0f',d*1.8);
  path([x,y1,x,y2],col(x-d,y1,x+d,y1,'#6e4520','#ffc97b','#774219'),d*1.36);
  for(let y=y1;y<y2;y+=d*.9)path([x-d*.68,y+d*.4,x+d*.68,y-d*.36],'#432615b9',d*.28);
 }
 function board(x,y,W,H,hot=false,bolt=true){
  const r=min(W*.094,H*.21),e=max(1.25,min(4,r*.21));
  c.save();
  if(hot){c.shadowColor='#41faff';c.shadowBlur=16;rect(x-1,y-1,W+2,H+2,r+1,'#3fe9ef');}
  c.shadowColor='#060403ae';c.shadowBlur=e*2.3;c.shadowOffsetY=e*1.6;
  rect(x,y,W,H,r,'#391d10','#291310',e*1.75);
  c.restore();c.save();rect(x,y,W,H,r);c.clip();c.drawImage(wood,x,y,W,H);
  const knot=col(x,y,x,y+H,'#ffc08150','#5d290500','#260a0944');
  rect(x,y,W,H,r,knot);c.restore();
  rect(x+e*.4,y+e*.4,W-e*.8,H-e*.8,r,null,col(x,y,x,y+H,'#e9ac6b','#945b31','#482209'),e);
  if(hot)rect(x+e*1.7,y+e*1.7,W-e*3.4,H-e*3.4,r*.79,null,'#7afff4',e*.79);
  if(bolt){
    const a=min(W*.048,H*.145);
    for(let X of [x+a*1.44,x+W-a*1.44]){
      dot(X,y+H*.48,a*.63,col(X,y+H*.4,X,y+H*.56,'#ffde90','#9d5f29','#51341a'),'#351a08',a*.21);
      path([X-a*.27,y+H*.48-a*.21,X+a*.27,y+H*.48+a*.21],'#522f1a',a*.18);
    }
  }
 }
 function hit(id,label,x,y,W,H){buttons.push({id,label,x,y,w:W,h:H});}
 function btn(id,label,x,y,W,H,lit=false,sz=.49){
  hit(id,label,x,y,W,H);const over=S.hover===id||S.held[id];
  board(x,y,W,H,lit||over);
  type(label,x+W/2,y+H*.485,H*sz,over?'#fff':lit?col(x,y+H*.16,x,y+H*.76,'#ffffd4','#ffc45b'):ivory,W*.81);
 }
 function tool(id,label,x,y,d){
  let vals={lang:tr('繁','EN'),mute:tr('Sound','聲音'),full:tr('Fullscreen','全螢幕'),pause:tr('Pause','暫停'),help:tr('How to play','玩法')};
  hit(id,vals[id]||label,x,y,d,d);
  c.save();c.translate(x,y);c.scale(d/50,d/50);
  board(0,0,50,50,S.hover===id,false);
  if(id==='mute'){
   path([9,20,16,20,26,12,26,38,16,30,9,30],null,0,gold);
   if(S.muted){path([32,21,40,29],ivory,3);path([40,21,32,29],ivory,3);}
   else for(let r of [8,14]){c.beginPath();c.arc(23,25,r,-.78,.78);c.lineWidth=3;c.strokeStyle=ivory;c.stroke()}
  }else if(id==='full'){
   c.translate(25,25);for(let i=0;i<4;i++){path([4,-11,11,-11,11,-4],gold,4);c.rotate(PI/2);}
  }else if(id==='pause'){for(let dx of [16,28])rect(dx,13,6,24,2,ivory);}
  else type(label,25,24,id==='lang'?23:33,gold,37);
  c.restore();
 }
 function tools(x,y,d,vertical=false){
   let a=['help','mute','lang'];if(S.canFull)a.push('full');
   a.forEach((id,i)=>tool(id,id==='lang'?tr('繁','EN'):'?',x+(vertical?0:i*d*1.24),y+(vertical?i*d*1.24:0),d));
   return a.length*d*1.24;
 }
 function arrow(dir,x,y,d){
   hit(dir===1?'next':'prev',dir===1?tr('Next fish','下一尾'):tr('Previous fish','上一尾'),x-d*.52,y-d*.6,d*1.04,d*1.2);
   c.save();c.translate(x,y);c.scale(d/64*dir,d/64);
   const a=[-11,-25,12,0,-11,25];
   c.shadowBlur=13;c.shadowColor='#000';path(a,'#321607',29);c.shadowBlur=0;
   path(a,'#bc7c43',24);path(a,'#603018',19);c.shadowBlur=10;c.shadowColor='#46fffc';
   path(a,S.hover===(dir>0?'next':'prev')?'#fff':ice,12);path([-12,-27,10,-2],'#f8fff6',2);c.restore();
 }
 function stats(x,y,W,H){
  board(x+W*.026,y+H*.19,W*.95,H*.81,false,false);
  board(x,y,W,H*.315);
  const mid=x+W*.5;
  type(names[S.id][z],mid,y+H*.144,H*.151,col(x,y+H*.08,x,y+H*.2,'#fff5c0','#ffbd5b'),W*.81);
  board(x+W*.21,y+H*.26,W*.58,H*.166,false,false);
  type(roles[S.id][z],mid,y+H*.34,H*.095,gold,W*.5);
  let i=0;
  for(let n of Object.values(R.stats[S.id])){
    let Y=y+H*(.51+i*.13),ox=x+W*.375;
    type(labels[i][z],x+W*.331,Y,H*.086,ivory,W*.26,'right');
    rect(ox-W*.009,Y-H*.041,W*.404,H*.088,W*.013,'#27160e','#b37847',1.1);
    let fill=col(ox,Y-H*.034,ox,Y+H*.036,'#e8ffef','#55ffee','#088da4');
    for(let j=0;j<10;j++)rect(ox+j*W*.039,Y-H*.031,W*.03,H*.067,W*.004,j<n?fill:'#543122');
    type(n+'/10',x+W*.86,Y,H*.087,ivory,W*.158);i++;
  }
 }
 function bubbles(){
  for(let i=0;i<62;i++){
    const a=(i*.7311+(S.calm?0:t)*(.037+i%4*.009))%1;
    const x=w*(.5+.45*sin(i*34)+.009*sin(i+a*8)),y=h*(.89-.83*a),r=min(w,h)*(.0019+.006*(.5+.5*sin(i*82)));
    c.globalAlpha=sin(a*PI)*.72;
    dot(x,y,r,'#e7fff911','#b7f9ff99',.8);dot(x-r*.21,y-r*.46,r*.23,'#fff');
  }c.globalAlpha=1;
 }
 function select(){
  bubbles();
  const short=portrait,lw=short?min(w*.68,h*.34):min(.286*w,.55*h),lx=short?(w-lw)/2:w*.026,ly=short?h*.023:h*.041;
  const lh=lw*logo.height/logo.width;
  for(let n of [.11,.89])rope(lx+lw*n,-6,ly+lh*.119,lw*.022);
  c.drawImage(logo,lx,ly,lw,lh);
  board(lx+lw*.115,ly+lh*1.01,lw*.77,lw*.122);
  type(tr('SELECT YOUR SWIMMER','選擇你的泳將'),lx+lw*.5,ly+lh*1.147,lw*.072,gold,lw*.64);
  const sw=short?min(w*.76,h*.39):min(max(w*.263,244),h*.516,w*.336);
  const sh=short?min(h*.233,sw*.81):sw*.79;
  const sx=short?(w-sw)/2:w-sw-w*.03,sy=short?h*.565:h*.064;
  if(!short)for(let q of [.116,.883])rope(sx+sw*q,-7,sy+sw*.04,sw*.022);
  stats(sx,sy,sw,sh);
  let heroY=short?h*.335:h*.564;
  const order=[3,4,0,1,2],idx=order.indexOf(S.id);
  for(let k=-2;k<=2;k++){
    const id=order[(idx+k+5)%5],main=!k;
    const X=short?[.128,.373,.5,.627,.872]:[.11,.275,.5,.725,.89];
    let y=main?heroY:short?h*.475:h*(Math.abs(k)===1?.623:.565);
    let x=w*X[k+2],width=main?(short?min(w*.64,h*.314):min(w*.274,h*.555)):(short?w*.218:min(w*(Math.abs(k)===1?.143:.161),h*.342));
    const hitH=max(short?41:34,width*.4);
    hit('fish'+id,names[id][z],x-width*.51,y-hitH*.5,width*1.02,hitH);
    const slide=(S.slide||0)/.28;
    if(main){
     let g=c.createRadialGradient(x,y,0,x,y,width*.63);g.addColorStop(0,'#fffdbd20');g.addColorStop(1,'#fffdbd00');
     rect(x-width*.65,y-width*.65,width*1.3,width*1.3,1,g);
    }else if(S.hover==='fish'+id)width*=1.08;
    models.push({id,x:x+slide*slide*width*.12*(S.dir||1),y,width:width*(main?1-.18*slide:1),face:k<=0?1:-1,main});
  }
  const a=short?min(.121*w,h*.065):min(.051*w,h*.105);
  for(let n of [-1,1])arrow(n,w*(.5+n*(short?.406:.167)),heroY-(short?0:.055*h),a);
  const bottom=short?h*.96:h*.944;
  const bw=short?min(w*.88,h*.45):min(w*.269,h*.55),bh=short?min(.08*h,bw*.22):min(h*.106,bw*.266);
  const bx=short?(w-bw)*.5:w-w*.031-bw,by=short?bottom-bh:h*.958-bh;
  btn('race',tr('SWIM UPSTREAM!','逆流出發！'),bx,by,bw,bh,true,.48);
  if(short){
    const d=min(.105*w,.055*h);
    tool('help','?',w*.03,h*.035,d);tool('mute','',w*.03,h*.035+d*1.25,d);
    tool('lang',tr('繁','EN'),w*.97-d,h*.035,d);if(S.canFull)tool('full','',w*.97-d,h*.035+d*1.25,d);
    btn('auto',autoLabel(),w*.26,h*.811,w*.48,h*.05,false,.49);
  }else{
    let d=min(w*.039,h*.066);
    let span=tools(w*.03,bottom-d,d);
    btn('auto',autoLabel(),w*.03+span,bottom-d,d*3.23,d,false,.445);
  }
  const dw=short?min(w*.35,h*.187):min(w*.143,h*.256),dh=dw*.231,dy=short?h*.529:bottom-dh*.5;
  board((w-dw)/2,dy-dh*.5,dw,dh,false,false);
  for(let j=0;j<5;j++){
    const x=w*.5+(j-2)*dw*.182,r=dh*.167;
    hit('dot'+order[j],names[order[j]][z],x-dw*.089,dy-dh*.51,dw*.178,dh*1.02);
    if(order[j]===S.id)dot(x,dy,r*1.54,'#5e381b',gold,r*.46);
    dot(x,dy,r,order[j]===S.id?'#ffdf74':'#ce9253','#482519',1);
  }
 }
 function autoLabel(){return S.auto?tr('AUTO SWIM ON','自動游泳 開'):tr('AUTO SWIM OFF','自動游泳 關')}
 function backdrop(cv){
  const b=cv.getContext('2d'),W=cv.width,H=cv.height;
  const q=max(W/pool.width,H/pool.height);
  b.drawImage(pool,(W-pool.width*q)*.5,(H-pool.height*q)*.5,pool.width*q,pool.height*q);
  let g=b.createRadialGradient(W*.5,H*.46,H*.11,W*.5,H*.46,max(W*.61,H*.65));
  g.addColorStop(0,'#031c2500');g.addColorStop(1,'#000e16ac');b.fillStyle=g;b.fillRect(0,0,W,H);
 }
 function course(wide,p){
  const r=S.race,flow=R.current(p.s);
  const d=portrait?min(w*.234,124):wide;
  const left=portrait?w*.047:w*.023,top=portrait?max(17,h*.043):h*.048;
  const bh=d*.45;
  c.save();c.translate(left+d*.49,top+bh*.5);c.rotate(-.066);
  board(-d*.5,-bh*.5,d,bh,false,false);
  type(p.rank,-d*.237,-bh*.012,d*.419,col(0,-d*.13,0,d*.164,'#ffffe7','#ffe672','#ff9e2a'));
  type(z?'名':suffix(p.rank),.001*d,-bh*.123,d*.137,gold);
  type('/ 8',d*.251,.003*d,d*.259,ivory);
  c.restore();
  const W=d*1.12,Y=top+bh*1.55;
  // A fish climbs one more stair as each section is cleared.
  for(let i=0;i<6;i++){
    const X=left+W*i/6,H=d*(.046+i*.032);
    rect(X,Y-H,W/6+.9,H,2,col(X,Y-H,X,Y,i<=r.zone?'#97ffff':'#a6bfc6',i<=r.zone?'#099ba9':'#3e626c','#163341'),'#341e10',1.6);
  }
  const X=left+W*max(0,min(1,p.s/R.finish)),y=Y-d*(.12+r.zone*.032);
  c.save();c.translate(X,y);c.scale(d/180,d/180);
  path([-7,0,-17,-6,-17,6,-7,0],'#311407',2,'#ff8e58');
  c.beginPath();c.ellipse(3,0,11,5,0,0,PI*2);c.fillStyle='#ff8354';c.fill();c.strokeStyle='#47200e';c.lineWidth=2;c.stroke();dot(8,-1,1.6,'#fff');c.restore();
  type(zones[r.zone][z],left,Y+d*.096,max(13,d*.12),ivory,W,'left','#071921');
  const tw=portrait?min(w*.35,177):d*1.38,th=tw*.235,rx=w-left-tw;
  board(rx,top,tw,th,false,false);
  const sec=ceil(max(0,r.limit-r.time));
  type(tr('SUNSET','日落'),rx+.235*tw,top+th*.48,th*.5,gold,.39*tw);
  type(time(sec),rx+tw*.704,top+th*.47,th*.64,sec<16?'#ff9b6e':ivory,.48*tw);
  rect(rx+tw*.048,top+th,tw*.91,th*.65,5,col(rx,top+th,rx,top+th*1.66,'#123d51','#082432'),'#ae8051',2);
  const val=flow>4.6?tr('STRONG','湍急'):flow>3?tr('STEADY','中等'):tr('GENTLE','平緩');
  type(tr('CURRENT  ','水流  ')+val,rx+.5*tw,top+th*1.31,th*.372,ice,tw*.79,'center','#04212d');
  const ps=portrait?min(45,w*.116):max(32,min(h*.072,w*.05));
  tool('pause','',portrait?w*.435-ps*.5:rx-ps*1.36,top,ps);
 }
 function guide(p){
  const r=S.race,next=R.falls[p.fall],distance=next?next.s-p.s:999;
  const key=touch?tr('LEAP','跳躍'):tr('SPACE','空白鍵');
  if(p.caught)return [tr('TAP '+key+' TO ESCAPE!','連按'+key+'掙脫！'),'#ffc27b'];
  if(!S.auto&&!p.swim&&p.v<4)return [touch?tr('HOLD SWIM','按住游泳'):tr('HOLD ↑ OR W TO SWIM','按住 ↑ 或 W 游泳'),gold];
  if(distance<35&&!p.air){
    if(p.fall===3&&p.x<0)return [tr('LADDER   /   KEEP LEFT','魚道   /   靠左游'),ice];
    if(distance<22)return [tr('HOLD '+key+'   •   LEAP!','按住'+key+'   •   躍起！'),gold];
    return [tr('GET READY TO LEAP','準備跳躍'),ivory];
  }
  if(!p.air&&!p.dive){
    let danger=r.hazards.find(o=>o.s>p.s+1&&o.s<p.s+19&&o.type!=='bear'&&Math.abs(p.x-o.x)<o.r+.54);
    if(danger){
      if(danger.type==='eddy')return r.time<5?[tr('TURQUOISE EDDIES   •   STAMINA + BOOST','藍綠色回流   •   回復體力並加速'),ice]:null;
      if(danger.type==='rock')return [tr('BOULDER   •   STEER OR LEAP','巨石   •   轉向或跳躍'),gold];
      return [touch?tr('DIVE!','下潛！'):tr('↓   DIVE!','↓   下潛！'),gold];
    }
  }
  if(p.dive)return [tr('DIVING','潛水中'),ice];
  if(p.draft)return [tr('SLIPSTREAM','跟游省力'),ice];
  if(p.stamina<16&&!p.air)return [tr('FIND AN EDDY','尋找回流區'),ice];
  return null;
 }
 function raceHUD(){
  const r=S.race,p=r.player,small=portrait,width=min(.16*w,.273*h);
  if(p.dive){rect(0,0,w,h,0,'#07769938');bubbles();}
  if(!S.calm&&p.boost>0){
    const gain=min(1,p.boost*2),size=max(w,h);
    c.save();c.translate(w*.5,h*.41);c.scale(w/size,h/size);
    for(let i=0;i<36;i++){
      const angle=i*2.39996,x=cos(angle),y=sin(angle);
      const rad=(.36+.27*((t*1.89+i*.378)%1))*size;
      c.globalAlpha=.39*gain*(.7+.3*sin(i));
      path([x*rad,y*rad,x*rad*1.24,y*rad*1.24],col(x*rad,y*rad,x*rad*1.24,y*rad*1.24,'#b4fff800','#ddffff'),.0019*size);
    }
    c.restore();
  }
  if(p.hit>.1){
    let g=c.createRadialGradient(w/2,h/2,h*.26,w/2,h/2,max(w,h)*.59);
    g.addColorStop(0,'#ec341900');g.addColorStop(1,'rgba(255,47,5,'+p.hit+')');rect(0,0,w,h,0,g);
  }
  course(width,p);
  const meter=small?min(w*.31,h*.175):min(h*.305,w*.186),sta=small?min(w*.46,h*.29):min(w*.28,h*.48);
  const yb=touch?h-(small?min(w*.22,h*.14):h*.199):h-h*.028;
  window.gauges.stamina(c,small?w*.028:w*.027,yb-sta*.4,sta,p.stamina,!!z,t);
  window.gauges.speed(c,w-meter-w*.021,yb-meter,meter,p.v*3.6,p.charge,!!z,t);
  if(touch){
    const pad=small?w*.033:w*.036,b=min(w*.166,h*.143),y=h-b-(small?h*.033:h*.035);
    for(const [j,id,label] of [[0,'left','◀'],[1,'right','▶'],[2,'swim',S.auto?tr('REST','休息'):tr('SWIM','游泳')],[3,'dive',tr('DIVE','下潛')],[4,'leap',tr('LEAP','跳躍')]]){
      const x=j<2?pad+j*b*1.107:j===2?w*.5-b/2:w-pad-b-(4-j)*b*1.14;
      const lit=S.held[id]||id==='leap'&&p.charge>0;
      hit(id,label,x,y,b,b);c.save();c.globalAlpha=lit?1:.86;
      dot(x+b/2,y+b/2,b*.463,'#082f3ccc','#241913',b*.083);
      dot(x+b/2,y+b/2,b*.45,lit?'#009ea8':'#06161b45',j===4?gold:ice,b*.038);
      if(j<2){let f=j===1?1:-1;path([x+b*(.5-f*.068),y+b*.33,x+b*(.5+f*.086),y+b*.5,x+b*(.5-f*.068),y+b*.67],ivory,b*.072);}
      else type(label,x+b*.5,y+b*.49,b*.319,j===4?gold:ivory,b*.72);
      c.restore();
    }
  }else if(w>610){
    const txt=S.auto?tr('↑  REST      ↓  DIVE      SPACE  LEAP','↑  休息      ↓  下潛      空白鍵  跳躍'):tr('↑  SWIM      ↓  DIVE      SPACE  LEAP','↑  游泳      ↓  下潛      空白鍵  跳躍');
    type(txt,w*.515,h*.95,max(13,h*.026),ivory,w*.34,'center','#031e26');
  }
  if(S.mode==='countdown'){
    const sz=min(h*.202,w*.275);
    type(ceil(S.count),w*.5,h*.372,sz,col(0,h*.3,0,h*.46,'#fffedc','#ffdd61','#f69413'));
    let text=S.auto?tr('AUTO SWIM   •   STEER LEFT & RIGHT','自動游泳   •   左右轉向'):touch?tr('HOLD SWIM TO START','按住游泳出發'):tr('HOLD ↑ OR W TO SWIM','按住 ↑ 或 W 游泳');
    type(text,w*.5,h*.506,min(w*.055,h*.043),ivory,w*.81,'center','#04202a');
  }else{
    const info=guide(p),note=S.note;
    if(info)type(info[0],w*.5,small?h*.199:h*.088,small?min(w*.055,h*.042):min(w*.039,h*.044),info[1],small?w*.82:w*.373,'center','#042532');
    if(note&&note.until>r.time)type(note.value,w/2,small?h*.268:h*.16,min(w*.065,h*.064),note.color,w*(small?.9:.37),'center','#0a2127');
    else if(r.time<.72)type(tr('GO!','出發！'),w*.5,h*.306,min(w*.17,h*.138),gold);
  }
 }
 function modal(){
  const top=S.mode==='help',result=S.mode==='results';
  rect(0,0,w,h,0,'#001019a8');
  const W=min(w*.91,h*(top?1.32:1.1),top?780:645);
  const H=min(h*.88,W*(portrait?1.24:.86)),x=(w-W)/2,y=(h-H)/2;
  board(x,y,W,H,false,false);
  rect(x+W*.029,y+H*.03,W*.942,H*.94,W*.03,'#1e120d4a','#dcac65',1.5);
  const title=(s)=>type(s,w*.5,y+H*.134,min(W*.102,H*.12),col(0,y+.084*H,0,y+.185*H,'#fffece','#ffc34e'),W*.86);
  const subtitle=(s)=>type(s,w/2,y+H*.24,min(W*.054,H*.055),ivory,W*.856);
  if(top){
    title(tr('HOW TO SWIM','逆流指南'));
    subtitle(tr('Reach Crystal Shallows first before sunset.','在日落前搶先抵達水晶淺灘。'));
    const pairs=z?[['游泳','按住 ↑ 或 W。自動游泳時按住可休息。'],['轉向','按 ← → 或 A D。跟游可節省體力。'],['下潛','按住 ↓ 或 S，閃避魚鉤、鷹、網和浮木。'],['跳躍','瀑布前按住空白鍵蓄力，放開或蓄滿躍起。'],['回流','進入發光的藍綠漩渦，恢復體力並加速。'],['熊掌','被抓住時連按跳躍。擦身而過可得 250 分。'],['水壩','左側魚道可休息，右側跳過溢洪道可加速。']]:
      [['SWIM',touch?'Hold Swim. With auto swim on, hold Rest to coast.':'Hold ↑ or W. With auto swim on (R), hold ↑ to rest.'],
       ['STEER',touch?'Hold ◀ or ▶. Follow rivals to save stamina.':'Use ← → or A D. Follow rivals to save stamina.'],
       ['DIVE',touch?'Hold Dive under logs, hooks, eagles and nets.':'Hold ↓ or S under logs, hooks, eagles and nets.'],
       ['LEAP',touch?'Hold Leap at the falls. Release or let it fill.':'Hold Space at the falls. Release or let it fill.'],
       ['EDDIES','Swim into turquoise swirls to recharge and boost.'],
       ['BEARS','Tap leap repeatedly to escape. Near misses earn 250.'],
       ['DAM','Rest on the left or leap the spillway on the right.']];
    pairs.forEach(([a,b],i)=>{
      const Y=y+H*(.34+.071*i);
      type(a,x+W*.075,Y,min(H*.046,W*.044),ice,W*.165,'left');
      type(b,x+W*.258,Y,min(H*.044,W*.043),ivory,W*.673,'left',null);
    });
    btn('back',tr('BACK','返回'),x+W*.29,y+H*.83,W*.42,H*.108,true);
  }else if(result){
    const r=S.race,p=r.player;
    title(!p.finish?tr('SUNSET!','日落了！'):p.rank===1?tr('RIVER CHAMPION!','逆流冠軍！'):tr(p.rank+suffix(p.rank)+' PLACE','第 '+p.rank+' 名'));
    subtitle(names[S.id][z]+(S.newBest?tr('   •   PERSONAL BEST','   •   個人最佳'):'')); 
    const best=S.best?S.best.toFixed(2)+' s':'—';
    [[tr('TIME','時間'),p.finish?p.finish.toFixed(2)+' s':round(p.s)+' m'],[tr('BEST TIME','最佳時間'),best],[tr('EDDIES','回流'),r.eddies],[tr('CLEAN LEAPS','完美跳躍'),r.clears],[tr('NEAR MISSES','驚險閃避'),r.near],[tr('SCORE','得分'),r.score]].forEach(([a,b],i)=>{
      const Y=y+H*(.34+.074*i);
      type(a,x+W*.17,Y,H*.054,i===5?gold:ivory,W*.39,'left');
      type(b,x+W*.83,Y,H*.058,i===5?gold:ice,W*.42,'right');
    });
    btn('home',tr('SWIMMERS','更換泳將'),x+.068*W,y+.812*H,W*.402,.114*H);
    btn('restart',tr('RACE AGAIN','再次挑戰'),x+.524*W,y+.812*H,W*.402,.114*H,true);
  }else{
    title(tr('PAUSED','暫停'));
    subtitle(zones[S.race.zone][z]+'   •   '+time(ceil(S.race.limit-S.race.time)));
    const D=min(.11*H,.128*W);
    tools(x+W*.5-(S.canFull?2.36:1.74)*D,y+.322*H,D);
    btn('auto',autoLabel(),x+W*.22,y+.482*H,W*.56,H*.105);
    btn('resume',tr('RESUME','繼續比賽'),x+.155*W,y+.635*H,W*.69,H*.129,true);
    btn('restart',tr('RESTART','重新開始'),x+.083*W,y+.815*H,W*.39,.107*H);
    btn('home',tr('SWIMMERS','更換泳將'),x+.526*W,y+.815*H,W*.39,.107*H);
  }
 }
 function render(state,width,height){
  S=state;w=width;h=height;z=+S.zh;t=S.t;touch=S.touch;portrait=w/h<1.04;
  buttons=[];models=[];c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);c.clearRect(0,0,w,h);
  c.lineJoin=c.lineCap='round';c.imageSmoothingQuality='high';
  if(S.mode==='select')select();
  else if(S.mode==='race'||S.mode==='countdown')raceHUD();
  else if(S.mode==='loading'){rect(0,0,w,h,0,'#06323c');type(tr('ENTERING THE RIVER…','準備入水…'),w/2,h/2,min(w*.07,h*.085),gold,w*.86);}
  else modal();
  return {buttons,models};
 }
 return {render,backdrop};
};
})();
