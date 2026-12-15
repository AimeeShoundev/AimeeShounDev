(() => {
  const world = document.getElementById('portfolioWorld');
  const controls = document.getElementById('worldControls');
  if (!world || !controls) return;
  const toggle = document.createElement('button');
  toggle.id = 'exploreToggle'; toggle.type = 'button';
  toggle.setAttribute('aria-pressed', 'false');
  toggle.textContent = 'Explore world';
  document.body.append(toggle);
  const load=window.forestLoad;
  const loader=document.createElement('div');
  loader.id='forestLoader';loader.hidden=true;
  loader.innerHTML='<section role="dialog" aria-modal="true" aria-labelledby="forestTitle"><strong id="forestTitle">Opening the forest</strong><progress max="100" aria-label="World loading"></progress><div role="status"></div><button type="button" hidden>Retry</button><button type="button">Back to portfolio</button></section>';
  document.body.append(loader);
  const [retry,back]=loader.querySelectorAll('button');
  const bar=loader.querySelector('progress');
  let timer;
  function cancelLoad(){clearTimeout(timer);loader.hidden=true;toggle.focus({preventScroll:true});}
  function progress(){
    if(loader.hidden)return;
    if(load.value===100){clearTimeout(timer);bar.value=100;loader.querySelector('strong').textContent='Ready to explore!';
 setExploring(true);loader.style.pointerEvents='none';const finish=()=>{loader.hidden=true;loader.style.pointerEvents=''};
 if(loader.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)loader.animate([{opacity:1},{opacity:0}],{duration:230}).finished.then(finish,finish);else finish();return;}
    const failed=load.value<0;

    bar.hidden=failed;retry.hidden=!failed;
    bar.value=Math.max(0,load.value);
    loader.querySelector('strong').textContent=failed?'Unable to open the world':'Opening the forest · '+Math.round(bar.value)+'%';
    loader.querySelector('[role=status]').textContent=load.label;
  }
  retry.onclick=()=>location.reload();back.onclick=cancelLoad;
  document.addEventListener('forest-progress',progress);
  function enter(){
    if(load.value===100){setExploring(true);return;}
    loader.hidden=false;progress();back.focus({preventScroll:true});
    clearTimeout(timer);timer=setTimeout(()=>{if(!loader.hidden&&load.value!==100){retry.hidden=false;loader.querySelector('[role=status]').textContent='Loading is taking longer than expected. Retry or go back.'}},20000);
  }
  const layers = new Map();
  let exploring = false, previousFocus = null;
  const movement = new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
  function captureLayers() {
    for (const element of document.body.children) {
      if (['worldTrip','heldKit','aimDot','diveKeys'].includes(element.id)||element === loader || element === world || element === controls || element === toggle || element.id === "discoveryHUD" ||
          ['SCRIPT','STYLE','LINK','DIALOG'].includes(element.tagName)) continue;
      if (!layers.has(element)) layers.set(element, {inert: element.inert});
      element.classList.add('portfolio-fade-layer');
      if (exploring) element.inert = true;
    }
  }
  function setExploring(next) {
    if (next === exploring) return;
    if (next && (world.hidden || !world.querySelector('canvas') || document.querySelector('dialog[open]'))) return;
    if (next) previousFocus = document.activeElement;
    exploring = next;
    document.dispatchEvent(new CustomEvent('portfolio-mode-change'));
    document.body.classList.toggle('is-exploring', exploring);
    captureLayers();
    if (!exploring) for (const [element, state] of layers) element.inert = state.inert;
    toggle.setAttribute('aria-pressed', String(exploring));
    toggle.innerHTML = exploring ? '← Back to portfolio <span>Esc</span>' : 'Explore world';
    toggle.setAttribute('aria-label', exploring ? 'Back to portfolio. Escape also returns.' : 'Explore the world. Fade portfolio panels.');
    if (exploring) toggle.focus({preventScroll:true});
    else if (previousFocus?.isConnected && previousFocus !== document.body) previousFocus.focus({preventScroll:true});
    else toggle.focus({preventScroll:true});
  }
  toggle.addEventListener('click', () => exploring?setExploring(false):enter());
  // Capture early so focus and mode changes finish before the world receives the key.
  window.addEventListener('keydown', event => {
    if(!loader.hidden){if(event.code==='Escape')cancelLoad();return;}
    if (event.code === 'Escape' && exploring && !document.querySelector('dialog[open]')) {setExploring(false); return;}
    if (exploring || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || document.hidden || !document.hasFocus()) return;
    if (!movement.has(event.code) || document.querySelector('dialog[open]')) return;
    if (event.target.closest?.('input,textarea,select,[contenteditable="true"],iframe,[role="tab"],video')) return;
    // Arrow navigation on page buttons remains available to keyboard users.
    if (event.code.startsWith('Arrow') && event.target.closest?.('button,a')) return;
    setExploring(true);
  }, true);
  controls.addEventListener('pointerdown', event => {
    if (event.target.closest('[data-world-key]')) setExploring(true);
  }, true);
  // Rolodex panels added later join the same fade without rebuilding the UI.
  new MutationObserver(captureLayers).observe(document.body, {childList:true});
  captureLayers();
})();
