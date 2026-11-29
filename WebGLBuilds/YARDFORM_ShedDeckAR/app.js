import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {USDZExporter} from 'three/addons/exporters/USDZExporter.js';
const $=id=>document.getElementById(id), view=$('view'), status=$('status');
const scene=new THREE.Scene();scene.background=new THREE.Color(0xe5ebe5);
const camera=new THREE.PerspectiveCamera(42,1,.05,100);camera.position.set(8,6,9);
let renderer;try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});}catch(e){status.textContent='WebGL unavailable: '+e.message;throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.xr.enabled=true;view.prepend(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,1,0);controls.enableDamping=true;controls.maxPolarAngle=Math.PI*.49;
scene.add(new THREE.HemisphereLight(0xffffff,0x64725f,2.5));const sun=new THREE.DirectionalLight(0xffffff,3);sun.position.set(6,10,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-12;sun.shadow.camera.right=12;sun.shadow.camera.top=12;sun.shadow.camera.bottom=-12;scene.add(sun);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0xd5dfd3}));ground.rotation.x=-Math.PI/2;ground.position.y=-.025;ground.receiveShadow=true;scene.add(ground);const grid=new THREE.GridHelper(40,40,0xa3b5a4,0xc1cdc0);scene.add(grid);
const model=new THREE.Group();scene.add(model);const templates=new Map();let source, session=null, hitSource=null, placed=false;const reticle=new THREE.Mesh(new THREE.RingGeometry(.12,.17,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x32db79}));reticle.matrixAutoUpdate=false;reticle.visible=false;scene.add(reticle);
function resize(){const w=view.clientWidth,h=view.clientHeight;if(!w||!h||session)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}new ResizeObserver(resize).observe(view);resize();
function add(name,x=0,y=0,z=0,sx=1,sy=1,sz=1,ry=0){const t=templates.get(name);if(!t)throw Error('Missing asset '+name);const o=t.clone(true);o.position.set(x,y,z);o.rotation.set(0,ry,0);o.scale.set(sx,sy,sz);o.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;const m=n.material.clone();if(m.name.startsWith('Siding'))m.color.set($('siding').value);if(m.name.startsWith('Roof'))m.color.set($('roofcolor').value);if(m.name.startsWith('Decking'))m.color.set($('wood').value);n.material=m;}});o.userData.part=name;model.add(o);return o;}
const val=id=>Number($(id).value);function rebuild(){if(!source||mode==='custom')return;for(const c of [...model.children]){c.traverse(n=>{if(n.isMesh)n.material.dispose()});model.remove(c)}const type=$('type').value,w=val('sw'),d=val('sd'),h=val('sh'),dw=val('dw'),dd=val('dd'),e=val('de');$('shed').hidden=type==='deck';$('deck').hidden=type==='shed';for(const id of ['sw','sd','sh','dw','dd','de','exw','exd','stw'])$(id+'v').textContent=val(id).toFixed(1)+' m';let price=0;
if(type!=='deck'){const a=w/3,b=d/4,c=h/2.4,y=.30,door=$('door').value;add('floor',0,0,0,a,1,b);add(door==='double'?'front_wall':'single_door_wall',0,y,d/2,a,c,1);add('back_wall',0,y,-d/2,a,c,1,Math.PI);add($('window').checked?'window_wall':'side_wall',w/2,y,0,b,c,1,Math.PI/2);add('side_wall',-w/2,y,0,b,c,1,-Math.PI/2);add(door==='double'?'double_doors':'single_door',0,y,d/2+.045,a,c,1);if($('window').checked)add('window',w/2+.06,y+1*c,0,b,c,1,Math.PI/2);add($('roof').value,0,y+h,0,a,1,b);price+=w*d*290+650;}
if(type!=='shed'){price+=buildDeck(type,d,dw,dd,e);}
$('price').textContent=price.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});}
function frame(){if(!model.children.length){controls.target.set(0,0,0);camera.position.set(8,6,9);controls.update();return;}const b=new THREE.Box3().setFromObject(model),s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());controls.target.copy(c);camera.position.copy(c).add(new THREE.Vector3(1,.72,1.25).normalize().multiplyScalar(Math.max(s.x,s.y,s.z)*2.2));controls.update()}
function save(data,name,type){const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)}
$('reset').onclick=frame;$('download').onclick=async()=>{try{save(await new GLTFExporter().parseAsync(model,{binary:true}),'yardform.glb','model/gltf-binary')}catch(e){status.textContent=e.message}};
// AR uses a local tracking reference space, compatible with ARCore hit testing.
renderer.xr.setReferenceSpaceType('local');
const arNotice=$('arNotice'), arOverlay=$('arOverlay'), arMessage=$('arMessage');
const isApple=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let quickURL=null, starting=false, supported=null;
if(navigator.xr) navigator.xr.isSessionSupported('immersive-ar').then(v=>{supported=v}).catch(()=>{});
function notice(msg){arNotice.textContent=msg;status.textContent=msg;}
function releaseQuick(){if(quickURL)URL.revokeObjectURL(quickURL);quickURL=null;$('quickLink').hidden=true;}
async function prepareQuick(){
 if(!model.children.length){notice('Add parts before entering AR.');return;}
 releaseQuick();$('iphone').disabled=true;notice('Preparing your current design for Apple Quick Look…');
 try{model.updateMatrixWorld(true);const bytes=await new USDZExporter().parseAsync(model,{quickLookCompatible:true});quickURL=URL.createObjectURL(new Blob([bytes],{type:'model/vnd.usdz+zip'}));$('quickLink').href=quickURL;$('quickLink').hidden=false;notice('Model ready. Tap Open Apple AR to launch Quick Look. If unavailable, download the USDZ and open it in Files.');}
 catch(e){notice('Apple AR export failed: '+e.message);}finally{$('iphone').disabled=false;}
}
$('iphone').onclick=prepareQuick;
$('quickDownload').onclick=()=>{if(quickURL){const a=document.createElement('a');a.href=quickURL;a.download='yardform.usdz';a.click();}else notice('Prepare Apple AR first.');};
$('arExit').onclick=()=>session?.end();
arOverlay.addEventListener('beforexrselect',e=>{if(e.target.closest('button'))e.preventDefault();});
$('arReplace').onclick=()=>{placed=false;model.visible=false;arMessage.textContent='Scan the ground, then tap to place.';};
function restoreAR(){try{hitSource?.cancel();}catch{}session=null;hitSource=null;placed=false;starting=false;reticle.visible=false;arOverlay.hidden=true;scene.background=new THREE.Color(0xe5ebe5);ground.visible=grid.visible=model.visible=true;model.position.set(0,0,0);controls.enabled=true;$('ar').textContent='View in AR';resize();frame();}
$('ar').onclick=async()=>{
 if(starting)return;if(session){await session.end();return;}
 clearGhost();clearOutline();if(!model.children.length){notice('Add parts before entering AR.');return;}
 if(isApple){await prepareQuick();return;}
 if(!window.isSecureContext){notice('AR requires HTTPS. Open the published GitHub Pages URL.');return;}
 if(!navigator.xr||supported===false){notice('Immersive AR unavailable. On Android use Chrome on an ARCore-supported phone with Google Play Services for AR installed. Open in Chrome, not an embedded browser.');return;}
 starting=true;
 try{
  // Request immediately in the click event; do not await a capability probe first.
  const active=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['hit-test'],optionalFeatures:['dom-overlay'],domOverlay:{root:arOverlay}});
  session=active;active.addEventListener('end',restoreAR,{once:true});
  active.addEventListener('select',()=>{if(reticle.visible&&!placed){model.position.setFromMatrixPosition(reticle.matrix);model.visible=true;placed=true;reticle.visible=false;arMessage.textContent='Design placed at real scale. Walk around it or tap Reposition.';}});
  scene.background=null;ground.visible=grid.visible=model.visible=false;controls.enabled=false;placed=false;arOverlay.hidden=false;arMessage.textContent='Move your phone slowly over the ground. Tap when the green ring appears.';
  await renderer.xr.setSession(active);
  const viewer=await active.requestReferenceSpace('viewer');hitSource=await active.requestHitTestSource({space:viewer});
  $('ar').textContent='Exit AR';notice('AR session started.');
 }catch(e){if(session){try{await session.end();}catch{restoreAR();}}notice('AR could not start ('+e.name+'): '+e.message+'. Check camera permission and ARCore support.');}finally{starting=false;}
};
renderer.setAnimationLoop((t,xrFrame)=>{if(session&&xrFrame){reticle.visible=false;const space=renderer.xr.getReferenceSpace();if(hitSource&&space&&!placed){const hit=xrFrame.getHitTestResults(hitSource)[0];const pose=hit?.getPose(space);if(pose){reticle.matrix.fromArray(pose.transform.matrix);reticle.matrixWorldNeedsUpdate=true;reticle.visible=true;}}}else controls.update();renderer.render(scene,camera);});
let mode='template', custom=[], undoStack=[], redoStack=[], activePart=null, selected=-1, outline=null, ghost=null;
const deckNames=['platform','board','beam','post','railing','railing_post','stair_step','stair_stringer','lattice','handrail'];
const shedNames=['floor','front_wall','back_wall','side_wall','window_wall','single_door_wall','gable_roof','sloped_roof','flat_roof','single_door','double_doors','window','corner_trim'];
const pretty=n=>n.replaceAll('_',' ').replace(/^./,c=>c.toUpperCase());
function buildDeck(type,d,w,l,e){
 const z=type==='both'?d/2+l/2+.08:0, bottom=e-.2525, extW=Math.min(w,val('exw')),extD=val('exd'),shape=$('shape').value;
 // Tile rectangular zones; their shared edges are excluded from railing.
 const rects=[{x:0,z,w,l}];if(shape==='l')rects.push({x:(w-extW)/2,z:z+l/2+extD/2,w:extW,l:extD});if(shape==='t')rects.push({x:0,z:z+l/2+extD/2,w:extW,l:extD});
 let area=0,railLen=0;const edges=[];
 for(const r of rects){area+=r.w*r.l; const cross=$('direction').value==='width';add('platform',r.x,bottom,r.z,(cross?r.l:r.w)/3,1,(cross?r.w:r.l)/3,cross?Math.PI/2:0);if(bottom>0){const nx=Math.max(1,Math.ceil(r.w/2)),nz=Math.max(1,Math.ceil(r.l/2));for(let i=0;i<=nx;i++)for(let k=0;k<=nz;k++)add('post',r.x-r.w/2+.12+i*(r.w-.24)/nx,0,r.z-r.l/2+.12+k*(r.l-.24)/nz,1,bottom/1.2,1);}
 edges.push({side:'left',a:r.z-r.l/2,b:r.z+r.l/2,f:r.x-r.w/2,vertical:true},{side:'right',a:r.z-r.l/2,b:r.z+r.l/2,f:r.x+r.w/2,vertical:true},{side:'front',a:r.x-r.w/2,b:r.x+r.w/2,f:r.z+r.l/2,vertical:false},{side:'back',a:r.x-r.w/2,b:r.x+r.w/2,f:r.z-r.l/2,vertical:false});}
 const outer=[];for(const edge of edges){let spans=[[edge.a,edge.b]];for(const other of edges){if(other===edge||other.vertical!==edge.vertical||other.side===edge.side||Math.abs(other.f-edge.f)>.001)continue;spans=spans.flatMap(([a,b])=>other.b<=a||other.a>=b?[[a,b]]:[[a,Math.max(a,other.a)],[Math.min(b,other.b),b]].filter(([x,y])=>y-x>.01));}for(const [a,b] of spans)outer.push({...edge,a,b});}
 const stairs=$('stairs').checked, side=$('stairside').value, candidates=outer.filter(q=>q.side===side&&!(type==='both'&&side==='back'&&Math.abs(q.f-(z-l/2))<.01)).sort((a,b)=>b.b-b.a-(a.b-a.a));const st=stairs?candidates[0]:null;const stairWidth=st?Math.min(val('stw'),st.b-st.a):0, mid=st?(st.a+st.b)/2:0;
 function pos(q,t,dist=0){return q.vertical?[q.f+(q.side==='left'?-dist:dist),t]:[t,q.f+(q.side==='back'?-dist:dist)];}
 function segment(q,a,b){const len=b-a;if(len<.04)return;const n=Math.max(1,Math.ceil(len/2));for(let i=0;i<n;i++){const t=a+(i+.5)*len/n,[x,zz]=pos(q,t,-.06);if($('rail').checked&&$(q.side+'Rail').checked){const style=$('railstyle').value;const o=add(style==='solid'?'lattice':'railing',x,e,zz,len/n/(style==='solid'?1.8:2),style==='solid'?1.25:1,1,q.vertical?Math.PI/2:0);o.traverse(m=>{if(m.isMesh&&m.material.name.startsWith('Hardware'))m.material.color.set(style==='wood'?$('wood').value:$('railcolor').value)});railLen+=len/n;}if($('skirt').checked&&bottom>.02)add('lattice',x,0,zz,len/n/1.8,bottom/.8,1,q.vertical?Math.PI/2:0);}}
 for(const q of outer){if(type==='both'&&q.side==='back'&&Math.abs(q.f-(z-l/2))<.01)continue;if(q===st){segment(q,q.a,mid-stairWidth/2);segment(q,mid+stairWidth/2,q.b);}else segment(q,q.a,q.b);}
 if(st){const n=Math.max(2,Math.ceil(e/.18));for(let i=0;i<n;i++){const y=e*(n-i)/n-.04,[x,zz]=pos(st,mid,.14+i*.26);add('stair_step',x,Math.max(0,y),zz,stairWidth,1,1,st.vertical?Math.PI/2:0);if(y>.04)for(const t of [-stairWidth*.38,stairWidth*.38]){const [px,pz]=pos(st,mid+t,.14+i*.26);add('post',px,0,pz,.65,y/1.2,.65);}}}
 return area*180+railLen*85+(st?350:0)+($('skirt').checked?area*18:0);
}
function clearModel(){for(const o of [...model.children]){o.traverse(n=>{if(n.isMesh)n.material.dispose()});model.remove(o)}}
function clearOutline(){if(outline){scene.remove(outline);outline.geometry.dispose();outline.material.dispose();outline=null;}}
function clearGhost(){if(ghost){scene.remove(ghost);ghost.traverse(n=>{if(n.isMesh)n.material.dispose()});ghost=null;}}
function snapshot(){undoStack.push(JSON.stringify(custom));if(undoStack.length>60)undoStack.shift();redoStack=[];}
function drawCustom(){clearOutline();clearModel();for(const p of custom){const o=add(p.name,...p.pos,...p.scale,p.rot);if(p.colors)o.traverse(n=>{if(n.isMesh&&p.colors[n.material.name])n.material.color.set(p.colors[n.material.name]);});if(p.color)o.traverse(n=>{if(n.isMesh)n.material.color.set(p.color)});}
 $('price').textContent=custom.reduce((s,p)=>s+(p.name==='platform'?540:p.name.includes('roof')?350:p.name.includes('wall')?220:p.name==='railing'?120:45)*Math.max(.1,p.scale[0]*p.scale[2]),0).toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});selectPart(selected);$('undo').disabled=!undoStack.length;$('redo').disabled=!redoStack.length;}
