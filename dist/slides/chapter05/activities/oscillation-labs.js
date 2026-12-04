(() => {
  'use strict';
  const tau = 2 * Math.PI;
  const blue = '#126699', orange = '#aa5628', teal = '#08786c', ink = '#345568', grid = '#ccdae1';

  const fmt = (v, digits = 2) => (Math.abs(v) < 0.5 * 10 ** -digits ? 0 : v).toFixed(digits);
  const label = (x, y, value, align = 'middle', color = ink) =>
    '<text x="'+x+'" y="'+y+'" text-anchor="'+align+'" fill="'+color+'" font-size="18">'+value+'</text>';
  const line = (x1,y1,x2,y2,color,width=1.5,dash='') =>
    '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+color+'" stroke-width="'+width+'" stroke-dasharray="'+dash+'"/>';
  const dot = (x,y,color,r=5) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'"/>';
  const segment = (d,color,width=3,dash='') =>
    '<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-dasharray="'+dash+'" stroke-linejoin="round"/>';
  function arrow(x1,y1,x2,y2,color,width=3) {
    const angle = Math.atan2(y2-y1,x2-x1), head = Math.min(13, Math.hypot(x2-x1,y2-y1)*.38);
    if(head<1) return dot(x2,y2,color,3);
    const wing = offset => (x2-head*Math.cos(angle+offset))+','+(y2-head*Math.sin(angle+offset));
    return line(x1,y1,x2,y2,color,width)+segment('M'+wing(.47)+'L'+x2+','+y2+'L'+wing(-.47),color,width);
  }
  function curve(fn,x,y,color,samples=400,dash='',width=3) {
    const points=[];
    for(let i=0;i<=samples;i++) {
      const u=i/samples;
      points.push((i?'L':'M')+x(u).toFixed(2)+','+y(fn(u)).toFixed(2));
    }
    return segment(points.join(''),color,width,dash);
  }
  function frame(ymin,ymax,ys,unit) {
    const x=u=>54+455*u, y=v=>219-(v-ymin)*169/(ymax-ymin);
    let svg=label(55,32,unit,'start')+label(515,274,'t / T','end');
    for(const v of ys) svg+=line(54,y(v),509,y(v),v===0?ink:grid)+label(42,y(v)+6,v,'end');
    for(const [i,t] of ['0','¼','½','¾','1'].entries()) {
      const px=x(i/4);svg+=line(px,50,px,219,grid,1,'3 5')+label(px,247,t);
    }
    return {x,y,svg};
  }
  function legends(entries) {
    return '<span class="osc-legend">'+entries.map(([text,color,dashed])=>
      '<span><i style="border-color:'+color+';border-top-style:'+(dashed?'dashed':'solid')+'"></i>'+text+'</span>').join('')+'</span>';
  }
  function build(root,{task,panels,controls,clockId,footer}) {
    const toolbar='<div class="osc-controls">'+controls+'</div>';
    const controlsMarkup=clockId
      ? '<div class="osc-clock">'+timeControls(clockId)+'</div>'+toolbar
      : toolbar+'<div class="osc-key">'+footer+'</div>';
    root.innerHTML='<p class="osc-task">'+task+'</p><div class="osc-panels">'+panels.map(([name,description])=>
      '<div class="osc-panel"><h3>'+name+'</h3><svg viewBox="0 0 546 284" role="img" aria-label="'+description+'"></svg><div class="osc-read"></div></div>'
    ).join('')+'</div>'+controlsMarkup;
    return {
      get:s=>root.querySelector(s),
      plots:[...root.querySelectorAll('svg')],
      notes:[...root.querySelectorAll('.osc-read')]
    };
  }
  function timeControls(id) {
    return '<button type="button" data-play>播放</button><button type="button" data-reset>复位</button>'+
      '<label for="'+id+'">时刻 t/T</label><input id="'+id+'" type="range" data-time min="0" max="1" step="0.001" value="0"><output data-t>0.000</output>';
  }
  function timeCourse(root,ui,render) {
    let t=0, request=0, playing=false, start=0;
    const play=ui.get('[data-play]'), slider=ui.get('[data-time]');
    function draw() {
      slider.value=t;
      ui.get('[data-t]').textContent=fmt(t,3);
      play.textContent=playing?'暂停':t===1?'重播':'播放';
      render(t);
    }
    function stop() {playing=false;cancelAnimationFrame(request);draw();}
    function set(value) {t=value;stop();}
    function tick(now) {
      if(!playing)return;
      t=Math.min(1,(now-start)/6000);
      if(t===1){stop();return;}
      draw();request=requestAnimationFrame(tick);
    }
    play.onclick=()=>{
      if(playing){stop();return;}
      if(t===1)t=0;
      playing=true;start=performance.now()-6000*t;draw();request=requestAnimationFrame(tick);
    };
    slider.oninput=()=>set(Number(slider.value));
    ui.get('[data-reset]').onclick=()=>set(0);
    const section=root.closest('section');
    const halt=()=>{if(playing)stop();};
    new MutationObserver(()=>{if(!section.classList.contains('present'))halt();})
      .observe(section,{attributes:true,attributeFilter:['class']});
    document.addEventListener('reader-overlay',halt);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)halt();});
    window.addEventListener('pagehide',halt);
    draw();
    return {set,draw,stop};
  }
  function energy(root) {
    const ui=build(root,{
      task:'比较振子两次经过 +0.50 m 的速度和能量，再播放一周期，看动能何时全部转为势能。',
      panels:[['水平弹簧振子的运动','弧线连接墙与振子，箭头表示有向速度'],['动能和势能随时间的变化','随时刻标出两种能量和总能量']],
      controls:'<span>定位到</span><button type="button" data-pos="in">+0.50 m · 向左</button><button type="button" data-pos="out">+0.50 m · 向右</button>'+legends([['动能',blue],['势能',orange,true],['总能量',teal]]),
      clockId:'osc-energy-time'
    });
    const plot=frame(0,4,[0,1,2,3,4],'能量 / J'), kinetic=u=>4*Math.sin(tau*u)**2, potential=u=>4*Math.cos(tau*u)**2;
    ui.plots[0].setAttribute('viewBox','9 13 520 270');
    const visits = [{name:'向左',t:1/6},{name:'向右',t:5/6}];
    ui.notes[0].innerHTML='<strong class="osc-comparison">两次经过 +0.50 m 时的读数</strong>'+visits.map(({name,t})=>
      '<div class="osc-record"><b>'+name+'</b><span>速度 '+fmt(-2*Math.sin(tau*t))+' m/s</span><span>动能 '+
      fmt(kinetic(t))+' J</span><span>势能 '+fmt(potential(t))+' J</span></div>'
    ).join('');
    const curves=plot.svg+curve(kinetic,plot.x,plot.y,blue)+curve(potential,plot.x,plot.y,orange,400,'8 5')+line(plot.x(0),plot.y(4),plot.x(1),plot.y(4),teal,2.7);
    function draw(t) {
      const pos=Math.cos(tau*t),v=-2*Math.sin(tau*t),px=287+148*pos;
      let spring='M47,137L64,137';
      for(let j=0;j<=21;j++){const x=65+(px-32-65)*j/21;spring+='L'+x+','+(j%2?149:125);}
      spring+='L'+(px-24)+',137';
      let s=label(23,34,'m = 2 kg　 k = 8 N/m　 A = 1 m','start')+line(44,106,44,165,ink,6);
      for(let i=0;i<6;i++)s+=line(32,112+9*i,43,104+9*i,ink);
      s+=segment(spring,ink,2.6)+line(40,165,506,165,ink,2)+line(287,61,287,222,grid,1.7,'5 4');
      s+='<rect x="'+(px-23)+'" y="116" width="46" height="47" rx="4" fill="#d9edf6" stroke="'+blue+'" stroke-width="3"/>'+dot(px,139,blue);
      if(Math.abs(v)>.025)s+=arrow(px,94,px+v*44,94,blue,3.5);
      s+=label(px,78,'v = '+fmt(v)+' m/s','middle',blue);
      s+=line(139,216,435,216,ink)+label(490,247,'x / m');
      for(const v of [-1,-.5,0,.5,1]){const x=287+148*v;s+=line(x,211,x,223,ink)+label(x,246,v);}
      s+=line(px,166,px,217,blue,1.8,'4 4')+dot(px,216,blue)+label(272,277,'当前位移 '+fmt(pos)+' m');
      ui.plots[0].innerHTML=s;
      ui.plots[1].innerHTML=curves+line(plot.x(t),48,plot.x(t),219,ink,1.8,'4 3')+
        dot(plot.x(t),plot.y(kinetic(t)),blue)+dot(plot.x(t),plot.y(potential(t)),orange);
      ui.notes[1].innerHTML='<div>当前动能 '+fmt(kinetic(t))+' J　　势能 '+fmt(potential(t))+' J</div><div>总机械能 4.00 J</div>';
    }
    const clock=timeCourse(root,ui,draw);
    ui.get('[data-pos=in]').onclick=()=>clock.set(visits[0].t);
    ui.get('[data-pos=out]').onclick=()=>clock.set(visits[1].t);
    clock.set(visits[0].t);
  }

  function phasor(root) {
    const ui=build(root,{
      task:'把初相差调到 180°，再改振幅比。看绿色合相量能否缩到零，并在右图核对合位移。',
      panels:[['旋转相量的矢量和','蓝色第一相量与橙色第二相量首尾相接，绿色显示其合量'],['同一时刻的有向位移','两路振动与合振动随时间的曲线及公用游标']],
      controls:'<label>初相差 φ₂ − φ₁ <select data-phase><option value="0">0°</option><option value="60">60°</option><option value="90" selected>90°</option><option value="120">120°</option><option value="180">180°</option></select></label>'+
        '<label>振幅比 A₂/A₁ <select data-ratio><option>0.5</option><option selected>1</option><option>1.5</option></select></label>'+legends([['分振动 1',blue,true],['分振动 2',orange,true],['合振动',teal]]),
      clockId:'osc-phasor-time'
    });
    const plot=frame(-2.6,2.6,[-2,-1,0,1,2],'位移 / A₁');
    function draw(t) {
      const delta=Number(ui.get('[data-phase]').value)*Math.PI/180, ratio=Number(ui.get('[data-ratio]').value);
      const p=tau*t,a=Math.cos(p),b=ratio*Math.cos(p+delta),ai=Math.sin(p),bi=ratio*Math.sin(p+delta);
      const amplitude=Math.hypot(1+ratio*Math.cos(delta),ratio*Math.sin(delta));
      const phase=amplitude<1e-9?'未定义':Math.round(Math.atan2(ratio*Math.sin(delta),1+ratio*Math.cos(delta))*180/Math.PI)+'°';
      const ox=273,oy=141,scale=44;
      const ax=ox+scale*a,ay=oy-scale*ai,bx=ax+scale*b,by=ay-scale*bi;
      let s=line(104,oy,435,oy,grid)+line(ox,28,ox,254,grid)+label(453,oy+6,'实轴')+label(ox+8,20,'虚轴','start');
      for(const n of [-2,-1,1,2]){
        s+=line(ox+n*scale,oy-4,ox+n*scale,oy+4,ink)+label(ox+n*scale,oy+24,n);
        s+=line(ox-4,oy-n*scale,ox+4,oy-n*scale,ink);
      }
      s+=line(bx,by,bx,oy,teal,1.6,'5 4')+arrow(ox,oy,ax,ay,blue,5)+arrow(ax,ay,bx,by,orange,3.3)+arrow(ox,oy,bx,by,teal,2.4);
      s+=label(272,275,'实轴投影 = 位移 / A₁');
      ui.plots[0].innerHTML=s;
      const one=u=>Math.cos(tau*u),two=u=>ratio*Math.cos(tau*u+delta),sum=u=>one(u)+two(u);
      ui.plots[1].innerHTML=plot.svg+curve(one,plot.x,plot.y,blue,260,'9 5')+curve(two,plot.x,plot.y,orange,260,'2 5')+curve(sum,plot.x,plot.y,teal,260)+
        line(plot.x(t),50,plot.x(t),219,ink,1.5,'4 3')+dot(plot.x(t),plot.y(a+b),teal);
      ui.notes[0].textContent='合振幅 '+fmt(amplitude)+' A₁　　合振动初相 '+phase;
      ui.notes[1].textContent='当前位移 / A₁　　'+fmt(a)+' ＋ ('+fmt(b)+') = '+fmt(a+b);
    }
    const clock=timeCourse(root,ui,draw);
    for(const field of ['[data-phase]','[data-ratio]'])ui.get(field).onchange=clock.stop;
    ui.get('[data-reset]').onclick=()=>{ui.get('[data-phase]').value='90';ui.get('[data-ratio]').value='1';clock.set(0);};
  }
  function fourier(root) {
    const ui=build(root,{
      task:'逐次加入方波的高次奇谐波，比较平台与跳变两侧的形状。再单独去掉第三次谐波。',
      panels:[['方波与有限项合成的波形','一个周期中目标方波的两段平台与傅里叶有限和'],['参与合成的振幅谱','直流分量与各正频率正弦分量的振幅，相对方波高度归一']],
      controls:'<span>最高谐波</span>'+[1,3,5,9,15].map(n=>'<button data-order="'+n+'" type="button">'+n+' 次</button>').join('')+'<label><input type="checkbox" data-third checked>保留第三次谐波</label><button type="button" data-reset>复位</button>',
      footer:legends([['理想方波',ink,true],['有限项合成',teal],['直流分量',orange]])+'<span>方波高度为 A，占空比为 ½。</span>'
    });
    let highest=1,keepThird=true;
    function draw() {
      const third=ui.get('[data-third]');third.disabled=highest<3;third.checked=!third.disabled && keepThird;
      for(const b of root.querySelectorAll('[data-order]'))b.setAttribute('aria-pressed',String(Number(b.dataset.order)===highest));
      const included=[];
      for(let n=1;n<=highest;n+=2){if(n!==3||third.checked)included.push(n);}
      const term=n=>2/(Math.PI*n);
      const sum=u=>included.reduce((total,n)=>total+term(n)*Math.sin(tau*n*u),.5);
      // Retaining just the fundamental and higher terms but omitting n=3 can
      // exceed the ordinary full partial sums; choose one scale for all states.
      const shape=frame(-.4,1.4,[0,.5,1],'位移 / A');
      const levels=line(shape.x(0),shape.y(1),shape.x(.5),shape.y(1),ink,2,'7 5')+
        line(shape.x(.5),shape.y(0),shape.x(1),shape.y(0),ink,2,'7 5');
      ui.plots[0].innerHTML=shape.svg+levels+curve(sum,shape.x,shape.y,teal,1000);
      const xs=n=>54+n*29, ys=v=>218-235*v;
      let spec=label(52,33,'分量振幅 / A','start')+label(505,273,'频率 / 基频','end');
      for(const v of [0,.25,.5,.75])spec+=line(52,ys(v),511,ys(v),v===0?ink:grid)+label(43,ys(v)+6,v,'end');
      const dcHeight=218-ys(.5);
      spec+='<rect x="'+(xs(0)-5)+'" y="'+ys(.5)+'" width="10" height="'+dcHeight+'" fill="'+orange+'"/>';
      for(const n of included)spec+='<rect x="'+(xs(n)-5)+'" y="'+ys(term(n))+'" width="10" height="'+(218-ys(term(n)))+'" fill="'+teal+'"/>';
      for(const n of [0,1,3,5,7,9,11,13,15])spec+=label(xs(n),244,n);
      ui.plots[1].innerHTML=spec;
      ui.notes[0].textContent='一个周期内的平均位移为 0.50 A。';
      ui.notes[1].textContent='直流 0.50 A　　奇次谐波 '+included.length+' 项　　第三次 '+fmt(included.includes(3)?term(3):0,3)+' A';
    }
    for(const b of root.querySelectorAll('[data-order]'))b.onclick=()=>{highest=Number(b.dataset.order);draw();};
    ui.get('[data-third]').onchange=event=>{keepThird=event.target.checked;draw();};
    ui.get('[data-reset]').onclick=()=>{highest=1;keepThird=true;draw();};
    draw();
  }
  function init() {
    for(const root of document.querySelectorAll('[data-oscillation]')) {
      ({energy,phasor,fourier})[root.dataset.oscillation](root);
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
