// Cedar canyons. The near bank is solid geometry, with a procedural granite
// and lichen material. Trees share a single cutout atlas drawn at load time.
(function () {
'use strict';
const T=THREE, {PI,sin,cos,min,max,floor,abs,sqrt,pow}=Math,TAU=2*PI;
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function foliageAtlas(){
 const cv=document.createElement('canvas');cv.width=cv.height=1024;
 const c=cv.getContext('2d'),r=rng(602);
 const tile=(x,y,w,h,fn)=>{c.save();c.translate(x,y);c.beginPath();c.rect(3,3,w-6,h-6);c.clip();fn();c.restore();};
 function ink(color){c.fillStyle=color;c.fill();}
 function segment(x,y,X,Y,w,u,color){
   let a=X-x,b=Y-y,h=1/Math.max(.01,sqrt(a*a+b*b));a*=h;b*=h;
   c.beginPath();c.moveTo(x-b*w,y+a*w);c.lineTo(X-b*u,Y+a*u);c.lineTo(X+b*u,Y-a*u);c.lineTo(x+b*w,y-a*w);c.closePath();ink(color);
 }
 // Each bough is built from sprays of paired needles, with gold light
 // falling on the upturned tips and pools of deep shade at their bases.
 function bough(x,y,X,Y,d,front,lit){
   let a=X-x,b=Y-y,off=r()*4;
   segment(x,y,X,Y,2*d,.5,'#442e1e');
   const colors=lit?['#222b20','#334426','#52612d','#809145','#c5b647']:front?['#152523','#243d31','#39553b','#536935','#849442']:['#152120','#1c302a','#263d2d','#365035','#596b31'];
   for(let row=0;row<4;row++){
     c.beginPath();
     const n=20+floor(abs(a)*.09);
     for(let j=0;j<n;j++){
       let t=(j+r())/n,m=pow(1-t,.45),px=x+a*t,py=y+b*t+sin(PI*t)*d*10;
       let w=(.62+r()*.66)*m*d,dx=Math.sign(a)*(3+r()*10)*d,dy=(r()*19+(row<2?13:0)-row*6)*w,ox=px+dx,oy=py+dy;
       if(row===3&&r()<.56)continue;
       c.moveTo(px,py);c.lineTo(ox-2*w,oy);
       for(let k=1;k<=4;k++){let q=k*.22;c.lineTo(ox-dx*q+w*(k%2?5:1),oy-dy*q+w*(k%2?3:0));}
       c.lineTo(px,py);
     }
     ink(colors[Math.min(4,row+(r()<.2&&off>2?1:0))]);
   }
 }
 function fir(fat){
   let X=126,lean=r()*16-8,root=755;
   segment(X,root,X+lean,9,9,.7,'#442e20');
   segment(X-4,root,X+lean,9,2,.3,'#85542c');
   let t=0,ystart=636-r()*62;
   while(t<1){
     let y=ystart*(1-t)+10,x=X+lean*(1-y/root),d=pow(1-t,.59)*.9+.16,width=(fat?102:83)*(.66+r()*.5)*d;
     for(let i=0;i<5;i++){
       let side=i%2?1:-1;
       let len=width*(i===2||i===3?.8+r()*.3:r()*.67+.1);
       let drop= d*(r()*19+23+(i<2?8:0))-t*19;
       bough(x,y,x+side*len,y+drop,d*(fat?1.09:.94),i>2,side<0&&r()<.45);
     }
     t+=(8+8*d+r()*7)/ystart;
   }
   for(let j=0;j<13;j++){
    let y=645+r()*67, x=X+lean*(1-y/root);
    segment(x,y,x+(r()-.5)*67,y+r()*20-3,1.2,.1,'#503723');
   }
 }
 const gold=['#372622','#56261b','#743018','#a3421a','#c56522','#da8527','#efab36','#ffce6c','#ffe79d'];
 const leaf=['#141e16','#1a251b','#223020','#354022','#4b5927','#797e32','#959c35','#b5b543','#eed963'];
 function cluster(x,y,size,palette,l){
   for(let layer=0;layer<4;layer++){
     c.beginPath();
     for(let j=0;j<(layer===3?45:103);j++){
       let a=r()*TAU,d=sqrt(r())*size,u=cos(a)*d,v=sin(a)*d*.7;
       let X=x+u-layer*size*.072,Y=y+v-layer*size*.20,w=(1.2+r()*3.8)*size*.021,h=(.7+r())*w;
       let q=(j%2?1:-1);c.moveTo(X-w,Y);c.lineTo(X-w*.62,Y-h*.8);c.lineTo(X+q*w*1.45,Y-h*1.62);c.lineTo(X+w,Y+h*.42);c.lineTo(X-q*w*.7,Y+h*.86);c.lineTo(X-w,Y);
     }
     ink(palette[max(0,min(8,layer+l))]);
   }
 }
 function broadleaf(){
   const groups=[];
   function split(x,y,angle,length,w,n){
     let X=x+sin(angle)*length,Y=y-cos(angle)*length;
     segment(x,y,X,Y,w,w*.54,'#36241e');segment(x-w*.45,y,X-w*.31,Y,w*.15,w*.1,'#845433');
     if(n>0)for(let i=-1;i<=1;i++)split(X,Y,angle*.83+(r()-.5)*.55+i*.66,length*(.63+r()*.25),w*.57,n-1);
     else groups.push([X,Y]);
   }
   split(255,501,-.02,108,13,4);
   groups.sort((a,b)=>b[1]-a[1]);
   for(let [x,y] of groups)cluster(256+(x-256)*.86,max(y,59),25+r()*23,gold,floor(r()*3+2.3-y/166));
 }
 tile(0,0,256,768,()=>fir(true));
 tile(256,0,256,768,()=>fir(false));
 tile(512,0,512,512,broadleaf);
 for(let k=0;k<2;k++)tile(512+k*256,512,256,256,()=>{
   for(let i=0;i<28;i++) {
     const a=r()*TAU,rad=sqrt(r())*85;
     const x=128+rad*cos(a),y=145+rad*sin(a)*.8;
     cluster(x,y,20+r()*19,k?gold:leaf,floor(2.9+r()*3-y/74));
   }
 });
 tile(0,768,256,256,()=>{
    for(let i=0;i<90;i++){
      let x=128+(r()-.5)*78,d=(r()-.5)*163,h=62+r()*188,w=r()*5+1;
      c.beginPath();c.moveTo(x-w,256);c.quadraticCurveTo(x+d*.32,256-h*.76,x+d,256-h);c.quadraticCurveTo(x+d*.29+w,256-h*.74,x+w,256);ink(leaf[1+floor(r()*6)]);
    }
 });
 tile(256,768,256,256,()=>{
   for(let i=0;i<13;i++){
    let a=(i%2?-1:1)*r()*1.2,d=114+r()*130;
    for(let n=0;n<29;n++){
      const t=n/29,x=128+sin(a)*d*t*.54,y=256-d*t*cos(a)-sin(t*PI)*27;
      const X=x+sin(a)*d/29*.54,Y=y-d*cos(a)/29-cos(t*PI)*3;
      segment(x,y,X,Y,1.7-t,.9,'#597030');
      let w=sin(t*PI)*17+6;for(let side of [-1,1])segment(x,y,x+side*w*cos(a)+7*sin(a),y+side*w*sin(a)-11*cos(a),2.5,.04,leaf[2+floor(t*4+r()*2)]);
    }
   }
 });
 tile(512,768,256,256,()=>{
    for(let j=0;j<16;j++){
     let x=r()*195+30,y=r()*145+23;
     segment(128+(r()-.5)*80,256,x,y,3,.6,'#68712d');
     for(let i=0;i<27;i++){
       c.beginPath();c.arc(x+r()*17-8,y+r()*56,1.7+r()*3.8,0,TAU);ink(['#75366f','#ca699c','#ffa4c5','#ffdfce'][floor(r()*4)]);
     }
    }
 });
 tile(768,768,256,256,()=>{for(let j=0;j<14;j++)bough(128,50,128+(j%2?1:-1)*(30+r()*80),120+r()*79,1.75,j>6,j===13);});
 const tex=new T.CanvasTexture(cv);tex.encoding=T.sRGBEncoding;
 const foliage=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,vertexColors:true,alphaTest:.34,toneMapped:false});
 // Bake a little sunset glow and dappled shade into each foliage plane.
 foliage.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',
     '#include <alphatest_fragment>\n diffuseColor.a=1.;');
   shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',[
      '#include <color_vertex>',
      'float shadeWave = sin(position.z*.94+position.x*.6)+cos(position.z*.55-position.y*.3);',
      'vColor *= vec3(1.16, .98, .89) * (1. + shadeWave*.16);'
   ].join('\n'));
 };
 return foliage;
}

