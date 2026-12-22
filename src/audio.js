// Against the Water • an original river jig in 6/8.
// Each line is one bar: bass note, four-string voicing, whistle melody.
// A dash continues the last note. Zero leaves a breath.
(() => {
  'use strict';
  const G = [43,[50,55,59,62]], D = [38,[50,54,57,62]], C = [36,[52,55,60,64]];
  const Em = [40,[52,55,59,64]], Am = [45,[52,57,60,64]], Bm = [35,[50,54,59,62]];
  const F = [41,[53,57,60,65]], B = [35,[51,54,59,63]], Ds = [38,[50,55,57,62]];
  const theme = [
    [G, 79,-1,74,76,79,81], [D, 83,-1,81,74,-1,0],
    [Em,79,-1,74,76,79,83], [C, 84,-1,-1,83,79,76],
    [G, 74,-1,71,74,79,83], [D, 81,-1,78,74,-1,71],
    [C, 72,74,76,79,-1,76], [D, 74,-1,-1,0,74,78],
    [G, 79,-1,74,76,79,81], [Bm,83,-1,81,74,-1,71],
    [C, 72,76,79,84,-1,83], [Em,83,-1,-1,0,79,83],
    [Am,81,76,72,69,72,76], [D, 74,78,81,86,-1,84],
    [G, 83,81,79,74,-1,71], [G, 79,-1,-1,0,0,78]
  ];
  const middle = [
    [Em,76,-1,-1,71,-1,74], [Bm,78,-1,76,74,71,74],
    [C, 79,-1,-1,76,-1,79], [Ds,81,-1,-1,79,78,74],
    [Em,71,76,79,83,-1,79], [Bm,78,-1,74,71,-1,74],
    [C, 72,74,76,79,76,72], [B, 71,-1,-1,0,71,75],
    [Em,76,79,83,88,-1,83], [D, 86,-1,-1,81,78,74],
    [C, 84,-1,79,76,-1,72], [G, 74,-1,71,67,-1,71],
    [F, 72,-1,77,81,-1,77], [C, 76,-1,72,67,72,76],
    [Am,81,76,72,69,72,76], [D, 78,-1,81,86,-1,-1]
  ];
  const tau=2*Math.PI, ratio=n=>2**(n/12), clamp=x=>Math.max(0,Math.min(1,x||0));
  // Generate our own one-shots. Every note, wave and creature is synthesized
  // here once, leaving mixing and playback to the native audio thread.
  function synthesize(ctx) {
    const rate=24000, bank={}, {exp,sin,tanh}=Math;
    let seed=1621;
    const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    function make(key,seconds,fn,room=0) {
      const b=bank[key]=ctx.createBuffer(1,Math.ceil(rate*seconds),rate);
      const a=b.getChannelData(0);
      let low=0,mid=0,last=0;
      for(let i=0;i<a.length;i++){
        const n=2*rnd()-1;
        low+=.032*(n-low);
        mid+=.31*(n-mid);
        a[i]=fn(i/rate,n,low,mid-low,(n-last)*.5);
        last=n;
      }
      // Slapback off the banks. Decorrelate the early reflections by a few ms.
      if(room) for(const delay of [787,1019,1861,2053]){
        let smooth=0;
        for(let i=delay;i<a.length;i++){
          smooth+=.5*(a[i-delay]-smooth);
          a[i]+=room*smooth;
        }
      }
      for(let i=0;i<192;i++) a[a.length-1-i]*=i/192;
    }
    make('marimba',1.4,(t,n,l,m)=>{
      const p=tau*440*t;
      return .81*sin(p)*exp(-5.1*t)+.37*sin(4.012*p)*exp(-19*t)+
        (.12*sin(9.13*p)+.7*m)*exp(-100*t);
    },.117);
    make('harp',2.27,(t,n,l,m,h)=>{
      const p=tau*(220*t+.046*(1-exp(-98*t)));
      return (.53*sin(p)+.27*sin(p*1.004)+.23*sin(2.003*p)*exp(-1.8*t)+
        (.14*sin(3.011*p)+.105*sin(4.023*p)+.087*sin(6.07*p))*exp(-6.4*t))*exp(-2.52*t)
        +(.54*m+.129*h)*exp(-105*t);
    },.102);
    make('flute',1.72,(t,n,l,m)=>{
      const vibrato=sin(31*t)*(1-exp(-9*t)), p=tau*(440*t-.23*(1-exp(-49*t)))+.129*vibrato;
      return ((.72*sin(p)+.18*sin(2*p)+.102*sin(3*p)+.033*sin(4*p))* (1-exp(-110*t))*
        (.97+.031*vibrato)+(.25*l+.134*m)*(exp(-19*t)+.42))*exp(-.67*t);
    },.062);
    make('strings',2.58,(t,n,l,m)=>{
      const p=tau*220*t+.11*sin(34*t);
      const bowed=q=>sin(q)+.46*sin(2*q)+.22*sin(3*q)+.11*sin(4*q)+.079*sin(5*q);
      return (.34*bowed(.996*p)+.29*bowed(p)+.26*bowed(1.005*p)+.05*m)*(1-exp(-10*t))*exp(-.63*t);
    });
    make('bell',2.48,t=>{
      const p=tau*523.251*t;
      return (.56*sin(p)+.32*sin(1.004*p)+.28*sin(2.003*p)*exp(-3*t)
        +.109*sin(5.385*p)*exp(-12*t))*exp(-2.25*t);
    },.107);
    make('bass',1.45,(t,n,l,m)=>{
      const p=tau*(82.407*t+.077*(1-exp(-136*t)));
      return tanh(1.29*sin(p)+(.55*sin(2*p)+.26*sin(3*p)+.19*sin(4*p))*exp(-4.5*t)
        +(.27*sin(7*p)+.31*m)*exp(-52*t))*exp(-2.7*t);
    });
    make('boot',.54,(t,n,l,m)=>tanh(1.87*sin(tau*(54*t+2.2*(1-exp(-95*t))))*exp(-11*t))+.63*m*exp(-115*t));
    make('frame',.87,(t,n,l,m)=>{
      const p=tau*(97*t+1.2*(1-exp(-56*t)));
      return tanh(.92*sin(p)+.43*sin(1.48*p)*exp(-6*t)+.28*sin(2.29*p)*exp(-9*t))*
        exp(-5.8*t)+(1.2*m+.37*n)*exp(-66*t);
    },.08);
    make('snare',.51,(t,n,l,m,h)=>.66*sin(tau*(197*t+.61*(1-exp(-123*t))))*exp(-29*t)
      +(1.53*m+.68*h)*(exp(-24*t)+(t>.015?.67*exp(-19*(t-.015)):0)),.09);
    make('stick',.29,(t,n,l,m)=>((.63*sin(4510*t)+.29*sin(12170*t))*exp(-35*t)+(.4*n+1.1*m)*exp(-95*t)),.13);
    make('shaker',.19,(t,n,l,m,h)=>(h+.51*m)*exp(-39*Math.abs(t-.012)));
    make('crash',1.96,(t,n,l,m,h)=>(h+.67*m+.14*sin(18175*t)*sin(27118*t))*(.89+.11*sin(47*t))*exp(-2.9*t));
    make('brook',3.71,(t,n,l,m,h)=>(1.69*l+.31*m+.061*h)*(.8+.11*sin(13*t)+.08*sin(8*t)));
    make('wake',2.71,(t,n,l,m,h)=>(.75*l+.47*m+.12*h)*
      (.63+.19*sin(27*t+1.2*sin(6*t))+.09*sin(49*t)+.09*sin(96*t)));
    make('depth',3.5,(t,n,l,m)=>2.24*l+.11*m+.048*sin(395*t+1.2*sin(11*t)));
    make('gush',.95,(t,n,l,m,h)=>(1.9*l+.84*m+.28*h)*sin(t*Math.PI/.95)**2);
    make('splash',1.08,(t,n,l,m,h)=>(1.91*l+.89*m+.37*h)*(.83+.14*sin(67*t)+.12*sin(152*t))*
      (1-exp(-112*t))*exp(-4.2*t)+.28*sin(tau*(66*t+2.73*(1-exp(-55*t))))*exp(-19*t));
    // A droplet entrains a shrinking air bubble. Layer them at different depths.
    make('plop',.23,(t,n,l,m)=>.75*sin(tau*(414*t+2630*t*t))*exp(-37*t)+.32*m*exp(-58*t),.09);
    make('bubbles',2.91,(t,n,l,m)=>.37*l+.09*m);
    const foam=bank.bubbles.getChannelData(0);
    for(let i=0;i<109;i++){
      const start=Math.floor(rnd()*(foam.length-6000)), f=190+2020*rnd()**2, v=.05+.14*rnd();
      for(let j=0;j<5600;j++){
        const t=j/rate;
        foam[j+start]+=v*sin(tau*f*(t+5*t*t))*exp(-t*34)*(1-exp(-t*1430));
      }
    }
    let p=0;
    make('growl',1.39,(t,n,l,m)=>{
      p+=tau*(64+26*sin(3.7*t)+6*sin(52*t)+4*sin(71*t)+l*103)/rate;
      const throat=.36*sin(p)+.19*sin(2*p)+.28*sin(4*p)+.18*sin(5*p)+.09*sin(9*p);
      return tanh(throat+.48*l+.47*m*(.62+.38*sin(p)))*(.77+.23*sin(t*41))*
        (1-exp(-15*t))*exp(-1.4*t);
    });
    return bank;
  }

  window.makeAudio = function makeAudio(){
    let ctx, bank, master, music, fx, filter, ambience, timer, next=0, cursor=0;
    let mode='select', silent=false, speed=0, stage=0, stamina=1, dive=false, lastMix=-1;
    const played=Object.create(null);
    const arrangement=m=>m==='race'?'run':(m==='help'||m==='select')?'pool':'';
    function gain(out,v){
      const g=ctx.createGain();
      g.gain.value=v;
      g.connect(out);
      return g;
    }
    function pan(src,out,value){
      if(!value||!ctx.createStereoPanner) return src.connect(out);
      const s=ctx.createStereoPanner();
      s.pan.value=value;
      src.connect(s); s.connect(out);
    }
    function voice(key,t,v,pitch=1,len=0,side=0,dest=music,endPitch=0){
      const src=ctx.createBufferSource(), amp=gain(dest,0);
      src.buffer=bank[key];
      pan(src,amp,side);
      src.playbackRate.setValueAtTime(pitch,t);
      if(endPitch) src.playbackRate.exponentialRampToValueAtTime(endPitch,t+len);
      amp.gain.setValueAtTime(0,t);
      amp.gain.linearRampToValueAtTime(v,t+(key==='flute'?.014:key==='bass'?.005:.0012));
      src.start(t);
      if(len){
        const release=key==='strings'?.265:key==='bass'?.048:.127;
        amp.gain.setValueAtTime(v,t+len);
        amp.gain.exponentialRampToValueAtTime(.00001,t+len+release);
        src.stop(t+len+release+.005);
      }
    }
    function loop(key,side,cut){
      const src=ctx.createBufferSource(), g=gain(master,0), lp=ctx.createBiquadFilter();
      src.buffer=bank[key]; src.loop=true;
      lp.frequency.value=cut;
      src.connect(lp); pan(lp,g,side);
      src.start();
      let volume=-1,rate=-1;
      return (vol,hz)=>{
        if(Math.abs(vol-volume)>.001) g.gain.setTargetAtTime(volume=vol,ctx.currentTime,.083);
        if(Math.abs(hz-rate)>.004) src.playbackRate.setTargetAtTime(rate=hz,ctx.currentTime,.11);
      };
    }
    // 12 sixteenth-notes in a bar. The menu plays a slow harp arrangement.
    // Each section changes timbre, while the jig keeps moving across boundaries.
    function compose(t,k,step){
      const pool=arrangement(mode)==='pool', sprint=stage===5, falls=stage===3;
      const bar=(k/12|0)%16, b=k%12, phrase=(k/192|0)%4;
      const [[bass,voicing],...line]=((phrase%2&&!sprint)?middle:theme)[bar];
      const fill=(bar===7||bar===15)&&b>=6;
      function strum(key,level,len,spread=1){
        voicing.forEach((p,i)=>voice(key,t+i*.009,level,ratio(p-57),len,(i-1.5)*.31*spread));
      }
      function lead(key,level,octave=0){
        const i=b/2, note=line[i];
        if(!note||note<1) return;
        let duration=1;
        while(line[i+duration]===-1) duration++;
        const span=(2*duration-.25)*step, p=ratio(note-69+octave);
        voice(key,t,level*(i%3?.9:1),p,span,-.1);
        voice(key,t+step*3,level*.184,p,span,.58);
        if(!pool && (sprint||falls) && i%3===0) voice('harp',t+.01,.141,p,span,.3);
      }
      if(pool){
        if(!b){
          strum('strings',.063,step*11.5);
          voice('harp',t,.22,ratio(bass-45),step*8,-.32);
        }
        if(!(b%2)) {
          const p=voicing[[0,2,1,3,2,1][b/2]];
          voice('harp',t,b%6?.102:.141,ratio(p-57),step*5,b%4?.46:-.52);
          if(!(bar%2)) lead('marimba',.127,-12);
          else if(b===6||b===0) voice('bell',t,.084,ratio(p-60),0,.25);
        }
        if(bar%4===3 && b===10) voice('bubbles',t,.257,.87,.57,-.34);
        return;
      }
      const build=stage>=2||phrase===2, punch=stage===4||sprint;
      if(!b){
        if(bar%4===0) voice('crash',t,.129,.91,0,.41);
        if(build||bar%4===0) strum('strings',falls?.077:.061,step*11,.91);
        voice('frame',t,.24,bar%2?.85:.72);
      }
      if(!fill && (!b||b===5||(bar%2?b===8:b===9)||(sprint&&b===6)))
        voice('boot',t,b?.31:.395,b?1.15:1);
      if(b===6){
        voice('snare',t,.29,1.04);
        voice('frame',t+.014,.22,1.31,.21,-.17);
      }
      if(fill){
        if(b%2===0||bar===15) voice('frame',t,b%2?.153:.26,1.68-.17*(b-6),.135,(b-8)*.19);
      } else if(b===4||b===10||b===11&&bar%2) {
        voice('stick',t,b===4?.134:.11,b===4?.83:1.09,0,b===4?-.39:.48);
      }
      if(!(b%2)||punch||b===5) voice('shaker',t,b%2?.057:b%6?.119:.086,b%2?1.33:.93,0,b%4?.44:-.37);
      if((b===0||b===6||b===10||b===4&&bar%2)&&!fill){
        const pitch=b===0?bass:b===4?bass+12:b===6?bass+(bar%2?0:7):bass+12;
        voice('bass',t,b===0?.328:.261,ratio(pitch-40),step*(b%6?1.32:3.39));
      }
      if((b===2||b===8||b===5&&punch)&&!fill) strum('harp',b===2?.093:.071,step*(b===2?1.38:2.69));
      if(!(b%2)){
        const note=voicing[[0,1,2,3,2,1][b/2]];
        if(!fill && (b%6||build)) voice('marimba',t,build?.119:.106,ratio(note-69+(punch?12:0)),.185,b%4?.38:-.39);
        if(stage===1||stage===4||phrase===2){
          lead('harp',.168,12);
          if(!(b%6)) lead('flute',.134,-12);
        } else {
          lead('flute',.176);
          if(b===0||b===6) lead('marimba',.116);
        }
      }
      if(stamina<.185&&(b===0||b===2)) voice('boot',t,b?.175:.246,.73,.117);
    }
    function schedule(){
      const t=ctx.currentTime, step=10/(mode==='race'?[131,134,138,140,142,150][stage]:67);
      if(next<t) next=t+.007;
      while(next<t+.215){
        compose(next+(cursor%2?step*.047:0),cursor,step);
        next+=step; cursor=(cursor+1)%768;
      }
    }
    function arrange(reset){
      if(reset) cursor=0;
      if(!ctx) return;
      clearInterval(timer);
      if(music) music.gain.setTargetAtTime(0,ctx.currentTime,.052);
      if(!silent&&arrangement(mode)){
        music=gain(filter,mode==='race'?.853:.811);
        next=ctx.currentTime+.019;
        schedule();
        timer=setInterval(schedule,54);
      }
    }
    function mix(force){
      if(!ctx||silent||(!force&&ctx.currentTime-lastMix<.05)) return;
      lastMix=ctx.currentTime;
      const race=mode==='race', pool=arrangement(mode)==='pool', submerged=race&&dive;
      const white=race&&(stage===2||stage===3||stage===4);
      const current=mode==='pause'?.037:pool?.088:submerged?.052:white?.212:.147;
      const wake=race&&!submerged?speed*(white?.19:.155):0;
      const water=pool?.171:submerged?.34:race?.046:.027;
      ambience[0](current,race?.71+.32*speed:.58);
      ambience[1](current*.74,race?.62+.21*speed:.49);
      ambience[2](wake,.86+speed*.49);
      ambience[3](wake,.71+speed*.34);
      ambience[4](water,submerged?1.02:.83);
      ambience[5](submerged?.38:pool?.297:race?.113:0,submerged?.79:pool?.89:1.19);
      if(force) filter.frequency.setTargetAtTime(submerged?1210:pool?6900:11780,lastMix,.064);
    }
    function update(name,velocity=0,zone=0,energy=1,submerged=false){
      const old=mode, change=dive!==!!submerged||old!==name;
      mode=name; speed=clamp(velocity); stage=Math.max(0,Math.min(5,zone|0));
      stamina=clamp(energy); dive=!!submerged;
      if(arrangement(old)!==arrangement(mode)) arrange(old!=='pause'&&mode!=='pause');
      mix(change);
    }
    function mute(value){
      if(silent===!!value) return;
      silent=!!value;
      if(master){
        master.gain.setTargetAtTime(silent?0:.875,ctx.currentTime,.014);
        arrange(false); mix(true);
      }
    }
    function unlock(){
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio) return;
      if(ctx){
        if(ctx.state!=='running') ctx.resume().catch(()=>{});
        return;
      }
      try{ ctx=new Audio({latencyHint:'interactive'}); }catch(_){ return; }
      ctx.resume().catch(()=>{});
      const comp=ctx.createDynamicsCompressor(), hp=ctx.createBiquadFilter();
      comp.threshold.value=-12; comp.knee.value=10; comp.ratio.value=4;
      comp.attack.value=.003; comp.release.value=.13;
      comp.connect(ctx.destination);
      hp.type='highpass'; hp.frequency.value=29; hp.connect(comp);
      master=gain(hp,silent?0:.875);
      filter=ctx.createBiquadFilter(); filter.frequency.value=8500; filter.connect(master);
      fx=gain(master,.96);
      bank=synthesize(ctx);
      ambience=[loop('brook',-.71,4500),loop('brook',.7,3300),loop('wake',-.53,6400),
        loop('wake',.57,7100),loop('depth',0,376),loop('bubbles',.22,4300)];
      mix(true); arrange(false);
    }

    function play(name){
      if(!ctx||silent) return;
      const t=ctx.currentTime+.006, jitter=.933+Math.random()*.14;
      const minGap={hit:.15,bear:.71,eddy:.55,splash:.118,surge:.4,draft:.56};
      if(t-(played[name]??-1)<(minGap[name]||.042)) return;
      played[name]=t;
      const s=(key,v,p=1,len=0,pan=0,delay=0,end=0)=>voice(key,t+delay,v,p,len,pan,fx,end);
      function chime(notes,gap,v){
        notes.forEach((note,i)=>s('bell',v,ratio(note-72),0,(i-(notes.length-1)*.5)*.21,.01+i*gap));
      }
      function drops(count,vol,rate){
        for(let i=0;i<count;i++) s('plop',vol*(1-i*.64/count),rate*(.62+Math.random()*2.25),0,
          (Math.random()-.5)*1.17,i*(.036+Math.random()*.04));
      }
      switch(name){
        case 'change':
          s('stick',.242,.84*jitter);
          s('plop',.31,1.14*jitter,0,0,.024);
          s('marimba',.14,ratio(5),0,0,.061);
          break;
        case 'start':
          s('frame',.34,1.45);
          s('stick',.29,.77);
          chime([79,81,86],.078,.203); break;
        case 'tick':
          s('frame',.33,.92);
          s('stick',.37,1.24);
          s('marimba',.37,ratio(5),.178); break;
        case 'go':
          s('crash',.186,1.03); s('boot',.346,.8);
          s('splash',.32,1.11); chime([83,86,91],.069,.257); break;
        case 'draft':
          s('gush',.48,1.71,.48,.48,0,.77);
          s('plop',.18,1.27,0,0,.16); break;
        case 'spillway': case 'surge':
          s('gush',.64,.84,.62,-.37,.011,2.64); s('wake',.38,.63,.39,.46,0,1.92);
          drops(4,.14,1.07); break;
        case 'assist': case 'leap':
          s('frame',.269,.83,.155);
          s('splash',.61,1.06);
          s('gush',.58,1.31,.376,.22,0,2.74);
          s('flute',.143,.45,.331,-.14,0,1.79);
          drops(6,.212,1); break;
        case 'splash':
          s('splash',.76,.76*jitter); s('splash',.49,1.24*jitter,0,-.44,.045);
          s('boot',.32,.87); s('bubbles',.49,1.77,.49,.46,.041);
          drops(9,.19,1.2); break;
        case 'dive':
          s('splash',.48,1.73,.443,0,0,.43); s('bubbles',.83,1.2,.68,-.22,.021,.44);
          s('plop',.38,.81,.18,0,.022,.19); break;
        case 'ladder': case 'eddy':
          drops(6,.171,1.31);
          s('gush',.31,.72,.7,.23,0,1.87);
          chime([74,79,83,86],.085,.192); break;
        case 'hit':
          s('frame',.51,.71*jitter); s('stick',.58,.57);
          s('snare',.26,.61,0,-.21,.025);
          s('splash',.57,.92); s('bass',.31,1.71,.257,0,0,.54); break;
        case 'bear':
          s('growl',.67,.93*jitter); s('gush',.47,2.27,.38,.32,.13,1.18);
          s('splash',.41,.78,0,.12,.26); break;
        case 'escape':
          s('gush',.44,1.37); s('splash',.51,1.2);
          chime([74,79,86],.084,.247); break;
        case 'near':
          s('gush',.74,2.7,.39,-.62,0,1.06);
          s('stick',.32,1.2,0,.31,.095);
          chime([83,86,91],.078,.236); break;
        case 'clear':
          s('frame',.27,1.27); chime([79,86],.118,.219); break;
        case 'checkpoint':
          s('crash',.161,.93,0,.24);
          [74,79,83,86].forEach((n,i)=>s('marimba',.252,ratio(n-69),0,(i-1.5)*.24,i*.088));
          s('bell',.211,ratio(14),0,0,.265); break;
        case 'pause': case 'resume':
          s('stick',.252,name==='pause'?.71:1.16);
          s('plop',.213,name==='pause'?.66:1.14,0,0,.035); break;
        case 'finish':
          s('crash',.231,.87); s('frame',.39,.71);
          chime([74,79,83],.069,.168); break;
        case 'win': case 'loss': {
          const win=name==='win', notes=win?[67,74,79,83,81,86,91]:[79,76,74,71,67,64];
          const spacing=win?.114:.209, finish=spacing*(notes.length-1)+.107;
          notes.forEach((n,i)=>s(win?'bell':'harp',.246,ratio(n-(win?72:57)),0,(i-3)*.11,.104+i*spacing));
          (win?G:Em)[1].forEach((n,i)=>s('strings',.124,ratio(n-57),1.535,(i-1.5)*.37,finish+.009*i));
          s('bass',.34,ratio(win?3:0),0,0,finish);
          s('frame',.31,win?.73:.55,0,0,finish);
          if(win) s('crash',.27,.88,0,.27,finish);
          break;
        }
      }
    }
    return {unlock,mute,update,play};
  };
})();
