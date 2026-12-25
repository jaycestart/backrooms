// 같이 하기 시험. PART=1 종이·괴물·쓰러짐·층 넘기기, PART=2 셋이서 늦게 들어옴·멀어짐·나감·방장 나감, PART=3 모두 쓰러짐과 보스 넷
const PART=process.env.PART||'1';
export default async({p,wait})=>{
 let bad=0;const ok=(n,v,x='')=>{console.log(v?'  ok ':'FAIL ',n,v?'':JSON.stringify(x));if(!v)bad++};const [A,B,C]=p;
 for(const [i,q] of p.entries())await q.ev(`document.getElementById('warnOk').click();document.getElementById('coopBtn').click();document.getElementById('cName').value='선수${i+1}';__bk.freeze=true;1`);
 await A.ev(`document.getElementById('cMake').click()`);let code='';for(let i=0;i<80&&!/^\d{4}$/.test(code);i++){await wait(300);code=await A.ev(`document.getElementById('cCode').textContent`)}
 const join=async(q,n)=>{await q.ev(`document.getElementById('cNum').value='${code}';document.getElementById('cJoin').click()`);const t=Date.now();for(let i=0;i<130;i++){await wait(200);if(await A.ev(`Object.keys(__bk.CO.names).length`)===n)break}console.log('들어옴',Date.now()-t,'ms')};
 const run=async(sec,qs=p)=>{for(let i=0;i<sec*10;i++){const t=Date.now();await Promise.all(qs.map(q=>q.ev(`__bk.step(3,1/30);1`)));const d=100-(Date.now()-t);if(d>0)await wait(d)}};
 const quiet=q=>q.ev(`__bk.scareT=__bk.peekT=__bk.lurkT=__bk.gazerT=1e9;1`),lag=process.env.Q?1800:250;
 const calm=async g=>{for(const q of p)await q.ev(`__bk.grace=${g};1`)};
 await join(B,2);await A.ev(`document.getElementById('cGo').click()`);await wait(lag+500);for(const q of [A,B])await quiet(q);await calm(99);await run(1,[A,B]);
 const S=q=>q.ev(`({s:__bk.state,seed:__bk.seed,st:__bk.stage,got:__bk.got,b:__bk.bossPhase,fu:__bk.fusesOn,l:__bk.lives,p:[__bk.player.x,__bk.player.z],it:__bk.items.map(i=>[+i.x.toFixed(1),+i.z.toFixed(1),i.taken]),f:__bk.fuses.map(i=>[+i.x.toFixed(1),+i.z.toFixed(1),i.on]),d:[+__bk.door.ix.toFixed(1),+__bk.door.iz.toFixed(1)],boss:__bk.boss&&[__bk.boss.x,__bk.boss.z,__bk.boss.state],e:__bk.ents.map(e=>[e.x,e.z,e.state]),m:[...__bk.CO.pl.values()].map(p=>[p.id,p.x,p.z,p.down,p.seen])})`);
 const J=JSON.stringify,same=async(n,k)=>{const a=await S(A),b=await S(B);ok(n,J(k.map(x=>a[x]))===J(k.map(x=>b[x])),[a,b])};
 const go=(q,x,z)=>q.ev(`__bk.player.x=${x};__bk.player.z=${z};1`),near=(a,b,r)=>Math.hypot(a[0]-b[0],a[1]-b[1])<r;
 if(PART==='1'){
  await same('같은 길·종이·문',['s','seed','it','d']);let a=await S(A),b=await S(B);ok('서로 보임',a.m[0]?.[4]&&b.m[0]?.[4]&&near(a.m[0].slice(1),b.p,.5),[a,b]);
  ok('벽도 똑같다',await A.ev(`(()=>{let h=0;for(let x=-60;x<60;x+=3)for(let z=-60;z<60;z+=3)h=(h*31+__bk.isSolid(x,z))|0;return h})()`)===await B.ev(`(()=>{let h=0;for(let x=-60;x<60;x+=3)for(let z=-60;z<60;z+=3)h=(h*31+__bk.isSolid(x,z))|0;return h})()`));
  await A.ev(`(()=>{const P=__bk.player,q=[...__bk.CO.pl.values()][0];P.torch=true;return 1})()`);await B.ev(`(()=>{const P=__bk.player,yaw=P.yaw,h=[...__bk.CO.pl.values()][0];for(let d=3.2;d>1.5;d-=.2){const x=h.x-Math.sin(yaw)*d,z=h.z-Math.cos(yaw)*d;if(!__bk.isSolid(x,z)){P.x=x;P.z=z;break}}P.yaw=yaw+Math.PI;P.torch=true;return 1})()`);await run(1);await A.shot('friend');await B.ev(`__bk.player.yaw+=Math.PI;__bk.player.torch=false;1`);await run(.6);await A.shot('friend_back');
  // 종이: B가 하나, A가 하나
  await go(B,a.it[0][0],a.it[0][1]);await run(.6);await same('B가 주운 종이가 함께 세어진다',['got','it']);ok('한 장',(await S(A)).got===1);
  await go(A,a.it[1][0],a.it[1][1]);await go(B,a.it[1][0],a.it[1][1]);await run(.6);ok('두 장',(await S(B)).got===2,await S(B));
  // 괴물이 손님을 쫓는다
  await B.ev(`__bk.grace=0;1`);b=await S(B);await A.ev(`(()=>{const e=__bk.ents[0];e.x=${b.p[0]};e.z=${b.p[1]};e.state='chase';e.think=0;return 1})()`);
  let hit=false;for(let i=0;i<20&&!hit;i++){await run(.2);hit=(await S(B)).s!=='playing'}ok('괴물이 손님을 잡는다',hit,await S(B));await B.shot('caught');ok('방장은 멀쩡',(await S(A)).s==='playing');
  await run(5);b=await S(B);ok('목숨이 줄고 깨어남',b.l===4&&b.s==='playing',b);a=await S(A);ok('괴물이 물러남',!near(a.e[0],b.p,8),a.e);ok('괴물 자리가 같다',near(a.e[0],b.e[0],1.5),[a.e,b.e]);
  // 마지막 목숨 → 쓰러짐 → 일으키기
  await B.ev(`__bk.player.lives=1;__bk.caught(__bk.ents[0],'hunter');1`);await run(2);await go(A,b.p[0]+.8,b.p[1]);await A.ev(`(()=>{const P=__bk.player;if(__bk.isSolid(P.x,P.z))P.x-=1.6;return 1})()`);ok('쓰러짐',(await S(B)).s==='down');await B.shot('down');await run(1);await A.shot('revive');await run(2.4);b=await S(B);ok('친구가 일으킴',b.s==='playing'&&b.l===2&&!(await S(A)).m[0][3],b);
  // 세 번째 종이를 손님이 → 보스 → 퓨즈 셋(손님 둘, 방장 하나) → 함께 나감
  await calm(99);await go(B,...(await S(A)).it[2]);await run(1.2);await same('보스·퓨즈가 함께 나타남',['b','f','d','got']);a=await S(A);b=await S(B);ok('보스가 양쪽에',a.boss&&b.boss&&near(a.boss,b.boss,1.5),[a.boss,b.boss]);await run(3.5);await B.shot('boss');
  for(const [i,q] of [B,A,B].entries()){const f=(await S(A)).f[i];await go(q===A?B:A,f[0]+5,f[1]+5);await go(q,f[0],f[1]);await run(1.6);ok('퓨즈 '+(i+1),(await S(A)).fu===i+1&&(await S(B)).fu===i+1,[await S(A),await S(B)])}
  await run(.5);await same('출구 자리가 같다',['d']);a=await S(A);await go(A,a.d[0],a.d[1]);await go(B,a.d[0]+12,a.d[1]);await run(.5);ok('친구를 기다린다',(await S(A)).s==='playing');
  await go(B,a.d[0],a.d[1]);await run(.6);ok('함께 탈출',(await S(A)).s==='clear'&&(await S(B)).s==='clear',[await S(A),await S(B)]);
  await B.ev(`document.getElementById('nextBtn').click()`);await run(.3);ok('손님은 못 넘긴다',(await S(B)).s==='clear');await A.ev(`document.getElementById('nextBtn').click()`);await wait(lag+300);await run(.6);await same('다음 층도 함께',['s','st','seed','it']);ok('LEVEL 1',(await S(B)).st===1);
 }
 if(PART==='2'){
  let a=await S(A);await go(A,a.it[0][0],a.it[0][1]);await run(.6,[A,B]);await join(C,3);await wait(lag+500);await quiet(C);await calm(99);await run(1.2);let c=await S(C);a=await S(A);
  ok('늦게 온 친구도 같은 세상',c.seed===a.seed&&c.got===1&&J(c.it)===J(a.it)&&near(c.p,a.p,2),[a,c]);ok('셋이 서로 보임',c.m.length===2&&c.m.every(m=>m[4])&&(await S(B)).m.length===2,c.m);
  // 방장이 아주 멀리 → 손님이 끌려온다
  await A.ev(`(()=>{const P=__bk.player;const z=P.z;for(let k=0;k<12;k++)for(let d=70;d<90;d+=.5)if(!__bk.isSolid(P.x+d,z+k*3)){P.x+=d;P.z=z+k*3;return 1}return 0})()`);await run(1.2);a=await S(A);const b=await S(B);ok('멀어지면 친구 곁으로',near(b.p,a.p,3),[a.p,b.p]);await run(.6);ok('옮겨진 종이도 같다',J((await S(A)).it)===J((await S(B)).it),[(await S(A)).it,(await S(B)).it]);
  await C.ev(`__bk.CO.link.close();1`);await run(1.5,[A,B]);ok('나간 친구가 사라짐',(await S(A)).m.length===1&&(await S(B)).m.length===1);
  await A.ev(`__bk.CO.link.close();1`);await wait(1300);await run(2,[B]);const z=await S(B);ok('방장이 나가면 혼자 이어서',await B.ev(`!__bk.CO.on`)&&z.s==='playing'&&z.e.length===1,z);const e0=z.e[0];await run(2,[B]);ok('괴물이 다시 스스로 움직인다',!near((await S(B)).e[0],e0,.3));
 }
 if(PART==='3'){
  await calm(0);for(const q of p)await q.ev(`__bk.player.lives=1;__bk.caught(__bk.ents[0],'hunter');1`);const s0=(await S(A)).seed;await run(1.8);ok('둘 다 쓰러짐',(await S(A)).s==='down'&&(await S(B)).s==='down',[await S(A),await S(B)]);await run(4);let a=await S(A),b=await S(B);ok('이 층을 다시',a.s==='playing'&&b.s==='playing'&&a.seed!==s0&&a.seed===b.seed&&a.l===5&&b.l===5,[a,b]);
  // 보스 넷: 손님만 노릴 수 있게 두고 움직임이 이어지는지
  for(let i=0;i<4;i++){await A.ev(`__bk.startStage(${i});1`);await wait(lag);for(const q of p)await quiet(q);await A.ev(`__bk.startBoss();__bk.grace=99;1`);await run(.6);await B.ev(`__bk.grace=0;__bk.player.torch=${i===2};1`);await run(3);
   a=await S(A);const x=await B.ev(`(()=>{const P=__bk.player,f=[[3,0],[-3,0],[0,3],[0,-3]].find(d=>!__bk.isSolid(P.x+d[0],P.z+d[1]));return[P.x+f[0],P.z+f[1]]})()`);await B.ev(`__bk.player.yaw=Math.atan2(-(__bk.player.x-${x[0]}),-(__bk.player.z-${x[1]}));__bk.player.torch=${i===2};1`);await run(.2);
   await A.ev(`(()=>{const b=__bk.boss;b.x=${x[0]};b.z=${x[1]};b.t=9;b.cd=9;b.state='hunt';b.think=0;b.tg=null;return 1})()`);let h=false;for(let k=0;k<25&&!h;k++){await run(.2);h=(await S(B)).s==='caught'}ok('보스 '+['덩치','그림자','사냥개','석상'][i]+'가 손님을 잡는다',h,[await S(A),await S(B)]);await run(.5);await B.shot('boss'+i);await B.ev(`__bk.player.lives=5`);await run(4)}
 }
 console.log(bad?`실패 ${bad}개`:'모두 통과');
}
