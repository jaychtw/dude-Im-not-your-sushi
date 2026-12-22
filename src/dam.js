// At the fourth drop the whole river passes through a vaulted powerhouse.
// The three opaque batches use local metres relative to the dam's lower pool.
(() => {
  'use strict';
  const T=THREE, {cos,sin,PI}=Math;
  function canvas(w,h){
    const c=document.createElement('canvas');
    c.width=w; c.height=h;
    const tex=new T.CanvasTexture(c);
    tex.encoding=T.sRGBEncoding;
    tex.anisotropy=4;
    return [tex,c.getContext('2d')];
  }
  function concrete(){
    const [map,c]=canvas(512,512);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    let seed=345391;
    const r=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    c.fillStyle='#dedad0'; c.fillRect(0,0,512,512);
    for(let i=0;i<450;i++){
      c.fillStyle='rgba(75,56,38,'+(.08*r())+')';
      c.fillRect(r()*512-4,r()*512-70,2+10*r(),128*r()+21);
    }
    for(let i=0;i<4;i++){
      const y=i*128;
      c.fillStyle='#484438'; c.fillRect(0,y,512,2);
      c.fillStyle='#f9f2d9'; c.fillRect(0,y+2,512,1);
      for(let x=i%2*128;x<512;x+=256){
        c.fillStyle='#706355'; c.fillRect(x,y,2,128);
        c.fillStyle='#fff6da'; c.fillRect(x+2,y,1,128);
      }
      for(let j=0;j<65;j++){
        const x=512*r(),h=120*r()**2;
        const g=c.createLinearGradient(x,y,x,y+h);
        g.addColorStop(0,'rgba(36,32,13,'+(.31*r())+')');
        g.addColorStop(1,'rgba(52,47,15,0)');
        c.fillStyle=g; c.fillRect(x,y,2+11*r(),h+.01);
      }
      for(let j=0;j<8;j++){
        for(let dy of [21,105]){
          c.fillStyle='#fffae3'; c.fillRect(j*64+30,y+dy,5,4);
          c.fillStyle='#575043'; c.fillRect(j*64+30,y+dy-1,5,4);
        }
      }
    }
    const img=c.getImageData(0,0,512,512);
    for(let i=0;i<img.data.length;i+=4){
      const g=41*r()-22-(r()<.05?r()*84:0);
      for(let j=0;j<3;j++) img.data[i+j]+=g;
    }
    c.putImageData(img,0,0);
    return map;
  }
  function signs(ctx,zh){
    const c=ctx;
    c.clearRect(0,0,1024,512);
    c.textAlign='center'; c.textBaseline='middle';
    const label=(text,x,y,size,max,color)=>{
      c.font='900 '+size+'px "Barlow","Arial Black","PingFang TC",sans-serif';
      c.fillStyle=color; c.fillText(text,x,y,max);
    };
    for(let i=0;i<2;i++){
      const x=i*512, color=i?'#ffbd51':'#6ffff3';
      c.fillStyle='#101922'; c.fillRect(x,0,512,192);
      c.strokeStyle=color;c.lineWidth=5;c.strokeRect(x+8,8,496,176);
      c.fillStyle=i?'#9a4118':'#056458';c.fillRect(x+15,15,482,95);
      label(i?zh?'溢洪道':'SPILLWAY':zh?'魚道':'FISH LADDER',x+256,66,76,454,'#fff7d1');
      label(i?zh?'躍起':'LEAP':zh?'體力 +24':'STAMINA +24',x+256,151,54,311,color);
      for(let dx of [60,452]){
        c.fillStyle=color;
        c.beginPath();
        c.moveTo(x+dx-24,131);c.lineTo(x+dx,149);c.lineTo(x+dx+24,131);
        c.lineTo(x+dx+24,149);c.lineTo(x+dx,167);c.lineTo(x+dx-24,149);c.fill();
      }
    }
    c.fillStyle='#274042';c.fillRect(0,192,1024,128);
    c.strokeStyle='#dfa653';c.lineWidth=5;c.strokeRect(5,198,1014,117);
    label(zh?'水力發電站　04':'HYDRO   •   04',512,264,108,950,'#ffe7ae');
    for(let j=0;j<2;j++){
      c.fillStyle='#152129'; c.fillRect(j*192,320,192,192);
      c.fillStyle='#3b4f4c'; c.fillRect(j*192+7,327,178,178);
      label(j?'02':'01',j*192+96,430,151,156,'#dfd7ad');
    }
    c.fillStyle='#1d2226';c.fillRect(384,320,640,192);
    c.fillStyle='#ffbb32';
    for(let j=0;j<8;j++){
      const x=408+j*80;
      c.beginPath();c.moveTo(x,323);c.lineTo(x+39,323);
      c.lineTo(x+15,381);c.lineTo(x-24,381);c.fill();
    }
    const g=c.createLinearGradient(0,387,0,512);
    g.addColorStop(0,'#3c6071');g.addColorStop(.43,'#90b2ae');g.addColorStop(1,'#30424d');
    for(let i=0;i<14;i++){
      c.fillStyle=i%5===0?'#ffd48b':g;
      c.fillRect(391+45*i,391,39,114);
    }
  }
  window.makeDam=function(scene){
    const root=new T.Group(), river=window.River;
    const X=river.center(925),Y=river.level(924), arch=7.73;
    root.position.set(X,Y,-925);
    scene.add(root); root.visible=false;
    const [signMap,ctx]=canvas(1024,512);
    let lang=false;
    signs(ctx,lang);
    const stone=concrete();
    function batch(tex,trans=false){
      const positions=[],uv=[],colors=[],ix=[];
      function quad(a,b,c,d,tint,br=1,u=1,v=1,x=0,y=0,lower=1){
        const k=positions.length/3;
        positions.push(...a,...b,...c,...d);
        uv.push(x,y,x+u,y,x+u,y+v,x,y+v);
        const color=new T.Color(tint).convertSRGBToLinear().multiplyScalar(br);
        for(let i of [lower,lower,1,1]) colors.push(color.r*i,color.g*i,color.b*i);
        ix.push(k,k+1,k+2,k+2,k+3,k);
      }
      function flush(){
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        if(tex) geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        geo.setIndex(ix);
        const material=new T.MeshBasicMaterial({map:tex||null,vertexColors:true,side:T.DoubleSide,
          transparent:trans,depthWrite:!trans,blending:trans?T.AdditiveBlending:T.NormalBlending});
        const obj=new T.Mesh(geo,material);
        if(trans) obj.renderOrder=3;
        root.add(obj); return material;
      }
      return {quad,flush};
    }
    const wall=batch(stone),steel=batch(),panels=batch(signMap),glow=batch(null,true);
    const bronze=0xb96a30,rail=0xf6ac3c,iron=0x35454b,shadow=0x16252a,
      concreteColor=0xa7b3b3, trim=0xdde0d8,blue=0x4f7a79;
    function box(x,y,z,w,h,d,col,rough=false,br=1){
      const q=rough?wall.quad:steel.quad;
      const a=x-w/2,b=x+w/2,f=z+d/2,k=z-d/2,U=w/6,V=h/6,D=d/6;
      const l=y-h/2,t=y+h/2;
      q([a,l,f],[b,l,f],[b,t,f],[a,t,f],col,br,U,V,0,0,rough?.51:.83);
      q([a,l,k],[b,l,k],[b,t,k],[a,t,k],col,br*.71,U,V);
      q([a,l,k],[a,l,f],[a,t,f],[a,t,k],col,br*.81,D,V,0,0,rough?.47:.84);
      q([b,l,k],[b,l,f],[b,t,f],[b,t,k],col,br*.55,D,V,0,0,rough?.36:.71);
      q([a,t,f],[b,t,f],[b,t,k],[a,t,k],col,br*1.41,U,D);
      q([a,l,f],[b,l,f],[b,l,k],[a,l,k],col,br*.28,U,D);
    }
    function panel(x,y,z,w,h,u,v,du,dv,br=1){
      const a=x-w/2,b=x+w/2,l=y-h/2,t=y+h/2;
      z+=.081;
      panels.quad([a,l,z],[b,l,z],[b,t,z],[a,t,z],0xffffff,br,(du-2)/1024,
        (dv-2)/512,(u+1)/1024,1-(v+dv-1)/512);
    }
    // Diagonal girders, with the flange and the web as separate planes.
    function beam(x,y,u,v,z,w,col){
      const k=w*.5/Math.hypot(u-x,v-y),a=k*(v-y),b=k*(x-u);
      steel.quad([x-a,y-b,z],[u-a,v-b,z],[u+a,v+b,z],[x+a,y+b,z],col);
      steel.quad([x-a,y-b,z],[u-a,v-b,z],[u-a,v-b,z-w],[x-a,y-b,z-w],col,.54);
      steel.quad([x+a,y+b,z],[u+a,v+b,z],[u+a,v+b,z-w],[x+a,y+b,z-w],col,1.43);
    }
    function railing(x,y,z,w){
      box(x,y+1,z,w,.081,.094,rail);
      box(x,y+.57,z,w,.051,.061,rail);
      const n=Math.ceil(w/1.55);
      for(let i=0;i<=n;i++) box(x-w/2+w*i/n,y+.52,z,.072,1.04,.073,bronze);
    }
    const curve=a=>10.1+3.15*cos(a);
    for(let i=0;i<24;i++){
      const u=(i/24-.5)*PI,v=((i+1)/24-.5)*PI,
        p=(a,z,b=0)=>[(arch+b)*sin(a),curve(a)+b*cos(a),z];
      const a=p(u,4.65),b=p(v,4.65);
      const w=(b[0]-a[0])/6;
      wall.quad(a,b,[b[0],17.5,4.65],[a[0],17.5,4.65],concreteColor,.79,w,1.29,a[0]/6,0,.63);
      wall.quad(a,b,p(v,-6),p(u,-6),0x68797e,.73,1/6,1.75);
      wall.quad(p(u,5.1),p(v,5.1),p(v,5.1,.76),p(u,5.1,.76),trim,i%2?.94:.85,.22,.125);
      for(let z of [5.1,1.32,-2.28,-5.74]){
        steel.quad(p(u,z),p(v,z),p(v,z,-.15),p(u,z,-.15),iron);
        steel.quad(p(u,z,-.15),p(v,z,-.15),p(v,z-.33,-.15),p(u,z-.33,-.15),shadow);
        steel.quad(p(u,z,-.165),p(v,z,-.165),p(v,z-.34,-.165),p(u,z-.34,-.165),
          i%6===2?0xffe592:0x253338);
      }
    }
    box(0,17.56,0,16.8,.52,10.54,trim,true);
    box(0,17.08,4.8,16.5,.48,.13,shadow);
    railing(0,17.82,5.06,16.8);
    box(0,15.31,4.91,12.5,1.97,.31,shadow);
    panel(0,15.33,5.092,12.14,1.58,0,192,1024,128);
    // Recessed spill gates and copper-capped generating towers.
    for(const side of [-1,1]){
      const X=(x,y,z,w,h,d,col,rough=true,k=1)=>box(side*x,y,z,w,h,d,col,rough,k);
      X(25,8,-.93,30,20,8,concreteColor);
      X(26,18.48,-1,31,1.06,9,trim);
      X(24.4,19.69,-1,20,2.47,6,blue,false);
      panel(side*24.4,19.78,2.03,19.56,1.69,384,384,640,128);
      X(24.4,21.22,-.91,20.8,.62,7,iron,false);
      railing(side*25,19.04,3.41,29);
      for(let i=0;i<3;i++){
        const x=17.8+i*7.3;
        X(x,6.23,3.16,6.1,14,.35,shadow,false);
        for(let k=0;k<7;k++){
          X(x,2.3+k*1.49,3.39,5.52,1.3,.27,k%2?0x445f62:0x4b6768,false);
          X(x,2.77+k*1.49,3.64,5.69,.185,.37,iron,false);
        }
        X(x,13.49,3.51,5.89,.49,.81,trim);
        X(x+3.71,7.9,4.1,1.7,19.7,3.17,trim);
        X(x+3.71,17.53,4.11,2.02,.57,3.7,iron,false);
        for(let k of [-1,1]) X(x+1.17*k,6.81,3.89,.19,11.56,.38,bronze,false);
      }
      X(11.06,10.2,-.17,6.66,23.92,12.2,concreteColor);
      X(11.06,20.05,0,7.04,2.01,12.54,iron,false);
      panel(side*11.06,20.05,6.29,6.62,1.76,384,384,640,128);
      X(11.06,22.32,-.14,7.31,.76,13.1,trim);
      X(11.06,22.87,-.07,6.4,.49,12.34,blue,false);
      X(11.06,23.57,-.31,5.4,.91,10.93,iron,false);
      X(11.06,24.7,-.2,.11,2.47,.15,iron,false);
      X(11.06,26.09,-.2,.21,.37,.19,0xff4626,false);
      X(11.06,15.19,5.99,4.26,6.37,.37,iron,false);
      panel(side*11.06,15.18,6.195,3.68,3.68,side<0?0:192,320,192,192);
      for(let k=0;k<2;k++){
        const x=k?13.52:8.63;
        X(x,8.82,6.47,1.47,19.91,2.52,trim);
        X(x,6.22,7.64,1.73,14.12,1.11,concreteColor);
        X(x,2.19,8.12,2.14,6.31,2.58,trim);
        X(x,2.84,9.51,1.63,3.41,.23,iron,false);
        for(let j=0;j<5;j++)X(x,1.51+j*.65,9.67,1.12,.37,.13,side<0?0x58ffee:0xffb337,false,1.18);
        X(x,11.1,8.31,.45,4.31,.14,blue,false);
        X(x,18.71,6.49,1.8,.36,2.86,iron,false);
      }
      for(let j=0;j<4;j++){
        const z=4.7-3.4*j;
        X(7.66,5.27,z,.25,10.56,.52,shadow,false);
        X(7.47,7.1,z,.27,.54,1.06,iron,false);
        X(7.31,7.05,z,.062,.31,.78,0xffde92,false,1.63);
        X(7.45,3.68,z,.16,3.9,.17,side<0?0x3aecc8:0xffb646,false,1.21);
      }
      X(7.23,1.89,-.54,.19,.24,11.39,iron,false);
      X(7.14,2.17,-.54,.12,.082,11.31,side<0?0x3aecc8:0xffad36,false,1.64);
    }
    // Truss and route boards. No piers interrupt the channel.
    for(let z of [6.64,8.25]){
      for(let y of [10.35,12.25]){
        box(0,y,z,16.65,.28,.31,iron);
        box(0,y+.126,z,16.78,.077,.47,bronze);
      }
      for(let i=0;i<10;i++){
        const x=-8.2+1.64*i;
        beam(x,10.43,x+1.64,12.22,z,.19,bronze);
        beam(x+1.64,10.43,x,12.22,z-.17,.18,iron);
        box(x,11.32,z,.205,2,.19,iron);
      }
    }
    box(0,12.51,7.44,16.8,.17,2.13,shadow);
    railing(0,12.6,8.4,16.54);
    for(let side of [-1,1]){
      const x=3.78*side;
      box(x,10.68,8.61,7.14,2.93,.23,shadow);
      panel(x,10.82,8.74,6.95,2.62,side<0?0:512,0,512,192);
      panel(x,9.36,8.74,7.12,.24,384,320,640,64);
      for(let j of [-1,1]){
        box(x+3.11*j,12.4,8.27,.13,.88,.16,iron);
        box(x+2.62*j,12.21,8.64,.71,.24,.48,iron);
        box(x+2.62*j,12.15,8.92,.58,.115,.11,0xffedab);
      }
      // Repeat the instructions below the high gantry for a low chase camera.
      box(9.34*side,3.29,9.83,4.79,1.93,.15,shadow);
      panel(9.34*side,3.29,9.92,4.72,1.79,side<0?0:512,0,512,192);
      for(let i=0;i<3;i++){
        const z=14.6+i*4.9;
        const xx=river.center(925-z)-X+x;
        for(let j of [-1,1]){
          const x0=xx+j*1.42;
          glow.quad([xx,.112,z-.44],[x0,.112,z+.58],[x0,.112,z-.09],[xx,.112,z-1.12],
            side<0?0x44e5cf:0xffac39,i===0?1:.75);
        }
      }
    }
    // Stepped edge of the safe channel with green stair treads.
    for(let i=0;i<8;i++){
      const z=10.3-1.5*i, y=.16+i*.27, x=river.center(925-z)-X-7.06;
      box(x,y-1.31,z,.93,2.52,1.55,concreteColor,true);
      box(x,y,z+.64,.94,.14,.16,0x50ffcf);
      box(x-.35,y+.51,z+.51,.07,1.06,.07,bronze);
      box(x-.35,y+1.03,z,.10,.085,1.56,rail);
    }
    wall.flush(); steel.flush();
    const faces=panels.flush();
    faces.polygonOffset=true; faces.polygonOffsetFactor=-1; faces.polygonOffsetUnits=-3;
    const lights=glow.flush();
    return function update(s,timeSeconds,zh){
      root.visible=s>=766&&s<=951;
      if(!root.visible)return;
      if(lang!==!!zh){lang=!!zh; signs(ctx,lang); signMap.needsUpdate=true;}
      lights.opacity=.56+.32*sin(timeSeconds*5.3);
    };
  };
})();
