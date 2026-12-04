/* Mouse operates the lab; completed pointer actions return keyboard navigation
   to the current slide. Keyboard/Tab activation keeps native control focus. */
(()=>{
 'use strict';
 const controls='button,select,input[type="range"],input[type="checkbox"],input[type="radio"]';
 let pressed, pointerSelect;
 function control(target){
  const element=target instanceof Element?target.closest(controls):null;
  return element?.closest('.s-lab,.mc-slide,.course-interactive')?element:null;
 }
 function returnToSlide(element){
  if(!element?.isConnected||!element.contains(document.activeElement))return;
  const slide=element.closest('section.lecture-slide');
  if(!slide||window.Reveal?.getCurrentSlide()!==slide)return;
  slide.tabIndex=-1;
  slide.focus({preventScroll:true});
 }
 document.addEventListener('pointerdown',event=>{pressed=control(event.target);pointerSelect=pressed?.tagName==='SELECT'?pressed:null;},true);
 document.addEventListener('pointerup',()=>{
  const element=pressed;pressed=null;
  if(element&&element.tagName!=='SELECT')requestAnimationFrame(()=>returnToSlide(element));
 },true);
 document.addEventListener('keydown',()=>{pointerSelect=null;},true);
 document.addEventListener('change',event=>{const element=control(event.target);if(element&&element===pointerSelect){pointerSelect=null;queueMicrotask(()=>returnToSlide(element));}},true);
 document.addEventListener('pointercancel',()=>{pressed=null;},true);
 document.addEventListener('click',event=>{
  // Native keyboard activation and programmatic click have detail 0.
  if(event.detail>0){const element=control(event.target);if(element&&element.tagName!=='SELECT')queueMicrotask(()=>returnToSlide(element));}
 },true);
})();
