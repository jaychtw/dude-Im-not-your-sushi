// River wildlife, fishing tackle and obstacles.
// All models are generated locally and shared between live hazard instances.
(function() {
  'use strict';
  const T=THREE, {PI,sin,cos,abs,max,min,pow}=Math, TAU=PI*2;
  const clamp=x=>max(0,min(1,x)), ease=x=>{x=clamp(x);return x*x*(3-2*x);};
  function sequence(seed) {return ()=>((seed=1664525*seed+1013904223>>>0)/4294967296);}
  function node(parent,name,x=0,y=0,z=0) {
    const n=new T.Group(); n.name=name; n.position.set(x,y,z); parent.add(n); return n;
  }
  function texture(w,h,paint) {
    const c=document.createElement('canvas'); c.width=w;c.height=h;
    paint(c.getContext('2d'),w,h,sequence(291));
    const t=new T.CanvasTexture(c); t.wrapS=t.wrapT=T.RepeatWrapping;
    t.encoding=T.sRGBEncoding; t.anisotropy=2; return t;
  }
  const palette=new Map();
  function linear(rgb) {
    if(!palette.has(rgb))palette.set(rgb,new T.Color(rgb).convertSRGBToLinear());
    return palette.get(rgb);
  }
  // Static parts of each articulated link share a single vertex-colored mesh.
  class Batch {
    constructor(seed=47) {
      this.p=[];this.i=[];this.col=[];this.uv=[];this.rand=sequence(seed);
    }
    point(x,y,z,col,u=0,v=0,light=1) {
      this.p.push(x,y,z);
      const c=typeof col==='number'?linear(col):col;
      this.col.push(c.r*light,c.g*light,c.b*light); this.uv.push(u,v);
    }
    band(m,n,fn,loop=true) {
      const base=this.p.length/3, stride=loop?m:m+1;
      for(let j=0;j<=n;j++){
        for(let i=0;i<stride;i++){
          fn(i/m,j/n,i,j);
          if(j&&(i||loop)) {
            const b=base+j*stride+i,a=i?b-1:b+m-1;
            this.i.push(a-stride,b-stride,a,a,b-stride,b);
          }
        }
      }
    }
    // Loft cross-sections [z, x, y, radiusX, radiusY, pigment].
    // The direction of the contours follows the animal's hair or feather grain.
    form(rows,m=16,coat=0,roughness=0) {
      const rand=this.rand, first=this.p.length/3;
      this.band(m,rows.length-1,(u,v,i,j)=>{
        const [z,x,y,w,h,col]=rows[j], a=TAU*u;
        const dx=cos(a),dy=sin(a), f=1+roughness*(rand()-.5);
        this.point(x+dx*w*f,y+dy*h*f,z,col,u*2,v,.93+.12*dy+.14*rand());
      },!coat);
      const last=first+(m+(coat?1:0))*(rows.length-1);
      for(let i=1;i<m-1;i++)this.i.push(first,first+i+1,first+i,last,last+i,last+i+1);
      if(!coat)return;
      // Tapered guard hairs on the silhouette break up smooth surfaces.
      const n=rows.length-1;
      for(let i=0;i<coat;i++) {
        const p=rand()*n,j=p|0,k=p-j,A=rows[j],B=rows[j+1];
        const z=A[0]+k*(B[0]-A[0]), w=A[3]+k*(B[3]-A[3]), h=A[4]+k*(B[4]-A[4]);
        if(w<.085||h<.085)continue;
        const b=rand()*TAU, sa=sin(b),ca=cos(b),x=A[1]+k*(B[1]-A[1])+w*ca,y=A[2]+k*(B[2]-A[2])+h*sa;
        const c=linear(A[5]).clone().lerp(linear(B[5]),k), l=.05+rand()*.135, r=.005+rand()*.016;
        const g=.59+.86*rand(),q=this.p.length/3;
        this.point(x-sa*r,y+ca*r,z,c,.1,0,g*.73);
        this.point(x+sa*r,y-ca*r,z,c,.17,0,g*.73);
        this.point(x+ca*l*.38+(rand()-.5)*.065,y+sa*l*.36-l*.2,z-l,c,.12,.34,g*1.45);
        this.i.push(q,q+1,q+2);
      }
    }
    oval(x,y,z,w,h,d,col,tilt=0,m=12,n=7) {
      const c=cos(tilt),s=sin(tilt);
      this.band(m,n,(u,v)=>{
        const a=(v-.5)*PI,q=cos(a),dx=w*q*cos(TAU*u),dy=h*q*sin(TAU*u);
        this.point(x+c*dx-s*dy,y+s*dx+c*dy,z+d*sin(a),col,u,v);
      });
    }
    // Tapered path with smoothly transported cross-section for claws, hooks and twigs.
    line(path,col,m=7) {
      const n=path.length-1,side=new T.Vector3(),up=new T.Vector3(),axis=new T.Vector3();
      this.band(m,n,(u,v,i,j)=>{
        if(!i){
          const a=path[max(j-1,0)],b=path[min(j+1,n)];
          axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
          if(!j)up.set(abs(axis.y)>.86?1:0,abs(axis.y)>.86?0:1,0);
          side.crossVectors(up,axis).normalize(); up.crossVectors(axis,side);
        }
        const [x,y,z,r,tint]=path[j],a=TAU*u,s=r*cos(a),b=r*sin(a);
        this.point(x+s*side.x+b*up.x,y+s*side.y+b*up.y,z+s*side.z+b*up.z,tint??col,u,v);
      });
    }
    add(g,mat) {
      const geo=new T.BufferGeometry();
      for(const [name,ar,n] of [['position',this.p,3],['color',this.col,3],['uv',this.uv,2]])
        geo.setAttribute(name,new T.Float32BufferAttribute(ar,n));
      geo.setIndex(this.i); geo.computeVertexNormals();
      const obj=new T.Mesh(geo,mat); g.add(obj); return obj;
    }
  }
  function makeMats() {
    const base={vertexColors:true,side:T.DoubleSide};
    const coat=texture(256,256,(c,w,h,rand)=>{
      c.fillStyle='#dddddd';c.fillRect(0,0,w,h);
      for(let i=0;i<3300;i++){
        const x=w*rand(), y=rand()*(h+75)-75,d=10+rand()*58;
        const off=sin(x*.043+y*.01)*4+rand()*6-3;
        c.strokeStyle=rand()<.6?'#62483f48':'#fffffc91';
        c.lineWidth=rand()*1.35+.4;
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+off*.85,y+d*.56,x+off,y+d);c.stroke();
      }
    });
    const stone=texture(256,256,(c,w,h,rand)=>{
      // Tiled noise and mica grains, sampled in a cylindrical projection.
      const data=c.createImageData(w,h),value=new Float32Array(w*h);
      for(let k=4;k<=128;k*=2){
        const f=Float32Array.from({length:k*k},rand),sample=(x,y)=>f[(x%k)+(y%k)*k];
        for(let i=0;i<w*h;i++){
          const x=i%w*k/w,y=(i/w|0)*k/h,a=x|0,b=y|0;
          const u=ease(x-a),v=ease(y-b);
          value[i]+=((sample(a,b)*(1-u)+sample(a+1,b)*u)*(1-v)+(sample(a,b+1)*(1-u)+sample(a+1,b+1)*u)*v-.5);
        }
      }
      for(let i=0;i<w*h;i++){
        const vein=abs(value[i]-.31),fleck=rand();
        const v=195+value[i]*41+fleck*56+(vein<.04?31:fleck<.047?-62:0);
        data.data.set([v,v,v+3,255],i*4);
      }
      c.putImageData(data,0,0);
    });
    const granite=new T.MeshStandardMaterial({...base,roughness:.69,map:stone});
    const matte=new T.MeshStandardMaterial({...base,roughness:.84});
    const fur=new T.MeshStandardMaterial({...base,map:coat,roughness:.93});
    const wet=new T.MeshStandardMaterial({...base,roughness:.26});
    const bright=new T.MeshBasicMaterial(base);
    return {matte,fur,wet,bright,granite};
  }
  function bear(g,mats) {
    const b=node(g,'bear'), body=new Batch();
    body.form([
      [-5,0,.35,.08,.08,0x48301c],[-4.65,0,.7,.94,1.05,0x745036],
      [-3.8,0,.84,1.29,1.36,0x8a6243],[-2.95,0,1.04,1.32,1.38,0xb18861],
      [-2.33,0,1.23,1.33,1.55,0xce9e70],[-1.89,0,1.26,1.41,1.61,0xc39464],
      [-1.52,0,1.35,1.31,1.42,0x986f46],[-1.21,0,1.4,1.16,1.22,0x69452b],
      [-.9,0,1.47,.91,.95,0x6a4025],[-.55,0,1.33,.47,.68,0x56321f],
      [-.46,0,1.26,.08,.09,0x25150c]
    ],30,1850,.089);
    for(const s of [-1,1]){
      body.form([[-3.1,s*.87,.99,.12,.3,0x4c311f],[-2.38,s*.89,1.13,.59,.94,0x9b673a],
        [-1.7,s*1.08,1.05,.67,1.12,0xb08557],[-1.12,s*1.14,1,.64,.88,0x7b4b28],
        [-.57,s*1.24,.65,.49,.68,0x644324],[-.4,s*1.24,.5,.03,.03,0x483220]],18,510,.07);
    }
    body.add(b,mats.fur);
    const head=node(b,'head',0,1.58,-.72), fur=new Batch(),skin=new Batch(),shine=new Batch();
    fur.form([[-1.01,0,.13,.15,.15,0x704722],[-.66,0,.17,.91,.83,0x946139],
      [-.31,0,.15,1.04,.94,0xa27344],[.05,0,.125,1.01,.95,0xc6955a],[.35,0,.08,.93,.9,0xc5975f],
      [.56,0,.02,.81,.79,0xb47e48],[.72,0,.02,.64,.6,0x8c5a31],
      [.79,0,.01,.38,.36,0x714820],[.85,0,.04,.18,.23,0x744a28]],28,1150,.036);
    for(const s of [-1,1]) {
      // Small, round ears and the long ruff below them.
      fur.oval(.79*s,.82,.025,.285,.324,.23,0xba8250,-s*.45,16);
      fur.oval(s*.805,.845,.122,.211,.252,.165,0x432313,-s*.45,14);
      fur.oval(s*.802,.757,.217,.156,.159,.083,0x845330,-s*.45,14);
      fur.form([[-.44,s*.62,-.1,.38,.44,0x875b31],[.15,s*.68,-.1,.376,.61,0x956238],
        [.46,s*.69,-.153,.292,.474,0xa87242],[.696,s*.58,-.172,.23,.38,0x986133],
        [.85,s*.44,-.15,.13,.22,0xb1784c],[.91,s*.408,-.115,.06,.07,0xb78250]],18,410,.054);
      skin.oval(s*.458,.155,.705,.254,.162,.142,0x402313,s*.17,16);
      skin.oval(s*.456,.166,.801,.151,.091,.084,0x100c09,s*.1);
      skin.oval(s*.449,.162,.861,.069,.066,.044,0xcf8025);
      skin.oval(s*.439,.163,.882,.048,.063,.04,0x100907);
      shine.oval(s*.438-.016,.194,.92,.017,.016,.01,0xffffff,0,7,4);
      fur.oval(s*.435,.349,.764,.364,.141,.161,0xa7703f,s*.347,16);
      fur.oval(s*.428,.414,.68,.379,.179,.136,0xc08b5e,s*.37);
    }
    // Muzzle projects beyond the cheek plane, exposing teeth when the jaw opens.
    fur.form([[.378,0,.014,.515,.476,0x986333],[.79,0,-.033,.421,.391,0xc48b50],
      [.986,0,-.06,.406,.326,0xdaa060],[1.263,0,-.059,.405,.297,0xdba569],
      [1.4,0,-.06,.338,.211,0xbc824d],[1.5,0,-.017,.209,.16,0x71421d]],22,120,.035);
    skin.oval(0,-.421,.78,.471,.45,.245,0x190d0b,0,20);
    skin.oval(0,-.33,1.086,.42,.118,.39,0x2a1511,0,20);
    skin.oval(0,.064,1.502,.331,.185,.19,0x271d19,0,20,10);
    skin.oval(0,.017,1.554,.236,.158,.133,0x231815);
    for(const s of [-1,1]){
      fur.oval(.229*s,-.182,1.269,.223,.193,.256,0xc58b53,s*.231,18);
      skin.oval(.164*s,.056,1.645,.083,.046,.038,0x090706,s*.31);
      skin.line([[s*.329,-.359,1.293,.088],[s*.3,-.497,1.314,.054],[s*.263,-.632,1.254,.005]],0xe9d6b2,10);
      for(let j=0;j<3;j++)skin.line([[s*(.046+j*.083),-.363,1.424-j*.015,.053],
        [s*(.047+j*.081),-.48+j*.016,1.406-j*.014,.026]],0xf7e7bf,7);
      for(let j=0;j<6;j++)skin.oval(s*(.145+j*.047),-.189-.054*(j%2),1.501-j**2*.004,.015,.015,.009,0x4a2c1a,0,6,4);
    }
    fur.add(head,mats.fur); skin.add(head,mats.wet); shine.add(head,mats.bright);
    const jaw=node(head,'jaw',0,-.439,.637), mouth=new Batch(),chin=new Batch();
    chin.form([[-.39,0,-.028,.38,.3,0x79502a],[.155,0,-.227,.436,.31,0x7e512b],
      [.448,0,-.29,.388,.257,0x956338],[.734,0,-.294,.335,.174,0xb48253],
      [.859,0,-.302,.244,.15,0xab713a],[.897,0,-.319,.024,.022,0x965224]],16,158);
    mouth.oval(0,-.176,.5,.384,.135,.422,0x351716);
    mouth.oval(0,-.132,.462,.324,.127,.36,0x852731);
    mouth.oval(0,-.065,.434,.218,.108,.335,0xd95054);
    for(const s of [-1,1]){
      mouth.line([[s*.269,-.16,.679,.073],[s*.248,-.025,.717,.045],[s*.232,.078,.71,.002]],0xe9ce9e,9);
      for(let j=0;j<2;j++)mouth.oval(s*(.05+j*.085),-.106,.807-j*.027,.052,.063,.041,0xfdebc4);
    }
    mouth.add(jaw,mats.wet);chin.add(jaw,mats.fur);
    // Both paws have their own shoulder pivot. The nearer one follows the swimmer.
    for(let s of [-1,1]){
      const claw=node(b,'paw'+s,1.163*s,1.055,-1.08), arm=new Batch(), foot=new Batch();
      arm.form([[-.59,0,.17,.33,.451,0x633919],[-.312,s*.024,.04,.55,.713,0x9c6938],
        [.008,.08*s,0,.631,.707,0xac7842],[.517,s*.128,-.242,.546,.565,0x8b572d],
        [.944,s*.09,-.481,.493,.524,0x744122],[1.207,s*.045,-.6,.511,.469,0x694021],
        [1.502,-s*.032,-.717,.53,.404,0x5a341d],[1.741,-s*.115,-.791,.419,.316,0x452716],
        [1.932,-s*.114,-.895,.24,.18,0x331f16]],18,528,.079);
      for(let i=-2;i<=2;i++){
        const x=i*.208-.082*s,z=1.886-.059*abs(i)**2,y=-.86-.08*cos(i);
        arm.oval(x,y,z,.151,.242,.249,0x4f2c19,.116*i,10,6);
        foot.line([[x,y-.068,z+.107,.099,0x2a180d],[x,y-.123,z+.264,.082,0x695542],
          [x-i*.011,y-.258,z+.396,.049,0xc2a979],[x-i*.026,y-.459,z+.425,.003,0xffe6b6]],0xd1b892,9);
      }
      arm.add(claw,mats.fur);foot.add(claw,mats.wet);
    }
  }
  function eagle(g,mats) {
    const b=node(g,'eagle'), bird=new Batch(), shine=new Batch();
    bird.form([[-1.12,0,.11,.03,.03,0x352d24],[-.75,0,.05,.27,.21,0x453123],
      [-.19,0,.04,.4,.387,0x544438],[.23,0,.05,.389,.432,0x35241e],
      [.59,0,.116,.301,.341,0x4e3628],[.83,0,.09,.09,.12,0x35271e]],16);
    for(let i=-4;i<=4;i++){
      bird.line([[0,0,-.4,.045],[i*.078,.115,-1.275,.114],[i*.113,.175,-1.7+.016*i*i,.038]],i%2?0xf6f4ed:0xd5d7d3);
    }
    bird.form([[.27,0,.155,.299,.331,0x989e9e],[.433,0,.14,.369,.432,0xd3d4cd],
      [.693,0,.17,.331,.381,0xfff9eb],[.963,0,.204,.261,.27,0xfffefa],
      [1.047,0,.193,.192,.173,0xd3d8db]],18,100);
    bird.line([[0,.165,.946,.17,0xda871d],[0,.17,1.131,.152,0xffcc32],
      [0,.135,1.251,.116,0xffb62a],[0,.05,1.334,.075,0xea8f1b],[0,-.103,1.294,.004,0x9b5514]],0xffba16,10);
    for(const s of [-1,1]){
      shine.oval(s*.202,.222,.977,.067,.067,.057,0xffce44);
      shine.oval(s*.195,.216,1.011,.047,.044,.041,0x161314);
      bird.oval(s*.226,.301,.958,.159,.06,.116,0xfffef2,s*.238);
      bird.line([[s*.186,-.139,-.026,.183],[s*.289,-.428,.087,.137],[s*.307,-.638,.295,.066,0xe7a432],
        [s*.32,-.669,.536,.077,0xffc345]],0x634628);
      for(let i=-1;i<=1;i++){
        const x=s*.32+i*.139;
        bird.line([[s*.32,-.653,.457,.058],[x,-.682,.713-.036*abs(i),.043],[x,-.719,.769,.04,0x211d17],
          [x,-.823,.733,.005,0x201712]],0xffbd32);
      }
      const wing=node(b,'wing'+s,s*.231,.143,.155), w=new Batch();
      w.line([[0,0,0,.238],[s*.845,.176,.162,.256],[s*1.828,.157,.233,.181],[s*2.363,.117,.206,.018]],0x433023,10);
      for(let i=0;i<=17;i++){
        const p=i/17, primary=i>=11, x=.041+p*1.948, z=.032+p*.256;
        const xx=x+.28*p+max(0,p-.60)*2.34;
        const dz=1.085-.838*pow(p,5);
        const f=(i-11)/6;
        const outer=primary?.26-.58*sin(PI*f)+.25*f:-.177;
        w.line([[x*s,.152*p,z,.123,0x45342a],[(x+xx)*.5*s,.106*p+outer*.22,z-dz*.52,.137,0x594230],
          [xx*s,outer,z-dz,.036,primary?0x241914:0x2d241d]],0x473325,6);
        w.line([[x*s,.08*p-.022,z+.088,.098],[(x+xx)*.5*s,.11*p-.109+outer*.18,z-dz*.488,.068],
          [(x*.41+xx*.59)*s,.102*p-.136+outer*.23,z-dz*.589,.009]],i%2?0x805e42:0x60452d,6);
        w.line([[x*s,.18*p+.061,z+.109,.11],[(x+xx)*.5*s,.16*p+.122,z-dz*.474,.066],
          [(x*.4+xx*.6)*s,.157*p+.112,z-dz*.62,.008]],i%2?0x6e4e36:0x533720,6);
      }
      w.add(wing,mats.matte);
    }
    bird.add(b,mats.matte); shine.add(b,mats.wet);
  }
  function log(g,mats) {
    const trunk=node(g,'log'), b=new Batch(), ends=new Batch();
    b.form([[-2.29,-.04,-.027,.353,.366,0x714320],[-2.23,-.04,-.027,.426,.419,0xa47741],
      [-1.8,0,-.044,.415,.395,0x60351b],[-1.05,.02,-.027,.369,.389,0x75472b],
      [-.53,.037,.039,.389,.38,0x8b522a],[.06,.013,.023,.376,.348,0x572c13],
      [.849,-.04,.044,.414,.388,0x6b482a],[1.582,-.049,.065,.356,.358,0x8b5e31],
      [2.155,.021,.048,.455,.431,0x694226],[2.32,.04,.047,.39,.372,0x784321]],24,0,.146);
    for(let i=0;i<26;i++) {
      const a=i/26*TAU,x=.392*cos(a),y=.392*sin(a);
      b.line([[x-.034,y-.027,-2.271,.019],[x,y-.016,-1.763,.034],[x+.039,y,-.322,.037],
        [x-.027,y+.04,.583,.031],[x-.02,y+.061,1.571,.024],[x+.043,y+.043,2.197,.019]],i%2?0x492712:0x996130,5);
    }
    for(const s of [-1,1]){
      const x=.041*s,y=.04*s;
      for(let i=0;i<9;i++){
        const r=.39-.048*i;
        ends.oval(x,y,(s>0?2.32:-2.29)+s*i*.009,r,r*.968,.032,i%2?0xd39755:0xb87538,0,20,4);
      }
      const z=s*1.62;
      b.line([[0,.18,z,.2],[.08,.439,z+s*.124,.124],[.117,.573,z+s*.207,.112,0xcb9850],
        [.117,.585,z+s*.207,.003,0xffcb7d]],0x6b391e);
    }
    b.add(trunk,mats.fur); ends.add(trunk,mats.matte);
  }
  function rock(g,mats,seed) {
    const b=new Batch(seed),rand=b.rand, lean=(rand()-.5)*.47;
    // Project strata through rounded granite. A wet waterline, lichen mottling and
    // broken turf on the crown help distinguish this from a glowing recovery eddy.
    const strata=[[-.55,.74],[-.24,.953],[0,1],[.14,1.01],[.23,.993],[.38,.962],[.59,.885],[.781,.803],
      [.91,.742],[.98,.646],[1.012,.57],[1.044,.486],[1.085,.391],[1.118,.24],[1.135,.124],[1.138,.003]];
    b.band(25,strata.length-1,(u,v,i,j)=>{
      if(i===25) {
        const first=b.p.length-75;
        b.point(b.p[first],b.p[first+1],b.p[first+2],
          {r:b.col[first],g:b.col[first+1],b:b.col[first+2]},2,v);
        return;
      }
      const a=TAU*u,[y,w]=strata[j],f=w*(.951+.098*sin(3*a+seed)+.07*sin(5*a+1.7)+.06*sin(8*a+.5)+.089*(rand()-.5));
      const x=f*cos(a),z=f*sin(a);
      const h=y+x*lean+.063*sin(4*a+y*1.6)+rand()*.059;
      const moss=(y+.218*sin(a*6)+.12*rand()>.918)&&j>6;
      const tint=moss?(rand()<.32?0x9aa348:0x596629):j<5?0x485854:rand()<.72?0xabab94:0x7f8379;
      b.point(x+y*.117,h,-z*.88,tint,u*2,v,.53+.69*rand());
    },false);
    for(let j=0;j<38;j++){
      const a=TAU*rand(),r=.46*rand(),x=r*cos(a),z=r*sin(a);
      const h=1.036+x*lean+rand()*.089;
      b.oval(x+.104,h,z,.067+rand()*.152,.053+rand()*.067,.128,
        j%3?0x859028:0x91a044,0,6,3);
      for(let i=0;i<7;i++){
        const off=rand()*.174,y=h+.035,base=b.p.length/3;
        b.point(x+off,y,z,0x4d5617);
        b.point(x+off+.025,y,z+.024,0x536416);
        b.point(x+off+.082*rand(),y+.056+rand()*.167,z-.073*rand(),i%3?0xd4d957:0x97af3b);
        b.i.push(base,base+1,base+2);
      }
    }
    b.add(g,mats.granite);
  }
  function lure(g,mats) {
    const bob=node(g,'lure'), b=new Batch(), eye=new Batch();
    b.oval(0,.413,0,.454,.454,.454,0xf4f1db,0,24,16);
    b.oval(0,.591,0,.423,.351,.423,0xf42c18,0,24,12);
    b.oval(0,.975,0,.111,.233,.11,0xff6433);
    b.oval(0,1.135,0,.103,.116,.102,0xffbe27);
    for(let j=0;j<3;j++) {
      const a=j*TAU/3+.74,x=cos(a),z=sin(a);
      b.line([[0,.17,0,.043],[0,-.542,0,.042],[x*.109,-.671,z*.109,.036],[x*.221,-.687,z*.221,.035],
        [x*.348,-.572,z*.348,.032],[x*.362,-.26,z*.362,.002]],0xc9d0d1);
    }
    eye.oval(-.153,.723,.315,.063,.087,.045,0xffe8d3);
    b.add(bob,mats.wet);eye.add(bob,mats.bright);
  }
  function net(g,mats) {
    const web=node(g,'net'), rim=new Batch(), strings=new Batch(),wrap=new Batch();
    const p=(a,r,d,z)=>[1.885*r*cos(a),1.302*r*sin(a),z,d];
    let loop=[];
    for(let i=0;i<=60;i++)loop.push(p(TAU*i/60,1,.094,0));
    rim.line(loop,0xc06022,8);
    // The opposing helices cross to form diamonds along the entire bag.
    for(let i=0;i<34;i++){
      const a=TAU*i/34;
      for(let sign of [-1,1]){
        const cord=[];
        for(let j=0;j<10;j++) {
          const t=j/9;
          cord.push(p(a+t*.94*sign,1-t**1.72,.016,-t*1.45));
        }
        strings.line(cord,0xf7e8b9,4);
      }
      const l=p(a,1,.065,.066);
      wrap.oval(l[0],l[1],l[2],.059,.057,.071,i%3?0xf1d992:0xf73d11);
    }
    rim.add(web,mats.wet); strings.add(web,mats.matte); wrap.add(web,mats.bright);
  }
  function lineToBank(g,mats,o,route) {
    const net=o.type==='net',s=o.x<0?-1:1, width=net?.069:.011, pole=new Batch();
    const x=route.center(o.s+.6)-route.center(o.s)-o.x+7.7*s;
    const handle=net?[[s*1.72,1.32,0,width],[x,1.8,-.6,width]]:
      [[0,1.013,0,width],[x*.446,1.672,-.245,width],[x,2.8,-.6,width]];
    pole.line(handle,net?0xb87935:0xeaead8,net?7:4);
    pole.add(g,mats.matte);
    g.userData.pivot=[x,net?1.8:2.8];
  }
  function warning(full) {
    const map=texture(256,256,c=>{
      const glow=c.createRadialGradient(128,128,23,128,128,126);
      glow.addColorStop(0,'#50080000');glow.addColorStop(.65,'#f0210e1a');
      glow.addColorStop(.83,'#eb2d1568');glow.addColorStop(1,'#fb462400');
      c.fillStyle=glow;
      c.beginPath(); c.arc(128,128,126,0,full?TAU:PI);c.fill();
      c.setLineDash([24,13]);
      for(const [color,width] of [['#bf3316',11],['#ffc26b',5]]) {
        c.strokeStyle=color;c.lineWidth=width;
        c.beginPath();c.arc(128,128,108,0,full?TAU:PI);c.stroke();
      }
    });
    const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:.75});
    const m=new T.Mesh(new T.PlaneGeometry(1,1),mat);
    m.renderOrder=4;m.rotation.x=-PI/2;m.position.y=.12;return m;
  }
  function animateBear(obj,o,d,p,t) {
    const s=o.x<0?-1:1, stance=obj.getObjectByName('bear'),head=obj.getObjectByName('head');
    const near=obj.getObjectByName('paw'+(-s)),far=obj.getObjectByName('paw'+s);
    const holding=p.caught&&abs(d)<1.2;
    // Raise the leading paw as the fish approaches, strike across the lip, then
    // retract. The opposite paw stays planted during the reach.
    const ready=ease((28-d)/18),strike=ease((5-d)/5.65),done=ease((-d-.7)/3.7);
    const reach=ready*(1-done), lash=strike*reach,shake=holding?sin(34*t):0;
    stance.position.set(s*(.43+.33*ready+2.29*done),-.05+.24*reach-.24*lash+.061*sin(t*3.1),
      -1.39+1.14*reach-.29*lash);
    stance.rotation.y=-s*(.38-.15*lash+.58*done);
    stance.rotation.z=s*(.064*reach+.021*shake);
    const look=clamp(.5+(p.x-o.x)*.081)-.5;
    head.rotation.y=s*.16+look*.51;
    head.rotation.x=.126+.04*sin(t*2.23)-.216*reach+.238*lash+.024*shake;
    obj.getObjectByName('jaw').rotation.x=.09+.375*reach+.068*sin(t*5.8)+.042*shake;
    near.rotation.x=.048-.70*reach+.533*lash+.061*shake;
    near.rotation.y=-s*(.32*reach-.52*lash)+.187*look;
    near.rotation.z=-s*.24*reach;far.rotation.set(.019,-s*.139,s*.117);
    if(holding) {
      stance.position.x+=(p.x-o.x)*.246;
      near.position.x=-s*1.163+(p.x-o.x)*.091;
      near.rotation.y=.29*s+(p.x-o.x)*.24;
    }else near.position.x=-s*1.163;
  }
  function animateEagle(obj,d,t) {
    const b=obj.getObjectByName('eagle'),dive=ease((30-d)/28),out=ease((-d+.19)/3.6);
    const flap=sin(t*8.27);
    b.position.y=.846+(1-dive)*(5.5+.32*flap)+5.67*out;
    b.position.z=-18*(1-dive)+4.91*out;
    b.rotation.x=.39*sin(PI*dive)-.56*out;
    b.rotation.z=.15*cos(t*3.6)*(1-dive);
    for(let sign of [-1,1])obj.getObjectByName('wing'+sign).rotation.z=sign*(.063+.26*dive+.087*sin(t*4)+flap*(.38-.33*dive+.57*out));
  }
  window.makeHazards=function(scene,race) {
    const R=window.River,mats=makeMats(),models=new Map(),marks=[warning(false),warning(true)];
    const kinds={bear,eagle,lure,net,log,rock}, props=[];
    for(const o of race.hazards){
      if(!kinds[o.type])continue;
      const key=o.type==='rock'?o.type+o.s%3:o.type;
      if(!models.has(key)){
        const source=new T.Group();
        kinds[o.type](source,mats,108+o.s%3);models.set(key,source);
      }
      const g=models.get(key).clone();scene.add(g);
      g.position.set(R.center(o.s)+o.x,R.level(o.s+(o.type==='bear'?.75:0)),-o.s);
      if(o.type==='net'||o.type==='lure')lineToBank(g,mats,o,R);
      let arc=null;
      if(o.type==='rock'){
        g.scale.setScalar(o.r); g.rotation.y=o.s*1.23;
      }else if(o.type==='bear')g.scale.setScalar(1.22);
      else {
        arc=marks[o.type==='eagle'?1:0].clone(); g.add(arc);
      }
      g.visible=false;
      props.push({o,g,arc,x:g.position.x,y:g.position.y});
    }
    return function update(t,nextRace) {
      if(nextRace)race=nextRace;
      const p=race.player;
      for(const {o,g,arc,x,y} of props){
        const d=o.s-p.s;
        g.visible=d>=-14&&d<110;
        if(o.type==='bear'&&d<-.75){
          // When the player clears the paw, send the bear back to its ledge.
          // Drop it from the near plane before it can obscure the chase view.
          g.visible=d>-4.3;
          g.position.y=R.level(o.s+.75)-3.9*ease((-d-1.)/3.25);
        }else if(o.type==='bear')g.position.y=R.level(o.s+.75);
        if(!g.visible)continue;
        if(arc){
          arc.visible=d>-.11&&d<43;
          const w=o.r*2.34*(o.type==='eagle'?1+.045*sin(8*t):1);
          arc.scale.set(w,o.type==='eagle'?w*1.14:min(w,3.5),1);
        }
        const a=t*2.62+o.s;
        // After the swimmer passes, the angler pivots the tackle clear of
        // the chase camera. The grip stays in the angler's hand at the pier.
        if(g.userData.pivot) {
          const [px,py]=g.userData.pivot;
          const angle=(o.x>0?-1:1)*ease((.24-d)/5)*.98;
          g.position.x=x+px*(1-cos(angle))+py*sin(angle);
          g.position.y=y+py*(1-cos(angle))-px*sin(angle);
          g.rotation.z=angle;
        }
        if(o.type==='bear')animateBear(g,o,d,p,t);
        else if(o.type==='eagle')animateEagle(g,d,t);
        else if(o.type==='log'){
          const l=g.getObjectByName('log');
          l.position.y=.083+.037*sin(a);
          l.rotation.set(.028*cos(a),PI*.5+.146*sin(o.s)+.046*sin(a*.34),.148*sin(a*.83),'YXZ');
        }else if(o.type==='lure'){
          const bob=g.getObjectByName('lure'); bob.position.y=.081*sin(a*2.15);
          bob.rotation.set(.131*sin(a),.61*sin(a*.54),.103*cos(a));
        }else if(o.type==='net'){
          const web=g.getObjectByName('net');
          web.position.y=1.105+.086*sin(a);
          web.rotation.set(.229+.087*sin(a*.59),-.062*sin(a),.075*(o.x<0?-1:1));
        }
      }
    };
  };
})();
