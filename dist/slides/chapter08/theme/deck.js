/* Course UI only; teaching text and answer keys live in QMD. */
(()=>{'use strict';
for(const slide of document.querySelectorAll('.mc-slide')){
 for(const button of slide.querySelectorAll('.mc-option')){
  button.addEventListener('click',()=>{for(const item of slide.querySelectorAll('.mc-option')){item.classList.toggle('selected',item===button);item.setAttribute('aria-pressed',String(item===button));}});
  button.addEventListener('keydown',event=>{if(['Enter',' '].includes(event.key))event.stopPropagation();});
 }
}
function ready(){if(!window.Reveal?.isReady())return setTimeout(ready,40);
 function answers(){for(const slide of document.querySelectorAll('.mc-slide')){
  const answer=slide.querySelector('.mc-answer');const fragment=answer?.closest('.fragment');
  const visible=!!fragment?.classList.contains('visible');
  for(const button of slide.querySelectorAll('.mc-option'))button.classList.toggle('is-correct',visible&&button.dataset.choice===answer.dataset.correct);
 }}
 for(const event of ['fragmentshown','fragmenthidden','slidechanged'])Reveal.on(event,answers);answers();
}ready();
})();
/* Match lectures 4/5: count horizontal pages and align the number beside the native logo. */
(()=>{function ready(){if(!window.Reveal?.isReady())return setTimeout(ready,40);
 const mains=[...document.querySelector('.slides').children].filter(e=>e.tagName==='SECTION');
 Reveal.configure({slideNumber:()=>{const at=Reveal.getIndices();return at.v?[`${at.h+1} · 补充 ${at.v}`,' / ',mains[at.h].querySelectorAll(':scope>section').length-1]:[at.h+1,' / ',mains.length];}});
 const logo=document.querySelector('.reveal .slide-logo'),number=document.querySelector('.reveal .slide-number');
 function align(){if(!logo||!number||!logo.getClientRects().length)return;const box=logo.getBoundingClientRect(),parent=number.offsetParent;if(!parent||!box.width||!box.height)return;const bounds=parent.getBoundingClientRect(),sx=bounds.width/parent.offsetWidth,sy=bounds.height/parent.offsetHeight;number.style.setProperty('--course-page-center',((box.top+box.height/2-bounds.top)/sy-parent.clientTop)+'px');number.style.setProperty('--course-page-right',((bounds.right-box.left)/sx-parent.clientLeft+24)+'px');}
 const schedule=()=>requestAnimationFrame(align);
 if(logo&&number){const ob=new ResizeObserver(schedule);ob.observe(logo);ob.observe(document.querySelector('.reveal'));logo.addEventListener('load',schedule);}
 addEventListener('resize',schedule);document.fonts.ready.then(schedule);Reveal.on('resize',schedule);Reveal.on('slidechanged',schedule);document.addEventListener('fullscreenchange',schedule);schedule();
 window.courseDeckReady=true;
}ready();})();
