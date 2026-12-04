(() => {
  'use strict';
  const tau = 2 * Math.PI;
  const left = 78, right = 530;
  const screenX = x => left + (x + 0.25) * 2 * (right - left);
  const places = Array.from({length:137}, (_, i) => (i / 136 - 0.5) / 2);
  function curve(values, y) {
    return values.map((value, i) =>
      (i ? 'L' : 'M') + screenX(places[i]).toFixed(1) + ' ' + y(value).toFixed(1)
    ).join(' ');
  }

  function chartMarkup() {
    return `<svg class="flux-chart" viewBox="0 0 552 264" role="img" aria-label="上图为两波节间的弦形，下图为同一段弦的能量密度">
      <text x="12" y="19">弦的位移</text>
      <text data-marker-label y="119" text-anchor="middle" style="paint-order:stroke;stroke:#fafcfd;stroke-width:5px"></text>
      <path class="axis" d="M${left} 79 H${right} M${left} 216 H${right}"/>
      <path class="guide" d="M${screenX(0)} 27 V216"/><path class="guide" data-marker-guide/>
      <path class="wave" data-curve="wave"/>
      <circle data-probe r="5.5" fill="#176d94"/>
      <path stroke="#176d94" stroke-width="3" fill="none" data-velocity/><path stroke="#a25629" stroke-width="3" fill="none" data-force/>
      <text data-arrow-name="velocity" text-anchor="end"></text>
      <text data-arrow-name="force" text-anchor="start"></text>
      <text x="12" y="151">能量密度</text>
      <path class="kinetic" d="M115 145 h22"/><text class="density-label" x="144" y="151">动能</text>
      <path class="elastic" d="M214 145 h22"/><text class="density-label" x="244" y="151">弹性势能</text>
      <path class="kinetic" data-curve="kinetic"/>
      <path class="elastic" data-curve="elastic"/>
      <text x="${left}" y="244" text-anchor="middle">波节</text>
      <text x="${screenX(0)}" y="244" text-anchor="middle">波腹</text>
      
      <text x="${right}" y="244" text-anchor="middle">波节</text>
    </svg>`;
  }
  function panelMarkup() {
    return `<div class="flux-panel"><div class="flux-head"><h3 data-phase-value></h3></div>
      ${chartMarkup()}<p class="flux-readout"><span data-result-label></span><b data-flux></b></p></div>`;
  }
  function drawPanel(panel, part, probe, showFlux) {
    const probeX = screenX(probe);
    const cosine = Math.cos(tau * part), sine = Math.sin(tau * part);
    const shape = places.map(x => Math.cos(tau*x)*cosine);
    const kinetic = places.map(x => (Math.cos(tau*x)*sine)**2);
    const elastic = places.map(x => (Math.sin(tau*x)*cosine)**2);
    const waveY = value => 79 - 43*value;
    const energyY = value => 216 - 52*value;
    for (const [name, values, y] of [['wave',shape,waveY],['kinetic',kinetic,energyY],['elastic',elastic,energyY]]) {
      panel.querySelector('[data-curve="'+name+'"]').setAttribute('d', curve(values, y));
    }
    const y = waveY(Math.cos(tau*probe)*cosine);
    const velocity = -Math.cos(tau*probe)*sine;
    const transverseForce = Math.sin(tau*probe)*cosine; // -tension * y_x on the right segment
    function verticalArrow(x, signedSize) {
      if(Math.abs(signedSize)<1e-8)return '';
      const tip=y-42*signedSize,back=tip+Math.sign(signedSize)*5;
      return `M${x} ${y} V${tip} M${x-4} ${back} L${x} ${tip} L${x+4} ${back}`;
    }
    const marker = panel.querySelector('[data-probe]');
    marker.setAttribute('cx',probeX);
    marker.setAttribute('cy',y);
    marker.style.visibility = showFlux ? 'visible' : 'hidden';
    const markerLabel = panel.querySelector('[data-marker-label]');
    markerLabel.setAttribute('x',probeX);
    markerLabel.textContent = showFlux ? '测点' : '';
    panel.querySelector('[data-marker-guide]').setAttribute('d',showFlux ? `M${probeX} 24 V216` : '');
    panel.querySelector('[data-velocity]').setAttribute('d',showFlux ? verticalArrow(probeX-4,velocity) : '');
    panel.querySelector('[data-force]').setAttribute('d',showFlux ? verticalArrow(probeX+5,transverseForce) : '');
    const names = [['velocity', velocity, -10, '速度'], ['force', transverseForce, 12, '横向拉力']];
    for(const [key, component, offset, title] of names){
      const label=panel.querySelector('[data-arrow-name="'+key+'"]');
      label.textContent=showFlux ? title+(Math.abs(component)<1e-8?'为零':'') : '';
      label.setAttribute('x',probeX+offset);
      label.setAttribute('y',y-42*component+5);
    }
    // For a rightward flux on a taut string P = -tension * y_x * y_t.
    const flux = -Math.sin(2*tau*probe)*Math.sin(2*tau*part);
    panel.querySelector('[data-result-label]').textContent = showFlux ? '通过测点的瞬时能流' : '能量集中在';
    panel.querySelector('[data-flux]').textContent = showFlux
      ? (Math.abs(flux)<1e-8 ? '此刻为零' : flux>0 ? '向右 →' : '← 向左')
      : (part === 0 ? '波节附近 · 弹性势能' : '波腹附近 · 动能');
    const phaseNames = {0:'0', 0.25:'T/4', 0.125:'T/8', 0.875:'7T/8'};
    panel.querySelector('[data-phase-value]').textContent = '时刻 t = ' + phaseNames[part];
  }
  function mount(root) {
    root.innerHTML = `<p class="flux-task" data-task></p>
      <div class="flux-pair">${panelMarkup()}${panelMarkup()}</div>
      <div class="flux-controls"><span>对照</span><button type="button" data-mode="density">能量集中在哪里</button>
      <button type="button" data-mode="flux" data-flux-step>能量向哪边流</button>
      <div class="flux-location" hidden><span>测点</span><button type="button" data-place="-0.125">波腹左侧 λ/8</button>
      <button type="button" data-place="0">波腹</button><button type="button" data-place="0.125">波腹右侧 λ/8</button></div></div>
      <p class="flux-note" data-note></p>`;
    const panels = root.querySelectorAll('.flux-panel');
    let mode = 'density', probe = 1/8;
    function render() {
      const showFlux = mode === 'flux';
      const phases = showFlux ? [1/8,7/8] : [0,1/4];
      root.querySelector('[data-task]').textContent = showFlux
        ? '两幅弦形相同。比较蓝色速度箭头与棕色拉力箭头，再把测点移到波腹另一侧，看能流怎样改变。'
        : '图中是一段驻波，两端是波节，中点是波腹。对照相隔四分之一周期的两幅图，能量集中在哪里？';
      root.querySelector('[data-note]').textContent = showFlux
        ? '拉力取左段对右段的作用力。它与质点速度同向时，左段对右段做正功，能流向右。'
        : '左图的弦瞬时静止，靠近波节处斜率最大。右图的弦通过平衡位置，靠近波腹处质点速度最大。';
      root.querySelector('.flux-location').hidden = !showFlux;
      for (const b of root.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed',String(b.dataset.mode === mode));
      for (const b of root.querySelectorAll('[data-place]')) b.setAttribute('aria-pressed',String(Number(b.dataset.place) === probe));
      panels.forEach((panel,i) => drawPanel(panel,phases[i],probe,showFlux));
    }
    for (const b of root.querySelectorAll('[data-mode]')) b.onclick = () => {mode=b.dataset.mode;render();};
    for (const b of root.querySelectorAll('[data-place]')) b.onclick = () => {probe=Number(b.dataset.place);render();};
    render();
  }
  function initialize(){document.querySelectorAll('[data-standing-flux]').forEach(mount);}
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',initialize);
  else initialize();
})();
