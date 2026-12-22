'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const River=require('../src/race.js');
const stroke={swim:true};
const charge={swim:true,leap:true};
const h=1/120;

// A deliberately simple player. Reassess the line every 100 ms, hold digital
// steering, collect the eddies, and launch a charged jump through the gates.
function drive(r){
  const p=r.player, lip=River.falls[p.fall];
  let target=p.x,leap=false,dive=false;
  if(lip&&lip.s-p.s<31&&lip.s>p.s){
    target=lip.x===null?2:-.9*Math.sign(lip.x);
    if(!p.air&&lip.s-p.s<19.5)leap=true;
  }else{
    for(const obj of r.hazards){
      const d=obj.s-p.s;
      if(obj.used||d< -1||obj.type==='bear')continue;
      if(d>22)break;
      if(obj.type==='eddy'){target=obj.x;break;}
      if(d<19&&Math.abs(obj.x-p.x)<obj.r+.8){
        if(obj.type==='rock')target=obj.x>0?-2.1:2.1;
        else if(d<6)dive=true;
        break;
      }
    }
  }
  const delta=target-p.x-p.vx*.075;
  return {swim:true,steer:Math.abs(delta)>.57?Math.sign(delta):0,leap,dive};
}

for(const [id,name] of ['Sockeye','Chinook','Coho','Pink','White sturgeon'].entries()){
  test(name+' can win a full race on steering, stroke, dive and leap alone',()=>{
    const race=River.create(id);
    assert.equal(race.racers.length,8);
    assert.equal(race.racers.filter(p=>p.id===4).length,1);
    assert.equal(race.player.id,id);
    assert.equal(race.player.rank,5);
    let input,lead=0;
    for(let i=0;i<=(River.limit+1)/h&&race.status==='race';i++){
      if(i%12===0)input=drive(race);
      race.step(h,input);
      if(i%12===0){
        lead=Math.max(lead,race.player.s-Math.max(...race.racers.slice(1).map(p=>p.s)));
        for(const p of race.racers){
          assert.ok(Math.abs(p.x)<=6.3001);
          assert.ok(Number.isFinite(p.s)&&p.y>=-1.2&&p.y<7);
          assert.ok(p.stamina>=0&&p.stamina<=100);
          assert.ok(p.charge>=0&&p.charge<=1);
          assert.ok(p.rank>=1&&p.rank<=8);
        }
      }
    }
    assert.equal(race.status,'finish');
    assert.equal(race.player.rank,1);
    assert.ok(race.time>=70&&race.time<95);
    assert.ok(lead<25,'the pack remains close');
    assert.equal(race.events.filter(e=>e==='checkpoint').length,5);
    assert.equal(race.events.filter(e=>e==='win').length,1);
    assert.ok(!race.events.includes('assist'));
    assert.ok(race.events.includes('spillway'));
    assert.ok(race.near>=1&&race.clears===4);
    assert.ok(race.score>4000&&race.eddies>6);
    const time=race.time;
    race.step(1,stroke);
    assert.equal(race.time,time);
  });
}

function isolate(s,x=0,id=0){
  const race=River.create(id);
  race.racers=[race.player];
  Object.assign(race.player,{s,x,v:14.2,fall:River.falls.filter(f=>s>f.s+.5).length});
  race.zone=River.stage(s);
  return race;
}

test('river stages, ramps, water and collision centers share the same distances',()=>{
  const r=River.create();
  assert.equal(River.zones.length,7);
  assert.equal(River.zones[6],River.finish);
  assert.equal(River.stage(-10),0);
  assert.equal(River.stage(River.finish+10),5);
  assert.ok(r.hazards.every((o,i,a)=>i===0||o.s>=a[i-1].s));
  for(const f of River.falls){
    const delta=River.level(f.s+.5)-River.level(f.s-.5);
    assert.ok(Math.abs(delta-f.height)<1e-6);
    if(f.x!=null)assert.ok(r.hazards.some(o=>o.type==='bear'&&o.x===f.x&&o.s===f.s));
  }
  for(let s=0;s<River.finish;s++){
    assert.ok(Math.abs(River.center(s+1)-River.center(s))<.31);
    assert.ok(River.current(s)>0);
  }
});

