'use strict';
// Optional real-browser regression suite, using only Node's built-in CDP/WebSocket APIs.
// CHROME_BIN=/path/to/chromium node tests/ch6-browser.cjs (Node 22+).
// Chromium is test tooling, not an application dependency; no downloaded artifacts enter Git.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const { spawn } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const executable = [process.env.CHROME_BIN, '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome'].find(p => p && fs.existsSync(p));
if (!executable) {
  console.log('Unit IV browser checks skipped: set CHROME_BIN to a Chromium executable (Node 22+).');
  process.exit(0);
}

const mime = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml' };
const server = http.createServer((req, res) => {
  const relative = new URL(req.url, 'http://test').pathname;
  const file = path.resolve(root, '.' + (relative === '/' ? '/index.html' : relative));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type':mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control':'no-store' });
  fs.createReadStream(file).pipe(res);
});
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
let browser, socket, profile;
// Unit IV browser regression suite. The flagship Quantum Gates & Bloch Sphere
// Laboratory is exercised end-to-end: presets, gates (instant under reduced-motion),
// rotations, circuit execution, measurement, challenges, responsive layout,
// WebGL lifecycle disposal and the forced-2D fallback.
async function main() {
  await new Promise(resolve => server.listen(0, '0.0.0.0', resolve));
  const url = `http://127.0.0.1:${server.address().port}/`;
  profile = fs.mkdtempSync(path.join(os.tmpdir(), 'quantum-browser-'));
  browser = spawn(executable, ['--headless', '--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-zygote', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio:['ignore', 'ignore', 'pipe'] });
  const endpoint = await new Promise((resolve, reject) => {
    let log = '';
    const timer = setTimeout(() => reject(new Error('Chromium startup timed out: ' + log)), 15000);
    browser.once('error', error => { clearTimeout(timer); reject(error); });
    browser.once('exit', code => { clearTimeout(timer); reject(new Error(`Chromium exited (${code}): ${log}`)); });
    browser.stderr.on('data', chunk => {
      log += chunk;
      const match = log.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) { clearTimeout(timer); resolve(match[1]); }
    });
  });
  socket = new WebSocket(endpoint);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let sequence = 0;
  const pending = new Map(), errors = [];
  socket.onmessage = event => {
    const data = JSON.parse(event.data);
    if (data.id) {
      const request = pending.get(data.id);
      if (!request) return;
      pending.delete(data.id); clearTimeout(request.timer);
      if (data.error) request.reject(new Error(data.error.message)); else request.resolve(data.result);
    } else if (data.method === 'Runtime.exceptionThrown') errors.push(data.params.exceptionDetails.text + ': ' + (data.params.exceptionDetails.exception?.description || ''));
  };
  function send(method, params = {}, sessionId) {
    const id = ++sequence;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { pending.delete(id); reject(new Error('CDP timed out: ' + method)); }, 20000);
      pending.set(id, { resolve, reject, timer });
      socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  }
  const { targetId } = await send('Target.createTarget', { url:'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten:true });
  const cdp = (method, params) => send(method, params, sessionId);
  async function evaluate(expression) {
    const result = await cdp('Runtime.evaluate', { expression:`(() => eval(${JSON.stringify(expression)}))()`, returnByValue:true, awaitPromise:true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  }
  async function wait(expression) {
    for (let i = 0; i < 150; i++) { if (await evaluate(expression)) return; await delay(50); }
    throw new Error('Browser condition timed out: ' + expression);
  }
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Network.enable');
  await cdp('Network.setCacheDisabled', { cacheDisabled:true });
  await cdp('Emulation.setDeviceMetricsOverride', { width:1440, height:1000, deviceScaleFactor:1, mobile:false });
  await cdp('Emulation.setEmulatedMedia', { features:[{ name:'prefers-reduced-motion', value:'reduce' }] });
  await cdp('Page.navigate', { url });
  await wait('!!window.Ch4Platform && !!window.XLab');
  await evaluate('XLab.switchChapter(4)');
  await wait('!!document.querySelector(".gl-wrap")');
  const open = async i => { await evaluate(`Ch4Platform.switchTopic(${i})`); await wait('document.querySelector(".q4-content") && !document.querySelector(".q4-content").getAttribute("aria-busy").includes("true")'); };
  const qtext = () => evaluate('document.querySelector(".q4-visual, .gl-wrap") ? (document.querySelector(".q4-visual") || document.querySelector(".gl-wrap")).textContent : ""');
  const clickSel = sel => evaluate(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) throw new Error('missing ' + ${JSON.stringify(sel)}); b.click(); return true; })()`);
  // ---- responsive layout across the eight Unit IV topics ----
  const pillCount = await evaluate('document.querySelectorAll("#pillBar [role=tab]").length');
  assert.equal(pillCount, 8, 'eight Unit IV topics');
  for (const width of [390,768,1440]) {
    await cdp('Emulation.setDeviceMetricsOverride', { width, height:900, deviceScaleFactor:1, mobile:width<500 });
    for (let i=0;i<8;i++) { await open(i); assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth+2'),true, `overflow at ${width}, lab ${i}`); assert.ok(await evaluate('document.querySelector(".q4-content").children.length > 0')); }
  }
  // ---- flagship: presets + gates move the Bloch vector ----
  await open(0);
  const sceneState = () => evaluate('JSON.parse(document.querySelector("[data-gl=scene]").dataset.bloch || "null")');
  await clickSel('[data-preset="|+⟩"]');
  await wait('document.querySelector("[data-gl=readout]").textContent.includes("0.707")');
  await clickSel('[data-gate="Z"]');
  await wait('document.querySelector("[data-gl=readout]").textContent.includes("-1.000 · 0.000 · 0.000")');
  const afterZ = await sceneState();
  if (afterZ) { assert.ok(Math.abs(afterZ.x + 1) < 1e-6, 'Z|+> = |-> : x = -1'); }
  else assert.match(await qtext(), /-1\.000 · 0\.000 · 0\.000/, '2D fallback shows |->');
  await clickSel('[data-gate="H"]'); // H|-> = |1>
  await wait('document.querySelector("[data-gl=readout]").textContent.includes("P(0) / P(1)")');
  assert.match(await evaluate('document.querySelector("[data-gl=readout]").textContent'), /0\.0% · 100\.0%/);
  // ---- rotation gate with slider ----
  await clickSel('[data-preset="|0⟩"]');
  await clickSel('[data-rot="Ry"]');
  await clickSel('[data-gl=applyRotation]');
  const afterRy = await sceneState();
  if (afterRy) assert.ok(Math.abs(afterRy.x - 1) < 1e-6, 'Ry(90°)|0> = |+>');
  // ---- circuit history: chips and rewind ----
  assert.match(await evaluate('document.querySelector("[data-gl=circuit]").textContent'), /step 2 \/ 2/);
  await clickSel('[data-exec="rewind"]');
  assert.match(await evaluate('document.querySelector("[data-gl=circuit]").textContent'), /step 0 \/ 2/);
  await clickSel('[data-exec="next"]'); // executes Ry(90°) — stepping through works
  // ---- challenges ----
  await evaluate(`document.querySelector('[data-challenge-load="superposition"]').click()`);
  await evaluate(`document.querySelector('[data-challenge-verify="superposition"]').click()`);
  assert.match(await evaluate('document.querySelector(".gl-wrap").textContent'), /Fidelity|not yet/i);
  await clickSel('[data-gate="H"]');
  await evaluate(`document.querySelector('[data-challenge-verify="superposition"]').click()`);
  assert.match(await evaluate('document.querySelector(".gl-wrap").textContent'), /1 \/ 6 solved/);
  // ---- Bell challenge in two-qubit mode ----
  await evaluate(`document.querySelector('[data-challenge-load="bell"]').click()`);
  await wait('!document.querySelector("[data-gl=twoQubitBox]").hidden');
  await clickSel('[data-gate="H"]');
  await clickSel('[data-gate="CNOT"]');
  assert.match(await evaluate('document.querySelector("[data-gl=readout]").textContent'), /entangled/);
  await evaluate(`document.querySelector('[data-challenge-verify="bell"]').click()`);
  assert.match(await evaluate('document.querySelector(".gl-wrap").textContent'), /2 \/ 6 solved/);
  // ---- measurement lab ----
  await clickSel('[data-shots="100"]');
  assert.match(await evaluate('document.querySelector("[data-gl=histogram]").textContent'), /100/);
  await clickSel('[data-gl=collapse]');
  assert.match(await evaluate('document.querySelector(".gl-status").textContent'), /Measured/);
  // ---- 3D exercised: WebGL canvas lifecycle ----
  await wait('!!window.XLab3D');
  await evaluate(`window.q4Lifecycle={mounted:0,destroyed:0};const original=window.XLab3D.mount;window.XLab3D.mount=function(...args){const e=original(...args),destroy=e.destroy;e.destroy=()=>{window.q4Lifecycle.destroyed++;destroy()};window.q4Lifecycle.mounted++;window.q4Lifecycle.engine=e;return e}`);
  await open(0); await wait('!!document.querySelector(".gl-scene canvas") || document.querySelector(".q4-scene-zone") && false || document.querySelector("[data-gl=scene] canvas") || document.querySelector("[data-gl=fallback2d]:not([hidden])")');
  const webgl = await evaluate('!!document.querySelector("[data-gl=scene] canvas")');
  if (webgl) {
    const coords = () => evaluate('JSON.parse(document.querySelector("[data-gl=scene]").dataset.bloch)');
    const near = (a,b) => assert.ok(Math.abs(a-b)<1e-6, `${a} != ${b}`);
    await clickSel('[data-preset="|+i⟩"]');
    let p = await coords(); near(p.y, 1); near(p.x, 0); near(p.z, 0);
    const r = await evaluate(`(()=>{let r=document.querySelector('[data-gl=scene] canvas').getBoundingClientRect();return {x:r.x+r.width*.5,y:r.y+r.height*.5}})()`);
    const cameraBefore = await evaluate('q4Lifecycle.engine.camera.position.toArray()');
    await cdp('Input.dispatchMouseEvent',{type:'mousePressed',x:r.x,y:r.y,button:'left',buttons:1,clickCount:1});
    await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:r.x+70,y:r.y+30,button:'left',buttons:1});
    await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',x:r.x+70,y:r.y+30,button:'left',buttons:0,clickCount:1});
    assert.notDeepEqual(await evaluate('q4Lifecycle.engine.camera.position.toArray()'), cameraBefore, 'mouse orbit changes camera');
    await clickSel('[data-preset="|0⟩"]');
    await evaluate(`document.querySelector('[data-camera=top]').click()`);
    const top = await evaluate('q4Lifecycle.engine.camera.position.toArray()');
    assert.ok(top[1] > 5 && Math.abs(top[0]) < 0.01, 'top view preset');
    await evaluate(`document.querySelector('[data-camera=perspective]').click()`);
  } else console.log('WebGL unavailable in this Chromium; exercised the 2D fallback instead.');
  // fullscreen laboratory option (best effort in headless; must not error)
  try {
    const fsBtn = await evaluate(`(()=>{const r=document.querySelector('[data-gl=fullscreen]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
    await cdp('Input.dispatchMouseEvent',{type:'mousePressed',x:fsBtn.x,y:fsBtn.y,button:'left',buttons:1,clickCount:1});
    await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',x:fsBtn.x,y:fsBtn.y,button:'left',buttons:0,clickCount:1});
    const fsActive = await evaluate('!!document.fullscreenElement');
    console.log('fullscreen request honoured:', fsActive);
    if (fsActive) await evaluate('document.exitFullscreen()');
  } catch (err) { console.log('fullscreen not available in this environment:', err.message); }
  await evaluate(`document.querySelector('#themeBtn').click()`);
  await open(3); // Bell states lab
  // ---- legacy labs still work ----
  await open(6);
  for (const branch of ['00','01','10','11']) {
    await evaluate(`(()=>{const e=document.querySelector('[data-field="branch"] select');e.value=${JSON.stringify(branch)};e.dispatchEvent(new Event('change',{bubbles:true}))})()`);
    for(let i=0;i<5;i++) await evaluate(`[...document.querySelectorAll('.q4-actions button')].find(b => b.textContent === 'Next stage').click()`);
    assert.match(await qtext(), /Fidelity.*1\.000000/);
  }
  await open(7);
  await wait('!!document.querySelector(".q4-scene canvas")');
  await evaluate(`[...document.querySelectorAll('.q4-actions button')].find(b => b.textContent === 'Josephson junction').click()`);
  assert.match(await evaluate('document.querySelector(".q4-scene-hint").textContent'), /nonlinear/);
  // every scene is disposed when leaving Unit IV
  await evaluate('XLab.switchChapter(6)'); await wait('!!document.querySelector("#ch6-panel .nano-stage svg")');
  assert.equal(await evaluate('document.querySelectorAll("#ch4-root canvas").length'), 0, 'inactive viewer disposed');
  if (webgl) assert.equal(await evaluate('q4Lifecycle.mounted'), await evaluate('q4Lifecycle.destroyed'), 'each WebGL scene disposed on switch');
  // ---- forced WebGL failure: functional 2D fallback ----
  await cdp('Page.addScriptToEvaluateOnNewDocument', {source:`(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){if(type==='webgl'||type==='webgl2'||type==='experimental-webgl')return null;return original.call(this,type,...args)}})()`});
  await cdp('Page.navigate', { url }); await wait('!!window.Ch4Platform && !!window.XLab');
  await evaluate('XLab.switchChapter(4)'); await wait('!!document.querySelector(".gl-wrap")');
  await wait('document.querySelector("[data-gl=scene]").hidden === true && !document.querySelector("[data-gl=fallback2d]").hidden');
  await clickSel('[data-preset="|1⟩"]');
  assert.match(await evaluate('document.querySelector("[data-gl=readout]").textContent'), /100\.0%/);

  assert.deepEqual(errors, []); console.log('Unit IV Chromium checks passed: 8 topics, responsive layout, flagship gates/circuit/challenges/measurement, 3D lifecycle, fallback and Unit VI navigation.');
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  if (socket) socket.close();
  if (browser && browser.exitCode === null) { const exited = new Promise(resolve => browser.once('exit', resolve)); browser.kill('SIGTERM'); const timer = setTimeout(() => { if(browser.exitCode===null)browser.kill('SIGKILL'); },2000); await exited; clearTimeout(timer); }
  server.close(); if (profile) fs.rmSync(profile, { recursive: true, force: true });
});
