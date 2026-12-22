(function(){
'use strict';
const T=THREE,R=River,{PI,sin,cos,abs,max,min}=Math;
const clamp=(n,a=0,b=1)=>max(a,min(b,n)),slope=s=>(R.center(s+1)-R.center(s-1))*.5;
function light(scene,menu){
  const sun=new T.DirectionalLight(0xffe6bc,menu?1.25:1.58);
  sun.position.set(-.43,.64,-.67);
  const fill=new T.DirectionalLight(0xf1fbff,menu?.49:.56);fill.position.set(.27,.2,.94);
  const hemi=new T.HemisphereLight(0xc8edff,0x326278,menu?.86:1.04);
  scene.add(sun,hemi,fill);
}
function texture(w,h,draw){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;draw(cv.getContext('2d'),w,h);
  const t=new T.CanvasTexture(cv);t.minFilter=T.LinearFilter;t.generateMipmaps=false;t.encoding=T.sRGBEncoding;t.anisotropy=2;return t;
}
function gates(scene){
  const signs=[];
  const root=new T.Group();scene.add(root);
  const wood=new T.MeshStandardMaterial({color:0x512314,roughness:.83}),twine=new T.MeshStandardMaterial({color:0xc18a4f});
  function beam(g,x,y,z,a,b,d,m,angle=0){
    const r=new T.Mesh(new T.BoxGeometry(a,b,d),m);r.position.set(x,y,z);r.rotation.z=angle;g.add(r);
  }
  for(let i=0;i<=6;i++){
    const s=R.zones[i]+(i===0?24:i===3?36:0);
    const g=new T.Group(),end=i===6;
    g.position.set(R.center(s),R.level(s),-s);g.rotation.y=-Math.atan(slope(s));root.add(g);
    const [x,y,l]=end?[0,6.25,9]:[i%2? -6.65:6.65,3.1,4.40];
    if(end){
      for(const side of [-1,1]){
        beam(g,side*7,3,0,.45,8,.45,wood);
        beam(g,side*7,4.93,0,.52,.38,.52,twine);
      }
      beam(g,0,y,0,15,.48,.42,wood);
    }else for(let j of [-1,1])beam(g,x+j*1.55,1.4,0,.2,5.3,.28,wood,.02*j);
    const sign=new T.Mesh(new T.PlaneGeometry(l,l*.28,8,2),new T.MeshBasicMaterial({transparent:true,alphaTest:.4}));
    sign.position.set(x,y,.29);sign.rotation.z=end?0:-.045;g.add(sign);
    const maps=[0,1].map(lang=>texture(768,214,(c,w,h)=>{
      const grad=c.createLinearGradient(0,0,0,h);
      grad.addColorStop(0,'#b17e4a');grad.addColorStop(.6,'#67411c');grad.addColorStop(1,'#3f210e');
      c.fillStyle=grad;c.beginPath();c.roundRect(0,0,w,h,22);c.fill();
      for(let k=0;k<100;k++){
        c.strokeStyle=k%2?'#2f170724':'#efb46c27';c.lineWidth=3;c.beginPath();
        for(let u=0;u<=w;u+=8)c.lineTo(u,k*2.2+4*sin(k*.2+u*.028));c.stroke();
      }
      c.lineWidth=6;c.strokeStyle='#edbe77';c.beginPath();c.roundRect(11,10,w-22,h-20,14);c.stroke();
      c.textAlign='center';c.textBaseline='middle';c.font='800 102px Barlow,"PingFang TC",sans-serif';
      c.fillStyle='#fff0bf';c.shadowColor='#220d05';c.shadowBlur=6;c.shadowOffsetY=6;
      c.fillText(window.zoneNames[i][lang],384,101,640);
      for(let a of [37,731])for(let b of [35,179]){c.fillStyle='#ca9c61';c.beginPath();c.arc(a,b,9,0,PI*2);c.fill();}
    }));
    signs.push({s,g,sign,maps});
  }
  const pool=new T.Mesh(new T.RingGeometry(4.5,5.2,88),new T.MeshBasicMaterial({color:0xffed87,side:T.DoubleSide,transparent:true,opacity:.88,blending:T.AdditiveBlending,depthWrite:false}));
  pool.rotation.x=-PI/2;pool.position.set(R.center(1204),R.level(1204)+.07,-1204);pool.renderOrder=4;scene.add(pool);
  // Small, softly feathered sunlit spray at the crest of each waterfall.
  const sprayTex=texture(128,128,c=>{let g=c.createRadialGradient(64,64,1,64,64,64);g.addColorStop(0,'#efffff');g.addColorStop(1,'#b3eaff00');c.fillStyle=g;c.fillRect(0,0,128,128);});
  const fogMat=new T.SpriteMaterial({map:sprayTex,opacity:.19,depthWrite:false});
  const puffs=[];
  for(let f of R.falls){
    for(let i=0;i<22;i++){
      let a=new T.Sprite(fogMat);
      a.scale.set(2.6+i%3,1.75+i%4*.38,1);a.renderOrder=5;scene.add(a);
      puffs.push({a,f,i});
    }
  }
  return function(s,t,zh){
    for(let o of signs){
      // Retract a bank sign as the camera draws level with it.
      const d=o.s-s;
      o.g.visible=d>-1&&d<85;
      o.g.scale.setScalar(o.s===1200?1:clamp((d+1)/5));
      o.sign.material.map=o.maps[+zh];
    }
    for(let {a,f,i} of puffs){
      a.visible=f.s>s-9&&f.s<s+68;
      if(!a.visible)continue;
      const age=(i*.363+t*.89)%1;
      a.position.set(R.center(f.s)-7.6+i*.72+.43*sin(t*2+i),R.level(f.s-1)+.08+age*age*1.5,-f.s+.65+1.7*age);
      a.scale.y=1.7+age*1.9;
    }
  };
}
function drops(scene){
  const size=1800,xyz=new Float32Array(size*3),props=new Float32Array(size*2);
  const g=new T.BufferGeometry(),p=new T.BufferAttribute(xyz,3),meta=new T.BufferAttribute(props,2);g.setAttribute('position',p);g.setAttribute('meta',meta);
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{pixel:{value:500}},vertexShader:`
    attribute vec2 meta; uniform float pixel; varying float opacity;
    void main(){vec4 pt=modelViewMatrix*vec4(position,1.);opacity=meta.y;
     gl_Position=projectionMatrix*pt;gl_PointSize=clamp(meta.x*pixel/max(1.,-pt.z),1.,60.);}`,
    fragmentShader:`
    varying float opacity;
    void main(){
      vec2 q=gl_PointCoord-.5;
      float r=length(q); if(r>.5)discard;
      float light=pow(max(0.,1.-length(q+vec2(.14,.25))*3.),3.);
      gl_FragColor=vec4(mix(vec3(.59,.88,.96),vec3(1.),.48+light),opacity*(.61+.32*light+.35*smoothstep(.28,.49,r))*(1.-smoothstep(.38,.50,r)));
    }`});
  const pts=new T.Points(g,m);pts.frustumCulled=false;pts.renderOrder=7;scene.add(pts);
  let particles=[],k=0,seed=7432;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function push(x,y,z,width,a){
    if(k>=size)return;
    p.setXYZ(k,x,y,z);meta.setXY(k,width,a);k++;
  }
  function burst(f,n){
    for(let i=0;i<n;i++){
      let a=rng()*6.28,amp=rng()*4.3;
      particles.push({x:R.center(f.s)+f.x+cos(a)*.3,y:R.level(f.s)+.19,z:-f.s+sin(a)*1.15,vx:cos(a)*amp,vy:1+rng()*6,vz:sin(a)*amp-f.v*.32,age:0,w:.02+rng()*.12});
    }
  }
  function update(race,t,dt,h){
    const s=race.player.s;
    k=0;m.uniforms.pixel.value=h;
    for(let j=particles.length-1;j>=0;j--){
      const a=particles[j];a.age+=dt;
      if(a.age>.74){particles.splice(j,1);continue;}
      a.x+=a.vx*dt;a.y+=a.vy*dt;a.z+=a.vz*dt;a.vy-=19*dt;
      push(a.x,a.y,a.z,a.w,1-a.age*1.34);
    }
    for(let f of race.racers){
      if(f.s<s-4||f.s>s+40||abs(f.y)>.45)continue;
      const p=f.index?68:144,fast=clamp(f.v/13,.14,1.25);
      for(let i=0;i<p;i++){
        const a=(t*2.37+i*.32472)%1,b=i%2?1:-1;
        const x=f.x+R.center(f.s)+b*(.18+a*(.7+.48*sin(i*76)))-a*f.vx*.19;
        const y=R.level(f.s)+.018+fast*(a-a*a)*(.08+2.18*(.5+.5*cos(i*27.3)));
        push(x,y,-f.s+a*3.65+.62*cos(i*152)-.46,.014+.078*(.5+.5*sin(i*63)),(.98-a*.96)*fast);
      }
    }
    for(let f of R.falls)if(f.s>s-6&&f.s<s+65){
      for(let i=0;i<530;i++){
        const a=(i*.27143+1.1*t)%1;
        push(R.center(f.s)+8*sin(i*47.9)+a*.44,R.level(f.s-1)+.06+(a-a*a)*(3+2.8*sin(i*164)),-f.s+.45+a*(1.6+cos(i)),.04+.065*(1+cos(i*5)),1-a);
      }
    }
    for(let o of race.hazards){
      if(o.type!=='eddy'||o.used||o.s<s-4||o.s>s+70)continue;
      for(let i=0;i<60;i++){
        let a=i*24+t*2.25,q=(i*.372+t*.89)%1;
        push(R.center(o.s)+o.x+cos(a)*(1.46-q*.45),R.level(o.s)+q*.84,-o.s+sin(a)*(1.46-q*.45),.04+.03*sin(i),1-q);
      }
    }
    if(s>1120){
      for(let i=0;i<200;i++){
        const k=i*16.824+t*.58,a=(i*.736+t*.48)%1,rad=4.68+.38*sin(i*.38)+a*.52;
        push(R.center(1204)+sin(k)*rad,R.level(1204)+a*(1.4+1.2*sin(i*.21)),-1204+cos(k)*rad,.07+.052*cos(i),.92*(1-a));
      }
    }
    p.needsUpdate=meta.needsUpdate=true;g.setDrawRange(0,k);
  }
  return {update,burst,reset(){particles=[];}};
}
window.makeView=function(renderer,skyImage){
  const menu=new T.Scene(),sideCam=new T.OrthographicCamera(-1,1,1,-1,.05,80);
  light(menu,true);sideCam.position.z=10;
  const models=R.stats.map((_,id)=>{let m=makeFish(id);menu.add(m);return m;});
  function preview(state,w,h,layout){
    renderer.setClearColor(0,0);renderer.clear();
    const a=w/h;
    sideCam.left=-5*a;sideCam.right=5*a;sideCam.updateProjectionMatrix();
    sideCam.top=5;sideCam.bottom=-5;sideCam.updateProjectionMatrix();
    const t=state.calm?0:state.t;
    for(let {id,x,y,width,face,main} of layout){
      const m=models[id];
      m.scale.setScalar(width/h*10/[2.60,2.84,2.50,2.45,3][id]);
      m.position.set((x-w*.5)/h*10,(h*.5-y)/h*10+.046*sin(t*1.7+id*4),main?1:0);
      m.rotation.set(.09,-face*1.49+sin(.91*t+id)*.11+(main?state.turn:0),face*.018*sin(t+id),'YXZ');
      m.userData.swim(t,.12,.05*sin(t),0);
    }
    renderer.render(menu,sideCam);
  }
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(54,1,.075,480);
  light(scene,false);
  scene.fog=new T.Fog(0xecdcbf,36,132);
  let water,banks,obstacles,dam,updateGates,splash,sky;
  const pack=[],modelsById=new Map();
  function build(race){
    const skyMap=new T.Texture(skyImage);skyMap.encoding=T.sRGBEncoding;skyMap.minFilter=T.LinearFilter;skyMap.generateMipmaps=false;skyMap.needsUpdate=true;
    sky=new T.Mesh(new T.PlaneGeometry(668,278,96,52),new T.MeshBasicMaterial({map:skyMap,fog:false,depthWrite:false}));sky.renderOrder=-30;scene.add(sky);
    banks=window.makeBanks(scene);
    obstacles=window.makeHazards(scene,race);
    dam=window.makeDam(scene);updateGates=gates(scene);
    splash=drops(scene);
    water=makeCurrent(scene,renderer);
  }
  let viewLevel=null,lookX=0,bank=0,zoom=0;
  function reset(race){
    if(!water)build(race);
    viewLevel=null;splash.reset();bank=zoom=0;
    pack.forEach(p=>scene.remove(p));pack.length=0;
    race.racers.forEach(({id,index})=>{
      const key=id+'_'+index;
      if(!modelsById.has(key))modelsById.set(key,makeFish(id,!index));
      let m=modelsById.get(key);pack.push(m);scene.add(m);
    });
  }
  function draw(state,w,h,dt,quality=1){
    const {race,calm,zh}=state,p=race.player,s=p.s;
    const t=race.time+(3-(state.count||0)),aspect=w/h,portrait=aspect<1;
    banks(s,t);obstacles(t,race);dam(s,t,zh);updateGates(s,t,zh);
    for(let f of race.racers){
      const m=pack[f.index];
      m.visible=f.s>s-2.55&&f.s<s+94;
      if(!m.visible)continue;
      const turn=clamp(f.vx/10,-1,1);
      const yaw=-Math.atan(slope(f.s))-.52*turn-.085-(f.air?.47:0)*Math.sin(Math.min(1,Math.max(0,f.y/2))*1.57);
      const pitch=f.air?Math.atan2(f.dy,f.v)*.9:f.caught?.55+sin(t*26)*.21:f.dive?-.11:.04+.032*sin(t*3+f.index);
      const roll=.31*turn+.08*sin(t*7+f.id);
      m.rotation.set(pitch,yaw,roll,'YXZ');
      m.position.set(R.center(f.s)+f.x,R.level(f.s)+f.y+.085+.032*sin(t*5+f.index),-f.s);
      m.scale.setScalar(f.index?1.04:1.18);
      m.userData.swim(t,f.caught?1:clamp(.16+.044*f.v+f.charge*.19),turn,f.air?1:0);
    }
    const ease=1-Math.exp(-dt*9),first=viewLevel==null;
    let level=0;
    for(let f of R.falls){
      let k=clamp((s-f.s+6)/10);level+=f.height*k*k*(3-2*k);
    }
    level+=max(0,p.y)*.57;
    const turn=slope(s+5);
    const fovBoost=calm?0:p.boost>0?4:p.charge>0?-2:0;
    zoom+=(fovBoost-zoom)*ease;
    cam.fov=(portrait?70:52)+zoom+(aspect<.65?6:0);
    cam.aspect=aspect;cam.updateProjectionMatrix();
    const offset=portrait?.46:1.34;
    const dist=portrait?6.2:5.64;
    const dx=clamp(-p.x*.19+offset,-1.1,1.45);
    const desiredX=R.center(s-dist)+clamp(p.x+dx,-6.16,6.16);
    viewLevel=first?level:viewLevel+(level-viewLevel)*ease;
    lookX=first?desiredX:lookX+(desiredX-lookX)*(1-Math.exp(-dt*16));
    const shake=calm?0:max(0,p.hit-.26);
    const lift=portrait?3.48:2.69;
    cam.position.set(lookX+sin(t*36)*shake*.25,viewLevel+lift+shake*.24*cos(t*42),-s+dist);
    cam.lookAt(R.center(s)+p.x+turn*2.65-p.x*(portrait?.14:.24)+p.vx*.046,viewLevel+(portrait?.84:.80)+max(0,p.y)*.11,-s-2.65);
    bank+=((calm?0:-p.vx*.005)-bank)*ease;
    cam.rotateZ(bank);cam.updateMatrixWorld();
    sky.position.set(cam.position.x+turn*125+44,viewLevel+11,cam.position.z-171);
    splash.update(race,t,dt,renderer.domElement.height);
    renderer.setClearColor(0xf0d9aa,1);
    water(cam,race,t,quality);
    renderer.clear();renderer.render(scene,cam);
  }
  return {preview,reset,draw,spray(p,n){splash?.burst(p,n);}};
};
})();
