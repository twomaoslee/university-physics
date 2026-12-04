(() => {
  'use strict';
  const blue='#116b9a', orange='#A45327', green='#117261', ink='#355669', grid='#cbdce5';
  const tau=2*Math.PI;
  const num=(x, digits=2)=>(Math.abs(x)<0.5*10**(-digits)?0:x).toFixed(digits);
  function tag(x,y,caption,anchor='middle',color=ink,size=18) {
    return '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+color+'" font-size="'+size+'">'+caption+'</text>';
  }
  function line(x1,y1,x2,y2,color=grid,width=1.5,dash='') {
    return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+color+'" stroke-width="'+width+'" stroke-dasharray="'+dash+'"/>';
  }
  function dot(x,y,r,color,edge=color) {
    return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+edge+'" stroke-width="2" fill="'+color+'"/>';
  }
  function curve(points,color,width,dash='') {
    return '<polyline points="'+points.map(([x,y])=>num(x,2)+','+num(y,2)).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linejoin="round" stroke-dasharray="'+dash+'"/>';
  }
  function panel(title,field,aria) {
    return '<div class="wx-panel"><h3>'+title+'</h3><svg viewBox="0 0 550 291" data-plot="'+field+'" role="img" aria-label="'+aria+'"></svg><p class="wx-read" data-read="'+field+'"></p></div>';
  }
  function button(attr,title){return '<button type="button" '+attr+'>'+title+'</button>';}
  function controlsTime(id,max,extra) {
    return button('data-play','播放')+button('data-reset','复位')+extra+
      '<label for="'+id+'">时刻</label><input id="'+id+'" data-clock type="range" min="0" max="'+max+'" step="0.005" value="0"><output data-time></output>';
  }
  function display(root,prompt,panels,controls) {
    root.innerHTML='<p class="wx-prompt">'+prompt+'</p><div class="wx-panels">'+panels+'</div><div class="wx-controls">'+controls+'</div>';
  }
  // Each clock is local to its slide. Leaving the slide or opening the reader pauses it.
  function attachClock(root,maximum,draw,configure) {
    let time=0,frame=0,startedAt=0;
    const play=root.querySelector('[data-play]'),slider=root.querySelector('[data-clock]');
    function refresh() {
      draw(time);slider.value=time;root.querySelector('[data-time]').textContent=num(time)+' s';
      play.textContent=frame?'暂停':time===maximum?'重播':'播放';
    }
    function pause() {cancelAnimationFrame(frame);frame=0;}
    function seek(t) {pause();time=Math.min(maximum,Math.max(0,t));refresh();}
    function tick(now) {
      time=Math.min(maximum,(now-startedAt)/1900);
      frame=time===maximum?0:requestAnimationFrame(tick);
      refresh();
    }
    slider.oninput=e=>seek(Number(e.target.value));
    play.onclick=()=>{
      if(frame){pause();refresh();return;}
      if(time===maximum)time=0;
      startedAt=performance.now()-time*1900;frame=requestAnimationFrame(tick);refresh();
    };
    root.querySelector('[data-reset]').onclick=()=>seek(0);
    configure(seek,()=>time,refresh);
    const halt=()=>{if(frame){pause();refresh();}};
    const slide=root.closest('section');
    if(slide)new MutationObserver(()=>{if(!slide.classList.contains('present'))halt();})
      .observe(slide,{attributes:true,attributeFilter:['class']});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)halt();});
    document.addEventListener('reader-overlay',halt);
    refresh();
  }
  function axesX(x, ticks, caption,axisY=227) {
    let out=line(x(ticks[0]),axisY,x(ticks[ticks.length-1]),axisY,ink);
    for(const t of ticks)out+=line(x(t),axisY-3,x(t),axisY+4,ink)+tag(x(t),axisY+23,t);
    return out+tag(532,283,caption,'end');
  }

  function medium(root) {
    const panels=panel('横波 · 追踪波峰','transverse','绳上质点上下运动，空心标记追踪同一个波峰')+
      panel('纵波 · 追踪密部','longitudinal','蓝点标记左右往复的介质质点，蓝虚线标出它的平衡位置，橙实线跟踪同一密部中心');
    display(root,'两列波均向右传播，周期为 2 s。看蓝点标记的质点和橙色标记的波峰、密部各怎样移动。',panels,
      controlsTime('wx-medium-clock',2,button('data-quarter','前进 ¼ 周期')+button('data-cycle','一个周期后')));
    const x=value=>32+114*value, equilibrium=1, amp=.18;
    const axis=axesX(x,[0,1,2,3,4],'水平位置 / m');
    function draw(t) {
      const feature=1+t; // wavelength 2 m and period 2 s
      const phase=q=>Math.PI*(q-feature);
      const y=q=>135-55*Math.cos(phase(q));
      const displaced=q=>q-amp*Math.sin(phase(q));
      let transverse=axis+line(x(0),135,x(4),135,grid,1.5,'5 5')+tag(492,141,'平衡线','start',ink,18);
      transverse+=curve(Array.from({length:181},(_,i)=>[x(i/45),y(i/45)]),blue,3);
      for(let i=0;i<=32;i++)transverse+=dot(x(i/8),y(i/8),3,'#337c9d');
      transverse+=line(x(equilibrium),135,x(equilibrium),y(equilibrium),blue,2,'4 4')+
        dot(x(equilibrium),y(equilibrium),6.5,blue,'white')+
        dot(x(feature),y(feature),11,'none',orange)+tag(x(feature),55,'波峰','middle',orange);
      let longitudinal=axis+line(x(0),144,x(4),144,grid,1.5,'5 5')+tag(x(equilibrium),211,'平衡位置','middle',blue,18);
      for(let i=-3;i<=67;i++){
        const q=i/16,pos=x(displaced(q));if(pos<x(0)||pos>x(4))continue;
        longitudinal+=line(pos,107,pos,181,'#5989a4',2.6);
      }
      longitudinal+=line(x(equilibrium),87,x(equilibrium),199,blue,1.5,'4 4')+
        line(x(feature),75,x(feature),104,orange,2)+tag(x(feature),64,'密部中心','middle',orange)+
        dot(x(displaced(equilibrium)),144,6.5,blue,'white');
      root.querySelector('[data-plot="transverse"]').innerHTML=transverse;
      root.querySelector('[data-plot="longitudinal"]').innerHTML=longitudinal;
      root.querySelector('[data-read="transverse"]').textContent='质点横坐标 1.00 m　　波峰 '+num(feature)+' m';
      root.querySelector('[data-read="longitudinal"]').textContent='质点横坐标 '+num(displaced(equilibrium))+' m　　密部 '+num(feature)+' m';
    }
    attachClock(root,2,draw,(seek,time)=>{
      root.querySelector('[data-quarter]').onclick=()=>seek(time()>=2?0:time()+.5);
      root.querySelector('[data-cycle]').onclick=()=>seek(2);
    });
  }

  function pulse(root) {
    const panels=panel('固定端 · 夹头','fixed','相同入射脉冲在固定端的反射')+
      panel('自由端 · 光滑竖杆上的轻环','free','相同入射脉冲在自由端的反射');
    const extra=button('data-contact','脉冲中心到端点')+button('data-after','反射后')+
      '<label><input data-parts type="checkbox">显示分波</label>';
    display(root,'把同一个向上的脉冲送向两种端点。停在端点，再看返回的脉冲怎样经过原处。',panels,
      controlsTime('wx-pulse-clock',3,extra));
    const x=v=>490+195*v, y=v=>137-43*v;
    const pulseShape=z=>Math.abs(z)>=.45?0:.5*(1+Math.cos(Math.PI*z/.45));
    const samples=Array.from({length:251},(_,j)=>-2.25+2.25*j/250);
    function draw(t) {
      const arrival=-1.5+t;
      const incoming=q=>pulseShape(q-arrival), image=q=>pulseShape(q+arrival);
      for(const [field,sign] of [['fixed',-1],['free',1]]) {
        const total=q=>incoming(q)+sign*image(q);
        const makePath=(fn,c,w,dash)=>curve(samples.map(q=>[x(q),y(fn(q))]),c,w,dash);
        let out=tag(38,25,'位移 / A','start')+axesX(x,[-2,-1.5,-1,-.5,0],'弦上坐标 x / m',230);
        const legend=root.querySelector('[data-parts]').checked?'绿实线 合波　蓝虚线 入射　橙点线 反射':'实际弦形';
        out+=tag(530,25,legend,'end',ink,18);
        for(const v of [-2,-1,0,1,2]){
          out+=line(x(-2.25),y(v),x(0),y(v),v===0?'#93adbc':grid,1)+tag(43,y(v)+6,v,'end');
        }
        out+=line(x(-1.5),44,x(-1.5),225,orange,1.5,'3 5')+
          line(x(0),35,x(0),228,'#69828f',5);
        if(field==='fixed')out+='<rect x="487" y="124" width="16" height="26" rx="2" fill="#617b8b"/>';
        out+=makePath(total,green,4.5,'');
        if(root.querySelector('[data-parts]').checked){
          out+=makePath(incoming,blue,2.5,'9 6')+makePath(q=>sign*image(q),orange,2.5,'2 5');
        }
        out+=dot(x(-1.5),y(total(-1.5)),5,orange,'white');
        out+=field==='fixed'?dot(x(0),y(0),4,'#37586c'):
          '<ellipse cx="490" cy="'+y(total(0))+'" rx="9" ry="6" stroke="'+orange+'" fill="white" stroke-width="3"/>';
        root.querySelector('[data-plot="'+field+'"]').innerHTML=out;
        root.querySelector('[data-read="'+field+'"]').textContent='端点 '+num(total(0))+' A　　原处（−1.5 m） '+num(total(-1.5))+' A';
      }
    }
    attachClock(root,3,draw,(seek,time,refresh)=>{
      root.querySelector('[data-contact]').onclick=()=>seek(1.5);
      root.querySelector('[data-after]').onclick=()=>seek(3);
      root.querySelector('[data-parts]').onchange=refresh;
    });
  }

  function mach(root) {
    const panels=panel('声源、波面与共同切线','waves','四个球面波的轴截面，超声速时画出切线和马赫角')+
      panel('马赫角随声源速率的变化','geometry','横轴是声源速率与声速之比，纵轴是锥面母线与后向轴的夹角');
    const choices=[.5,1,2];
    const quick=choices.map(v=>button('data-speed="'+v+'" aria-pressed="false"',String(v))).join('');
    display(root,'声源向右运动，每秒发声一次。观察橙色声源后方的夹角，降低声源速率，看马赫锥何时消失。',panels,
      '<label for="wx-mach-speed">声源速率 / 声速</label>'+quick+
      '<input type="range" id="wx-mach-speed" min="0" max="2.5" step="0.05" value="2"><output data-ratio></output>'+button('data-restore','复位'));
    const slider=root.querySelector('input');
    const circle=(cx,cy,r,c,w)=>'<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>';
    const angle=m=>Math.asin(1/m)*180/Math.PI;
    const mx=m=>55+174*m, ay=a=>214-1.82*a;
    function angleChart() {
      let out='<rect x="'+mx(0)+'" y="'+ay(90)+'" width="174" height="'+(ay(0)-ay(90))+'" fill="#eef2f4"/>';
      for (const a of [0,30,60,90])
        out+=line(mx(0),ay(a),mx(2.5),ay(a),grid,1)+tag(mx(0)-10,ay(a)+5,a,'end');
      for (const m of [0,.5,1,1.5,2,2.5])
        out+=line(mx(m),ay(0)-2,mx(m),ay(0)+5,ink)+tag(mx(m),ay(0)+24,m);
      out+=line(mx(0),ay(90),mx(0),ay(0),ink)+line(mx(0),ay(0),mx(2.5),ay(0),ink)+
        line(mx(1),ay(0),mx(1),ay(90),ink,1.4,'4 4')+tag(18,25,'马赫角 μ / °','start')+
        tag(514,270,'声源速率 / 声速　M','end')+tag(mx(.52),ay(47),'无马赫锥','middle',ink,18);
      // Parameterizing by angle keeps the curve smooth near the sonic limit.
      const low=angle(2.5),points=Array.from({length:101},(_,i)=>{
        const a=low+(90-low)*i/100;return [mx(1/Math.sin(a*Math.PI/180)),ay(a)];
      });
      return out+curve(points,green,3)+dot(mx(1),ay(90),4,'white',green);
    }
    const angleGrid=angleChart();
    function draw() {
      const m=Number(slider.value), supersonic=m>1,mu=supersonic?Math.asin(1/m):0;
      const r=105,cy=133,cx=247-r*(Math.max(1,m)-1)/2,sx=cx+r*m;
      let waves=line(16,cy,520,cy,grid,1.7,'5 5');
      for(let j=0;j<4;j++){
        const x=cx+r*m*j/4;
        waves+=circle(x,cy,r*(1-j/4),j===0?blue:'#82aabe',j===0?3:2)+dot(x,cy,2.8,blue);
      }
      waves+=line(cx,cy,sx,cy,orange,2);
      let angleState=angleGrid, result;
      if(supersonic){
        const tx=cx+r/m, dy=r*Math.sqrt(1-1/m**2), ty=cy-dy;
        waves+=line(sx,cy,tx,ty,green,3)+line(sx,cy,tx,cy+dy,green,3)+line(cx,cy,tx,ty,blue,2.5);
        const radiusUnit=[-1/m, Math.sqrt(1-1/m**2)];
        const tangentUnit=[radiusUnit[1], -radiusUnit[0]];
        const mark=Math.min(9,r*Math.sqrt(m*m-1)/4);
        const a=[tx+mark*radiusUnit[0],ty+mark*radiusUnit[1]];
        const b=[tx+mark*tangentUnit[0],ty+mark*tangentUnit[1]];
        waves+=line(a[0],a[1],a[0]+b[0]-tx,a[1]+b[1]-ty,ink,1.5)+line(a[0]+b[0]-tx,a[1]+b[1]-ty,b[0],b[1],ink,1.5);
        const arcR=Math.min(45,r*Math.sqrt(m*m-1)*.65);
        waves+='<path d="M'+(sx-arcR)+' '+cy+' A'+arcR+' '+arcR+' 0 0 1 '+(sx-arcR*Math.cos(mu))+' '+(cy-arcR*Math.sin(mu))+'" fill="none" stroke="'+orange+'" stroke-width="2.2"/>'+
          tag(sx-(arcR+14)*Math.cos(mu/2),cy-(arcR+14)*Math.sin(mu/2)-2,'μ','middle',orange,19);
        angleState+=line(mx(m),ay(0),mx(m),ay(angle(m)),orange,1.5,'4 4')+dot(mx(m),ay(angle(m)),6,orange,'white');
        result='sin μ = 声程 / 声源路程 = 1/M　　μ = '+num(angle(m),1)+'°';
      }else{
        angleState+=line(mx(m),ay(0)-8,mx(m),ay(0)+3,orange,4);
        if(m===1){
          waves+=line(sx,14,sx,250,green,2.5);
          result='声源恰在波面上，所有波面在前端相切。';
        }else result='声源在先前的波面内，无法从声源引出切线。';
      }
      waves+=dot(sx,cy,6,orange,'white')+tag(270,272,'蓝点为发声位置，橙点为 4 s 时的声源');
      root.querySelector('[data-plot="waves"]').innerHTML=waves;
      root.querySelector('[data-plot="geometry"]').innerHTML=angleState;
      root.querySelector('[data-read="waves"]').textContent='声速 340 m/s　声程 1360 m　声源路程 '+(1360*m).toFixed(0)+' m';
      root.querySelector('[data-read="geometry"]').textContent=result;
      root.querySelector('[data-ratio]').textContent=num(m);
      root.querySelectorAll('[data-speed]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.speed===m)));
    }
    root.querySelectorAll('[data-speed]').forEach(b=>b.onclick=()=>{slider.value=b.dataset.speed;draw();});
    root.querySelector('[data-restore]').onclick=()=>{slider.value=2;draw();};
    slider.oninput=draw;draw();
  }

  const activities={medium,pulse,mach};
  function init() {
    document.querySelectorAll('[data-wave-experiment]').forEach(root=>{
      const make=activities[root.dataset.waveExperiment];if(make)make(root);
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
