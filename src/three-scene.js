import * as THREE from 'three';

(() => {
  const $ = (id) => document.getElementById(id);
  let renderer, scene, camera, model, frame = 0, raf = 0, spin = null;
  let pointer = null, lastX = 0, lastY = 0, resizeObserver;
  const overlay = $('threeViewer');
  if (!overlay) return;

  const mat = (color, roughness=.72, metalness=0) => new THREE.MeshStandardMaterial({color, roughness, metalness});
  const M = {
    pink:mat('#ef91bd'), pale:mat('#ffe0ed'), white:mat('#fff8fc'), wood:mat('#bd855c'),
    wood2:mat('#8c5b40'), lilac:mat('#a995dc'), blue:mat('#83c9e8'), mint:mat('#8bd6c2'),
    skin:mat('#e5b18d'), hair:mat('#51332d'), dark:mat('#44333f'), gold:mat('#e8b94f'),
    red:mat('#e86c83'), green:mat('#6aaf78'), glass:new THREE.MeshStandardMaterial({color:'#b8e9f4',transparent:true,opacity:.48,roughness:.18})
  };
  function mesh(g,m,x=0,y=0,z=0,parent=model){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
  function box(w,h,d,m,x=0,y=0,z=0){return mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z);}
  function sphere(r,m,x=0,y=0,z=0, sx=1,sy=1,sz=1){const o=mesh(new THREE.SphereGeometry(r,24,16),m,x,y,z);o.scale.set(sx,sy,sz);return o;}
  function cyl(rt,rb,h,m,x=0,y=0,z=0,n=24){return mesh(new THREE.CylinderGeometry(rt,rb,h,n),m,x,y,z);}
  function limb(a,b,r,m){const v=new THREE.Vector3(...a),w=new THREE.Vector3(...b),d=new THREE.Vector3().subVectors(w,v);const o=mesh(new THREE.CylinderGeometry(r,r,d.length(),12),m,...v.clone().add(w).multiplyScalar(.5).toArray());o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o;}
  function person(label){
    const girl=label.includes('دختر'), mother=label.includes('مادر'), father=label.includes('پدر'), baby=label.includes('نوزاد');
    const shirt=girl||mother?M.pink:(father?M.blue:M.lilac);
    box(.48,.62,.27,shirt,0,.92,0);
    sphere(.22,M.skin,0,1.42,0,1,.98,.92);
    sphere(.23,M.hair,0,1.57,-.025,1,.55,.95);
    if(girl||mother){sphere(.095,M.hair,-.22,1.35,0,.7,1.8,.7);sphere(.095,M.hair,.22,1.35,0,.7,1.8,.7);}
    sphere(.025,M.dark,-.075,1.43,.2);sphere(.025,M.dark,.075,1.43,.2);
    sphere(.018,M.red,0,1.34,.215,1,1,.4);
    limb([-.16,.64,0],[-.27,.25,.02],.07,M.skin);limb([.16,.64,0],[.27,.25,.02],.07,M.skin);
    limb([-.12,.62,0],[-.13,.12,0],.075,shirt);limb([.12,.62,0],[.13,.12,0],.075,shirt);
    box(.2,.08,.32,M.white,-.13,.05,.06);box(.2,.08,.32,M.white,.13,.05,.06);
    if(baby){sphere(.08,M.gold,0,1.73,0);}
  }
  function animal(cat){
    const fur=cat?M.gold:mat('#c58b58');
    sphere(.38,fur,0,.48,0,1.3,.8,.8);sphere(.23,fur,.28,.84,.03);
    for(const x of [-.12,.12]){limb([x,.32,0],[x-.02,.06,.02],.055,fur);}
    if(cat){for(const x of [-.13,.13]){const ear=mesh(new THREE.ConeGeometry(.09,.22,4),fur,x,.99,0);ear.rotation.z=x<0?.16:-.16;}}
    else{sphere(.13,mat('#78513b'),.1,.95,-.02,.65,1.25,.55);}
    sphere(.025,M.dark,.2,.87,.21);sphere(.025,M.dark,.36,.87,.21);sphere(.035,M.red,.28,.78,.23);
    const tail=mesh(new THREE.TorusGeometry(.22,.045,8,24,Math.PI*1.25),fur,-.42,.58,-.02);tail.rotation.z=1.2;
  }
  function bed(){box(1.35,.18,.9,M.wood,0,.25,0);box(1.42,.46,.12,M.lilac,0,.48,-.4);box(1.2,.12,.72,M.white,0,.39,.02);box(.42,.12,.26,M.pale,-.38,.49,-.18);box(.42,.12,.26,M.pale,.38,.49,-.18);for(const x of [-.55,.55])for(const z of [-.32,.32])box(.1,.24,.1,M.wood,x,.1,z);}
  function chair(){box(.68,.12,.62,M.pink,0,.55,0);box(.68,.65,.12,M.lilac,0,.9,-.25);for(const x of [-.25,.25])for(const z of [-.22,.22])box(.09,.55,.09,M.wood,x,.28,z);}
  function sofa(){box(1.35,.28,.62,M.pink,0,.4,0);box(1.35,.65,.18,M.lilac,0,.75,-.24);for(const x of [-.58,.58])box(.18,.5,.62,M.pink,x,.61,0);for(const x of [-.35,.35])box(.38,.16,.12,M.pale,x,.62,.16);}
  function table(){box(1.15,.12,.72,M.wood,0,.72,0);for(const x of [-.45,.45])for(const z of [-.25,.25])box(.09,.68,.09,M.wood2,x,.34,z);}
  function cabinet(){box(.9,1.15,.42,M.pale,0,.65,0);box(.42,1.05,.035,M.pink,-.22,.65,.23);box(.42,1.05,.035,M.lilac,.22,.65,.23);sphere(.025,M.gold,-.08,.67,.27);sphere(.025,M.gold,.08,.67,.27);}
  function fridge(){box(.68,1.35,.55,M.white,0,.75,0);box(.025,.92,.025,M.blue,.24,.78,.29);box(.03,.13,.03,M.wood,.22,.83,.3);}
  function lamp(){cyl(.22,.26,.08,M.gold,0,.05,0);cyl(.035,.035,.68,M.wood,0,.42,0);const sh=mesh(new THREE.CylinderGeometry(.12,.34,.38,24,1,true),M.pink,0,.94,0);sh.material.side=THREE.DoubleSide;}
  function plant(){cyl(.23,.18,.3,M.pink,0,.16,0);for(let i=0;i<7;i++){const a=i*Math.PI*2/7;const leaf=sphere(.12,M.green,Math.cos(a)*.16,.55+Math.sin(i*2)*.08,Math.sin(a)*.16,.65,1.8,.45);leaf.rotation.z=-Math.cos(a)*.6;}}
  function book(){for(let i=0;i<3;i++){const o=box(.7,.11,.5,[M.pink,M.blue,M.lilac][i],0,.1+i*.12,0);o.rotation.y=(i-1)*.08;}box(.035,.18,.5,M.gold,-.31,.33,0);}
  function cup(){cyl(.16,.19,.3,M.white,0,.18,0);cyl(.13,.13,.02,M.blue,0,.34,0);const h=mesh(new THREE.TorusGeometry(.12,.035,8,20,Math.PI*1.8),M.white,.2,.2,0);h.rotation.z=Math.PI/2;}
  function salt(){cyl(.14,.17,.38,M.white,0,.2,0);cyl(.15,.15,.07,M.gold,0,.43,0);for(let i=0;i<5;i++)sphere(.012,M.dark,(i-2)*.045,.48,0);}
  function tv(){box(1.1,.68,.1,M.dark,0,.6,0);box(.98,.55,.015,M.blue,0,.62,.06);box(.34,.08,.25,M.wood,0,.18,0);box(.07,.22,.07,M.dark,0,.34,0);}
  function clock(){cyl(.42,.42,.12,M.wood,0,.8,0);cyl(.35,.35,.025,M.white,0,.8,.075);limb([0,.8,.1],[0,1.08,.1],.012,M.dark);limb([0,.8,.105],[.2,.8,.105],.015,M.red);}
  function generic(emoji,label){
    if(/تخت/.test(label)||emoji==='🛏️'||emoji==='🛌')return bed();
    if(/مبل/.test(label)||emoji==='🛋️')return sofa();
    if(/صندلی/.test(label)||emoji==='🪑')return chair();
    if(/میز/.test(label)||emoji==='🪵')return table();
    if(/کمد|کتابخانه|کابینت/.test(label)||emoji==='🗄️')return cabinet();
    if(/یخچال/.test(label)||emoji==='🧊')return fridge();
    if(/چراغ|آباژور/.test(label)||emoji==='💡')return lamp();
    if(/گل|گلدان|گیاه/.test(label)||['🌸','🌷','🌼','🪴','🌹'].includes(emoji))return plant();
    if(/کتاب/.test(label)||['📚','📖'].includes(emoji))return book();
    if(/نمک/.test(label)||emoji==='🧂')return salt();
    if(/لیوان|آبمیوه|شیر/.test(label)||['🥛','🧃'].includes(emoji))return cup();
    if(/تلویزیون/.test(label)||emoji==='📺')return tv();
    if(/ساعت/.test(label)||emoji==='🕰️')return clock();
    if(/پدر|مادر|دختر|پسر|نوزاد/.test(label))return person(label);
    if(/سگ|گربه/.test(label)||['🐱','🐶','🐈'].includes(emoji))return animal(/گربه/.test(label)||emoji!=='🐶');
    if(/خانواده/.test(label)){person('پدر');return;}
    // A real volumetric toy-like object for every remaining catalog entry.
    const color=emoji==='🍓'||emoji==='🍎'?M.red:emoji==='🎈'?M.pink:emoji==='⭐'?M.gold:M.lilac;
    if(emoji==='🎈'){sphere(.36,color,0,.55,0);limb([0,.2,0],[0,-.08,0],.012,M.dark);}
    else if(emoji==='🍳'){cyl(.34,.34,.1,M.dark,0,.28,0);cyl(.27,.27,.08,M.gold,0,.36,0);limb([.3,.36,0],[.75,.36,0],.045,M.wood);}
    else if(emoji==='🧸'||emoji==='🐻'){sphere(.29,color,0,.42,0,1,.9,.8);sphere(.2,color,0,.82,0);sphere(.09,color,-.18,.99,0);sphere(.09,color,.18,.99,0);}
    else {sphere(.3,color,0,.42,0,1,.95,.9);cyl(.13,.18,.18,M.gold,0,.12,0);}
  }
  function build(label,emoji,withBase=true){
    const previous=model;
    model=new THREE.Group();
    generic(emoji,label);
    if(withBase){
      const base=mesh(new THREE.CylinderGeometry(.72,.72,.035,48),mat('#f9dce9',.9),0,-.04,0);
      base.receiveShadow=true;
    }
    const result=model;model=previous;return result;
  }
  let roomRenderer,roomScene,roomCamera,roomCanvas,roomGroups=[],roomSignatures=[];
  function initRoomScene(){
    if(roomRenderer)return;
    const host=$('room');
    roomCanvas=document.createElement('div');roomCanvas.id='threeRoomCanvas';
    host.appendChild(roomCanvas);
    roomScene=new THREE.Scene();
    roomCamera=new THREE.PerspectiveCamera(36,1,.1,100);
    roomCamera.position.set(0,5.8,9.5);roomCamera.lookAt(0,.55,0);
    roomRenderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
    roomRenderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
    roomRenderer.setClearColor(0x000000,0);
    roomRenderer.outputColorSpace=THREE.SRGBColorSpace;
    roomCanvas.appendChild(roomRenderer.domElement);
    roomScene.add(new THREE.HemisphereLight('#ffffff','#c9a9bd',2.4));
    const key=new THREE.DirectionalLight('#ffffff',3.1);key.position.set(2,7,5);roomScene.add(key);
    const fill=new THREE.DirectionalLight('#f5c5e1',1.25);fill.position.set(-5,3,-4);roomScene.add(fill);
    resizeRoom();
  }
  function resizeRoom(){
    if(!roomRenderer)return;
    const w=Math.max(1,roomCanvas.clientWidth),h=Math.max(1,roomCanvas.clientHeight);
    roomRenderer.setSize(w,h,false);roomCamera.aspect=w/h;roomCamera.updateProjectionMatrix();
  }
  function refreshRoom(){
    if(!roomRenderer)return;
    const items=window.__getRoom3DItems?window.__getRoom3DItems():[];
    const signatures=items.map(it=>(it.emoji||'')+'|'+(it.label||''));
    const changed=signatures.length!==roomSignatures.length||signatures.some((v,i)=>v!==roomSignatures[i]);
    if(changed){
      roomGroups.forEach(g=>roomScene.remove(g));roomGroups=[];
      items.forEach(it=>{const g=build(it.label||'',it.emoji||'',false);roomScene.add(g);roomGroups.push(g);});
      roomSignatures=signatures;
    }
    const width=2*9.5*Math.tan(THREE.MathUtils.degToRad(36/2))*roomCamera.aspect;
    items.forEach((it,i)=>{
      const g=roomGroups[i];if(!g)return;
      const scale=Math.max(.22,Math.min(1.7,.62*(it.scale||1)));
      g.position.set(((Number(it.x)||50)/100-.5)*width*.86,0,(.5-(Number(it.y)||50)/100)*3.6);
      g.scale.setScalar(scale);
    });
  }
  function init(){
    if(renderer)return;
    scene=new THREE.Scene();scene.background=new THREE.Color('#fff5fa');
    camera=new THREE.PerspectiveCamera(34,1,.1,100);camera.position.set(3.2,2.4,4.2);camera.lookAt(0,.72,0);
    renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    $('threeCanvas').appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight('#ffffff','#c4a4b9',2.1));
    const key=new THREE.DirectionalLight('#ffffff',3.2);key.position.set(3,5,4);key.castShadow=true;scene.add(key);
    const fill=new THREE.DirectionalLight('#f7c4e0',1.1);fill.position.set(-4,2,-3);scene.add(fill);
    const floor=mesh(new THREE.CircleGeometry(2.4,64),mat('#fbe8f1'),0,-.07,0,scene);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;
    resizeObserver=new ResizeObserver(resize);resizeObserver.observe($('threeCanvas'));resize();
    initRoomScene();refreshRoom();
    animate();
  }
  function resize(){if(renderer){const w=Math.max(1,$('threeCanvas').clientWidth),h=Math.max(1,$('threeCanvas').clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}resizeRoom();refreshRoom();}
  function animate(){raf=requestAnimationFrame(animate);if(model&&spin){const elapsed=performance.now()-spin.start;const t=Math.min(1,elapsed/spin.duration);model.rotation.y=spin.from+Math.PI*2*(1-Math.pow(1-t,3));if(t>=1){spin=null;model.rotation.y=0;}}renderer.render(scene,camera);if(roomRenderer){roomRenderer.render(roomScene,roomCamera);}}
  function open(label,emoji){
    init();if(model)scene.remove(model);
    model=build(label,emoji);scene.add(model);model.rotation.set(0,0,0);spin=null;
    $('threeTitle').textContent='مدل سه‌بعدی: '+label;
    overlay.classList.add('show');overlay.setAttribute('aria-hidden','false');resize();
  }
  $('open3D').addEventListener('click',()=>{
    const el=document.querySelector('#decor .item.selected');
    if(!el){const msg=$('selectedLabel');msg.textContent='ابتدا یک وسیله را انتخاب کن.';return;}
    const label=el.title||'وسیله خانه',emoji=el.textContent.trim()||'';
    open(label,emoji);
  });
  $('rotate360').addEventListener('click',()=>{if(!model)return;spin={start:performance.now(),duration:2600,from:model.rotation.y};});
  $('close3D').addEventListener('click',()=>{overlay.classList.remove('show');overlay.setAttribute('aria-hidden','true');});
  overlay.addEventListener('click',e=>{if(e.target===overlay)$('close3D').click();});
  const canvasHost=$('threeCanvas');
  canvasHost.addEventListener('pointerdown',e=>{pointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;canvasHost.setPointerCapture(pointer);spin=null;});
  canvasHost.addEventListener('pointermove',e=>{if(pointer!==e.pointerId||!model)return;model.rotation.y+=(e.clientX-lastX)*.012;model.rotation.x=Math.max(-.55,Math.min(.55,model.rotation.x+(e.clientY-lastY)*.008));lastX=e.clientX;lastY=e.clientY;});
  const release=()=>{pointer=null;};canvasHost.addEventListener('pointerup',release);canvasHost.addEventListener('pointercancel',release);
  window.__refresh3DRoom=refreshRoom;
  window.addEventListener('resize',resize);
})();
