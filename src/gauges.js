// The curved instruments share baked enamel, metalwork and water layers.
// All runtime positions and widths are in the caller's local coordinates.
(function(){
  'use strict';
  const {sin,cos,PI,min,max,round}=Math, tau=PI*2, rad=PI/180;
  const gold=['#fffce3','#ffe890','#ffc24d','#ed9032'], aqua=['#fffeea','#b8fffa','#65dff3'];
  const layers=Object.create(null);
  function layer(name,w,h,paint){
    if(!layers[name]){
      const cv=document.createElement('canvas');cv.width=w*2;cv.height=h*2;
      const c=cv.getContext('2d');c.scale(2,2);c.lineJoin=c.lineCap='round';paint(c);
      layers[name]=cv;
    }
    return layers[name];
  }
  function tint(g,colors){colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g;}
  function grad(c,x,y,X,Y,colors){return tint(c.createLinearGradient(x,y,X,Y),colors);}
  function halo(c,x,y,r,colors){return tint(c.createRadialGradient(x,y,0,x,y,r),colors);}
  function fill(c,col){c.fillStyle=col;c.fill();}
  function line(c,w,col){c.lineWidth=w;c.strokeStyle=col;c.stroke();}
  function disc(c,x,y,r,col){c.beginPath();c.arc(x,y,r,0,tau);fill(c,col);}
  function start(c,x,y,w,base){
    c.save();c.translate(x,y);c.scale(w/base,w/base);
    c.lineJoin=c.lineCap='round';c.imageSmoothingQuality='high';c.shadowColor='transparent';
  }
  function star(c,x,y,r,angle,col){
    c.save();c.translate(x,y);c.rotate(angle);
    disc(c,0,0,r,halo(c,0,0,r,['#fffffc',col,'#ffffff00']));
    c.beginPath();
    for(let k=0;k<4;k++){c.rotate(PI/2);c.moveTo(0,0);c.lineTo(-1.8,-1.8);c.lineTo(0,-r*(k%2?1:.63));c.lineTo(1.8,-1.8);}
    fill(c,'#fffff2');c.restore();
  }
  function type(c,str,x,y,size,colors,width,edge,face='Barlow'){
    c.save();c.translate(x,y);c.font='800 '+size+'px '+face+', "PingFang TC", "Microsoft JhengHei", sans-serif';
    c.textAlign='center';c.textBaseline='middle';c.lineWidth=edge;c.strokeStyle='#021b2e';
    c.strokeText(str,0,size*.051,width);c.strokeText(str,0,0,width);
    c.fillStyle=grad(c,0,-.38*size,0,.36*size,colors);c.fillText(str,0,0,width);c.restore();
  }
  // The outer tail and the scale rows follow the same S-bend.
  const axis=x=>96+17*cos((x-111)*tau/399);
  const thick=x=>13+12*sin((x-55)*.007);
  function body(c){
    c.beginPath();c.moveTo(64,axis(64)-thick(64));
    for(let x=65;x<340;x+=2)c.lineTo(x,axis(x)-thick(x));
    c.bezierCurveTo(358,64,373,71,385,81);c.bezierCurveTo(369,86,360,94,349,103);
    for(let x=340;x>=64;x-=2)c.lineTo(x,axis(x)+thick(x));
    c.bezierCurveTo(50,axis(64)+10,50,axis(64)-10,64,axis(64)-thick(64));c.closePath();
  }
  function bronze(c,from,to){
    line(c,21,'#1c1c20');line(c,18,grad(c,0,from,0,to,['#ffdf97','#be8044','#693a2f','#f0b867','#643426']));
    line(c,13,'#57341f');line(c,11,grad(c,0,from,0,to,['#68352a','#b77b44','#ffe3a2','#99603c','#ffdc91']));
    line(c,7,'#04293c');line(c,3.6,'#71c4bb');
  }
  function fishBase(c){
    const fin=()=>{
      c.beginPath();c.moveTo(73,96);c.bezierCurveTo(50,90,48,58,19,44);c.bezierCurveTo(16,70,30,93,29,103);
      c.bezierCurveTo(29,117,17,132,12,146);c.bezierCurveTo(36,148,50,122,75,121);c.closePath();
    };
    c.shadowColor='#00101caa';c.shadowOffsetY=6;c.shadowBlur=10;
    fin();line(c,12,'#201515');c.shadowColor='transparent';line(c,8,grad(c,0,42,0,149,['#ffc677','#854431','#efc885']));
    line(c,3,'#ffdea2');fill(c,grad(c,0,46,0,149,['#f6ffc4','#5df0c2','#15698e','#7163ad','#9cdef5']));
    c.save();c.clip();
    for(let i=0;i<26;i++){
      const y=41+i*4.55;
      c.beginPath();c.moveTo(65,108);c.quadraticCurveTo(36,102+(y-102)*.24,11,y);
      line(c,2.1,'#162a5aaa');line(c,.7,'#c4ffffea');
    }
    c.restore();body(c);c.shadowColor='#081522c9';bronze(c,56,149);c.shadowColor='transparent';
    fill(c,grad(c,0,67,0,137,['#021622','#123f50','#1a5d66','#021827']));
    c.save();c.clip();
    for(let i=0;i<9;i++){
      const x=64+i*32.15;c.beginPath();c.moveTo(x-3,axis(x)-thick(x));c.lineTo(x+2,axis(x)+thick(x));
      line(c,1,'#58c9d133');
    }
    c.restore();
  }
  function scaleLayer(c,low){
    body(c);c.clip();
    const base=low?['#ff8234','#ffcb57','#fff9b4']:['#2b548d','#158ab1','#13dfcb','#4ff6bf','#b6fff0'];
    c.fillStyle=grad(c,50,113,370,74,base);c.fillRect(49,40,340,100);
    for(let j=0;j<7;j++){
      c.beginPath();
      for(let x=45+j%2*8;x<390;x+=16){
        const y=axis(x)+(j-3)*9;
        c.moveTo(x-8,y-7);c.bezierCurveTo(x-8,y+6,x+5,y+9,x+8,axis(x+8)+(j-3)*9-7);
      }
      c.save();c.translate(0,1.2);line(c,1.9,'#e2fffd8c');c.restore();
      line(c,1.5,low?'#893818a8':'#062e708c');
      c.beginPath();
      for(let x=45+j%2*8;x<390;x+=16){
        const y=axis(x)+(j-3)*9;
        c.moveTo(x+1,y-1);c.lineTo(x+3.1,y-3.2);
      }
      line(c,1.9,'#fffff574');
    }
    for(let x=50;x<388;x+=2){
      const y=axis(x),h=thick(x);
      c.fillStyle=grad(c,0,y-h,0,y+h,['#ffffff6d','#ffffff1d','#fffde200','#01073826','#030a405b','#75fff9a6']);
      c.fillRect(x,y-30,2.1,65);
    }
  }
  function stamina(c,x,y,w,pct,zh,t){
    start(c,x,y,w,400);pct=max(0,min(100,pct));
    const low=pct<24, end=54+3.34*pct;
    c.drawImage(layer('body',400,160,fishBase),0,0,400,160);
    c.save();body(c);c.clip();
    if(pct){
      c.save();c.beginPath();c.moveTo(40,25);c.lineTo(end-5,25);c.lineTo(end+6,153);c.lineTo(40,153);c.closePath();c.clip();
      c.drawImage(layer(low?'warning':'fuel',400,160,q=>scaleLayer(q,low)),0,0,400,160);
      const shine=((t*.41)%1)*610-106;
      c.fillStyle=grad(c,shine-31,78,shine+31,94,['#ffffff00','#ffffff43','#ffffff00']);c.fillRect(40,20,350,140);
      if(low){c.fillStyle='rgba(250,65,27,'+(.22+.16*sin(t*8))+')';c.fillRect(0,0,400,160);}
      c.restore();
      c.beginPath();c.moveTo(end-5,25);c.lineTo(end+6,153);
      line(c,14,'#8cffff3f');line(c,7,'#a4ffff69');line(c,2.5,'#ffffeb');
    }
    c.restore();
    if(pct>3&&pct<98)star(c,end-1,axis(end)-thick(end),9+2*cos(t*5),.16,'#86fffe85');
    c.save();c.translate(184,55);c.rotate(-.235);
    type(c,zh?'體力':'STAMINA',zh?-26:-43,-3,zh?29:31,aqua,101,5);
    type(c,round(pct)+'%',50,-6,41,low?gold:aqua,84,6);
    c.restore();c.restore();
  }
  // Speed dial and the independent tail-whip arc.
  const from=-188*rad,to=-64*rad, R=108;
  function sector(c,r,a,b,w,col){c.beginPath();c.arc(0,0,r,a,b);line(c,w,col);}
  function wave(c,x,y,color){
    c.save();c.translate(x,y);c.beginPath();c.moveTo(89,4);
    c.bezierCurveTo(78,-36,44,-77,0,-76);
    c.bezierCurveTo(-17,-77,-41,-65,-55,-47);
    c.bezierCurveTo(-49,-59,-36,-77,-14,-83);
    c.bezierCurveTo(-10,-84,-9,-92,-18,-91);
    c.bezierCurveTo(-3,-99,15,-87,29,-83);
    c.bezierCurveTo(54,-78,87,-42,89,4);c.closePath();fill(c,color);line(c,1.2,'#d3ffffcc');
    c.beginPath();c.moveTo(77,-35);c.quadraticCurveTo(39,-96,2,-84);line(c,1.9,'#d8ffffeb');
    c.restore();
  }
  function dial(c){
    c.translate(112,112);
    disc(c,0,0,111,halo(c,0,0,111,['#012335','#011d33','#041f36ef','#103749ca','#05293a00']));
    disc(c,0,0,80,halo(c,0,-7,93,['#063251','#073257','#18587c','#3eafd8','#85f8fb']));
    for(let j=0;j<5;j++){
      c.rotate(tau/5);
      wave(c,0,0,grad(c,-45,-70,61,-50,['#1a5f9a80','#a0eff6','#2375a4','#5cb6df','#6bffe88c']));
      for(let i=0;i<6;i++){
        const r=69-i*2.3;
        sector(c,r,-3.4+i*.01,-2.6+i*.125,i===1?1.6:.72,i<3?'#bdffffc1':'#72caf970');
      }
    }
    for(let i=0;i<38;i++){
      const a=2.395*i,r=86+(sin(i*4.6)*.5+.5)*15,x=r*cos(a),y=r*sin(a),size=1+1.86*(1+sin(i*11.33));
      disc(c,x,y,size,halo(c,x,y,size,['#0671aabd','#3888adcc','#ccffff']));disc(c,x-size*.28,y-size*.36,size*.34,'#f6ffff');
    }
    for(let i=0;i<5;i++){
      sector(c,81.5,1.26*i,1.26*i+.71,1.7,'#f2ffffce');sector(c,85,1.26*i-.24,1.26*i+.42,.85,'#e2fffeab');
    }
  }
  function arcBase(c,zh){
    c.translate(160,161);
    c.shadowColor='#001323dd';c.shadowBlur=10;c.shadowOffsetY=6;
    sector(c,R,from,to,26,'#071e31');c.shadowColor='transparent';
    sector(c,R,from,to,22,grad(c,0,-120,0,10,['#eaffff','#89dfea','#fff1bb','#feb352']));
    sector(c,R,from,to,17,'#05294b');sector(c,R,from,to,13,'#0b4259');
    for(let j=1;j<10;j++){
      const a=from+(to-from)*j*.1;
      c.beginPath();c.moveTo(103*cos(a),103*sin(a));c.lineTo(113*cos(a),113*sin(a));line(c,1.7,'#afdfff63');
    }
    arcText(c,zh);
  }
  function arcText(c,zh){
    const phrase=zh?'甩 尾 躍 水':'TAIL-WHIP LEAP',radius=137,sz=zh?25:26;
    c.save();c.font='800 '+sz+'px Barlow, "PingFang TC", "Microsoft JhengHei", sans-serif';
    c.textAlign='center';c.textBaseline='middle';
    const weights=Array.from(phrase,ch=>c.measureText(ch).width+1.15);
    let len=weights.reduce((a,b)=>a+b,0),scale=min(1,224/len),ang=-187*rad;
    for(let i=0;i<phrase.length;i++){
      const a=weights[i]*scale/radius;
      c.save();c.rotate(ang+a*.5+PI*.5);c.translate(0,-radius);c.scale(scale,1);
      c.lineWidth=4.7;c.strokeStyle='#071828';c.strokeText(phrase[i],0,1);c.fillStyle='#fff1bc';c.fillText(phrase[i],0,0);
      c.restore();ang+=a;
    }
    c.restore();
  }
  function speed(c,x,y,w,kmh,charge,zh,t){
    start(c,x,y,w,280);
    const a=from+(to-from)*max(0,min(charge,1));
    c.drawImage(layer(zh?'arcZh':'arc',280,280,q=>arcBase(q,zh)),0,0,280,280);
    c.translate(160,161);
    c.save();c.rotate(t*.39);
    c.drawImage(layer('vortex',224,224,dial),-112,-112,224,224);c.restore();
    for(let j=0;j<5;j++){
      const theta=t*1.1+j*tau/5;
      sector(c,73,theta,theta+.63,2,'#eaffffaf');
      if(j%2===0)star(c,83*cos(theta),83*sin(theta),6+2*sin(theta*4),theta,'#bbffff55');
    }
    if(charge>.002){
      const full=charge>=.98;
      sector(c,R,from,a,18,full?'#ffdd74':'#5db8b5');
      sector(c,R,from,a,14,grad(c,-85,22,-53,-110,['#ff8026','#ffd569','#fff9a2',full?'#fff9dc':'#5df3ff']));
      sector(c,R+2.5,from,a,2.2,'#fffad9ae');
      c.save();c.rotate(a);c.beginPath();c.moveTo(R-16,0);c.lineTo(R+12,0);
      line(c,5,'#fcf99c94');line(c,2.2,'#ffffff');c.restore();
      star(c,R*cos(a),R*sin(a),full?23+4*cos(t*12):14,a,'#ffea8da4');
    }
    type(c,String(round(kmh)),0,-12,87,gold,117,8);
    type(c,'KM/H',0,36,27,['#ffffda','#ffe2a4'],84,4.4);
    c.restore();
  }
  window.gauges={stamina,speed};
})();
