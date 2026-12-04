(() => {
  'use strict';

  const mass = 1;
  const forceAmplitude = 1;
  const beta = 0.8;
  const natural = 2;
  const minimum = 0.5;
  const maximum = 3.5;
  const initial = 1.3;
  const displacementPeak = Math.sqrt(natural ** 2 - 2 * beta ** 2);
  const tau = 2 * Math.PI;
  const samples = 220;
  const responsePlot = { width: 590, height: 250, left: 47, right: 576, top: 16, bottom: 194 };
  const phasePlot = { width: 536, height: 250, left: 41, right: 521, top: 16, bottom: 194 };
  const xMap = (bounds, fraction) => bounds.left + fraction * (bounds.right - bounds.left);
  const yMap = (bounds, fraction) => bounds.bottom - fraction * (bounds.bottom - bounds.top);
  const frequencyX = frequency => xMap(responsePlot, (frequency - minimum) / (maximum - minimum));
  const phaseX = fraction => xMap(phasePlot, fraction);
  const phaseY = signal => yMap(phasePlot, (signal + 1) / 2);

  function response(frequency) {
    const detuning = natural ** 2 - frequency ** 2;
    const damping = 2 * beta * frequency;
    const displacement = forceAmplitude / (mass * Math.hypot(detuning, damping));
    const velocity = frequency * displacement;
    return {
      displacement,
      velocity,
      power: mass * beta * velocity ** 2,
      phase: Math.PI / 2 - Math.atan2(damping, detuning)
    };
  }

  const peaks = {
    displacement: response(displacementPeak).displacement,
    velocity: response(natural).velocity,
    power: response(natural).power
  };
  const metrics = [
    { key: 'displacement', name: '位移振幅', unit: 'm' },
    { key: 'velocity', name: '速度振幅', unit: 'm/s' },
    { key: 'power', name: '平均吸收功率', unit: 'W' }
  ];

  function linePath(start, end, xAt, yAt) {
    return Array.from({ length: samples + 1 }, (_, index) => {
      const value = start + (end - start) * index / samples;
      return `${xAt(value).toFixed(2)} ${yAt(value).toFixed(2)}`;
    }).join(' L ');
  }

  function plotGrid(bounds, xTicks, yTicks, xLabel) {
    const horizontal = yTicks.map(([fraction, label]) => {
      const y = yMap(bounds, fraction);
      return `<path class="res-grid" d="M ${bounds.left} ${y} H ${bounds.right}"/>
              <text class="res-tick" x="${bounds.left - 9}" y="${y + 6}" text-anchor="end">${label}</text>`;
    });
    const vertical = xTicks.map(([fraction, label]) => {
      const x = xMap(bounds, fraction);
      return `<path class="res-grid" d="M ${x} ${bounds.top} V ${bounds.bottom}"/>
              <text class="res-tick" x="${x}" y="${bounds.bottom + 23}" text-anchor="middle">${label}</text>`;
    });
    return `
      <g aria-hidden="true">
        ${horizontal.join('')}
        ${vertical.join('')}
        <path class="res-axis" d="M ${bounds.left} ${bounds.top} V ${bounds.bottom} H ${bounds.right}"/>
        <text class="res-axis-label" x="${bounds.right}" y="${bounds.height - 4}" text-anchor="end">${xLabel}</text>
      </g>`;
  }

  function responseMarkup() {
    const xTicks = Array.from({ length: 7 }, (_, index) => [index / 6, (minimum + index * 0.5).toFixed(1)]);
    const yTicks = [[0, '0'], [0.5, '0.5'], [1, '1.0']];
    const curves = metrics.map(({ key }) =>
      `<path data-curve="${key}" class="res-curve res-${key}" d="M ${linePath(
        minimum, maximum, frequencyX, frequency => yMap(responsePlot, response(frequency)[key] / peaks[key])
      )}"/>`);
    return `
      <div class="res-panel" role="group" aria-labelledby="res-sweep-curves">
        <h3 id="res-sweep-curves">稳态响应随驱动频率变化</h3>
        <p class="res-subtitle">纵轴为响应量与各自峰值之比。</p>
        <svg class="res-plot" viewBox="0 0 ${responsePlot.width} ${responsePlot.height}" role="img" aria-label="位移振幅、速度振幅和平均吸收功率随驱动角频率变化的归一化曲线">
          ${plotGrid(responsePlot, xTicks, yTicks, '驱动角频率 <tspan font-style="italic">ω</tspan> (rad/s)')}
          <line class="res-cursor" data-marker="cursor" y1="${responsePlot.top}" y2="${responsePlot.bottom}"/>
          ${curves.join('')}
          <circle class="res-marker res-displacement" data-marker="displacement" r="5.6"/>
          <rect class="res-marker res-velocity" data-marker="velocity" x="-6.2" y="-6.2" width="12.4" height="12.4" rx="1.2"/>
          <path class="res-marker res-power" data-marker="power" d="M 0 -4.4 L 4.4 0 L 0 4.4 L -4.4 0 Z"/>
        </svg>
        <dl class="res-metrics">
          ${metrics.map(({ key, name, unit }) =>
            `<div class="res-${key}"><dt><span class="res-swatch"></span> ${name}</dt><dd><span data-value="${key}"></span> ${unit}</dd></div>`
          ).join('')}
        </dl>
      </div>`;
  }

  function phaseMarkup() {
    const forcePath = linePath(0, 1, phaseX, fraction => phaseY(Math.cos(tau * fraction)));
    return `
      <div class="res-panel" role="group" aria-labelledby="res-phase-curves">
        <h3 id="res-phase-curves">同一周期内的外力与速度</h3>
        <p class="res-subtitle">
          <span class="res-legend res-force"><span class="res-swatch"></span>外力 <i>F</i>/<i>F</i><sub>0</sub></span>
          <span class="res-legend res-velocity"><span class="res-swatch"></span>速度 <i>v</i>/<i>v</i><sub>m</sub></span>
          <span class="res-shade-label"><span class="res-shade-key"></span>阴影处二者异号</span>
        </p>
        <svg class="res-plot" viewBox="0 0 ${phasePlot.width} ${phasePlot.height}" role="img" aria-label="所选频率下的外力和速度波形，以各自振幅归一化">
          <g data-phase-shading aria-hidden="true"></g>
          ${plotGrid(phasePlot, [[0, '0'], [0.25, '¼'], [0.5, '½'], [0.75, '¾'], [1, '1']], [[0, '−1'], [0.5, '0'], [1, '1']], '时间 <tspan font-style="italic">t</tspan>/<tspan font-style="italic">T</tspan>')}
          <path class="res-curve res-force" d="M ${forcePath}"/>
          <path class="res-curve res-velocity" data-phase-velocity/>
        </svg>
        <dl class="res-metrics">
          <div><dt>速度相对外力</dt><dd data-value="phase"></dd></div>
          <div><dt>驱动周期 <i>T</i></dt><dd><span data-value="period"></span> s</dd></div>
        </dl>
      </div>`;
  }

  function oppositeBands(phase) {
    if (Math.abs(phase) < 1e-12) return '';
    const firstVelocityZero = 0.25 - phase / tau;
    const breaks = [0, 0.25, 0.75, firstVelocityZero, firstVelocityZero + 0.5, 1].sort((a, b) => a - b);
    const rectangles = [];
    for (let index = 0; index < breaks.length - 1; index++) {
      const start = breaks[index];
      const end = breaks[index + 1];
      const middle = tau * (start + end) / 2;
      if (Math.cos(middle) * Math.cos(middle + phase) < 0) {
        rectangles.push(`<rect class="res-opposite" x="${phaseX(start)}" y="${phasePlot.top}"
          width="${phaseX(end) - phaseX(start)}" height="${phasePlot.bottom - phasePlot.top}"/>`);
      }
    }
    return rectangles.join('');
  }

  function mount(root) {
    root.innerHTML = `
      <p class="res-prompt">依次选 1.65 和 2.00 rad/s。哪两条响应曲线同时到峰顶？此时外力和速度的波峰是否对齐？</p>
      <div class="res-panels">
        ${responseMarkup()}
        ${phaseMarkup()}
      </div>
      <div class="res-controls">
        <label for="resonance-frequency">驱动角频率</label>
        <input id="resonance-frequency" type="range" min="${minimum}" max="${maximum}" step="0.01" value="${initial}" autocomplete="off">
        <span class="res-frequency" data-value="frequency"></span>
        <div class="res-presets" role="group" aria-label="选取角频率">
          <button type="button" data-res-frequency="1.65" aria-label="选取 1.65 弧度每秒">1.65</button>
          <button type="button" data-res-frequency="2" aria-label="选取 2.00 弧度每秒">2.00</button>
          <button type="button" data-res-reset>重置</button>
        </div>
      </div>
      <div class="res-conditions">正弦外力驱动的稳态。质量 1.0 kg，外力振幅 1.0 N，固有角频率 2.0 rad/s，阻尼参数
        <math><mi>β</mi><mo>=</mo><mn>0.8</mn></math> s⁻¹。</div>`;

    const slider = root.querySelector('#resonance-frequency');
    const readouts = Object.fromEntries(Array.from(root.querySelectorAll('[data-value]'), item => [item.dataset.value, item]));
    const markers = Object.fromEntries(Array.from(root.querySelectorAll('[data-marker]'), item => [item.dataset.marker, item]));
    const phaseCurve = root.querySelector('[data-phase-velocity]');
    const phaseShading = root.querySelector('[data-phase-shading]');
    const buttons = root.querySelectorAll('[data-res-frequency]');

    function update(frequency) {
      slider.value = frequency;
      frequency = slider.valueAsNumber;
      const result = response(frequency);
      const x = frequencyX(frequency);
      markers.cursor.setAttribute('x1', x);
      markers.cursor.setAttribute('x2', x);
      for (const { key } of metrics) {
        const y = yMap(responsePlot, result[key] / peaks[key]);
        markers[key].setAttribute('transform', `translate(${x} ${y})`);
        readouts[key].textContent = result[key].toFixed(3);
      }
      phaseCurve.setAttribute('d', `M ${linePath(0, 1, phaseX, fraction => phaseY(Math.cos(tau * fraction + result.phase)))}`);
      phaseShading.innerHTML = oppositeBands(result.phase);
      const phaseMagnitude = (Math.abs(result.phase) * 180 / Math.PI).toFixed(1);
      readouts.phase.textContent = Math.abs(result.phase) < 1e-12
        ? '同相'
        : `${result.phase > 0 ? '超前' : '滞后'} ${phaseMagnitude}°`;
      readouts.period.textContent = (tau / frequency).toFixed(2);
      readouts.frequency.textContent = `${frequency.toFixed(2)} rad/s`;
      slider.setAttribute('aria-valuetext', `${frequency.toFixed(2)} 弧度每秒`);
      buttons.forEach(button => button.setAttribute('aria-pressed', Number(button.dataset.resFrequency) === frequency));
    }

    slider.addEventListener('input', () => update(slider.valueAsNumber));
    buttons.forEach(button => button.addEventListener('click', () => update(Number(button.dataset.resFrequency))));
    root.querySelector('[data-res-reset]').addEventListener('click', () => update(initial));
    update(initial);
  }

  const stage = document.querySelector('.resonance-stage');
  if (stage) {
    function fit() {
      stage.style.setProperty('--resonance-scale', Math.min(innerWidth / 1280, innerHeight / 720));
    }
    window.addEventListener('resize', fit);
    fit();
  }
  for (const root of document.querySelectorAll('[data-resonance-sweep]')) mount(root);
})();