test('swimming costs stamina, coasting in rapids restores it and causes backsliding',()=>{
  const race=isolate(390);
  race.hazards=[];
  race.step(1,stroke);
  const cost=race.player.stamina;
  assert.ok(cost<96);
  race.step(1);
  const position=race.player.s;
  race.step(.3);
  assert.ok(race.player.stamina>cost);
  assert.ok(race.player.s<position);
  assert.ok(race.player.v<0);
});

test('calm eddies are personal, single-use stamina and speed rewards',()=>{
  const r=isolate(36);
  r.player.stamina=34;
  r.step(.4,stroke);
  assert.ok(r.player.boost>0&&r.player.stamina>60);
  assert.equal(r.eddies,1);
  assert.equal(r.hazards[0].used,1);
  r.player.s=36;r.step(.4,stroke);
  assert.equal(r.eddies,1);
});

test('diving clears logs, lures, nets and eagles but cannot phase through a rock',()=>{
  for(const [s,x,rock] of [[116,1.1],[205,-1.5],[228,2.7],[452,-1.45],[54,2.75,true]]){
    const direct=isolate(s-6,x),under=isolate(s-6,x);
    direct.step(.6,stroke);under.step(.6,{swim:true,dive:true});
    assert.equal(direct.hits,1);
    assert.equal(under.hits,rock?1:0);
    assert.ok(under.events.includes('dive'));
    under.step(.5,stroke);
    assert.ok(under.player.y>-.05);
  }
});

test('a tap clears a log, a full hold charges one larger leap, release cannot double fire',()=>{
  const a=isolate(110,1.1),b=isolate(65);
  a.step(.02,charge);a.step(.46,stroke);
  assert.equal(a.hits,0);
  assert.ok(a.player.y>2);
  b.step(.48,charge);
  assert.ok(b.player.charge>.9&&!b.player.air);
  b.step(.69,charge);
  assert.ok(b.player.y>a.player.y);
  b.step(2.1,charge);b.step(.2,stroke);
  assert.equal(b.events.filter(e=>e==='leap').length,1);
  assert.ok(!b.player.air&&b.player.y===0);
});

test('bear catches a low jump, three quick taps escape sooner, near miss gives 250 extra',()=>{
  const caught=isolate(636,2.1),near=isolate(636,-1),far=isolate(636,-5);
  for(const r of [caught,near,far]){
    r.step(.025,charge);r.step(1.1,stroke);
  }
  assert.ok(caught.player.caught>1);
  assert.equal(caught.hits,1);
  assert.equal(near.score-far.score,250);
  assert.ok(near.events.includes('near')&&near.events.includes('clear'));
  assert.ok(!far.events.includes('near'));
  for(let i=0;i<3;i++){caught.step(.04,charge);caught.step(.05,stroke);}
  assert.equal(caught.player.caught,0);
  assert.ok(caught.events.includes('escape'));
});

test('missed falls stall briefly and recover, dam ladder requires no leap',()=>{
  const late=isolate(646,-4.2);
  late.step(.71,stroke);
  assert.ok(late.player.wait>0&&late.player.s<650);
  late.step(2.2,stroke);
  assert.ok(late.player.s>650&&late.events.includes('assist'));
  assert.equal(late.clears,0);
  const left=isolate(910,-3);
  left.player.stamina=54;
  left.step(1.8,stroke);
  assert.ok(left.events.includes('ladder')&&left.player.stamina>60);
  assert.ok(!left.events.includes('assist'));
});

test('white sturgeon pushes against rapids and absorbs impacts better than pink',()=>{
  const pink=isolate(420.5,-4.3,3),white=isolate(420.5,-4.3,4);
  for(const r of [pink,white])r.step(.55,stroke);
  assert.ok(white.player.stamina>pink.player.stamina&&white.player.v>pink.player.v);
  for(const r of [pink,white])r.step(1.35,stroke);
  assert.ok(white.player.s>pink.player.s);
});

test('an idle swimmer times out at sunset, then remains frozen',()=>{
  const r=River.create();
  r.step(r.limit+1);
  assert.equal(r.status,'timeout');
  assert.equal(r.player.s,0);
  assert.equal(r.time,River.limit);
  assert.equal(r.events.filter(e=>e==='loss').length,1);
  r.step(3,stroke);assert.equal(r.player.s,0);
});
