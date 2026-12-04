/* Course media lifecycle. Tests cover isolated Edge headless paths, not OS or hardware. */
(()=>{'use strict';
 function init(){
  if(!window.Reveal?.isReady())return setTimeout(init,40);
  let active=null,fullscreenVideo=null,exitUntil=0;
  const videos=[...document.querySelectorAll('video')];
  const previews=new Map();
  function showPreview(v,show){
   const preview=previews.get(v);
   if(preview)preview.dataset.visible=String(show);
  }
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
   v?.pause();showPreview(v,true);active=null;
   if(document.fullscreenElement?.tagName==='VIDEO')document.exitFullscreen().catch(()=>focusSlide(v));
   else focusSlide(v);
  }
  async function play(v){
   active=v;showPreview(v,false);v.closest('section').dataset.mediaStarted='true';
   delete v.dataset.playError;delete v.dataset.fullscreenError;
   if(v.ended)v.currentTime=0;
   let playback,fullscreen;
   try{playback=Promise.resolve(v.play());}catch(e){playback=Promise.reject(e);}
   try{fullscreen=Promise.resolve(v.requestFullscreen?.());}catch(e){fullscreen=Promise.reject(e);}
   const [p,f]=await Promise.allSettled([playback,fullscreen]);
   if(p.status==='rejected'){
    v.dataset.playError=String(p.reason?.message||p.reason);v.pause();
    showPreview(v,true);
    if(active===v)active=null;
    if(document.fullscreenElement===v)await document.exitFullscreen().catch(()=>{});
    focusSlide(v);requestAnimationFrame(()=>focusSlide(v));
   }
   if(f.status==='rejected'){
    v.dataset.fullscreenError=String(f.reason?.message||f.reason);
    focusSlide(v);
   }
  }
  for(const v of videos){
   const poster=v.getAttribute('poster');
   if(poster){
    const holder=document.createElement('div');
    holder.className='course-video-preview';
    const image=document.createElement('img');
    image.alt='';image.src=poster;image.className='course-video-poster';
    image.setAttribute('aria-hidden','true');
    v.before(holder);holder.append(v,image);previews.set(v,holder);showPreview(v,true);
   }
   v.addEventListener('keydown',e=>{
    if(v.matches(':focus-visible')&&[' ','Spacebar','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','PageUp','PageDown','Home','End'].includes(e.key))e.stopPropagation();
   });
   v.addEventListener('play',()=>{
    for(const other of videos)if(other!==v)other.pause();
    showPreview(v,false);active=v;v.closest('section').dataset.mediaStarted='true';pointerHandoff(v);
   });
   v.addEventListener('pause',()=>{
    if(v.paused&&document.fullscreenElement!==v){showPreview(v,true);if(active===v)active=null;}
   });
   v.addEventListener('playing',()=>showPreview(v,false));
   v.addEventListener('pointerup',()=>pointerHandoff(v));
   v.addEventListener('error',()=>{
    v.dataset.playError=v.error?.message||'media playback failed';showPreview(v,true);
    if(active===v)active=null;
    if(document.fullscreenElement===v)document.exitFullscreen().catch(()=>{});
    focusSlide(v);
   });
   v.addEventListener('ended',()=>{
    showPreview(v,true);
    if(document.fullscreenElement===v)document.exitFullscreen().catch(()=>focusSlide(v));
    else{if(active===v)active=null;focusSlide(v);}
   });
  }
  for(const b of document.querySelectorAll('[data-play-media]'))b.addEventListener('click',()=>play(document.getElementById(b.dataset.playMedia)));
  Reveal.on('slidechanged',e=>{
   for(const v of e.previousSlide?.querySelectorAll('video')||[]){v.pause();showPreview(v,true);}
   active=null;
   if(e.previousSlide)delete e.previousSlide.dataset.mediaStarted;
   if(document.fullscreenElement?.tagName==='VIDEO'){
    exitUntil=Date.now()+350;document.exitFullscreen().catch(()=>{});
   }
  });
  document.addEventListener('fullscreenchange',()=>{
   if(document.fullscreenElement?.tagName==='VIDEO'){
    fullscreenVideo=document.fullscreenElement;active=fullscreenVideo;
    active.closest('section').dataset.mediaStarted='true';
    if(!active.paused)showPreview(active,false);
    pointerHandoff(active);
   }else if(!document.fullscreenElement&&fullscreenVideo){
    const v=fullscreenVideo;fullscreenVideo=null;exitUntil=Date.now()+350;
    v.pause();showPreview(v,true);if(active===v)active=null;focusSlide();
   }
  });
  function launchNext(){
   const slide=Reveal.getCurrentSlide(),v=slide?.querySelector('video');
   if(!v||slide.dataset.mediaStarted)return false;
   play(v);return true;
  }
  document.addEventListener('click',e=>{
   if(e.target.closest('.navigate-right,.navigate-down')&&launchNext()){
    e.preventDefault();e.stopImmediatePropagation();
   }
  },true);
  document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&(active||document.fullscreenElement?.tagName==='VIDEO'||Date.now()<exitUntil)){
    e.preventDefault();e.stopImmediatePropagation();exitVideo();return;
   }
   if(e.target.closest('button,input,textarea,video'))return;
   if(!['ArrowRight','PageDown',' '].includes(e.key))return;
   if(launchNext()){e.preventDefault();e.stopImmediatePropagation();}
  },true);
 }
 init();
})();
(()=>{function ready(){if(!window.Reveal?.isReady())return setTimeout(ready,40);const s=document.querySelector('.closing-slide'),im=s?.querySelector('.source-closing');if(!im)return;const gif=im.getAttribute('data-src')||im.getAttribute('src');Reveal.on('slidechanged',e=>{if(e.currentSlide===s)im.src=gif;else if(e.previousSlide===s)im.src='assets/source/closing-still.png';});}ready();})();
