// src 의 게임과 three.js·연결 코드를 index.html 한 파일로 묶는다(인터넷 없이 더블클릭해도 혼자 하기는 된다). node build.mjs
import fs from 'fs';
const M={},V=n=>fs.existsSync('src/'+n)?'src/'+n:'vendor/'+n;
const add=n=>{if(M[n])return;M[n]='-';M[n]=fs.readFileSync(V(n),'utf8').replace(/((?:from|import)\s*)(['"])\.\/([^'"\n]+)\2/g,(_,a,q,s)=>{add(s);return`${a}${q}m/${s}${q}`})};add('game.js');
const js=o=>JSON.stringify(o).replace(/<\//g,'<\\/').replace(/<!--/g,'<\\u0021--');
const boot=`<script>${fs.readFileSync('vendor/peerjs.min.js','utf8').replace(/<\/script/g,'<\\/script')}</script><script>{const M=${js(M)},I={};for(const k in M)I['m/'+k]=URL.createObjectURL(new Blob([M[k]],{type:'text/javascript'}));const s=document.createElement('script');s.type='importmap';s.textContent=JSON.stringify({imports:I});document.head.append(s)}</script><script type="module">import 'm/game.js'</script>`;
const h=fs.readFileSync('src/page.html','utf8').replace('<!--GAME-->',()=>boot);fs.writeFileSync('index.html',h);console.log('index.html',(h.length/1048576).toFixed(1)+'MB');
