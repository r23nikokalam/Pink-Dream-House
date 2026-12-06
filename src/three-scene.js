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
    const trousers=father?M.dark:(girl||mother?M.pale:M.blue);
    // Compact, proportionate doll anatomy: torso, shoulders, elbows, wrists, hips, knees and shoes.
    const torso=mesh(new THREE.CapsuleGeometry(.235,.34,6,16),shirt,0,.98,0);torso.scale.set(1,.95,.72);
    sphere(.205,M.skin,0,1.56,0,1,.98,.92);
    sphere(.215,M.hair,0,1.69,-.035,1,.55,.95);
    if(girl||mother){
      sphere(.085,M.hair,-.205,1.51,-.015,.8,1.5,.8);
      sphere(.085,M.hair,.205,1.51,-.015,.8,1.5,.8);
    }
    // Eyes and a small smile face the front (+Z).
    sphere(.018,M.dark,-.068,1.57,.185);sphere(.018,M.dark,.068,1.57,.185);
    const smile=mesh(new THREE.TorusGeometry(.045,.008,6,16,Math.PI),M.red,0,1.49,.19);smile.rotation.z=Math.PI;
    const limbSegment=(a,b,r,material)=>{limb(a,b,r,material);sphere(r,material,...a);sphere(r*.92,material,...b);};
    for(const side of [-1,1]){
      const x=side;
      // Sleeves and arms: shoulder -> elbow -> wrist, kept outside the torso silhouette.
      limbSegment([x*.205,1.22,0],[x*.31,.91,.015],.073,shirt);
      limbSegment([x*.31,.91,.015],[x*.34,.68,.055],.052,M.skin);
      sphere(.055,M.skin,x*.34,.64,.06,.9,.8,.7);
      // Legs start beneath the torso and remain separate from the arms.
      limbSegment([x*.105,.69,0],[x*.12,.34,.015],.083,trousers);
      limbSegment([x*.12,.34,.015],[x*.13,.12,.035],.063,trousers);
      // Shoes are short and sit directly under each ankle.
      const shoe=mesh(new THREE.CapsuleGeometry(.065,.105,4,10),M.white,x*.13,.075,.105);
      shoe.rotation.x=Math.PI/2;shoe.rotation.z=side*.08;
    }
    if(baby){
      // A seated baby has a shorter body and tucked legs rather than adult proportions.
      torso.scale.set(.9,.72,.75);torso.position.y=.9;
    }
  }
  function animal(cat){
    const fur=cat?M.gold:mat('#c58b58');
    // Four-legged body is horizontal; head, muzzle, ears and paws share one coherent scale.
    sphere(.31,fur,-.02,.52,0,1.42,.78,.82);
    sphere(.205,fur,.34,.73,.015,1,.95,.9);
    sphere(.105,fur,.49,.66,.16,.9,.72,.65);
    if(cat){
      for(const x of [.22,.46]){
        const ear=mesh(new THREE.ConeGeometry(.075,.19,12),fur,x,.91,.005);
        ear.rotation.z=x<.3?.13:-.13;
      }
    }else{
      for(const x of [.22,.46])sphere(.09,mat('#78513b'),x,.77,-.06,.55,1.35,.55);
    }
    sphere(.018,M.dark,.43,.76,.225);sphere(.018,M.dark,.57,.76,.225);
    sphere(.026,M.red,.5,.68,.245);
    // Four short, weight-bearing legs placed symmetrically under the body.
    for(const x of [-.22,.25])for(const z of [-.13,.16]){
      limb([x,.43,z],[x,.13,z+.015],.052,fur);
      sphere(.058,fur,x,.105,z+.025,1,.65,1.2);
    }
    // Tail emerges from the rear and is visible in profile and during rotation.
    const tail=mesh(new THREE.CapsuleGeometry(.045,.29,5,10),fur,-.43,.67,-.015);
    tail.rotation.z=cat?-.95:-.45;
    if(cat){sphere(.055,fur,-.58,.82,-.015);}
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
  let roomRenderer,roomScene,roomCamera,roomCanvas,roomGroups=[],roomSignatures=[],roomRaycaster=new THREE.Raycaster(),roomPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
  function initRoomScene(){
    if(roomRenderer)return;
    const host=$('room'),decor=$('decor');
    roomCanvas=document.createElement('div');roomCanvas.id='threeRoomCanvas';
    // Match the exact draggable/decorating area; leave the floor strip unobstructed.
    roomCanvas.style.cssText='position:absolute;inset:0 0 70px;z-index:3;pointer-events:none;overflow:hidden';
    host.appendChild(roomCanvas);
    roomScene=new THREE.Scene();
    roomCamera=new THREE.OrthographicCamera(-5,5,4,-4,.1,100);
    roomCamera.position.set(0,7.5,10);roomCamera.lookAt(0,.35,0);
    roomRenderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
    roomRenderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
    roomRenderer.setClearColor(0x000000,0);
    roomRenderer.outputColorSpace=THREE.SRGBColorSpace;
    roomCanvas.appendChild(roomRenderer.domElement);
    roomScene.add(new THREE.HemisphereLight('#ffffff','#c9a9bd',2.2));
    const key=new THREE.DirectionalLight('#ffffff',2.7);key.position.set(2,8,5);roomScene.add(key);
    const fill=new THREE.DirectionalLight('#f5c5e1',1.1);fill.position.set(-5,4,-4);roomScene.add(fill);
    resizeRoom();
  }
  function resizeRoom(){
    if(!roomRenderer)return;
    const w=Math.max(1,roomCanvas.clientWidth),h=Math.max(1,roomCanvas.clientHeight),aspect=w/h,viewH=7.8;
    roomRenderer.setSize(w,h,false);
    roomCamera.left=-viewH*aspect/2;roomCamera.right=viewH*aspect/2;
    roomCamera.top=viewH/2;roomCamera.bottom=-viewH/2;roomCamera.updateProjectionMatrix();
  }
  function roomPoint(xPct,yPct){
    const rect=roomCanvas.getBoundingClientRect();
    const ndc=new THREE.Vector2((xPct/100)*2-1,1-(yPct/100)*2);
    roomRaycaster.setFromCamera(ndc,roomCamera);
    const point=new THREE.Vector3();
    roomRaycaster.ray.intersectPlane(roomPlane,point);
    return point;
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
    items.forEach((it,i)=>{
      const g=roomGroups[i];if(!g)return;
      const p=roomPoint(Number(it.x)||50,Number(it.y)||50);
      g.position.set(p.x,0,p.z);
      const scale=Math.max(.35,Math.min(1.45,.78*(it.scale||1)));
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
    const label=el.title||'وسیله خانه',emoji=el.dataset.emoji||'';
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
