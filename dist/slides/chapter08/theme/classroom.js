/* Optional presenter bridge. No connection until course.classroom-url is set. */
(()=>{'use strict';function ready(){if(!window.Reveal?.isReady())return setTimeout(ready,40);
 const slides=[...document.querySelectorAll('.mc-slide')].filter(s=>s.querySelector('.classroom-slot[data-presenter-url]'));
 const frames=new Map();slides.forEach(s=>s.classList.add('qo-classroom-inline'));
 function update(){const current=Reveal.getCurrentSlide();
  if(slides.includes(current)&&!frames.has(current)){
   const slot=current.querySelector('.classroom-slot'),url=new URL(slot.dataset.presenterUrl);
   url.searchParams.set('question',current.id);const room=new URLSearchParams(location.search).get('classroom');if(room&&/^[A-F0-9]{12}$/.test(room))url.searchParams.set('room',room);
   const frame=document.createElement('iframe');frame.title='课堂扫码作答';frame.src=url.href;frame.setAttribute('scrolling','no');
   frames.set(current,{frame,origin:url.origin});slot.append(frame);frame.addEventListener('load',update);
  }
  for(const [slide,{frame,origin}]of frames)frame.contentWindow?.postMessage({type:'qo-classroom-visibility',active:slide===current},origin);
 }
 Reveal.on('slidechanged',update);window.addEventListener('message',event=>{const slide=Reveal.getCurrentSlide(),entry=frames.get(slide);
  if(!entry||event.source!==entry.frame.contentWindow||event.origin!==entry.origin||!['qo-classroom-return-focus','qo-classroom-started'].includes(event.data?.type))return;
  if(event.data.type==='qo-classroom-started'){Reveal.navigateFragment(-1);for(const option of slide.querySelectorAll('.mc-option')){option.classList.remove('selected');option.setAttribute('aria-pressed','false');}}
  slide.tabIndex=-1;slide.focus({preventScroll:true});
 });update();
}ready();})();
