// 백룸: 규칙·괴물·화면(three.js)·같이 하기
import * as THREE from './three.module.js';
import {LINK} from './link.js';

// ===================== 기본 =====================
const $ = id => document.getElementById(id);
const canvas = $('gl');
let R3; try { R3 = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'}); } catch (e) { $('err').textContent = '이 브라우저에서는 3D 화면을 켤 수 없어요. 크롬이나 엣지 최신판으로 열어 주세요.'; $('err').classList.remove('hidden'); throw e; }
const CELL = 3.0, WALL_H = 3.0, EYE = 1.6, PR = 0.3;
const STAGES = [
  {name: 'LEVEL 0', sub: '로비',       size: 31, items: 3, ents: 1, crawlers: 0, watchers: 2, chase: 2.8, lampAlive: 0.75, fog: 22, rooms: 4, loop: 0.32, boss: 'giant'},
  {name: 'LEVEL 1', sub: '습한 복도',  size: 37, items: 3, ents: 1, crawlers: 1, watchers: 3, chase: 2.95, lampAlive: 0.58, fog: 19, rooms: 5, loop: 0.28, boss: 'shade'},
  {name: 'LEVEL 2', sub: '꺼져가는 방', size: 43, items: 3, ents: 1, crawlers: 1, watchers: 3, chase: 3.1, lampAlive: 0.42, fog: 16, rooms: 6, loop: 0.25, boss: 'hound'},
  {name: 'LEVEL 3', sub: '끝의 방',    size: 39, items: 3, ents: 1, crawlers: 1, watchers: 2, chase: 3.1, lampAlive: 0.42, fog: 16, rooms: 5, loop: 0.3, boss: 'statue'},
];

function mulberry(a){ return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let rng = mulberry(Date.now() & 0xffffffff);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ===================== 텍스처 (캔버스로 직접 그림) =====================
function mkCanvas(w, h){ const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function noisePixels(ctx, w, h, amt, r){
  const d = ctx.getImageData(0, 0, w, h), p = d.data;
  for (let i = 0; i < p.length; i += 4){ const n = (r() - 0.5) * amt; p[i] += n; p[i+1] += n; p[i+2] += n * 0.8; }
  ctx.putImageData(d, 0, 0);
}
function blobs(ctx, w, h, n, color, rmin, rmax, r){
  for (let i = 0; i < n; i++){
    const x = r() * w, y = r() * h, rad = rmin + r() * (rmax - rmin);
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]){
      const g = ctx.createRadialGradient(x+ox, y+oy, 0, x+ox, y+oy, rad);
      g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(x+ox-rad, y+oy-rad, rad*2, rad*2);
    }
  }
}
function texWall(){
  const r = mulberry(11), [c, x] = mkCanvas(512, 512);
  x.fillStyle = '#cdb764'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 512; i += 32){ x.fillStyle = 'rgba(255,240,170,.22)'; x.fillRect(i, 0, 10, 512); x.fillStyle = 'rgba(120,95,30,.18)'; x.fillRect(i + 15, 0, 2, 512); }
  x.fillStyle = 'rgba(130,100,35,.30)';
  for (let yy = 12; yy < 470; yy += 28) for (let xx = 0; xx < 512; xx += 32){ const ox = (yy / 28 | 0) % 2 ? 16 : 0; x.beginPath(); x.moveTo(xx+ox+5, yy); x.lineTo(xx+ox+9, yy+5); x.lineTo(xx+ox+5, yy+10); x.lineTo(xx+ox+1, yy+5); x.fill(); }
  blobs(x, 512, 512, 14, 'rgba(110,80,25,.16)', 30, 110, r);
  // 위쪽 물 얼룩
  const tg = x.createLinearGradient(0, 0, 0, 120); tg.addColorStop(0, 'rgba(90,70,20,.35)'); tg.addColorStop(1, 'rgba(90,70,20,0)');
  x.fillStyle = tg; x.fillRect(0, 0, 512, 120);
  noisePixels(x, 512, 512, 18, r);
  // 걸레받이
  x.fillStyle = '#5e4e2c'; x.fillRect(0, 478, 512, 34); x.fillStyle = '#7d6a3e'; x.fillRect(0, 476, 512, 4);
  return c;
}
function texCarpet(){
  const r = mulberry(22), [c, x] = mkCanvas(512, 512);
  x.fillStyle = '#8b7a47'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++){ x.fillStyle = r() < 0.5 ? 'rgba(60,48,20,.25)' : 'rgba(190,170,110,.18)'; x.fillRect(r()*512, r()*512, 1 + r()*2, 1 + r()*2); }
  blobs(x, 512, 512, 7, 'rgba(50,40,15,.30)', 40, 130, r);
  noisePixels(x, 512, 512, 30, r);
  return c;
}
function texCeil(){
  const r = mulberry(33), [c, x] = mkCanvas(512, 512);
  x.fillStyle = '#d8d0ab'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++){ x.fillStyle = 'rgba(90,80,50,.35)'; x.fillRect(r()*512, r()*512, 1.5, 1.5); }
  blobs(x, 512, 512, 5, 'rgba(140,110,40,.22)', 30, 90, r);
  x.fillStyle = '#9d9474'; x.fillRect(0, 0, 512, 4); x.fillRect(0, 254, 512, 4); x.fillRect(0, 0, 4, 512); x.fillRect(254, 0, 4, 512);
  noisePixels(x, 512, 512, 10, r);
  return c;
}
function texLamp(dead){
  const [c, x] = mkCanvas(256, 128);
  x.fillStyle = '#a9a38c'; x.fillRect(0, 0, 256, 128);
  x.fillStyle = dead ? '#5c574a' : '#fffbe6'; x.fillRect(10, 10, 236, 108);
  x.strokeStyle = dead ? 'rgba(0,0,0,.35)' : 'rgba(200,190,150,.55)'; x.lineWidth = 2;
  for (let i = 30; i < 246; i += 20){ x.beginPath(); x.moveTo(i, 10); x.lineTo(i, 118); x.stroke(); }
  return c;
}
function texSkin(){
  const r = mulberry(55), [c, x] = mkCanvas(128, 128);
  x.fillStyle = '#1b1612'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 40; i++){ x.strokeStyle = 'rgba(70,20,20,.35)'; x.lineWidth = 1; x.beginPath(); let px = r()*128, py = r()*128; x.moveTo(px, py); for (let k = 0; k < 4; k++){ px += (r()-.5)*30; py += r()*25; x.lineTo(px, py); } x.stroke(); }
  noisePixels(x, 128, 128, 26, r);
  return c;
}
function texWhite(){ const [c, x] = mkCanvas(8, 8); x.fillStyle = '#fff'; x.fillRect(0, 0, 8, 8); return c; }
const NOTES = ['보지 마.', '불이 깜빡이면\n그것이 가까이 있다', '뛰지 마.\n발소리를 듣는다', '여러 개의 눈과 마주쳤다면\n이미 늦었다', '37일째.\n벽이 숨을 쉰다', '손전등을 켜면\n그것도 너를 본다', '초록 문은 진짜일까', '뒤 돌 아 보 지 마'];
function texPage(i){
  const r = mulberry(100 + i), [c, x] = mkCanvas(256, 320);
  x.beginPath(); x.moveTo(8, 10);
  for (let k = 0; k <= 10; k++) x.lineTo(8 + k*24, 6 + r()*10);
  for (let k = 0; k <= 12; k++) x.lineTo(246 + r()*6, 10 + k*25);
  for (let k = 10; k >= 0; k--) x.lineTo(8 + k*24, 306 + r()*10);
  for (let k = 12; k >= 0; k--) x.lineTo(4 + r()*8, 10 + k*25);
  x.closePath(); x.fillStyle = '#e4dcc2'; x.fill();
  x.save(); x.clip();
  blobs(x, 256, 320, 5, 'rgba(120,90,40,.25)', 20, 70, r);
  x.strokeStyle = 'rgba(80,100,140,.35)'; x.lineWidth = 1; for (let y = 40; y < 310; y += 22){ x.beginPath(); x.moveTo(0, y); x.lineTo(256, y); x.stroke(); }
  // 낙서
  x.strokeStyle = 'rgba(30,20,15,.55)'; x.lineWidth = 2;
  for (let k = 0; k < 3; k++){ x.beginPath(); let px = 30 + r()*190, py = 200 + r()*90; x.moveTo(px, py); for (let j = 0; j < 14; j++){ px += (r()-.5)*40; py += (r()-.5)*30; x.lineTo(px, py); } x.stroke(); }
  x.fillStyle = i % 3 === 0 ? '#6b0f0f' : '#1d1510';
  x.font = 'bold 30px "Gungsuh","Batang","Malgun Gothic",serif'; x.textAlign = 'center';
  const lines = NOTES[i % NOTES.length].split('\n');
  lines.forEach((ln, k) => { x.save(); x.translate(128, 100 + k*42); x.rotate((r()-.5)*0.12); x.fillText(ln, 0, 0); x.restore(); });
  noisePixels(x, 256, 320, 14, r);
  x.restore();
  return c;
}
const SCRAWL = ['돌아가', '나갈 수 없어', '봤지?', '뒤에 있어', '웃지 마', 'HELP', '도와줘', '끝이 없다'];
function texScrawl(i){
  const r = mulberry(300 + i), [c, x] = mkCanvas(512, 256);
  x.fillStyle = '#5c0707'; x.strokeStyle = '#5c0707';
  x.font = 'bold 84px "Gungsuh","Batang","Malgun Gothic",serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.save(); x.translate(256, 105); x.rotate((r() - 0.5)*0.15); x.fillText(SCRAWL[i], 0, 0); x.restore();
  // 흘러내림
  for (let k = 0; k < 14; k++){ const px = 90 + r()*330, py = 120 + r()*20, len = 20 + r()*110; x.lineWidth = 2 + r()*4; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r()-0.5)*4, py + len); x.stroke(); x.beginPath(); x.arc(px, py + len, x.lineWidth*0.9, 0, Math.PI*2); x.fill(); }
  // 손자국
  if (i % 3 === 0){ for (let k = 0; k < 5; k++){ x.beginPath(); x.ellipse(60 + k*11, 190 - Math.abs(k-2)*8, 4, 16, 0, 0, Math.PI*2); x.fill(); } x.beginPath(); x.ellipse(82, 225, 24, 20, 0, 0, Math.PI*2); x.fill(); }
  return c;
}
function faceDataURL(){
  const r = mulberry(77), [c, x] = mkCanvas(800, 800);
  x.fillStyle = '#000'; x.fillRect(0, 0, 800, 800);
  const g = x.createRadialGradient(400, 380, 40, 400, 380, 380); g.addColorStop(0, '#3a2c22'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 800, 800);
  x.fillStyle = '#0b0806'; x.beginPath(); x.ellipse(400, 400, 250, 340, 0, 0, Math.PI*2); x.fill();
  // 눈
  for (const ex of [300, 500]){
    x.fillStyle = '#f4f1e8'; x.beginPath(); x.ellipse(ex, 310, 62, 44, ex < 400 ? 0.25 : -0.25, 0, Math.PI*2); x.fill();
    x.fillStyle = '#000'; x.beginPath(); x.arc(ex + (ex < 400 ? 12 : -12), 312, 9, 0, Math.PI*2); x.fill();
    x.strokeStyle = 'rgba(160,0,0,.7)'; x.lineWidth = 2; for (let k = 0; k < 8; k++){ x.beginPath(); x.moveTo(ex - 55 + r()*20, 300 + r()*20); x.lineTo(ex - 20 + r()*15, 305 + r()*15); x.stroke(); }
  }
  // 찢어진 웃음
  x.fillStyle = '#1a0000'; x.beginPath(); x.moveTo(190, 470); x.quadraticCurveTo(400, 690, 610, 470); x.quadraticCurveTo(400, 560, 190, 470); x.fill();
  x.fillStyle = '#efe9d8';
  for (let k = 0; k < 16; k++){ const t = k/15, tx = 205 + t*390, ty = 478 + Math.sin(t*Math.PI)*70; x.beginPath(); x.moveTo(tx - 11, ty - 4); x.lineTo(tx + 11, ty - 4); x.lineTo(tx + 2, ty + 32); x.fill(); x.beginPath(); x.moveTo(tx - 10, ty + 110 - Math.sin(t*Math.PI)*15); x.lineTo(tx + 10, ty + 110 - Math.sin(t*Math.PI)*15); x.lineTo(tx, ty + 76 - Math.sin(t*Math.PI)*15); x.fill(); }
  noisePixels(x, 800, 800, 60, r);
  return c.toDataURL();
}
function texDoor(open){
  const [c, x] = mkCanvas(256, 512);
  x.fillStyle = '#4b4636'; x.fillRect(0, 0, 256, 512);              // 문틀
  x.fillStyle = '#7b7766'; x.fillRect(16, 96, 224, 416);            // 문
  x.fillStyle = '#6a665a'; x.fillRect(36, 130, 184, 140); x.fillRect(36, 300, 184, 180);
  x.fillStyle = '#b8b29a'; x.fillRect(196, 300, 26, 10);            // 손잡이
  // EXIT 표지
  x.fillStyle = '#111'; x.fillRect(48, 14, 160, 64);
  x.fillStyle = open ? '#66ff77' : '#3a1515'; x.fillRect(54, 20, 148, 52);
  x.fillStyle = open ? '#0c3310' : '#7a2a2a'; x.font = 'bold 40px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('EXIT', 128, 47);
  return c;
}

