(()=>{
'use strict';
const playlists={forest:['814843__seth_makes_sounds__wonders-cinematic-background-music107-bpm','784188__josefpres__music-loop-na-guitar-jaguar-flanger-deesser-69-bpm'],ocean:['563178__gronnie__final_background_music','881373__tommasomotteran__shopping-mall-background-music-loopable-154bpm'],planet:['324252__rhodesmas__rings-of-saturn-music-loop','862254__vibritherabjit123__settings-music-loop-128bpm-g-major','818288__xantherock__positive-dance-music']};
const positions={forest:0,ocean:0,planet:0};let world='forest',volume=.28,muted=false,unlocked=false,context,gain,source,fadeFrame=0,target=0,switchToken=0,loadedWorld='',started=false;
try{const saved=JSON.parse(localStorage.getItem('shoun-world-music-v1')||'{}');if(typeof saved.volume==='number')volume=Math.max(0,Math.min(1,saved.volume));muted=saved.muted===true;}catch{}
const audio=new Audio();audio.preload='none';audio.volume=0;audio.loop=false;
const controls=document.createElement('div');controls.id='worldMusicControls';controls.innerHTML='<button type="button" id="worldMute" aria-label="Mute background music">♫</button><label for="worldVolume">Music</label><input id="worldVolume" type="range" min="0" max="100" step="1" aria-label="Background music volume"><output for="worldVolume"></output>';document.getElementById('discoveryHUD').append(controls);
const button=controls.querySelector('button'),slider=controls.querySelector('input'),output=controls.querySelector('output');
function render(){slider.value=Math.round(volume*100);output.textContent=slider.value+'%';button.textContent=muted?'🔇':'🔊';button.setAttribute('aria-pressed',String(muted));button.setAttribute('aria-label',muted?'Unmute background music':'Mute background music');button.title=button.getAttribute('aria-label');}
function save(){try{localStorage.setItem('shoun-world-music-v1',JSON.stringify({volume,muted}));}catch{}}
function active(){return document.body.classList.contains('is-exploring')&&!document.hidden&&!document.querySelector('dialog[open]:not(#discoveryCelebration)');}
function desired(){return active()&&!muted?volume:0;}
function fade(to,seconds=.65){target=to;cancelAnimationFrame(fadeFrame);if(gain&&context){const p=gain.gain,t=context.currentTime;if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(t);else{const v=p.value;p.cancelScheduledValues(t);p.setValueAtTime(v,t);}p.linearRampToValueAtTime(to,t+seconds);return;}const start=audio.volume,at=performance.now();function tick(now){const k=Math.min(1,(now-at)/(seconds*1000));audio.volume=start+(to-start)*k;if(k<1)fadeFrame=requestAnimationFrame(tick);}fadeFrame=requestAnimationFrame(tick);}
function load(){loadedWorld=world;audio.src='./assets/music/'+playlists[world][positions[world]]+'.mp3';audio.load();}
function play(){if(!unlocked||!active()||muted)return;if(!loadedWorld)load();audio.play().then(()=>{started=true;}).catch(()=>{started=false;});}
function sync(){if(loadedWorld&&loadedWorld!==world)return;fade(desired(),desired()===0?.45:.85);if(active()&&!muted)play();}
function unlock(){if(!unlocked){unlocked=true;try{const AC=window.AudioContext||window.webkitAudioContext;if(AC){context=new AC();gain=context.createGain();gain.gain.value=0;source=context.createMediaElementSource(audio);source.connect(gain);gain.connect(context.destination);audio.volume=1;}}catch{gain=null;}}if(context?.state==='suspended')context.resume().catch(()=>{});if(!started)sync();}
function setWorld(next){if(!playlists[next]||next===world)return;world=next;const token=++switchToken;fade(0,.35);setTimeout(()=>{if(token!==switchToken)return;audio.pause();load();started=false;sync();},370);}
button.addEventListener('click',()=>{muted=!muted;render();save();unlock();sync();});slider.addEventListener('input',()=>{volume=Number(slider.value)/100;if(volume>0)muted=false;render();save();unlock();sync();});
audio.addEventListener('ended',()=>{if(loadedWorld!==world)return;positions[world]=(positions[world]+1)%playlists[world].length;load();started=false;sync();});
document.addEventListener('pointerdown',unlock,true);document.addEventListener('keydown',unlock,true);document.addEventListener('click',()=>{if(active()&&!started)unlock();},false);
let lastActive=active();function check(){const now=active();if(now!==lastActive){lastActive=now;sync();}}new MutationObserver(check).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open','class']});document.addEventListener('visibilitychange',check);document.addEventListener('close',()=>setTimeout(check,0),true);window.portfolioMusic={setWorld};render();
})();
