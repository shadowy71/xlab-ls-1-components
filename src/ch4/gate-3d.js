/* Model-linked 3D Bloch sphere · Unit IV gate laboratory.
   Physics coordinates (x, y, z) map to scene coordinates (x, z, −y).
   The engine renders on demand; the owning lab drives animation frames via update(). */
(function(){
'use strict';
const UP = () => new (window.THREE.Vector3)(0,1,0);
function mountBloch(host, options){
  const T=window.THREE;
  const onPick=options.onPick||function(){}, onHover=options.onHover||function(){}, onLost=options.onLost||function(){}, onDragEnd=options.onDragEnd||function(){};
  const E=window.XLab3D.mount(host,{label:'Interactive three-dimensional Bloch sphere. Drag to orbit, scroll to zoom, drag the amber endpoint to prepare a state.',onContextLost:onLost});
  const scene=E.scene;
  const R=1.5;
  // ---------- environment ----------
  const sphereMat=new T.MeshPhongMaterial({color:0x3f6a86,transparent:true,opacity:0.30,shininess:16,specular:0x18303f,emissive:0x060d14,side:T.DoubleSide,depthWrite:false});
  const shell=new T.Mesh(new T.SphereGeometry(R,64,44),sphereMat); scene.add(shell);
  // equatorial plane disc
  const disc=new T.Mesh(new T.CircleGeometry(R*0.995,72),new T.MeshBasicMaterial({color:0x3d6a86,transparent:true,opacity:0.10,side:T.DoubleSide,depthWrite:false}));
  disc.rotation.x=-Math.PI/2; scene.add(disc);
  // ---------- coordinate lines ----------
  const latMat=new T.LineBasicMaterial({color:0x5f8296,transparent:true,opacity:0.55});
  const lonMat=new T.LineBasicMaterial({color:0x527083,transparent:true,opacity:0.42});
  const equatorMat=new T.LineBasicMaterial({color:0x8fd8e8,transparent:true,opacity:0.75});
  const axisMat=new T.LineBasicMaterial({color:0xa8c8d4,transparent:true,opacity:0.85});
  function line(points,material){const o=new T.Line(new T.BufferGeometry().setFromPoints(points),material||latMat);scene.add(o);return o}
  function circle(fn,material){const pts=[];for(let i=0;i<=128;i++)pts.push(fn(i*Math.PI*2/128));return line(pts,material)}
  [-Math.PI/3,-Math.PI/6,0,Math.PI/6,Math.PI/3].forEach(lat=>{
    circle(a=>new T.Vector3(R*Math.cos(lat)*Math.cos(a),R*Math.sin(lat),R*Math.cos(lat)*Math.sin(a)),lat===0?equatorMat:latMat);
  });
  for(let i=0;i<6;i++){const az=i*Math.PI/6;circle(t=>new T.Vector3(R*Math.cos(t)*Math.cos(az),R*Math.sin(t),R*Math.cos(t)*Math.sin(az)),lonMat)}
  // axes
  [['x',new T.Vector3(2.02,0,0)],['y',new T.Vector3(0,0,-2.02)],['z',new T.Vector3(0,2.02,0)]].forEach(([,p])=>line([p.clone().multiplyScalar(-1),p],axisMat));
  // ---------- labels ----------
  const labels=[];
  function label(text,pos,accent){
    const canvas=document.createElement('canvas');canvas.width=256;canvas.height=96;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle=accent?'rgba(46,36,16,.82)':'rgba(13,22,33,.80)';
    const w=Math.min(236,30+ctx.measureText(text).width+70);
    ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect((256-w)/2,14,w,64,10);else ctx.rect((256-w)/2,14,w,64);
    ctx.fill();
    ctx.strokeStyle=accent?'rgba(226,168,104,.65)':'rgba(140,190,212,.35)';ctx.lineWidth=2;ctx.stroke();
    ctx.font='bold 37px Inter,system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle=accent?'#f3cd9a':'#cfe4ec';ctx.fillText(text,128,47);
    const tex=new T.CanvasTexture(canvas);tex.anisotropy=4;
    const sprite=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthTest:false}));
    sprite.position.copy(pos);sprite.scale.set(.78,.29,1);sprite.userData.label=text;scene.add(sprite);labels.push(sprite);return sprite;
  }
  label('|0⟩',new T.Vector3(0,1.98,0),true); label('|1⟩',new T.Vector3(0,-1.98,0));
  label('|+⟩',new T.Vector3(2.0,0,0)); label('|−⟩',new T.Vector3(-2.0,0,0));
  label('|+i⟩',new T.Vector3(0,0,-2.0)); label('|−i⟩',new T.Vector3(0,0,2.0));
  label('x',new T.Vector3(2.32,0,0)); label('y',new T.Vector3(0,0,-2.32)); label('z',new T.Vector3(0,2.32,0));
  // reference-state marker dots
  const markerMat=new T.MeshBasicMaterial({color:0x9fc6d4,transparent:true,opacity:0.9});
  const poleMat=new T.MeshBasicMaterial({color:0xe2a868});
  // equatorial reference markers at physical (±x, ±y) → scene coords
  [[R,0,0],[-R,0,0],[0,0,-R],[0,0,R]].forEach(p=>{const d=new T.Mesh(new T.SphereGeometry(.045,12,10),markerMat);d.position.set(p[0],p[1],p[2]);scene.add(d)});
  const poleN=new T.Mesh(new T.SphereGeometry(.062,14,12),poleMat);poleN.position.set(0,R,0);scene.add(poleN);
  const poleS=new T.Mesh(new T.SphereGeometry(.062,14,12),markerMat);poleS.position.set(0,-R,0);scene.add(poleS);
  // ---------- state vector arrow ----------
  const arrow=new T.Group();
  const shaftMat=new T.MeshPhongMaterial({color:0xe0a866,emissive:0x2b1c07,shininess:32,specular:0x6b4a1e});
  const shaftGeo=new T.CylinderGeometry(.032,.032,1,14);shaftGeo.translate(0,.5,0);
  const shaft=new T.Mesh(shaftGeo,shaftMat);arrow.add(shaft);
  const coneGeo=new T.ConeGeometry(.088,.24,20);
  const cone=new T.Mesh(coneGeo,new T.MeshPhongMaterial({color:0xecc37f,emissive:0x33210a,shininess:40,specular:0x7a5426}));arrow.add(cone);
  const endDot=new T.Mesh(new T.SphereGeometry(.082,20,16),new T.MeshBasicMaterial({color:0xf6cf92}));arrow.add(endDot);
  const hitProxy=new T.Mesh(new T.SphereGeometry(.3,10,8),new T.MeshBasicMaterial({visible:false}));arrow.add(hitProxy);
  scene.add(arrow);
  // mixed-state indicator (arrow collapses to a dot at the centre for maximally mixed states)
  const coreDot=new T.Mesh(new T.SphereGeometry(.09,16,12),new T.MeshBasicMaterial({color:0xaeb9c6}));coreDot.visible=false;scene.add(coreDot);
  // secondary (violet) reduced-state arrow for the *other* wire in two-qubit mode
  const shaft2Geo=new T.CylinderGeometry(.026,.026,1,12);shaft2Geo.translate(0,.5,0);
  const shaft2=new T.Mesh(shaft2Geo,new T.MeshPhongMaterial({color:0xa78bfa,emissive:0x1d1433,shininess:26,specular:0x4a3a6b}));
  const cone2=new T.Mesh(new T.ConeGeometry(.075,.2,16),new T.MeshPhongMaterial({color:0xc4b5fd,emissive:0x241a3d,shininess:32,specular:0x5a4a80}));
  const end2=new T.Mesh(new T.SphereGeometry(.07,16,12),new T.MeshBasicMaterial({color:0xd8d0ff}));
  const arrow2=new T.Group();arrow2.add(shaft2,cone2,end2);arrow2.visible=false;scene.add(arrow2);
  const core2=new T.Mesh(new T.SphereGeometry(.075,14,10),new T.MeshBasicMaterial({color:0x8d87b8}));core2.visible=false;scene.add(core2);

  // ---------- guides: θ arc, φ arc, drop projection ----------
  const thetaMat=new T.LineBasicMaterial({color:0xe0a866,transparent:true,opacity:0.9});
  const phiMat=new T.LineBasicMaterial({color:0x70cedd,transparent:true,opacity:0.9});
  const dropMat=new T.LineDashedMaterial({color:0x70cedd,dashSize:.07,gapSize:.06,transparent:true,opacity:0.6});
  const thetaLine=line([],thetaMat),phiLine=line([],phiMat);
  const dropLine=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),dropMat);scene.add(dropLine);
  const projDot=new T.Mesh(new T.SphereGeometry(.035,10,8),new T.MeshBasicMaterial({color:0x70cedd,transparent:true,opacity:.85}));scene.add(projDot);
  function setLine(obj,points){obj.geometry.dispose();obj.geometry=new T.BufferGeometry().setFromPoints(points)}
  const UPV=new T.Vector3(0,1,0);
  const UPV2=new T.Vector3(0,1,0);
  function update(state,secondary){
    // state: {x,y,z} physics coords; length<=1 (mixed states lie inside the sphere)
    // secondary: optional second reduced vector (other wire), drawn in violet
    const p=state||{x:0,y:0,z:1};
    const len=Math.hypot(p.x,p.y,p.z);
    const l=Math.min(1,Math.max(0,len));
    const dir=l>1e-6?new T.Vector3(p.x/l,p.z/l,-p.y/l).normalize():new T.Vector3(0,1,0);
    arrow.visible=l>0.02;coreDot.visible=l<=0.02;
    arrow.quaternion.setFromUnitVectors(UPV,dir);
    const L=Math.max(0.02,l*R);
    shaft.scale.y=Math.max(0.001,L-0.24);
    cone.position.y=L-0.12;
    endDot.position.y=L;
    hitProxy.position.y=L;
    if(secondary&&Number.isFinite(secondary.x)){
      const sl=Math.hypot(secondary.x,secondary.y,secondary.z),l2=Math.min(1,Math.max(0,sl));
      const dir2=l2>1e-6?new T.Vector3(secondary.x/l2,secondary.z/l2,-secondary.y/l2).normalize():new T.Vector3(0,1,0);
      const L2=Math.max(0.02,l2*R);
      arrow2.visible=l2>0.02;core2.visible=l2<=0.02;
      arrow2.quaternion.setFromUnitVectors(UPV2,dir2);
      shaft2.scale.y=Math.max(0.001,L2-0.2);cone2.position.y=L2-0.1;end2.position.y=L2;
    }else{arrow2.visible=false;core2.visible=false}
    projDot.visible=arrow.visible;dropLine.visible=arrow.visible;
    const tip=dir.clone().multiplyScalar(L);
    setLine(dropLine,[tip,new T.Vector3(tip.x,0,tip.z)]);dropLine.computeLineDistances();
    projDot.position.set(tip.x,0,tip.z);
    // θ and φ guides (standard polar angle from +z, azimuth from +x)
    const theta=Math.acos(Math.max(-1,Math.min(1,l>1e-6?p.z/l:1)));
    const phi=Math.atan2(p.y,p.x);
    const tp=[],pp=[];
    if(theta>0.08&&l>1e-6){for(let i=0;i<=40;i++){const t=theta*i/40;tp.push(new T.Vector3(.46*Math.sin(t)*Math.cos(phi),.46*Math.cos(t),-.46*Math.sin(t)*Math.sin(phi)))}}
    if(Math.abs(phi)>0.08&&l>1e-6&&theta>0.08){for(let i=0;i<=40;i++){const f=phi*i/40;pp.push(new T.Vector3(.68*Math.cos(f),0,-.68*Math.sin(f)))}}
    setLine(thetaLine,tp.length?tp:[new T.Vector3(),new T.Vector3()]);
    setLine(phiLine,pp.length?pp:[new T.Vector3(),new T.Vector3()]);
    host.dataset.bloch=JSON.stringify({x:+p.x.toFixed(9),y:+p.y.toFixed(9),z:+p.z.toFixed(9),length:+l.toFixed(9)});
    E.render();
  }
  // ---------- direct manipulation: drag the endpoint on the sphere surface ----------
  const ray=new T.Raycaster(),ndc=new T.Vector2(),unitSphere=new T.Sphere(new T.Vector3(0,0,0),R);
  let lockDrag=false,dragging=false;
  function setRay(e){const r=E.renderer.domElement.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,E.camera)}
  function surfacePoint(e){
    setRay(e);
    const hit=ray.ray.intersectSphere(unitSphere,new T.Vector3());
    if(hit)return hit;
    const v=new T.Vector3();ray.ray.closestPointToPoint(new T.Vector3(0,0,0),v);
    return v.lengthSq()>1e-10?v.normalize().multiplyScalar(R):new T.Vector3(0,R,0);
  }
  function toAngles(pt){
    // scene (x,y,z) -> physics (x, y, z) = (s.x, -s.z, s.y)
    const px=pt.x,py=-pt.z,pz=pt.y;
    const n=Math.hypot(px,py,pz)||1;
    return {theta:Math.acos(Math.max(-1,Math.min(1,pz/n))),phi:(Math.atan2(py,px)+Math.PI*2)%(Math.PI*2)};
  }
  // Capture phase on the container so we can pre-empt OrbitControls when grabbing the endpoint.
  function onDownCapture(e){
    if(lockDrag)return;
    setRay(e);
    const hit=ray.intersectObject(hitProxy,false);
    if(hit.length){
      dragging=true;E.controls.enabled=false;
      e.stopPropagation();e.preventDefault();
      const {theta,phi}=toAngles(surfacePoint(e));onPick(theta,phi,true);
    }
  }
  function onMove(e){
    if(dragging){const {theta,phi}=toAngles(surfacePoint(e));onPick(theta,phi,true);return}
    if(lockDrag)return;
    setRay(e);const hit=ray.intersectObject(hitProxy,false);
    onHover(hit.length?'Drag the amber endpoint to prepare a state':'Drag to orbit · Scroll to zoom');
  }
  function onUp(){if(!dragging)return;dragging=false;E.controls.enabled=true;onDragEnd()}
  const container=host; // capture on the host, which contains the canvas
  container.addEventListener('pointerdown',onDownCapture,true);
  window.addEventListener('pointermove',onMove);
  window.addEventListener('pointerup',onUp);
  window.addEventListener('pointercancel',onUp);
  // ---------- resize / camera ----------
  const responsive=new ResizeObserver(()=>{E.camera.fov=host.clientWidth<430?46:38;E.camera.updateProjectionMatrix();E.render()});
  responsive.observe(host);
  E.camera.position.set(3.4,2.15,4.5);E.controls.target.set(0,0,0);E.controls.update();E.render();
  E.setAdapter({update,destroy(){
    responsive.disconnect();
    container.removeEventListener('pointerdown',onDownCapture,true);
    window.removeEventListener('pointermove',onMove);
    window.removeEventListener('pointerup',onUp);
    window.removeEventListener('pointercancel',onUp);
  }});
  const api={engine:E,update,
    setLockDrag(v){lockDrag=!!v;container.style.cursor=lockDrag?'default':'';if(lockDrag)onHover('Reduced local state — entangled pairs show mixed local vectors')},
    preset(name){if(name==='front')E.camera.position.set(0,0,6.1);else if(name==='top')E.camera.position.set(0,6.1,0.01);else if(name==='side')E.camera.position.set(6.1,0.35,0);else E.camera.position.set(3.4,2.15,4.5);E.controls.target.set(0,0,0);E.controls.update();E.render()},
    destroy(){E.destroy()}
  };
  return api;
}
window.Gate3D={mountBloch};
})();
