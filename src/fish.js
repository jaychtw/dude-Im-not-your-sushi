// A swimmer is one deformable mesh, including its eyes, gill plates and fins.
// The generated maps and the two levels of geometry are shared across the shoal.
(() => {
  'use strict';
  const T=THREE, {PI,cos,sin,min,max,sqrt,abs,pow}=Math, TAU=2*PI;
  const mix=(a,b,t)=>a+(b-a)*t, clamp=a=>max(0,min(1,a));
  const color=h=>new T.Color(h).convertSRGBToLinear();
  const maps=[], shapes=[];
  // Dorsal to ventral gradients, operculum, fin roots, membranes, edges.
  const paint=[
    ['#6d141a','#c71c25','#fb3729','#ee1920','#b40614','#ed573e','#ffeac3','#184b35','#659c39','#afba78','#88181d','#a42d1e','#f8ac45'],
    ['#1a322f','#40563c','#94742e','#d8982d','#edb448','#f7d688','#fff7d7','#394535','#74632d','#c7b663','#755225','#694a2a','#e5bd67'],
    ['#102d51','#24517d','#6598b5','#bed5fa','#bdcfea','#d0f5fc','#fffffc','#203546','#527893','#9abcca','#2f4b66','#45698a','#c5e8fb'],
    ['#72404f','#a55260','#ee8f8f','#fb8b9b','#f36589','#fee0ba','#fff8da','#4b4042','#a57863','#e7c1a9','#874956','#bf7477','#ffe3b6'],
    ['#324042','#5f787c','#89928a','#807e66','#c3c4ae','#f3e8ca','#fff6df','#2a383f','#7f8a7d','#cec5a1','#465458','#74766c','#dcd7b5']
  ];
  function skin(id){
    if(maps[id])return maps[id];
    const c=document.createElement('canvas'),p=paint[id],g=c.getContext('2d');
    c.width=1024;c.height=512;
    let seed=257+id;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function wash(cols){
      const a=g.createLinearGradient(0,0,0,384);
      for(let j=0;j<cols.length;j++)a.addColorStop(j/(cols.length-1),cols[j]);return a;
    }
    function dot(x,y,rx,ry,fill){
      g.fillStyle=fill;g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fill();
    }
    function ribbon(x0,y0,x1,y1,x2,y2,x3,y3,styles){
      for(const [delta,w,s] of styles){
        g.beginPath();g.moveTo(x0,y0+delta);g.bezierCurveTo(x1,y1+delta,x2,y2+delta,x3,y3+delta);
        g.strokeStyle=s;g.lineWidth=w;g.stroke();
      }
    }
    g.fillStyle='#fff';g.fillRect(0,0,1024,512);
    g.save();g.beginPath();g.rect(0,0,1024,386);g.clip();
    g.fillStyle=wash(p.slice(0,7));g.fillRect(0,0,1024,386);
    g.lineCap='round';
    // Fine underlying banding and irregular flank bars.
    for(let j=0;j<23;j++){
      const x=230+j*35+rand()*15;
      ribbon(x,10,x+50,65,x+5,172,x+10,269,[[0,6+rand()*29,id===0?'#5404112e':'#341e2f15']]);
    }
    for(let j=0;j<46;j++){
      const y=46+rand()*260;
      ribbon(220,y,450,y-17,750,y+10,1024,y+3,[[0,rand()*3+1,rand()>.5?'#ffffff0c':'#15031d0d']]);
    }
    if(id!==4){
      // A repeating iridescent scale stamp, with seeded silver flecks.
      const row=document.createElement('canvas');row.width=48;row.height=28;
      const q=row.getContext('2d');
      for(let j=-1;j<3;j++)for(let i=-1;i<3;i++){
        const x=i*24+(j%2)*12,y=j*14;
        for(const [dx,dy,col,w] of [[0,0,'#1a07176c',2.1],[-1,-1.5,'#ffe8ad90',1.5],[-3,-3.2,'#ffffff8f',1.3]]){
          q.beginPath();q.ellipse(x+dx,y+dy,10,9,-.05,-1.06,1.06);
          q.lineWidth=w;q.strokeStyle=col;q.stroke();
        }
      }
      g.save();g.scale(.57,.57);g.globalAlpha=.70;g.fillStyle=g.createPattern(row,'repeat');g.fillRect(0,0,1900,680);g.restore();
      for(let j=0;j<940;j++){
        const x=200+rand()*850,y=rand()*268;
        dot(x,y,rand()*2.1+.6,rand()*1.4+.6,rand()>.45?'#ffffff61':'#270e1c58');
      }
      if(id!==0)for(let j=0;j<[0,383,115,173][id];j++){
        const x=160+rand()*890,y=rand()**1.5*[0,191,147,135][id],r=2+rand()*(id===3?5:3);
        dot(x,y,r,r*.87,'#031627db');
        if(j%2)dot(x+.7,y+r*.8,r*.7,.85,'#ffe9aa87');
      }
    }
    ribbon(242,205,446,185,649,201,1025,192,[[0,10,'#0d0d2530'],[-2,2,'#26122397'],[1.5,2.5,'#fff8c77c']]);
    // The cheek shield reflects the riverbed on its rolled lip.
    g.save();
    g.beginPath();g.moveTo(0,-2);g.lineTo(202,-2);
    g.bezierCurveTo(239,51,294,175,259,238);g.bezierCurveTo(242,290,188,319,179,387);
    g.lineTo(-5,387);g.closePath();
    g.fillStyle=wash([p[7],p[7],p[8],p[9],p[6]]);g.fill();
    g.lineWidth=13;g.strokeStyle='#33101f6e';g.stroke();
    g.lineWidth=3;g.strokeStyle='#281c18';g.stroke();g.clip();
    for(let j=0;j<230;j++){
      const x=rand()*282,y=rand()*280;
      dot(x,y,rand()*2+.3,rand()*.9+.5,rand()<.5?'#16192133':'#fbffc452');
    }
    ribbon(216,55,264,116,310,251,197,289,[[0,9,'#ffe6aeb0'],[-2,2,'#fcf4c4d0']]);
    ribbon(150,105,185,119,188,195,245,205,[[0,6,'#57413360'],[3,3,'#fffeda67']]);
    ribbon(151,128,212,228,146,241,233,268,[[0,12,'#1e121b25'],[0,2,'#10131187'],[4,2,'#fffdcf94']]);
    ribbon(165,78,206,103,232,140,244,178,[[3,10,'#fff4ab40'],[0,3,'#fffeca70']]);
    if(id!==4)ribbon(0,228,47,236,118,229,154,195,[[0,13,'#39251280'],[-2,5,'#100e18'],[7,4,'#ffffc8ce']]);
    // Silvered chin and a dark socket under the brow.
    const eyeX=1024*(id===4 ? .155:.122),eyeY=id===4?151:136;
    const socket=g.createRadialGradient(eyeX,eyeY,12,eyeX,eyeY,46);
    socket.addColorStop(0,'#171217da');socket.addColorStop(.55,'#39231176');socket.addColorStop(1,'#38221600');
    dot(eyeX,eyeY,50,50,socket);
    ribbon(eyeX-37,109,eyeX-16,76,eyeX+23,85,eyeX+40,108,[[0,5,'#ffdc9370'],[3,2,'#ffeebb9a']]);
    ribbon(0,269,56,317,123,293,175,234,[[11,28,'#6a828f8c'],[0,4,'#f7ffedd2']]);
    dot(51,121,6,4,'#251d14ad');dot(51,126,5,1.2,'#ffe7ad');
    g.restore();
    // Broken metallic shoulders and deep, layered colour across the back.
    const shine=g.createLinearGradient(0,0,0,176);
    shine.addColorStop(0,'#09183460');shine.addColorStop(.33,'#11173234');shine.addColorStop(.73,'#bbf9ff1b');shine.addColorStop(1,'#ff882200');
    g.fillStyle=shine;g.fillRect(0,0,1024,176);
    if(id===0){
      const moss=g.createLinearGradient(0,0,310,138);
      moss.addColorStop(0,'#1d5828bd');moss.addColorStop(.42,'#26824467');moss.addColorStop(1,'#39582900');
      g.fillStyle=moss;g.fillRect(0,0,305,145);
    }
    // A golden glint at the shoulder; subtle flecks carry to the chase angle.
    for(let j=0;j<111;j++){
      const x=rand()*1024,y=rand()*118;
      dot(x,y,1+rand()*2.2,rand()*1.5+.5,rand()>.50?'#ffebaf76':'#12253a72');
    }
    const finWash=g.createLinearGradient(928,0,1024,0);finWash.addColorStop(0,p[10]+'00');finWash.addColorStop(1,p[10]+'ff');
    g.fillStyle=finWash;g.fillRect(928,0,96,386);g.restore();
    // Ray membranes share a fine synthetic pleat map.
    g.fillStyle='#e9e8e3';g.fillRect(0,392,1024,68);
    for(let j=0;j<=46;j++){
      const x=j*1024/46;
      g.fillStyle='#5b332879';g.fillRect(x,392,5,68);g.fillStyle='#fff';g.fillRect(x+6,392,4,68);
      g.fillStyle='#4538383a';g.fillRect(x+13,392,1.7,68);
    }
    if(id===1||id===3)for(let j=0;j<39;j++)dot(rand()*1024,397+rand()*56,rand()*6+3,2+rand()*1.5,'#001521be');
    const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;map.anisotropy=4;
    return maps[id]=map;
  }

  // Cross sections from snout to caudal peduncle in hundredths of a world unit.
  const stations=[0,.008,.025,.055,.095,.14,.21,.30,.40,.50,.60,.70,.80,.88,.96,1];
  const models=[
    [[6,10,13,14,15,17,20,27,34,35,29,20,14,10,10,11],
     [2,-4,-7,-10,-14,-19,-23,-25,-27,-25,-22,-17,-12,-9,-8,-8],
     [1,3,6,8,11,14,16,18,19,18,16,13,9,6,4,3]],
    [[3,6,9,12,16,19,23,27,30,31,27,20,14,11,11,12],
     [1,-5,-9,-11,-15,-18,-22,-25,-27,-28,-24,-19,-14,-11,-10,-10],
     [1,4,7,10,14,16,18,21,22,21,19,15,11,8,5,3]],
    [[2,5,8,10,12,15,18,21,23,22,19,15,11,8,8,9],
     [0,-3,-6,-9,-12,-15,-18,-20,-21,-21,-18,-14,-10,-7,-7,-7],
     [1,3,5,8,11,13,14,16,17,16,14,11,8,6,4,3]],
    [[5,8,11,12,13,15,18,26,36,39,32,21,15,10,10,11],
     [3,-3,-6,-10,-13,-17,-22,-25,-27,-27,-24,-20,-14,-9,-9,-9],
     [1,3,5,8,10,12,15,17,18,18,17,14,10,7,4,3]],
    [[-1,1,2,4,7,11,15,19,21,20,17,14,10,8,8,9],
     [-2,-4,-5,-7,-9,-11,-14,-16,-16,-15,-14,-11,-8,-6,-4,0],
     [1,4,7,10,12,14,16,18,18,17,15,12,8,6,4,2]]
  ];
  function section(values,x){
    x=clamp(x);
    let k=1;
    while(stations[k]<x)k++;
    const a=max(0,k-2),b=min(k+1,15),d=stations[k]-stations[k-1],t=(x-stations[k-1])/d;
    const m=(values[k]-values[a])*d/(stations[k]-stations[a]);
    const n=(values[b]-values[k-1])*d/(stations[b]-stations[k-1]);
    return .01*(mix(values[k-1],values[k],t*t*(3-2*t))+t*(1-t)*(m*(1-t)-n*t));
  }

  function build(id,hero){
    const pos=[],rgb=[],uv=[],idx=[],flex=[],stitch=[];
    const white=color(0xffffff),p=paint[id], ancient=id===4;
    const [upper,lower,width]=models[id],size=[1,1.09,.96,.94,1.12][id];
    const top=u=>section(upper,u),bottom=u=>section(lower,u),wide=u=>section(width,u),along=u=>u*2.15-1.30;
    const V=(x,y,z)=>new T.Vector3(x,y,z);
    const flank=(u,a,s=1)=>V(s*wide(u)*sin(a),mix(bottom(u),top(u),.5+.5*cos(a)),along(u));
    // Emit in parametric strips and coalesce into one indexed buffer. The fifth
    // returned value selects fin or jaw movement, leaving the spine continuous.
    function strip(n,m,surface){
      const base=pos.length/3;
      for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
        const [pt,c=white,q=.5,w=.043,f=0]=surface(i/n,j/m);
        pos.push(pt.x*size*1.158,pt.y*size*1.048,pt.z*size);
        rgb.push(c.r,c.g,c.b);uv.push(q,w);flex.push(f);
        if(i&&j){
          let a=base+i+(n+1)*j;
          idx.push(a-n-2,a-n-1,a,a,a-1,a-n-2);
        }
      }
      return base;
    }
    function ell(pt,rx,ry,rz,c,yaw=0,n=hero?14:8,m=hero?8:4){
      strip(n,m,(u,v)=>{
        const t=u*TAU,b=(v-.5)*PI,x=rx*sin(t)*cos(b),y=ry*sin(b),z=rz*cos(t)*cos(b);
        return [pt.clone().add(V(x*cos(yaw)+z*sin(yaw),y,z*cos(yaw)-x*sin(yaw))),c];
      });
    }
    function ridge(n,fn,shade,sides=hero?6:4){
      strip(n,sides,(u,v)=>{
        const [point,r]=fn(u),t=fn(u+.0005)[0].sub(fn(u-.0005)[0]).normalize();
        const x=t.clone().cross(abs(t.x)>.9?V(0,1,0):V(1,0,0)).normalize(),y=t.clone().cross(x);
        return [point.addScaledVector(x,r*cos(TAU*v)).addScaledVector(y,r*sin(TAU*v)),shade];
      });
    }

    const steps=hero?56:26,slices=hero?18:8,split=.59*PI;
    const gap=ancient?0:id===2 ? .033:.059;
    function jaw(u,a,low){
      const pt=flank(u,a);
      const tip=clamp(1-u/.143);
      if(u>.945){
        const end=clamp((u-.945)/.055);
        pt.z+=.078*end*(1-.85*abs(cos(a)));
        pt.x*=1-.78*end*end;
      }
      if(!ancient){
        if(low){
          pt.y-=gap*(1-cos(tip*PI))*.5;
          pt.z+=.016*tip;
          pt.x*=1-.24*tip;
        }else{
          pt.y+=.031*tip*sin(tip*PI)-.022*tip**7;
        }
      }
      return pt;
    }
    for(let k=0;k<2;k++){
      const base=strip(steps,slices,(t,b)=>{
        const u=t*(.36+.64*t),a=k?mix(split,TAU-split,b):mix(-split,split,b);
        const pt=jaw(u,a,k),lat=abs(a>PI?a-TAU:a)/PI;
        return [pt,white,.001+u*.998,1-(1+381*lat)/512,k?-clamp(1-u/.14):0];
      });
      if(k){
        for(let i=0;i<=steps;i++)if(i/steps*(.36+.64*i/steps)>.143||ancient){
          stitch.push([i,base+i+(steps+1)*slices],[i+(steps+1)*slices,base+i]);
        }
      }
      // Tapered ends of snout and tail socket.
      for(let u of [0,1])strip(1,hero?12:6,(t,b)=>{
        const a=k?mix(split,TAU-split,b):mix(-split,split,b);
        const pt=jaw(u,a,k);pt.x*=t;return [pt,color(u?p[10]:k?p[9]:p[7]),.5,.043,k&&!u?-1:0];
      });
    }
    if(!ancient)for(let k of [0,1]){
      strip(hero?12:6,2,(t,b)=>{
        const pt=jaw(t*.144,split,k);
        pt.x*=(2*b-1);return [pt,color(k?'#6b2d2a':'#2e0a13'),.5,.043,-k*(1-t)];
      });
    }
    for(const s of [-1,1]){
      // Recessed amber iris, pupil, domed corneal reflection and tear duct.
      const ex=ancient ? .155:.122,eye=flank(ex,PI*(ancient ? .39:.36),s),radius=ancient ? .034:.048;
      const a=.26*s,layer=(d,up,z)=>eye.clone().add(V(s*d*cos(a)+z*sin(a),up,z*cos(a)-d*sin(.26)));
      const lens=(depth,r,thick,c,n,m)=>ell(layer(depth*radius,0,0),thick*radius,r*radius,r*radius,color(c),a,n,m);
      lens(-.09,1.23,.38,'#25231a');
      lens(.08,1.06,.33,ancient?'#d3b477':'#fff0a2');
      if(hero)lens(.20,.85,.30,'#b47822');
      lens(.34,.68,.30,'#060d16');
      if(hero)ell(layer(.62*radius,.31*radius,-.25*radius),.12*radius,.213*radius,.211*radius,color('#ffffff').multiplyScalar(2.2),a,8,5);
      if(hero)ell(layer(.57*radius,-.14*radius,.39*radius),.06*radius,.093*radius,.099*radius,color('#a1ddef'),a,6,4);
      if(hero){
        const gill=(t,offset=0)=>flank(.214+.052*sin(t*PI)-.011*t+offset,(.168+t*.58)*PI,s);
        ridge(17,t=>[gill(t,.005),.002+.006*sin(PI*t)],color('#392823'));
        ridge(17,t=>[gill(t,-.001),.002+.009*sin(PI*t)],color(p[9]));
      }
      if(hero&&!ancient){
        ridge(12,t=>[jaw(.142*t,split*s,0),(.008+.007*sin(PI*t))*(1-t*t)],color(p[7]));
      }
    }

    const root=color(p[10]),web=color(p[11]),edge=color(p[12]);
    // Fins are swept rays. Each one has a gently cupped face, a reinforced
    // leading edge and the slight scallop of rays at its trailing edge.
    function fin(start,end,rays,paired=0,bright=1){
      strip(hero?24:10,hero?8:4,(u,v)=>{
        const a=start(u),b=end(u);
        const f=sin(PI*v),r=cos(TAU*(rays*u+.5));
        const pt=a.clone().lerp(b,v*(1+.013*pow(v,4)*r));
        pt.x+=paired?paired*f*.039:f*.005*r;
        pt.y+=paired?f*.022:0;
        const tint=root.clone().lerp(web,sqrt(v));
        tint.lerp(edge,.16*sin(v*2.9)+.57*pow(1-u,18)+.51*pow(v,12)).multiplyScalar(bright*(.98+.06*r));
        return [pt,tint,.06+u*rays/46,1-(397+58*v)/512,paired?v:0];
      });
      // Thick load-bearing rays keep the tail readable at a grazing angle.
      if(!paired&&(hero||rays===18))for(const u of (rays===18?[0,1]:[0])){
        const a=start(u),b=end(u);
        ridge(hero?8:4,t=>{
          const pt=a.clone().lerp(b,t*(1-.013*t*t*t*t));
          pt.x-=.005*sin(t*PI);
          return [pt,(rays===18 ? .017:.013)*(1-clamp(t)*.86)];
        },web.clone().lerp(edge,u===0 ? .31:.12));
      }
    }
    // Forked salmon tail and the long, heterocercal sturgeon tail.
    fin(u=>V(0,mix(top(.947),bottom(.947),u),along(.947)),
      u=>{
        const h=1-2*u,rounded=pow(abs(h),9);
        return V(.035*cos(u*PI),ancient ? .025+.287*h+.058*h*h:.01+.317*h-.025*rounded*h,
          ancient?1.068+.177*h*h+.137*h:1.21+.132*h*h+.01*h-.049*rounded);
      },18);
    function vertical(x0,x1,xTop,y,xEnd,dir=1,shade=1){
      const border=dir===1?top:bottom;
      fin(u=>{const x=mix(x0,x1,u);return V(0,border(x)-.025*dir,along(x));},
        u=>V(0,mix(y,border(xEnd)+.014*dir,pow(u,.92))-.026*dir*pow(1-u,16),along(mix(xTop,xEnd,u))-.025*sin(PI*u)-.04*pow(1-u,8)),11,0,shade);
    }
    vertical(ancient ? .644:.395,ancient ? .782:.563,ancient ? .755:.479,
      ancient ? .325:top(.46)+.182,ancient ? .867:.631);
    vertical(.646,.767,.727,bottom(.71)-.139,.796,-1);
    if(!ancient)vertical(.768,.809,.81,top(.79)+.064,.849,1,.8);
    for(const s of [-1,1]){
      const x0=ancient ? .298:.267;
      fin(u=>flank(x0+.057*u,PI*(.615+.12*u),s),
        u=>V(s*((ancient ? .453:.37)-u*.15+.023*sin(PI*u)),-.257-.056*sin(PI*u)+u*.065,along(x0+.155+.054*u+.037*sin(PI*u))),
        12,s,.94);
      fin(u=>flank(.502+.061*u,PI*(.776+u*.102),s),
        u=>V(s*(.225-.110*u),bottom(.57)-.086+u*.082,along(.58+.056*u+.026*sin(PI*u))),9,s);
    }
    if(ancient){
      // Five rows of chalk-colored, swept bony scutes, from gill to tail.
      const bone=color('#bcbaa4'),shade=color('#474c3f');
      for(const a of (hero?[0,.43,-.43,.775,-.775]:[0,.43,-.43])){
        const n=a===0?11:abs(a)<.5?21:12;
        for(let j=0;j<n;j++){
          const t=j/n,u=.248+t*(a===0 ? .416:.68),at=PI*a;
          const len=a===0 ? .042:.029,ht=(a===0 ? .071:abs(a)<.5 ? .05:.021)*(1-t*.36);
          strip(hero?4:2,hero?6:2,(z,b)=>{
            const angle=at+.284*(b-.5),peak=(1-abs(2*b-1))*pow(sin(z*PI),1.15),r=ht*peak;
            const pt=flank(u+len*z,angle);
            pt.x+=(r+.002)*sin(at);pt.y+=(r+.002)*cos(at);pt.z+=r*.76;
            return [pt,shade.clone().lerp(bone,min(1,peak*2.15+.13))];
          });
        }
      }
      for(let i of [-1.5,-.5,.5,1.5]){
        ridge(hero?10:5,t=>[V(i*(.041+.026*t),-.069-.137*t,along(.073+.01*i*i)+.083*t*t),.008*(1-.8*t)],bone);
      }
      ell(V(0,-.115,along(.144)),.062,.012,.043,color('#262427'));
    }
    const g=new T.BufferGeometry();
    for(const [name,values,n] of [['position',pos,3],['color',rgb,3],['uv',uv,2],['finFlex',flex,1]])
      g.setAttribute(name,new T.Float32BufferAttribute(values,n));
    g.setIndex(idx);g.computeVertexNormals();
    const normal=g.attributes.normal;
    for(const [a,b] of stitch){
      const n=V().fromBufferAttribute(normal,a).add(V().fromBufferAttribute(normal,b)).normalize();
      normal.setXYZ(a,n.x,n.y,n.z);normal.setXYZ(b,n.x,n.y,n.z);
    }
    g.computeBoundingSphere();g.boundingSphere.radius+=.28;
    return g;
  }

  // A travelling lateral wave widens through the peduncle and drives the tail.
  // Correct normals with the deformation gradient so the highlights swim too.
  function swimmingShader(shader,stroke,clock){
    shader.uniforms.stroke={value:stroke};
    shader.uniforms.fishClock=clock;
    shader.vertexShader=`
      uniform vec4 stroke;
      uniform float fishClock;
      attribute float finFlex;
      varying vec3 vSkin;
    `+shader.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      float t = max(0., (position.z+1.30)*.3846);
      float a = stroke.x - t * 5.76;
      float b = stroke.x - t * 3.0;
      float amp = (0.14 + 0.26 * stroke.y) * (1.-.24*stroke.w);
      float bend = -.45 * stroke.z;
      float side = (amp * sin(a)+bend) * t*t;
      float slope = .3846 * (2.*t*(amp*sin(a)+bend)-t*t*amp*5.76*cos(a));
      float lift = -.18*stroke.w*t*t+.026*t*sin(b);
      float flutter = sin(1.25 * stroke.x + position.z * 5.0);
      objectNormal.z -= slope*objectNormal.x-.14*stroke.w*t*objectNormal.y;
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vSkin = position;
      transformed.x += side + .025*max(0.,finFlex)*flutter*sign(position.x);
      transformed.y += lift + .067*max(0.,finFlex)*flutter + .010*min(0.,finFlex)*sin(fishClock*4.);
      transformed.z -= .75*position.x*slope + .32*side*side + .037*stroke.y*t*t;
    `);
    shader.fragmentShader=`
      uniform float fishClock;
      varying vec3 vSkin;
    `+shader.fragmentShader.replace('#include <tonemapping_fragment>',`
      float edge = 1.-saturate(dot(normal,normalize(vViewPosition)));
      float pearl = edge*edge*(.35+.65*edge);
      vec3 caustic = vSkin*vec3(6.,8.,5.);
      float light = sin(caustic.x+caustic.z+fishClock)+sin(caustic.y+1.86*caustic.z-fishClock*.86);
      float glint = smoothstep(1.54,1.98,abs(light));
      gl_FragColor.rgb *= .765;
      gl_FragColor.rgb += vec3(.32,.64,.79)*pearl*.40 + diffuseColor.rgb*(.09+.15*glint);
      gl_FragColor.rgb += vec3(.105,.135,.124)*glint*max(.0,vSkin.y*2.3);
      #include <tonemapping_fragment>
    `);
  }

  window.makeFish=function makeFish(id,hero=true){
    const group=new T.Group(), key=id+(hero?5:0), stroke=new T.Vector4(),clock={value:0};
    const mat=new T.MeshStandardMaterial({
      map:skin(id),metalness:id===2 ? .21:.08,roughness:id===4 ? .38:.304,
      vertexColors:true,side:T.DoubleSide,envMapIntensity:.74
    });
    mat.onBeforeCompile=shader=>swimmingShader(shader,stroke,clock);
    const mesh=new T.Mesh(shapes[key]||(shapes[key]=build(id,hero)),mat);
    group.add(mesh);group.name=['Sockeye','Chinook','Coho','Pink','White sturgeon'][id];
    let last,phase=id*1.847;
    group.userData.swim=(timeSeconds,effort=0,turn=0,airborne=0)=>{
      const dt=last===undefined||timeSeconds<last?0:timeSeconds-last;
      phase=(phase+dt*(3.45+11*effort)*(id===4 ? .77:1))%(TAU*4);
      last=timeSeconds;
      stroke.set(phase,effort,turn,airborne);
      clock.value=timeSeconds;
    };
    group.userData.swim(0);
    return group;
  };
})();
