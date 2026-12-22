// River-relative SI units, +s upstream, +x to screen right.
// A race is deterministic. Graphics, sound and real-time clocks live outside it.
(function (root) {
  'use strict';
  const clamp = (a,b,c) => Math.min(c, Math.max(a,b));
  const smooth = a => {a=clamp(a,0,1);return a*a*(3-2*a);};
  const finish=1200, limit=110, edge=6.3;
  const zones=[0,180,375,590,845,1030,finish];
  const stats=[
    {speed:7,leap:8,stamina:6,power:5},  // Sockeye
    {speed:6,leap:6,stamina:7,power:9},  // Chinook
    {speed:10,leap:7,stamina:5,power:4}, // Coho
    {speed:8,leap:10,stamina:6,power:3}, // Pink
    {speed:5,leap:4,stamina:9,power:10}  // White sturgeon
  ];
  const falls=[
    {s:650,height:2.3,x:2.1},
    {s:730,height:2.7,x:-2.1},
    {s:810,height:3.0,x:1.65},
    {s:925,height:2,x:null}
  ];
  function stage(s){
    for(let i=1;i<6;i++) if(s<zones[i])return i-1;
    return 5;
  }
  function level(s){
    let y=0;
    for(const f of falls){
      if(s<=f.s-.5)break;
      y+=f.height*Math.min(1,s-f.s+.5);
    }
    return y;
  }
  function center(s){
    return 8.3*Math.sin(s*.021)+3.4*Math.sin(s*.038);
  }
  function current(s){
    const flows=[2.35,3.4,5.7,4.8,5.95,3.25];
    let f=flows[0];
    for(let j=1;j<6;j++) f+=(flows[j]-flows[j-1])*smooth((s-zones[j]+9)/18);
    return f+.55*Math.sin(.054*s);
  }
  const widths={rock:1.4,eddy:1.9,log:2.35,lure:.85,net:1.95,eagle:1.85,bear:1.9};
  // An eddy is downstream from its shelter. Its offset leaves a line round the rock.
  const map=[
    [39,0,'eddy'],[54,2.75,'rock'],[85,-2.9,'rock'],
    [116,1.1,'log'],[147,-2,'eddy'],[162,-4.3,'rock',1.6],
    [205,-1.5,'lure'],[228,2.7,'net'],[253,-2.2,'eddy'],[267,-4.25,'rock'],
    [290,.7,'lure'],[313,-3.55,'net'],[337,1.65,'eddy'],[351,4.2,'rock'],[352,-1.7,'lure'],
    [387,0,'log'],[413,-2.65,'eddy'],[427,-4.3,'rock'],[427,1.95,'rock',1.55],
    [452,-1.45,'eagle'],[475,2.9,'eddy'],[490,4.45,'rock'],[490,-2.3,'rock',1.65],
    [515,1.25,'log'],[536,-2.65,'eddy'],[551,-4.7,'rock',1.6],[551,.5,'rock',1.25],
    [574,2.875,'eagle'],
    [606,-2.4,'eddy'],[620,-4.95,'rock'],[686,2.8,'eddy'],[699,4.95,'rock'],
    [765,-2.8,'eddy'],[779,-4.9,'rock'],
    [865,2.6,'eddy'],[879,4.95,'rock'],[951,3.05,'log'],[980,-1.4,'eddy'],
    [995,-4.15,'rock'],[1007,1.65,'eagle'],
    [1054,2.8,'eddy'],[1068,4.8,'rock'],[1068,-2.65,'rock',1.25],
    [1096,1.45,'log'],[1126,-2,'eddy'],[1140,-4.45,'rock'],[1161,.7,'eagle']
  ];
  for(const f of falls)if(f.x!=null)map.push([f.s,f.x,'bear']);
  map.sort((a,b)=>a[0]-b[0]);
  function swimmer(id,index){
    return {
      id,index,s:[0,4.3,4.8,9.3,11.7,-4.5,-5.2,-9][index],
      x:[0,-2.7,2.7,-.15,4.6,-3.5,3,.75][index],
      y:0,dy:0,v:0,vx:0,stamina:100,charge:0,rank:1,caught:0,hit:0,
      draft:false,finish:0,boost:0,air:false,dive:false,swim:false,
      held:false,lock:false,recover:0,wait:0,assist:false,fall:0,
      lane:0,controller:0,jumpMark:-1,lastDraft:-2
    };
  }
  class Race {
    constructor(id){
      this.time=0;this.limit=limit;this.status='race';this.events=[];
      this.score=this.hits=this.eddies=this.near=this.clears=this.zone=0;
      this.hazards=map.map(([s,x,type,r])=>({s,x,type,r:r||widths[type],used:0,mask:0}));
      // Exactly one sturgeon in every field, even when selected.
      const field=[0,1,2,3,4,1,3,2];
      field.splice(field.indexOf(id),1);
      this.racers=[id,...field].map(swimmer);
      this.player=this.racers[0];this.rank();
    }
    emit(p,event){if(!p.index)this.events.push(event);}
    rank(){
      for(const p of this.racers){
        p.rank=1;
        for(const b of this.racers){
          if(b===p)continue;
          if(p.finish?b.finish&&b.finish<p.finish:b.s>p.s)p.rank++;
        }
      }
    }
    leap(p,amount,assist=false){
      if(p.air||p.caught||p.recover>0&&!assist)return;
      const stat=stats[p.id];
      p.air=true;p.dive=false;p.y=Math.max(0,p.y);
      p.dy=10.75+.25*stat.leap+amount*2.05;
      p.v=Math.max(p.v+1.25+amount,13.75);
      p.stamina=Math.max(0,p.stamina-(assist?0:6));
      p.charge=0;p.assist=assist;p.wait=0;
      this.emit(p,assist?'assist':'leap');
    }
    // CPU sees the same rocks and current as a human swimmer. Each lane choice
    // persists for a short reaction interval, including any misjudgments.
    cpu(p,h){
      const i=p.index,t=this.time;
      p.controller-=h;
      if(p.controller<=0){
        p.controller=.13+.014*i;
        let x=2.55*Math.sin(.75*t+i*3.8)+2.25*Math.sin(.43*t+i*17.7);
        for(const a of this.hazards){
          const d=a.s-p.s;
          if(d<-.9||a.mask&(1<<i))continue;
          if(d>22)break;
          if(a.type==='eddy'){
            if(Math.abs(p.x-a.x)<3.4||p.stamina<42)x=a.x;
          }else if(a.type==='bear')x=-Math.sign(a.x)*(1+Math.sin(i)*1.4);
          else if(Math.cos(a.s*1.2+i*19)>.6-i*.052){
            if(d<9&&Math.abs(a.x-p.x)<a.r+.55&&i%2&&a.type!=='eagle'&&p.jumpMark!==a.s){
              this.leap(p,.25);p.jumpMark=a.s;
            }
            x=p.x;
          }else{
            let best=Infinity;
            for(let target=-5.5;target<=5.5;target+=.5){
              if(Math.abs(target-a.x)<a.r+.85)continue;
              const cost=Math.abs(target-p.x)+.38*Math.abs(x-target);
              if(cost<best){x=target;best=cost;}
            }
          }
          break;
        }
        const f=falls[p.fall],d=f?f.s-p.s:Infinity;
        if(d<30&&f.x===null)x=i%2?-2.8:2.8;
        if(d<13.6+Math.sin(i*7+p.fall)*2.5&&d>0&&p.jumpMark!==f.s&&!(p.fall===3&&x<0)){
          this.leap(p,.85);p.jumpMark=f.s;
        }
        p.lane=x;
      }
      return clamp((p.lane-p.x)*.8,-.94,.94);
    }
    controls(p,h,input){
      const held=!!input.leap;
      const down=held&&!p.held;
      const up=!held&&p.held;
      p.held=held;
      if(p.caught>0){
        if(down){p.caught=Math.max(.001,p.caught-.55);p.lock=true;}
        p.charge=0;
      }else if(!p.air&&!p.lock&&!p.recover&&(held||up)){
        if(held)p.charge=Math.min(1,p.charge+h/.52);
        if(p.charge>=1||(up&&p.charge>0)){
          this.leap(p,p.charge);p.lock=held;
        }
      }
      if(!held)p.lock=false;
      const diving=!!input.dive&&!p.air&&!p.caught&&!held;
      if(diving&&!p.dive)this.emit(p,'dive');
      if(!diving&&p.dive)this.emit(p,'splash');
      p.dive=diving;
      if(input.swim&&!p.swim)this.emit(p,'surge');
      p.swim=!!input.swim;
      const draft=p.swim&&!p.air&&!p.dive&&p.v>6&&this.racers.some(b=>
        b.index&&!b.finish&&b.s>p.s+1.6&&b.s<p.s+9.8&&Math.abs(p.x-b.x)<1.55&&Math.abs(b.y)<.6);
      if(draft&&!p.draft&&this.time-p.lastDraft>1.8){
        this.emit(p,'draft');p.lastDraft=this.time;
      }
      p.draft=draft;
      return clamp(input.steer||0,-1,1);
    }
    contact(p){
      const me=!p.index;
      for(const o of this.hazards){
        const d=o.s-p.s;
        if(d>2.5)break;
        if(d<-2.5||o.mask&(1<<p.index)||o.type==='bear')continue;
        const x=p.x-o.x,dx=Math.abs(x);
        if(o.type==='eddy'){
          if(dx*dx+d*d>o.r*o.r||p.y>.5)continue;
          p.stamina=Math.min(100,p.stamina+32);p.boost=1.2;
          if(me){this.eddies++;this.score+=100;this.events.push('eddy');}
        }else{
          if(Math.abs(d)>(o.type==='rock'?o.r:.7)||dx>o.r+.35)continue;
          if(o.type==='rock'&&Math.hypot(dx,d)>o.r+.35)continue;
          const above={rock:o.r*1.2,log:.65,lure:1.15,eagle:8,net:2.5}[o.type];
          if(p.y>above||(p.y<-.64&&o.type!=='rock')){
            if(me)this.score+=35;
          }else if(!p.hit){
            const power=stats[p.id].power;
            p.hit=.6;p.boost=0;p.v*=.25+power*.045;
            p.stamina=Math.max(0,p.stamina-14+power);
            p.vx=(x>=0?1:-1)*(10-power*.52);
            if(me){this.hits++;this.events.push('hit');}
          }
        }
        o.mask|=1<<p.index;if(me)o.used=1;
      }
    }
    crest(p,f,ladder){
      const me=!p.index;
      p.fall++;p.wait=0;
      if(f.x===null){
        if(ladder){
          p.stamina=Math.min(100,p.stamina+24);this.emit(p,'ladder');
        }else if(!p.assist){
          p.boost=2.6;this.emit(p,'spillway');
          if(me)this.score+=200;
        }
      }else{
        const distance=Math.abs(p.x-f.x);
        // The paw spans a 3.8 m lane and reaches two metres above the lip.
        if(distance<2.25&&p.y<2.05){
          p.caught=1.65;p.v=p.vx=p.dy=0;p.air=false;p.y=.7;p.boost=0;
          p.stamina=Math.max(0,p.stamina-9);p.lock=true;
          if(me){this.hits++;this.events.push('bear');}
        }else if(!p.assist&&distance<3.55){
          if(me){this.near++;this.score+=250;this.events.push('near');}
        }
      }
      if(!p.caught&&!p.assist&&!ladder){
        p.boost=Math.max(p.boost,.95);
        if(me){this.score+=100;this.clears++;this.events.push('clear');}
      }
      p.assist=false;
    }
    move(p,h,input){
      if(p.finish){p.s+=h*8;return;}
      const i=p.index,stat=stats[p.id];
      p.recover=Math.max(0,p.recover-h);p.hit=Math.max(0,p.hit-h);p.boost=Math.max(0,p.boost-h);
      if(i)p.swim=true;
      const axis=i?this.cpu(p,h):this.controls(p,h,input);
      if(p.caught>0){
        p.caught=Math.max(0,p.caught-h);
        if(!p.caught){
          p.air=true;p.dy=3;p.v=10;p.boost=.58;this.emit(p,'escape');
        }
        return;
      }
      const f=falls[p.fall],d=f?f.s-p.s:Infinity;
      const ladder=p.fall===3&&p.x<0;
      const flow=current(p.s);
      // Draft and a fresh wake both reduce effort. Coasting recovers stamina,
      // but a swimmer releasing the stroke eventually drifts downstream.
      if(!p.air){
        const drain=(2+flow*.55)*(1.45-.07*stat.stamina);
        const rate=!p.swim?20-stat.power*.6:p.draft?2:p.boost?1:p.dive?-drain*.5:-drain;
        p.stamina=clamp(p.stamina+h*rate,0,100);
      }
      const stream=flow*(1.25-.041*stat.power);
      let target=(p.swim?18.08+.26*(stat.speed-5):0)-stream;
      if(i){
        const skill=[0,.37,.22,.10,-.15,-.37,-.65,-.92][i];
        const end=smooth((p.s-1000)/190);
        const gap=this.player.s-p.s;
        // Bounded stretch and release keeps a pack near the player. The lead
        // is decided on the final straight, where pacing assistance fades.
        const band=clamp((gap+(i<4?15-3*i-4*smooth((p.s-560)/280):5-2*i)+Math.sin(this.time*.31+i*1.83)*4.9)*.178,-1.55,4.4)*(1-end);
        target=17.3-.91*flow+skill+band+Math.sin(this.time*.89+i*1.55)*1.55-.32*end;
        if(p.stamina<8)target-=.6;
      }else{
        if(p.swim)target-=3.75*(1-smooth(p.stamina/14));
        if(p.dive)target-=2.7;
        if(p.draft)target+=1.25;
      }
      if(p.boost>0)target+=i?2.3:3.25;
      if(p.hit>.22)target*=.58;
      if(p.air)target=Math.max(target,p.v-.3,p.swim?12.8:7.6);
      if(ladder&&d<19&&!p.air)target=Math.min(target,10.8);
      p.v+=clamp(target-p.v,-h*(p.air?2:21),h*(p.boost?22:14));
      const handling=8.35+stat.leap*.25;
      const speedX=axis*handling*(p.air?.47+.052*stat.leap:1);
      p.vx+=(speedX-p.vx)*(1-Math.exp(-h*(p.hit>.44?3.8:p.air?7:12)));
      p.x+=p.vx*h;
      if(Math.abs(p.x)>edge){
        p.x=clamp(p.x,-edge,edge);
        if(Math.abs(p.vx)>6.2&&p.v>12)p.v*=.93;
        p.vx*=.2;
      }
      const oldLevel=level(p.s);
      if(p.air){
        p.y+=p.dy*h-9*h*h;p.dy-=18*h;
      }else{
        p.y+=((p.dive?-1.18:0)-p.y)*(1-Math.exp(-10*h));p.dy=0;
      }
      let next=p.s+p.v*h;
      // Missed jumps stall at the foamy foot. A held stroke is enough to
      // eventually scramble up, or the player can leap immediately.
      if(f&&!ladder&&next>=f.s-.58&&p.s<f.s&&p.y+oldLevel<level(f.s+.5)-.08){
        next=f.s-.58;p.v=0;p.wait+=h;
        if(p.swim&&p.wait>.97&&!p.air)this.leap(p,.9,true);
      }else if(p.s>=0&&d>1)p.wait=0;
      const lower=p.fall===0?0:falls[p.fall-1].s+.5;
      if(next<lower&&p.s>=lower){next=lower;p.v=Math.max(0,p.v);}
      if(p.air)p.y-=level(next)-oldLevel;
      p.s=next;
      if(f&&p.s>=f.s+.5)this.crest(p,f,ladder);
      if(p.air&&p.y<=0&&p.dy<0){
        p.air=false;p.y=p.dy=0;p.recover=.22;
        this.emit(p,'splash');
      }
      this.contact(p);
      if(p.s>=finish)p.finish=this.time-(p.s-finish)/Math.max(1,p.v);
    }
    separate(){
      const n=this.racers.length;
      for(let i=0;i<n-1;i++)for(let j=i+1;j<n;j++){
        const a=this.racers[i],b=this.racers[j],ds=a.s-b.s;
        if(Math.abs(ds)>2.55||a.finish||b.finish||Math.abs(a.y-b.y)>.76||a.caught||b.caught)continue;
        const dx=a.x-b.x+center(a.s)-center(b.s);
        const space=.96*Math.sqrt(1-ds*ds/(2.55*2.55));
        if(Math.abs(dx)>=space)continue;
        const weight=(i?.5:.21)+.017*(stats[b.id].power-stats[a.id].power);
        const shift=(dx>=0?1:-1)*(space-Math.abs(dx));
        const da=clamp(shift*weight,-edge-a.x,edge-a.x);
        const db=clamp(da-shift,-edge-b.x,edge-b.x);
        a.x=clamp(a.x+shift+db,-edge,edge);b.x+=db;
      }
    }
    step(dt,input={}){
      // Subdivide slow frames so taps, lures and the top of a fall cannot be skipped.
      while(dt>1e-9&&this.status==='race'){
        const h=Math.min(dt,1/90,limit-this.time);dt-=h;
        this.time+=h;
        for(const r of this.racers)this.move(r,h,input);
        this.separate();this.rank();
        const p=this.player;
        if(this.zone<5&&p.s>=zones[this.zone+1]){
          this.zone++;this.events.push('checkpoint');
        }
        if(p.finish){
          this.status='finish';this.time=p.finish;
          this.score+=Math.round(500*(9-p.rank)+p.stamina*4+65*(limit-p.finish));
          this.events.push(p.rank===1?'win':'finish');
        }else if(this.time>=limit){
          this.status='timeout';this.events.push('loss');
        }
      }
    }
  }
  const api={finish,limit,zones,falls,stats,stage,level,center,current,create:(id=0)=>new Race(id)};
  root.River=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
