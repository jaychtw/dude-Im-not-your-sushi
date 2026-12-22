'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const noop=()=>{};
// A deterministic frame clock tests the real controller and simulation, with
// only the presentation, device and storage APIs substituted.
function harness(touch){
  const elements=new Map(),events={},timers=[],store=new Map(),played=[];
  function element(id){
    const el={id,style:{},dataset:{},children:[],attrs:{},
      clientWidth:touch?390:1366,clientHeight:touch?844:768,
      setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return this.attrs[k];},
      append(child){this.children.push(child);elements.set(child.id,child);child.parent=this;},
      remove(){elements.delete(this.id);this.parent.children=this.parent.children.filter(e=>e!==this);},
      blur:noop,addEventListener:noop,setPointerCapture:noop,decode:async()=>{}
    };
    if(id)elements.set(id,el);return el;
  }
  'hud world game background poster sky logo controls guide status boot'.split(' ').forEach(element);
  let state,frames=0;
  const find=id=>elements.get('act-'+id);
  const menu='auto lang mute prev next fish0 fish1 fish2 fish3 fish4 race help';
  const race='pause left right swim dive leap';
  const layouts={select:menu,help:'back',race,countdown:race,pause:'home resume restart auto',results:'home restart',loading:''};
  const pads=[];
  const env={console,document:{getElementById:id=>elements.get(id),createElement:()=>element(),documentElement:{},
      fonts:{load:async()=>{}},addEventListener:(k,f)=>events[k]=f},
    localStorage:{setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)},matchMedia:q=>({matches:touch&&q.includes('coarse')}),
    navigator:{maxTouchPoints:touch?2:0,getGamepads:()=>pads},
    requestAnimationFrame:cb=>timers.push(cb),addEventListener:(k,f)=>events[k]=f,
    THREE:{WebGLRenderer:class{setPixelRatio(){}setSize(){}clear(){}setClearColor(){}}},
    makeAudio:()=>({update:noop,play:name=>played.push(name),mute:noop,unlock:noop}),
    makeView:()=>({reset:noop,draw:noop,spray:noop,preview:noop}),
    fishNames:Array.from({length:5},(_,i)=>['Fish '+i,'魚'+i]),
    zoneNames:Array.from({length:6},(_,i)=>['Zone '+i,'區'+i]),
    makeUI:()=>({backdrop:noop,render(s){
      state=s;
      return {models:[],buttons:layouts[s.mode].split(' ').filter(Boolean).map(id=>({id,label:id,x:0,y:0,w:50,h:50}))};
    }})
  };
  env.window=env;const ctx=vm.createContext(env);
  const run=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/'+file+'.js'),'utf8'),ctx,{filename:file+'.js'});
  run('race');
  const tick=(n=1)=>{for(let i=0;i<n;i++){frames++;for(const cb of timers.splice(0))cb(1000*frames/30);}};
  const down=code=>events.keydown({code,preventDefault:noop,target:{tagName:'BODY'}});
  const up=code=>events.keyup({code});
  return {ready:run('main'),find,events,tick,store,played,down,up,pads,state:()=>state,status:()=>elements.get('status').textContent,
    click(id){const el=find(id);assert.ok(el,'expected action '+id);el.onclick({detail:1});tick(4);},
    press(code){down(code);tick(2);up(code);tick();}
  };
}
test('selection, keyboard steering, short leap tap, pause and retry',async()=>{
  const h=harness(false);await h.ready;h.tick();
  assert.equal(h.state().auto,false);
  h.click('help');h.click('back');
  const initial=h.status();
  h.click('fish4');assert.notEqual(h.status(),initial);
  h.click('next');assert.equal(h.status(),initial);
  h.press('Digit3');h.press('Enter');h.tick(100);
  const r=h.state().race,p=r.player;
  assert.equal(h.status(),'Go!');
  assert.equal(p.id,2);
  h.down('KeyW');h.down('KeyA');h.tick(13);
  h.up('KeyA');assert.ok(p.x<0&&p.s>0);
  h.down('Space');h.up('Space');h.tick(2);assert.ok(p.y>0);
  h.press('Escape');const t=r.time;h.tick(32);
  assert.equal(r.time,t);assert.equal(h.status(),'Paused');
  h.click('resume');h.tick(3);assert.equal(p.swim,false);
  h.press('KeyP');h.click('restart');
  assert.notEqual(h.state().race,r);assert.equal(h.state().race.time,0);
  h.click('pause');h.click('home');assert.ok(h.find('race'));
});
test('standard gamepad selection, start, analog steering, charge and pause',async()=>{
  const h=harness(false);await h.ready;h.tick();
  const g={mapping:'standard',axes:[0],buttons:Array.from({length:16},()=>({pressed:false}))};
  h.pads.push(g);
  const press=i=>{g.buttons[i].pressed=true;h.tick();g.buttons[i].pressed=false;h.tick();};
  press(2);assert.equal(h.state().mode,'help');
  press(2);assert.equal(h.state().mode,'select');
  press(5);assert.notEqual(h.state().id,0);
  press(4);assert.equal(h.state().id,0);
  press(0);h.tick(104);assert.equal(h.state().mode,'race');
  const p=h.state().race.player;
  g.buttons[7].pressed=true;g.axes[0]=.57;h.tick(10);
  assert.ok(p.x>0&&p.vx<6&&p.v>0);
  press(0);assert.ok(p.air);
  press(9);assert.equal(h.state().mode,'pause');
  press(0);assert.equal(h.state().mode,'race');
  press(9);assert.equal(h.state().mode,'pause');
  press(2);assert.equal(h.state().mode,'help');
  press(2);assert.equal(h.state().mode,'pause');
  press(1);assert.equal(h.state().mode,'select');
  g.axes[0]=0;g.buttons[7].pressed=false;
  press(3);assert.equal(h.state().auto,true);
  press(0);h.tick(3500);assert.equal(h.state().mode,'results');
  press(0);h.tick(102);assert.equal(h.state().mode,'race');
  press(1);assert.equal(h.state().mode,'race');
  h.tick(3500);assert.equal(h.state().mode,'results');
  press(1);assert.equal(h.state().mode,'select');
});
test('portrait multi-touch, auto-coast, language, sound and focus loss',async()=>{
  const h=harness(true);await h.ready;h.tick();
  assert.equal(h.state().auto,true);
  h.click('lang');h.click('mute');
  assert.equal(h.store.get('river3.zh'),'true');
  assert.equal(h.store.get('river3.muted'),'true');
  h.click('fish4');h.click('race');h.tick(102);
  const p=h.state().race.player;assert.equal(p.id,4);assert.equal(p.swim,true);
  const touch=(id,pointerId)=>h.find(id).onpointerdown({pointerId,preventDefault:noop});
  touch('left',1);touch('dive',2);touch('swim',3);
  h.tick(6);assert.ok(p.x<-.5&&p.y<-.5&&!p.swim);
  h.events.pointercancel({pointerId:1});h.events.pointerup({pointerId:2});
  h.events.pointerup({pointerId:3});h.tick(5);assert.ok(p.swim&&!p.dive);
  touch('leap',4);h.tick(10);assert.ok(p.charge>.5);
  h.events.pointerup({pointerId:4});h.tick(2);assert.ok(p.air);
  h.events.blur();h.tick(2);assert.ok(h.find('resume'));
  h.click('home');h.click('fish0');h.click('race');h.tick(100);
  assert.equal(h.state().race.player.id,0);
});
test('swipe, inspect, full auto race, score persistence, sunset and restart',async()=>{
  const h=harness(false);await h.ready;h.tick();
  h.events.pointerdown({target:h.find('fish0'),clientX:120,pointerId:1});
  h.events.pointermove({clientX:260,pointerId:1});h.events.pointerup({type:'pointerup',clientX:260,pointerId:1});
  assert.ok(h.state().turn>1);
  h.events.pointerdown({target:h.find('fish1'),clientX:620,pointerId:2});
  h.events.pointerup({type:'pointerup',clientX:420,pointerId:2});
  assert.equal(h.state().id,1);
  h.press('KeyR');assert.equal(h.store.get('river3.auto'),'true');
  h.click('race');h.tick(3500);
  assert.equal(h.state().mode,'results');assert.equal(h.state().race.status,'finish');
  const best=+h.store.get('river3.best');assert.ok(best>70&&best<=110);
  h.click('restart');h.press('KeyR');h.tick(3500);
  assert.equal(h.state().race.status,'timeout');assert.equal(+h.store.get('river3.best'),best);
  h.click('home');assert.equal(h.state().mode,'select');
});
