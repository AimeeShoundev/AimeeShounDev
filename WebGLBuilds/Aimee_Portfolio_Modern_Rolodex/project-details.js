(() => {
'use strict';
const records = window.portfolioProjectRecords || [];
const key = value => String(value || '').toLowerCase().replace(/[^a-z0-9]/g,'');
const aliases = {skyboundarbasketball:'multiplayerbasketballar',arbasketball:'multiplayerbasketballar',vowspaceweddingplanner:'weddingplannerar',weddingplanner:'weddingplannerar',rewindar:'rewindartapeshelf',vrescaperoom:'worldwariiescaperoom'};
const normalize = v => aliases[key(v)] || key(v);
const urlKey = value => {try {const u=new URL(value,location.href);return u.hostname+u.pathname.replace(/(?:index\.html)?\/?$/,'/').toLowerCase();}catch{return '';}};
function element(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;}
function link(url,text){const a=element('a',text,'text-link');a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
function getRecord(title,url){const matches=records.filter(r=>normalize(r.title)===normalize(title)||(url&&r.url&&urlKey(r.url)===urlKey(url)));return Object.assign({},...matches.slice().reverse().map(r=>Object.fromEntries(Object.entries(r).filter(([k,v])=>v))),{title:matches[0]?.title||title,url:matches.find(r=>r.url)?.url||url});}
window.openPortfolioSignProject=function(title,url){
 const record=getRecord(title,url); if(!record.description&&!record.url&&!record.video&&!record.videoFile)return false;
 let d=document.getElementById('forestDemoDialog');if(!d){d=element('dialog');d.id='forestDemoDialog';d.className='project-modal';document.body.append(d);}
 if(d.open)d.close();d.replaceChildren();
 const close=element('button','×','modal-close');close.type='button';close.setAttribute('aria-label','Close project details');close.onclick=()=>d.close();
 const body=element('div',null,'forest-demo-content');const heading=element('h2',record.title);heading.id='projectDetailsTitle';d.setAttribute('aria-labelledby',heading.id);body.append(heading,element('p',record.description||'Explore this interactive experience.'));
 if(record.contribution)body.append(element('p',record.contribution));
 if(record.video){try{const u=new URL(record.video,location.href);const id=u.searchParams.get('v')||u.pathname.split('/').filter(Boolean).pop();if(!/^[\w-]{11}$/.test(id))throw Error('Invalid YouTube ID');const embed=new URL('https://www.youtube.com/embed/'+id);if(u.searchParams.has('start'))embed.searchParams.set('start',u.searchParams.get('start'));embed.searchParams.set('playsinline','1');embed.searchParams.set('rel','0');if(/^https?:$/.test(location.protocol))embed.searchParams.set('origin',location.origin);const card=element('div',null,'demo-video'),player=element('div',null,'demo-video-player'),frame=element('iframe');frame.src=embed.href;frame.title=record.title+' demonstration';frame.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';player.append(frame);card.append(player,link('https://www.youtube.com/watch?v='+id,'Watch on YouTube ↗'));body.append(card);}catch(e){body.append(element('p','The demonstration link is unavailable.'));}}
 else if(record.videoFile){const v=element('video');v.src=record.videoFile;v.controls=true;v.playsInline=true;body.append(v);}
 else body.append(element('p','A demonstration video is not currently available for this project.'));
 if(record.url){const launch=element('button','Launch desktop experience','solid-link desktop-launch');launch.type='button';launch.onclick=()=>{if(typeof window.openPortfolioDesktop==='function')window.openPortfolioDesktop(record.url,record.title);else window.open(record.url,'_blank','noopener');};body.append(launch,link(record.url,'Open in separate tab ↗'));}
 d.append(close,body);d.onclose=()=>{if(!d.open)d.replaceChildren();};d.showModal();close.focus();return true;
};
})();
