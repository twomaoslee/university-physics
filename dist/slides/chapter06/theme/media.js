/* Course media lifecycle; chapter-local operation evidence is recorded separately. */
(()=>{'use strict';
 function init(){
  if(!window.Reveal?.isReady())return setTimeout(init,40);
  let active=null,fullscreenVideo=null,exitUntil=0;
  const videos=[...document.querySelectorAll('video')];
  // A pointer-transparent poster restores the specified preview without load()/time reset.
  for(const v of videos){
   const wrapper=document.createElement('div');wrapper.className='media-preview';wrapper.dataset.preview='true';
   v.before(wrapper);wrapper.append(v);
   const poster=document.createElement('img');poster.className='media-poster';poster.src=v.poster;poster.alt='';poster.setAttribute('aria-hidden','true');wrapper.append(poster);
  }
  function preview(v,show){if(v?.parentElement?.classList.contains('media-preview'))v.parentElement.dataset.preview=String(show);}
  function pauseOthers(v){for(const other of videos)if(other!==v){other.pause();preview(other,true);}}
  function focusSlide(v){
   const slide=Reveal.getCurrentSlide();
   if(v&&v.closest('section')!==slide)return;
   slide.tabIndex=-1;slide.focus({preventScroll:true});
  }
  function pointerHandoff(v){requestAnimationFrame(()=>{
   if(document.activeElement===v&&!v.matches(':focus-visible')){v.blur();focusSlide(v);}
  });}
  function exitVideo(){
   exitUntil=Date.now()+350;
   const v=document.fullscreenElement?.tagName==='VIDEO'?document.fullscreenElement:active;
   v?.pause();preview(v,true);active=null;
   if(document.fullscreenElement?.tagName==='VIDEO')document.exitFullscreen().catch(()=>focusSlide(v));
   else focusSlide(v);
  }
  async function play(v){
   pauseOthers(v);preview(v,false);active=v;v.closest('section').dataset.mediaStarted='true';
   delete v.dataset.playError;delete v.dataset.fullscreenError;
   if(v.ended)v.currentTime=0;
   let playback,fullscreen;
   try{playback=Promise.resolve(v.play());}catch(e){playback=Promise.reject(e);}
   try{fullscreen=Promise.resolve(v.requestFullscreen?.());}catch(e){fullscreen=Promise.reject(e);}
   const [p,f]=await Promise.allSettled([playback,fullscreen]);
   if(p.status==='rejected'){
    v.dataset.playError=String(p.reason?.message||p.reason);v.pause();
    if(active===v)active=null;
    if(document.fullscreenElement===v)document.exitFullscreen().catch(()=>{});
    focusSlide(v);
   }
   if(f.status==='rejected'){
    v.dataset.fullscreenError=String(f.reason?.message||f.reason);
    focusSlide(v);
   }
  }
  for(const v of videos){
   v.addEventListener('pause',()=>{if(document.fullscreenElement!==v)preview(v,true);});
   v.addEventListener('pointerup',()=>pointerHandoff(v));
   v.addEventListener('keydown',e=>{
    if(v.matches(':focus-visible')&&[' ','Spacebar','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','PageUp','PageDown','Home','End'].includes(e.key))e.stopPropagation();
   });
   v.addEventListener('play',()=>{pauseOthers(v);preview(v,false);active=v;v.closest('section').dataset.mediaStarted='true';pointerHandoff(v);});
   v.addEventListener('error',()=>{
    v.dataset.playError=v.error?.message||'media playback failed';
    if(active===v)active=null;
    if(document.fullscreenElement===v)document.exitFullscreen().catch(()=>{});
    focusSlide(v);
   });
   v.addEventListener('ended',()=>{
    preview(v,true);
    if(document.fullscreenElement===v)document.exitFullscreen().catch(()=>focusSlide(v));
    else{if(active===v)active=null;focusSlide(v);}
   });
  }
  for(const b of document.querySelectorAll('[data-play-media]'))b.addEventListener('click',()=>play(document.getElementById(b.dataset.playMedia)));
  Reveal.on('slidechanged',e=>{
   for(const v of videos){v.pause();preview(v,true);}
   active=null;
   if(e.previousSlide)delete e.previousSlide.dataset.mediaStarted;
   if(document.fullscreenElement?.tagName==='VIDEO'){
    exitUntil=Date.now()+350;document.exitFullscreen().catch(()=>{});
   }
  });
  document.addEventListener('fullscreenchange',()=>{
   if(document.fullscreenElement?.tagName==='VIDEO'){
    fullscreenVideo=document.fullscreenElement;active=fullscreenVideo;
    active.closest('section').dataset.mediaStarted='true';pointerHandoff(active);
   }else if(!document.fullscreenElement&&fullscreenVideo){
    const v=fullscreenVideo;fullscreenVideo=null;exitUntil=Date.now()+350;
    v.pause();preview(v,true);if(active===v)active=null;focusSlide();
   }
  });
  document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&(active||document.fullscreenElement?.tagName==='VIDEO'||Date.now()<exitUntil)){
    e.preventDefault();e.stopImmediatePropagation();exitVideo();return;
   }
   if(e.target.closest('button,input,textarea,video'))return;
   if(!['ArrowRight','PageDown',' '].includes(e.key))return;
   const s=Reveal.getCurrentSlide(),v=s?.querySelector('video');
   if(v&&!s.dataset.mediaStarted){e.preventDefault();e.stopImmediatePropagation();play(v);}
  },true);
 }
 init();
})();
(()=>{function ready(){if(!window.Reveal?.isReady())return setTimeout(ready,40);const s=document.querySelector('.closing-slide'),im=s?.querySelector('.source-closing');if(!im)return;const gif=im.getAttribute('data-src')||im.getAttribute('src');Reveal.on('slidechanged',e=>{if(e.currentSlide===s)im.src=gif;else if(e.previousSlide===s)im.src='assets/source/closing-still.png';});}ready();})();
