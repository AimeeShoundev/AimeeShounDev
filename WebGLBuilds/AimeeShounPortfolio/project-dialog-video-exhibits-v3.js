(() => {
'use strict';
const records=window.portfolioProjectRecords||[];
const key=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const aliases={skyboundarbasketball:'multiplayerbasketballar',arbasketball:'multiplayerbasketballar',vowspaceweddingplanner:'weddingplannerar',weddingplanner:'weddingplannerar',rewindar:'rewindartapeshelf',vrescaperoom:'worldwariiescaperoom'};
const norm=v=>aliases[key(v)]||key(v);
const urlKey=v=>{try{const u=new URL(v,location.href);return u.hostname+u.pathname.replace(/(?:index\.html)?\/?$/,'/').toLowerCase();}catch{return '';}};
const qr={arsolarsystem:'solar_system_ar',rewindartapeshelf:'rewind_ar_tape_shelf',gardenar:'gardenar',weddingplannerar:'vowspace',poolscapear:'poolscape_ar',tinytroopsar:'tinytroopsar',multiplayerbasketballar:'skyboundworld_github_render_ready'};
const videoOnlyTitles=new Set(["Thermo Fisher Scientific Nunc Automatic Cell Factory Manipulator", "Unreal Engine VR Interaction & Physics", "Accurate Angel Paddle Ball AR", "Unwelcome Visitors", "Fun Factory", "Spanish Conquest", "Mongol Invasion of China", "Threads of Innovation", "Great Depression Escape Room"].map(norm));
window.openPortfolioSignProject=function(title,url){
 const original=projects.find(p=>norm(p.title)===norm(title));
 const record=records.find(r=>norm(r.title)===norm(title))||records.find(r=>url&&r.url&&urlKey(r.url)===urlKey(url));
 if(!original&&!record)return false;
 const project=original||{title:record.title,collection:'Interactive Experiences',type:'Interactive 3D / AR',description:record.description,contribution:record.contribution||'Contribution details are not currently documented in this portfolio.',tags:['WebGL','Interactive 3D'],video:record.video,videoFile:record.videoFile};
 const mobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const vrLinks={thermofisherscientificnuncautomaticcellfactorymanipulator:'https://aimeeshoundev.github.io/AimeeShounDev/WebGLBuilds/MedicalLabVR/index.html',unrealenginevrinteractionphysics:'https://aimeeshoundev.github.io/AimeeShounDev/WebGLBuilds/Clubhouse_VR/index.html'};
 const k=norm(title), vr=vrLinks[k], live=vr||(!videoOnlyTitles.has(k)&&(record?.url||url));
 const ar=!!qr[k]||['configuratorstudio','yardformsheddeckar'].includes(k);
 const modal=document.getElementById('projectModal');modal.classList.add('sign-popup');
 openProjectModal(project);
 const actions=modal.querySelector('.modal-actions');actions.querySelectorAll('[data-marker-action]').forEach(e=>e.remove());
 const discovered=document.createElement('span');discovered.className='sign-discovered';discovered.dataset.markerAction='true';discovered.textContent='✓ Project Discovered';modal.querySelector('.modal-topbar').prepend(discovered);
 if(live){
 const b=document.createElement('button');b.type='button';b.className='solid-link sign-launch';b.dataset.markerAction='true';
 if(vr){b.textContent='VR Not Supported';b.disabled=true;}
 else if(ar&&mobile){b.textContent='▯ Launch AR Experience';b.onclick=()=>location.assign(live);}
 else if(!ar){b.textContent=mobile?'▶ Launch Experience':'▣ Launch Desktop Experience';b.onclick=()=>window.openPortfolioDesktop(live,project.title);}
 else {b.textContent='▣ Launch Desktop Experience';b.onclick=()=>window.openPortfolioDesktop(live,project.title);}
 actions.prepend(b);
 if(ar&&!mobile){const box=document.createElement('div');box.dataset.markerAction='true';box.className='marker-qr';const label=document.createElement('p');label.textContent='Scan to launch AR on your phone';const img=document.createElement('img');img.src='./assets/signs/qr/'+(qr[k]||k)+'.png';img.alt='AR experience QR code';img.width=160;img.height=160;box.append(label,img);const copy=document.createElement('button');copy.type='button';copy.textContent='Copy AR Link';copy.onclick=()=>navigator.clipboard.writeText(live).then(()=>copy.textContent='Copied').catch(()=>copy.textContent='Copy unavailable');box.append(copy);actions.after(box);}
 }
 const video=modal.querySelector('#modalLocalVideo');if(video&&!video.hidden){const controls=document.createElement('div');controls.className='sign-video-controls';controls.dataset.markerAction='true';for(const [label,fn] of [['▶ Play',()=>video.play().catch(()=>{})],['Ⅱ Pause',()=>video.pause()],['↻ Restart',()=>{video.currentTime=0;video.play().catch(()=>{});} ]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;controls.append(b);}video.after(controls);}
 return true;
};
document.getElementById('projectModal').addEventListener('close',e=>e.currentTarget.classList.remove('sign-popup'));
})();
