/* Chapter 08 media lifecycle: native controls, course controls and next-step playback.
   Pausing/exit retains currentTime. An independent preview layer restores the poster. */
(()=>{'use strict';function ready(){if(!window.Reveal?.isReady())return setTimeout(ready,40);
 const videos=[...document.querySelectorAll('video')],previews=new Map();
 let active=null,fullscreenActive=null,exitUntil=0;
 const currentFullscreen=()=>{const e=document.fullscreenElement||document.webkitFullscreenElement;return e?.matches?.('video')?e:e?.querySelector?.('video');};
 const show=(v,visible)=>{const p=previews.get(v);if(p)p.dataset.visible=String(visible);};
 const focusSlide=(v)=>{const s=Reveal.getCurrentSlide();if(v&&v.closest('section')!==s)return;s.tabIndex=-1;s.focus({preventScroll:true});};
 const pointerHandoff=v=>requestAnimationFrame(()=>{if(document.activeElement===v&&!v.matches(':focus-visible')){v.blur();focusSlide(v);}});
 const track=v=>{active=v;v.closest('section').dataset.played='yes';};
 const leaveFullscreen=()=>{exitUntil=Date.now()+350;const v=currentFullscreen()||fullscreenActive||active;v?.pause();show(v,true);active=null;if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>focusSlide(v));else if(document.webkitFullscreenElement)document.webkitExitFullscreen?.();else focusSlide(v);};
 async function play(v,full){
  if(v.ended)v.currentTime=0;track(v);show(v,false);delete v.dataset.playError;delete v.dataset.fullscreenError;
  let playback,fullscreen;try{playback=Promise.resolve(v.play());}catch(e){playback=Promise.reject(e);}
  if(full){try{fullscreen=Promise.resolve(v.requestFullscreen?v.requestFullscreen():v.webkitEnterFullscreen?.());}catch(e){fullscreen=Promise.reject(e);}}
  const [p,f]=await Promise.allSettled([playback,fullscreen]);
  if(p.status==='rejected'){v.dataset.playError=String(p.reason?.message||p.reason);v.pause();show(v,true);if(active===v)active=null;if(currentFullscreen()===v)await document.exitFullscreen?.().catch(()=>{});focusSlide(v);requestAnimationFrame(()=>focusSlide(v));}
  if(f.status==='rejected'){v.dataset.fullscreenError=String(f.reason?.message||f.reason);focusSlide(v);}
 }
 for(const v of videos){
  const frame=document.createElement('div');frame.className='course-video-preview';v.before(frame);frame.append(v);
  const poster=v.getAttribute('poster');if(poster){const im=document.createElement('img');im.src=poster;im.alt='';im.setAttribute('aria-hidden','true');im.className='course-video-poster';frame.append(im);previews.set(v,frame);show(v,true);}
  const bar=document.createElement('div');bar.className='media-controls course-interactive';
  const toggle=document.createElement('button');toggle.textContent='播放 / 暂停';toggle.onclick=()=>v.paused?play(v,false):v.pause();
  const reset=document.createElement('button');reset.textContent='重置';reset.onclick=()=>{v.pause();v.currentTime=0;show(v,true);};
  const full=document.createElement('button');full.textContent='全屏';full.onclick=()=>play(v,true);bar.append(toggle,reset,full);frame.after(bar);
  v.addEventListener('play',()=>{for(const other of videos)if(other!==v)other.pause();track(v);show(v,false);pointerHandoff(v);});
  v.addEventListener('playing',()=>show(v,false));
  v.addEventListener('pause',()=>{show(v,true);if(active===v&&!currentFullscreen()&&fullscreenActive!==v)active=null;});
  v.addEventListener('pointerup',()=>pointerHandoff(v));
  v.addEventListener('keydown',e=>{if(v.matches(':focus-visible')&&[' ','ArrowRight','ArrowLeft','ArrowUp','ArrowDown','PageDown','PageUp','Home','End'].includes(e.key))e.stopPropagation();});
  v.addEventListener('error',()=>{v.dataset.playError=v.error?.message||'media playback failed';show(v,true);if(active===v)active=null;if(currentFullscreen()===v)document.exitFullscreen?.().catch(()=>{});focusSlide(v);});
  v.addEventListener('webkitbeginfullscreen',()=>{fullscreenActive=v;track(v);});
  v.addEventListener('webkitendfullscreen',()=>{v.pause();show(v,true);fullscreenActive=null;active=null;exitUntil=Date.now()+350;focusSlide(v);});
  v.addEventListener('ended',()=>{show(v,true);active=null;if(currentFullscreen()===v)document.exitFullscreen?.().catch(()=>focusSlide(v));else focusSlide(v);});
 }
 Reveal.on('slidechanged',e=>{for(const v of e.previousSlide?.querySelectorAll('video')||[]){v.pause();show(v,true);}if(e.previousSlide)delete e.previousSlide.dataset.played;active=null;if(currentFullscreen()){exitUntil=Date.now()+350;document.exitFullscreen?.().catch(()=>{});}});
 const changed=()=>{const v=currentFullscreen();if(v){fullscreenActive=v;track(v);if(!v.paused)show(v,false);v.blur();focusSlide(v);}else if(fullscreenActive){const old=fullscreenActive;fullscreenActive=null;old.pause();show(old,true);active=null;exitUntil=Date.now()+350;focusSlide(old);}};
 document.addEventListener('fullscreenchange',changed);document.addEventListener('webkitfullscreenchange',changed);
 function launchNext(){const s=Reveal.getCurrentSlide(),v=s?.querySelector('video');if(!v||s.dataset.played==='yes')return false;play(v,true);return true;}
 document.addEventListener('click',e=>{if(e.target.closest('.navigate-right,.navigate-down')&&launchNext()){e.preventDefault();e.stopImmediatePropagation();}},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(active||currentFullscreen()||Date.now()<exitUntil)){e.preventDefault();e.stopImmediatePropagation();leaveFullscreen();return;}if(e.target.closest('button,input,select,textarea,video'))return;if(['ArrowRight','ArrowDown','PageDown',' '].includes(e.key)&&launchNext()){e.preventDefault();e.stopImmediatePropagation();}},true);
 // Keep the chapter's existing closing-GIF lifecycle and Reveal lazy-source handling.
 for(const s of document.querySelectorAll('.closing-slide'))Reveal.on('slidechanged',e=>{const im=s.querySelector('.closing-source img');if(!im)return;const src=im.dataset.courseGif||im.getAttribute('data-src')||im.getAttribute('src')||im.dataset.gifSrc;if(src&&src!=='null'&&src!=='undefined')im.dataset.gifSrc=src;if(e.currentSlide===s&&im.dataset.gifSrc)im.src=im.dataset.gifSrc;else im.removeAttribute('src');});
}ready();})();