function granite(){
 // Repeatable six-octave mineral grain. Red is veining, green is the
 // moss boundary, blue supplies flecks of basalt, lichen and reflected sun.
 const n=256,r=rng(5417),base=Float32Array.from({length:n*n},()=>r()-.5),out=new Uint8Array(n*n*4);
 function noise(x,y,k){
  let a=floor(x),b=floor(y),i=(a&k),j=(b&k)*n,I=(a+1)&k,J=((b+1)&k)*n;
  x-=a;y-=b;x*=x*(3-2*x);y*=y*(3-2*y);
  return (base[i+j]*(1-x)+base[I+j]*x)*(1-y)+(base[i+J]*(1-x)+base[I+J]*x)*y;
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   let w=1,a=0,b=0;
   for(let f=4;f<=256;f*=2){
      const u=x*f/n,v=y*f/n;
      a+=noise(u,v,f-1)*w;b+=noise(u+11,v+6,f-1)*w;w*=.67;
   }
   let k=(y*n+x)*4;
   out[k]=max(0,min(255,139+114*a+49*base[k/4]-max(0,.044-abs(b-.15))*1750));
   out[k+1]=max(0,min(255,130+169*b+50*base[k/4]));out[k+2]=floor(r()*256);out[k+3]=255;
 }
 let tex=new T.DataTexture(out,n,n,T.RGBAFormat);tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true;
 return new T.ShaderMaterial({
  side:T.DoubleSide,toneMapped:false,fog:true,
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),stone:{value:tex}},
  vertexShader:`
    #include <fog_pars_vertex>
    attribute vec3 pigment;
    attribute float cover;
    varying vec3 p,light,axis;
    varying float moss;
    void main(){
      p=position;
      axis=normal*normal;
      light=pigment;
      moss=cover;
      vec4 mvPosition=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader:`
   #include <fog_pars_fragment>
   uniform sampler2D stone;
   varying vec3 p,light,axis;
   varying float moss;
   void main(){
     vec3 col=light;
     if(moss > -3.){
       vec3 w=axis/max(.00001,dot(axis,vec3(1.)));
       vec3 q=p*.315;
       vec3 g=texture2D(stone,q.zy).rgb*w.x+texture2D(stone,q.xz).rgb*w.y+texture2D(stone,q.xy).rgb*w.z;
       float l=smoothstep(.84,.965,moss+g.g*.62+g.b*.21);
       vec3 rock=light*(.264+g.r*1.19+g.b*.2);
       vec3 tuft=light*mix(vec3(.39,.53,.22),vec3(.82,.83,.35),g.g)*(.48+g.b*.34+g.r*.56);
       tuft=tuft/(1.+tuft*.42);
       col=mix(rock,tuft,l);
     }
     gl_FragColor=vec4(col*col,1.);
     #include <encodings_fragment>
     #include <fog_fragment>
   }`
 });
}
// Bank detail is batched by river reach. Only a few neighboring reaches
// are ever submitted, independently of the length of the course.
const tiles=[[0,0,256,768],[256,0,256,768],[512,0,512,512],[512,512,256,256],[768,512,256,256],[0,768,256,256],[256,768,256,256],[512,768,256,256],[768,768,256,256]];
function reach(start,span,scene,rockMat,plantMat,anglers){
 const {center,level,stage}=window.River;
 const r=rng(45612+start*9217);
 const ground=[],pig=[],axes=[],cover=[],core=[],extras=[],plants=[],col=[],uv=[],idx=[],twigs=[];
 function vertex(x,y,z,a,b,c,R,G,B,m){
   ground.push(x,y,z);axes.push(a,b,c);pig.push(R,G,B);cover.push(m);return cover.length-1;
 }
 function card(x,y,z,w,h,i,angle,br=1,tint=0xffffff,slope=0,lean=0){
   const [u,v,U,V]=tiles[i],a=(u+2)/1024,b=(u+U-2)/1024,c=1-(v+V-2)/1024,d=1-(v+2)/1024;
   let dx=cos(angle)*w*.5,dz=sin(angle)*w*.5,k=plants.length/3;
   let scale=i<2?.39:i===2?.81:1;
   plants.push(x-dx,y,z-dz,x+dx,y,z+dz,x+dx*scale+lean,y+h,z+dz*scale+slope,x-dx*scale+lean,y+h,z-dz*scale+slope);
   let flip=r()<.5,A=flip?b:a,B=flip?a:b;
   uv.push(A,c,B,c,(A+B)*.5+(B-A)*scale*.5,d,(A+B)*.5+(A-B)*scale*.5,d);
   let cr=(tint>>>16)/255,cg=(tint>>8&255)/255,cb=(tint&255)/255;
   for(let t=0;t<4;t++){
      let l=br*(t<2?(i<3?.43:.59):1.2);
      const sun=t<2?0:i<2?(t===3?1:.57):i===8?.32:0;
      col.push(l*cr*cr*(1+sun*3.8),l*cg*cg*(1+sun*.96),l*cb*cb*(1-sun*.2));
   }
   (i>4?twigs:idx).push(k,k+1,k+2,k+2,k+3,k);
 }
 // Ring extrusion, ranging from polished river pebbles to fractured bluffs.
 function crag(x,y,z,rx,ry,rz,detail,green=0,tone=1,cliff=false){
   const n=[5,7,9,11][detail],bands=[3,4,5,6][detail],tri=detail<=1?extras:core;
   const off=r()*TAU,twist=r()*.38,lean=(r()-.5)*rx*.56,tint=r(),v=tone*(.7+r()*.42),cr=v*(.65+tint*.11),cg=v*(.62+tint*.09),cb=v*(.625+tint*.046);
   const e=cliff?.46:.74+r()*.3,peaks=[],first=cover.length;
   for(let j=0;j<n;j++)peaks.push(.82+r()*.21);
   for(let row=0;row<bands;row++){
     const u=row/(bands-1),t=(u-.5)*(cliff?2.86:2.74);
     let radius=pow(cos(t),e),rise=Math.sign(t)*pow(abs(sin(t)),e);
     for(let j=0;j<n;j++){
        const a=off+j*TAU/n+u*twist,X=cos(a),Z=sin(a),v=(r()-.5);
        const radiusJ=radius*peaks[j]*(1+v*(cliff?.31:.19)),h=rise+(r()-.5)*(cliff?.17:.13);
        const xx=x+radiusJ*X*rx+lean*h,Y=y+h*ry,zz=z+radiusJ*Z*rz;
        let ax=X*cos(t)*ry/rx,ay=sin(t),az=Z*cos(t)*ry/rz;
        const l=1/sqrt(ax*ax+ay*ay+az*az);
        ax*=l;ay*=l;az*=l;
        // Cool reflected river light below, western sunlight from the left.
        let light=max(0,ax*-.43+ay*.64-az*.67),sky=ay*.19+.357+v*.16,shade=(.8+u*.2)*(.83+.17*sin(xx*.43+zz*.73));
        if(Y-level(-zz)<.17)shade*=.71;
        let moss=green+ay*.38+.09*sin(xx*2+zz)+v*.23-.087-(cliff&&row<bands-2?.4:0);
        const k=vertex(xx,Y,zz,ax,ay,az,
          cr*(light*.9+sky*.95)*shade,cg*(light*.82+sky*.99)*shade,cb*(light*.64+sky*1.08+.028)*shade,moss);
        if(row){const p=j<n-1?k+1:k-n+1;tri.push(k-n,k,p,p,p-n,k-n);}
     }
   }
   const k=cover.length-n;
   for(let j=1;j<n-1;j++)tri.push(k,k+j,k+j+1,first,first+j+1,first+j);
 }
 // Bark, bridge timbers and rod blanks use the same opaque batch.
 function taper(a,b,r0,r1,color,n=7){
   const tri=extras,startIndex=cover.length;
   const dir=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
   const side=new T.Vector3(abs(dir.y)<.98?0:1,abs(dir.y)<.98?1:0,0).cross(dir).normalize();
   const across=new T.Vector3().crossVectors(side,dir);
   for(let j=0;j<n;j++){
     const theta=(j+.5)*TAU/n,c=cos(theta),s=sin(theta);
     let X=side.x*c+across.x*s,Y=side.y*c+across.y*s,Z=side.z*c+across.z*s;
     let light=max(0,(-.43*X+.64*Y-.67*Z)),br=.51+Y*.13+light*.52;
     for(let k=0;k<2;k++){
       const p=k?b:a,w=k?r1:r0,l=br*(k?1.1:.92)/255;
       vertex(p[0]+X*w,p[1]+Y*w,p[2]+Z*w,X,Y,Z,(color>>16)*l,(color>>8&255)*l,(color&255)*l,-5);
     }
     let i=startIndex+j*2,p=j===n-1?startIndex:i+2;
     tri.push(i,i+1,p,p,i+1,p+1);
     if(j>0&&j<n-1)tri.push(startIndex,i,p,startIndex+1,p+1,i+1);
   }
 }
 function pier(o){
   // Anglers' rods meet the moving tackle at a common tip on the bank.
   const side=Math.sign(o.x),s=o.s+.6,X=center(s),Y=level(s),at=(x,y,z=0)=>[X+x*side,Y+y,-s+z];
   const bar=(a,b,t,c,k=1,n=7)=>taper(at(...a),at(...b),t,t*k,c,n);
   const timber=0xb37d46;
   for(let i=0;i<9;i++)bar([7.42,.47,-1.5+i*.35],[11.6,.47,-1.5+i*.35],.24,i%2?timber:0xd19558,1,4);
   for(let z of [-1.41,1.2]){
     bar([7.83,-.65,z],[7.83,1.06,z],.16,0x69402b);
     for(let j=0;j<3;j++)bar([7.83,.77+j*.058,z],[7.83,.82+j*.058,z],.174,0xe7c790);
     bar([7.69,.24,z],[11.8,.24,z],.2,0x673b21,1,4);
   }
   const red=o.type==='lure',coat=red?0xf25c28:0xe3c72b,cuff=0x48483b,skin=0xffb278;
   for(let k of [-1,1]){
     let z=k*.154;
     bar([8.49,.75,z],[8.05,.75,z],.12,0x1d211f,1,6);
     bar([8.42,.78,z],[8.36,1.5,z],.13,0x485551,1.27);
     bar([8.3,1.94,z*1.5],[8.23,1.7,z*1.68],.12,coat,.77);
     bar([8.23,1.7,z*1.68],[7.94,1.87,z*.45],.086,coat,.85);
     bar([8,1.84,z*.54],[7.88,1.88,z*.36],.078,skin);
   }
   bar([8.38,1.4],[8.25,2.04],.26,cuff,1.16,10);
   bar([8.36,1.5],[8.28,1.96],.289,coat,1.09,10);
   bar([8.23,1.98],[8.19,2.4],.132,skin,1.33,9);
   bar([8.19,2.2],[8.18,2.255],.17,0x1c2927,1.05,10);
   bar([8.18,2.34],[8.18,2.38],.327,0xfed383,1,10);
   bar([8.18,2.36],[8.18,2.51],.208,0xe0ac56,.78,9);
   bar([9.26,.65,.55],[9.26,1.09,.55],.24,0x95d0d4,1.23,12);
   bar([9.26,1.09,.55],[9.26,1.13,.55],.31,0xefffff,1,12);
   if(red){
     bar([7.98,1.66],[7.82,2.24],.029,0x452a1e,.69);
     bar([7.82,2.24],[7.7,2.8],.021,0xc87029,.51);
   }else bar([8.05,1.89],[7.7,1.8],.036,0xc79a53);
 }
 function conifer(x,y,z,h,side,br,near){
   let w=h*(.36+r()*.18),type=r()<.48?0:1,angle=side*(.28+r()*.49);
   const tint=[0xffffff,0xd3edff,0xfff9d6,0xe7f1bf][floor(r()*4)];
   card(x,y,z,w,h,type,angle,br,tint);
   if(!near)return;
   card(x,y,z,w*.86,h,type,angle-side*PI*.45,br*.91,tint);
   let t=h*.016;
   taper([x,y-.34,z],[x,y+h*.74,z],t,t*.35,0x87502f,6);
   for(let j=0;j<5;j++){
      const a=2.4*j+r()*.43,v=.213+j*.072,l=w*(.46-.027*j);
      card(x+sin(a)*l*.5,y+h*v-.15,z+cos(a)*l*.5,l*1.15,h*.116,8,-a,br*.72,tint,-cos(a)*l*.53,-sin(a)*l*.53);
   }
 }
 function plant(x,y,z,h,i,side,br=1){
    let a=.62*side+r()*.61-.3,w=i===7?h*.6:i===6?h*1.68:h*(r()*.49+.95);
    card(x,y,z,w,h,i,a,br);
    if(i!==7)card(x,y,z,w*.85,h*.86,i,a-side*PI*.4,br*.67);
 }
 function clean(s,side,dist){return !anglers.some(o=>side*o.x>0&&abs(s-o.s)<dist);}
 function bank(side){
   const mid=start+span*.5,zone=stage(mid),peak=[.26,.38,.84,1.05,.79,.29][zone],fall=[.32,.34,.26,.52,.24,.56][zone],day=.993+sin(mid*.047)*.105+side*.087;
   const rim=(s)=>7.65+.21*sin(s*.65+side)+.19*cos(s*.95);
   const soil=(s,x)=>level(s)-.08+max(x-rim(s),0)*(.463-.027*cos(.009*s))+.27*sin(s*.67+side)+.18*cos(s*1.17);
   const pos=(s,d)=>center(s)+side*d;
   const inland=[6.31,7.83,8.85,10.5,13,17,26,52];
   for(let i=0;i<=span;i+=2){
      let s=start+i;
      for(let j=0;j<inland.length;j++){
         let d=inland[j]+(j<2?rim(s)-7.65:0),x=pos(s,d),y=soil(s,d);
         if(!j)y-=2.3;
         let l=(.277+.05*sin(s*.49)+.05*cos(s*.78)+r()*.066)*day;
         if(j===1)l*=.74;
         let k=vertex(x,y,-s,-side*.44,.85,.14,l,l*.94,l*.8,j<2?.1:.63);
         if(i&&j){const h=inland.length;core.push(k-h-1,k-h,k,k,k-1,k-h-1);}
      }
   }
   // Basalt headlands and the forested ridgeline. Vary each bank
   // independently, leaving alternating openings to the mountainous sky.
   for(let j=0;j<4;j++){
     let s=start+j*8+r()*6,x=15.4+r()*5,h=(4+9*r())*peak;
     if(abs(s-925)<15)continue;
     crag(pos(s,x),level(s)+h*.1,-s,5+r()*2,h+1.9,4+r()*5,2,.34,1.12*day,true);
     if(r()<.76){
       let d=x+11+r()*10,H=7+peak*(6+r()*13);
       crag(pos(s,d),level(s)+2,-s,9+r()*5,H,8+r()*6,2,.21,1.18*day,true);
     }
   }
   for(let j=0;j<15;j++){
     let s=start+(j+r())*span/15,d=13+r()*18;
     let y=soil(s,d)-1.3+peak*(d>16?.78:0),h=7+r()*18;
     if(abs(s-925)<15)continue;
     conifer(pos(s,d),y,-s,h,side,(.85+r()*.54)*day,false);
   }
   for(let j=0;j<8;j++){
      let s=start+(j+r())*span/8,d=9.95+r()*4,h=5+r()*14,y=soil(s,d)-.51;
      if(abs(s-925)<13)continue;
      const isMaple=r()<fall;
      if(isMaple){
         h=4+r()*8;let x=pos(s,d),w=h*(.65+r()*.38);
         card(x,y,-s,w,h,2,side*.67,day*1.04);
         card(x,y,-s,w*.80,h*.945,2,-side*.25,day*.84);
         taper([x,y-.56,-s],[x,y+h*.52,-s],h*.025,h*.009,0x5a3423,6);
      }else conifer(pos(s,d),y,-s,h,side,day*(.77+r()*.79),true);
   }
   for(let j=0;j<10;j++){
      let s=start+(j+r())*span/10,d=9.4+r()*2.8;
      if(!clean(s,side,3)||abs(s-925)<13)continue;
      let y=soil(s,d),w=min(d-7.31,r()*2.8+1.29),h=.49+r()*(1.2+peak*2.15);
      crag(pos(s,d),y-.42,-s,w,max(h,w*.6),w*(.78+r()*.65),2,.37,day*.96,r()<peak*.52);
   }
   for(let j=0;j<16;j++){
      let s=start+(j+r())*span/16,d=7.84+r()*1.76;
      if(!clean(s,side,2))continue;
      let w=min(d-6.96,r()*1.43+.41),h=w*(.41+r()*.79);
      crag(pos(s,d),level(s-2.2)-.07,-s,w,h,w*(.69+r()*.61),1,.17+r()*.25,day*1.07);
   }
   for(let j=0;j<17;j++){
      let s=start+r()*span,d=6.98+r()*1.05;
      let w=.08+r()*.44;
      crag(pos(s,d),level(s-1.15)-.065,-s,w,w*(.48+r()*.63),w*(.66+r()*.56),0,-.05,day);
   }
   for(let j=0;j<14;j++){
      let s=start+(j+r())*span/14,d=9.41+r()*1.63;
      if(!clean(s,side,1.97)||abs(s-925)<13)continue;
      let h=.83+r()*2.03;
      plant(pos(s,d),soil(s,d)-.34,-s,h,r()<fall+.13?4:3,side,day*(.67+r()*.89));
   }
   for(let j=0;j<28;j++){
      let s=start+r()*span,d=7.6+r()*1.75;
      if(!clean(s,side,1.9))continue;
      let y=max(soil(s,d),level(s))-.11,h=.33+r()*.89;
      plant(pos(s,d),y,-s,h,j%6===0?7:r()<.49?6:5,side,day*(.89+r()*.86));
   }
 }
 bank(-1);bank(1);
 // An abutment on either side of a tier covers the abrupt jump in
 // water level and keeps gravel downstream of the lip.
 for(const f of window.River.falls)if(f.s>=start&&f.s<start+span&&f.x!=null){
   for(const side of [-1,1]){
     const x=center(f.s)+side*9.82,y=level(f.s-1);
     crag(x,y+.1,-f.s,2.58,f.height+.71,3.3,3,.42,.91,true);
     plant(x,y+f.height+.12,-f.s,.82,6,side,1.45);
   }
 }
 for(const a of anglers)if(a.s>=start&&a.s<start+span)pier(a);
 const root=new T.Group();
 function batch(v,indices,extra,material,attributes){
   const g=new T.BufferGeometry();
   g.setIndex(indices.concat(extra));g.userData.distantCount=indices.length;
   g.setAttribute('position',new T.Float32BufferAttribute(v,3));
   for(let [name,data,size] of attributes)g.setAttribute(name,new T.Float32BufferAttribute(data,size));
   g.computeBoundingSphere();
   root.add(new T.Mesh(g,material));
 }
 batch(ground,core,extras,rockMat,[['pigment',pig,3],['normal',axes,3],['cover',cover,1]]);
 batch(plants,idx,twigs,plantMat,[['color',col,3],['uv',uv,2]]);
 root.visible=false;scene.add(root);
 return root;
}

// Windblown autumn leaves. Recycle a short reach just ahead of the
// camera. Horizontal placement stays fixed in river space while drifting.
function windFall(scene){
 const R=window.River,n=72,g=new T.BufferGeometry(),seed=rng(374615);
 const v=new T.BufferAttribute(new Float32Array(n*5*3),3).setUsage(T.DynamicDrawUsage);
 const tri=[],colors=[],leaves=[];
 for(let i=0;i<n;i++){
   const k=i*5;
   tri.push(k,k+1,k+2,k,k+2,k+3,k,k+3,k+4,k,k+4,k+1);
   const color=new T.Color([0xe89117,0xffbd31,0xd14f15,0xffdd84,0xf49622][floor(seed()*5)]).convertSRGBToLinear();
   for(const l of [1.2,1,.66,.8,1.12])colors.push(color.r*l,color.g*l,color.b*l);
   leaves.push({phase:seed(),dist:seed(),speed:.112+seed()*.092,size:.068+seed()*.082,d:7.7+seed()*1.9,side:i%2?1:-1});
 }
 g.setIndex(tri);g.setAttribute('position',v);g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const m=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,toneMapped:false}));
 m.frustumCulled=false;scene.add(m);
 return (s,t)=>{
   for(let i=0;i<n;i++){
     const {phase,dist,speed,size,d,side}=leaves[i],k=i*5;
     const f=(t*speed+phase)%1,a=TAU*f,b=t*2.5+dist*117.8;
     let q=dist*82-t*.68;
     q+=Math.ceil((s-8-q)/82)*82;
     const x=R.center(q)+side*(d-4.18*f)+sin(a*1.4+b*.4)*1.38;
     const y=R.level(q)+8.3-8.7*f+.25*cos(a*3),z=-q+sin(b)*.58;
     const w=size*min(1,f*8),dx=cos(b)*w,dy=sin(b)*w,dz=.47*w*cos(a*2),u=.61*w*sin(a*3);
     v.setXYZ(k,x,y-w*.3,z);v.setXYZ(k+1,x+dx,y+dy,z+dz);
     v.setXYZ(k+2,x-u*sin(b),y+u*cos(b),z+w*.5);
     v.setXYZ(k+3,x-dx,y-dy,z-dz);
     v.setXYZ(k+4,x+u*sin(b),y-u*cos(b),z-w*.5);
   }
   v.needsUpdate=true;
 };
}

window.makeBanks=function(scene){
 const R=window.River,anglers=R.create(0).hazards.filter(h=>h.type==='net'||h.type==='lure');
 const plantMat=foliageAtlas(),rockMat=granite(),span=32,chunks=[],leaves=windFall(scene);
 for(let start=-span*2;start<R.finish+168;start+=span){
   chunks.push({start,group:reach(start,span,scene,rockMat,plantMat,anglers)});
 }
 return function(s,timeSeconds){
   leaves(s,timeSeconds);
   for(const q of chunks){
      q.group.visible=q.start+span>s-15&&q.start<s+133;
      if(q.group.visible){
         for(const {geometry:g} of q.group.children){
            g.setDrawRange(0,q.start>s+79?g.userData.distantCount:Infinity);
         }
      }
   }
 };
};
})();