// ===================== 화면 (three.js) =====================
R3.shadowMap.enabled = true; R3.shadowMap.type = THREE.PCFShadowMap; R3.toneMapping = THREE.ACESFilmicToneMapping; R3.toneMappingExposure = 1.25;
const scene = new THREE.Scene(), cam3 = new THREE.PerspectiveCamera(71.6, 1, 0.05, 120); cam3.rotation.order = 'YXZ'; scene.add(cam3);
scene.fog = new THREE.FogExp2(0x1f1a0a, 0.03); scene.background = new THREE.Color(0);
// 천장 등의 빛은 칸마다 미리 구워 둔 지도에서 읽는다(등이 수백 개라 진짜 빛으로는 못 켠다)
const UL = {uL: {value: null}, uMS: {value: new THREE.Vector2(1, 1)}, uOr: {value: new THREE.Vector2()}, uFl: {value: 1}, uTm: {value: 0}};
function baked(m, solid){
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, UL);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;varying vec3 vWN;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n{vec4 wp4=vec4(transformed,1.);vec3 wn=objectNormal;\n#ifdef USE_INSTANCING\nwp4=instanceMatrix*wp4;wn=mat3(instanceMatrix)*(wn/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)));\n#endif\nvWP=(modelMatrix*wp4).xyz;vWN=normalize(mat3(modelMatrix)*wn);}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uL;uniform vec2 uMS,uOr;uniform float uFl;varying vec3 vWP;varying vec3 vWN;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {vec3 wn=normalize(vWN);float Lm=texture2D(uL,((vWP.xz+wn.xz*.45)/${CELL.toFixed(1)}-uOr)/uMS).r*uFl;
        float bk=pow(Lm*1.02,2.3)*.8;vec3 bn=normalize((vec4(normal,0.)*viewMatrix).xyz);
        ${solid ? 'bk*=.18+.82*pow(max(0.,.5+.5*bn.y),1.4);' : 'bk*=.55+.45*clamp(dot(bn,wn)*2.-1.,0.,1.);bk*=mix(1.,.62+.38*smoothstep(0.,.5,min(vWP.y,3.-vWP.y)),step(.5,abs(wn.x)+abs(wn.z)));'}
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.95,.78)*bk;}`);
  };
  m.customProgramCacheKey = () => solid ? 'bk1' : 'bk0'; return m;
}
function glTex(cnv, repeat){
  const t = new THREE.CanvasTexture(cnv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const TEX = {
  wall: glTex(texWall(), true), carpet: glTex(texCarpet(), true), ceil: glTex(texCeil(), true),
  lamp: glTex(texLamp(false), false), lampDead: glTex(texLamp(true), false), skin: glTex(texSkin(), true),
  pages: NOTES.map((_, i) => glTex(texPage(i), false)), scrawl: SCRAWL.map((_, i) => glTex(texScrawl(i), false)),
  doorLocked: glTex(texDoor(false), false), doorOpen: glTex(texDoor(true), false),
  fuseOff: glTex(texFuse(false), false), fuseOn: glTex(texFuse(true), false),
};
const std = (map, o) => baked(new THREE.MeshStandardMaterial(Object.assign({map, roughness: 0.92, side: THREE.DoubleSide}, o)));
const flat = (map, o) => std(map, Object.assign({alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -1}, o));
const MAT = {
  wall: std(TEX.wall, {bumpMap: TEX.wall, bumpScale: 1.6, roughness: 0.8}), floor: std(TEX.carpet, {bumpMap: TEX.carpet, bumpScale: 3, roughness: 1}), ceil: std(TEX.ceil, {bumpMap: TEX.ceil, bumpScale: 2.5}),
  lampA: new THREE.MeshBasicMaterial({map: TEX.lamp, side: THREE.DoubleSide}), lampD: std(TEX.lampDead),
  pages: TEX.pages.map(t => flat(t, {emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.012})), scrawl: TEX.scrawl.map(t => flat(t, {roughness: 0.35})),
  doorLocked: flat(TEX.doorLocked), doorOpen: flat(TEX.doorOpen, {emissive: 0xffffff, emissiveMap: TEX.doorOpen, emissiveIntensity: 0.5}),
  fuseOff: flat(TEX.fuseOff, {emissive: 0xffffff, emissiveMap: TEX.fuseOff, emissiveIntensity: 0.07}), fuseOn: flat(TEX.fuseOn, {emissive: 0xffffff, emissiveMap: TEX.fuseOn, emissiveIntensity: 1}),
};
// 손전등(그림자가 진다)과 몸 둘레의 아주 약한 빛
const torch3 = new THREE.SpotLight(0xfff1d6, 0, 46, 0.4, 0.75, 1.35); torch3.castShadow = true; torch3.shadow.mapSize.set(1024, 1024); torch3.shadow.bias = -0.0006; torch3.shadow.normalBias = 0.03; torch3.shadow.camera.near = 0.2; torch3.shadow.camera.far = 40; scene.add(torch3, torch3.target);
const near3 = new THREE.PointLight(0xffe9b8, 0.55, 7, 1.2); scene.add(near3);

function makeMesh(verts, idx, mat, shadow){
  const n = verts.length/8, p = new Float32Array(n*3), uv = new Float32Array(n*2), nr = new Float32Array(n*3);
  for (let i = 0; i < n; i++){ const o = i*8; p[i*3] = verts[o]; p[i*3+1] = verts[o+1]; p[i*3+2] = verts[o+2]; uv[i*2] = verts[o+3]; uv[i*2+1] = verts[o+4]; nr[i*3] = verts[o+5]; nr[i*3+1] = verts[o+6]; nr[i*3+2] = verts[o+7]; }
  // 바라보는 면이 법선 쪽을 향하게 삼각형 방향을 맞춘다(양면 재질의 빛 계산이 뒤집히지 않게)
  const ix = new Uint32Array(idx);
  for (let i = 0; i < ix.length; i += 3){ const a = ix[i]*3, b = ix[i+1]*3, c = ix[i+2]*3, ux = p[b]-p[a], uy = p[b+1]-p[a+1], uz = p[b+2]-p[a+2], vx = p[c]-p[a], vy = p[c+1]-p[a+1], vz = p[c+2]-p[a+2];
    if ((uy*vz-uz*vy)*nr[a] + (uz*vx-ux*vz)*nr[a+1] + (ux*vy-uy*vx)*nr[a+2] < 0){ const t = ix[i+1]; ix[i+1] = ix[i+2]; ix[i+2] = t; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  const m = new THREE.Mesh(g, mat); m.castShadow = !!shadow; m.receiveShadow = true; scene.add(m); return m;
}
function freeMesh(m){ if (!m) return; scene.remove(m); m.geometry.dispose(); }
// 벽에 붙은 종이·퓨즈: 자리가 바뀌면 다시 만든다
const sticks = new Set();
function stick(o, mat, on){
  sticks.add(o);
  if (o.m3P !== o.P){ freeMesh(o.m3); const b = new Builder(); b.quad(o.P.map(q => [q[0], q[1], q[2]]), o.P.map(q => [q[3], q[4]]), o.n); o.m3 = makeMesh(b.v, b.i, mat); o.m3P = o.P; }
  o.m3.material = mat; o.m3.visible = on;
}
class Builder {
  constructor(){ this.v = []; this.i = []; }
  // p: 4 corners [x,y,z], uv: 4 [u,v], n normal
  quad(p, uv, n){
    const b = this.v.length / 8;
    for (let k = 0; k < 4; k++) this.v.push(p[k][0], p[k][1], p[k][2], uv[k][0], uv[k][1], n[0], n[1], n[2]);
    this.i.push(b, b+1, b+2, b, b+2, b+3);
  }
}

// ===================== 3D 괴물 모델 (상자 관절로 직접 조립) =====================
// 몸의 조각 하나하나는 모서리가 둥근 덩어리다. 조각을 겹쳐 이어 붙여 살덩이처럼 보이게 한다
function blob(e, seg, rings){
  const g = new THREE.SphereGeometry(1, seg, rings), p = g.attributes.position, f = v => Math.sign(v)*Math.pow(Math.abs(v), e);
  for (let i = 0; i < p.count; i++) p.setXYZ(i, f(p.getX(i))*0.54, f(p.getY(i))*0.54, f(p.getZ(i))*0.54);
  g.computeVertexNormals(); return g;
}
class Parts {
  constructor(geo, mat, max, shadow){ this.m = new THREE.InstancedMesh(geo, mat, max); this.m.frustumCulled = false; this.m.castShadow = this.m.receiveShadow = !!shadow; this.max = max; this.n = 0; scene.add(this.m); }
  reset(){ this.n = 0; }
  flush(){ this.m.count = this.n; this.m.visible = this.n > 0; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true; }
}
const TMPC = new THREE.Color();
function box(dm, M, cx, cy, cz, sx, sy, sz, col){
  if (dm.n >= dm.max) return; const a = dm.m.instanceMatrix.array, o = dm.n*16;
  for (let r = 0; r < 3; r++){ a[o+r] = M[r]*sx; a[o+4+r] = M[4+r]*sy; a[o+8+r] = M[8+r]*sz; a[o+12+r] = M[r]*cx + M[4+r]*cy + M[8+r]*cz + M[12+r]; }
  a[o+3] = a[o+7] = a[o+11] = 0; a[o+15] = 1;
  if (col !== undefined) dm.m.setColorAt(dm.n, TMPC.set(col));
  dm.n++;
}
// pose: 'walk' | 'run' | 'stare' | 'scare'
function buildMonster(body, glow, e, pose, t){
  const M = (...ms) => ms.reduce((a, b) => mul(a, b));
  const run = pose === 'run', stare = pose === 'stare', scare = pose === 'scare';
  const walk = stare || scare ? 0 : 1, ph = e.ph;
  const legA = walk*(run ? 0.8 : 0.42)*Math.sin(ph);
  const bob = walk*Math.abs(Math.sin(ph))*(run ? 0.09 : 0.05);
  const lean = run ? 0.5 : scare ? 1.0 : stare ? 0.08 : 0.22;
  const root = M(trans(e.x, 0, e.z), rotY(e.h), scaleM(e.scale || 0.95));
  const pelvis = M(root, trans(0, scare ? 0.75 : 1.5 - (run ? 0.12 : 0) + bob, 0), rotX(lean));
  box(body, pelvis, 0, 0.5, 0, 0.42, 0.9, 0.2);
  box(body, pelvis, 0, 0.05, 0, 0.32, 0.18, 0.2);
  for (let k = 0; k < 4; k++) box(body, pelvis, 0, 0.42 + k*0.11, -0.11, 0.3 - k*0.02, 0.03, 0.02); // 드러난 척추
  const shake = scare ? Math.sin(t*41)*0.25 : run ? Math.sin(t*23)*0.12 : 0;
  const neck = M(pelvis, trans(0, 0.95, 0.03), rotX(run || scare ? -0.45 : -lean*0.6 + 0.15), rotZ(e.tilt + shake));
  box(body, neck, 0, 0.13, 0, 0.08, 0.28, 0.08);
  const head = M(neck, trans(0, 0.27, 0), rotY(scare ? Math.sin(t*29)*0.2 : 0));
  box(body, head, 0, 0.22, 0.0, 0.25, 0.42, 0.27);
  box(glow, head, -0.065, 0.27, 0.136, 0.05, 0.03, 0.01);
  box(glow, head,  0.065, 0.27, 0.136, 0.05, 0.03, 0.01);
  box(glow, head, 0, 0.06, 0.136, 0.17, 0.025, 0.01);              // 윗니
  const jawOpen = scare ? 0.75 + Math.sin(t*37)*0.15 : run ? 0.45 + Math.sin(t*19)*0.1 : stare ? 0.12 : 0.03;
  const jaw = M(head, trans(0, 0.07, -0.1), rotX(jawOpen));
  box(body, jaw, 0, -0.05, 0.12, 0.21, 0.08, 0.24);
  box(glow, jaw, 0, -0.005, 0.236, 0.15, 0.025, 0.01);              // 아랫니
  for (const side of [-1, 1]){
    const legX = side < 0 ? legA : -legA;
    let armX, spread, elbow;
    if (scare){ armX = -1.5 + Math.sin(t*17 + side)*0.1; spread = 0.55; elbow = -0.2; }
    else if (run){ armX = -1.15 + Math.sin(ph*2 + side)*0.35; spread = 0.25; elbow = -0.35; }
    else if (stare){ armX = 0.05; spread = 0.08; elbow = -0.1 + Math.sin(t*9 + side*2)*0.04; }
    else { armX = -legX*0.8 - lean; spread = 0.1; elbow = -0.25; }
    const sh = M(pelvis, trans(side*0.27, 0.88, 0), rotX(armX), rotZ(side*spread));
    box(body, sh, 0, -0.33, 0, 0.075, 0.66, 0.075);
    const el = M(sh, trans(0, -0.66, 0), rotX(elbow));
    box(body, el, 0, -0.36, 0, 0.06, 0.72, 0.06);
    const hd = M(el, trans(0, -0.72, 0));
    box(body, hd, 0, -0.06, 0, 0.1, 0.12, 0.04);
    for (let f = 0; f < 4; f++){
      const fm = M(hd, trans(-0.04 + f*0.027, -0.11, 0), rotZ((f - 1.5)*0.14*side), rotX(scare || run ? -0.5 : -0.15));
      box(body, fm, 0, -0.14, 0, 0.018, 0.28, 0.018);
    }
    const hp = M(pelvis, trans(side*0.12, 0, 0), rotX(-lean + legX));
    box(body, hp, 0, -0.37, 0, 0.11, 0.74, 0.11);
    const knee = walk ? Math.max(0, Math.sin(ph + (side < 0 ? 0 : Math.PI) + 0.6))*(run ? 1.1 : 0.7) : 0.05;
    const kn = M(hp, trans(0, -0.74, 0), rotX(knee));
    box(body, kn, 0, -0.38, 0, 0.085, 0.76, 0.085);
    box(body, kn, 0, -0.77, 0.06, 0.1, 0.05, 0.22);
  }
}

// 기어다니는 것: 눈이 없고 입만 있는, 네 다리로 기는 몸
function buildCrawler(body, glow, c, pose, t){
  const M = (...ms) => ms.reduce((a, b) => mul(a, b));
  const run = pose === 'run', scare = pose === 'scare', walk = pose !== 'idle' && !scare;
  const ph = c.ph;
  const root = M(trans(c.x, 0, c.z), rotY(c.h), scaleM(c.scale || 1));
  const torso = M(root, trans(0, scare ? 1.05 : 0.55 + Math.abs(Math.sin(ph))*0.05, scare ? -0.4 : 0), rotX(scare ? -1.0 : 0.04));
  box(body, torso, 0, 0, 0, 0.4, 0.22, 1.1);
  for (let k = 0; k < 5; k++) box(body, torso, 0, 0.13, -0.42 + k*0.2, 0.07, 0.07, 0.08);
  const head = M(torso, trans(0, 0.02, 0.58), rotX(0.15 + (run || scare ? Math.sin(t*22)*0.15 : 0)), rotZ((c.tilt || 0)*0.6));
  box(body, head, 0, 0, 0.13, 0.27, 0.2, 0.3);
  const jaw = M(head, trans(0, -0.08, 0), rotX(scare ? 0.9 : run ? 0.55 : 0.2 + Math.sin(t*3)*0.05));
  box(body, jaw, 0, -0.03, 0.13, 0.23, 0.05, 0.28);
  for (let i = 0; i < 6; i++){ box(glow, head, -0.1 + i*0.04, -0.1, 0.275, 0.014, 0.045, 0.014); box(glow, jaw, -0.09 + i*0.036, 0.0, 0.265, 0.014, 0.04, 0.014); }
  for (const [sx, sz, off] of [[-1, 0.42, 0], [1, 0.42, Math.PI], [-1, -0.45, Math.PI], [1, -0.45, 0]]){
    const sw = walk ? Math.sin(ph + off)*(run ? 0.7 : 0.45) : scare && sz > 0 ? -0.9 : 0;
    const lift = walk ? Math.max(0, Math.sin(ph + off))*0.25 : 0;
    const up = M(torso, trans(sx*0.2, 0, sz), rotY(sw*sx), rotZ(sx*(1.7 + lift)));
    box(body, up, 0, -0.3, 0, 0.07, 0.62, 0.07);
    const fo = M(up, trans(0, -0.62, 0), rotZ(-sx*(1.4 + lift)));
    box(body, fo, 0, -0.33, 0, 0.055, 0.68, 0.055);
    for (let f = 0; f < 3; f++) box(body, M(fo, trans(0, -0.66, 0), rotY((f - 1)*0.5)), 0, -0.02, 0.1, 0.02, 0.02, 0.22);
  }
}
// 눈무리: 크기가 제각각인 세로 눈 일곱 개가 따로따로 깜빡인다. 달려들 때는 한꺼번에 크게 뜬다
const GAZE = [[0, 0.02, 1.5, 0], [-0.36, 0.2, 0.9, 0.35], [0.38, 0.12, 1.0, -0.3], [-0.2, -0.34, 0.75, -0.2], [0.24, -0.3, 0.85, 0.25], [0.12, 0.42, 0.7, 0.1], [-0.5, -0.12, 0.55, -0.45]];
function buildGazer(glow, s, scale, t){
  const M = (...ms) => ms.reduce((a, b) => mul(a, b));
  const M0 = M(trans(s.x, s.y || 1.75, s.z), rotY(s.h), scaleM(scale), rotZ(Math.sin(t*0.7)*0.12));
  GAZE.forEach(([x, y, k, r], i) => {
    const wide = s.state === 'rush' || (s.grow || 0) > 1, open = wide ? 1.35 : Math.min(1, Math.abs(Math.sin(t*0.55 + i*1.9))*5);
    // 양쪽 눈꺼풀을 세 토막씩 이어 위아래가 뾰족한 세로 눈을 만든다
    const h = 0.17*k, w = Math.max(0.006, 0.062*k*open), E = M(M0, trans(x, y, 0), rotZ(r)), T = [-1, -0.45, 0.45, 1];
    for (const sx of [-1, 1]) for (let j = 0; j < 3; j++){
      const x1 = sx*w*(1 - T[j]*T[j]), x2 = sx*w*(1 - T[j+1]*T[j+1]), dx = x2 - x1, dy = (T[j+1] - T[j])*h;
      box(glow, M(E, trans((x1 + x2)/2, (T[j] + T[j+1])/2*h, 0), rotZ(-Math.atan2(dx, dy))), 0, 0, 0, 0.014*k, Math.hypot(dx, dy)*1.08, 0.02);
    }
    if (open > 0.3){ box(glow, E, 0, 0, 0, 0.034*k, h*0.62, 0.02); box(glow, E, 0, 0, 0, 0.018*k, h*1.05, 0.02); }
  });
}

// ===================== 보스 =====================
// 레벨마다 종이를 다 모으면 보스가 깨어난다. 벽의 퓨즈 3개를 올려 출구 전원을 켜고 도망쳐야 한다.
const BOSSES = {
  giant:  {name: '덩치',   obj: '덩치를',   sub: '벽을 부수며 다가오는 거대한 것',     short: '일직선 복도에 서 있지 마라',
           hint: '느리지만 같은 줄에 서면 포효한 뒤 돌진한다 — 옆길로 꺾어 피해라. 벽에 부딪히면 잠시 멈춘다.'},
  shade:  {name: '그림자', obj: '그림자를', sub: '어둠 속에서만 움직이는 것',          short: '손전등으로 비춰라',
           hint: '어둠 속에선 눈만 보인다. 손전등[F]을 비추면 타들어가며 물러난다. 불 켜진 곳에선 느려진다.'},
  hound:  {name: '사냥개', obj: '사냥개를', sub: '앞을 못 보지만, 너보다 빠르다',       short: '불 끄고 웅크려라',
           hint: '발소리와 손전등 빛을 쫓는다. 달리면 끝이다 — 손전등을 끄고 웅크려[C] 조용히 움직여라.'},
  statue: {name: '석상',   obj: '석상을',   sub: '보고 있을 때는 움직이지 않는다',     short: '눈을 떼지 마라',
           hint: '쳐다보는 동안은 멈춘다. 불이 꺼지면 움직인다 — 손전등을 켜고 비추면서 뒷걸음질쳐라.'},
};
const FUSES = 3;
let boss = null, fuses = [], fusesOn = 0, bossPhase = false, fuseHold = 0, introT = 0, statueBlinkT = 6;
const exitOpen = () => bossPhase && fusesOn >= FUSES;

function texFuse(on){
  const [c, x] = mkCanvas(128, 192);
  x.fillStyle = '#34362f'; x.fillRect(0, 0, 128, 192);
  x.fillStyle = '#5b5e55'; x.fillRect(8, 8, 112, 176);
  x.strokeStyle = '#26271f'; x.lineWidth = 3; x.strokeRect(14, 14, 100, 164);
  x.fillStyle = '#e8c22a'; x.fillRect(20, 20, 88, 24);
  x.fillStyle = '#111'; x.font = 'bold 17px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('FUSE', 64, 32);
  x.fillStyle = '#1c1c1a'; x.fillRect(56, 58, 16, 92);
  x.fillStyle = '#b3201a'; x.fillRect(38, on ? 60 : 120, 52, 26);
  x.fillStyle = '#7a140f'; x.fillRect(38, on ? 80 : 140, 52, 6);
  x.fillStyle = on ? '#f4fff4' : '#ff2a2a'; x.beginPath(); x.arc(64, 167, 10, 0, Math.PI*2); x.fill();
  noisePixels(x, 128, 192, 16, mulberry(on ? 9 : 10));
  return c;
}

function placeFuses(){
  fuses = []; fusesOn = 0; fuseHold = 0;
  const dist = bfs(cellOf(player.x, player.z));
  for (let k = 0; k < FUSES; k++){
    const sp = wallSpot(pickWallCell(dist, 4, 12, fuses, 9), 0.28, 0.42, 1.35, 0, 0, 0.75);
    if (sp) fuses.push(Object.assign(sp, {on: false, ping: rng()*2}));
  }
}

function darkCellNear(minD, maxD){
  const f = fieldOf(T); let best = -1, bl = 1e9;
  for (let i = 0; i < W*H; i++) if (f[i] >= minD && f[i] <= maxD){ const l = lightL[i] + Math.random()*30; if (l < bl){ bl = l; best = i; } }
  return best < 0 ? farCell(f, minD) : best;
}

function makeBoss(kind, c){
  return {kind, x: cx_(c), z: cz_(c), h: 0, ph: 0, tilt: 0, twitchT: 1, moving: 0, state: kind === 'hound' ? 'wander' : 'hunt',
          t: 0, t2: 0, cd: 2, stepT: 0, field: null, goal: -1, think: 0, sniffT: 0, clickT: 1, burn: 0, whT: 2,
          scale: kind === 'hound' ? 1.7 : kind === 'shade' ? 1.05 : 1.0, frozen: Math.random()*10, moved: 0, seen: false, lit: false};
}

function startBoss(){
  const B = BOSSES[cfg.boss];
  bossPhase = true;
  // 다른 것들은 숨을 죽인다
  ents = []; if (cfg.boss === 'hound') crawlers = [];
  gazer = null; gazerT = 1e9; lurk = null; lurkT = 1e9; ambush = null; runner = null; phantom = null; peekT = 1e9; scareT = 1e9; audio.silence(false);
  placeFuses();
  const d = bfs(cellOf(player.x, player.z));
  boss = makeBoss(cfg.boss, farCell(d, cfg.boss === 'statue' ? 7 : 11));
  if (cfg.boss === 'hound'){ boss.state = 'hunt'; setGoal(boss, cellOf(player.x, player.z)); }
  bossUI();
}
function bossUI(){
  const B = BOSSES[cfg.boss];
  $('biName').textContent = B.name; $('biSub').textContent = B.sub; $('biHint').textContent = B.hint;
  $('bossIntro').style.opacity = 1; introT = 4.2;
  noteT = 0; $('note').style.opacity = 0; msgT = 0; $('msg').style.opacity = 0;
  $('bossName').textContent = 'BOSS · ' + B.name; $('bossHint').textContent = B.short + ' · 퓨즈 ' + FUSES + '개를 올려 출구 전원을 켜라';
  $('bossBar').style.display = 'block';
  audio.roar(1, 0); shake = 1.5; glitchT = 0.6; forceDark = 0.4; statueBlinkT = 7;
  updateHUD();
}

function resetBossUI(){
  bossPhase = false; boss = null; fuses = []; fusesOn = 0; fuseHold = 0; introT = 0;
  $('bossBar').style.display = 'none'; $('bossIntro').style.opacity = 0; $('fuseProg').style.display = 'none';
}

// 퓨즈를 올리면 큰 소리가 난다
function bossNoise(){
  if (!boss) return;
  if (boss.kind === 'hound'){ boss.state = 'hunt'; setGoal(boss, cellOf(T.x, T.z)); snd('howl', boss, 60, 0.9, 0.5); }
  if (boss.kind === 'shade' && boss.state === 'hide') boss.t2 = Math.min(boss.t2, 1);
}

function updateFuses(dt){
  let near = null; if (CO.rev > 0) { fuseHold = 0; return; }
  for (const f of fuses) if (!f.on && Math.hypot(f.x - player.x, f.z - player.z) < 1.35) near = f;
  if (near){
    fuseHold += dt;
    $('fuseProg').dataset.t = '퓨즈를 올리는 중…'; $('fuseProg').style.display = 'block'; $('fuseFill').style.width = Math.min(100, fuseHold/1.0*100).toFixed(0) + '%';
    if (fuseHold >= 1.0){
      fuseHold = 0; $('fuseProg').style.display = 'none'; if (CO.guest){ near.on = true; CO.ev('fuse', fuses.indexOf(near)); audio.fuse(); } else fuseDone(near, player);
    }
  } else if (fuseHold > 0 || $('fuseProg').style.display !== 'none'){ fuseHold = 0; $('fuseProg').style.display = 'none'; }
  for (const f of fuses){
    if (f.on) continue;
    f.ping -= dt;
    if (f.ping <= 0){ f.ping = 2.4; const d = Math.hypot(f.x - player.x, f.z - player.z); if (d < 32) audio.ping(0.08*Math.pow(1 - d/32, 1.2), panOf(f.x, f.z), true); }
  }
}

function fuseDone(f, p){
  if (!f || f.on) return; f.on = true; fusesOn++; audio.fuse(); T = p; bossNoise(); T = player; updateHUD();
  if (fusesOn >= FUSES) placeDoor(inWin(p.x, p.z) ? bfs(cellOf(p.x, p.z)) : bfs(cellOf(player.x, player.z)), 6, 12);
  fuseMsg();
}
function fuseMsg(){
  if (fusesOn >= FUSES){ showMsg('전원이 들어왔다! 가까운 곳에 초록 EXIT 가 나타났다 — 화살표를 따라가라', 4); audio.unlock(); }
  else showMsg('퓨즈를 올렸다 (' + fusesOn + '/' + FUSES + ') — 철컥, 소리가 울렸다', 3);
}
function torchOn(b, maxD, p = player){
  const d = Math.hypot(b.x - p.x, b.z - p.z);
  return p.torch && d < maxD && inView(b.x, b.z, Math.cos(0.24), p) && canSee(p.x, p.z, b.x, b.z, maxD);
}
const lightAt = (x, z) => lightL[cellOf(x, z)] * flicker;

// 가까이 오면 칸 중심이 아니라 플레이어에게 곧장 다가간다
function closeIn(b, dt, d, sp){
  if (d > 2.8 || d < 0.05 || !canSee(b.x, b.z, T.x, T.z, 3)) return;
  const dx = T.x - b.x, dz = T.z - b.z; b.x += dx/d*sp*dt; b.z += dz/d*sp*dt; b.moving = Math.max(b.moving, sp); turnTo(b, Math.atan2(dx, dz), dt*8);
}
function updateBoss(dt){
  const b = boss, d = Math.hypot(b.x - T.x, b.z - T.z);
  b.t += dt; twitch(b, dt);
  if (b.t < 3){ b.moving = 0; b.h = Math.atan2(T.x - b.x, T.z - b.z); return; } // 깨어나는 중
  if (b.kind === 'giant') updateGiant(b, dt, d);
  else if (b.kind === 'shade') updateShade(b, dt, d);
  else if (b.kind === 'hound') updateHound(b, dt, d);
  else updateStatue(b, dt, d);
}
function bossChasing(){
  const b = boss, d = Math.hypot(b.x - player.x, b.z - player.z);
  if (b.kind === 'giant') return d < 22 || b.state === 'charge' || b.state === 'roar';
  if (b.kind === 'hound') return b.state === 'hunt';
  if (b.kind === 'shade') return b.state !== 'hide' && d < 14;
  return d < 14;
}

// ----- 덩치: 느리게 쫓아오다가, 같은 줄에 서면 돌진 -----
function updateGiant(b, dt, d){
  b.cd -= dt;
  if (b.state === 'hunt'){
    moveAlong(b, fieldOf(T), 1.6, dt); closeIn(b, dt, d, 1.6);
    b.stepT -= dt;
    if (b.stepT <= 0){ b.stepT = 0.75; snd('entStep', b, 32, 0.58, 1.2, 0.45); }
    const dx = T.x - b.x, dz = T.z - b.z;
    if (b.cd <= 0 && d > 3.5 && d < 24 && (Math.abs(dx) < 1.0 || Math.abs(dz) < 1.0) && canSee(b.x, b.z, T.x, T.z, 24)){
      b.state = 'roar'; b.t2 = 1.35; b.dir = Math.abs(dx) < 1.0 ? [0, Math.sign(dz)] : [Math.sign(dx), 0];
      snd('roar', b, 40, 1, 0.6, 0.8); tell(T, '덩치가 포효한다 — 옆길로 피해!', 2);
    }
  } else if (b.state === 'roar'){
    b.moving = 0; b.h = Math.atan2(b.dir[0], b.dir[1]); b.t2 -= dt;
    if (b.t2 <= 0) b.state = 'charge';
  } else if (b.state === 'charge'){
    const sp = 7.5*dt, nx = b.x + b.dir[0]*sp, nz = b.z + b.dir[1]*sp;
    if (solidAt(nx + b.dir[0]*0.9, nz + b.dir[1]*0.9)){
      b.state = 'stun'; b.t2 = 3.4; b.moving = 0;
      snd('slam', b, 36, 1, 0.8, 1.3); blackout = 0.4;
      if (d < 18) tell(T, '벽에 부딪혀 비틀거린다 — 지금이다!', 2);
    } else {
      b.x = nx; b.z = nz; b.moving = 9; b.ph += dt*9*1.4;
      if (b.dir[0]) b.z += (cz_(cellOf(b.x, b.z)) - b.z)*Math.min(1, dt*6); else b.x += (cx_(cellOf(b.x, b.z)) - b.x)*Math.min(1, dt*6);
      b.stepT -= dt; if (b.stepT <= 0){ b.stepT = 0.28; snd('entStep', b, 32, 0.65, 1); }
    }
  } else if (b.state === 'stun'){
    b.moving = 0; b.t2 -= dt; b.tiltTarget = Math.sin(b.t*6)*0.6;
    if (b.t2 <= 0){ b.state = 'hunt'; b.cd = 3; }
  }
  if (d < (b.state === 'charge' ? 1.7 : 1.4)) grab(b, 'giant');
}

// ----- 그림자: 어둠 속에서 다가오고, 빛을 비추면 타서 물러난다 -----
function updateShade(b, dt, d){
  if (b.state === 'hide'){
    b.t2 -= dt;
    if (b.t2 <= 0){ const c = darkCellNear(6, 10); b.x = cx_(c); b.z = cz_(c); b.state = 'hunt'; b.burn = 0; snd('whisper', b, 40); }
    return;
  }
  const torchHit = folk().some(p => torchOn(b, 14, p)), lamp = lightAt(b.x, b.z) > 85;
  b.lit = torchHit || lamp || d < 2.2;
  b.whT -= dt; if (b.whT <= 0){ b.whT = 2.6 + Math.random()*2; snd('whisper', b, 15); }
  if (torchHit){
    b.burn += dt; b.moving = 0; b.h = Math.atan2(T.x - b.x, T.z - b.z); b.tiltTarget = Math.sin(b.t*40)*0.8;
    if (!b.shriek){ b.shriek = true; snd('screech', b, 40, 1, 0.5); glitchT = Math.max(glitchT, 0.25); }
    if (b.burn > 0.7){ b.state = 'hide'; b.t2 = 5 + Math.random()*2; b.shriek = false; b.x = b.z = -999; blackout = 0.25; tell(null, '그림자가 빛에 타서 물러났다', 2); }
    return;
  }
  b.shriek = false; b.burn = Math.max(0, b.burn - dt*0.5);
  moveAlong(b, fieldOf(T), lamp ? 1.0 : 2.7, dt); closeIn(b, dt, d, lamp ? 1.0 : 2.7);
  if (d < 0.9) grab(b, 'shade');
}

// ----- 사냥개: 앞을 못 본다. 소리와 빛을 쫓는다. 너보다 빠르다 -----
function updateHound(b, dt, d){
  b.think -= dt;
  if (b.think <= 0){
    b.think = 0.2;
    const heard = d < noiseRadius()*1.2, light = T.torch && d < 20 && canSee(b.x, b.z, T.x, T.z, 20);
    if (heard || light){
      if (b.state !== 'hunt'){ snd('howl', b, 45, 1, 0.7); glitchT = Math.max(glitchT, 0.2); tell(T, light && !heard ? '빛을 봤다 — 손전등을 꺼!' : '들켰다 — 웅크려!', 1.8); }
      b.state = 'hunt'; setGoal(b, cellOf(T.x, T.z));
    }
    if (b.state === 'wander' && (!b.field || b.goal < 0)) setGoal(b, randomOpen());
  }
  if (b.state === 'sniff'){
    b.moving = 0; b.sniffT -= dt;
    if (b.sniffT <= 0){ b.state = 'wander'; setGoal(b, randomOpen()); }
  } else {
    const arrived = moveAlong(b, b.field, b.state === 'hunt' ? 5.2 : 1.4, dt);
    if (arrived){ if (b.state === 'hunt'){ b.state = 'sniff'; b.sniffT = 3.5; } else setGoal(b, randomOpen()); }
    if (b.state === 'hunt') closeIn(b, dt, d, 5.2);
  }
  b.clickT -= dt;
  if (b.clickT <= 0){ b.clickT = b.state === 'hunt' ? 0.28 : b.state === 'sniff' ? 0.45 : 1.0; snd('growl', b, 28, 0.45, 1.4); }
  if (d < 1.0) grab(b, 'hound');
}

// ----- 석상: 보고 있으면 멈추고, 안 보거나 어두우면 다가온다 -----
function updateStatue(b, dt, d){
  b.seen = folk().some(p => { const pd = Math.hypot(b.x - p.x, b.z - p.z); return pd < 30 && inView(b.x, b.z, Math.cos(0.62), p) && canSee(p.x, p.z, b.x, b.z, 30) && (torchOn(b, 24, p) || (flicker > 0.45 && (lightAt(b.x, b.z) > 45 || pd < 3.5))); });
  if (b.seen){
    b.moving = 0;
    if (!b.wasSeen && b.moved > 2 && d < 7){ jolt(T); }
    b.wasSeen = true; b.moved = 0;
  } else {
    b.wasSeen = false;
    const x0 = b.x, z0 = b.z;
    moveAlong(b, fieldOf(T), 3.2, dt); closeIn(b, dt, d, 3.2);
    const st = Math.hypot(b.x - x0, b.z - z0); b.moved += st;
    if (st > 0){ b.frozen = Math.random()*10; b.tilt = (Math.random() - 0.5)*1.2; }
    b.stepT -= dt; if (b.stepT <= 0){ b.stepT = 0.35; if (st > 0) snd('scrape', b, 18, 0.3, 1); }
  }
  if (d < 1.0) grab(b, 'statue');
}

// ----- 모델 -----
function buildGiant(body, glow, g, pose, t){
  const M = (...ms) => ms.reduce((a, b) => mul(a, b));
  const charge = pose === 'charge', roar = pose === 'roar' || pose === 'scare', stun = pose === 'stun';
  const ph = g.ph, walk = g.moving > 0.1 ? 1 : 0;
  const root = M(trans(g.x, 0, g.z), rotY(g.h));
  const bob = walk*Math.abs(Math.sin(ph))*0.08;
  for (const side of [-1, 1]){
    const la = walk*Math.sin(ph + (side < 0 ? 0 : Math.PI))*(charge ? 0.8 : 0.45);
    const lg = M(root, trans(side*0.45, 0.95 + bob, 0), rotX(la));
    box(body, lg, 0, -0.45, 0, 0.4, 0.95, 0.44);
    box(body, lg, 0, -0.92, 0.12, 0.44, 0.12, 0.62);
  }
  const hip = M(root, trans(0, 0.95 + bob, 0), rotX(charge ? 0.75 : stun ? -0.15 : roar ? 0.05 : 0.35), rotZ(g.tilt*0.25));
  box(body, hip, 0, 0.75, 0, 1.6, 1.2, 0.95);
  box(body, hip, 0, 0.1, 0, 1.15, 0.5, 0.8);
  for (let k = 0; k < 5; k++) box(body, hip, -0.5 + k*0.25, 1.42, -0.2, 0.12, 0.26 + (k % 2)*0.1, 0.12);
  const head = M(hip, trans(0, 1.32, 0.42), rotX(roar ? -0.5 : 0.1), rotZ(g.tilt*0.5 + (stun ? Math.sin(t*5)*0.3 : 0)));
  box(body, head, 0, 0, 0.1, 0.58, 0.5, 0.5);
  for (let i = 0; i < 6; i++) box(glow, head, -0.18 + (i % 3)*0.18, 0.12 - (i/3 | 0)*0.12, 0.356, 0.07, 0.045, 0.01);
  box(glow, head, 0, -0.19, 0.356, 0.44, 0.04, 0.01);
  const jaw = M(head, trans(0, -0.2, 0.1), rotX(roar ? 0.9 + Math.sin(t*30)*0.1 : charge ? 0.55 : 0.15));
  box(body, jaw, 0, -0.08, 0.15, 0.52, 0.14, 0.46);
  box(glow, jaw, 0, -0.01, 0.385, 0.42, 0.04, 0.01);
  for (const side of [-1, 1]){
    const sw = charge ? -1.35 : roar ? -2.3 + Math.sin(t*14 + side)*0.15 : stun ? 0.3 : walk*Math.sin(ph + (side < 0 ? Math.PI : 0))*0.4;
    const sh = M(hip, trans(side*0.95, 1.1, 0.1), rotX(sw), rotZ(side*(roar ? 0.6 : 0.15)));
    box(body, sh, 0, -0.55, 0, 0.38, 1.1, 0.38);
    const el = M(sh, trans(0, -1.1, 0), rotX(-0.3));
    box(body, el, 0, -0.5, 0, 0.32, 1.0, 0.32);
    const hd = M(el, trans(0, -1.0, 0));
    box(body, hd, 0, -0.15, 0.05, 0.44, 0.3, 0.44);
    for (let f = 0; f < 3; f++) box(body, M(hd, trans(-0.13 + f*0.13, -0.3, 0.12), rotX(-0.4)), 0, -0.16, 0, 0.06, 0.32, 0.06);
  }
}
function buildShadeEyes(glow, b, t){
  const M = (...ms) => ms.reduce((a, c) => mul(a, c));
  const root = M(trans(b.x, 2.5 + Math.sin(t*1.3)*0.05, b.z), rotY(Math.atan2(player.x - b.x, player.z - b.z)));
  [[-0.12,0],[0.12,0],[-0.26,0.16],[0.24,0.14],[0,0.3],[-0.07,-0.2],[0.17,-0.27],[-0.3,-0.1]].forEach(([x, y], i) => {
    if (Math.sin(t*3 + i*1.7) > -0.85) box(glow, root, x, y, 0.16, i < 2 ? 0.08 : 0.055, i < 2 ? 0.04 : 0.03, 0.01);
  });
}
function drawBoss(){
  const b = boss, sc = state === 'caught' && b === catcher;
  if (b.kind === 'giant') buildGiant(monBody, monGlow, b, sc ? 'scare' : b.state === 'hunt' ? 'walk' : b.state, totalTime);
  else if (b.kind === 'shade'){
    if (b.state === 'hide') return;
    if (b.lit || sc){ buildMonster(monBody, monGlow, b, sc ? 'scare' : b.moving > 0.1 ? 'run' : 'stare', totalTime); }
    else if (Math.hypot(b.x - player.x, b.z - player.z) < 18) buildShadeEyes(monGlow, b, totalTime);
  }
  else if (b.kind === 'hound'){ const s0 = b.scale; if (sc) b.scale = 1.2; buildCrawler(monBody, monGlow, b, sc ? 'scare' : b.state === 'hunt' ? 'run' : b.moving > 0.1 ? 'walk' : 'idle', totalTime); b.scale = s0; }
  else buildMonster(monBody, monGlow, b, 'scare', sc ? totalTime : b.frozen);
}

// ===================== 맵 생성 =====================
let W, H, grid, lightL, lamps, meshes = {}, doorInfo, items = [], ents = [];
const isSolid = (cx, cz) => cx < 0 || cz < 0 || cx >= W || cz >= H || grid[cz*W + cx] === 1;
const solidAt = (x, z) => isSolid(Math.floor(x / CELL) - OX, Math.floor(z / CELL) - OZ);
const cellOf = (x, z) => (Math.floor(z / CELL) - OZ) * W + Math.floor(x / CELL) - OX;
const cx_ = i => (i % W + OX + 0.5) * CELL, cz_ = i => ((i / W | 0) + OZ + 0.5) * CELL;

function genGrid(cfg){
  W = H = WIN;
  grid = new Uint8Array(W*H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) grid[y*W + x] = solidG(x + OX, y + OZ);
}
// ===================== 끝없는 지도 =====================
// 세상은 8칸짜리 조각(청크)으로 끝없이 이어진다. 같은 자리는 언제 가도 같은 모양이다.
// 화면에 쓰는 건 플레이어 둘레 WIN×WIN 칸뿐이고, 멀어지면 그 창을 옮겨 다시 짓는다.
const CH = 8, WIN = 52;
let OX = 0, OZ = 0, worldSeed = 1, chunkCache = new Map(), leashT = 0;
function hash3(a, b, c){
  let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; h = Math.imul(h, 2246822519); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
function chunkData(cx, cz){
  const key = cx + ',' + cz; let g = chunkCache.get(key); if (g) return g;
  if (chunkCache.size > 3000) chunkCache.clear();
  g = new Uint8Array(CH*CH).fill(1);
  const r = mulberry((Math.imul(cx, 73856093) ^ Math.imul(cz, 19349663) ^ worldSeed) | 0);
  for (let nz = 0; nz < 4; nz++) for (let nx = 0; nx < 4; nx++) g[(1 + nz*2)*CH + 1 + nx*2] = 0;
  // 조각 안은 미로로 다 이어져 있다
  const seen = new Uint8Array(16), st = [[r()*4 | 0, r()*4 | 0]]; seen[st[0][1]*4 + st[0][0]] = 1;
  while (st.length){
    const [x, z] = st[st.length - 1]; let moved = false;
    for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1]].sort(() => r() - 0.5)){
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx > 3 || nz > 3 || seen[nz*4 + nx]) continue;
      seen[nz*4 + nx] = 1; g[(1 + z*2 + dz)*CH + 1 + x*2 + dx] = 0; st.push([nx, nz]); moved = true; break;
    }
    if (!moved) st.pop();
  }
  // 고리 길을 더 뚫어 덜 막히게
  for (let lz = 1; lz < CH; lz++) for (let lx = 1; lx < CH; lx++)
    if (((lx % 2) ^ (lz % 2)) && g[lz*CH + lx] && r() < cfg.loop + 0.12) g[lz*CH + lx] = 0;
  // 서쪽·북쪽 경계: 옆 조각으로 가는 문이 적어도 둘
  for (const side of [0, 1]){
    let n = 0;
    for (let k = 0; k < 4; k++) if (r() < 0.6){ g[side ? 1 + k*2 : (1 + k*2)*CH] = 0; n++; }
    while (n < 2){ const k = r()*4 | 0, i = side ? 1 + k*2 : (1 + k*2)*CH; if (g[i]){ g[i] = 0; n++; } }
  }
  // 기둥이 선 넓은 방
  if (r() < 0.5){
    const ax = 1 + (r()*2 | 0)*2, az = 1 + (r()*2 | 0)*2;
    for (let lz = az; lz <= az + 4; lz++) for (let lx = ax; lx <= ax + 4; lx++) g[lz*CH + lx] = (lx % 2 === 0 && lz % 2 === 0 && r() < 0.6) ? 1 : 0;
  }
  chunkCache.set(key, g);
  return g;
}
function solidG(gx, gz){ const cx = Math.floor(gx/CH), cz = Math.floor(gz/CH); return chunkData(cx, cz)[(gz - cz*CH)*CH + gx - cx*CH]; }
const inWin = (x, z) => { const gx = Math.floor(x/CELL) - OX, gz = Math.floor(z/CELL) - OZ; return gx >= 1 && gz >= 1 && gx < W - 1 && gz < H - 1; };

// 벽에 붙이는 물건(종이·퓨즈)의 자리
function wallSpot(c, hw, hh, yc, offR, rotR, out){
  const x = c % W, y = c / W | 0;
  const walls = [[1,0],[-1,0],[0,1],[0,-1]].filter(([dx, dy]) => isSolid(x+dx, y+dy));
  if (!walls.length) return null;
  const [dx, dy] = walls[rng()*walls.length | 0], nx = -dx, nz = -dy, tx = -nz, tz = nx;
  const fx = cx_(c) + dx*CELL/2 + nx*0.015, fz = cz_(c) + dy*CELL/2 + nz*0.015;
  const px = cx_(c) + dx*CELL/2 + nx*out, pz = cz_(c) + dy*CELL/2 + nz*out;
  const off = (rng() - 0.5)*offR, rot = (rng() - 0.5)*rotR, cr = Math.cos(rot), sr = Math.sin(rot);
  const P = [[-hw,-hh,1,0],[hw,-hh,0,0],[hw,hh,0,1],[-hw,hh,1,1]].map(([a, b, u, v]) => {
    const ra = a*cr - b*sr, rb = a*sr + b*cr;
    return [fx + tx*(off + ra), yc + rb, fz + tz*(off + ra), u, v];
  });
  return {x: px + tx*off, z: pz + tz*off, P, n: [nx, 0, nz], c};
}
function pickWallCell(d, minD, maxD, others, sep){
  for (let t = 0; t < 4000; t++){
    const relax = t > 2500, c = rng()*W*H | 0;
    if (grid[c] || d[c] < (relax ? 2 : minD) || d[c] > (relax ? maxD*2 : maxD)) continue;
    const x = c % W, y = c / W | 0;
    if (!(isSolid(x+1, y) || isSolid(x-1, y) || isSolid(x, y+1) || isSolid(x, y-1))) continue;
    if (others.some(o => Math.hypot(cx_(c) - o.x, cz_(c) - o.z) < (relax ? 4 : sep))) continue;
    return c;
  }
  return cellOf(player.x, player.z);
}
function placeDoor(d, minD, maxD){
  const c = pickWallCell(d, minD, maxD, [], 0);
  const fx0 = c % W, fy0 = c / W | 0;
  const [dx, dy] = [[1,0],[-1,0],[0,1],[0,-1]].filter(([dx, dy]) => isSolid(fx0+dx, fy0+dy))[0] || [1, 0];
  doorInfo = {cell: c, fx: cx_(c) + dx*CELL/2, fz: cz_(c) + dy*CELL/2, nx: -dx, nz: -dy};
  doorInfo.ix = doorInfo.fx + doorInfo.nx*0.9; doorInfo.iz = doorInfo.fz + doorInfo.nz*0.9;
  buildDoorMesh();
}
function buildDoorMesh(){
  freeMesh(meshes.door);
  const db = new Builder(), d = doorInfo, hw = 0.75, hh = 2.5, px = -d.nz, pz = d.nx;
  const fx = d.fx + d.nx*0.02, fz = d.fz + d.nz*0.02;
  db.quad([[fx - px*hw, 0, fz - pz*hw],[fx + px*hw, 0, fz + pz*hw],[fx + px*hw, hh, fz + pz*hw],[fx - px*hw, hh, fz - pz*hw]], [[1,0],[0,0],[0,1],[1,1]], [d.nx,0,d.nz]);
  meshes.door = makeMesh(db.v, db.i, MAT.doorLocked);
}
function buildDecals(){
  for (const m of decalMeshes) freeMesh(m);
  const bs = SCRAWL.map(() => new Builder()); decalPos = [];
  for (let y = 1; y < H-1; y++) for (let x = 1; x < W-1; x++){
    if (grid[y*W+x]) continue;
    const gx = x + OX, gz = y + OZ;
    if (hash3(gx, gz, worldSeed + 21) > 0.022 + stageIdx*0.006) continue;
    const walls = [[1,0],[-1,0],[0,1],[0,-1]].filter(([dx, dy]) => isSolid(x+dx, y+dy)); if (!walls.length) continue;
    const h1 = hash3(gx, gz, worldSeed + 22), h2 = hash3(gx, gz, worldSeed + 23);
    const [dx, dy] = walls[h1*walls.length | 0], nx = -dx, nz = -dy, tx = -nz, tz = nx, c = y*W + x;
    const fx = cx_(c) + dx*CELL/2 + nx*0.012, fz = cz_(c) + dy*CELL/2 + nz*0.012, yc = 1.1 + h2*0.9, hw = 0.85, hh = 0.42, off = (h2 - 0.5)*0.6;
    decalPos.push([fx + nx*2.2 + tx*off, fz + nz*2.2 + tz*off, Math.atan2(nx, nz)]);
    bs[hash3(gx, gz, worldSeed + 24)*SCRAWL.length | 0].quad([[fx + tx*(off - hw), yc - hh, fz + tz*(off - hw)], [fx + tx*(off + hw), yc - hh, fz + tz*(off + hw)], [fx + tx*(off + hw), yc + hh, fz + tz*(off + hw)], [fx + tx*(off - hw), yc + hh, fz + tz*(off - hw)]], [[1,0],[0,0],[0,1],[1,1]], [nx, 0, nz]);
  }
  decalMeshes = bs.map((b, i) => b.v.length ? makeMesh(b.v, b.i, MAT.scrawl[i]) : null);
}
// 플레이어가 창 가운데서 멀어지면 창을 옮겨 다시 짓는다
function recentre(force){
  const pgx = Math.floor(player.x/CELL), pgz = Math.floor(player.z/CELL);
  if (!force && Math.abs(pgx - (OX + W/2)) <= 9 && Math.abs(pgz - (OZ + H/2)) <= 9) return false;
  OX = pgx - (WIN >> 1); OZ = pgz - (WIN >> 1);
  genGrid(cfg); bakeLight(cfg); buildMeshes(); buildDecals();
  pField = null; pfT = 0;
  for (const o of [...ents, ...crawlers, ...(boss ? [boss] : [])]){ o.field = null; o.goal = -1; if ('lastKnown' in o) o.lastKnown = -1; }
  if (doorInfo) doorInfo.cell = inWin(doorInfo.ix, doorInfo.iz) ? cellOf(doorInfo.ix, doorInfo.iz) : -1;
  leash(true);
  return true;
}
// 멀리 떨어진 것들은 플레이어 근처로 다시 데려온다 (끝없는 지도에서 길을 잃지 않게)
function leash(){
  const d = pField || bfs(cellOf(player.x, player.z)), far = (o, lim) => !inWin(o.x, o.z) || Math.hypot(o.x - player.x, o.z - player.z) > lim;
  if (!CO.guest) for (const e of ents) if (far(e, 70)){ const c = farCell(d, 14); e.x = cx_(c); e.z = cz_(c); e.state = 'wander'; e.field = null; e.goal = -1; }
  if (!CO.guest) for (const c0 of crawlers) if (far(c0, 70)){ const c = farCell(d, 12); c0.x = cx_(c); c0.z = cz_(c); c0.state = 'wander'; c0.field = null; c0.goal = -1; }
  for (const w of watchers) if (far(w, 60)){ const c = farCell(d, 9); w.x = cx_(c); w.z = cz_(c); }
  if (!CO.guest && boss && boss.state !== 'hide' && far(boss, 60)){ const c = farCell(d, 12); boss.x = cx_(c); boss.z = cz_(c); boss.field = null; boss.goal = -1; }
  if (gazer && far(gazer, 40)) gazer = null;
  if (CO.guest) return;
  for (const it of items) if (!it.taken && far(it, 60)){
    const s = wallSpot(pickWallCell(d, 6, 16, items.filter(o => o !== it && !o.taken), 10), 0.19, 0.24, 1.25 + rng()*0.4, 1.4, 0.5, 0.7);
    if (s) Object.assign(it, s);
  }
  for (const f of fuses) if (!f.on && far(f, 55)){
    const s = wallSpot(pickWallCell(d, 4, 12, fuses.filter(o => o !== f && !o.on), 8), 0.28, 0.42, 1.35, 0, 0, 0.75);
    if (s) Object.assign(f, s);
  }
  if (doorInfo && far({x: doorInfo.ix, z: doorInfo.iz}, 60)) placeDoor(d, 10, 18);
}

// 위쪽 화살표: 가장 가까운 목표(종이 → 퓨즈 → 출구) 쪽을 가리킨다
function updateCompass(){
  let tgt = null, label = '', best = 1e9;
  if (exitOpen()){ tgt = {x: doorInfo.ix, z: doorInfo.iz}; label = '🚪 EXIT'; }
  else if (bossPhase){ for (const f of fuses) if (!f.on){ const d = Math.hypot(f.x - player.x, f.z - player.z); if (d < best){ best = d; tgt = f; } } label = '⚡ 퓨즈'; }
  else { for (const it of items) if (!it.taken){ const d = Math.hypot(it.x - player.x, it.z - player.z); if (d < best){ best = d; tgt = it; } } label = '📄 종이'; }
  const mate = CO.need(); if (mate){ tgt = mate; label = mate.down ? '🆘 ' + mate.name : '👥 ' + mate.name; }
  const el = $('compass');
  if (!tgt || state !== 'playing'){ el.style.display = 'none'; return; }
  el.style.display = 'block';
  const dx = tgt.x - player.x, dz = tgt.z - player.z;
  let rel = Math.atan2(dx, dz) - Math.atan2(-Math.sin(player.yaw), -Math.cos(player.yaw)); rel = Math.atan2(Math.sin(rel), Math.cos(rel));
  $('cArrow').style.transform = 'rotate(' + (-rel).toFixed(3) + 'rad)';
  $('cText').textContent = label + ' ' + Math.round(Math.hypot(dx, dz)) + 'm';
}

function bfs(start, maxD){
  const d = new Int16Array(W*H).fill(-1), q = new Int32Array(W*H);
  let h = 0, t = 0; d[start] = 0; q[t++] = start;
  while (h < t){
    const c = q[h++], dc = d[c]; if (maxD && dc >= maxD) continue;
    const x = c % W;
    if (x > 0 && !grid[c-1] && d[c-1] < 0){ d[c-1] = dc+1; q[t++] = c-1; }
    if (x < W-1 && !grid[c+1] && d[c+1] < 0){ d[c+1] = dc+1; q[t++] = c+1; }
    if (c >= W && !grid[c-W] && d[c-W] < 0){ d[c-W] = dc+1; q[t++] = c-W; }
    if (c < W*(H-1) && !grid[c+W] && d[c+W] < 0){ d[c+W] = dc+1; q[t++] = c+W; }
  }
  return d;
}
function bakeLight(cfg){
  lamps = [];
  const L = new Float32Array(W*H).fill(0.045);
  for (let y = 1; y < H-1; y++) for (let x = 1; x < W-1; x++){
    const gx = x + OX, gz = y + OZ;
    if (grid[y*W+x] || ((gx % 3) + 3) % 3 !== 1 || ((gz % 3) + 3) % 3 !== 1) continue;
    const alive = hash3(gx, gz, worldSeed + 11) < cfg.lampAlive;
    lamps.push({c: y*W+x, alive, flick: alive && hash3(gx, gz, worldSeed + 12) < 0.12});
  }
  for (const lp of lamps){
    if (!lp.alive) continue;
    const d = bfs(lp.c, 5);
    for (let i = 0; i < W*H; i++) if (d[i] >= 0) L[i] += 0.62 * Math.pow(1 - d[i]/5.5, 1.4);
  }
  // 벽 칸은 옆 빈칸의 평균으로 채워서 경계가 어둡게 번지지 않게
  const out = new Uint8Array(W*H);
  for (let i = 0; i < W*H; i++){
    let v = L[i];
    if (grid[i]){
      let s = 0, n = 0; const x = i % W;
      for (const j of [x > 0 ? i-1 : -1, x < W-1 ? i+1 : -1, i-W, i+W]) if (j >= 0 && j < W*H && !grid[j]){ s += L[j]; n++; }
      v = n ? s/n : 0.05;
    }
    out[i] = clamp(v, 0, 1) * 255;
  }
  lightL = out;
  if (!UL.uL.value){ const t = UL.uL.value = new THREE.DataTexture(out, W, H, THREE.RedFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; }
  UL.uL.value.image.data = out; UL.uL.value.needsUpdate = true; UL.uMS.value.set(W, H); UL.uOr.value.set(OX, OZ);
}
function buildMeshes(){
  for (const k in meshes) freeMesh(meshes[k]);
  const wall = new Builder(), floor = new Builder(), ceil = new Builder(), lampA = new Builder(), lampD = new Builder();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++){
    if (grid[y*W+x]) continue;
    const x0 = (x + OX)*CELL, x1 = x0 + CELL, z0 = (y + OZ)*CELL, z1 = z0 + CELL;
    floor.quad([[x0,0,z0],[x1,0,z0],[x1,0,z1],[x0,0,z1]], [[x0/CELL,z0/CELL],[x1/CELL,z0/CELL],[x1/CELL,z1/CELL],[x0/CELL,z1/CELL]], [0,1,0]);
    ceil.quad([[x0,WALL_H,z0],[x1,WALL_H,z0],[x1,WALL_H,z1],[x0,WALL_H,z1]], [[x0/CELL,z0/CELL],[x1/CELL,z0/CELL],[x1/CELL,z1/CELL],[x0/CELL,z1/CELL]], [0,-1,0]);
    // 옆이 벽이면 벽면
    if (isSolid(x+1, y)) wall.quad([[x1,0,z0],[x1,0,z1],[x1,WALL_H,z1],[x1,WALL_H,z0]], [[0,0],[1,0],[1,1],[0,1]], [-1,0,0]);
    if (isSolid(x-1, y)) wall.quad([[x0,0,z1],[x0,0,z0],[x0,WALL_H,z0],[x0,WALL_H,z1]], [[0,0],[1,0],[1,1],[0,1]], [1,0,0]);
    if (isSolid(x, y+1)) wall.quad([[x1,0,z1],[x0,0,z1],[x0,WALL_H,z1],[x1,WALL_H,z1]], [[0,0],[1,0],[1,1],[0,1]], [0,0,-1]);
    if (isSolid(x, y-1)) wall.quad([[x0,0,z0],[x1,0,z0],[x1,WALL_H,z0],[x0,WALL_H,z0]], [[0,0],[1,0],[1,1],[0,1]], [0,0,1]);
  }
  for (const lp of lamps){
    const cx = cx_(lp.c), cz = cz_(lp.c), b = lp.alive ? lampA : lampD, y = WALL_H - 0.02;
    b.quad([[cx-0.75,y,cz-0.4],[cx+0.75,y,cz-0.4],[cx+0.75,y,cz+0.4],[cx-0.75,y,cz+0.4]], [[0,0],[1,0],[1,1],[0,1]], [0,-1,0]);
  }
  meshes = {wall: makeMesh(wall.v, wall.i, MAT.wall, true), floor: makeMesh(floor.v, floor.i, MAT.floor), ceil: makeMesh(ceil.v, ceil.i, MAT.ceil),
            lampA: makeMesh(lampA.v, lampA.i, MAT.lampA), lampD: makeMesh(lampD.v, lampD.i, MAT.lampD)};
  if (doorInfo) buildDoorMesh();
}

// ===================== 게임 상태 =====================
const player = {x: 0, z: 0, yaw: 0, pitch: 0, lives: 3, eye: 1.6, crouch: false, stamina: 1, bob: 0, stepT: 0, moving: 0, sprint: false, exhausted: false, torch: false, battery: 1};
let decalPos = [], pField = null, pfT = 0, faceDelay = 0, forceDark = 0, forceBright = 0;
let crawlers = [], watchers = [], gazer = null, gazerT = 30, scareT = 30, ambush = null, runner = null, decalMeshes = [], faintT = 0, glitchT = 0, faceT = 0, pickups = 0;
let phantom = null, peekT = 30, breathT = 4, lurk = null, lurkT = 40;
let stageIdx = 0, cfg = STAGES[0], state = 'title', got = 0, stageTime = 0, totalTime = 0, deaths = 0;
let flicker = 1, blackout = 0, shake = 0, catcher = null, caughtT = 0, msgT = 0;

const makeEnt = (x, z) => ({x, z, h: 0, ph: 0, tilt: 0, twitchT: 2, moving: 0, state: 'wander', goal: -1, field: null, fieldT: 0, think: 0, unseen: 0, stareT: 0, lastKnown: -1, stepT: 0, seen: false, sawOnce: false});
const makeCrawler = (x, z) => ({x, z, h: 0, ph: 0, tilt: 0, twitchT: 1, state: 'wander', field: null, goal: -1, think: 0, sniffT: 0, clickT: 1, moving: 0});
function placeThings(){
  player.x = 1.5*CELL; player.z = 1.5*CELL; player.yaw = -Math.PI*0.75; player.pitch = 0; player.stamina = 1;
  // 시작할 때 가장 길게 트인 쪽을 바라본다
  let best = 0;
  for (let a = 0; a < Math.PI*2; a += Math.PI/2){ let d = 0; while (d < 60 && !solidAt(player.x - Math.sin(a)*d, player.z - Math.cos(a)*d)) d += 0.25; if (d > best){ best = d; player.yaw = a; } }
  const start = cellOf(player.x, player.z), dist = bfs(start);
  const open = []; for (let i = 0; i < W*H; i++) if (dist[i] > 0) open.push(i);
  placeDoor(dist, 14, 22);
  // 종이 조각: 벽에 붙어 있고, 서로 떨어지게 (끝없는 지도라 너무 멀리 두지 않는다)
  items = [];
  const order = NOTES.map((_, i) => i).sort(() => rng() - 0.5);
  for (let k = 0; k < cfg.items; k++){
    const sp = wallSpot(pickWallCell(dist, 5, 16, items, 14), 0.19, 0.24, 1.25 + rng()*0.4, 1.4, 0.5, 0.7);
    if (sp) items.push(Object.assign(sp, {note: order[k % order.length], taken: false, ping: rng()*3}));
  }
  // 그것: 멀리서 시작
  ents = [];
  for (let k = 0; k < cfg.ents; k++){
    let c, t = 0; do { c = open[rng()*open.length | 0]; } while ((dist[c] < 16 + k*4 || ents.some(e => cellOf(e.x, e.z) === c)) && t++ < 3000);
    ents.push(makeEnt(cx_(c), cz_(c)));
  }
}
function farCell(dist, minD){
  const open = []; for (let i = 0; i < W*H; i++) if (dist[i] >= minD) open.push(i);
  if (!open.length){ let b = Math.max(0, cellOf(player.x, player.z)); for (let i = 0; i < W*H; i++) if (dist[i] > dist[b]) b = i; return b; }
  return open[rng()*open.length | 0];
}
function placeExtras(){
  const dist = bfs(cellOf(player.x, player.z));
  crawlers = [];
  for (let k = 0; k < cfg.crawlers; k++){ const c = farCell(dist, 14); crawlers.push(makeCrawler(cx_(c), cz_(c))); }
  watchers = [];
  for (let k = 0; k < cfg.watchers; k++){ const c = farCell(dist, 9); watchers.push({x: cx_(c), z: cz_(c), h: rng()*6.28, ph: 0, tilt: 0.3, twitchT: 1, state: 'stare', moveT: 2}); }
  gazer = null; gazerT = 25 + Math.random()*20; scareT = 30 + Math.random()*20; ambush = null; runner = null;
  buildDecals();
}
function respawn(){
  // 목숨 하나를 잃고 처음 자리에서 깨어난다. 괴물들은 멀리 흩어진다
  // 끝없는 지도: 쓰러진 그 자리에서 깨어나고, 괴물들은 멀리 흩어진다
  player.pitch = 0; player.stamina = 1;
  const dist = bfs(cellOf(player.x, player.z));
  if (CO.on){ if (CO.guest) CO.ev('scat'); else scatterNear(player); } else {
  for (const e of ents){ const c = farCell(dist, 16); e.x = cx_(c); e.z = cz_(c); e.state = 'wander'; e.goal = -1; e.field = null; e.unseen = 0; }
  for (const c0 of crawlers){ const c = farCell(dist, 12); c0.x = cx_(c); c0.z = cz_(c); c0.state = 'wander'; c0.field = null; c0.goal = -1; }
  }
  for (const w of watchers){ if (Math.hypot(w.x - player.x, w.z - player.z) < 12){ const c = farCell(dist, 9); w.x = cx_(c); w.z = cz_(c); } }
  gazer = null; gazerT = 25; lurk = null; lurkT = 30; phantom = null; ambush = null; runner = null; audio.silence(false);
  blackout = 0; flicker = 1; catcher = null;
  if (boss && !CO.on){ const c = farCell(dist, 12), k = boss.kind; Object.assign(boss, makeBoss(k, c)); boss.t = 1; if (k === 'hound'){ boss.state = 'wander'; } }
  fuseHold = 0; $('fuseProg').style.display = 'none';
}
function startStage(i, seed){
  stageIdx = i; cfg = STAGES[i]; got = 0; stageTime = 0; blackout = 0; shake = 0; catcher = null;
  phantom = null; peekT = 25 + Math.random()*20; lurk = null; lurkT = 20 + Math.random()*15; audio.silence(false); player.battery = 1; player.torch = false; noteT = 0; $('note').style.opacity = 0;
  rng = mulberry((Date.now() ^ (i * 7919)) & 0xffffffff);
  worldSeed = seed ?? (rng()*2147483647) | 0; chunkCache.clear(); doorInfo = null; boss = null; fuses = [];
  OX = 1 - (WIN >> 1); OZ = 1 - (WIN >> 1);
  genGrid(cfg); bakeLight(cfg); placeThings(); buildMeshes(); placeExtras();
  if (CO.on){ player.x += Math.cos(CO.id*1.57)*0.6; player.z += Math.sin(CO.id*1.57)*0.6; }
  player.lives = MAXL; updateLives(); pickups = 0; faceDelay = 0; faceT = 0; resetBossUI();
  document.title = 'BACKROOMS — ' + cfg.name;
  $('lvl').textContent = cfg.name; updateHUD();
  showMsg(cfg.name + ' · ' + cfg.sub + ' — 벽에 붙은 종이 조각 ' + cfg.items + '장을 찾아라. 다 모으면… 무언가 깨어난다', 4.5);
  T = player; grace = 0; if (CO.on && !CO.guest) CO.begin();
}
const MAXL = 5;
function updateLives(){ $('lives').textContent = '목숨 ' + '♥'.repeat(player.lives) + '♡'.repeat(Math.max(0, MAXL - player.lives)); }
function updateHUD(){
  $('items').textContent = bossPhase ? '퓨즈 ' + fusesOn + ' / ' + FUSES + ' — 퓨즈 앞에 서 있으면 올라간다' : '종이 조각 ' + got + ' / ' + cfg.items;
  $('goal').textContent = exitOpen() ? '전원이 들어왔다 — 초록 EXIT 로 도망쳐라' : bossPhase ? '출구 전원이 꺼져 있다' : '출구는 잠겨 있다';
  $('goal').style.color = got >= cfg.items ? '#7fe07f' : '#a99d6b';
}
let noteT = 0;
function showNote(t){ $('note').textContent = t; $('note').style.opacity = 0.93; noteT = 2.6; }
function showMsg(t, dur){ $('msg').textContent = t; $('msg').style.opacity = 1; msgT = dur || 3; }

// ===================== 입력 =====================
const keys = {};
let noLock = false, dragging = false, lastMX = null, lastMY = null;
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  keys[e.code] = true;
  if (e.code === 'KeyR' && state === 'over') retry();
  if (e.code === 'KeyF' && !e.repeat) toggleTorch();
  if (e.code === 'Enter' && state === 'clear') nextStage();
  if (e.code === 'Escape' && state === 'playing' && noLock) setPause(true);
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
// 터치·컨트롤러가 채우는 아날로그 입력 (키보드와 합쳐진다)
const inp = { mx: 0, mz: 0, lx: 0, ly: 0, sprint: false, crouch: false, tCrouch: false };
function toggleTorch(){ if (state !== 'playing') return; player.torch = !player.torch && player.battery > 0.02; audio.click(); }
function look(dx, dy){ player.yaw -= dx * 0.0022; player.pitch = clamp(player.pitch - dy * 0.0022, -1.35, 1.35); }
addEventListener('mousemove', e => {
  if (state !== 'playing' && state !== 'down') return;
  if (document.pointerLockElement === canvas) look(e.movementX, e.movementY);
  else { // 잠금이 안 되는 환경: 클릭 없이 마우스를 움직이기만 해도 시선이 돈다
    if (lastMX !== null) look((e.clientX - lastMX)*1.6, (e.clientY - lastMY)*1.6);
    lastMX = e.clientX; lastMY = e.clientY;
  }
});
canvas.addEventListener('mousedown', e => {
  dragging = true;
  if (state === 'playing' && document.pointerLockElement !== canvas && !noLock) lockPointer();
});
addEventListener('mouseup', () => { dragging = false; });
document.addEventListener('mouseleave', () => { lastMX = lastMY = null; });
function noiseRadius(){ return T.moving === 2 ? 17 : T.moving === 1 ? 6 : 0; }
function lockPointer(){
  if (document.body.classList.contains('touch')) return;
  try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { noLock = true; }); } catch (e) { noLock = true; }
}
let hadLock = false;
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === canvas) { hadLock = true; return; }
  if (hadLock && state === 'playing' && !document.hidden) setPause(true);
});
document.addEventListener('pointerlockerror', () => { noLock = true; });
function setPause(p){
  resetTouch();
  if (p){ state = 'paused'; $('pause').classList.remove('hidden'); audio.duck(true); }
  else { state = 'playing'; $('pause').classList.add('hidden'); audio.duck(false); lockPointer(); }
}
$('warnOk').onclick = () => $('warn').classList.add('hidden');
$('startBtn').onclick = () => { audio.init(); $('title').classList.add('hidden'); totalTime = 0; deaths = 0; startStage(0); state = 'playing'; lockPointer(); };
$('resumeBtn').onclick = () => setPause(false);
$('retryBtn').onclick = () => retry();
$('nextBtn').onclick = () => nextStage();
// ---------- 터치 (태블릿·폰) ----------
const tui = $('tui'), joy = $('joy'), joyKnob = $('joyKnob');
let joyId = null, joyX = 0, joyY = 0, lookId = null, lookX = 0, lookY = 0;
const btnTouch = {};
// 컨트롤러로 시작해 소리가 막혔을 때, 아무 클릭·키로 소리를 깨운다
addEventListener('pointerdown', () => { if (state !== 'title') audio.init(); });
addEventListener('keydown', () => { if (state !== 'title') audio.init(); });
function markTouch(){ if (!document.body.classList.contains('touch')){ document.body.classList.add('touch'); noLock = true; } }
addEventListener('touchstart', markTouch, { passive: true, capture: true });
function tbHit(t){ const el = document.elementFromPoint(t.clientX, t.clientY); return el && el.closest && el.closest('.tb'); }
tui.addEventListener('touchstart', e => {
  e.preventDefault(); audio.init();
  for (const t of e.changedTouches){
    const b = tbHit(t);
    if (b){
      btnTouch[t.identifier] = b.id;
      if (b.id === 'tbRun'){ inp.sprint = true; b.classList.add('on'); }
      else if (b.id === 'tbCrouch'){ inp.tCrouch = !inp.tCrouch; b.classList.toggle('on', inp.tCrouch); }
      else if (b.id === 'tbTorch') toggleTorch();
      else if (b.id === 'tbPause' && state === 'playing') setPause(true);
      continue;
    }
    if (t.clientX < innerWidth*0.45 && joyId === null){
      joyId = t.identifier; joyX = t.clientX; joyY = t.clientY;
      joy.style.left = joyX + 'px'; joy.style.top = joyY + 'px'; joy.style.display = 'block'; joyKnob.style.transform = '';
      $('joyHint').style.display = 'none';
    } else if (lookId === null){ lookId = t.identifier; lookX = t.clientX; lookY = t.clientY; }
  }
}, { passive: false });
tui.addEventListener('touchmove', e => {
  e.preventDefault();
  for (const t of e.changedTouches){
    if (t.identifier === joyId){
      let dx = t.clientX - joyX, dy = t.clientY - joyY; const d = Math.hypot(dx, dy), R = 60;
      if (d > R){ dx *= R/d; dy *= R/d; }
      joyKnob.style.transform = `translate(${dx}px,${dy}px)`;
      const m = Math.min(1, d/R), k = m < 0.15 ? 0 : (m - 0.15)/0.85 / (Math.hypot(dx, dy) || 1);
      inp.mx = dx*k; inp.mz = -dy*k;
    } else if (t.identifier === lookId){
      if (state === 'playing') look((t.clientX - lookX)*2.3, (t.clientY - lookY)*2.3);
      lookX = t.clientX; lookY = t.clientY;
    }
  }
}, { passive: false });
function touchEnd(e){
  for (const t of e.changedTouches){
    const b = btnTouch[t.identifier];
    if (b){ delete btnTouch[t.identifier]; if (b === 'tbRun'){ inp.sprint = false; $('tbRun').classList.remove('on'); } continue; }
    if (t.identifier === joyId){ joyId = null; inp.mx = inp.mz = 0; joy.style.display = 'none'; }
    if (t.identifier === lookId) lookId = null;
  }
}
tui.addEventListener('touchend', touchEnd); tui.addEventListener('touchcancel', touchEnd);
function resetTouch(){ joyId = lookId = null; inp.mx = inp.mz = 0; inp.sprint = false; joy.style.display = 'none'; $('tbRun').classList.remove('on'); }

// ---------- 게임패드 (엑스박스·플스 컨트롤러) ----------
let padPrev = [], padOn = false;
addEventListener('gamepadconnected', () => { padOn = true; document.body.classList.add('pad'); showMsg('🎮 컨트롤러 연결됨', 2); });
addEventListener('gamepaddisconnected', () => { inp.lx = inp.ly = 0; if (!document.body.classList.contains('touch')){ inp.mx = inp.mz = 0; } inp.crouch = false; });
function dz(v){ const a = Math.abs(v); return a < 0.18 ? 0 : Math.sign(v) * (a - 0.18)/0.82; }
function pollPad(dt){
  if (!padOn || !navigator.getGamepads) return;
  const gp = [...navigator.getGamepads()].find(g => g && g.connected);
  if (!gp) return;
  const B = i => { const b = gp.buttons[i]; return !!b && (b.pressed || b.value > 0.5); };
  const now = gp.buttons.map((_, i) => B(i)), hit = i => now[i] && !padPrev[i];
  const ax = gp.axes;
  const mx = dz(ax[0] || 0) + (B(15) ? 1 : 0) - (B(14) ? 1 : 0), mz = -dz(ax[1] || 0) + (B(12) ? 1 : 0) - (B(13) ? 1 : 0);
  if (joyId === null){ inp.mx = mx; inp.mz = mz; }
  inp.lx = dz(ax[2] || 0); inp.ly = dz(ax[3] || 0);
  inp.padSprint = B(7) || B(5) || B(10);
  inp.crouch = B(6) || B(4);
  if (hit(3)) toggleTorch();
  if (hit(9)){ if (state === 'playing') setPause(true); else if (state === 'paused') setPause(false); }
  if (hit(0) || hit(1) && state !== 'playing'){
    if (!$('warn').classList.contains('hidden')) $('warnOk').click();
    else if (state === 'title' || !$('title').classList.contains('hidden')){ $('startBtn').click(); setTimeout(() => { if (audio.suspended) showMsg('소리가 안 들리면 화면을 한 번 클릭하세요', 4); }, 400); }
    else if (state === 'paused') setPause(false);
    else if (state === 'over') retry();
    else if (state === 'clear') nextStage();
  }
  padPrev = now;
}
function retry(){ if (CO.guest) return; $('over').classList.add('hidden'); $('red').style.opacity = 0; audio.duck(false); startStage(stageIdx); state = 'playing'; lockPointer(); }
function nextStage(){ if (CO.guest && stageIdx + 1 < STAGES.length) return;
  $('clear').classList.add('hidden'); audio.duck(false);
  if (stageIdx + 1 >= STAGES.length){ location.reload(); return; }
  startStage(stageIdx + 1); state = 'playing'; lockPointer();
}

// ===================== 소리 (Web Audio 로 합성) =====================
const audio = (() => {
  let screamT = 40, humMul = 1, ctx = null, master, hum, buzz, drone, droneF, noiseBuf, heartT = 0, knockT = 15;
  function init(){
    if (ctx){ ctx.resume(); return; }
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random()*2 - 1;
    // 형광등 웅웅거림
    hum = ctx.createGain(); hum.gain.value = 0.05; hum.connect(master);
    const o1 = ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 60;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320; o1.connect(lp); lp.connect(hum);
    const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = 120; const g2 = ctx.createGain(); g2.gain.value = 0.6; o2.connect(g2); g2.connect(hum);
    const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3800; bp.Q.value = 6;
    buzz = ctx.createGain(); buzz.gain.value = 0.25; n.connect(bp); bp.connect(buzz); buzz.connect(hum);
    o1.start(); o2.start(); n.start();
    // 그것이 가까우면 깔리는 저음
    drone = ctx.createGain(); drone.gain.value = 0; drone.connect(master);
    droneF = ctx.createBiquadFilter(); droneF.type = 'lowpass'; droneF.frequency.value = 180; droneF.connect(drone);
    for (const f of [36.7, 38.9, 55.1]){ const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(droneF); o.start(); }
    // 늘 깔리는 바람 같은 불안한 소리
    const wn = ctx.createBufferSource(); wn.buffer = noiseBuf; wn.loop = true; wn.playbackRate.value = 0.5;
    const wf = ctx.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 260; wf.Q.value = 0.8;
    const wg = ctx.createGain(); wg.gain.value = 0.05; wn.connect(wf); wf.connect(wg); wg.connect(master); wn.start();
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = ctx.createGain(); lg.gain.value = 0.035; lfo.connect(lg); lg.connect(wg.gain); lfo.start();
    const lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.11; const lg2 = ctx.createGain(); lg2.gain.value = 140; lfo2.connect(lg2); lg2.connect(wf.frequency); lfo2.start();
    for (const f of [55, 58.3]){ const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; const g = ctx.createGain(); g.gain.value = 0.035; o.connect(g); g.connect(master); o.start(); }
  }
  function env(node, t, a, peak, dec){ node.gain.setValueAtTime(0.0001, t); node.gain.exponentialRampToValueAtTime(peak, t + a); node.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  function panner(p){ const s = ctx.createStereoPanner(); s.pan.value = clamp(p, -1, 1); s.connect(master); return s; }
  function noiseHit(vol, freq, dur, pan){
    if (!ctx) return; const t = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = 0.6 + Math.random()*0.3;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = ctx.createGain(); env(g, t, 0.005, vol, dur);
    s.connect(f); f.connect(g); g.connect(panner(pan || 0)); s.start(t, Math.random()*1.5); s.stop(t + dur + 0.1);
  }
  function tone(freq, type, vol, a, dec, pan, glideTo){
    if (!ctx) return; const t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t); if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + a + dec);
    const g = ctx.createGain(); env(g, t, a, vol, dec); o.connect(g); g.connect(panner(pan || 0)); o.start(t); o.stop(t + a + dec + 0.1);
  }
  return {
    init,
    get ready(){ return !!ctx; },
    get suspended(){ return !ctx || ctx.state !== 'running'; },
    duck(on){ if (ctx) master.gain.setTargetAtTime(on ? 0.25 : 0.9, ctx.currentTime, 0.2); },
    step(vol){ noiseHit(vol, 520, 0.09, (Math.random()-0.5)*0.2); },
    entStep(vol, pan){ noiseHit(vol, 160, 0.16, pan); tone(48, 'sine', vol*0.8, 0.005, 0.15, pan); },
    pickup(){ noiseHit(0.35, 6000, 0.18); tone(196, 'sine', 0.18, 0.05, 1.6, 0, 185); tone(207, 'sine', 0.14, 0.05, 1.6, 0, 199); },
    ping(vol, pan, hi){ tone(hi ? 1320 : 440, 'sine', vol, 0.01, 1.2, pan); tone(hi ? 1980 : 660, 'sine', vol*0.4, 0.01, 0.9, pan); },
    unlock(){ [392, 523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 'triangle', 0.18, 0.01, 0.9), i*130)); },
    sting(){ for (const f of [233, 247, 262, 277]) tone(f, 'sawtooth', 0.07, 0.9, 1.0, 0, f*0.7); noiseHit(0.25, 2500, 1.4); },
    scream(){ for (const f of [180, 190, 260, 380]) tone(f, 'sawtooth', 0.22, 0.02, 1.3, 0, f*3); noiseHit(0.9, 6000, 1.2); noiseHit(0.8, 900, 1.4); },
    knock(pan){ for (let i = 0; i < 3; i++) setTimeout(() => { noiseHit(0.18, 300, 0.12, pan); tone(70, 'sine', 0.15, 0.003, 0.12, pan); }, i*260); },
    rustle(vol, pan){ noiseHit(vol, 5000, 0.12, pan); setTimeout(() => noiseHit(vol*0.7, 4200, 0.1, pan), 90); },
    click(){ tone(2400, 'square', 0.06, 0.001, 0.03); },
    breath(vol, pan){
      if (!ctx) return; const t = ctx.currentTime;
      for (const [st, dur, f] of [[0, 0.9, 700], [1.1, 1.1, 520]]){
        const s = ctx.createBufferSource(); s.buffer = noiseBuf; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 1.5;
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t + st); g.gain.exponentialRampToValueAtTime(vol, t + st + dur*0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + st + dur);
        s.connect(bp); bp.connect(g); g.connect(panner(pan)); s.start(t + st, Math.random()); s.stop(t + st + dur + 0.05);
      }
      tone(90, 'sawtooth', vol*0.12, 0.3, 0.8, pan, 70);
    },
    whisper(pan){
      if (!ctx) return; const t = ctx.currentTime;
      for (let i = 0; i < 7; i++){
        const s = ctx.createBufferSource(); s.buffer = noiseBuf; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 9;
        bp.frequency.setValueAtTime(900 + Math.random()*1800, t + i*0.22); bp.frequency.linearRampToValueAtTime(700 + Math.random()*2200, t + i*0.22 + 0.2);
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t + i*0.22); g.gain.exponentialRampToValueAtTime(0.35, t + i*0.22 + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + i*0.22 + 0.21);
        s.connect(bp); bp.connect(g); g.connect(panner(pan)); s.start(t + i*0.22, Math.random()); s.stop(t + i*0.22 + 0.25);
      }
    },
    silence(on){ humMul = on ? 0 : 1; },
    clicks(vol, pan){ for (let i = 0; i < 3; i++) setTimeout(() => { tone(1700 + Math.random()*600, 'square', vol*0.5, 0.001, 0.015, pan); noiseHit(vol*0.6, 3000, 0.02, pan); }, i*45); },
    creak(vol, pan){ tone(140 + Math.random()*40, 'sawtooth', vol*0.4, 0.05, 0.4, pan, 90); noiseHit(vol*0.5, 400, 0.25, pan); },
    giggle(vol, pan){ for (let i = 0; i < 6; i++) setTimeout(() => tone(900 + Math.random()*350, 'triangle', vol, 0.01, 0.09, pan, 700), i*95); },
    gazerScream(){ for (const f of [520, 780, 1040]) tone(f, 'sawtooth', 0.15, 0.01, 1.1, 0, f*1.8); noiseHit(0.8, 8000, 0.9); },
    screech(pan, vol){ tone(1500, 'sawtooth', 0.12*vol, 0.02, 0.6, pan, 600); tone(1580, 'sawtooth', 0.1*vol, 0.02, 0.6, pan, 640); noiseHit(0.3*vol, 5000, 0.5, pan); },
    powerDown(){ tone(120, 'sawtooth', 0.25, 0.01, 1.2, 0, 25); noiseHit(0.4, 900, 0.3); },
    farScream(pan){
      if (!ctx) return; const t = ctx.currentTime;
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(700, t); o.frequency.exponentialRampToValueAtTime(260, t + 1.6);
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
      o.connect(f); f.connect(g); g.connect(panner(pan)); o.start(t); o.stop(t + 1.8);
    },
    scare(){ for (const f of [311, 330, 349, 466, 622]) tone(f, 'sawtooth', 0.16, 0.005, 0.9, 0, f*0.5); noiseHit(1.0, 7000, 0.7); noiseHit(0.9, 1200, 0.9); tone(55, 'sine', 0.9, 0.005, 0.8); },
    roar(vol, pan){ vol = vol || 1; for (const f of [70, 74, 110, 147]) tone(f, 'sawtooth', 0.22*vol, 0.08, 1.6, pan || 0, f*0.6); noiseHit(0.6*vol, 700, 1.6, pan || 0); },
    slam(vol, pan){ noiseHit(0.9*vol, 500, 0.6, pan); tone(42, 'sine', 0.9*vol, 0.003, 0.7, pan, 28); },
    howl(pan, vol){ tone(380, 'sawtooth', 0.14*vol, 0.15, 1.3, pan, 900); tone(395, 'sawtooth', 0.1*vol, 0.15, 1.3, pan, 940); noiseHit(0.25*vol, 3000, 0.9, pan); },
    growl(vol, pan){ tone(65 + Math.random()*15, 'sawtooth', vol*0.5, 0.04, 0.35, pan, 50); noiseHit(vol*0.6, 300, 0.3, pan); },
    fuse(){ noiseHit(0.6, 2500, 0.25); tone(60, 'square', 0.25, 0.005, 0.5); setTimeout(() => tone(120, 'sawtooth', 0.12, 0.05, 1.2), 150); },
    scrape(vol, pan){ noiseHit(vol, 1400, 0.3, pan); tone(90, 'sawtooth', vol*0.3, 0.02, 0.25, pan, 70); },
    exitDoor(){ noiseHit(0.5, 700, 1.5); tone(80, 'sine', 0.4, 0.02, 2.0, 0, 30); },
    update(dt, fl, nearest, chasing){
      if (!ctx) return; const t = ctx.currentTime;
      hum.gain.setTargetAtTime(0.045 * fl * humMul, t, humMul ? 0.03 : 0.6);
      buzz.gain.setTargetAtTime(fl < 0.7 ? 0.6 : 0.22, t, 0.02);
      const dn = clamp(1 - nearest/32, 0, 1);
      drone.gain.setTargetAtTime(dn*dn*0.30 + (chasing ? 0.08 : 0), t, 0.3);
      droneF.frequency.setTargetAtTime(120 + dn*300, t, 0.3);
      // 심장 소리
      if (nearest < 18 || chasing){
        heartT -= dt;
        if (heartT <= 0){ const rate = chasing ? 0.42 : 0.5 + nearest/18*0.6; heartT = rate; tone(52, 'sine', 0.5, 0.005, 0.14); setTimeout(() => tone(46, 'sine', 0.35, 0.005, 0.16), 140); }
      }
      // 멀리서 들리는 두드림
      knockT -= dt; if (knockT <= 0){ knockT = 18 + Math.random()*25; this.knock(Math.random()*2 - 1); }
      screamT -= dt; if (screamT <= 0){ screamT = 50 + Math.random()*60; this.farScream(Math.random()*2 - 1); }
    }
  };
})();

// ===================== 수학 =====================
function mul(a, b){ const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++){ let s = 0; for (let k = 0; k < 4; k++) s += a[k*4+r]*b[c*4+k]; o[c*4+r] = s; } return o; }
function perspective(fov, asp, n, f){ const t = 1/Math.tan(fov/2), o = new Float32Array(16); o[0] = t/asp; o[5] = t; o[10] = (f+n)/(n-f); o[11] = -1; o[14] = 2*f*n/(n-f); return o; }
function rotY(a){ const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]); }
function rotX(a){ const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]); }
function rotZ(a){ const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]); }
function scaleM(k){ return new Float32Array([k,0,0,0, 0,k,0,0, 0,0,k,0, 0,0,0,1]); }
function trans(x, y, z){ return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1]); }

function canSee(ax, az, bx, bz, maxD){
  const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz);
  if (d > maxD) return false;
  const n = Math.ceil(d / 0.3);
  for (let i = 1; i < n; i++){ if (solidAt(ax + dx*i/n, az + dz*i/n)) return false; }
  return true;
}
function tryMove(dx, dz){
  const nx = player.x + dx;
  if (!solidAt(nx - PR, player.z - PR) && !solidAt(nx + PR, player.z - PR) && !solidAt(nx - PR, player.z + PR) && !solidAt(nx + PR, player.z + PR)) player.x = nx;
  const nz = player.z + dz;
  if (!solidAt(player.x - PR, nz - PR) && !solidAt(player.x + PR, nz - PR) && !solidAt(player.x - PR, nz + PR) && !solidAt(player.x + PR, nz + PR)) player.z = nz;
}
function panOf(x, z){ const dx = x - player.x, dz = z - player.z, d = Math.hypot(dx, dz) || 1; return (dx*Math.cos(player.yaw) - dz*Math.sin(player.yaw)) / d; }

// ===================== 업데이트 =====================
function update(dt){
  stageTime += dt; totalTime += dt;
  if (msgT > 0){ msgT -= dt; if (msgT <= 0) $('msg').style.opacity = 0; }
  if (noteT > 0){ noteT -= dt; if (noteT <= 0) $('note').style.opacity = 0; }
  if (state === 'caught'){ updateCaught(dt); return; }
  if (state === 'faint'){
    faintT -= dt;
    if (faintT <= 0){ state = 'playing'; $('faint').style.opacity = 0; showMsg('…정신이 들었다. 그것은 멀어졌다', 2.5); }
    return;
  }
  // --- 플레이어 ---
  let fx = inp.mx, fz = inp.mz;
  if (inp.lx || inp.ly){ player.yaw -= inp.lx*2.8*dt; player.pitch = clamp(player.pitch - inp.ly*1.9*dt, -1.35, 1.35); }
  if (keys.KeyW) fz += 1;
  if (keys.KeyS) fz -= 1;
  if (keys.KeyD) fx += 1;
  if (keys.KeyA) fx -= 1;
  if (keys.ArrowLeft) player.yaw += 2.2*dt;
  if (keys.ArrowRight) player.yaw -= 2.2*dt;
  if (keys.ArrowUp) player.pitch = clamp(player.pitch + 1.6*dt, -1.35, 1.35);
  if (keys.ArrowDown) player.pitch = clamp(player.pitch - 1.6*dt, -1.35, 1.35);
  const mv = Math.hypot(fx, fz) > 0.05;
  player.crouch = !!keys.KeyC || inp.tCrouch || inp.crouch;
  const wantSprint = (keys.ShiftLeft || keys.ShiftRight || inp.sprint || inp.padSprint) && mv && fz >= -0.2 && !player.crouch;
  if (player.stamina <= 0.01) player.exhausted = true;
  if (player.exhausted && player.stamina > 0.35) player.exhausted = false;
  player.sprint = wantSprint && !player.exhausted;
  const spd = player.sprint ? 5.6 : player.crouch ? 1.8 : 3.0;
  player.stamina = clamp(player.stamina + (player.sprint ? -0.12 : (mv ? 0.14 : 0.22)) * dt, 0, 1);
  player.eye += ((player.crouch ? 1.0 : EYE) - player.eye) * Math.min(1, dt*10);
  if (mv){
    const len = Math.hypot(fx, fz), s = Math.sin(player.yaw), c = Math.cos(player.yaw), amt = Math.min(1, len) / len;
    const wx = (fx*c - fz*s) * amt, wz = (-fx*s - fz*c) * amt;
    tryMove(wx*spd*dt, wz*spd*dt);
    player.bob += dt * (player.sprint ? 12 : 8);
    player.stepT -= dt * spd;
    if (player.stepT <= 0){
      player.stepT = 2.1; audio.step(player.sprint ? 0.32 : player.crouch ? 0.04 : 0.16);
      // 누군가 뒤에서 발을 맞춰 따라 걷는다
      if (lurk && lurk.phase === 'follow'){ const v = 0.12 + lurk.t*0.02; setTimeout(() => audio.entStep(v, (Math.random() - 0.5)*0.3), 230); }
    }
  }
  player.moving = mv ? (player.crouch ? 3 : player.sprint ? 2 : 1) : 0;
  recentre(false);
  leashT -= dt; if (leashT <= 0){ leashT = 1; leash(); }
  updateCompass();
  if (player.torch){ player.battery = Math.max(0, player.battery - dt/(boss && (boss.kind === 'statue' || boss.kind === 'shade') ? 230 : 140)); if (player.battery <= 0){ player.torch = false; showMsg('손전등 배터리가 다 됐다', 2.5); } }
  else player.battery = Math.min(1, player.battery + dt/260);
  $('torch').textContent = '손전등 [F] ' + (player.torch ? '켜짐' : '꺼짐') + ' · ' + Math.round(player.battery*100) + '%';
  $('torch').style.color = player.torch ? '#f1e39a' : '#a99d6b';
  $('stamfill').style.width = (player.stamina*100).toFixed(1) + '%';
  $('stamfill').style.background = player.exhausted ? '#a33' : '#e8dca8';

  // --- 아이템 ---
  for (const it of items){
    if (it.taken) continue;
    const d = Math.hypot(it.x - player.x, it.z - player.z);
    if (d < 1.2){
      CO.ev('item', items.indexOf(it)); takeItem(it, player);
      continue;
    }
    it.ping -= dt;
    if (it.ping <= 0){ it.ping = 2.6; if (d < 28) audio.rustle(0.3 * Math.pow(1 - d/28, 1.2), panOf(it.x, it.z)); }
  }
  // --- 출구 ---
  const dd = Math.hypot(doorInfo.ix - player.x, doorInfo.iz - player.z);
  if (bossPhase) updateFuses(dt);
  if (introT > 0){ introT -= dt; if (introT <= 0) $('bossIntro').style.opacity = 0; }
  if (exitOpen()){
    doorInfo.ping = (doorInfo.ping || 0) - dt;
    if (doorInfo.ping <= 0){ doorInfo.ping = 3.2; if (dd < 40) audio.ping(0.14 * Math.pow(1 - dd/40, 1.2), panOf(doorInfo.fx, doorInfo.fz), false); }
    if (dd < 1.3){ if (CO.all()){ CO.ev('clear'); stageClear(); return; } if (msgT <= 0) showMsg('친구를 기다리는 중… 함께 문 앞에 모여야 한다', 1.5); }
  } else if (dd < 1.4 && msgT <= 0){
    showMsg(bossPhase ? '전원이 없다. 퓨즈를 ' + (FUSES - fusesOn) + '개 더 올려라' : '문이 잠겨 있다. 종이 조각이 ' + (cfg.items - got) + '장 더 필요하다', 2.5);
  }

  // --- 그것 ---
  let nearest = 999, chasing = false, nearE = null;
  for (const e of ents){ think(e, updateEnt, dt); if (state !== 'playing') return; const d = Math.hypot(e.x - player.x, e.z - player.z); if (d < nearest){ nearest = d; nearE = e; } if (e.state === 'chase' || e.state === 'stare') chasing = true; }
  // 숨소리: 가까운데 보이지 않을 때
  breathT -= dt;
  if (nearE && nearest < 13 && !nearE.seen && breathT <= 0){ breathT = 2.4 + Math.random()*1.2; audio.breath(0.5*Math.pow(1 - nearest/13, 1.3), panOf(nearE.x, nearE.z)); }
  // 복도 끝에 잠깐 서 있다가 사라지는 형체
  peekT -= dt;
  if (!phantom && peekT <= 0){
    const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw); let d = 0;
    while (d < 34 && !solidAt(player.x + fx*d, player.z + fz*d)) d += 0.25;
    if (d > 11 && nearest > 20){
      const pd = Math.min(d - 1.2, cfg.fog*0.75);
      phantom = {x: player.x + fx*pd, z: player.z + fz*pd, h: 0, ph: 0, tilt: 0.6, twitchT: 0.5, t: 0, state: 'stare'};
      peekT = 35 + Math.random()*40; audio.whisper(panOf(phantom.x, phantom.z));
    } else peekT = 2;
  }
  if (phantom){
    phantom.t += dt; twitch(phantom, dt); phantom.h = Math.atan2(player.x - phantom.x, player.z - phantom.z);
    if (phantom.t > 2.4 || Math.hypot(phantom.x - player.x, phantom.z - player.z) < 9){ blackout = 0.3; phantom = null; }
  }
  updateLurk(dt, nearest, chasing);
  // --- 새 괴물들 ---
  pfT -= dt; if (pfT <= 0 || !pField){ pfT = 0.35; pField = bfs(cellOf(player.x, player.z)); }
  for (const c of crawlers){ think(c, updateCrawler, dt); if (state !== 'playing') return; const d = Math.hypot(c.x - player.x, c.z - player.z); nearest = Math.min(nearest, d + 4); if (c.state === 'hunt' && d < 20) chasing = true; }
  if (boss){
    think(boss, (b, k) => updateBoss(k), dt); if (state !== 'playing') return;
    if (boss.state !== 'hide'){ nearest = Math.min(nearest, Math.hypot(boss.x - player.x, boss.z - player.z)); if (bossChasing()) chasing = true; }
    if (boss.kind === 'statue' && !CO.guest){ statueBlinkT -= dt; if (statueBlinkT <= 0){ statueBlinkT = 9 + Math.random()*5; blackout = 0.55 + Math.random()*0.35; audio.powerDown(); CO.ev('blk', blackout); } }
  }
  for (const w of watchers) updateWatcher(w, dt);
  updateGazer(dt); if (state !== 'playing') return;
  if (gazer && gazer.state === 'rush'){ chasing = true; nearest = Math.min(nearest, Math.hypot(gazer.x - player.x, gazer.z - player.z)); }
  updateEvents(dt, nearest, chasing);
  if (faceDelay > 0){ faceDelay -= dt; if (faceDelay <= 0){ faceT = 0.5; audio.scare(); shake = 1.2; glitchT = 0.5; } }
  // 형광등 깜빡임: 그것이 가까울수록 심해짐
  const danger = clamp(1 - nearest/16, 0, 1);
  blackout -= dt;
  if (blackout <= 0 && Math.random() < dt * (0.08 + danger*1.6)) blackout = 0.05 + Math.random()*(0.12 + danger*0.4);
  if (danger > 0.5 && Math.random() < dt*danger*1.2) glitchT = Math.max(glitchT, 0.12);
  let target = forceDark > 0 ? 0.02 : forceBright > 0 ? 1.1 : blackout > 0 ? 0.15 + Math.random()*0.15 : 1 - danger*0.25 + Math.sin(totalTime*31)*0.015;
  forceDark -= dt; forceBright -= dt;
  flicker += (target - flicker) * Math.min(1, dt*30);
  shake = Math.max(0, shake - dt*2);
  $('red').style.opacity = (danger*0.6 + (chasing ? 0.2 : 0)).toFixed(2);
  audio.update(dt, flicker, nearest, chasing);
}
// 종이를 줍는다. p 는 주운 사람
function takeItem(it, p){
  if (!it || it.taken) return; it.taken = true; got++; audio.pickup(); updateHUD();
  if (p === player){
    pickups++; showNote(NOTES[it.note]);
    // 종이를 들여다보는 순간 — 얼굴
    if (pickups === 2 || (pickups > 2 && Math.random() < 0.45)) faceDelay = 0.9;
  }
  if (got >= cfg.items){ faceDelay = 0; if (!CO.guest) startBoss(); return; }
  showMsg((p === player ? '종이 조각을' : p.name + ' 님이 종이 조각을') + ' 주웠다 (' + got + '/' + cfg.items + ')', 2.5);
  // 종이를 주울 때마다 그것이 소리를 듣고 다가온다
  if (!CO.guest && inWin(p.x, p.z)) for (const e of ents) if (e.state === 'wander'){ e.state = 'search'; e.lastKnown = cellOf(p.x, p.z); setGoal(e, e.lastKnown); }
}
function setGoal(e, cell){ e.goal = cell; e.field = bfs(cell); e.fieldT = 0; }
function randomOpen(){ for (let t = 0; t < 2000; t++){ const c = rng()*W*H | 0; if (!grid[c]) return c; } return cellOf(player.x, player.z); }
function updateEnt(e, dt){
  const pd = Math.hypot(T.x - e.x, T.z - e.z);
  e.think -= dt;
  if (e.think <= 0){
    e.think = 0.2;
    const pc = cellOf(T.x, T.z);
    const sees = canSee(e.x, e.z, T.x, T.z, T.torch ? 36 : 28) && (flicker > 0.4 || pd < 8 || T.torch);
    e.seen = sees;
    if (sees){
      e.unseen = 0; e.lastKnown = pc;
      if (e.state !== 'chase' && e.state !== 'stare'){
        if (pd > 7){ e.state = 'stare'; e.stareT = 1.4 + rng()*0.8; jolt(T, 1); }
        else { e.state = 'chase'; jolt(T, 1); }
        e.sawOnce = true;
      }
    } else {
      // 소리를 듣는다
      const hear = noiseRadius() + (T.torch ? 4 : 0);
      if (pd < hear && e.state !== 'chase' && e.state !== 'stare'){ e.state = 'search'; e.lastKnown = pc; setGoal(e, pc); }
    }
    if (e.state === 'chase'){
      if (!sees){ e.unseen += 0.2; if (e.unseen > 3.0){ e.state = 'search'; setGoal(e, e.lastKnown); } }
      if (e.goal !== e.lastKnown || e.fieldT > 0.4) setGoal(e, e.lastKnown);
    }
    if (e.state === 'wander' && (e.goal < 0 || !e.field)) setGoal(e, randomOpen());
  }
  e.fieldT += dt;
  if (e.state === 'stare'){
    turnTo(e, Math.atan2(T.x - e.x, T.z - e.z), dt*4); twitch(e, dt); e.moving = 0;
    e.stareT -= dt;
    if (e.stareT <= 0){ e.state = 'chase'; setGoal(e, e.lastKnown); }
    return; // 가만히 서서 본다
  }
  const speed = e.state === 'chase' ? cfg.chase : e.state === 'search' ? 3.0 : 1.5;
  const ci = cellOf(e.x, e.z);
  let tx, tz;
  if (e.state === 'chase' && e.seen && pd < 4){ tx = T.x; tz = T.z; }
  else if (e.field && e.field[ci] > 0){
    let best = -1, bv = e.field[ci];
    const x = ci % W;
    for (const n of [x > 0 ? ci-1 : -1, x < W-1 ? ci+1 : -1, ci-W, ci+W]) if (n >= 0 && n < W*H && e.field[n] >= 0 && e.field[n] < bv){ bv = e.field[n]; best = n; }
    if (best >= 0){ tx = cx_(best); tz = cz_(best); } else { tx = cx_(ci); tz = cz_(ci); }
  } else {
    // 목표 칸 도착
    if (e.state === 'chase'){ tx = T.x; tz = T.z; }
    else {
      tx = cx_(ci); tz = cz_(ci);
      if (Math.hypot(tx - e.x, tz - e.z) < 0.3){ if (e.state === 'search') e.state = 'wander'; setGoal(e, randomOpen()); }
    }
  }
  const dx = tx - e.x, dz = tz - e.z, dl = Math.hypot(dx, dz);
  e.moving = 0;
  if (dl > 0.001){ const st = Math.min(dl, speed*dt); e.x += dx/dl*st; e.z += dz/dl*st; e.moving = st/dt; turnTo(e, Math.atan2(dx, dz), dt*6); }
  if (e.state === 'chase' && e.seen) turnTo(e, Math.atan2(T.x - e.x, T.z - e.z), dt*8);
  e.ph += dt*e.moving*2.1;
  twitch(e, dt);
  e.stepT -= dt*speed;
  if (e.stepT <= 0){ e.stepT = 2.6; snd('entStep', e, 26, 0.5, 2); }
  if (pd < 0.85) grab(e, 'hunter');
}
// ===== "뒤에 있다" 이벤트 =====
// 1) 발소리가 내 발에 맞춰 뒤따라온다  2) 형광등 소리가 끊기고 바로 뒤에서 숨소리  3) 돌아보면 그것이 코앞에 있다
function startLurk(){
  lurk = {phase: 'follow', t: 0, yaw: player.yaw, real: Math.random() < 0.35, x: player.x, z: player.z, visible: false, h: 0, ph: 0, tilt: 0.4, twitchT: 0.5, state: 'stare', breathT: 0};
}
function placeLurk(){
  lurk.visible = false;
  const bx = Math.sin(lurk.yaw), bz = Math.cos(lurk.yaw); // 뒤쪽 (앞은 -sin,-cos)
  for (let d = 2.1; d >= 1.2; d -= 0.15){
    const x = player.x + bx*d, z = player.z + bz*d;
    if (!solidAt(x, z) && !solidAt(x + 0.3, z) && !solidAt(x - 0.3, z) && !solidAt(x, z + 0.3) && !solidAt(x, z - 0.3) && canSee(player.x, player.z, x, z, 5)){ lurk.x = x; lurk.z = z; lurk.visible = true; break; }
  }
  lurk.h = Math.atan2(player.x - lurk.x, player.z - lurk.z);
}
function inView(x, z, cosLimit, p = player){
  const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1;
  return (dx*-Math.sin(p.yaw) + dz*-Math.cos(p.yaw))/d > cosLimit;
}
function endLurk(){ lurk = null; lurkT = 35 + Math.random()*25; audio.silence(false); }
function updateLurk(dt, nearest, chasing){
  if (!lurk){
    lurkT -= dt;
    if (lurkT <= 0){ if (!chasing && nearest > 14 && !phantom) startLurk(); else lurkT = 4; }
    return;
  }
  if (chasing && lurk.phase !== 'seen'){ endLurk(); return; }
  lurk.t += dt;
  // 그것은 내 등 뒤에 붙어 있으려 하지만, 몸을 빨리 돌리면 따라오지 못한다
  let dy = player.yaw - lurk.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  if (lurk.phase !== 'seen') lurk.yaw += dy*Math.min(1, dt*1.1);
  twitch(lurk, dt);
  if (lurk.phase === 'follow'){
    if (lurk.t > 8 + Math.random()*0.02){ lurk.phase = 'near'; lurk.t = 0; audio.silence(true); }
    return;
  }
  if (lurk.phase === 'near'){
    placeLurk();
    lurk.breathT -= dt;
    if (lurk.breathT <= 0){ lurk.breathT = 1.7; audio.breath(0.35 + Math.min(0.5, lurk.t*0.04), (Math.random() - 0.5)*0.2); }
    if (lurk.visible && inView(lurk.x, lurk.z, Math.cos(0.6))){
      // 돌아봤다
      lurk.phase = 'seen'; lurk.t = 0; audio.scare(); shake = 1.1; blackout = 0; flicker = 1;
      return;
    }
    if (lurk.t > 13){
      // 끝까지 돌아보지 않으면 — 어깨에 손이 닿는다
      audio.whisper(0); audio.scare(); blackout = 0.6; shake = 1;
      if (lurk.visible){ lurk.real = true; becomeReal(); }
      endLurk();
    }
    return;
  }
  if (lurk.phase === 'seen'){
    lurk.h = Math.atan2(player.x - lurk.x, player.z - lurk.z);
    if (lurk.t > 0.45){
      blackout = 0.45;
      if (lurk.real) becomeReal(); else audio.whisper(0);
      endLurk();
    }
  }
}
function realAt(e, p){ e.h = Math.atan2(p.x - e.x, p.z - e.z); e.state = 'stare'; e.stareT = 1.2; e.lastKnown = cellOf(p.x, p.z); e.sawOnce = true; e.think = 0.3; e.tg = p; e.field = null; }
function becomeReal(){
  const e = ents[0]; if (!e) return;
  // 불이 꺼진 사이 몇 칸 뒤로 물러나 있다가 달려든다 (도망칠 틈은 준다)
  const pc = cellOf(player.x, player.z), d = bfs(pc, 4); let best = -1, bd = 1e9;
  for (let i = 0; i < W*H; i++) if (d[i] === 3 || (best < 0 && d[i] === 2)){ const dd = Math.hypot(cx_(i) - lurk.x, cz_(i) - lurk.z); if (d[i] === 3 && (bd > 1e8 || dd < bd)){ bd = dd; best = i; } else if (best < 0){ best = i; } }
  if (best >= 0){ e.x = cx_(best); e.z = cz_(best); } else { e.x = lurk.x; e.z = lurk.z; }
  if (CO.guest) CO.ev('real', [e.x, e.z]); else realAt(e, player);
  showMsg('달려!', 1.5);
}
// ===== 공용: 거리장을 따라 이동 =====
function moveAlong(o, field, speed, dt){
  const ci = cellOf(o.x, o.z); let tx = cx_(ci), tz = cz_(ci), arrived = false;
  if (field && field[ci] > 0){
    let best = -1, bv = field[ci]; const x = ci % W;
    for (const n of [x > 0 ? ci-1 : -1, x < W-1 ? ci+1 : -1, ci-W, ci+W]) if (n >= 0 && n < W*H && field[n] >= 0 && field[n] < bv){ bv = field[n]; best = n; }
    if (best >= 0){ tx = cx_(best); tz = cz_(best); }
  } else arrived = Math.hypot(tx - o.x, tz - o.z) < 0.3;
  const dx = tx - o.x, dz = tz - o.z, dl = Math.hypot(dx, dz);
  o.moving = 0;
  if (dl > 0.001){ const st = Math.min(dl, speed*dt); o.x += dx/dl*st; o.z += dz/dl*st; o.moving = st/dt; turnTo(o, Math.atan2(dx, dz), dt*7); }
  o.ph += dt*o.moving*2.4;
  return arrived;
}
// ===== 기어다니는 것: 앞을 못 보고 소리로 사냥한다 =====
function updateCrawler(c, dt){
  const pd = Math.hypot(T.x - c.x, T.z - c.z);
  c.think -= dt;
  if (c.think <= 0){
    c.think = 0.25;
    if (pd < noiseRadius()*1.15){
      if (c.state !== 'hunt'){ snd('screech', c, 32, 1, 0.9); glitchT = Math.max(glitchT, 0.15); }
      c.state = 'hunt'; setGoal(c, cellOf(T.x, T.z));
    }
    if (c.state === 'wander' && (!c.field || c.goal < 0)) setGoal(c, randomOpen());
  }
  twitch(c, dt);
  if (c.state === 'sniff'){
    c.moving = 0; c.sniffT -= dt;
    if (c.sniffT <= 0){ c.state = 'wander'; setGoal(c, randomOpen()); }
  } else {
    const arrived = moveAlong(c, c.field, c.state === 'hunt' ? 3.6 : 1.1, dt);
    if (arrived){ if (c.state === 'hunt'){ c.state = 'sniff'; c.sniffT = 2.8; } else setGoal(c, randomOpen()); }
  }
  c.clickT -= dt;
  if (c.clickT <= 0){ c.clickT = c.state === 'hunt' ? 0.3 : c.state === 'sniff' ? 0.5 : 1.2; snd('clicks', c, 24, 0.35, 1.6); }
  if (pd < 0.8) grab(c, 'crawler');
}
// ===== 멈춘 사람들: 안 볼 때만 한 걸음씩 다가온다 =====
function updateWatcher(w, dt){
  const d = Math.hypot(w.x - player.x, w.z - player.z);
  w.h = Math.atan2(player.x - w.x, player.z - w.z);
  twitch(w, dt);
  if (w.reveal > 0){
    w.reveal -= dt;
    if (w.reveal <= 0){ forceDark = 0.35; const c = farCell(pField || bfs(cellOf(player.x, player.z)), 10); w.x = cx_(c); w.z = cz_(c); w.close = false; w.moveT = 3; }
    return;
  }
  const seen = d < 24 && inView(w.x, w.z, Math.cos(0.62)) && canSee(player.x, player.z, w.x, w.z, 24);
  if (seen){
    // 바로 코앞에 와 있었다 — 얼굴을 들이밀고, 불이 꺼지면 사라진다
    if (w.close){ const k = 2.5/Math.max(0.5, d); if (!solidAt(player.x + (w.x - player.x)*k, player.z + (w.z - player.z)*k)){ w.x = player.x + (w.x - player.x)*k; w.z = player.z + (w.z - player.z)*k; } w.reveal = 0.5; audio.scare(); shake = 1.1; glitchT = 0.3; forceBright = 0.5; }
    return;
  }
  if (d < 16 && d > 1.3 && pField){
    w.moveT -= dt;
    if (w.moveT <= 0){
      w.moveT = 1.6 + Math.random();
      const ci = cellOf(w.x, w.z); let best = -1, bv = pField[ci]; const x = ci % W;
      for (const n of [x > 0 ? ci-1 : -1, x < W-1 ? ci+1 : -1, ci-W, ci+W]) if (n >= 0 && n < W*H && pField[n] >= 0 && pField[n] < bv){ bv = pField[n]; best = n; }
      if (best >= 0 && bv > 0){ w.x = cx_(best); w.z = cz_(best); }
      else { const k = 1.3/d; w.x = player.x + (w.x - player.x)*k; w.z = player.z + (w.z - player.z)*k; }
      if (d < 12) audio.creak(0.25*(1 - d/12), panOf(w.x, w.z));
    }
  }
  w.close = Math.hypot(w.x - player.x, w.z - player.z) < 2.2;
}
// ===== 눈무리: 어둠 속에 떠서 깜빡이는 여러 개의 눈. 오래 쳐다보면 달려든다 =====
function spawnGazer(){
  const d = pField || bfs(cellOf(player.x, player.z)); let best = -1, bl = 999;
  for (let i = 0; i < W*H; i++) if (d[i] >= 4 && d[i] <= 8){ const l = lightL[i] + Math.random()*25; if (l < bl){ bl = l; best = i; } }
  if (best < 0) return false;
  gazer = {x: cx_(best), z: cz_(best), y: 1.75, h: 0, state: 'idle', t: 0, look: 0, away: 0, grow: 0, ph: 0, moving: 0, giggled: false};
  return true;
}
function updateGazer(dt){
  if (!gazer){ gazerT -= dt; if (gazerT <= 0){ gazerT = 4; spawnGazer(); } return; }
  const s = gazer, d = Math.hypot(s.x - player.x, s.z - player.z);
  s.t += dt; if (s.state === 'idle') s.grow = Math.min(1, s.grow + dt*0.7); s.h = Math.atan2(player.x - s.x, player.z - s.z);
  const los = canSee(player.x, player.z, s.x, s.z, 20);
  if (s.state === 'idle'){
    const looking = los && inView(s.x, s.z, Math.cos(0.45));
    const torchHit = looking && player.torch && inView(s.x, s.z, Math.cos(0.2));
    if (looking){
      if (!s.giggled){ s.giggled = true; audio.clicks(0.3, panOf(s.x, s.z)); }
      s.look += dt*(torchHit ? 3 : 1);
      if (s.look > 2.2){ s.state = 'rush'; s.wind = 0.6; audio.gazerScream(); glitchT = 0.5; shake = 0.8; showMsg('눈을 돌려!', 1.5); }
    } else s.look = Math.max(0, s.look - dt*0.5);
    if (s.t > 24 && !looking){ gazer = null; gazerT = 30 + Math.random()*30; }
    return;
  }
  // 달려드는 중: 눈을 돌리고 있으면 사라진다
  if (!inView(s.x, s.z, Math.cos(0.75)) || !los) s.away += dt; else s.away = 0;
  if (s.away > 0.35){ audio.clicks(0.4, panOf(s.x, s.z)); blackout = 0.25; gazer = null; gazerT = 35 + Math.random()*30; showMsg('…사라졌다', 1.5); return; }
  s.wind -= dt; if (s.wind > 0){ s.grow = 1 + (0.6 - s.wind)*0.5; return; } // 눈이 한꺼번에 커진 뒤 달려든다
  moveAlong(s, pField, 3.6, dt);
  if (d < 2.5){ const dx = player.x - s.x, dz = player.z - s.z, dl = Math.hypot(dx, dz) || 1; s.x += dx/dl*2*dt; s.z += dz/dl*2*dt; }
  if (d < 0.9) caught(s, 'gazer');
}
// ===== 깜짝 장면: 정전 매복 / 복도를 가로지르는 형체 =====
function updateEvents(dt, nearest, chasing){
  if (ambush){
    ambush.t += dt; twitch(ambush, dt);
    if (ambush.phase === 'dark' && ambush.t > 2.1){
      const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw); let dd = 0;
      for (const t of [2.4, 1.9]) if (!solidAt(player.x + fx*t, player.z + fz*t) && canSee(player.x, player.z, player.x + fx*t, player.z + fz*t, 3)){ dd = t; break; }
      if (!dd){ ambush = null; audio.silence(false); return; }
      ambush.x = player.x + fx*dd; ambush.z = player.z + fz*dd; ambush.h = Math.atan2(-fx, -fz);
      ambush.phase = 'show'; ambush.t = 0; forceBright = 0.4; audio.scare(); shake = 1.2; glitchT = 0.4;
    } else if (ambush.phase === 'show' && ambush.t > 0.4){
      forceDark = 0.5; ambush = null; audio.silence(false); setTimeout(() => audio.giggle(0.2, 0), 600);
    } else if (ambush.phase === 'dark') forceDark = 0.1;
    return;
  }
  if (runner){
    runner.t += dt; runner.x += runner.vx*dt; runner.z += runner.vz*dt; runner.ph += dt*16;
    runner.stepT -= dt; if (runner.stepT <= 0){ runner.stepT = 0.13; audio.entStep(0.4, panOf(runner.x, runner.z)); }
    if (runner.t > runner.dur) runner = null;
    return;
  }
  scareT -= dt;
  if (scareT > 0) return;
  if (chasing || nearest < 14 || (lurk && lurk.phase !== 'follow') || (gazer && gazer.state === 'rush')){ scareT = 5; return; }
  scareT = 28 + Math.random()*25;
  if (Math.random() < 0.5){
    ambush = {phase: 'dark', t: 0, x: 0, z: 0, h: 0, ph: 0, tilt: 0.4, twitchT: 0.3, state: 'stare'};
    forceDark = 0.1; audio.silence(true); audio.powerDown();
  } else {
    const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw), rx = Math.cos(player.yaw), rz = -Math.sin(player.yaw);
    for (let d = 6; d < 15; d += 0.5){
      const px = player.x + fx*d, pz = player.z + fz*d;
      if (solidAt(px, pz)) break;
      const c = cellOf(px, pz), cx = cx_(c), cz = cz_(c);
      if (!solidAt(cx + rx*CELL, cz + rz*CELL) && !solidAt(cx - rx*CELL, cz - rz*CELL) && canSee(player.x, player.z, cx, cz, 16)){
        const dir = Math.random() < 0.5 ? 1 : -1, sp = 9;
        runner = {x: cx - rx*CELL*1.1*dir, z: cz - rz*CELL*1.1*dir, vx: rx*sp*dir, vz: rz*sp*dir, h: Math.atan2(rx*dir, rz*dir), t: 0, dur: CELL*2.2/sp, ph: 0, tilt: 0, twitchT: 1, stepT: 0, state: 'chase'};
        setTimeout(() => audio.whisper(0), 500);
        return;
      }
    }
    scareT = 3;
  }
}
function turnTo(e, h, k){ let d = h - e.h; d = Math.atan2(Math.sin(d), Math.cos(d)); e.h += d*Math.min(1, k); }
function twitch(e, dt){
  e.twitchT -= dt;
  if (e.twitchT <= 0){ e.twitchT = 0.4 + Math.random()*2.5; e.tiltTarget = (Math.random() - 0.5)*(e.state === 'stare' ? 1.6 : 0.7); }
  e.tilt += ((e.tiltTarget || 0) - e.tilt)*Math.min(1, dt*(Math.random() < 0.3 ? 30 : 6));
}
let catcherKind = 'hunter', catchYaw = 0;
function caught(e, kind){
  state = 'caught'; catcher = e; catcherKind = kind || 'hunter'; caughtT = 0; deaths++;
  // 카메라가 잡은 놈 쪽으로 홱 돌아간다
  catchYaw = Math.atan2(-(e.x - player.x), -(e.z - player.z));
  audio.scream(); shake = 1.2; glitchT = 1.0; lurk = null; ambush = null; runner = null; audio.silence(false);
  if (document.pointerLockElement && player.lives <= 1 && !CO.on) document.exitPointerLock();
}
function updateCaught(dt){
  caughtT += dt;
  // 그것이 얼굴 앞으로
  let dy = catchYaw - player.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); player.yaw += dy*Math.min(1, dt*16);
  const fx = -Math.sin(catchYaw), fz = -Math.cos(catchYaw);
  let dist = catcherKind === 'giant' ? Math.max(2.4, 4.0 - caughtT*5) : catcherKind === 'hound' ? Math.max(1.6, 3.0 - caughtT*6) : catcherKind === 'gazer' ? Math.max(1.45, 3.0 - caughtT*6) : catcherKind === 'crawler' ? Math.max(1.25, 2.6 - caughtT*6) : Math.max(1.6, 2.8 - caughtT*5);
  while (dist > 0.6 && solidAt(player.x + fx*dist, player.z + fz*dist)) dist -= 0.1;
  catcher.x = player.x + fx*dist; catcher.z = player.z + fz*dist; catcher.h = Math.atan2(-fx, -fz);
  if (catcherKind === 'gazer'){ catcher.y = player.eye - 0.12; catcher.grow = 1; }
  player.pitch += (-0.05 - player.pitch) * Math.min(1, dt*10);
  flicker = 0.3 + Math.random()*0.7; shake = 1;
  if (caughtT > 1.3 && player.lives > 1){
    player.lives--; updateLives(); state = 'faint'; faintT = 2.6;
    $('faintT').textContent = '정신을 잃었다…'; $('faintS').textContent = '남은 목숨 ' + player.lives + ' · 모은 종이 ' + got + '/' + cfg.items;
    $('faint').style.opacity = 1; respawn(); return;
  }
  if (caughtT > 1.3){
    player.lives = 0; updateLives();
    if (CO.on){ CO.fall(); return; }
    gameOver();
  }
}
function gameOver(){
  {
    state = 'over'; flicker = 0.4;
    $('overSub').textContent = cfg.name + ' 에서 사라졌다.';
    if (bossPhase) $('overSub').textContent = BOSSES[cfg.boss].name + '에게 잡혔다 — ' + cfg.name;
    $('overStat').textContent = '버틴 시간 ' + fmt(stageTime) + ' · 종이 조각 ' + got + '/' + cfg.items;
    $('over').classList.remove('hidden'); audio.duck(true);
  }
}
function stageClear(){
  state = 'clear'; audio.exitDoor(); audio.duck(true);
  if (document.pointerLockElement) document.exitPointerLock();
  const last = stageIdx + 1 >= STAGES.length;
  $('clearTitle').textContent = last ? 'ESCAPED?' : 'NO-CLIP';
  $('clearSub').textContent = (bossPhase ? BOSSES[cfg.boss].obj + ' 따돌렸다. ' : '') + (last ? '문 너머는 네 방이었다. …진짜 네 방일까?' : '문 너머로 떨어졌다… 다음은 ' + STAGES[stageIdx+1].name + ' · ' + STAGES[stageIdx+1].sub);
  $('bossBar').style.display = 'none'; $('fuseProg').style.display = 'none';
  $('clearStat').textContent = cfg.name + ' 탈출 시간 ' + fmt(stageTime) + (last ? ' · 전체 ' + fmt(totalTime) + ' · 잡힌 횟수 ' + deaths : '');
  $('nextBtn').textContent = last ? '처음부터 (Enter)' : CO.guest ? '방장이 계속하기를 기다리는 중…' : '계속 (Enter)';
  $('clear').classList.remove('hidden');
}
const fmt = s => String(s/60 | 0).padStart(2, '0') + ':' + String(s % 60 | 0).padStart(2, '0');

// ===================== 같이 하기 =====================
// 방장의 컴퓨터가 괴물·종이·퓨즈를 맡고, 저마다 자기 몸을 움직인다. 길은 worldSeed 하나로 모두 똑같이 만들어진다.
// 깜짝 장면(등 뒤, 매복, 눈무리, 멈춘 사람들)은 각자에게 따로 일어난다.
let T = player;   // 지금 생각하는 괴물이 노리는 사람
let grace = 0;    // 막 일어난 뒤 잡히지 않는 시간
const q2 = v => Math.round(v*100)/100, q3 = v => Math.round(v*1000)/1000;
function folk(){
  if (!CO.on) return [player];
  const out = state === 'playing' && grace <= 0 ? [player] : [];
  for (const p of CO.pl.values()) if (p.seen && !p.down && !p.busy && !p.away && !(p.hold > CO.t) && inWin(p.x, p.z)) out.push(p);
  return out;
}
function fieldOf(p){
  if (p === player || !inWin(p.x, p.z)) return pField || (pField = bfs(cellOf(player.x, player.z)));
  const k = OX + ',' + OZ + ',' + worldSeed;
  if (!p.fld || p.fldK !== k || CO.t - p.fldT > 0.35){ p.fld = bfs(cellOf(p.x, p.z)); p.fldK = k; p.fldT = CO.t; }
  return p.fld;
}
function think(e, fn, dt){
  if (CO.guest) return;
  if (!CO.on){ T = player; fn(e, dt); return; }
  if (state === 'caught' && e === catcher) return;
  if (e.wait > 0){ e.wait -= dt; e.moving = 0; return; }
  const F = folk(); if (!F.length){ e.moving = 0; return; }
  let n = null, nd = 1e9; for (const p of F){ const d = Math.hypot(p.x - e.x, p.z - e.z); if (d < nd){ nd = d; n = p; } }
  if (!F.includes(e.tg) || nd < 2.5 || nd < Math.hypot(e.tg.x - e.x, e.tg.z - e.z)*0.7) e.tg = n;
  T = e.tg; fn(e, dt); T = player;
}
// 방장이 쓰러지거나 메뉴를 열어도 세상은 계속 돈다
function worldStep(dt){
  pfT -= dt; if (pfT <= 0 || !pField){ pfT = 0.35; pField = bfs(cellOf(player.x, player.z)); }
  for (const e of ents) think(e, updateEnt, dt);
  for (const c of crawlers) think(c, updateCrawler, dt);
  if (boss){
    think(boss, (b, k) => updateBoss(k), dt);
    if (boss.kind === 'statue'){ statueBlinkT -= dt; if (statueBlinkT <= 0){ statueBlinkT = 9 + Math.random()*5; blackout = 0.55 + Math.random()*0.35; audio.powerDown(); CO.ev('blk', blackout); } }
  }
}
function grab(e, kind){
  if (T === player){ if (state === 'playing') caught(e, kind); return; }
  T.hold = CO.t + 1.5; e.wait = 2.6;
  CO.ev('grab', [e === boss ? 'b' : ents.includes(e) ? 'e' : 'c', Math.max(ents.indexOf(e), crawlers.indexOf(e), 0), kind], T.id);
}
function scatterNear(p){
  if (!inWin(p.x, p.z)) p = player;
  const dist = bfs(cellOf(p.x, p.z)), near = o => Math.hypot(o.x - p.x, o.z - p.z) < 16;
  for (const o of [...ents, ...crawlers]) if (near(o)){ const c = farCell(dist, 14); o.x = cx_(c); o.z = cz_(c); o.state = 'wander'; o.goal = -1; o.field = null; o.unseen = 0; o.wait = 0; }
  if (boss && near(boss)){ const c = farCell(dist, 12), k = boss.kind; Object.assign(boss, makeBoss(k, c)); boss.t = 1; boss.wait = 0; }
}
// 소리·글·놀람: 방장의 괴물이 내는 것을 친구들도 겪는다
const PANFIRST = new Set(['howl', 'screech']), OFTEN = new Set(['entStep', 'clicks', 'growl', 'scrape']);
function hearAt(n, x, z, max, vol, pow, sh){
  const d = Math.hypot(x - player.x, z - player.z); if (d >= max) return;
  const f = Math.pow(1 - d/max, pow), v = Math.max(0.01, vol*f), pan = panOf(x, z);
  if (n === 'whisper') audio.whisper(pan); else if (PANFIRST.has(n)) audio[n](pan, v); else audio[n](v, pan);
  if (sh) shake = Math.max(shake, sh*f);
}
function snd(n, o, max, vol = 1, pow = 1, sh = 0){
  hearAt(n, o.x, o.z, max, vol, pow, sh);
  if (CO.on && !(CO.slow && OFTEN.has(n))) CO.ev('snd', [n, q2(o.x), q2(o.z), max, vol, pow, sh]);
}
function tell(p, text, dur){ if (!p || p === player) showMsg(text, dur); if (p !== player) CO.ev('say', [text, dur], p ? p.id : undefined); }
function jolt(p, soft){
  if (p !== player) return CO.ev('jolt', soft ? 1 : 0, p.id);
  if (soft){ audio.sting(); shake = Math.max(shake, 0.6); } else { audio.scare(); shake = 1; glitchT = 0.3; }
}

const CO = {
  on: false, host: true, id: 0, link: null, names: {}, pl: new Map(), t: 0, next: 0, sig: '', tok: null, code: '', downT: 0, rev: 0, slow: false,
  get guest(){ return this.on && !this.host; },
  // ---------- 방 ----------
  ui(){
    const nm = $('cName'); try { nm.value = localStorage.getItem('bk_name') || ''; } catch (e) {}
    const name = () => { try { localStorage.setItem('bk_name', nm.value.trim()); } catch (e) {} return LINK.cleanName(nm.value); };
    const page = p => { for (const k of ['cMenu', 'cRoom']) $(k).classList.toggle('hidden', k !== p); };
    const msg = t => { $('cMsg').textContent = t || ''; };
    const token = () => { const tok = this.tok = {}; return f => (...a) => { if (this.tok === tok) f(...a); }; };
    $('coopBtn').onclick = () => { audio.init(); $('title').classList.add('hidden'); $('coop').classList.remove('hidden'); page('cMenu'); msg(''); };
    $('cBack').onclick = () => { this.leave(); $('coop').classList.add('hidden'); $('title').classList.remove('hidden'); };
    $('cMake').onclick = () => {
      this.leave(); this.host = true; this.id = 0; this.names = {0: name()}; page('cRoom'); $('cCode').textContent = '····'; $('cGo').classList.remove('hidden'); msg('방을 만드는 중…'); this.list();
      const my = token();
      this.link = LINK.host(this.names[0], {
        code: my(c => { this.code = c; $('cCode').textContent = c; msg('친구에게 이 번호를 알려 주세요.'); }),
        join: my((id, n) => { this.names[id] = n; this.who(); if (this.on){ this.link.to(id, this.full()); showMsg(n + ' 님이 들어왔다', 3); } }),
        msg: my((id, o) => this.recv(id, o)),
        drop: my(id => { const p = this.pl.get(id); if (p) p.away = true; }),
        back: my(id => { const p = this.pl.get(id); if (p) p.away = false; this.who(); if (this.on) this.link.to(id, this.full()); }),
        gone: my(id => { const n = this.names[id]; delete this.names[id]; this.who(); if (this.on) showMsg((n || '친구') + ' 님이 나갔다', 3); }),
        fail: my(w => { this.link = null; page('cMenu'); msg(LINK.WHY[w] || '방을 만들지 못했어요.'); }),
      });
    };
    $('cJoin').onclick = () => {
      const c = $('cNum').value.replace(/\D/g, ''); if (c.length !== 4) return msg('방 번호 네 자리를 적어 주세요.');
      this.leave(); this.host = false; msg('방을 찾는 중…'); const my = token();
      this.link = LINK.guest(c, name(), {
        ready: my(() => { page('cRoom'); $('cCode').textContent = c; $('cGo').classList.add('hidden'); msg('방장이 시작하기를 기다리는 중…'); }),
        msg: my(o => this.recv(0, o)),
        drop: my(() => { if (this.on) showMsg('연결이 끊겨 다시 잇는 중…', 30); }), back: my(() => { if (this.on) showMsg('다시 이어졌다', 2); }),
        fail: my(w => { this.link = null; if (this.on) this.alone(LINK.WHY[w]); else { page('cMenu'); msg(LINK.WHY[w] || '들어가지 못했어요.'); } }),
      });
    };
    $('cNum').addEventListener('keydown', e => { if (e.key === 'Enter') $('cJoin').click(); });
    $('cGo').onclick = () => {
      if (Object.keys(this.names).length < 2) return msg('친구가 한 명은 들어와야 시작할 수 있어요.');
      audio.init(); this.open(); totalTime = 0; deaths = 0; startStage(0); state = 'playing'; lockPointer();
    };
    $('leaveBtn').onclick = () => { this.link?.close(); setTimeout(() => location.reload(), 300); };
  },
  leave(){ this.tok = null; this.link?.close(); this.link = null; this.code = ''; },
  who(){ for (const id in this.names) if (+id) this.link?.to(+id, {t: 'who', n: this.names, me: +id}); this.list(); this.sync(); },
  list(){ $('cList').innerHTML = ''; for (const id in this.names){ const d = document.createElement('div'); d.style.color = TAGC[id]; d.textContent = '● ' + this.names[id] + (+id === 0 ? ' (방장)' : '') + (+id === this.id ? ' — 나' : ''); $('cList').append(d); } },
  sync(){
    if (!this.on) return;
    for (const id in this.names) if (+id !== this.id && !this.pl.has(+id)){ const p = {id: +id, name: this.names[id], x: 0, z: 0, tx: 0, tz: 0, yaw: 0, tyaw: 0, pitch: 0, eye: EYE, teye: EYE, moving: 0, torch: false, down: false, busy: true, away: false, seen: false, ph: 0, stp: 0}; friendLook(p); this.pl.set(+id, p); }
    for (const [id, p] of [...this.pl]) if (!(id in this.names)){ dropLook(p); this.pl.delete(id); }
  },
  open(){ this.on = true; this.sync(); $('coop').classList.add('hidden'); $('title').classList.add('hidden'); $('leaveBtn').classList.remove('hidden'); },
  clean(){ for (const k of ['pause', 'over', 'clear', 'downed']) $(k).classList.add('hidden'); $('faint').style.opacity = 0; $('red').style.opacity = 0; $('fuseProg').style.display = 'none'; this.downT = this.rev = 0; audio.duck(false); },
  // ---------- 세상(종이·퓨즈·문) ----------
  world(){
    const s = o => [q3(o.x), q3(o.z), o.P.map(v => v.map(q3)), o.n];
    return {i: items.map(o => [...s(o), o.note, o.taken ? 1 : 0]), f: fuses.map(o => [...s(o), o.on ? 1 : 0]), d: [doorInfo.fx, doorInfo.fz, doorInfo.nx, doorInfo.nz], b: bossPhase ? 1 : 0};
  },
  mark(){ return worldSeed + '|' + items.map(o => q2(o.x) + ',' + q2(o.z) + (o.taken ? 't' : '')) + '|' + fuses.map(o => q2(o.x) + ',' + q2(o.z) + (o.on ? 't' : '')) + '|' + q2(doorInfo.ix) + ',' + q2(doorInfo.iz) + bossPhase; },
  full(fresh){ return {t: 'go', i: stageIdx, seed: worldSeed, fresh: !!fresh, h: [q2(player.x), q2(player.z)], w: this.world()}; },
  begin(){ this.sig = this.mark(); this.link?.send(this.full(true)); },
  apply(w, quiet){
    const put = (list, a, mk) => { a.forEach((r, i) => { const o = list[i], same = o && q3(o.x) === r[0] && q3(o.z) === r[1]; if (!same) list[i] = Object.assign(o || {ping: 1}, {x: r[0], z: r[1], P: r[2], n: r[3]}); mk(list[i], r, same); }); list.length = a.length; };
    put(items, w.i, (o, r, same) => { o.note = r[4]; o.taken = !!r[5] || !!(same && o.taken); });
    got = items.filter(o => o.taken).length;
    const enter = w.b && !bossPhase, was = fusesOn;
    if (enter){
      bossPhase = true; ents = []; if (cfg.boss === 'hound') crawlers = []; boss = null; fuses = [];
      gazer = null; gazerT = 1e9; lurk = null; lurkT = 1e9; ambush = null; runner = null; phantom = null; peekT = 1e9; scareT = 1e9; faceDelay = 0; audio.silence(false);
    }
    put(fuses, w.f, (o, r, same) => { o.on = !!r[4] || !!(same && o.on); }); fusesOn = w.f.filter(r => r[4]).length;
    const D = doorInfo, [fx, fz, nx, nz] = w.d;
    if (!D || D.fx !== fx || D.fz !== fz || D.nx !== nx || D.nz !== nz){ doorInfo = {fx, fz, nx, nz, ix: fx + nx*0.9, iz: fz + nz*0.9, cell: -1}; if (inWin(doorInfo.ix, doorInfo.iz)) doorInfo.cell = cellOf(doorInfo.ix, doorInfo.iz); buildDoorMesh(); }
    if (enter) bossUI(); updateHUD();
    if (!quiet && fusesOn > was){ audio.fuse(); fuseMsg(); }
  },
  // ---------- 주고받기 ----------
  ev(k, a, to){ if (!this.on || !this.link) return; const o = {t: 'e', k, a}; if (to !== undefined && this.host) this.link.to(to, o); else this.link.send(o); },
  pack(){ return [q2(player.x), q2(player.z), q2(player.yaw), q2(player.pitch), (player.torch ? 1 : 0) | (state === 'down' ? 2 : 0) | ((state !== 'playing' && state !== 'down') || grace > 0 ? 4 : 0), state === 'playing' ? player.moving : 0, q2(player.eye)]; },
  put(id, a){
    const p = this.pl.get(id); if (!p || !Array.isArray(a)) return;
    [p.tx, p.tz, p.tyaw, p.pitch] = a; p.torch = !!(a[4] & 1); p.down = !!(a[4] & 2) && !(p.upT > this.t); p.busy = !!(a[4] & 4); p.moving = a[5]; p.teye = a[6];
    if (!p.seen || Math.hypot(p.tx - p.x, p.tz - p.z) > 5){ p.x = p.tx; p.z = p.tz; p.yaw = p.tyaw; } p.seen = true;
  },
  snap(){
    const m = o => [q2(o.x), q2(o.z), q2(o.h), o.state, q2(o.moving)], p = {0: this.pack()};
    for (const o of this.pl.values()) if (o.seen) p[o.id] = [q2(o.tx), q2(o.tz), o.tyaw, o.pitch, (o.torch ? 1 : 0) | (o.down ? 2 : 0) | (o.busy || o.away ? 4 : 0), o.moving, o.teye];
    return {t: 's', w: worldSeed, p, e: ents.map(m), c: crawlers.map(m), b: boss ? [...m(boss), boss.lit ? 1 : 0, q2(boss.frozen)] : 0};
  },
  mirror(o){
    if (o.w !== worldSeed) return;
    const set = (e, a) => { e.at = a; if (e === catcher && state === 'caught') return; if (e.state !== a[3]) e.state = a[3]; e.seen = a[3] === 'chase'; if (Math.hypot(a[0] - e.x, a[1] - e.z) > 5){ e.x = a[0]; e.z = a[1]; e.h = a[2]; } };
    const all = (list, a, mk) => { while (list.length < a.length) list.push(mk(a[list.length][0], a[list.length][1])); list.length = a.length; a.forEach((r, i) => set(list[i], r)); };
    if (!bossPhase || !o.e.length) all(ents, o.e, makeEnt); all(crawlers, o.c, makeCrawler);
    if (o.b && bossPhase){ if (!boss){ boss = makeBoss(cfg.boss, 0); boss.x = o.b[0]; boss.z = o.b[1]; } set(boss, o.b); boss.lit = !!o.b[5]; boss.frozen = o.b[6]; }
  },
  recv(from, o){
    if (o.t === 'who'){ this.names = o.n; this.id = o.me; this.list(); this.sync(); return; }
    if (o.t === 'go' && !this.host){
      const same = this.on && worldSeed === o.seed && stageIdx === o.i && state !== 'clear';
      if (!this.on){ this.open(); totalTime = 0; deaths = 0; }
      if (same) return this.apply(o.w, true);
      this.clean(); if (!STAGES[o.i]) return; startStage(o.i, o.seed); state = 'playing'; this.apply(o.w, true); if (!o.fresh) this.warp(o.h[0], o.h[1]); lockPointer(); return;
    }
    if (!this.on) return;
    if (o.t === 'p' && this.host) return this.put(from, o.a);
    if (o.t === 's' && !this.host){ for (const id in o.p) if (+id !== this.id) this.put(+id, o.p[id]); return this.mirror(o); }
    if (o.t === 'w' && !this.host){ if (o.seed === worldSeed) this.apply(o.w); return; }
    if (o.t !== 'e') return;
    const a = o.a, who = this.host ? from : o.f ?? 0, p = this.pl.get(who); if (!p) return;
    if (this.host && ['item', 'up', 'clear'].includes(o.k)) for (const id of this.pl.keys()) if (id !== from) this.link.to(id, {...o, f: from});
    if (o.k === 'item') takeItem(items[a], p);
    else if (o.k === 'up'){ if (a === this.id) this.stand(p); else { const q = this.pl.get(a); if (q){ q.down = false; q.upT = this.t + 1; } } }
    else if (o.k === 'clear'){ if (state !== 'clear'){ this.clean(); stageClear(); } }
    else if (this.host){
      if (o.k === 'fuse') fuseDone(fuses[a], p);
      else if (o.k === 'scat') scatterNear(p);
      else if (o.k === 'real'){ const e = ents[0]; if (e && inWin(a[0], a[1])){ e.x = a[0]; e.z = a[1]; realAt(e, p); } }
    }
    else if (o.k === 'snd'){ if (typeof audio[a[0]] === 'function') hearAt(...a); }
    else if (o.k === 'say') showMsg(a[0], a[1]);
    else if (o.k === 'jolt') jolt(player, a);
    else if (o.k === 'blk'){ blackout = a; audio.powerDown(); }
    else if (o.k === 'grab'){ const e = a[0] === 'b' ? boss : (a[0] === 'e' ? ents : crawlers)[a[1]]; if (e && state === 'playing') caught(e, a[2]); }
  },
  // ---------- 쓰러짐과 일으키기 ----------
  fall(){ state = 'down'; this.downT = 0; player.torch = false; player.moving = 0; catcher = null; shake = 0; $('downed').classList.remove('hidden'); $('fuseProg').style.display = 'none'; fuseHold = 0; if (this.guest) this.ev('scat'); else scatterNear(player); this.net(true); },
  stand(p){ if (state !== 'down') return; state = 'playing'; player.lives = 2; updateLives(); player.stamina = 1; player.pitch = 0; grace = 4; $('downed').classList.add('hidden'); $('red').style.opacity = 0; showMsg((p ? p.name + ' 님이 일으켜 줬다' : '다시 일어섰다') + ' — 가자!', 2.5); this.net(true); },
  warp(x, z){ player.x = x; player.z = z; recentre(false); pField = null; blackout = 0.6; glitchT = 0.4; grace = Math.max(grace, 2); showMsg('길이 뒤틀렸다… 친구 곁으로 돌아왔다', 3); },
  alone(why){
    this.on = false; this.host = true; this.names = {}; for (const p of this.pl.values()) dropLook(p); this.pl.clear(); $('leaveBtn').classList.add('hidden'); T = player;
    if (state === 'down') this.stand(); grace = 0;
    if (state !== 'clear') scatterNear(player); else $('nextBtn').textContent = '계속 (Enter)';
    if (bossPhase && !boss) boss = makeBoss(cfg.boss, farCell(bfs(cellOf(player.x, player.z)), 12));
    showMsg((why || '방장과 연결이 끊겼어요.') + ' 혼자 이어서 합니다.', 6);
  },
  // 문 앞에 모두 모였는가(쓰러진 친구는 다음 층에서 함께 깨어난다)
  all(){ return !this.on || [...this.pl.values()].every(p => !p.seen || p.away || p.down || Math.hypot(p.x - doorInfo.ix, p.z - doorInfo.iz) < 5); },
  need(){
    if (!this.on) return null; const L = [...this.pl.values()].filter(p => p.seen && !p.away), D = L.find(p => p.down); if (D) return D;
    if (exitOpen() && Math.hypot(player.x - doorInfo.ix, player.z - doorInfo.iz) < 3) return L.find(p => Math.hypot(p.x - doorInfo.ix, p.z - doorInfo.iz) >= 5) || null;
    return null;
  },
  net(now){
    if (!this.link || (!now && this.t < this.next)) return;
    this.slow = this.host ? [...this.pl.keys()].some(id => this.link.relay(id)) : this.link.relay; this.next = this.t + (this.slow ? 0.25 : 0.07);
    if (!this.host) return this.link.send({t: 'p', a: this.pack()});
    if (state !== 'clear'){ const m = this.mark(); if (m !== this.sig){ this.sig = m; this.link.send({t: 'w', seed: worldSeed, w: this.world()}); } }
    this.link.send(this.snap());
  },
  tick(dt){
    if (!this.on) return; this.t += dt; grace = Math.max(0, grace - dt);
    const k = Math.min(1, dt*11), ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
    for (const p of this.pl.values()){
      if (!p.seen) continue;
      p.x += (p.tx - p.x)*k; p.z += (p.tz - p.z)*k; p.yaw += ang(p.yaw, p.tyaw)*k; p.eye += (p.teye - p.eye)*k;
      const sp = p.moving === 2 ? 5.6 : p.moving === 3 ? 1.8 : p.moving ? 3 : 0; p.ph += dt*sp*2.6; p.stp -= dt*sp;
      if (sp && p.stp <= 0){ p.stp = 2.1; const d = Math.hypot(p.x - player.x, p.z - player.z); if (d < 14 && p.moving !== 3) audio.step((p.moving === 2 ? 0.28 : 0.14)*(1 - d/14) + 0.001); }
    }
    if (state === 'clear' || state === 'title') return this.net();
    if (this.guest){
      for (const e of [...ents, ...crawlers, ...(boss ? [boss] : [])]){
        const a = e.at; if (!a || (e === catcher && state === 'caught')) continue;
        e.x += (a[0] - e.x)*k; e.z += (a[1] - e.z)*k; e.h += ang(e.h, a[2])*k; e.moving = a[4]; e.ph += dt*e.moving*(ents.includes(e) ? 2.1 : e.kind === 'giant' && e.state === 'charge' ? 1.4 : 2.4); twitch(e, dt);
      }
      const h = this.pl.get(0); const far = h && h.seen && (state === 'playing' || state === 'down') ? Math.hypot(h.x - player.x, h.z - player.z) : 0;
      if (far > 62) this.warp(h.x, h.z); else if (far > 50 && msgT <= 0) showMsg('방장과 너무 멀어졌다 — 더 가면 길이 뒤틀린다', 2);
    } else if (state !== 'playing') worldStep(dt);
    if (state === 'down') this.lying(dt);
    // 쓰러진 친구 곁에 서 있으면 일으킨다
    const D = state === 'playing' ? [...this.pl.values()].find(p => p.seen && p.down && !p.away && Math.hypot(p.x - player.x, p.z - player.z) < 1.9) : null;
    if (D){
      this.rev += dt; $('fuseProg').dataset.t = D.name + ' 님을 일으키는 중…'; $('fuseProg').style.display = 'block'; $('fuseFill').style.width = Math.min(100, this.rev/2.2*100).toFixed(0) + '%';
      if (this.rev > 2.2){ this.rev = 0; D.down = false; D.upT = this.t + 1; this.ev('up', D.id); $('fuseProg').style.display = 'none'; audio.pickup(); showMsg(D.name + ' 님을 일으켰다', 2); }
    } else if (this.rev > 0){ this.rev = 0; $('fuseProg').style.display = 'none'; }
    // 모두 쓰러지면 이 층을 처음부터
    if (this.host && state === 'down' && this.downT > 3 && [...this.pl.values()].every(p => !p.seen || p.down || p.away)){ this.clean(); startStage(stageIdx); state = 'playing'; tell(null, '모두 쓰러졌다… 이 층이 처음부터 다시 시작된다', 4); }
    this.net();
  },
  lying(dt){
    this.downT += dt; stageTime += dt; totalTime += dt; recentre(false);
    if (msgT > 0){ msgT -= dt; if (msgT <= 0) $('msg').style.opacity = 0; }
    player.eye += (0.4 - player.eye)*Math.min(1, dt*6); $('compass').style.display = 'none';
    if (keys.ArrowLeft) player.yaw += 2.2*dt; if (keys.ArrowRight) player.yaw -= 2.2*dt; if (inp.lx) player.yaw -= inp.lx*2.8*dt;
    blackout -= dt; flicker += ((blackout > 0 ? 0.2 : 0.8) - flicker)*Math.min(1, dt*20); $('red').style.opacity = 0.35; audio.update(dt, flicker, 99, false);
    $('downN').textContent = [...this.pl.values()].some(p => p.seen && !p.down && !p.away) ? '친구가 곁에 오면 일으켜 줄 수 있다' : '모두 쓰러졌다…';
  },
};
CO.ui();

// ===================== 그리기 =====================
let quality = 1;
function resize(){
  const r = Math.min(devicePixelRatio || 1, 1.25)*quality, w = innerWidth, h = innerHeight;
  if (resize.w !== w || resize.h !== h || resize.r !== r){ resize.w = w; resize.h = h; resize.r = r; R3.setPixelRatio(r); R3.setSize(w, h, false); cam3.aspect = w/h; cam3.updateProjectionMatrix(); }
}
const FOGC = new THREE.Color(0.018, 0.0135, 0.0032), torchDir = new THREE.Vector3(0, 0, -1), camDir = new THREE.Vector3();
function render(){
  resize(); if (!meshes.wall) return;
  const bobY = Math.sin(player.bob)*0.045*(player.moving ? 1 : 0), sh = shake*0.03, camY = player.eye + bobY + (Math.random()-0.5)*sh;
  cam3.position.set(player.x, camY, player.z);
  cam3.rotation.set(player.pitch, player.yaw, -((Math.random()-0.5)*sh*0.5 + Math.sin(player.bob*0.5)*0.004*(player.moving?1:0)) + (state === 'down' ? 0.5 : 0));
  cam3.updateMatrixWorld(); cam3.getWorldDirection(camDir);
  UL.uFl.value = flicker; scene.fog.density = 1/cfg.fog; scene.fog.color.copy(FOGC).multiplyScalar(0.25 + 0.75*flicker*flicker); scene.background.copy(scene.fog.color);
  MAT.lampA.color.setScalar(flicker > 0.5 ? 1.5 : 0.08);
  // 손전등은 시선보다 살짝 늦게 따라온다
  torchDir.lerp(camDir, 0.35).normalize();
  const lowBat = player.battery < 0.15 && Math.random() < 0.15 ? 0.2 : 1;
  torch3.intensity = player.torch ? 95*lowBat : 0; torch3.castShadow = player.torch; const c = Math.cos(player.yaw), s = Math.sin(player.yaw);
  torch3.position.set(player.x + c*0.22, camY - 0.22, player.z - s*0.22); torch3.target.position.copy(cam3.position).addScaledVector(torchDir, 8); torch3.target.updateMatrixWorld();
  near3.position.set(player.x, camY + 0.15, player.z);
  if (meshes.door) meshes.door.material = exitOpen() ? MAT.doorOpen : MAT.doorLocked;
  for (const f of fuses) stick(f, f.on ? MAT.fuseOn : MAT.fuseOff, true);
  for (const it of items) stick(it, MAT.pages[it.note], !it.taken);
  for (const o of sticks) if (!items.includes(o) && !fuses.includes(o)){ freeMesh(o.m3); o.m3 = o.m3P = null; sticks.delete(o); }
  monBody.reset(); monGlow.reset(); suit.reset();
  for (const e of ents){
    const pose = state === 'caught' && e === catcher ? 'scare' : e.state === 'stare' ? 'stare' : e.state === 'chase' && e.moving > 0.1 ? 'run' : e.moving > 0.1 ? 'walk' : 'stare';
    buildMonster(monBody, monGlow, e, pose, totalTime);
  }
  if (phantom) buildMonster(monBody, monGlow, phantom, 'stare', totalTime);
  for (const c of crawlers) buildCrawler(monBody, monGlow, c, state === 'caught' && c === catcher ? 'scare' : c.state === 'hunt' ? 'run' : c.moving > 0.1 ? 'walk' : 'idle', totalTime);
  for (const w of watchers) buildMonster(monBody, monGlow, w, w.reveal > 0 ? 'scare' : 'stare', totalTime);
  if (boss) drawBoss();
  if (ambush && ambush.phase === 'show') buildMonster(monBody, monGlow, ambush, 'scare', totalTime);
  if (runner) buildMonster(monBody, monGlow, runner, 'run', totalTime);
  if (gazer) buildGazer(monGlow, gazer, (state === 'caught' && gazer === catcher ? 1.25 : 1) * (0.3 + 0.7*gazer.grow), totalTime);
  if (lurk && lurk.visible && lurk.phase !== 'follow') buildMonster(monBody, monGlow, lurk, lurk.phase === 'seen' ? 'scare' : 'stare', totalTime);
  drawFriends();
  monBody.flush(); monGlow.flush(); suit.flush();
  R3.render(scene, cam3);
}
const monBody = new Parts(blob(0.62, 12, 9), baked(new THREE.MeshStandardMaterial({map: TEX.skin, color: 0x4c423e, bumpMap: TEX.skin, bumpScale: 5, roughness: 0.5}), true), 1400, true);
const glowMat = new THREE.MeshBasicMaterial({color: 0xfffbe8}); glowMat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', '{float ff=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,ff*.45);}'); };
const monGlow = new Parts(blob(0.5, 8, 6), glowMat, 260, false);
const suit = new Parts(blob(0.6, 14, 10), baked(new THREE.MeshStandardMaterial({color: 0x9a9a9a, roughness: 0.6}), true), 200, true);
// ----- 친구: 방호복 입은 사람 -----
const SUIT = [0xd9b11c, 0xd8662a, 0x6fae3a, 0x4a8fc4], TAGC = ['#f0d055', '#f39a62', '#a5dd74', '#86c2f0'];
function buildSuit(p, t){
  const M = (...ms) => ms.reduce((a, b) => mul(a, b)), C = SUIT[p.id], K = 0x17181a, G = 0x5d6166;
  const cr = clamp((EYE - p.eye)/0.6, 0, 1), run = p.moving === 2, w = p.moving ? 1 : 0, ph = p.ph;
  const hipY = 0.9 - cr*0.36 + w*Math.abs(Math.sin(ph))*0.03;
  const root = p.down ? M(trans(p.x, 0.2, p.z), rotY(p.yaw + Math.PI), rotX(-1.5)) : M(trans(p.x, 0, p.z), rotY(p.yaw + Math.PI));
  const hip = M(root, trans(0, p.down ? 0 : hipY, 0));
  box(suit, hip, 0, 0.02, 0, 0.37, 0.28, 0.27, C);
  const tor = M(hip, rotX(p.down ? 0 : 0.05 + cr*0.55 + (run ? 0.2 : 0)));
  box(suit, tor, 0, 0.32, 0, 0.45, 0.6, 0.31, C);
  box(suit, tor, 0, 0.08, 0, 0.42, 0.07, 0.32, K);                 // 허리띠
  box(suit, tor, 0, 0.36, -0.22, 0.27, 0.44, 0.17, G);             // 산소통
  const head = M(tor, trans(0, 0.63, 0.02), rotX(-(cr*0.55) - (p.down ? 0 : p.pitch*0.7)));
  box(suit, head, 0, 0.15, 0, 0.31, 0.37, 0.32, C);
  box(suit, head, 0, 0.17, 0.12, 0.23, 0.2, 0.13, 0x0c1114);       // 얼굴 유리
  box(suit, head, 0, 0.01, 0.16, 0.12, 0.1, 0.1, K);               // 숨구멍
  for (const s of [-1, 1]){
    const sw = Math.sin(ph + (s < 0 ? 0 : Math.PI)), hold = s < 0 && p.torch && !p.down;
    const sh = M(tor, trans(s*0.25, 0.53, 0), rotX(hold ? -0.75 - p.pitch*0.8 : p.down ? 0.2 : w*sw*(run ? 0.8 : 0.4)), rotZ(s*(p.down ? 0.9 : 0.12)));
    box(suit, sh, 0, -0.14, 0, 0.15, 0.36, 0.15, C);
    const el = M(sh, trans(0, -0.29, 0), rotX(hold ? -0.7 : run ? -1.2 : -0.25));
    box(suit, el, 0, -0.13, 0, 0.13, 0.32, 0.13, C); box(suit, el, 0, -0.32, 0, 0.11, 0.14, 0.12, K);
    if (hold){ box(suit, el, 0, -0.42, 0.02, 0.06, 0.2, 0.06, 0x2a2a2a); box(monGlow, el, 0, -0.53, 0.02, 0.06, 0.02, 0.06); }
    const lx = p.down ? s*0.12 : -w*sw*(run ? 0.75 : 0.45) - cr*1.05;
    const lg = M(hip, trans(s*0.1, -0.04, 0), rotX(lx), rotZ(s*(p.down ? 0.2 : 0.03)));
    box(suit, lg, 0, -0.2, 0, 0.19, 0.48, 0.21, C);
    const kn = M(lg, trans(0, -0.41, 0), rotX(p.down ? 0.1 : cr*1.6 + w*Math.max(0, Math.sin(ph + (s < 0 ? 0.6 : Math.PI + 0.6)))*(run ? 1.1 : 0.6)));
    box(suit, kn, 0, -0.17, 0, 0.16, 0.4, 0.17, C); box(suit, kn, 0, -0.38, 0.05, 0.16, 0.13, 0.3, K);
  }
}
function friendLook(p){
  const l = p.light = new THREE.SpotLight(0xfff1d6, 0, 30, 0.4, 0.75, 1.35); scene.add(l, l.target);
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  x.font = 'bold 34px "Malgun Gothic",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 7; x.strokeStyle = '#000'; x.strokeText(p.name, 128, 32); x.fillStyle = TAGC[p.id]; x.fillText(p.name, 128, 32);
  p.tag = new THREE.Sprite(new THREE.SpriteMaterial({map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false})); p.tag.scale.set(0.9, 0.225, 1); scene.add(p.tag);
}
function dropLook(p){ scene.remove(p.light, p.light.target, p.tag); p.light.dispose(); p.tag.material.map.dispose(); p.tag.material.dispose(); }
function drawFriends(){
  for (const p of CO.pl.values()){
    const lit = p.seen && p.torch && !p.down; p.tag.visible = p.seen; p.light.intensity = lit ? 60 : 0;
    if (!p.seen) continue;
    buildSuit(p, totalTime);
    p.tag.position.set(p.x, p.down ? 0.8 : p.eye + 0.38, p.z);
    const cp = Math.cos(p.pitch), fx = -Math.sin(p.yaw)*cp, fy = Math.sin(p.pitch), fz = -Math.cos(p.yaw)*cp;
    p.light.position.set(p.x + fx*0.5, p.eye - 0.3, p.z + fz*0.5); p.light.target.position.set(p.x + fx*7, p.eye + fy*7, p.z + fz*7); p.light.target.updateMatrixWorld();
  }
}
// 필름 노이즈
const gctx = $('grain').getContext('2d'), gimg = gctx.createImageData(160, 100);
function grain(){ const p = gimg.data; for (let i = 0; i < p.length; i += 4){ const v = Math.random()*255; p[i] = p[i+1] = p[i+2] = v; p[i+3] = 255; } gctx.putImageData(gimg, 0, 0); }

let last = performance.now(), gframe = 0, dbgFreeze = false;
function tick(dt){
  if (!dbgFreeze){ if (state === 'playing' || state === 'caught' || state === 'faint') update(dt); CO.tick(dt); }
  if (!document.hidden) render();
  faceT -= dt; $('face').style.opacity = faceT > 0 ? (Math.random() < 0.85 ? 1 : 0.3) : 0;
  glitchT -= dt;
  const gd = $('glitch');
  if (glitchT > 0){ gd.style.display = 'block'; for (const b of gd.children){ b.style.top = (Math.random()*100) + '%'; b.style.height = (1 + Math.random()*9) + '%'; } }
  else if (gd.style.display !== 'none') gd.style.display = 'none';
  if ((gframe++ & 1) === 0) grain();
  $('clock').textContent = fmt(stageTime);
}
function frame(t){
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (t - last)/1000)); last = t;
  pollPad(dt);
  tick(dt);
  // 느린 기기에서는 해상도를 조금 낮춘다
  if (dt > 0 && dt < 0.05){ frame.a = (frame.a || 0) + dt; if (++frame.n >= 60){ const ms = frame.a/60*1000; frame.a = frame.n = 0; if (ms > 26 && quality > 0.65) quality *= 0.9; else if (ms < 17.5 && quality < 1) quality = Math.min(1, quality*1.04); } }
}
frame.n = 0;
requestAnimationFrame(frame);
// 창을 가려도 같이 하는 동안에는 세상이 멈추지 않는다
{ const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'], {type: 'text/javascript'}))); let h = 0; w.onmessage = () => { const n = performance.now(); if (CO.on && document.hidden && !dbgFreeze){ tick(Math.min(0.1, (n - h)/1000)); last = n; } h = n; }; }
$('face').style.backgroundImage = 'url(' + faceDataURL() + ')';

// 시험용 손잡이 (화면이 숨겨져 rAF 가 멈출 때 직접 프레임을 돌리기 위함)
window.__bk = {
  draw: () => render(), R3, scene, CO, takeItem, caught, get seed(){ return worldSeed; }, get exit(){ return exitOpen(); }, set grace(v){ grace = v; },
  step(n, dt){ const f = dbgFreeze; dbgFreeze = false; for (let i = 0; i < (n || 1); i++) tick(dt || 1/60); dbgFreeze = f; },
  set freeze(v){ dbgFreeze = v; }, get decals(){ return decalPos; },
  keys, player, inp, get ents(){ return ents; }, get phantom(){ return phantom; }, get lurk(){ return lurk; }, set lurkT(v){ lurkT = v; }, set peekT(v){ peekT = v; }, get items(){ return items; }, get door(){ return doorInfo; },
  get crawlers(){ return crawlers; }, get watchers(){ return watchers; }, get gazer(){ return gazer; }, set gazerT(v){ gazerT = v; }, set scareT(v){ scareT = v; }, get ambush(){ return ambush; }, get runner(){ return runner; }, get faceT(){ return faceT; }, get lives(){ return player.lives; },
  get boss(){ return boss; }, get fuses(){ return fuses; }, get fusesOn(){ return fusesOn; }, get bossPhase(){ return bossPhase; }, startBoss, startStage, set statueBlinkT(v){ statueBlinkT = v; },
  get state(){ return state; }, get got(){ return got; }, get stage(){ return stageIdx; },
  cellOf, isSolid: (x, z) => solidAt(x, z), bfs, get W(){ return W; }, CELL,
};
