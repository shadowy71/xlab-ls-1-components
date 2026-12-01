(function(){
'use strict';
// 0 is the flagship Quantum Gates & Bloch Sphere Laboratory; the rest are the
// established Unit IV laboratories (legacy ids reference src/ch4/labs.js).
const topics=[
  ['Gates lab','Quantum Gates & Bloch Sphere Laboratory',{gate:true}],
  ['Mathematics','Quantum Mathematics Workbench',{legacy:0}],
  ['Classical logic','Classical Bits & Logic',{legacy:1}],
  ['Bell states','Bell State Constructor',{legacy:5}],
  ['Interference','Quantum Interference',{legacy:6}],
  ['No-cloning','No-Cloning Theorem',{legacy:7}],
  ['Teleportation','Quantum Teleportation',{legacy:8}],
  ['Qubit hardware','Physical Qubit Architecture Explorer',{legacy:9}]
];
let visible=false,active=0,root=null,instance=null,token=0;
function loadLegacy(){if(!loadLegacy.p)loadLegacy.p=window.XLabWorkspace.script('src/ch4/quantum-engine.js').then(()=>window.XLabWorkspace.script('src/ch4/labs.js')).catch(e=>{loadLegacy.p=null;throw e});return loadLegacy.p}
function loadGateLab(){if(!loadGateLab.p)loadGateLab.p=window.XLabWorkspace.script('src/ch4/quantum-engine.js').then(()=>window.XLabWorkspace.script('src/ch4/gate-lab.js')).catch(e=>{loadGateLab.p=null;throw e});return loadGateLab.p}
function pills(){let bar=document.getElementById('pillBar');bar.innerHTML='';bar.setAttribute('aria-label','Unit IV quantum computing topics');topics.forEach((t,i)=>{let b=document.createElement('button');b.type='button';b.className='pill'+(i===active?' active':'');b.textContent=t[0];b.dataset.topic='q4-'+i;b.setAttribute('role','tab');b.setAttribute('aria-selected',String(i===active));b.setAttribute('aria-controls','ch4-root');b.tabIndex=i===active?0:-1;b.onclick=()=>{open(i);const next=document.querySelectorAll('#pillBar [role=tab]')[i];if(next)next.focus({preventScroll:true})};bar.append(b)})}
function open(i){if(!visible)return;active=i;pills();if(instance)instance.destroy();instance=null;const serial=++token;const topic=topics[i];const subtitle=topic[2].gate?'Interactive quantum computing laboratory · the state vector engine, Bloch sphere, gates, circuit builder and measurement lab are one integrated instrument · q0 is the leftmost, most-significant bit.':'Interactive quantum computing laboratory · q0 is the leftmost, most-significant bit.';root.innerHTML=`<div class="panel-head"><h2>4.${i+1} ${topic[1]}</h2><p>${subtitle}</p></div><div class="q4-content" aria-busy="true">Loading laboratory…</div>`;const show=topic[2].gate?loadGateLab():loadLegacy();show.then(()=>{if(visible&&serial===token){const hostEl=root.querySelector('.q4-content');instance=topic[2].gate?window.QuantumGateLab.create(hostEl):window.QuantumLabs.create(topic[2].legacy,hostEl);hostEl.setAttribute('aria-busy','false')}}).catch(()=>{if(visible&&serial===token)root.querySelector('.q4-content').textContent='Unable to load this laboratory. Reopen Unit IV to retry.'})}
function mount(){visible=true;if(!root||!root.isConnected){root=document.createElement('section');root.id='ch4-root';root.className='panel active q4-panel';root.setAttribute('role','tabpanel');document.getElementById('main').append(root)}root.classList.add('active');open(active)}
function unmount(){visible=false;token++;if(instance)instance.destroy();instance=null;if(root)root.classList.remove('active')}
function handleKeydown(e){if(!e.target.matches('#pillBar [role=tab]'))return;let i=active;if(e.key==='ArrowDown'||e.key==='ArrowRight')i=(i+1)%topics.length;else if(e.key==='ArrowUp'||e.key==='ArrowLeft')i=(i+topics.length-1)%topics.length;else if(e.key==='Home')i=0;else if(e.key==='End')i=topics.length-1;else return;e.preventDefault();open(i);document.querySelectorAll('#pillBar [role=tab]')[i].focus()}
window.Ch4Platform={mount,unmount,handleKeydown,tick(){},switchTopic:open};
})();
