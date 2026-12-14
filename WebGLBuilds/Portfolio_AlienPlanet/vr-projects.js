import * as THREE from './vendor/three.module.js';
export function createVRProjects({launchMedicalLab,launchClubhouse}={}){
 let lastHead=null, group=null, video=null, videoTexture=null, videoScreen=null, page=0, pages=[], canvas, ctx, texture, buttons=[], message='', project;
 let poster=null,started=false,external=null;
 const medal=new Image();
 medal.onload=()=>{if(group&&key(project.title)==='grammarglider')draw();};
 medal.src='./assets/serious-play-silver.webp';
 const localVideos={"Digestion Expedition":"./assets/videos/digestion-expedition.mp4","Rewind AR Tape Shelf":"./assets/videos/rewind.mp4","Great Depression Escape Room":"./assets/videos/escape-room.mp4","Thermo Fisher Scientific Nunc Automatic Cell Factory Manipulator": "./assets/videos/thermo-fisher-vr.mp4", "Unwelcome Visitors": "./assets/videos/unwelcome-visitors-vr.mp4", "Fun Factory": "./assets/videos/fun-sweets-factory.mp4", "Grammar Glider": "./assets/videos/grammar-glider.mp4", "Threads of Innovation": "./assets/videos/threads-of-innovation.mp4", "YARDFORM Shed & Deck AR": "./assets/videos/yardform.mp4", "Spanish Conquest": "./assets/videos/spanish-conquest.mp4", "Mongol Invasion of China": "./assets/videos/mongol-invasion.mp4", "Portfolio Introduction": "./assets/videos/intro.mp4", "Tiny Troops AR": "./assets/videos/tiny-troops.mp4", "Wedding Planner AR": "./assets/videos/vowspace.mp4", "Garden AR": "./assets/videos/garden-ar.mp4", "Configurator Studio": "./assets/videos/configurator.mp4", "Multiplayer Basketball AR": "./assets/videos/basketball.mp4", "Underwater VR Demo": "./assets/videos/underwater-vr.mp4", "Accurate Angel Paddle Ball AR": "./assets/videos/accurate-angel-paddle-ball.mp4", "Unreal Engine VR Interaction & Physics": "./assets/videos/unreal-vr-skills.mp4"};
 const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const aliases={skyboundarbasketball:'multiplayerbasketballar',arbasketball:'multiplayerbasketballar',vowspaceweddingplanner:'weddingplannerar',weddingplanner:'weddingplannerar',rewindar:'rewindartapeshelf',vrescaperoom:'greatdepressionescaperoom'};
 const key=s=>aliases[norm(s)]||norm(s);
 function close(){poster=null;started=false;external=null;window.portfolioMusic?.setVRVideoPlaying(false);if(video){video.pause();video.removeAttribute('src');video.load();video.remove();video=null;}if(videoTexture){videoTexture.dispose();videoTexture=null;}videoScreen=null;if(group){group.removeFromParent();group.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();});group=null;}buttons=[];}
 function wrap(text,width){let lines=[],line='';for(const word of String(text||'').split(/\s+/)){if(line&&ctx.measureText(line+' '+word).width>width){lines.push(line);line=word;}else line+=(line?' ':'')+word;}if(line)lines.push(line);return lines;}
 let hover='', pressed='', pressTimer, audio, launch=null, ar=false;
 function clickSound(){try{audio ||= new (window.AudioContext||window.webkitAudioContext)();audio.resume();const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.frequency.setValueAtTime(660,t);o.frequency.exponentialRampToValueAtTime(330,t+.09);g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.001,t+.1);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.11);}catch(e){}}
 function rounded(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=3;ctx.stroke();}}
 function draw(){const videoFileForLayout=!!(video||external);ctx.clearRect(0,0,1600,1000);rounded(3,3,1594,994,34,'#F7FCFF','#9ED5F5');ctx.font='bold 43px sans-serif';ctx.fillStyle='#204F70';wrap(project.title,1380).slice(0,2).forEach((l,i)=>ctx.fillText(l,48,65+i*48));ctx.font='bold 25px sans-serif';ctx.fillStyle='#249951';ctx.fillText('✓ Project Discovered',48,145);buttons=[];
 function btn(label,x,y,w,h,fn,fill='#BCE5FF'){const down=pressed===label&&fn;ctx.save();if(down){ctx.translate(x+w/2,y+h/2);ctx.scale(.96,.96);ctx.translate(-x-w/2,-y-h/2);}rounded(x,y,w,h,h/2,down?'#E88A38':hover===label&&fn?(fill==='#FF9C45'?'#FFB66F':'#8ED2FA'):fill,hover===label&&fn?'#008BDF':'#C5DFED');ctx.fillStyle=fn?'#204F70':'#788A98';ctx.font='bold 26px sans-serif';ctx.textAlign='center';ctx.fillText(label,x+w/2,y+h/2+9);ctx.textAlign='left';ctx.restore();if(fn)buttons.push({label,x,y,w,h,fn});}
 {const x=1490,y=25,w=65,h=65,cx=x+w/2,cy=y+h/2;ctx.save();ctx.beginPath();ctx.arc(cx,cy,32,0,Math.PI*2);ctx.fillStyle=pressed==='×'?'#E88A38':hover==='×'?'#FFB66F':'#FFFFFF';ctx.fill();ctx.lineWidth=hover==='×'?4:2;ctx.strokeStyle=hover==='×'?'#008BDF':'#C5DFED';ctx.stroke();ctx.fillStyle='#204F70';ctx.font='36px Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('×',cx,cy);ctx.restore();buttons.push({label:'×',x,y,w,h,fn:close});}ctx.font='32px sans-serif';ctx.fillStyle='#204F70';ctx.textAlign='left';pages[page].forEach((l,i)=>ctx.fillText(l,48,(videoFileForLayout?650:205)+i*(videoFileForLayout?38:43)));
 if(videoFileForLayout){
   rounded(94,167,1412,426,18,'#102739','#BAD7EB');
   if(poster?.naturalWidth){
     const scale=Math.min(1400/poster.naturalWidth,420/poster.naturalHeight);
     const w=poster.naturalWidth*scale,h=poster.naturalHeight*scale;
     ctx.drawImage(poster,800-w/2,380-h/2,w,h);
   }
   if(key(project.title)==='grammarglider'){
     rounded(110,190,288,380,18,'#FFFFFF','#C4D6E4');
     if(medal.naturalWidth)ctx.drawImage(medal,125,203,258,238);
     ctx.save();ctx.textAlign='center';ctx.fillStyle='#204F70';ctx.font='bold 26px sans-serif';
     ctx.fillText('ELA Village',254,477);
     ctx.font='bold 22px sans-serif';ctx.fillText('2025 Silver Medal',254,512);
     ctx.font='19px sans-serif';ctx.fillText('Serious Play Awards',254,544);ctx.restore();
   }
   const play=()=>{
     if(external){
       const id=new URL(external).pathname.split('/').pop();
       window.location.assign('https://www.youtube.com/watch?v='+encodeURIComponent(id));
       return;
     }
     const v=video;
     v.play().catch(()=>{if(v===video){message='Video could not play.';draw();}});
   };
   if(!started){
     if(!external)btn('▶',755,335,90,90,play,'#FF9C45');
     if(!external)buttons.push({label:'▶',x:94,y:167,w:1412,h:426,fn:play});
   }
   if(external)btn('Exit VR and watch on YouTube',475,755,650,58,play,'#FF9C45');
 }
 if(video){btn('▶ Play',430,755,220,58,()=>video.play().catch(()=>{message='Video could not play.';draw();}),'#FF9C45');btn('Ⅱ Pause',690,755,220,58,()=>video.pause());btn('↻ Restart',950,755,220,58,()=>{video.currentTime=0;video.play().catch(()=>{});},'#FFFFFF');}
 if(launch)btn('Launch VR Experience',450,825,700,60,()=>{Promise.resolve(launch()).catch(()=>{message='Could not launch. Try again.';draw();});},'#FF9C45');else if(ar)btn('AR Not Supported',450,825,700,60,null,'#E4EAF0');
 if(pages.length>1){btn('‹ Previous',48,910,250,58,()=>{page=Math.max(0,page-1);draw();});btn('Next ›',1300,910,250,58,()=>{page=Math.min(pages.length-1,page+1);draw();});}ctx.font='25px sans-serif';ctx.fillStyle='#204F70';ctx.textAlign='center';ctx.fillText(`${page+1} / ${pages.length}`,800,950);ctx.textAlign='left';ctx.font='23px sans-serif';ctx.fillText(message,48,890,1500);texture.needsUpdate=true;}
 function open(title,url,scene,head){close();lastHead=head;const records=window.portfolioProjectRecords||[];const originals=typeof projects!=='undefined'?projects:[];const a=originals.find(p=>key(p.title)===key(title));const b=records.find(p=>key(p.title)===key(title))||records.find(p=>url&&p.url===url);project={...b,...a,title:a?.title||b?.title||title,description:a?.description||b?.description,contribution:a?.contribution||b?.contribution,videoFile:localVideos[Object.keys(localVideos).find(t=>key(t)===key(title))]||localVideos[a?.title]||localVideos[b?.title]||a?.videoFile||b?.videoFile,video:a?.video||b?.video};hover="";pressed="";const k=key(project.title);launch=k==="thermofisherscientificnuncautomaticcellfactorymanipulator"?launchMedicalLab:k==="unrealenginevrinteractionphysics"?launchClubhouse:null;ar=!!(b?.url||url)&&["arsolarsystem","rewindartapeshelf","gardenar","weddingplannerar","poolscapear","tinytroopsar","multiplayerbasketballar","configuratorstudio","yardformsheddeckar"].includes(k);group=new THREE.Group();const pos=new THREE.Vector3(),q=new THREE.Quaternion();head.getWorldPosition(pos);head.getWorldQuaternion(q);const forward=new THREE.Vector3(0,0,-1).applyQuaternion(q);forward.y=0;if(forward.lengthSq()<.01)forward.set(0,0,-1);forward.normalize();group.position.copy(pos).addScaledVector(forward,2.5);group.lookAt(pos.x,group.position.y,pos.z);scene.add(group);canvas=document.createElement('canvas');canvas.width=1600;canvas.height=1000;ctx=canvas.getContext('2d');texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;const board=new THREE.Mesh(new THREE.PlaneGeometry(2.4,1.5),new THREE.MeshBasicMaterial({map:texture,transparent:true,side:THREE.DoubleSide}));board.name='vr-project-board';board.material.depthTest=false;board.material.depthWrite=false;board.renderOrder=10000;group.add(board);ctx.font='32px sans-serif';const lines=wrap((project.description||'Project details are not available.')+'\n',1490);lines.push('', 'MY CONTRIBUTIONS',...wrap(project.contribution||'See desktop portfolio for additional details.',1490));if(a?.tags?.length)lines.push('',...wrap('Tools: '+a.tags.join(', '),1490));pages=[];const still={funfactory:'fun-factory',digestionexpedition:'digestion'}[k];
 if(!project.videoFile && still && project.video)external=project.video;
 const count=project.videoFile||external?3:14;for(let i=0;i<lines.length;i+=count)pages.push(lines.slice(i,i+count));if(title==='Video library')pages=Array.from({length:Math.ceil(Object.keys(localVideos).length/7)},()=>[]);page=0;message=title==='Video library'?'Select a video to open it.':project.videoFile?'':project.video?'Video available on YouTube in desktop mode.':'No local demonstration video available.';if(project.videoFile||external){
   const preview=poster=new Image();
   preview.onload=()=>{if(preview===poster && group)draw();};
   preview.src=external?'./assets/videos/'+still+'.jpg':project.videoFile.replace(/\.mp4$/i,'.jpg');
   if(external)message='';
 }
 if(project.videoFile){video=document.createElement('video');video.playsInline=true;video.preload='metadata';const currentVideo=video;const musicState=value=>{if(video===currentVideo)window.portfolioMusic?.setVRVideoPlaying(value);};for(const event of ['play','playing'])video.addEventListener(event,()=>musicState(!currentVideo.paused&&!currentVideo.ended));for(const event of ['pause','ended','error','emptied','abort'])video.addEventListener(event,()=>musicState(false));video.addEventListener('error',()=>{if(group&&currentVideo===video){message='Video unavailable. You can still read the project.';draw();}});videoTexture=new THREE.VideoTexture(video);videoTexture.colorSpace=THREE.SRGBColorSpace;
 // Keep both meshes in the transparent pass so renderOrder puts the film above the board.
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(1,1),
   new THREE.MeshBasicMaterial({map:videoTexture, transparent:true, depthTest:false,
     depthWrite:false, toneMapped:false, fog:false, side:THREE.DoubleSide}));
 videoScreen=screen;
 screen.position.set(0,.165,.006);
 screen.visible=false;
 screen.renderOrder=10001;
 function fitVideo(){
   if(currentVideo!==video || !video.videoHeight)return;
   const aspect=video.videoWidth/video.videoHeight;
   screen.scale.set(Math.min(2.12,.63*aspect),Math.min(.63,2.12/aspect),1);
 }
 video.addEventListener('loadedmetadata',fitVideo);
 video.addEventListener('resize',fitVideo);
 video.addEventListener('loadeddata',()=>{if(currentVideo===video){fitVideo();update();}});
 group.add(screen);
 video.addEventListener('playing',()=>{if(video===currentVideo){started=true;update();draw();}});
 for(const event of ['ended','error'])video.addEventListener(event,()=>{
   if(video===currentVideo){started=false;screen.visible=false;draw();}
 });
 video.src=project.videoFile;video.load();}draw();}
 function select(ray){if(!group)return false;const hit=ray.intersectObject(group.children[0],false)[0];if(hit?.uv){const x=hit.uv.x*1600,y=(1-hit.uv.y)*1000;const b=buttons.find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h);if(b){clickSound();pressed=b.label;hover=b.label;draw();clearTimeout(pressTimer);pressTimer=setTimeout(()=>{pressed='';if(group)draw();},150);b.fn();}}return true;}
 function point(ray,update=true){if(!group)return;const hit=ray.intersectObject(group.children[0],false)[0];const b=hit?.uv&&buttons.find(b=>hit.uv.x*1600>=b.x&&hit.uv.x*1600<=b.x+b.w&&(1-hit.uv.y)*1000>=b.y&&(1-hit.uv.y)*1000<=b.y+b.h);const next=b?.label||"";if(update&&next!==hover){hover=next;draw();}return {hit,button:next};}
 function update(){if(started&&video&&videoTexture&&video.readyState>=2&&!video.ended){videoTexture.needsUpdate=true;if(videoScreen)videoScreen.visible=true;}}
 return {open,close,select,point,update,get active(){return !!group;}};
}
