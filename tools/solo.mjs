// 혼자 네 층을 끝까지: 종이 → 보스 → 퓨즈 → 출구
export default async({p})=>{const q=p[0],ev=q.ev;let bad=0;const ok=(n,v,x='')=>{console.log(v?'  ok ':'FAIL ',n,v?'':JSON.stringify(x));if(!v)bad++};
 await ev(`document.getElementById('warnOk').click();document.getElementById('startBtn').click();__bk.freeze=true;1`);
 const st=()=>ev(`({s:__bk.state,i:__bk.stage,g:__bk.got,b:__bk.bossPhase,f:__bk.fusesOn,x:__bk.exit,k:__bk.boss?.kind})`),safe=`__bk.scareT=__bk.peekT=__bk.lurkT=__bk.gazerT=1e9;for(const e of[...__bk.ents,...__bk.crawlers])if(Math.hypot(e.x-__bk.player.x,e.z-__bk.player.z)<6)e.x+=30;if(__bk.boss)__bk.boss.t=0;`;
 const at=(l,n)=>ev(`(()=>{const P=__bk.player,o=${l};P.x=o.x??o.ix;P.z=o.z??o.iz;for(let i=0;i<${n};i++){${safe}__bk.step(1,1/30)}return 1})()`);
 for(let i=0;i<4;i++){for(let k=0;k<3;k++)await at(`__bk.items[${k}]`,4);let s=await st();ok(`${i}층 종이 셋·보스`,s.g===3&&s.b&&s.k,s);for(let k=0;k<3;k++)await at(`__bk.fuses[${k}]`,40);s=await st();ok(`${i}층 출구 열림`,s.x,s);await at('__bk.door',3);s=await st();ok(`${i}층 탈출`,s.s==='clear'&&s.i===i,s);if(i<3)await ev(`document.getElementById('nextBtn').click();1`)}
 console.log('끝 화면:',await ev(`document.getElementById('clearTitle').textContent+' / '+document.getElementById('clearStat').textContent`));
 // 잡히면 깨어나고, 목숨을 다 잃으면 끝
 await ev(`__bk.startStage(0);__bk.state`);await ev(`__bk.caught(__bk.ents[0],'hunter');__bk.step(150,1/30);1`);let s=await st();ok('잡힌 뒤 깨어남',s.s==='playing'&&await ev('__bk.lives')===4,s);await ev(`__bk.player.lives=1;__bk.caught(__bk.ents[0],'hunter');__bk.step(60,1/30);1`);s=await st();ok('혼자면 끝 화면',s.s==='over',s);await ev(`document.getElementById('retryBtn').click()`);ok('다시 시작',(await st()).s==='playing');
 console.log(bad?`실패 ${bad}개`:'모두 통과');}
