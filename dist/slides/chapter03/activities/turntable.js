(() => {
  'use strict';
  const initialMomentum = 3;
  const fixedInertia = 1.5;
  const torque = 3;
  const pulseDuration = 1;

  function init(root) {
    root.innerHTML = `
      <p class="model-prompt">左组调至 0.50 m，右组点“施力 1 s”。读表比较角动量，再播放观察两组转速。</p>
      <div class="model-main">
        <svg viewBox="0 0 560 292" role="img" aria-label="从上方观察各自独立的两个转台，左组改变配重半径，右组在半径固定时受力矩。">
          <defs>
            <radialGradient id="tt-surface" cx=".32" cy=".24" r=".95"><stop stop-color="#f4f9fa"/><stop offset=".64" stop-color="#dce9ed"/><stop offset="1" stop-color="#a9c4cc"/></radialGradient>
            <linearGradient id="tt-weight" x2=".2" y2="1"><stop stop-color="#ffe6ab"/><stop offset=".21" stop-color="#e4b465"/><stop offset=".72" stop-color="#c18533"/><stop offset="1" stop-color="#9b672b"/></linearGradient>
          </defs>
          <text x="140" y="34" text-anchor="middle" class="group-title">左组 · 径向收拢</text>
          <text x="420" y="34" text-anchor="middle" class="group-title">右组 · 外力矩</text>
          <g data-disc="radial" transform="translate(140 159)"></g>
          <g data-disc="driven" transform="translate(420 159)"></g>
          <g data-force-vector visibility="hidden" stroke="#a64e1b" fill="none" stroke-width="3.4"><path d="M511 160V118m-5 8 5-8 5 8"/><text x="524" y="120" stroke="none" fill="#9e4520" font-size="21">F</text></g>
          <text x="140" y="286" text-anchor="middle" data-radius-label></text>
          <text x="420" y="286" text-anchor="middle" data-moment-label></text>
        </svg>
        <table aria-label="相同初态与两次独立操作的瞬时读数"><thead><tr><th>物理量</th><th>初态</th><th>左组</th><th>右组</th></tr></thead><tbody>
          <tr><td>惯量 (kg·m²)</td><td>1.50</td><td data-read="J"></td><td>1.50</td></tr>
          <tr><td>角动量 (kg·m²/s)</td><td>3.00</td><td data-read="L"></td><td data-pulse-read="L"></td></tr>
          <tr><td>角速度 (rad/s)</td><td>2.00</td><td data-read="omega"></td><td data-pulse-read="omega"></td></tr>
          <tr><td>转动动能 (J)</td><td>3.00</td><td data-read="K"></td><td data-pulse-read="K"></td></tr>
          <tr><td>已做功 (J)</td><td>0.00</td><td data-work></td><td data-pulse-read="work"></td></tr>
        </tbody></table>
      </div>
      <div class="model-controls">
        <button type="button" data-play>播放转动</button><button type="button" data-reset>复位</button>
        <label>左组半径 <input type="range" min="0.25" max="1" step="0.05" value="1"><output></output> m</label>
        <button type="button" data-pulse>右组施力 1 s</button>
        <span>累计角冲量 <strong data-impulse></strong></span>
      </div>
      <p class="model-note">左组的两个配重沿槽收拢。右组半径保持 1.00 m，施力期间棕色箭头标出切向力，力矩为 3.00 N·m。忽略轴摩擦和径向动能。</p>`;
    const find = selector => root.querySelector(selector);
    const slider = find('input');
    const pulseButton = find('[data-pulse]');
    const playButton = find('[data-play]');
    const bodies = [...root.querySelectorAll('[data-disc]')];
    let radialAngle = 0, drivenAngle = 0, pulseTime = 0;
    let radialSpeed = 2, playing = false, driven = false, previous = null, frame = 0;
    const graduation=Array.from({length:36},(_,i)=>{
      const long=i%3===0;
      return '<path d="M0 -88v'+(long?6:3)+'" transform="rotate('+(i*10)+')" stroke="#678795" stroke-width="'+(long?1.6:1)+'"/>';
    }).join('');
    for (const disc of bodies) {
      const mass = role => '<g '+role+'><rect x="-9.5" y="-11" width="19" height="22" rx="4" fill="url(#tt-weight)" stroke="#846337" stroke-width="1.3"/><path d="M-5 -6h10" stroke="#ffe2a4" stroke-width="2"/></g>';
      disc.innerHTML = `<circle cy="4" r="94" fill="#aabcc6"/><circle r="94" fill="#3e6073"/>
        <circle r="91" fill="url(#tt-surface)" stroke="#668292" stroke-width="1.7"/>
        `+graduation+`<circle r="76" fill="none" stroke="#91aab6" stroke-dasharray="3 4"/>
        <g data-rotor><path d="M-82 0H82" stroke="#567583" stroke-width="10" stroke-linecap="round"/>
        <path d="M-83 0H83" stroke="#96afba" stroke-width="3"/>
        `+mass('data-a')+mass('data-b')+`
        <path d="M0 -89l-5 11h10z" fill="#146c8a"/></g>
        <circle r="9" fill="#dfe8e9" stroke="#526b79" stroke-width="2"/><circle r="3.5" fill="#344e5f"/>`;
    }
    function drawDiscs() {
      [radialAngle, drivenAngle].forEach((angle, i) => {
        const disc = bodies[i];
        const distance = 76 * (i === 0 ? Number(slider.value) : 1);
        disc.querySelector('[data-rotor]').setAttribute('transform', 'rotate(' + (-angle * 180 / Math.PI) + ')');
        disc.querySelector('[data-a]').setAttribute('transform','translate('+distance+' 0)');
        disc.querySelector('[data-b]').setAttribute('transform','translate('+(-distance)+' 0)');
      });
    }
    function measure() {
      const r = Number(slider.value);
      const inertia = 0.50 + r * r;
      radialSpeed = initialMomentum / inertia;
      const radialEnergy = initialMomentum * radialSpeed / 2;
      const impulse = torque * pulseTime;
      const momentum = initialMomentum + impulse;
      const speed = momentum / fixedInertia;
      const energy = momentum * speed / 2;
      for (const [key, value] of Object.entries({J:inertia,L:initialMomentum,omega:radialSpeed,K:radialEnergy})) {
        find('[data-read="' + key + '"]').textContent = value.toFixed(2);
      }
      for (const [key, value] of Object.entries({L:momentum,omega:speed,K:energy,work:energy-3})) {
        find('[data-pulse-read="' + key + '"]').textContent = value.toFixed(2);
      }
      find('output').textContent = r.toFixed(2);
      find('[data-radius-label]').textContent = '配重半径 ' + r.toFixed(2) + ' m';
      find('[data-moment-label]').textContent = '已施力 ' + pulseTime.toFixed(2) + ' s';
      find('[data-work]').textContent = (radialEnergy - 3).toFixed(2);
      find('[data-impulse]').textContent = impulse.toFixed(2) + ' N·m·s';
      find('[data-force-vector]').setAttribute('visibility',driven?'visible':'hidden');
      pulseButton.disabled = driven || pulseTime >= pulseDuration;
      pulseButton.textContent = driven ? '正在施力' : pulseTime >= pulseDuration ? '施力完成' : pulseTime > 0 ? '继续施力' : '右组施力 1 s';
      playButton.textContent = playing ? '暂停' : '播放转动';
      drawDiscs();
    }
    function stop() {
      playing = false;
      driven = false;
      cancelAnimationFrame(frame);
      previous = null;
      measure();
    }
    function tick(now) {
      if (!playing) return;
      const dt = previous === null ? 0 : Math.max(0, (now - previous) / 1000);
      previous = now;
      // During the pulse the angular velocity varies linearly in time.
      const elapsed = driven ? Math.min(dt, pulseDuration - pulseTime) : dt;
      radialAngle += radialSpeed * elapsed;
      drivenAngle += (initialMomentum + torque * pulseTime) * elapsed / fixedInertia;
      if (driven) {
        drivenAngle += torque * elapsed ** 2 / (2 * fixedInertia);
        pulseTime = Math.min(pulseDuration, pulseTime + elapsed);
        if (pulseTime >= pulseDuration) { stop(); return; }
        measure();
      } else {
        drawDiscs();
      }
      frame = requestAnimationFrame(tick);
    }
    function start() {
      if (!playing) {
        playing = true;
        previous = null;
        frame = requestAnimationFrame(tick);
      }
      measure();
    }
    playButton.onclick = () => playing ? stop() : start();
    pulseButton.onclick = () => { driven = true; start(); };
    find('[data-reset]').onclick = () => {
      stop(); radialAngle = 0; drivenAngle = 0; pulseTime = 0; slider.value = 1; measure();
    };
    slider.oninput = measure;
    const section = root.closest('section');
    new MutationObserver(() => { if (playing && !section.classList.contains('present')) stop(); })
      .observe(section, {attributes:true,attributeFilter:['class']});
    document.addEventListener('reader-overlay', () => { if (playing) stop(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && playing) stop(); });
    measure();
  }
  document.querySelectorAll('[data-turntable]').forEach(init);
})();