function selectPart(i){colorDirty=false;clearOutline();selected=i>=0&&i<custom.length?i:-1;$('selectedPanel').hidden=selected<0;if(selected<0)return;const p=custom[selected];$('selectedName').textContent=pretty(p.name);['px','py','pz'].forEach((id,k)=>$(id).value=+p.pos[k].toFixed(3));['sx','sy','sz'].forEach((id,k)=>$(id).value=+p.scale[k].toFixed(3));$('ry').value=Math.round(p.rot*180/Math.PI);$('partColor').value=p.color||'#ae8058';outline=new THREE.BoxHelper(model.children[selected],0x19a878);scene.add(outline);}
function tool(n){activePart=n;clearGhost();view.classList.toggle('build',!!n);document.querySelectorAll('.parts button').forEach(b=>b.classList.toggle('active',b.dataset.part===n));status.textContent=n?'Place '+pretty(n)+' · click/tap a surface · drag to orbit':'Select a piece to edit · drag to orbit';if(n)selectPart(-1);}
function switchMode(next){if(!source||session)return;mode=next;for(const m of ['template','custom']){$(m+'Panel').hidden=m!==mode;$(m+'Mode').classList.toggle('active',m===mode);}tool(null);clearOutline();if(mode==='custom')drawCustom();else{rebuild();status.textContent='Drag to rotate · Pinch or scroll to zoom';}}
$('templateMode').onclick=()=>switchMode('template');$('customMode').onclick=()=>switchMode('custom');
for(const [id,names] of [['deckParts',deckNames],['shedParts',shedNames]])for(const name of names){const b=document.createElement('button');b.textContent='+ '+pretty(name);b.dataset.part=name;b.onclick=()=>{if(source)tool(name)};$(id).append(b);}
$('selectTool').onclick=$('cancelPart').onclick=()=>tool(null);
$('seed').onclick=()=>{snapshot();mode='template';rebuild();custom=model.children.map(o=>{const colors={};o.traverse(n=>{if(n.isMesh)colors[n.material.name]='#'+n.material.color.getHexString()});return {name:o.userData.part,pos:o.position.toArray(),scale:o.scale.toArray(),rot:o.rotation.y,colors}});mode='custom';tool(null);selected=-1;drawCustom();frame();};
$('undo').onclick=()=>{if(!undoStack.length)return;redoStack.push(JSON.stringify(custom));custom=JSON.parse(undoStack.pop());selected=-1;drawCustom()};$('redo').onclick=()=>{if(!redoStack.length)return;undoStack.push(JSON.stringify(custom));custom=JSON.parse(redoStack.pop());selected=-1;drawCustom()};
$('clear').onclick=()=>{if(custom.length&&!confirm('Clear all custom parts?'))return;snapshot();custom=[];selected=-1;drawCustom()};
let colorDirty=false;$('partColor').oninput=()=>colorDirty=true;
$('applyPart').onclick=()=>{if(selected<0)return;const pos=['px','py','pz'].map(val),scale=['sx','sy','sz'].map(val),rot=val('ry')*Math.PI/180;if(![...pos,...scale,rot].every(Number.isFinite)||scale.some(v=>v<.05)){status.textContent='Enter valid position and positive scale values.';return;}snapshot();Object.assign(custom[selected],{pos,scale,rot});if(colorDirty)custom[selected].color=$('partColor').value;colorDirty=false;drawCustom()};
$('rotatePart').onclick=()=>{if(selected<0)return;snapshot();custom[selected].rot+=Math.PI/2;drawCustom()};$('duplicate').onclick=()=>{if(selected<0)return;snapshot();const p=JSON.parse(JSON.stringify(custom[selected]));p.pos[0]+=.5;custom.push(p);selected=custom.length-1;drawCustom()};$('deletePart').onclick=()=>{if(selected<0)return;snapshot();custom.splice(selected,1);selected=-1;drawCustom()};
const ray=new THREE.Raycaster(), mouse=new THREE.Vector2(), plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);let down=null;
function target(ev){const r=renderer.domElement.getBoundingClientRect();mouse.set((ev.clientX-r.left)/r.width*2-1,-(ev.clientY-r.top)/r.height*2+1);ray.setFromCamera(mouse,camera);const hits=ray.intersectObjects(model.children,true);if(hits.length)return {point:hits[0].point,hit:hits[0].object};const p=ray.ray.intersectPlane(plane,new THREE.Vector3());return p?{point:p,hit:null}:null;}
function placement(t){const p=t.point.clone(),s=val('snap');if(s){p.x=Math.round(p.x/s)*s;p.z=Math.round(p.z/s)*s;}p.y=Math.max(0,p.y)+val('offset');return p;}
renderer.domElement.addEventListener('pointerdown',ev=>{down=[ev.clientX,ev.clientY]});renderer.domElement.addEventListener('pointerup',ev=>{if(mode!=='custom'||session||!down||Math.hypot(ev.clientX-down[0],ev.clientY-down[1])>7)return;const t=target(ev);if(!t)return;if(activePart){snapshot();custom.push({name:activePart,pos:placement(t).toArray(),scale:[1,1,1],rot:val('placeRot')*Math.PI/180});selected=-1;drawCustom();}else{let o=t.hit;while(o&&o.parent!==model)o=o.parent;colorDirty=false;selectPart(model.children.indexOf(o));}});
renderer.domElement.addEventListener('pointermove',ev=>{if(mode!=='custom'||session||!activePart||ev.buttons)return;const t=target(ev);if(!t)return;if(!ghost){ghost=templates.get(activePart).clone(true);ghost.traverse(n=>{if(n.isMesh){n.material=n.material.clone();n.material.transparent=true;n.material.opacity=.4;n.material.depthWrite=false;}});scene.add(ghost);}ghost.position.copy(placement(t));ghost.rotation.set(0,val('placeRot')*Math.PI/180,0);});renderer.domElement.addEventListener('pointerleave',clearGhost);
$('config').onclick=()=>save(JSON.stringify({version:2,mode,template:Object.fromEntries([...document.querySelectorAll('#templatePanel input,#templatePanel select')].map(el=>[el.id,el.type==='checkbox'?el.checked:el.value])),custom},null,2),'yardform.json','application/json');
$('importConfig').onclick=()=>$('configFile').click();$('configFile').onchange=async()=>{try{const f=$('configFile').files[0];if(!f||!source)return;const data=JSON.parse(await f.text());const settings=data.template||data;for(const [id,v] of Object.entries(settings)){const el=$(id);if(!el||!el.closest('#templatePanel'))continue;if(el.type==='checkbox')el.checked=!!v;else el.value=v;}if(Array.isArray(data.custom)){custom=data.custom.filter(p=>templates.has(p.name)&&Array.isArray(p.pos)&&p.pos.length===3&&p.pos.every(Number.isFinite)&&Array.isArray(p.scale)&&p.scale.length===3&&p.scale.every(v=>Number.isFinite(v)&&v>=.05)&&Number.isFinite(p.rot));}undoStack=[];redoStack=[];selected=-1;switchMode(data.mode==='custom'?'custom':'template');frame();}catch(e){status.textContent='Could not open design: '+e.message}finally{$('configFile').value=''}};
try{source=await new GLTFLoader().loadAsync('./assets/sheddeck.glb');source.scene.traverse(o=>{if(o.name.endsWith('_ROOT'))templates.set(o.name.slice(0,-5),o)});if(templates.size!==23)throw Error('Expected 23 modular assets; found '+templates.size);rebuild();frame();for(const id of ['ar','reset','config','download','iphone'])$(id).disabled=false;for(const el of document.querySelectorAll('#templatePanel input,#templatePanel select'))el.addEventListener('input',()=>{try{rebuild()}catch(e){status.textContent=e.message}});status.textContent='Drag to rotate · Pinch or scroll to zoom';}catch(e){status.textContent='Asset load failed: '+e.message;console.error(e)}
