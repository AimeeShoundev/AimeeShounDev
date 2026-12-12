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
 const videoOnly=videoOnlyTitles.has(norm(title));
 const live=videoOnly?null:(record?.url||url);
 openProjectModal(project);
 const actions=document.querySelector('#projectModal .modal-actions')||document.getElementById('modalDoneButton').parentElement;
 if(live){const b=desktopButton(live,project.title);b.dataset.markerAction='true';actions.prepend(b);const a=document.createElement('a');a.href=live;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Open in separate tab ↗';a.dataset.markerAction='true';actions.append(a);}
 const qrFile=videoOnly?null:qr[norm(title)];
 if(qrFile){const box=document.createElement('details');box.dataset.markerAction='true';box.className='marker-qr';box.open=true;const summary=document.createElement('summary');summary.textContent='Scan to launch AR on your phone';const img=document.createElement('img');img.src='./assets/signs/qr/'+qrFile+'.png';img.alt='AR experience QR code';img.width=200;img.height=200;box.append(summary,img);actions.after(box);}
 return true;
};
})();
