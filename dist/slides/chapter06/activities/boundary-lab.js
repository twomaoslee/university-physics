(() => {
  const tau=2*Math.PI, blue='#146d9e', orange='#ae5925', green='#087662';
  const X=x=>57+440*(x+1), Y=y=>122-42*y;
  function txt(x,y,s,a='middle'){return '<text x="'+x+'" y="'+y+'" text-anchor="'+a+'" font-size="17" fill="#385566">'+s+'</text>';}
  function path(fn,col,dash,width){
    let d='';
    for(let j=0;j<=250;j++){const x=j/250-1;d+=(j?'L':'M')+X(x).toFixed(2)+' '+Y(fn(x)).toFixed(2);}
    return '<path d="'+d+'" fill="none" stroke="'+col+'" stroke-width="'+width+'" stroke-dasharray="'+dash+'"/>';
  }
  function panel(fixed){
    return '<div class="lab-panel"><h3>'+(fixed?'固定端 · 夹头':'自由端 · 轻环与光滑竖杆')+'</h3><svg data-chart viewBox="0 0 550 251" role="img" aria-label="'+(fixed?'固定':'自由')+'端的弦位移"></svg><p class="lab-note" data-reading></p></div>';
  }
  function mount(root) {
    root.innerHTML='<p class="lab-task">两个绿点都在端点左侧 λ/4 处，起初位移都为零。推进时间，辨认始终静止的绿点。</p><div class="lab-panels">'+panel(true)+panel(false)+'</div><div class="lab-controls"><button type="button" data-play>播放</button><button type="button" data-reset>复位</button><button type="button" data-step>推进 ¼ 周期</button><label><input data-parts type="checkbox">叠画入射波与反射波</label><label><input data-envelope type="checkbox">标出一周期内弦扫过的范围</label></div><div class="lab-time"><label for="boundary-time">周期进度</label><input type="range" id="boundary-time" min="0" max="1" step="0.002" value="0"><output></output></div>';
    const get=s=>root.querySelector(s);
    const panels=[...root.querySelectorAll('.lab-panel')],range=get('input[type=range]');
    let phase=0,playing=false,frame,start;
    function axes() {
      let s=txt(23,22,'y/A','start');
      s+=txt(543,22,'A 为入射振幅','end');
      for(let y=-2;y<=2;y++)s+='<path d="M48 '+Y(y)+'H510" stroke="'+(y===0?'#7794a5':'#d3dfe5')+'"/>'+txt(40,Y(y)+5,y,'end');
      for(const [x,v] of [[-1,'−1'],[-.75,'−¾'],[-.5,'−½'],[-.25,'−¼'],[0,'0']])s+=txt(X(x),232,v);
      return s+txt(546,246,'x/λ','end')+'<path d="M'+X(-.25)+' 30V211" stroke="#7896a4" stroke-dasharray="4 4"/>';
    }
    const grid=axes();
    function draw() {
      panels.forEach((panel,i)=>{
        const fixed=i===0,r=fixed?-1:1,inc=x=>Math.cos(tau*(x-phase)),refl=x=>r*Math.cos(tau*(x+phase)),sum=x=>inc(x)+refl(x);
        let s=grid+'<path d="M497 28V216" stroke="#69808a" stroke-width="5"/>';
        if(fixed)s+='<rect x="492" y="106" width="16" height="32" rx="2" fill="#667f8e"/>';
        if(get('[data-envelope]').checked){
          const amplitude=x=>2*Math.abs(fixed ? Math.sin(tau*x) : Math.cos(tau*x));
          const heights=[];
          for(let j=0;j<=250;j++)heights.push([X(j/250-1),Y(amplitude(j/250-1))]);
          for(let j=250;j>=0;j--)heights.push([X(j/250-1),Y(-amplitude(j/250-1))]);
          s+='<polygon points="'+heights.map(([x,y])=>x.toFixed(1)+','+y.toFixed(1)).join(' ')+'" fill="#9dd1bf" fill-opacity=".34"/>';
        }
        s+=path(sum,green,'',3.9);
        if(get('[data-parts]').checked){
          s+=path(inc,blue,'10 7',2.5)+path(refl,orange,'2 6',2.6);
          s+=txt(296,22,'蓝虚线：入射 →　橙点线：反射 ←');
        }
        s+='<circle cx="'+X(-.25)+'" cy="'+Y(sum(-.25))+'" r="6" fill="'+green+'" stroke="white" stroke-width="1.8"/>';
        s+=fixed?'<circle cx="497" cy="122" r="5.5" fill="#324d5b"/>':'<ellipse cx="497" cy="'+Y(sum(0))+'" rx="10" ry="6" fill="#fff" stroke="#855226" stroke-width="3"/>';
        panel.querySelector('svg').innerHTML=s;
        const num=x=>(Math.abs(x)<.005?0:x).toFixed(2);
        panel.querySelector('[data-reading]').textContent='合位移　端点 '+num(sum(0))+' A　　内点（−λ/4） '+num(sum(-.25))+' A';
      });
      range.value=phase;get('output').textContent=phase.toFixed(2)+' T';get('[data-play]').textContent=playing?'暂停':'播放';
    }
    function stop(){playing=false;cancelAnimationFrame(frame);draw();}
    function tick(now){if(!playing)return;phase=((now-start)/4800)%1;draw();frame=requestAnimationFrame(tick);}
    get('[data-play]').onclick=()=>{if(playing){stop();return;}playing=true;start=performance.now()-phase*4800;frame=requestAnimationFrame(tick);};
    get('[data-step]').onclick=()=>{stop();phase=+(phase+.25).toFixed(3);if(phase>1)phase-=1;draw();};
    get('[data-reset]').onclick=()=>{stop();phase=0;get('[data-parts]').checked=false;get('[data-envelope]').checked=false;draw();};
    range.oninput=e=>{const value=Number(e.target.value);stop();phase=value;draw();};
    root.querySelectorAll('input[type=checkbox]').forEach(x=>x.onchange=draw);
    new MutationObserver(()=>{if(playing&&!root.closest('section').classList.contains('present'))stop();}).observe(root.closest('section'),{attributes:true,attributeFilter:['class']});
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)stop();});
    document.addEventListener('reader-overlay',()=>{if(playing)stop();});
    draw();
  }
  const init=()=>document.querySelectorAll('[data-boundary-lab]').forEach(mount);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
