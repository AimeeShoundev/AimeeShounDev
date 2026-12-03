'use strict';
(() => {
const tabs=[...document.querySelectorAll('[data-rd-tab]')],order=tabs.map(b=>b.dataset.rdTab);
const content=document.getElementById('rdCardContent'),panels=[...document.querySelectorAll('.rd-panel')];
const routes={intro:'rdIntro',xr:'rdProjects',web:'rdProjects',skills:'rdSkills',about:'rdAbout',references:'rdReferences',contact:'rdContact'};
const hashes={home:'intro',main:'intro',intro:'intro',work:'web',demos:'web',about:'about',experience:'about',skills:'skills',recommendations:'references',contact:'contact'};
let current='intro';
const dots=document.getElementById('rdProgress');order.forEach(()=>dots.append(document.createElement('span')));
function syncMedia(){
 document.querySelectorAll('main iframe').forEach(frame=>{const panel=frame.closest('.rd-panel');if(!panel)return;if(!frame.dataset.rdSource)frame.dataset.rdSource=frame.getAttribute('src')||'';if(panel.hidden)frame.removeAttribute('src');else if(!frame.getAttribute('src')&&frame.dataset.rdSource)frame.src=frame.dataset.rdSource;});
 document.querySelectorAll('main video').forEach(video=>{if(video.closest('.rd-panel')?.hidden)video.pause();});
}
function select(key,{focus=false,hash=false}={}){
 if(!routes[key])return;current=key;const index=order.indexOf(key);
 panels.forEach(panel=>panel.hidden=panel.id!==routes[key]);
 tabs.forEach(tab=>{const selected=tab.dataset.rdTab===key;tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;tab.setAttribute('aria-controls',routes[tab.dataset.rdTab]);});
 document.getElementById(routes[key]).setAttribute('aria-labelledby','rdTab-'+key);
 document.getElementById('rdProjects').classList.toggle('rd-xr-view',key==='xr');
 document.getElementById('rdProjectsTitle').textContent=key==='xr'?'AR & VR experiences':'Interactive projects';
 if(key==='xr'||key==='web'){if(typeof setFilter==='function')setFilter(key==='xr'?'xr':'all',true);}
 document.getElementById('rdCounter').textContent=`${String(index+1).padStart(2,'0')} / ${String(order.length).padStart(2,'0')}`;
 [...dots.children].forEach((dot,i)=>dot.classList.toggle('is-current',i===index));
 content.scrollTop=0;content.classList.remove('rd-enter');void content.offsetWidth;content.classList.add('rd-enter');syncMedia();
 if(focus)document.getElementById('rdTab-'+key).focus({preventScroll:true});
 if(hash)history.replaceState(null,'','#'+key);
}
tabs.forEach(tab=>{
 tab.addEventListener('click',()=>select(tab.dataset.rdTab,{hash:true}));
 tab.addEventListener('keydown',e=>{let i=order.indexOf(tab.dataset.rdTab);if(e.key==='ArrowRight')i=(i+1)%order.length;else if(e.key==='ArrowLeft')i=(i-1+order.length)%order.length;else if(e.key==='Home')i=0;else if(e.key==='End')i=order.length-1;else return;e.preventDefault();e.stopPropagation();select(order[i],{focus:true,hash:true});});
});
document.getElementById('rdPrevious').onclick=()=>select(order[(order.indexOf(current)-1+order.length)%order.length],{hash:true});
document.getElementById('rdNext').onclick=()=>select(order[(order.indexOf(current)+1)%order.length],{hash:true});
document.addEventListener('click',e=>{
 const go=e.target.closest('[data-rd-go]');if(go){e.preventDefault();select(go.dataset.rdGo,{hash:true});return;}
 const link=e.target.closest('a[href^="#"]');if(link){const key=hashes[link.getAttribute('href').slice(1)]||link.getAttribute('href').slice(1);if(routes[key]){e.preventDefault();select(key,{hash:true});}}
 const shortcut=e.target.closest('[data-filter-target]');if(shortcut){select(shortcut.dataset.filterTarget==='xr'?'xr':'web');if(typeof setFilter==='function')setFilter(shortcut.dataset.filterTarget,true);}
});
window.addEventListener('hashchange',()=>{const hash=location.hash.slice(1);select(hashes[hash]||hash);});
// Keep card keyboard navigation separate from walking only while a tab has focus.
select(hashes[location.hash.slice(1)]||location.hash.slice(1)||'intro');
})();
