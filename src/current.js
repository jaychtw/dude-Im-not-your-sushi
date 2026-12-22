// Water in river coordinates. Reflections use a second, low resolution view.
// A tiled, periodic height field drives independent capillary and whitewater layers.
(function(){
'use strict';
const T=THREE,R=River, {sin,cos,PI}=Math;
function turbulence(){
  const n=256, data=new Uint8Array(n*n*4),h=new Float32Array(n*n);
  let seed=753921;
  const rng=()=>((seed=Math.imul(48271,seed)>>>0)/4294967296);
  for(let k=4;k<=128;k*=2){
    const a=Float32Array.from({length:k*k},rng),get=(x,y)=>a[(x%k)+(y%k)*k];
    const scale=.44*Math.pow(4/k,.78);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const x=i*k/n,y=j*k/n,x0=x|0,y0=y|0;
      let u=x-x0,v=y-y0;u=u*u*(3-2*u);v=v*v*(3-2*v);
      h[i+j*n]+=scale*((get(x0,y0)*(1-u)+get(x0+1,y0)*u)*(1-v)+(get(x0,y0+1)*(1-u)+get(x0+1,y0+1)*u)*v);
    }
  }
  const at=(x,y)=>h[(x&255)+((y&255)<<8)],byte=x=>Math.max(0,Math.min(255,x*255));
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const o=(i+n*j)*4;
    data[o]=byte(.5+8*(at(i+1,j)-at(i-1,j)));data[o+1]=byte(.5+8*(at(i,j+1)-at(i,j-1)));
    data[o+2]=byte((h[i+n*j]-.42)*1.55+.49);data[o+3]=byte(1-7*Math.abs(h[i+n*j]-.49));
  }
  const map=new T.DataTexture(data,n,n,T.RGBAFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=true;map.needsUpdate=true;return map;
}
const vertexShader=`
uniform float clock;
uniform mat4 reflectProj;
varying vec4 river, mirrorCoord;
varying vec3 pos;
void main(){
  float t=clock,x=position.x,z=position.z;
  float rise=normal.x;
  float chop=normal.y;
  float wave=sin(x*2.+z*2.45-6.*t)+.47*sin(x*4.-z*3.6+7.*t)+.43*sin(z*5.9+x*.3-9.*t);
  pos=position+vec3(0.,wave*(.031+.034*chop),.09*rise*sin(3.*x-5.*t));
  river=vec4(uv.x,uv.y,rise,chop);
  mirrorCoord=reflectProj*vec4(pos,1.);
  gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
}`;
const fragmentShader=`
uniform float clock;
uniform sampler2D stream,mirror;
uniform vec4 wakes[8];
uniform vec3 eddies[3];
varying vec4 river,mirrorCoord;
varying vec3 pos;
void main(){
  vec3 eye=normalize(cameraPosition-pos);
  float dist=distance(pos,cameraPosition);
  float x=river.x,s=river.y,t=clock;
  float fall=river.z,chop=river.w;
  float bank=smoothstep(4.,8.,abs(x));
  vec2 q=vec2(x,s+2.6*t);
  vec4 broad=texture2D(stream,q*vec2(.075,.097));
  vec4 ripple=texture2D(stream,vec2(-s-t*1.65,x)*vec2(.173,.109)+broad.xy*.015);
  vec4 fine=texture2D(stream,q*vec2(.31,.48)+vec2(0.,t*.41)+.026*ripple.yx);
  vec2 d=(broad.xy-.5)*.56+(ripple.yx-.5)*vec2(.32,-.34)+(fine.xy-.5)*.24;
  d*=.87+chop*.45;
  vec3 N=normalize(vec3(d.x,1.,d.y));
  float glare=pow(max(0.,1.-dot(eye,N)),3.);
  vec3 ray=reflect(-eye,N);
  vec2 proj=.5+.5*mirrorCoord.xy/mirrorCoord.w;
  vec3 ref=texture2D(mirror,clamp(proj+d*vec2(.15,.31)+vec2(0.,.012),.003,.997)).rgb;
  float sun=max(0.,dot(ray,normalize(vec3(-.30,.44,-.84))));
  float shimmer=1.6*pow(sun,340.)+.45*pow(sun,37.);
  float cover=smoothstep(.25,.79,texture2D(stream,vec2(x*.04,s*.037)).b);
  vec3 pool=mix(vec3(.035,.20,.237),vec3(.035,.551,.58),broad.b*.49+.51*cover);
  pool*=1.-.30*bank;
  vec4 caustic=texture2D(stream,vec2(x+.22*d.x,s+.50*d.y)*.20+vec2(.0,t*.023));
  pool+=vec3(.175,.27,.21)*pow(caustic.a,3.)*(.22+.78*cover);
  vec3 col=mix(pool,ref,.22+.54*glare);
  col+=vec3(1.,.88,.66)*shimmer;
  float wake=0.,shade=0.,magic=0.,submerged=0.;
  for(int i=0;i<8;i++){
    vec4 a=wakes[i];
    float trail=a.y-s;
    float gap=abs(x-a.x+max(0.,trail)*a.w);
    float inWake=max(0.,1.-abs(gap-.24-.29*trail)*2.7);
    float fan=smoothstep(-1.2,.65,trail)*(1.-smoothstep(1.,6.8,trail))*a.z;
    wake+=fan*(inWake+.52*max(0.,1.-gap));
    shade+=max(0.,1.-length(vec2(gap*1.1,trail*.51)));
    if(i==0)submerged=max(0.,1.-length(vec2(gap*.54,trail*.33)))*(1.-min(1.,a.z));
  }
  col*=1.-min(.46,shade*.55);
  for(int i=0;i<3;i++){
    vec2 e=vec2(x,s)-eddies[i].xy;
    float rad=length(e),shine=eddies[i].z;
    if(rad<2.1){
      float swirl=sin(rad*14.-atan(e.y,e.x)*3.+t*5.+broad.b*2.);
      magic+=((1.-smoothstep(.35,2.,rad))*(.3+.7*pow(.5+.5*swirl,5.))+.6*exp(-24.*abs(rad-1.56)))*shine;
    }
  }
  float crest=broad.b*.36+ripple.b*.34+fine.b*.30;
  float suds=smoothstep(.65,.82,crest+.09*chop+.16*bank+.19*wake+.16*fall);
  float froth=suds+.1*chop*fine.a+.22*wake*fine.a;
  col=mix(col,vec3(.76,.95,.95)*(.83+.24*fine.b),clamp(froth,0.,1.));
  if(fall>.005){
    vec4 streak=texture2D(stream,vec2(x*.65,(s*1.8+pos.y+clock*6.)*.087)+d*.042);
    vec3 foam=mix(vec3(.055,.46,.48),vec3(.99,1.,1.),clamp(.72*streak.b+.27*streak.a+.30*crest,0.,1.));
    col=mix(col,foam,fall);
  }
  col+=vec3(.10,1.,.93)*magic;
  gl_FragColor=vec4(mix(col,vec3(.88,.86,.75),smoothstep(38.,143.,dist)),clamp(.94-shade*.19+.19*fall+.09*suds-submerged*.41,.34,1.));
}`;
window.makeCurrent=function(scene,renderer){
  const sheet=new T.Group(); scene.add(sheet);
  const cam=new T.PerspectiveCamera(), matrix=new T.Matrix4();
  const target=new T.WebGLRenderTarget(640,384,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true});
  target.texture.encoding=T.sRGBEncoding;
  const uniforms={clock:{value:0},reflectProj:{value:matrix},stream:{value:turbulence()},mirror:{value:target.texture},
    wakes:{value:Array.from({length:8},()=>new T.Vector4())},eddies:{value:Array.from({length:3},()=>new T.Vector3())}};
  const mat=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true,side:T.DoubleSide,depthWrite:false});
  for(let start=-40;start<1360;start+=40){
    const cols=36,rows=R.falls.some(f=>f.s>=start&&f.s<=start+40)?200:112;
    const g=new T.PlaneGeometry(22,40,cols,rows),a=g.attributes;
    for(let i=0;i<a.position.count;i++){
      const s=start+40*(1-a.uv.getY(i)),x=a.position.getX(i);
      let fall=0,foam=0;
      for(let f of R.falls){
        const b=s-f.s;
        fall=Math.max(fall,Math.min(1,Math.max(0,(.96-Math.abs(b))*2.2)));
        foam=Math.max(foam,Math.max(0,1-Math.abs(b+.5)/4.7)*2.6);
      }
      a.position.setXYZ(i,R.center(s)+x,R.level(s),-s);
      a.normal.setXYZ(i,fall,Math.min(2.6,foam+Math.max(0,(R.current(s)-2.5)*.3)),0);a.uv.setXY(i,x,s);
    }
    const m=new T.Mesh(g,mat);m.userData.s=start;m.renderOrder=2;sheet.add(m);
  }
  let frames=0,last=-100;
  const dir=new T.Vector3();
  return function update(camera,race,time,quality){
    const s=race.player.s;
    sheet.children.forEach(m=>m.visible=m.userData.s>s-48&&m.userData.s<s+136);
    uniforms.clock.value=time%512;
    race.racers.forEach((p,i)=>uniforms.wakes.value[i].set(p.x,p.s,Math.max(0,1-Math.abs(p.y)*1.35)*(.39+Math.min(.98,p.v*.062)),p.vx*.041));
    let i=0;
    for(let h of race.hazards)if(h.type==='eddy'&&h.s>s-10&&h.s<s+118&&i<3)uniforms.eddies.value[i++].set(h.x,h.s,h.used?.1:1);
    while(i<3)uniforms.eddies.value[i++].set(0,-100,0);
    if((frames++%(quality<.8?3:2))&&Math.abs(s-last)<.85)return;
    last=s;sheet.visible=false;
    cam.copy(camera);cam.position.y=2*R.level(s)-camera.position.y;
    camera.getWorldDirection(dir);dir.y=-dir.y;cam.lookAt(dir.add(cam.position));
    cam.updateMatrixWorld();matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,cam);renderer.setRenderTarget(null);
    sheet.visible=true;
  };
};
})();
