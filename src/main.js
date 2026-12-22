(async function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const hud=$('hud'),world=$('world'),background=$('background'),poster=$('poster'),controls=$('controls'),main=$('game');
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('river3.'+key)??'null')??fallback;}catch{return fallback;}};
  const save=(k,v)=>{try{localStorage.setItem('river3.'+k,JSON.stringify(v));}catch{}};
  const sound=makeAudio(),ui=makeUI(hud,poster,$('logo'));
  const touch=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0;
  const S={mode:'select',race:null,id:0,hover:'',t:0,turn:0,held:{},count:0,slide:0,dir:1,note:null,
    canFull:!!(document.fullscreenEnabled||document.webkitFullscreenEnabled),
    muted:read('muted',false),zh:read('zh',false),best:read('best',0),newBest:false,
    calm:matchMedia('(prefers-reduced-motion: reduce)').matches,touch,auto:read('auto',touch)};
  sound.mute(S.muted);
  let width,height,pixel,renderer,view,stamp='',lastTime=0,accum=0,dirty=true,leapQueued=false,drag=null;
  let quality=1,lowFrames=0,cleanFrames=0,startStamp=0,suppressClick=null,contextLost=false,returnTo='select';
  const down=new Map(),keys=new Set();
  const raceMode=()=>S.mode==='race'||S.mode==='countdown';
  const say=s=>$('status').textContent=s;
  const label=(en,zh)=>S.zh?zh:en;
  const release=()=>{keys.clear();down.clear();S.held={};leapQueued=false;drag=null;};
  function fail(err){
    console.error(err);$('boot').hidden=false;
    $('boot').textContent=label('The river needs WebGL. Open in a WebGL-enabled browser and reload.','無法啟動 3D 畫面。請在支援 WebGL 的瀏覽器中重新開啟遊戲。');
  }
  function announce(){
    say(window.fishNames[S.id][+S.zh]+label('. Press Enter to race.','，按 Enter 出發。'));
  }
  function setMode(m){
    S.mode=m;dirty=true;stamp='';S.hover='';release();lastTime=0;accum=0;
    if(m==='select'){
      S.slide=S.turn=S.count=0;S.race=S.note=null;S.newBest=false;announce();
    }
    if(m==='pause')say(label('Paused','暫停'));
    if(m==='help')say($('guide').textContent);
    if(m==='loading')say(label('Entering the river…','準備入水…'));
    if(m==='results'){
      const {player:p,score,status}=S.race;
      S.newBest=!!p.finish&&(!S.best||p.finish<S.best);
      if(S.newBest){S.best=p.finish;save('best',S.best);}
      say(status==='timeout'?label('Sunset. Try again!','日落了，再試一次！'):
        label('Place '+p.rank+'. '+p.finish.toFixed(2)+' seconds. Score '+score,'第 '+p.rank+' 名，'+p.finish.toFixed(2)+' 秒，得分 '+score));
    }
  }
  function pick(i){
    const n=(i+5)%5;
    if(n===S.id)return;
    S.dir=(n-S.id+5)%5>2?-1:1;S.slide=S.calm?0:.28;S.id=n;S.turn=0;dirty=true;
    sound.play('change');announce();
  }
  function resizeGL(){
    if(!renderer)return;
    const target=Math.min(pixel,Math.sqrt(2050000/(width*height)))*quality;
    renderer.setPixelRatio(target);renderer.setSize(width,height,false);
  }
  function resize(){
    width=main.clientWidth||innerWidth;height=main.clientHeight||innerHeight;
    pixel=Math.min(window.devicePixelRatio||1,2.25,Math.sqrt(5000000/(width*height)));
    for(const layer of [hud,background]){layer.width=Math.round(width*pixel);layer.height=Math.round(height*pixel);}
    stamp='';dirty=true;resizeGL();
  }
  function setup(){
    renderer=new THREE.WebGLRenderer({canvas:world,alpha:true,antialias:true,powerPreference:'high-performance'});
    renderer.outputEncoding=THREE.sRGBEncoding;
    renderer.physicallyCorrectLights=false;renderer.autoClear=false;
    renderer.setClearColor(0,0);resizeGL();
    view=makeView(renderer,$('sky'));
  }
  function message(value,color,duration=.85,priority=1){
    if(S.note&&S.race.time<S.note.until&&priority<S.note.priority)return;
    S.note={value,color,until:S.race.time+duration,priority};say(value);
  }
  function flushEvents(){
    const {events,player:p,zone}=S.race;
    for(const name of events){
      if(name==='clear'&&(events.includes('near')||events.includes('spillway')))continue;
      sound.play(name);
      if(['splash','leap','assist','escape','hit','dive','bear'].includes(name))view.spray(p,S.calm?10:name==='splash'?60:36);
      switch(name){
        case 'hit':message(label('OUCH!','撞到了！'),'#ffb97b',.58);break;
        case 'near':message(label('Take your furry paws off me!  +250','把你的毛掌拿開！  +250'),'#ffdf74',1.7,4);break;
        case 'escape':message(label('GOT AWAY!','掙脫了！'),'#83fff3',.8,4);break;
        case 'clear':message(label('CLEAN LEAP  +100','漂亮一躍  +100'),'#ffdf74',.9,2);break;
        case 'eddy':message(label('EDDY BOOST  +100','回流加速  +100'),'#83fff3');break;
        case 'ladder':message(label('FISH LADDER  ·  RESTORED','魚道  ·  恢復體力'),'#83fff3',1.2,2);break;
        case 'spillway':message(label('SPILLWAY RUSH  +200','溢洪道衝刺  +200'),'#ffdf74',1.2,2);break;
        case 'checkpoint':message(window.zoneNames[zone][+S.zh],'#fff1b9',1.24,2);break;
      }
    }
    events.length=0;
  }
  function prepare(){
    if(S.mode==='loading')return;
    const tag=++startStamp;
    setMode('loading');sound.play('start');
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(tag!==startStamp||S.mode!=='loading')return;
      try{
        S.race=River.create(S.id);S.note=null;S.newBest=false;
        view.reset(S.race);S.count=3;setMode('countdown');sound.play('tick');
        if(document.hidden||contextLost)setMode('pause');
      }catch(err){fail(err);}
    }));
  }
  function togglePause(){
    if(raceMode()){setMode('pause');sound.play('pause');}
    else if(S.mode==='pause'){
      setMode(S.count>0?'countdown':'race');sound.play('resume');say(label('Resumed','繼續比賽'));
    }
  }
  const holdable=['left','right','swim','leap','dive'];
  function handle(id){
    if(id==='mute'){S.muted=!S.muted;sound.mute(S.muted);save('muted',S.muted);dirty=true;return;}
    if(id==='lang'){
      S.zh=!S.zh;save('zh',S.zh);language();S.note=null;dirty=true;stamp='';
      sound.play('change');if(S.mode==='select')announce();return;
    }
    if(id==='auto'){
      S.auto=!S.auto;save('auto',S.auto);dirty=true;sound.play('change');
      const txt=S.auto?label('AUTO SWIM ON','自動游泳開啟'):label('MANUAL SWIM','手動游泳');
      if(S.mode==='race')message(txt,'#83fff3',1);else say(txt);
      return;
    }
    if(id==='full'){
      if(document.fullscreenElement||document.webkitFullscreenElement)(document.exitFullscreen||document.webkitExitFullscreen)?.call(document)?.catch?.(()=>{});
      else (main.requestFullscreen||main.webkitRequestFullscreen)?.call(main)?.catch?.(()=>{});
      return;
    }
    if(id==='pause'||id==='resume'){togglePause();return;}
    if(id==='back'){
      if(S.mode==='pause')togglePause();
      else if(S.mode==='help')setMode(returnTo);
      else if(S.mode==='results')setMode('select');
      return;
    }
    if(id==='home'){setMode('select');return;}
    if(id==='help'){returnTo=S.mode==='pause'?'pause':'select';setMode('help');sound.play('change');return;}
    if(id==='race'||id==='restart'){prepare();return;}
    if(S.mode==='select'){
      if(id.startsWith('fish')||id.startsWith('dot'))pick(+id.slice(-1));
      else if(id==='prev'||id==='next')pick(S.id+(id==='prev'?-1:1));
    }
  }
  function language(){
    document.documentElement.lang=S.zh?'zh-Hant':'en';
    controls.setAttribute('aria-label',label('Game controls','遊戲操作'));
    $('guide').textContent=label('Choose a swimmer with left and right. Enter starts the race. Hold Up or W to swim. R toggles auto-swim, where holding Up lets you coast. Left and right steer. Hold Space to charge a leap. Down dives. P or Escape pauses. M mutes.',
      '左右鍵選擇魚種，按 Enter 出發。按住上方向鍵或 W 游泳。R 切換自動游泳，自動模式按住上鍵休息。左右鍵轉向，按住空白鍵蓄力跳躍，下鍵潛水。P 或 Esc 暫停，M 靜音。');
  }
  const keymap={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'dive',KeyS:'dive',ArrowUp:'swim',KeyW:'swim',Space:'leap'};
  function held(){
    S.held={};
    for(const action of down.values())S.held[action]=true;
    for(const k of keys)S.held[keymap[k]]=true;
    dirty=true;
  }
  function sync(buttons){
    const keep=new Set(buttons.map(b=>b.id));
    for(const el of [...controls.children])if(!keep.has(el.dataset.id))el.remove();
    for(const b of buttons){
      let el=$('act-'+b.id);
      if(!el){
        el=document.createElement('button');el.id='act-'+b.id;el.dataset.id=b.id;
        el.type='button';controls.append(el);
        el.onpointerenter=e=>{if(e.pointerType!=='touch'){S.hover=b.id;dirty=true;}};
        el.onpointerleave=()=>{if(S.hover===b.id){S.hover='';dirty=true;}};
        el.onpointerdown=e=>{
          sound.unlock();
          if(!holdable.includes(b.id)||!raceMode())return;
          e.preventDefault();el.setPointerCapture(e.pointerId);
          down.set(e.pointerId,b.id);if(b.id==='leap')leapQueued=true;held();
        };
        el.onlostpointercapture=e=>{if(down.delete(e.pointerId))held();};
        el.onclick=e=>{
          if(e.detail)el.blur();
          if(suppressClick===b.id){suppressClick=null;return;}
          sound.unlock();handle(b.id);
        };
      }
      if(el.getAttribute('aria-label')!==b.label)el.setAttribute('aria-label',b.label);
      const css='left:'+b.x+'px;top:'+b.y+'px;width:'+b.w+'px;height:'+b.h+'px';
      if(el.dataset.geo!==css){el.style.cssText=css;el.dataset.geo=css;}
      if(b.id.startsWith('fish')||b.id.startsWith('dot'))el.setAttribute('aria-pressed',String(+b.id.slice(-1)===S.id));
      if(b.id==='auto'||b.id==='mute')el.setAttribute('aria-pressed',String(b.id==='auto'?S.auto:S.muted));
    }
  }
  function draw(dt){
    const race=raceMode()||S.mode==='pause'||S.mode==='results';
    const selecting=S.mode==='select';
    world.hidden=!(race||selecting);background.hidden=!(selecting||S.mode==='help');
    const {buttons,models}=ui.render(S,width,height);
    if(!background.hidden&&!stamp){ui.backdrop(background);stamp='drawn';}
    if(selecting)view.preview(S,width,height,models);
    else if(race)view.draw(S,width,height,dt,quality);
    sync(buttons);dirty=false;
  }
  // Standard-mapped gamepads only. Browser policy can disable this API in
  // an embedded preview, in which case keyboard and touch still work.
  let padAvailable=typeof navigator.getGamepads==='function',previous=0,blockLeap=false;
  const pad={steer:0,swim:false,leap:false,dive:false};
  function readPad(){
    if(!padAvailable)return;
    let g;
    try{g=Array.from(navigator.getGamepads()).find(p=>p&&p.mapping==='standard');}
    catch{padAvailable=false;}
    pad.steer=0;pad.swim=pad.leap=pad.dive=false;
    if(!g){previous=0;return;}
    const button=i=>g.buttons[i]?.pressed;
    const x=g.axes[0]||0;
    let mask=0;
    for(let i=0;i<16;i++)if(button(i))mask|=1<<i;
    if(x<-.62)mask|=1<<14;
    if(x>.62)mask|=1<<15;
    const edge=mask&~previous;
    previous=mask;
    const tap=i=>!!(edge&(1<<i));
    if(!button(0))blockLeap=false;
    if(edge)sound.unlock();
    if(tap(3))handle('auto');
    if(raceMode()){
      if(tap(9)){togglePause();return;}
      pad.steer=button(14)?-1:button(15)?1:Math.sign(x)*Math.max(0,(Math.abs(x)-.16)/.84);
      pad.swim=!!(button(7)||button(12));pad.dive=!!(button(1)||button(13));
      pad.leap=!!button(0)&&!blockLeap;
      if(tap(0))leapQueued=true;
    }else if(S.mode!=='loading'){
      if(tap(0)||tap(9)){
        blockLeap=true;
        handle({select:'race',pause:'resume',help:'back',results:'restart'}[S.mode]);
      }else if(tap(1))handle(S.mode==='pause'?'home':'back');
      else if(tap(2)&&S.mode==='help')handle('back');
      else if(tap(2)&&S.mode==='pause')handle('help');
      else if(S.mode==='select'){
        if(tap(4)||tap(14))handle('prev');
        if(tap(5)||tap(15))handle('next');
        if(tap(2))handle('help');
      }
    }
  }
  function tick(now){
    const dt=lastTime?Math.min(.1,Math.max(0,(now-lastTime)*.001)):0;lastTime=now;
    if(!document.hidden&&!contextLost){
      readPad();
      S.t+=dt;if(S.slide>0)S.slide=Math.max(0,S.slide-dt);
      if(S.mode==='countdown'){
        const before=Math.ceil(S.count);S.count=Math.max(0,S.count-dt);
        // Keep held directions and swim as the countdown ends.
        if(S.count<=0){S.mode='race';sound.play('go');say(label('Go!','出發！'));}
        else if(before!==Math.ceil(S.count))sound.play('tick');
      }
      if(S.mode==='race'){
        const input={steer:((S.held.right?1:0)-(S.held.left?1:0))||pad.steer,dive:!!S.held.dive||pad.dive,
          swim:S.auto!==!!(S.held.swim||pad.swim),leap:leapQueued||!!S.held.leap||pad.leap};
        // Keep a sub-frame tap alive for exactly one simulation tick.
        accum+=dt;
        for(;accum>=1/120&&S.race.status==='race';accum-=1/120){
          S.race.step(1/120,input);leapQueued=false;input.leap=!!S.held.leap||pad.leap;
        }
        flushEvents();
        if(S.race.status!=='race')setMode('results');
        if(dt>.031)lowFrames++;else lowFrames=Math.max(0,lowFrames-1);
        if(dt<.019)cleanFrames++;else cleanFrames=0;
        if(lowFrames>=24&&quality>.63){quality=Math.max(.62,quality-.13);lowFrames=cleanFrames=0;resizeGL();}
        if(cleanFrames>280&&quality<1){quality=Math.min(1,quality+.08);cleanFrames=0;resizeGL();}
      }
      const p=S.race?.player;
      if(p)sound.update(S.mode,Math.max(0,Math.min(1,p.v/21)),S.race.zone,p.stamina*.01,p.y<-.5);
      else sound.update(S.mode);
      if(dirty||raceMode()||S.mode==='select'&&!S.calm)draw(dt);
    }
    requestAnimationFrame(tick);
  }
  addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const key=e.code;
    if(key==='Tab')return;
    if((key==='Space'||key==='Enter')&&e.target.tagName==='BUTTON'&&!raceMode()&&e.target.matches(':focus-visible'))return;
    if(![...Object.keys(keymap),'Escape','Enter','KeyP','KeyM','KeyF','KeyH','KeyR','Digit1','Digit2','Digit3','Digit4','Digit5'].includes(key))return;
    e.preventDefault();sound.unlock();if(e.repeat)return;
    if(key==='KeyM'){handle('mute');return;}
    if(key==='KeyR'){handle('auto');return;}
    if(key==='KeyF'&&S.canFull){handle('full');return;}
    if(key==='Escape'||key==='KeyP'){raceMode()||S.mode==='pause'?togglePause():handle('back');return;}
    if(raceMode()){
      if(keymap[key]){keys.add(key);if(keymap[key]==='leap')leapQueued=true;held();}
      return;
    }
    if(key==='KeyH'){
      if(S.mode==='select'||S.mode==='pause')handle('help');
      else if(S.mode==='help')handle('back');
      return;
    }
    if(key==='Enter'||key==='Space'){
      const id={help:'back',select:'race',results:'restart',pause:'resume'}[S.mode];
      if(id)handle(id);return;
    }
    if(S.mode==='select'){
      if(keymap[key]==='left'||keymap[key]==='right')handle(keymap[key]==='left'?'prev':'next');
      if(key.startsWith('Digit'))pick(Number(key[5])-1);
    }
  });
  addEventListener('keyup',e=>{if(keys.delete(e.code))held();});
  addEventListener('pointerdown',e=>{
    suppressClick=null;
    if(e.pointerType==='touch'&&!S.touch){S.touch=true;S.auto=read('auto',true);dirty=true;}
    const id=e.target.dataset?.id;
    if(S.mode==='select'&&!drag&&(e.target===controls||id?.startsWith('fish'))){
      drag={x:e.clientX,orig:S.turn,button:id,id:e.pointerId,inspect:id==='fish'+S.id};
      e.target.setPointerCapture(e.pointerId);
    }
  });
  addEventListener('pointermove',e=>{
    if(drag?.id===e.pointerId&&drag.inspect){
      S.turn=drag.orig+(e.clientX-drag.x)*.013;dirty=true;
    }
  });
  function lift(e){
    if(drag?.id===e.pointerId){
      const dx=e.clientX-drag.x;
      if(e.type==='pointerup'&&!drag.inspect&&Math.abs(dx)>Math.min(52,.1*width)){
        suppressClick=drag.button;pick(S.id+(dx<0?1:-1));
      }
      drag=null;
    }
    if(down.delete(e.pointerId))held();
  }
  addEventListener('pointerup',lift);addEventListener('pointercancel',lift);
  function suspend(){release();if(raceMode())togglePause();lastTime=0;}
  addEventListener('blur',suspend);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)suspend();
    sound.mute(document.hidden||S.muted);lastTime=0;dirty=true;
  });
  world.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;suspend();});
  world.addEventListener('webglcontextrestored',()=>{
    contextLost=false;try{setup();if(S.race)view.reset(S.race);dirty=true;}catch(err){fail(err);}
  });
  addEventListener('resize',resize);
  try{
    await Promise.all([poster.decode(),$('logo').decode(),$('sky').decode(),
      document.fonts.load('800 64px Barlow').catch(()=>{}),document.fonts.load('800 24px Space').catch(()=>{})]);
    language();resize();setup();setMode('select');$('boot').hidden=true;requestAnimationFrame(tick);
  }catch(err){fail(err);}
})();
