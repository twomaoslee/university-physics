/* Native classroom controls; mathematical kernels are shared with the notes. */
(()=>{'use strict';
const P=window.CourseExamplePhysics,NS='http://www.w3.org/2000/svg';
function add(svg,tag,attrs,text){const el=document.createElementNS(NS,tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));if(text!==undefined)el.textContent=text;svg.append(el);return el;}
function frame(svg,o){svg.replaceChildren();const left=78,right=558,top=15,bottom=225,x=v=>left+(v-o.min)/(o.max-o.min)*(right-left),y=v=>bottom-v/o.ymax*(bottom-top);
 for(const v of o.yticks){add(svg,'line',{x1:left,x2:right,y1:y(v),y2:y(v),stroke:'#dce5ed','stroke-width':1.4});add(svg,'text',{x:left-12,y:y(v)+10,'text-anchor':'end',fill:'#607487'},Number(v.toFixed(2)).toString());}
 for(const v of o.xticks)add(svg,'text',{x:x(v),y:bottom+38,'text-anchor':'middle',fill:'#607487'},v.toString());
 add(svg,'line',{x1:left,x2:right,y1:bottom,y2:bottom,stroke:'#93a8ba','stroke-width':2});add(svg,'text',{x:right,y:288,'text-anchor':'end',fill:'#607487'},o.label);return{x,y,bottom};}
function curve(svg,f,fn,min,max,col,dash=''){let d='';for(let i=0;i<=300;i++){const v=min+(max-min)*i/300;d+=(i?' L':'M')+f.x(v).toFixed(2)+','+f.y(fn(v)).toFixed(2);}add(svg,'path',{d,fill:'none',stroke:col,'stroke-width':4,'stroke-dasharray':dash});}
const fmt=x=>(Math.abs(x)<.005?0:x).toFixed(2);
for(const lab of document.querySelectorAll('.s-lab')){
 const q=s=>lab.querySelector(s),out=n=>q('[data-output="'+n+'"]');
 lab.querySelectorAll('button,input').forEach(el=>el.addEventListener('keydown',event=>event.stopPropagation()));
 if(lab.dataset.lab==='vacuum'){
  let values=[];function draw(){const h=P.histogram(values),m=P.moments(values),svg=q('[data-plot=field]'),max=Math.max(.6,Math.ceil(Math.max(...h.densities)*5)/5),f=frame(svg,{min:-4,max:4,ymax:max,yticks:[0,max/2,max],xticks:[-4,-2,0,2,4],label:'X'});
   h.densities.forEach((d,i)=>add(svg,'rect',{x:f.x(-4+i*.25)+1,y:f.y(d),width:f.x(-4+(i+1)*.25)-f.x(-4+i*.25)-2,height:f.bottom-f.y(d),fill:'#3a81b8'}));
   const e=q('[data-plot=energy]'),ef=frame(e,{min:0,max:1,ymax:1.12,yticks:[0,.5,1],xticks:[0,.5,1],label:'ε'});
   if(values.length){add(e,'line',{x1:ef.x(.5),x2:ef.x(.5),y1:ef.bottom,y2:ef.y(1),stroke:'#0070c0','stroke-width':5});add(e,'circle',{cx:ef.x(.5),cy:ef.y(1),r:7,fill:'#0070c0'});}
   out('count').textContent='每组 '+values.length.toLocaleString()+' 次';out('field-stat').textContent=values.length?'均值 '+fmt(m.mean)+' · 方差 '+fmt(m.variance):'增加样本后显示均值与方差';out('energy-stat').textContent=values.length?'均值 0.50 · 方差 0.00':'增加样本后显示均值与方差';out('footer').textContent=values.length?'图外 '+h.outside+' 个场读数仍计入统计；样本方差按 N 归一。':'先增加样本；比较平均值与读数的分散程度。';lab.querySelectorAll('[data-count]').forEach(b=>b.disabled=values.length>=20000);}
  lab.querySelectorAll('[data-count]').forEach(b=>b.addEventListener('click',()=>{const n=Math.min(+b.dataset.count,20000-values.length);for(let i=0;i<n;i++)values.push(P.normalSample());draw();}));q('[data-reset]').addEventListener('click',()=>{values=[];draw();});draw();
 }else{
  function draw(phi){const angle=phi*Math.PI/180,c=q('[data-plot=counts]'),cf=frame(c,{min:-.6,max:2.6,ymax:.65,yticks:[0,.25,.5],xticks:[0,1,2],label:'n'});
   [0,1,2].forEach(n=>{const prob=n===1?0:.5;add(c,'rect',{x:cf.x(n)-28,y:cf.y(prob),width:23,height:cf.bottom-cf.y(prob),fill:'#0070c0'});add(c,'rect',{x:cf.x(n)+5,y:cf.y(prob),width:23,height:cf.bottom-cf.y(prob),fill:'#cbd3db',stroke:'#717f8e','stroke-dasharray':'5 4'});});
   const s=q('[data-plot=quadrature]'),f=frame(s,{min:-6,max:6,ymax:.65,yticks:[0,.3,.6],xticks:[-6,-3,0,3,6],label:'X'});curve(s,f,x=>P.superpositionDensity(x,angle),-6,6,'#0070c0');curve(s,f,P.mixtureDensity,-6,6,'#717f8e','9 6');q('input').value=phi;out('phase').textContent=phi+'°';out('count-stat').textContent='B、C：0与2各占一半';out('field-stat').textContent='方差：B '+fmt(P.variance(angle))+' · C 3.00';}
  q('input').addEventListener('input',e=>draw(+e.target.value));lab.querySelectorAll('[data-phase]').forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.phase)));draw(0);
 }
}
})();
