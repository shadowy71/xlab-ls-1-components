/* Quantum Gates & Bloch Sphere Laboratory — Unit IV flagship.
   One integrated workspace: 3D Bloch sphere · gate library · circuit builder ·
   measurement laboratory · challenges. All views are driven by the shared
   state-vector engine (src/ch4/quantum-engine.js); nothing keeps a private
   notion of the quantum state. */
(function(){
'use strict';
const Q=window.QuantumEngine;
const reduceMotion=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const CLAMP=(v,a,b)=>Math.min(b,Math.max(a,v));
const fmtC=z=>{const r=Math.abs(z.r)<1e-10?'0.000':z.r.toFixed(3);const i=Math.abs(z.i)<1e-10?'0.000':Math.abs(z.i).toFixed(3);return (z.i<0?'−':'+')==='+'?`${r} + ${i}i`:`${r} − ${i}i`};
const fmtPct=p=>(100*p).toFixed(1)+'%';
const sqr=Math.SQRT1_2;

/* ---------------- gate catalogue ---------------- */
const SINGLES=['X','Y','Z','H','S','T'];
const ROTATIONS=['Rx','Ry','Rz'];
const GATE_INFO={
  X:{symbol:'X',name:'Pauli-X',sub:'Quantum NOT',axis:[1,0,0],angle:Math.PI,basis:'X|0⟩ = |1⟩ · X|1⟩ = |0⟩',blurb:'Exchanges |0⟩ and |1⟩. On the Bloch sphere it is a 180° rotation about the x axis — but note X² = I with X ≠ I: not a classical bit flip repeated twice blindly.'},
  Y:{symbol:'Y',name:'Pauli-Y',sub:'Imaginary bit flip',axis:[0,1,0],angle:Math.PI,basis:'Y|0⟩ = i|1⟩ · Y|1⟩ = −i|0⟩',blurb:'180° rotation about the y axis. Unlike X it introduces ±i relative phases — the workhorse of complex-amplitude bookkeeping. Y|0⟩ = i|1⟩, not |1⟩.'},
  Z:{symbol:'Z',name:'Pauli-Z',sub:'Phase flip',axis:[0,0,1],angle:Math.PI,basis:'Z|0⟩ = |0⟩ · Z|1⟩ = −|1⟩',blurb:'180° rotation about the z axis. Computational-basis probabilities are unchanged; the relative phase picks up π. Z|+⟩ = |−⟩.'},
  H:{symbol:'H',name:'Hadamard',sub:'Basis changer',axis:[sqr,0,sqr],angle:Math.PI,basis:'H|0⟩ = |+⟩ · H|1⟩ = |−⟩ · H|+⟩ = |0⟩',blurb:'Creates and dissolves superpositions. On the Bloch sphere it is a 180° rotation about the (x + z)/√2 axis (up to global phase e^{iπ/2}). H² = I — applying it twice recovers the input.'},
  S:{symbol:'S',name:'Phase gate S',sub:'π/2 about z',axis:[0,0,1],angle:Math.PI/2,advanced:true,basis:'S|0⟩ = |0⟩ · S|1⟩ = i|1⟩ · S² = Z',blurb:'Quarter turn about z: adds π/2 to the |1⟩ amplitude. S = diag(1, i). It is the Clifford phase gate: |+⟩ → |+i⟩.'},
  T:{symbol:'T',name:'Phase gate T',sub:'π/4 about z',axis:[0,0,1],angle:Math.PI/4,advanced:true,basis:'T|0⟩ = |0⟩ · T|1⟩ = e^{iπ/4}|1⟩ · T² = S',blurb:'Eighth turn about z: T = diag(1, e^{iπ/4}). Not Clifford — it is the gate that makes the circuit set universal with Clifford gates.'},
  Rx:{symbol:'Rx',name:'Rotation X(θ)',sub:'parameterised',rot:'Rx',blurb:'Rx(θ) = cos(θ/2)·I − i·sin(θ/2)·X. Rotates the Bloch vector by θ about the x axis.'},
  Ry:{symbol:'Ry',name:'Rotation Y(θ)',sub:'parameterised',rot:'Ry',blurb:'Ry(θ) = cos(θ/2)·I − i·sin(θ/2)·Y. Rotates the Bloch vector by θ about the y axis. Real amplitudes stay real.'},
  Rz:{symbol:'Rz',name:'Rotation Z(θ)',sub:'parameterised',rot:'Rz',blurb:'Rz(θ) = diag(e^{−iθ/2}, e^{iθ/2}). Pure phase rotation about the z axis — probabilities unchanged, phase advances.'},
  CNOT:{symbol:'⊕',name:'CNOT',sub:'controlled-NOT',two:true,controlAware:true,basis:'|00⟩→|00⟩ · |01⟩→|01⟩ · |10⟩→|11⟩ · |11⟩→|10⟩',blurb:'Two-qubit gate. Flips the target qubit iff the control is |1⟩. The entangler: CNOT(H⊗I)|00⟩ = (|00⟩ + |11⟩)/√2.'},
  CZ:{symbol:'Z·Z',name:'CZ',sub:'controlled-Z',two:true,controlAware:true,basis:'|11⟩ → −|11⟩, all others fixed',blurb:'Two-qubit gate. Adds a π phase when both qubits are 1. Symmetric in control and target — CNOT with H on the target equals CZ.'},
  SWAP:{symbol:'×',name:'SWAP',sub:'exchange wires',two:true,basis:'|ψ⟩|φ⟩ → |φ⟩|ψ⟩',blurb:'Exchanges the two qubits. Decomposable into three CNOTs.'}
};
const matrixFor=(name,angle)=>{
  if(GATE_INFO[name]&&GATE_INFO[name].rot)return Q.rotation(GATE_INFO[name].rot,angle||0);
  if(Q.gates[name])return Q.gates[name];
  if(name==='CNOT')return [[Q.c(1),Q.c(),Q.c(),Q.c()],[Q.c(),Q.c(1),Q.c(),Q.c()],[Q.c(),Q.c(),Q.c(),Q.c(1)],[Q.c(),Q.c(),Q.c(1),Q.c()]];
  if(name==='CZ')return [[Q.c(1),Q.c(),Q.c(),Q.c()],[Q.c(),Q.c(1),Q.c(),Q.c()],[Q.c(),Q.c(),Q.c(1),Q.c()],[Q.c(),Q.c(),Q.c(),Q.c(-1)]];
  if(name==='SWAP')return [[Q.c(1),Q.c(),Q.c(),Q.c()],[Q.c(),Q.c(),Q.c(1),Q.c()],[Q.c(),Q.c(1),Q.c(),Q.c()],[Q.c(),Q.c(),Q.c(),Q.c(1)]];
  return Q.gates.I;
};
const matGrid=A=>'<div class="gl-matrix" style="grid-template-columns:repeat('+A.length+',minmax(0,1fr))">'+A.map(r=>'<div>['+r.map(z=>fmtC(z)).join('<span class="gl-mat-sep">,</span>')+']</div>').join('')+'</div>';
const isTwoQubitGate=name=>name==='CNOT'||name==='CZ'||name==='SWAP';
const opLabel=op=>{if(op.name==='CNOT')return `CNOT q${op.control}→q${op.target}`;if(op.name==='CZ')return `CZ q${op.control}·q${op.target}`;if(op.name==='SWAP')return 'SWAP q0↔q1';const ang=op.angle!==undefined?` (${(op.angle*180/Math.PI).toFixed(0)}°)`:'';return `${op.name}(q${op.q||0})${ang}`};
const deepCopy=v=>v.map(a=>Q.c(a.r,a.i));

/* ---------------- challenges ---------------- */
const plusi=[Q.c(Math.SQRT1_2),Q.c(0,Math.SQRT1_2)];
const CHALLENGES=[
  {id:'flip',n:1,mode:1,title:'Flip a qubit',objective:'Starting from |0⟩, obtain |1⟩.',base:()=>Q.basis(1),baseName:'|0⟩',target:()=>Q.basis(1,1),targetName:'|1⟩',hint:'Pauli-X exchanges the basis states: X|0⟩ = |1⟩.',verifyNote:'One application of X.'},
  {id:'superposition',n:2,mode:1,title:'Create superposition',objective:'Starting from |0⟩, obtain |+⟩ = (|0⟩+|1⟩)/√2.',base:()=>Q.basis(1),baseName:'|0⟩',target:()=>Q.apply(Q.basis(1),Q.gates.H,0),targetName:'|+⟩',hint:'Hadamard creates equal amplitudes: H|0⟩ = |+⟩.',verifyNote:'One application of H.'},
  {id:'phase',n:3,mode:1,title:'Change relative phase',objective:'Starting from |+⟩, obtain |−⟩ = (|0⟩−|1⟩)/√2.',base:()=>Q.apply(Q.basis(1),Q.gates.H,0),baseName:'|+⟩',target:()=>Q.apply(Q.apply(Q.basis(1),Q.gates.H,0),Q.gates.Z,0),targetName:'|−⟩',hint:'Z flips the sign of the |1⟩ amplitude. Compute Z|+⟩ explicitly.',verifyNote:'One application of Z. Note X|+⟩ = |+⟩ — bit flips do nothing to |+⟩; only the phase flip changes it.'},
  {id:'return',n:4,mode:1,title:'Return to the original',objective:'Starting from |0⟩, apply gates and recover |0⟩ (fidelity ≈ 1) using at least 2 gates.',minOps:2,base:()=>Q.basis(1),baseName:'|0⟩',target:()=>Q.basis(1),targetName:'|0⟩',hint:'H² = I. The π arc about (x+z)/√2 traced twice returns the vector home.',verifyNote:'H then H again.'},
  {id:'bell',n:5,mode:2,title:'Create a Bell state',objective:'Starting from |00⟩, build (|00⟩ + |11⟩)/√2.',base:()=>Q.basis(2),baseName:'|00⟩',target:()=>Q.controlled(Q.apply(Q.basis(2),Q.gates.H,0),0,1),targetName:'Φ⁺ = (|00⟩+|11⟩)/√2',hint:'H on q0 puts it in (|0⟩+|1⟩)/√2 and entangles nothing yet; CNOT(q0→q1) then correlates the outcomes.',verifyNote:'H(q0) then CNOT with q0 as control.'},
  {id:'custom',n:6,mode:1,title:'Custom: reach |+i⟩',objective:'Starting from |0⟩, construct a gate sequence that reaches (|0⟩ + i|1⟩)/√2.',base:()=>Q.basis(1),baseName:'|0⟩',target:()=>deepCopy(plusi),targetName:'|+i⟩',hint:'H makes |+⟩ = (|0⟩+|1⟩)/√2. Which gate multiplies the |1⟩ amplitude by i?',verifyNote:'H then S.'}
];

/* ---------------- laboratory ---------------- */
function create(host){
  let dead=false;
  const cleanups=[];
  const S={
    mode:1, base:Q.basis(1), baseName:'|0⟩', ops:[], cursor:0, state:Q.basis(1),
    counts:null, measured:false,
    angleDeg:90, wire:0, control:0, target:1, localQubit:0,
    challenge:null, solved:new Set(), busy:false,
    lastOp:null, selectedGate:'H'
  };
  host.innerHTML=`<div class="gl-wrap">
  <div class="gl-toprow">
    <div class="gl-title"><span class="gl-live"><i></i>LIVE EXPERIMENT</span><h3>Quantum Gates &amp; Bloch Sphere</h3></div>
    <div class="gl-modeswitch" role="tablist" aria-label="Qubit register size">
      <button type="button" role="tab" data-mode="1" aria-selected="true" class="active">1&nbsp;qubit</button>
      <button type="button" role="tab" data-mode="2" aria-selected="false">2&nbsp;qubits · CNOT &amp; Bell</button>
    </div>
    <div class="gl-toprow-actions">
      <button type="button" class="gl-topbtn" data-gl="mathToggle" aria-expanded="false" aria-controls="gl-math-drawer"><span class="gl-topbtn-ico">ƒ</span>Math</button>
      <button type="button" class="gl-topbtn" data-gl="challengeToggle" aria-expanded="false" aria-controls="gl-challenge-drawer"><span class="gl-topbtn-ico">◆</span>Challenges <b data-gl="challengeBadge">0/6</b></button>
      <button type="button" class="gl-fs" data-gl="fullscreen" title="Toggle fullscreen laboratory">⛶ Fullscreen</button>
    </div>
  </div>

  <div class="gl-body">
    <div class="gl-left">
    <section class="gl-stage" aria-label="Bloch sphere stage">
      <div class="gl-stage-head"><span class="gl-kicker">BLOCH SPHERE</span><span class="gl-stage-meta" data-gl="sphereMeta">pure state · |r⃗| = 1</span></div>
      <div class="gl-scene-zone">
        <div class="gl-scene" data-gl="scene" role="img" aria-label="Interactive three-dimensional Bloch sphere"></div>
        <div class="gl-2d" data-gl="fallback2d" hidden></div>
        <div class="gl-viewbar" role="toolbar" aria-label="Camera controls">
          <button type="button" data-camera="perspective">Reset view</button>
          <button type="button" data-camera="front">Front</button>
          <button type="button" data-camera="side">Side</button>
          <button type="button" data-camera="top">Top</button>
          <button type="button" data-camera="in" aria-label="Zoom in">+</button>
          <button type="button" data-camera="out" aria-label="Zoom out">−</button>
        </div>
        <div class="gl-localbar" data-gl="localbar" hidden>
          <span title="Selected wire is amber, the other wire is violet">Reduced states · <b style="color:var(--gl-amber)">amber</b> = selected · <b style="color:var(--gl-violet)">violet</b> = other</span>
          <button type="button" data-local="0" class="active">q0</button><button type="button" data-local="1">q1</button>
        </div>
        <div class="gl-hint" data-gl="hint">Drag to orbit · Scroll to zoom · Drag the <b>amber endpoint</b> to prepare a state</div>
      </div>
      <div class="gl-readout" data-gl="readout" aria-live="polite"></div>
    </section>

    <section class="gl-panel gl-circuit-panel">
      <div class="gl-panel-head"><span class="gl-kicker">CIRCUIT WORKSPACE</span>
        <div class="gl-exec" role="group" aria-label="Execution controls">
          <button type="button" data-exec="rewind" title="Rewind to the initial state">⏮ Reset</button>
          <button type="button" data-exec="back" title="Step back one gate">◂ Back</button>
          <button type="button" data-exec="next" class="primary" title="Execute the next gate">Step ▸</button>
          <button type="button" data-exec="run" class="primary" title="Re-run the whole circuit from the start">Run ▸▸</button>
          <button type="button" data-exec="undo" title="Remove the last appended gate">Undo</button>
          <button type="button" data-exec="clear" title="Remove every gate">Clear</button>
        </div>
      </div>
      <div class="gl-circuit" data-gl="circuit" aria-label="Quantum circuit — drop gates here"></div>
      <div class="gl-history" data-gl="history" aria-label="Gate history"></div>
    </section>
    </div>

    <aside class="gl-inspector">
      <section class="gl-panel gl-init">
        <div class="gl-panel-head"><span class="gl-kicker">INITIALISE</span><span class="gl-panel-note">loads a fresh circuit</span></div>
        <div class="gl-presets" data-gl="presets" role="group" aria-label="State presets"></div>
        <div class="gl-prep" data-gl="prepWrap">
          <label class="gl-range">Polar angle θ <output data-out="theta">90°</output><input type="range" min="0" max="180" step="1" value="90" data-prep="theta" aria-label="Polar angle theta in degrees"></label>
          <label class="gl-range">Relative phase φ <output data-out="phi">0°</output><input type="range" min="0" max="360" step="1" value="0" data-prep="phi" aria-label="Relative phase phi in degrees"></label>
          <button type="button" class="gl-quiet-btn" data-gl="prepare">Prepare this pure state</button>
        </div>
      </section>

      <section class="gl-panel gl-library">
        <div class="gl-panel-head"><span class="gl-kicker">GATE LIBRARY</span><span class="gl-panel-note">click to apply · drag onto the circuit</span></div>
        <div class="gl-wire-pick" data-gl="wirePick" hidden>
          <span>Act on wire</span>
          <button type="button" data-wire="0" class="active">q0</button><button type="button" data-wire="1">q1</button>
        </div>
        <div class="gl-gategrid" data-gl="singleGates" role="group" aria-label="Single-qubit gates"></div>
        <div class="gl-rotation" data-gl="rotationBox">
          <div class="gl-rot-head">
            <div class="gl-rot-axes" role="group" aria-label="Rotation axis">
              <button type="button" data-rot="Rx">Rx</button><button type="button" data-rot="Ry" class="active">Ry</button><button type="button" data-rot="Rz">Rz</button>
            </div>
            <div class="gl-angle"><label>θ <input type="number" min="0" max="360" step="1" value="90" data-gl="angleNumber" aria-label="Rotation angle in degrees">°</label><output data-gl="angleRad">= 1.571 rad</output></div>
          </div>
          <input type="range" min="0" max="360" step="1" value="90" data-gl="angleSlider" aria-label="Rotation angle slider">
          <button type="button" class="gl-apply-rot" data-gl="applyRotation">Apply <b data-gl="applyRotName">Ry(90°)</b></button>
        </div>
        <div class="gl-2q" data-gl="twoQubitBox" hidden>
          <div class="gl-2q-row">
            <label>Control <select data-gl="control"><option value="0">q0</option><option value="1">q1</option></select></label>
            <button type="button" class="gl-swap-wires" data-gl="swapWires" title="Swap control and target" aria-label="Swap control and target">⇄</button>
            <label>Target <select data-gl="target"><option value="1" selected>q1</option><option value="0">q0</option></select></label>
          </div>
          <div class="gl-gategrid gl-2q-grid" data-gl="twoGates" role="group" aria-label="Two-qubit gates"></div>
        </div>
        <details class="gl-advanced">
          <summary>S &amp; T — why phase gates matter</summary>
          <p><b>S = diag(1, i)</b> and <b>T = diag(1, e<sup>iπ/4</sup>)</b> never change P(0) or P(1); they rotate the state around the z axis, advancing only the relative phase. S² = Z, T² = S, T⁸ = I. A π/2 turn (S) maps |+⟩ → |+i⟩; a π/4 turn (T) creates the √T gate used to build universal quantum circuits — Clifford + T is universal.</p>
          <p class="gl-fine">Watch the Bloch vector: probabilities (z) stay fixed while φ advances.</p>
        </details>
        <div class="gl-gate-detail" data-gl="gateDetail" aria-live="polite"></div>
      </section>

      <section class="gl-panel gl-measure-panel">
      <div class="gl-panel-head"><span class="gl-kicker">MEASUREMENT LAB</span><span class="gl-panel-note">Born rule · P(i) = |αᵢ|²</span></div>
      <div class="gl-measure-btns" role="group" aria-label="Sampling controls">
        <button type="button" data-shots="1">1 shot</button>
        <button type="button" data-shots="10">10 shots</button>
        <button type="button" data-shots="100">100 shots</button>
        <button type="button" data-shots="1000">1000 shots</button>
        <button type="button" class="primary" data-gl="collapse">Measure &amp; collapse</button>
        <button type="button" class="quiet" data-gl="reinit">Reinitialise</button>
      </div>
      <div class="gl-histogram" data-gl="histogram"></div>
      <p class="gl-fine">One shot collapses the state to that eigenvector; ensembles sample the Born distribution — frequencies → |αᵢ|².</p>
    </section>
    </aside>
  </div>

  <aside class="gl-drawer gl-drawer-math" data-gl="mathDrawer" id="gl-math-drawer" role="dialog" aria-modal="false" aria-label="Mathematical derivation" aria-hidden="true">
    <div class="gl-drawer-head"><span class="gl-kicker">MATHEMATICS</span><button type="button" class="gl-drawer-close" data-gl="mathClose" aria-label="Close mathematics panel">✕</button></div>
    <div class="gl-drawer-body">
    <p class="gl-drawer-sub">Derivation of the last operation — matrix, substitution, Bloch rotation and unitarity conventions.</p>
    <div class="gl-math-intro">
      <span data-tex="|\\psi'\\rangle = U\\,|\\psi\\rangle" data-display="true"></span>
      <span data-tex="U^\\dagger U = I"></span>
      <span data-tex="x = 2\\,\\mathrm{Re}(\\alpha^*\\beta), \\quad y = 2\\,\\mathrm{Im}(\\alpha^*\\beta), \\quad z = |\\alpha|^2 - |\\beta|^2" data-display="true"></span>
      <span data-tex="P(i) = |\\alpha_i|^2, \\qquad \\sum_i P(i) = 1"></span>
      <span data-tex="|\\Phi^+\\rangle = \\tfrac{1}{\\sqrt{2}}\\left(|00\\rangle + |11\\rangle\\right)" data-display="true"></span>
    </div>
    <div class="gl-math-dynamic" data-gl="mathDynamic"></div>
    </div>
  </aside>

  <div class="gl-backdrop" data-gl="backdrop" hidden></div>
  <aside class="gl-drawer gl-drawer-challenges" data-gl="challengeDrawer" id="gl-challenge-drawer" role="dialog" aria-modal="false" aria-label="Experiment challenges" aria-hidden="true">
    <div class="gl-drawer-head"><span class="gl-kicker">EXPERIMENT CHALLENGES</span><div class="gl-drawer-head-right"><span class="gl-panel-note" data-gl="challengeScore">0 / 6 solved</span><button type="button" class="gl-drawer-close" data-gl="challengeClose" aria-label="Close challenges">✕</button></div></div>
    <div class="gl-drawer-body">
    <p class="gl-drawer-sub">Six graded experiments on the live engine. Solve them with gates — verification uses global-phase-invariant fidelity |⟨ψ_target|ψ⟩|² ≥ 0.999.</p>
    <div class="gl-challenge-grid" data-gl="challenges"></div>
    </div>
  </aside>
</div>`;
  const $=s=>host.querySelector(s);
  const wrap=$('.gl-wrap'),sceneEl=$('[data-gl=scene]'),twoD=$('[data-gl=fallback2d]'),hintEl=$('[data-gl=hint]'),sphereMeta=$('[data-gl=sphereMeta]'),readout=$('[data-gl=readout]'),histogram=$('[data-gl=histogram]'),circuitBox=$('[data-gl=circuit]'),historyBox=$('[data-gl=history]'),presetsBox=$('[data-gl=presets]'),gateDetail=$('[data-gl=gateDetail]'),mathDynamic=$('[data-gl=mathDynamic]');
  const rotNameEl=$('[data-gl=applyRotName]'),angleSlider=$('[data-gl=angleSlider]'),angleNumber=$('[data-gl=angleNumber]'),angleRad=$('[data-gl=angleRad]');
  const statusBar=document.createElement('div');statusBar.className='gl-status';statusBar.setAttribute('role','status');circuitBox.after(statusBar);

  /* ---------- state helpers ---------- */
  const invokeOp=(v,op)=>{
    if(op.name==='CNOT')return Q.controlled(v,op.control,op.target,'CNOT');
    if(op.name==='CZ')return Q.controlled(v,op.control,op.target,'CZ');
    if(op.name==='SWAP')return Q.swap(v,0,1);
    const U=op.angle!==undefined?Q.rotation(op.name,op.angle):Q.gates[op.name];
    return Q.apply(v,U,op.q||0);
  };
  const stateAt=k=>{let v=deepCopy(S.base);for(let i=0;i<k;i++)v=invokeOp(v,S.ops[i]);return v};
  /* Bloch-axis angle for operations that are rotations of the Bloch sphere (single-qubit gates only). */
  const rotationInfo=op=>{
    if(op.name==='CNOT'||op.name==='CZ'||op.name==='SWAP')return null;
    if(GATE_INFO[op.name].rot){const axisName=GATE_INFO[op.name].rot;const ax=axisName==='Rx'?[1,0,0]:axisName==='Ry'?[0,1,0]:[0,0,1];return {axis:ax,angle:op.angle}}
    const g=GATE_INFO[op.name];return {axis:g.axis,angle:g.angle};
  };
  const snapshotOp=(op,i)=>{const before=stateAt(i),after=invokeOp(deepCopy(before),op);return {op,before,after,index:i}};
  const setStatus=msg=>{const el=wrap.querySelector('.gl-status');if(el)el.textContent=msg};

  /* ---------- animation ---------- */
  let animToken=0,animFrame=0;
  const easeInOut=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
  function animateRotation(before,info,op,done){
    const q=op.q||0,beforeCopy=deepCopy(before);
    if(reduceMotion){S.state=deepCopy(invokeOp(beforeCopy,op));updateDynamic();if(done)done();return new Promise(r=>r())}
    const token=++animToken,dur=480,t0=performance.now();
    return new Promise(resolve=>{
      const frame=now=>{
        if(token!==animToken||dead){resolve();return}
        const raw=Math.min(1,(now-t0)/dur),e=easeInOut(raw);
        const U=Q.axisRotation(info.axis[0],info.axis[1],info.axis[2],info.angle*e);
        S.state=Q.apply(beforeCopy,U,q);
        updateLight();
        if(raw<1){animFrame=requestAnimationFrame(frame);return}
        S.state=invokeOp(beforeCopy,op);updateDynamic();resolve();if(done)done();
      };
      animFrame=requestAnimationFrame(frame);
    });
  }
  async function applyOpWithBefore(op,before,animate,index){
    const info=rotationInfo(op);
    S.lastOp={op,before:deepCopy(before),after:null,index};
    if(info&&animate){
      await animateRotation(deepCopy(before),info,op);
      pulseCircuit();
    }else{
      S.state=invokeOp(deepCopy(before),op);
      updateDynamic();
      pulseCircuit();
    }
    S.lastOp.after=deepCopy(S.state);
    updateMathPanel();
  }
  function pulseCircuit(){
    const svg=circuitBox.querySelector('svg');if(!svg)return;
    svg.classList.remove('gl-pulse');void svg.getBoundingClientRect();svg.classList.add('gl-pulse');
  }

  /* live rotation preview: dragging θ rotates the *displayed* vector about the selected axis
     without touching the circuit; Apply commits the identical rotation as an op. */
  let rotSession=null; // {state} — snapshot of the circuit-derived state at the first slider input
  function clearRotSession(restore){if(!rotSession)return;rotSession=null;if(restore)S.state=stateAt(S.cursor)}
  function previewRotation(){
    if(S.busy||S.measured)return;
    const q=S.mode===2?S.wire:0;
    if(!rotSession)rotSession={state:deepCopy(S.state)};
    S.state=Q.apply(deepCopy(rotSession.state),Q.rotation(rotAxis,S.angleDeg*Math.PI/180),q);
    updateDynamic();
  }

  /* ---------- circuit history (step model) ---------- */
  function applyOpsQuiet(upto){if(S.busy){setStatus('A gate is still animating — try again in a moment.');return}clearRotSession(false);S.cursor=CLAMP(upto,0,S.ops.length);S.state=stateAt(S.cursor);S.counts=null;S.measured=false;S.lastOp=S.cursor?snapshotOp(S.ops[S.cursor-1],S.cursor-1):null;renderAll()}
  function rewindTo(k){applyOpsQuiet(k);setStatus(k===0?'Rewound to the initial state.':'Showing the state after step '+k+' of '+S.ops.length+'.')}
  function dropRedoTail(){if(S.cursor<S.ops.length){S.ops.length=S.cursor;setStatus('Gates after the current step were discarded before appending.')}}
  function appendOp(op,animate){
    dropRedoTail();
    S.ops.push(op);S.cursor=S.ops.length;S.counts=null;S.measured=false;
    const before=stateAt(S.cursor-1),index=S.cursor-1;
    const info=animate?rotationInfo(op):null;
    if(reduceMotion||!info){ // synchronous path: state always derived from the ops list
      S.state=invokeOp(deepCopy(before),op);
      S.lastOp={op,before,after:deepCopy(S.state),index};
      renderAll();
      pulseCircuit();
      return;
    }
    S.busy=true;
    updateDynamic();
    applyOpWithBefore(op,before,animate,index).then(()=>{S.busy=false;renderAll()});
  }
  function undoOp(){if(!S.ops.length){setStatus('Nothing to undo.');return}S.ops.pop();applyOpsQuiet(Math.min(S.cursor,S.ops.length));setStatus('Last gate removed; state re-simulated.')}
  function removeAt(i){if(i<0||i>=S.ops.length)return;S.ops.splice(i,1);applyOpsQuiet(Math.min(S.cursor,S.ops.length));setStatus('Gate removed; state re-simulated from the initial state.')}
  function moveAt(i,dir){const j=i+dir;if(i<0||j<0||i>=S.ops.length||j>=S.ops.length)return;const t=S.ops[i];S.ops[i]=S.ops[j];S.ops[j]=t;applyOpsQuiet(Math.min(S.cursor,S.ops.length));setStatus('Gates reordered; state re-simulated.')}
  function clearCircuit(){S.ops=[];applyOpsQuiet(0);setStatus('Circuit cleared.')}

  /* ---------- readout strip ---------- */
  const cell=(label,value,wide)=>'<div class="gl-cell'+(wide?' gl-cell-wide':'')+'"><span>'+label+'</span><b>'+value+'</b></div>';
  function outcomeLabel(i,n){return i.toString(2).padStart(n,'0')}
  function updateReadout(){
    const v=S.state,n=Math.log2(v.length),p=Q.probs(v),norm=Math.sqrt(Q.norm2(v));
    const termStr=(a,label)=>{const neg=(a.r<-1e-12)||(Math.abs(a.r)<=1e-12&&a.i<0);const ar=Math.abs(a.r)<1e-10?0:Math.abs(a.r),ai=Math.abs(a.i)<1e-10?0:Math.abs(a.i);return (neg?'− ':'+ ')+ar.toFixed(3)+(a.i<0?' − ':' + ')+ai.toFixed(3)+'i|'+label+'⟩'};
    const ket=v.map((a,i)=>Q.abs2(a)<1e-12?null:termStr(a,outcomeLabel(i,n))).filter(Boolean).join(' ').replace(/^\+ /,'')||'0';
    let cells=cell('|ψ⟩ =',ket||'0',true);
    if(n===1){
      const b=Q.bloch(v);
      const theta=Math.acos(CLAMP(b.z,-1,1)),phi=(Math.atan2(b.y,b.x)+Math.PI*2)%(Math.PI*2);
      cells+=cell('α (|0⟩ amplitude)',fmtC(v[0]));
      cells+=cell('β (|1⟩ amplitude)',fmtC(v[1]));
      cells+=cell('Bloch x, y, z',b.x.toFixed(3)+' · '+b.y.toFixed(3)+' · '+b.z.toFixed(3));
      cells+=cell('θ, φ',theta.toFixed(3)+' rad · '+phi.toFixed(3)+' rad');
      cells+=cell('P(0) / P(1)',fmtPct(p[0])+' · '+fmtPct(p[1]));
      cells+=cell('Norm |ψ|',norm.toFixed(4));
    }else{
      const det=Math.sqrt(Q.abs2(Q.sub(Q.mul(v[0],v[3]),Q.mul(v[1],v[2]))));
      cells+=cell('P(00) P(01)',fmtPct(p[0])+' · '+fmtPct(p[1]));
      cells+=cell('P(10) P(11)',fmtPct(p[2])+' · '+fmtPct(p[3]));
      cells+=cell('Entanglement |a₀₀a₁₁−a₀₁a₁₀|',det.toFixed(4)+(det<1e-9?' · separable':' · entangled'));
      const r0=Q.reducedBloch(v,0),r1=Q.reducedBloch(v,1);
      cells+=cell('Local Bloch q0','('+r0.x.toFixed(2)+', '+r0.y.toFixed(2)+', '+r0.z.toFixed(2)+') · |ρ⃗|='+r0.length.toFixed(2));
      cells+=cell('Local Bloch q1','('+r1.x.toFixed(2)+', '+r1.y.toFixed(2)+', '+r1.z.toFixed(2)+') · |ρ⃗|='+r1.length.toFixed(2));
      cells+=cell('Norm |ψ|',norm.toFixed(4));
    }
    readout.innerHTML=cells;
    const p2=S.mode===1?Q.bloch(v):Q.reducedBloch(v,S.localQubit);
    if(S.mode===2){const r=p2;sphereMeta.textContent='reduced state of q'+S.localQubit+' · |ρ⃗| = '+r.length.toFixed(2)+' · purity = '+r.purity.toFixed(2)+(r.mixed?' · mixed':r.length>0.999?' · pure':'')}
    else sphereMeta.textContent='pure state · |r⃗| = 1.000';
  }

  /* ---------- measurement histogram ---------- */
  function renderHistogram(){
    const v=S.state,n=Math.log2(v.length),theory=Q.probs(v);
    const c=S.counts;
    let html='';
    for(let i=0;i<theory.length;i++){
      const count=c?c.counts[i]:0,meas=c?count/c.n:0,th=theory[i];
      html+='<div class="gl-histo-row"><span class="gl-histo-key">|'+outcomeLabel(i,n)+'⟩</span><div class="gl-histo-track"><i style="width:'+(meas*100).toFixed(1)+'%"></i><em style="left:'+(th*100).toFixed(1)+'%" title="theory '+fmtPct(th)+'"></em></div><b>'+(c?count+' · ':'')+fmtPct(meas)+'<small>theory '+fmtPct(th)+'</small></b></div>';
    }
    html+='<div class="gl-histo-foot">'+(c?c.n+' shot'+(c.n>1?'s':'')+' sampled from the current state — ':'')+'<span>tick marks = theoretical |αᵢ|²</span></div>';
    histogram.innerHTML=html;
  }

  /* ---------- circuit SVG ---------- */
  function circuitSVG(){
    const two=S.mode===2,rowH=46,h=two?124:76,width=Math.max(600,170+S.ops.length*64),end=width-40,y0=29,y1=29+rowH;
    let el='<text x="10" y="'+(y0+4)+'" class="gl-wire-label">q0</text><line x1="52" y1="'+y0+'" x2="'+end+'" y2="'+y0+'" class="gl-wire"/>';
    if(two)el+='<text x="10" y="'+(y1+4)+'" class="gl-wire-label">q1</text><line x1="52" y1="'+y1+'" x2="'+end+'" y2="'+y1+'" class="gl-wire"/>';
    S.ops.forEach((g,i)=>{
      const x=96+i*64,done=i<S.cursor;
      if(isTwoQubitGate(g.name)){
        const cy=(g.control??0)===0?y0:y1,ty=(g.control??0)===0?y1:y0;
        el+='<line x1="'+x+'" y1="'+cy+'" x2="'+x+'" y2="'+ty+'" class="gl-conn '+(done?'gl-done-stroke':'gl-pend-stroke')+'"/>';
        el+='<circle cx="'+x+'" cy="'+cy+'" r="5.5" class="'+(done?'gl-done-fill':'gl-pend-fill')+'"/>';
        if(g.name==='CNOT'){el+='<circle cx="'+x+'" cy="'+ty+'" r="9" class="gl-target '+(done?'gl-done-stroke':'gl-pend-stroke')+'"/><path d="M'+(x-6.5)+' '+ty+'h13 M'+x+' '+(ty-6.5)+'v13" class="'+(done?'gl-done-stroke':'gl-pend-stroke')+'" stroke-width="1.8" fill="none"/>'}
        else if(g.name==='CZ'){el+='<circle cx="'+x+'" cy="'+ty+'" r="5.5" class="'+(done?'gl-done-fill':'gl-pend-fill')+'"/>'}
        else{el+='<path d="M'+(x-6)+' '+(y0-6)+'l12 12m0-12l-12 12M'+(x-6)+' '+(y1-6)+'l12 12m0-12l-12 12" class="gl-swapcross '+(done?'gl-done-stroke':'gl-pend-stroke')+'" fill="none"/>'}
      }else{
        const y=(g.q||0)===1?y1:y0,label=g.name;
        el+='<rect x="'+(x-17)+'" y="'+(y-13)+'" width="34" height="26" rx="5" class="gl-gatebox'+(done?' done':'')+' '+(done?'gl-done-stroke':'gl-pend-stroke')+'"/><text x="'+x+'" y="'+(y+4)+'" text-anchor="middle" class="gl-gatesym '+(done?'gl-done-fill':'gl-pend-fill')+'">'+label+'</text>';
      }
    });
    // playhead + meters
    const px=96+S.cursor*64-32;
    if(S.ops.length)el+='<line x1="'+px+'" y1="6" x2="'+px+'" y2="'+(h-6)+'" class="gl-playhead"/>';
    const meters=(y)=>'<g class="gl-meter"><rect x="'+(end+4)+'" y="'+(y-10)+'" width="20" height="20" rx="4"/><path d="M'+(end+8)+' '+(y+2.5)+'a6 6 0 0 1 12 0" /><line x1="'+(end+14)+'" y1="'+(y+2.5)+'" x2="'+(end+19)+'" y2="'+(y-5.5)+'"/></g>';
    el+=meters(y0);if(two)el+=meters(y1);
    return '<svg viewBox="0 0 '+width+' '+h+'" style="min-width:'+width+'px;width:100%;height:auto" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Circuit with '+S.ops.length+' gates, '+S.cursor+' executed, initial state '+S.baseName+'">'+el+'</svg><div class="gl-circuit-foot"><span>init '+S.baseName+'</span><span>step '+S.cursor+' / '+S.ops.length+'</span></div>';
  }

  /* ---------- history chips ---------- */
  function renderHistory(){
    let html='<button type="button" class="gl-chip gl-chip-init'+(S.cursor===0?' current':'')+'" data-hist="0" title="Rewind to the initial state '+S.baseName+'">0 · init '+S.baseName+'</button>';
    S.ops.forEach((g,i)=>{
      const done=i<S.cursor,current=i===S.cursor-1;
      html+='<span class="gl-chip'+(done?' done':'')+(current?' current':'')+'">'
        +'<button type="button" class="gl-chip-label" data-hist="'+(i+1)+'" title="Rewind to the state after gate '+(i+1)+' ('+opLabel(g)+')">'+(i+1)+' · '+opLabel(g)+'</button>'
        +'<button type="button" class="gl-chip-btn" data-move="-1" data-index="'+i+'" aria-label="Move gate '+(i+1)+' earlier">←</button>'
        +'<button type="button" class="gl-chip-btn" data-move="1" data-index="'+i+'" aria-label="Move gate '+(i+1)+' later">→</button>'
        +'<button type="button" class="gl-chip-btn gl-chip-x" data-remove="'+i+'" aria-label="Remove gate '+(i+1)+'">×</button>'
        +'</span>';
    });
    if(!S.ops.length)html+='<span class="gl-chip-empty">Empty circuit — click a gate in the library or drag it onto the wires.</span>';
    html+='<span class="gl-stepcount">step '+S.cursor+' / '+S.ops.length+'</span>';
    historyBox.innerHTML=html;
  }

  /* ---------- gate detail (inspector) ---------- */
  function selectGate(name){S.selectedGate=name;renderGateDetail()}
  function renderGateDetail(){
    const name=S.selectedGate,g=GATE_INFO[name];if(!g){gateDetail.innerHTML='';return}
    const angle=(g.rot?S.angleDeg*Math.PI/180:undefined);
    const U=matrixFor(name,angle);
    const unitary=(()=>{try{return Q.unitary(U,1e-9)}catch(e){return false}})();
    gateDetail.innerHTML='<div class="gl-gd-head"><span class="gl-gd-sym">'+g.symbol+'</span><span><b>'+g.name+'</b><small>'+g.sub+'</small></span><span class="gl-gd-unit'+(unitary?' ok':'')+'">U†U = I '+(unitary?'✓':'✗')+'</span></div>'
      +matGrid(U)
      +(g.rot?'<div class="gl-gd-angle">θ = '+S.angleDeg+'° = '+(S.angleDeg*Math.PI/180).toFixed(4)+' rad</div>':'')
      +(g.basis?'<div class="gl-gd-basis">'+g.basis+'</div>':'')
      +'<p class="gl-gd-blurb">'+g.blurb+'</p>';
  }

  /* ---------- math derivation panel ---------- */
  const pairDerivation=(op,before)=>{
    const lines=[];const q=op.q||0;const n=Math.log2(before.length);const mask=bit(n,q);
    const U=op.angle!==undefined?Q.rotation(op.name,op.angle):Q.gates[op.name];
    for(let i=0;i<before.length;i++){
      if(i&mask)continue;const j=i|mask;
      const a=before[i],b=before[j];
      const a2=Q.add(Q.mul(U[0][0],a),Q.mul(U[0][1],b));
      const b2=Q.add(Q.mul(U[1][0],a),Q.mul(U[1][1],b));
      lines.push('<div class="gl-deriv-row"><code>pair (|'+outcomeLabel(i,n)+'⟩, |'+outcomeLabel(j,n)+'⟩)</code><span>α′ = '+fmtC(a2)+'</span><span>β′ = '+fmtC(b2)+'</span></div>');
    }
    return lines.join('');
  };
  function bit(n,q){if(!Number.isInteger(q)||q<0||q>=n)throw Error('bad qubit');return 1<<(n-1-q)}
  function scalarDerivation(op){
    const map={X:['α′ = β','β′ = α'],Y:['α′ = −i·β','β′ = i·α'],Z:['α′ = α','β′ = −β'],H:['α′ = (α + β)/√2','β′ = (α − β)/√2'],S:['α′ = α','β′ = i·β'],T:['α′ = α','β′ = e^{iπ/4}·β'],Rx:['α′ = cos(θ/2)·α − i·sin(θ/2)·β','β′ = −i·sin(θ/2)·α + cos(θ/2)·β'],Ry:['α′ = cos(θ/2)·α − sin(θ/2)·β','β′ = sin(θ/2)·α + cos(θ/2)·β'],Rz:['α′ = e^{−iθ/2}·α','β′ = e^{+iθ/2}·β']};
    return (map[op.name]||[]).map(l=>'<code>'+l+'</code>').join('<br>');
  }
  function updateMathPanel(){
    const L=S.lastOp;
    if(!L){mathDynamic.innerHTML='<p class="gl-fine">Apply any gate — the full derivation of the transformation appears here: matrix, substitution with live numbers, Bloch rotation axis and angle, and a numerical U†U = I check.</p>';return}
    const op=L.op,n=Math.log2(L.before.length),fmtV=v=>'['+v.map(fmtC).join(', ')+']ᵀ';
    let html='<div class="gl-math-grid"><div><h4>1 · Gate &amp; step</h4><p><b>'+opLabel(op)+'</b> · step '+(L.index+1)+' of '+S.ops.length+' · acting on '+(isTwoQubitGate(op.name)?'qubits '+op.control+' &amp; '+op.target:'q'+(op.q||0))+'</p></div>';
    html+='<div><h4>2 · Input |ψ⟩</h4><pre>'+fmtV(L.before)+'</pre></div>';
    const U=matrixFor(op.name,op.angle);
    html+='<div><h4>3 · Unitary U</h4>'+matGrid(U)+'<p class="gl-fine">U†U = I numerically verified · gates are unitary by construction.</p></div>';
    if(isTwoQubitGate(op.name)){
      html+='<div><h4>4 · Action on the 4-dim state vector</h4><pre>'+L.before.map((a,i)=>'|'+outcomeLabel(i,2)+'⟩  '+fmtC(a)).join('\n')+'\n  ↓ U ⊗ permutation\n'+L.after.map((a,i)=>'|'+outcomeLabel(i,2)+'⟩  '+fmtC(a)).join('\n')+'</pre><p class="gl-fine">CNOT/CZ/SWAP permute or re-phase amplitudes of the two-qubit vector — no single-qubit Bloch rotation represents them. Watch both local reduced spheres instead; an entangled output has both local vectors inside the sphere (maximally mixed when |ρ⃗| = 0).</p></div>';
    }else{
      html+='<div><h4>4 · α′, β′ substitution</h4><div class="gl-deriv">'+scalarDerivation(op)+'</div>'+pairDerivation(op,L.before)+'</div>';
      html+='<div><h4>5 · Output |ψ′⟩ = U|ψ⟩</h4><pre>'+fmtV(L.after)+'</pre></div>';
      const info=rotationInfo(op);
      if(info&&info.axis){
        const axisName=op.name==='H'?'(x + z)/√2':(['Rx','Ry','Rz'].includes(op.name)?op.name[1]:op.name);
        const ang=info.angle*180/Math.PI;
        html+='<div><h4>6 · Bloch rotation</h4><pre>rotate |ρ⃗| by '+ang.toFixed(1)+'° about '+axisName+' axis'+(op.name==='H'?'\n(up to global phase e^{iπ/2} — global phases are unobservable)':'')+'</pre></div>';
      }
    }
    html+='<div><h4>Det &amp; separability check</h4><pre>'+(n===2?'|a₀₀a₁₁ − a₀₁a₁₀| = '+Math.sqrt(Q.abs2(Q.sub(Q.mul(L.after[0],L.after[3]),Q.mul(L.after[1],L.after[2])))).toFixed(6)+(Math.sqrt(Q.abs2(Q.sub(Q.mul(L.after[0],L.after[3]),Q.mul(L.after[1],L.after[2]))))<1e-9?'  →  separable':'  →  entangled'):'single qubit: always separable')+'\nnorm |ψ′| = '+Math.sqrt(Q.norm2(L.after)).toFixed(6)+'</pre></div>';
    html+='</div><p class="gl-fine">Global-phase convention: X, Y, Z, H, S and T are written as Bloch rotations up to an unobservable global phase e^{iδ}. |ψ⟩ and e^{iδ}|ψ⟩ are the same physical state and pass the same measurements.</p>';
    mathDynamic.innerHTML=html;
  }

  /* ---------- challenges ---------- */
  const challengesBox=$('[data-gl=challenges]'),challengeScore=$('[data-gl=challengeScore]');
  const challengeBadge=$('[data-gl=challengeBadge]');
  function renderChallenges(){
    challengeScore.textContent=S.solved.size+' / '+CHALLENGES.length+' solved';
    if(challengeBadge)challengeBadge.textContent=S.solved.size+'/'+CHALLENGES.length;
    challengesBox.innerHTML=CHALLENGES.map(ch=>{
      const solved=S.solved.has(ch.id),active=S.challenge===ch.id;
      return '<article class="gl-challenge'+(solved?' solved':'')+(active?' active':'')+'" data-challenge="'+ch.id+'">'
        +'<header><span class="gl-ch-n">'+(solved?'✓':ch.n)+'</span><div><h4>'+ch.title+'</h4><p>'+ch.objective+'</p></div></header>'
        +'<div class="gl-ch-meta"><span>start <b>'+ch.baseName+'</b></span><span>target <b>'+ch.targetName+'</b></span></div>'
        +'<div class="gl-ch-actions"><button type="button" data-challenge-load="'+ch.id+'">'+(active?'Reload':'Load challenge')+'</button><button type="button" class="primary" data-challenge-verify="'+ch.id+'">Verify</button><button type="button" class="quiet" data-challenge-reset="'+ch.id+'">Reset</button></div>'
        +'<p class="gl-ch-result" data-challenge-result="'+ch.id+'">'+(solved?'Solved — fidelity indistinguishable from target.':'Not solved yet.')+'</p>'
        +'</article>';
    }).join('');
  }
  function loadChallenge(id){
    const ch=CHALLENGES.find(c=>c.id===id);if(!ch)return;
    if(S.mode!==ch.mode)setMode(ch.mode,true);
    S.challenge=id;
    setBase(ch.base(),ch.baseName,'Challenge '+ch.n+' loaded — '+ch.title+'. '+ch.hint);
    renderChallenges();
  }
  function verifyChallenge(id){
    const ch=CHALLENGES.find(c=>c.id===id);if(!ch)return;
    if(S.challenge!==id){loadChallenge(id);setStatus('Challenge '+ch.n+' loaded. Build the gate sequence, then Verify.');return}
    if(S.mode!==ch.mode){setMode(ch.mode,true);setStatus('Switched to the '+(ch.mode===2?'two':'one')+'-qubit workspace — build the sequence, then Verify.');return}
    if(S.busy){const outM=challengesBox.querySelector('[data-challenge-result="'+id+'"]');if(outM){outM.textContent='A gate is still animating — verify in a moment.';outM.className='gl-ch-result'}return}
    clearRotSession(true);
    if(S.measured){const outM=challengesBox.querySelector('[data-challenge-result="'+id+'"]');if(outM){outM.textContent='The state was measured and collapsed — press ⏮ Rewind, then Verify again.';outM.className='gl-ch-result fail'}return}
    const target=ch.target(),f=Q.fidelity(S.state,target);
    const out=challengesBox.querySelector('[data-challenge-result="'+id+'"]');
    if(ch.minOps&&S.ops.length<ch.minOps){out.textContent='Fidelity '+f.toFixed(4)+', but this challenge requires at least '+ch.minOps+' gates — the empty circuit passes trivially.';out.className='gl-ch-result fail';return}
    if(f>=0.999){S.solved.add(id);out.textContent='Solved — |⟨ψ_target|ψ⟩|² = '+f.toFixed(5)+'. '+ch.verifyNote;out.className='gl-ch-result pass';renderChallenges()}
    else{out.textContent='Fidelity '+(100*f).toFixed(2)+'% — not yet. Hint: '+ch.hint;out.className='gl-ch-result fail'}
  }
  function resetChallenge(id){
    const ch=CHALLENGES.find(c=>c.id===id);if(!ch)return;
    if(S.mode!==ch.mode)setMode(ch.mode,true);
    S.challenge=id;setBase(ch.base(),ch.baseName,'Challenge '+ch.n+' reset to '+ch.baseName+'.');
    renderChallenges();
  }

  /* ---------- presets & preparation ---------- */
  const PRESET_NOTES={
    '|0⟩':'|0⟩ — ground state, north pole. Definitely 0 on measurement; |r⃗| = 1 pointing at +z.',
    '|1⟩':'|1⟩ — excited state, south pole. Definitely 1 on measurement; |r⃗| = 1 pointing at −z.',
    '|+⟩':'|+⟩ = (|0⟩+|1⟩)/√2 — equal amplitudes, +x axis. P(0) = P(1) = 50%.',
    '|−⟩':'|−⟩ = (|0⟩−|1⟩)/√2 — same probabilities as |+⟩, relative phase π. −x axis.',
    '|+i⟩':'|+i⟩ = (|0⟩+i|1⟩)/√2 — β carries a +π/2 phase. +y axis; what S|+⟩ produces.',
    '|−i⟩':'|−i⟩ = (|0⟩−i|1⟩)/√2 — β carries a −π/2 phase. −y axis; what S†|+⟩ produces.',
    '|00⟩':'|00⟩ — both wires in |0⟩. Product state; local vectors are pure.',
    '|01⟩':'|01⟩ — q0 in |0⟩, q1 in |1⟩. Product state; correlated bits, no entanglement.',
    '|10⟩':'|10⟩ — q0 in |1⟩, q1 in |0⟩. Product state; anti-correlated bits, no entanglement.',
    '|11⟩':'|11⟩ — both wires in |1⟩. Product state.',
    'Φ⁺':'Φ⁺ = (|00⟩+|11⟩)/√2 — maximally entangled Bell state. Both local vectors collapse to 0 (each wire alone looks maximally mixed).',
    'Φ−':'Φ− = (|00⟩−|11⟩)/√2 — Bell state with a sign on |11⟩; identical probabilities, different correlations.',
    'Ψ⁺':'Ψ⁺ = (|01⟩+|10⟩)/√2 — Bell state, anti-correlated outcomes (always 01 or 10).',
    'Ψ−':'Ψ− = (|01⟩−|10⟩)/√2 — the singlet; invariant under identical rotations of both wires.'
  };
  function presetList(){
    if(S.mode===1)return [['|0⟩',()=>Q.basis(1)],['|1⟩',()=>Q.basis(1,1)],['|+⟩',()=>Q.apply(Q.basis(1),Q.gates.H,0)],['|−⟩',()=>Q.apply(Q.basis(1,1),Q.gates.H,0)],['|+i⟩',()=>Q.pure(Math.PI/2,Math.PI/2)],['|−i⟩',()=>Q.pure(Math.PI/2,3*Math.PI/2)]];
    const phi=(s,t)=>{let v=Q.controlled(Q.apply(Q.basis(2),Q.gates.H,0),0,1);if(s===1)v=Q.apply(v,Q.gates.X,1);if(t===1)v=Q.apply(v,Q.gates.Z,0);return v};
    return [['|00⟩',()=>Q.basis(2,0)],['|01⟩',()=>Q.basis(2,1)],['|10⟩',()=>Q.basis(2,2)],['|11⟩',()=>Q.basis(2,3)],['Φ⁺',()=>phi(0,0)],['Φ−',()=>phi(0,1)],['Ψ⁺',()=>phi(1,0)],['Ψ−',()=>phi(1,1)]];
  }
  function renderPresets(){
    presetsBox.innerHTML=presetList().map(([name])=>'<button type="button" class="gl-preset" data-preset="'+name+'">'+name+'</button>').join('');
    $('[data-gl=wirePick]').hidden=S.mode!==2;
    $('[data-gl=twoQubitBox]').hidden=S.mode!==2;
    $('[data-gl=prepWrap]').hidden=S.mode!==1;
    $('[data-gl=localbar]').hidden=S.mode!==2;
    const single=$('[data-gl=singleGates]');single.innerHTML=SINGLES.map(g=>gateButton(g)).join('');
    const two=$('[data-gl=twoGates]');two.innerHTML=['CNOT','CZ','SWAP'].map(g=>gateButton(g)).join('');
  }
  const gateButton=g=>{const info=GATE_INFO[g];return '<button type="button" class="gl-gate'+(info.advanced?' gl-gate-adv':'')+'" data-gate="'+g+'" draggable="true" title="'+info.name+' — '+info.sub+'"><span class="gl-gate-sym">'+info.symbol+'</span><span class="gl-gate-name">'+g+'</span></button>'};
  function setBase(vec,name,message){
    if(S.busy){setStatus('A gate is still animating — try again in a moment.');return}
    clearRotSession(false);
    S.base=deepCopy(vec);S.baseName=name;S.ops=[];S.cursor=0;S.state=deepCopy(vec);S.counts=null;S.measured=false;S.lastOp=null;
    renderAll();if(message)setStatus(message);
  }
  function setMode(mode,skipRender){
    if(S.busy){setStatus('A gate is still animating — try again in a moment.');return}
    if(S.mode===mode)return;
    S.mode=mode;S.localQubit=0;S.challenge=null;
    host.querySelectorAll('[data-mode]').forEach(b=>{const on=Number(b.dataset.mode)===mode;b.classList.toggle('active',on);b.setAttribute('aria-selected',String(on))});
    setBase2(Q.basis(mode),mode===1?'|0⟩':'|00⟩');
    if(viewer)viewer.setLockDrag(mode===2);
    if(!skipRender)setStatus(mode===2?'Two-qubit workspace — CNOT is available. The sphere shows the reduced local state of the selected wire.':'Single-qubit workspace.');
  }
  function setBase2(vec,name){clearRotSession(false);S.base=deepCopy(vec);S.baseName=name;S.ops=[];S.cursor=0;S.state=deepCopy(vec);S.counts=null;S.measured=false;S.lastOp=null;renderPresets();renderAll()}

  /* ---------- 2D fallback ---------- */
  function draw2D(){
    const p=S.mode===1?Q.bloch(S.state):Q.reducedBloch(S.state,S.localQubit);
    const len=Math.hypot(p.x,p.y,p.z),R=78,cx=150,cy=128;
    const scale=Math.min(1,len)/1;
    const edx=cx+p.x*R*scale,edy=cy-p.z*R*scale;
    twoD.innerHTML='<svg class="q4-bloch gl-2d-svg" viewBox="0 0 300 256" role="img" aria-label="Bloch sphere projection, x '+p.x.toFixed(2)+', y '+p.y.toFixed(2)+', z '+p.z.toFixed(2)+'">'
      +'<circle cx="'+cx+'" cy="'+cy+'" r="'+R+'" fill="none" stroke="currentColor" opacity=".55"/>'
      +'<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+R+'" ry="'+(R*0.32)+'" fill="none" stroke="currentColor" opacity=".35"/>'
      +'<line x1="'+cx+'" y1="'+(cy-R-12)+'" x2="'+cx+'" y2="'+(cy+R+12)+'" stroke="currentColor" opacity=".4"/>'
      +'<line x1="'+(cx-R-12)+'" y1="'+cy+'" x2="'+(cx+R+12)+'" y2="'+cy+'" stroke="currentColor" opacity=".3"/>'
      +'<line x1="'+cx+'" y1="'+cy+'" x2="'+edx+'" y2="'+edy+'" stroke="#e0a866" stroke-width="3"/>'
      +'<circle cx="'+edx+'" cy="'+edy+'" r="6" fill="#e8b56a"/>'
      +'<text x="'+(cx-11)+'" y="'+(cy-R-16)+'" fill="currentColor">|0⟩</text>'
      +'<text x="'+(cx-11)+'" y="'+(cy+R+28)+'" fill="currentColor">|1⟩</text>'
      +'<text x="'+(cx+R+16)+'" y="'+(cy+4)+'" fill="currentColor">x</text>'
      +'<text x="'+(cx-6)+'" y="14" fill="currentColor" opacity=".75">z</text>'
      +'</svg><p class="gl-fine gl-2d-note">Front hemisphere projection — 3D is unavailable in this browser. Length of the vector: '+len.toFixed(3)+'.</p>';
  }

  /* ---------- sphere orchestration ---------- */
  let viewer=null;
  async function openViewer(){
    try{
      await window.XLabWorkspace.load3D();
      await window.XLabWorkspace.script('src/ch4/gate-3d.js');
      if(dead)return;
      viewer=window.Gate3D.mountBloch(sceneEl,{
        onPick:(theta,phi)=>{ // drag/click on the sphere prepares a pure state
          if(S.busy)return;
          clearRotSession(false);
          const v=Q.pure(theta,phi,0);
          S.base=deepCopy(v);S.baseName='θ '+theta.toFixed(2)+' · φ '+phi.toFixed(2);
          S.ops=[];S.cursor=0;S.state=deepCopy(v);S.counts=null;S.measured=false;S.lastOp=null;
          updateDynamic();renderGateDetail();updateMathPanel();dismissHint();
        },
        onHover:t=>{hintEl.textContent=t},
        onLost:()=>{show2D()},
        onDragEnd:()=>{setStatus('State prepared on the sphere: θ, φ are exact engine inputs to |ψ⟩ = cos(θ/2)|0⟩ + e^{iφ}sin(θ/2)|1⟩.')}
      });
      viewer.setLockDrag(S.mode===2);
      updateSphere();
    }catch(e){show2D()}
  }
  function show2D(){sceneEl.hidden=true;twoD.hidden=false;hintEl.textContent='WebGL unavailable — the 2D projection remains fully functional';draw2D()}
  function dismissHint(){hintEl.classList.add('gl-hint-gone')}
  function updateSphere(){
    const p=S.mode===1?Q.bloch(S.state):Q.reducedBloch(S.state,S.localQubit);
    if(viewer)viewer.update(p,S.mode===2?Q.reducedBloch(S.state,1-S.localQubit):null);
    else if(!twoD.hidden)draw2D();
  }
  function updateLight(){updateSphere();updateReadout()}
  function updateDynamic(){updateSphere();updateReadout();renderHistogram();renderHistory();$('[data-gl=circuit]').innerHTML=circuitSVG()}
  function renderAll(){updateDynamic();renderGateDetail();updateMathPanel();renderChallenges()}

  /* ---------- measurement actions ---------- */
  const wiresAll=()=>S.mode===1?[0]:[0,1];
  function measureOnce(){
    if(S.busy){setStatus('A gate is still animating — measure in a moment.');return}
    clearRotSession(true);
    if(S.measured)return;
    const m=Q.measure(S.state,wiresAll());
    S.state=m.state;S.measured=true;S.counts=null;
    renderAll();
    setStatus('Measured |'+outcomeLabel(m.outcome,S.mode)+'⟩ (Born probability '+(100*m.probability).toFixed(1)+'%). The state collapsed to |'+outcomeLabel(m.outcome,S.mode)+'⟩. Reset / Reinitialise to run again.');
  }
  function sampleShots(n){
    if(S.busy){setStatus('A gate is still animating — sample in a moment.');return}
    clearRotSession(true);
    const counts=Q.shots(S.state,n);
    S.counts={counts,n};
    renderHistogram();
    setStatus(n+' independent preparation(s) sampled from the current state (Born rule).');
  }

  /* ---------- execution actions ---------- */
  async function runCircuit(){
    if(S.busy||!S.ops.length){if(!S.ops.length)setStatus('The circuit is empty — add gates first.');return}
    if(S.measured){setStatus('The state was measured — rewind to replay coherently.');return}
    S.busy=true;wrap.classList.add('gl-busy');
    clearRotSession(false);
    S.cursor=0;S.state=deepCopy(S.base);S.counts=null;S.measured=false;S.lastOp=null;
    for(let i=0;i<S.ops.length;i++){
      if(dead)break;
      const op=S.ops[i];
      S.lastOp=snapshotOp(op,i);S.cursor=i;updateDynamic();updateMathPanel();
      const before=deepCopy(S.state),info=rotationInfo(op);
      if(info&&!reduceMotion){
        await animateRotation(before,info,op);
      }else{
        S.state=invokeOp(before,op);updateDynamic();pulseCircuit();
        if(!reduceMotion)await new Promise(r=>setTimeout(r,140));
      }
      S.cursor=i+1;updateDynamic();
    }
    S.busy=false;wrap.classList.remove('gl-busy');
    S.lastOp=snapshotOp(S.ops[S.ops.length-1],S.ops.length-1);
    renderAll();
    setStatus('Circuit executed — '+S.ops.length+' gate(s) applied from '+S.baseName+'.');
  }
  function stepNext(){
    if(S.busy)return;
    if(S.measured){setStatus('The state was measured and collapsed — rewind first.');return}
    if(S.cursor>=S.ops.length){setStatus('Already at the end. ⏮ Rewind to step through again.');return}
    clearRotSession(true);
    const i=S.cursor,op=S.ops[i],before=stateAt(i);S.cursor=i+1;S.counts=null;S.measured=false;
    S.lastOp=snapshotOp(op,i);
    const info=rotationInfo(op);
    if(reduceMotion||!info){S.state=invokeOp(before,op);updateDynamic();pulseCircuit();return}
    S.busy=true;
    animateRotation(before,info,op).then(()=>{S.busy=false;updateDynamic();updateMathPanel()});
  }
  function stepBack(){if(S.busy)return;if(S.cursor===0){setStatus('Already at the initial state.');return}applyOpsQuiet(S.cursor-1);setStatus('Stepped back to step '+S.cursor+'.')}

  /* ---------- events ---------- */
  const on=(el,ev,fn,opts)=>{el.addEventListener(ev,fn,opts);cleanups.push(()=>el.removeEventListener(ev,fn,opts))};
  // mode switch
  host.querySelectorAll('[data-mode]').forEach(b=>on(b,'click',()=>setMode(Number(b.dataset.mode))));
  // fullscreen
  const fsBtn=$('[data-gl=fullscreen]');
  on(fsBtn,'click',()=>{
    if(document.fullscreenElement){document.exitFullscreen().catch(()=>{});return}
    if(wrap.requestFullscreen)wrap.requestFullscreen().catch(()=>setStatus('Fullscreen is not available on this device.'));
    else setStatus('Fullscreen is not available on this device.');
  });
  // drawers: Math derivation + challenges live behind toggles, never in page scroll
  const mathDrawer=$('[data-gl=mathDrawer]'),challengeDrawer=$('[data-gl=challengeDrawer]'),backdrop=$('[data-gl=backdrop]');
  const setDrawer=(d,openIt)=>{d.classList.toggle('open',openIt);d.setAttribute('aria-hidden',String(!openIt));const t=d===mathDrawer?$('[data-gl=mathToggle]'):$('[data-gl=challengeToggle]');if(t)t.setAttribute('aria-expanded',String(openIt))};
  const closeDrawers=()=>{setDrawer(mathDrawer,false);setDrawer(challengeDrawer,false);backdrop.hidden=true;backdrop.classList.remove('open')};
  const raf=typeof requestAnimationFrame==='function'?requestAnimationFrame:fn=>setTimeout(fn,16);
  const openDrawer=d=>{const other=d===mathDrawer?challengeDrawer:mathDrawer;setDrawer(other,false);setDrawer(d,true);backdrop.hidden=false;raf(()=>backdrop.classList.add('open'))};
  on($('[data-gl=mathToggle]'),'click',()=>mathDrawer.classList.contains('open')?closeDrawers():openDrawer(mathDrawer));
  on($('[data-gl=challengeToggle]'),'click',()=>challengeDrawer.classList.contains('open')?closeDrawers():openDrawer(challengeDrawer));
  on($('[data-gl=mathClose]'),'click',closeDrawers);
  on($('[data-gl=challengeClose]'),'click',closeDrawers);
  on(backdrop,'click',closeDrawers);
  on(document,'keydown',e=>{if(e.key==='Escape')closeDrawers()});

  // camera toolbar
  host.querySelectorAll('[data-camera]').forEach(b=>on(b,'click',()=>{
    if(!viewer)return;const v=b.dataset.camera;
    if(v==='in'||v==='out')viewer.engine.zoom(v==='in'?.78:1.28);else viewer.preset(v);
  }));
  // presets (delegated)
  on(presetsBox,'click',e=>{
    const b=e.target.closest('[data-preset]');if(!b)return;
    const item=presetList().find(([name])=>name===b.dataset.preset);if(!item)return;
    setBase(item[1](),b.dataset.preset,(PRESET_NOTES[b.dataset.preset]||('Initialised to '+b.dataset.preset))+' Circuit reset.');
  });
  // preparation sliders
  const prepTheta=$('[data-prep=theta]'),prepPhi=$('[data-prep=phi]');
  const prepOut={theta:$('[data-out=theta]'),phi:$('[data-out=phi]')};
  [prepTheta,prepPhi].forEach(el=>on(el,'input',()=>{prepOut.theta.textContent=prepTheta.value+'°';prepOut.phi.textContent=prepPhi.value+'°'}));
  on($('[data-gl=prepare]'),'click',()=>{const th=Number(prepTheta.value)*Math.PI/180,ph=Number(prepPhi.value)*Math.PI/180;setBase(Q.pure(th,ph,0),'θ '+prepTheta.value+'° · φ '+prepPhi.value+'°','Prepared the pure state with θ = '+prepTheta.value+'°, φ = '+prepPhi.value+'°.')});
  // gate palette: click applies, hover previews matrix
  const gateClick=e=>{const b=e.target.closest('[data-gate]');if(!b)return;applyFromPalette(b.dataset.gate)};
  const gateHover=e=>{const b=e.target.closest('[data-gate]');if(b)selectGate(b.dataset.gate)};
  on(host.querySelector('.gl-library'),'click',gateClick);
  on(host.querySelector('.gl-library'),'mouseover',gateHover);
  on(host.querySelector('.gl-library'),'focusin',gateHover);
  // drag from palette to circuit
  on(host.querySelector('.gl-library'),'dragstart',e=>{const b=e.target.closest('[data-gate]');if(!b)return;e.dataTransfer.setData('text/gate',b.dataset.gate);e.dataTransfer.effectAllowed='copy'});
  on(circuitBox,'dragover',e=>{e.preventDefault();e.dataTransfer.dropEffect='copy';circuitBox.classList.add('gl-drop')});
  on(circuitBox,'dragleave',()=>circuitBox.classList.remove('gl-drop'));
  on(circuitBox,'drop',e=>{e.preventDefault();circuitBox.classList.remove('gl-drop');const g=e.dataTransfer.getData('text/gate');if(g&&GATE_INFO[g])applyFromPalette(g)});
  // rotation controls
  const rotAxisButtons=host.querySelectorAll('[data-rot]');
  let rotAxis='Ry';
  function refreshAngleUI(){angleRad.textContent='= '+(S.angleDeg*Math.PI/180).toFixed(4)+' rad';rotNameEl.textContent=rotAxis+'('+S.angleDeg+'°)';angleSlider.value=S.angleDeg;angleNumber.value=S.angleDeg;if(ROTATIONS.includes(S.selectedGate))renderGateDetail()}
  rotAxisButtons.forEach(b=>on(b,'click',()=>{rotAxis=b.dataset.rot;rotAxisButtons.forEach(o=>o.classList.toggle('active',o===b));clearRotSession(true);refreshAngleUI();previewRotation();setStatus(b.dataset.rot+'('+S.angleDeg+'°) previewing — press Apply to commit it as a gate.')}));
  on(angleSlider,'input',()=>{S.angleDeg=Number(angleSlider.value);refreshAngleUI();previewRotation()});
  on(angleNumber,'input',()=>{const v=Number(angleNumber.value);if(!Number.isFinite(v))return;S.angleDeg=CLAMP(v,0,360);refreshAngleUI();previewRotation()});
  on($('[data-gl=applyRotation]'),'click',()=>applyFromPalette(rotAxis));
  // wire pickers
  host.querySelectorAll('[data-wire]').forEach(b=>on(b,'click',()=>{S.wire=Number(b.dataset.wire);host.querySelectorAll('[data-wire]').forEach(o=>o.classList.toggle('active',o===b));clearRotSession(true);refreshAngleUI();previewRotation();setStatus('Single-qubit gates now act on q'+S.wire+'.')}));
  const controlSel=$('[data-gl=control]'),targetSel=$('[data-gl=target]');
  on(controlSel,'change',()=>{S.control=Number(controlSel.value)});
  on(targetSel,'change',()=>{S.target=Number(targetSel.value)});
  on($('[data-gl=swapWires]'),'click',()=>{const c=controlSel.value;controlSel.value=targetSel.value;targetSel.value=c;S.control=Number(controlSel.value);S.target=Number(targetSel.value);setStatus('Control q'+S.control+' · target q'+S.target+'.')});
  // local Bloch qubit toggle
  host.querySelectorAll('[data-local]').forEach(b=>on(b,'click',()=>{S.localQubit=Number(b.dataset.local);host.querySelectorAll('[data-local]').forEach(o=>o.classList.toggle('active',o===b));updateSphere();updateReadout()}));
  // execution controls
  host.querySelectorAll('[data-exec]').forEach(b=>on(b,'click',()=>{
    const a=b.dataset.exec;
    if(a==='rewind'){applyOpsQuiet(0);setStatus('Rewound to the initial state '+S.baseName+'.')}
    else if(a==='back')stepBack();else if(a==='next')stepNext();else if(a==='run')runCircuit();
    else if(a==='undo')undoOp();else if(a==='clear')clearCircuit();
  }));
  // measurement controls
  host.querySelectorAll('[data-shots]').forEach(b=>on(b,'click',()=>sampleShots(Number(b.dataset.shots))));
  on($('[data-gl=collapse]'),'click',measureOnce);
  on($('[data-gl=reinit]'),'click',()=>{applyOpsQuiet(S.ops.length);setStatus('Reinitialised — the collapse is undone by re-simulation; you are at the end of the circuit.')});
  // history delegation
  on(historyBox,'click',e=>{
    const rw=e.target.closest('[data-hist]');if(rw){rewindTo(Number(rw.dataset.hist));return}
    const rm=e.target.closest('[data-remove]');if(rm){removeAt(Number(rm.dataset.remove));return}
    const mv=e.target.closest('[data-move]');if(mv){moveAt(Number(mv.dataset.index),Number(mv.dataset.move))}
  });
  // challenges delegation
  on(challengesBox,'click',e=>{
    const ld=e.target.closest('[data-challenge-load]');if(ld){loadChallenge(ld.dataset.challengeLoad);return}
    const vf=e.target.closest('[data-challenge-verify]');if(vf){verifyChallenge(vf.dataset.challengeVerify);return}
    const rs=e.target.closest('[data-challenge-reset]');if(rs){resetChallenge(rs.dataset.challengeReset)}
  });

  /* ---------- palette apply ---------- */
  function applyFromPalette(name){
    if(S.busy)return;
    if(S.measured){setStatus('The state was measured and collapsed. Press ⏮ Rewind or Reinitialise to continue the coherent evolution.');return}
    const g=GATE_INFO[name];if(!g)return;
    if((name==='CNOT'||name==='CZ')){
      if(S.mode!==2){setStatus('CNOT and CZ need two qubits — switch to the 2-qubit workspace.');return}
      if(S.control===S.target){setStatus('Control and target must be different wires.');return}
    }
    if(name==='SWAP'&&S.mode!==2){setStatus('SWAP needs two qubits.');return}
    selectGate(name);
    const adopt=!!rotSession&&!!GATE_INFO[name].rot;
    clearRotSession(!adopt); // adopt keeps the visual state; otherwise restore the circuit-derived state
    let op;
    if(name==='CNOT'||name==='CZ')op={name,control:S.control,target:S.target};
    else if(name==='SWAP')op={name:'SWAP'};
    else if(g.rot)op={name,angle:S.angleDeg*Math.PI/180,q:S.mode===2?S.wire:0};
    else op={name,q:S.mode===2?S.wire:0};
    appendOp(op,!adopt);
    dismissHint();
    setStatus(opLabel(op)+' applied — the sphere, amplitudes and history all follow the same engine state.');
  }

  /* ---------- boot ---------- */
  // fit the console exactly into the remaining viewport — the page never scrolls
  const fitConsole=()=>{
    if(dead)return;
    if(document.fullscreenElement===wrap){wrap.style.height='100dvh';return}
    const top=wrap.getBoundingClientRect().top;
    wrap.style.height=Math.max(520,Math.floor(window.innerHeight-top-10))+'px';
  };
  on(window,'resize',fitConsole);
  on(document,'fullscreenchange',fitConsole);
  fitConsole();

  renderPresets();
  renderGateDetail();
  selectGate('H');
  refreshAngleUI();
  renderAll();
  openViewer();
  try{if(window.XLabWorkspace&&window.XLabWorkspace.math)window.XLabWorkspace.math(host)}catch(e){/* KaTeX is decorative */}
  setStatus('Ready. Pick a preset or drag the amber endpoint; click any gate to apply it.');

  return {destroy(){dead=true;animToken++;if(animFrame)cancelAnimationFrame(animFrame);if(viewer){viewer.destroy();viewer=null}cleanups.forEach(f=>f())}};
}
window.QuantumGateLab={create};
})();
