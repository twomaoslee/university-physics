(() => {
  const TAU = 2 * Math.PI, base = 220, duration = 2, zoom = 0.04;
  const blue = '#156e9e', orange = '#aa5523', teal = '#137665';
  function mount(root) {
    root.innerHTML = '<p class="lab-task">数出起点之后到 2 s（含终点）的包络加强峰。把声源 2 的振幅减半，谷值和峰间距怎样变？</p><div class="lab-panels"><div class="lab-panel"><h3>声压振幅的包络</h3><svg data-envelope viewBox="0 0 560 224" role="img" aria-label="两秒内的声压振幅包络"></svg><p class="lab-note"><button type="button" data-reveal>核对拍频</button> <span data-period></span></p></div><div class="lab-panel"><h3>局部波形 · 40 ms</h3><svg data-wave viewBox="0 0 560 224" role="img" aria-label="所听声源在游标附近的瞬时波形"></svg><p class="lab-note" data-window></p></div></div><div class="lab-controls"><button type="button" data-play>播放声音</button><button type="button" data-reset>回到起点</button><label>频差 <select data-delta><option>0</option><option>1</option><option selected>2</option><option>3</option><option>4</option></select> Hz</label><label>声源 2 振幅 <select data-amplitude><option value="1">p₀</option><option value="0.5">½ p₀</option></select></label><label>试听 <select data-source><option value="both">两声源合成</option><option value="one">仅第一声源</option><option value="two">仅第二声源</option></select></label><span data-frequencies></span></div><div class="lab-time"><label for="beat-clock">观察时刻</label><input id="beat-clock" type="range" min="0" max="2" value="0" step="0.005"><output data-time></output><span data-status role="status"></span></div>';
    const get = s => root.querySelector(s), delta = get('[data-delta]'), source = get('[data-source]'), clock = get('#beat-clock');
    let t = 0, start = 0, audio = null, sound = null, frame = 0, generation = 0, playing = false;
    const df = () => Number(delta.value);
    const amplitude = get('[data-amplitude]');
    const ratio = () => Number(amplitude.value);
    function sample(x) {
      const a = Math.sin(TAU * base * x), b = ratio() * Math.sin(TAU * (base + df()) * x);
      return source.value === 'one' ? a : source.value === 'two' ? b : a + b;
    }
    function text(x,y,str,anchor='middle') {
      return '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="#385566" font-size="19">'+str+'</text>';
    }
    const X = u => 45 + 495*u;
    function grid(low,high,span,unit) {
      let s = '';
      for (let v=low;v<=high;v++) {
        const y = 171 - 134*(v-low)/(high-low);
        s += '<path d="M45 '+y+'H540" stroke="'+(v===0?'#7894a6':'#d4e0e6')+'"/>'+text(31,y+5,v,'end');
      }
      for (let i=0;i<=4;i++) s+=text(X(i/4),197,(span*i/4).toString());
      return s+text(540,219,unit,'end');
    }
    function curve(fn, low, high, color, n, dash='') {
      let d = '';
      for(let i=0;i<=n;i++) {
        const u=i/n;
        d+=(i?'L':'M')+X(u).toFixed(2)+' '+(171-134*(fn(u)-low)/(high-low)).toFixed(2);
      }
      return '<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="2.8" stroke-dasharray="'+dash+'"/>';
    }
    let backdrop = '';
    function setBackdrop() {
      const both=source.value==='both', f=df(), r=ratio(), single=source.value==='two'?r:1;
      get('[data-period]').hidden=true;get('[data-reveal]').setAttribute('aria-expanded','false');
      const envelope=u=>both?Math.hypot(1+r*Math.cos(TAU*f*duration*u),r*Math.sin(TAU*f*duration*u)):single;
      backdrop = grid(0,2,2,'t / s')+text(45,24,'声压振幅 / p₀','start')+curve(envelope,0,2,teal,720);
      const values='峰值 '+(1+r)+' p₀，谷值 '+(1-r)+' p₀';
      get('[data-period]').textContent=!both?'单声源振幅恒为 '+single+' p₀。':
        f===0?'两源同相，合振幅恒为 '+(1+r)+' p₀。':'2 s 内加强 '+(duration*f)+' 次，拍频 '+f+' Hz。'+values+'。';
      get('[data-frequencies]').textContent=base+' Hz ＋ '+(base+f)+' Hz';
    }
    function draw() {
      const left=Math.min(Math.max(0,t-zoom/2),duration-zoom);
      get('[data-envelope]').innerHTML=backdrop+'<rect x="'+X(left/duration)+'" y="34" width="'+(495*zoom/duration)+'" height="139" fill="#d87925" opacity=".14"/><path d="M'+X(t/duration)+' 34V173" stroke="'+orange+'" stroke-width="2"/>';
      const wave=grid(-2,2,40,'窗内时间 / ms')+text(45,24,'声压 / p₀','start')+curve(u=>sample(left+u*zoom),-2,2,blue,480);
      get('[data-wave]').innerHTML=wave+'<path d="M'+X((t-left)/zoom)+' 34V173" stroke="'+orange+'" stroke-dasharray="5 4"/>';
      get('[data-window]').textContent='橙色游标所在时间窗　'+left.toFixed(3)+'–'+(left+zoom).toFixed(3)+' s';
      clock.value=t; get('[data-time]').textContent=t.toFixed(3)+' s';
      get('[data-play]').textContent=playing?'暂停':t>=duration?'重新播放':'播放声音';
    }
    function stop(keepTime=true) {
      generation++;
      if(playing && keepTime) t=Math.min(duration,Math.max(0,audio.currentTime-start));
      playing=false; cancelAnimationFrame(frame);
      if(sound){try{sound.stop();}catch(_){} sound.disconnect();sound=null;}
      draw();
    }
    function tick() {
      if(!playing)return;
      t=Math.min(duration,Math.max(0,audio.currentTime-start));
      if(t>=duration){stop(false);return;}
      draw();frame=requestAnimationFrame(tick);
    }
    async function play() {
      if(playing){stop();return;}
      const ticket=++generation;
      try {
        audio ||= new (window.AudioContext || window.webkitAudioContext)();
        await audio.resume();
        if(ticket!==generation)return;
        if(t>=duration-.003)t=0;
        const length=Math.ceil((duration-t)*audio.sampleRate),buf=audio.createBuffer(1,length,audio.sampleRate),data=buf.getChannelData(0);
        for(let i=0;i<length;i++){const sec=i/audio.sampleRate;data[i]=0.09*sample(t+sec)*Math.min(1,sec/.012,(length-i)/(audio.sampleRate*.012));}
        sound=audio.createBufferSource();sound.buffer=buf;sound.connect(audio.destination);start=audio.currentTime-t;sound.start();playing=true;
        get('[data-status]').textContent='';tick();
      } catch(e) { stop(false);get('[data-status]').textContent='浏览器声音未启用，可拖动游标读图。';}
    }
    get('[data-reveal]').onclick=e=>{const note=get('[data-period]');note.hidden=!note.hidden;e.currentTarget.setAttribute('aria-expanded',String(!note.hidden));};
    get('[data-play]').onclick=play;
    get('[data-reset]').onclick=()=>{stop(false);t=0;draw();};
    // stop() updates the slider display; retain the new value before stopping.
    clock.oninput=e=>{const target=+e.target.value;stop(false);t=target;draw();};
    for(const field of [delta,source,get('[data-amplitude]')]) field.onchange=()=>{stop(false);t=0;setBackdrop();draw();};
    const halt=()=>{if(playing)stop();else generation++;};
    document.addEventListener('visibilitychange',()=>{if(document.hidden)halt();});
    window.addEventListener('pagehide',halt);
    document.addEventListener('reader-overlay',halt);
    new MutationObserver(()=>{if(!root.closest('section')?.classList.contains('present'))halt();}).observe(root.closest('section'),{attributes:true,attributeFilter:['class']});
    setBackdrop();draw();
  }
  const init=()=>document.querySelectorAll('[data-beat-lab]').forEach(mount);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
