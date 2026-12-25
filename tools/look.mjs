// 혼자 하는 화면과 괴물 촬영
export default async({p})=>{const q=p[0],ev=q.ev;await ev(`__bk.draw??=()=>__bk.step(1);document.getElementById('warnOk').click();document.getElementById('startBtn').click();1`);
 const st=i=>ev(`__bk.freeze=false;__bk.startStage(${i});__bk.freeze=true;__bk.scareT=1e9;__bk.peekT=1e9;__bk.lurkT=1e9;__bk.gazerT=1e9;for(const e of __bk.ents){e.x=e.z=60}__bk.step(20);1`);
 await st(0);await q.shot('l0');await ev(`__bk.player.torch=true;__bk.step(6);1`);await q.shot('l0t');
 // 괴물을 눈앞에
 const face=(what,d)=>ev(`(()=>{const P=__bk.player,f=[-Math.sin(P.yaw),-Math.cos(P.yaw)];const o=${what};o.x=P.x+f[0]*${d};o.z=P.z+f[1]*${d};o.h=Math.atan2(-f[0],-f[1]);o.moving=0;return 1})()`);
 await ev(`__bk.ents[0].state='stare';__bk.ents[0].stareT=99;1`);await face('__bk.ents[0]',3);await q.shot('m_hunter');
 await st(1);await ev(`__bk.player.torch=true;1`);await face('__bk.crawlers[0]',2.6);await q.shot('m_crawler');
 for(const[i,n]of[[0,'giant'],[2,'hound'],[3,'statue']]){await st(i);await ev(`__bk.player.torch=true;__bk.startBoss();__bk.boss.lit=true;1`);await face('__bk.boss',4);await ev(`document.getElementById('bossIntro').style.display='none'`);await q.shot('b_'+n)}
 await st(2);await q.shot('l2');
 console.log(await ev(`(()=>{__bk.player.torch=true;const t=performance.now();for(let i=0;i<60;i++)__bk.step(1);const g=__bk.R3?.getContext();if(g)g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4));return '한 장 '+((performance.now()-t)/60).toFixed(1)+'ms'})()`));
}
