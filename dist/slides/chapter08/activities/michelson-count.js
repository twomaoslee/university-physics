(() => {
  'use strict';

  const wavelength = 0.60; // µm
  const initialGap = 600;
  const end = 1.20;
  const focalLength = 120; // mm
  const fieldRadius = 8;
  const returnDistance = wavelength / 2;
  const size = 240;
  const plot = { left: 58, right: 558, top: 36, bottom: 218 };

  const chartX = d => plot.left + (plot.right - plot.left) * d / end;
  const chartY = brightness => plot.bottom - (plot.bottom - plot.top) * brightness;
  const intensity = (d, cosine) => Math.cos(2 * Math.PI * (d * cosine + initialGap * (cosine - 1)) / wavelength) ** 2;

  function chart() {
    const yTicks = [0, 0.5, 1].map(y => `
      <path class="m-grid" d="M${plot.left} ${chartY(y)}H${plot.right}"/>
      <text x="47" y="${chartY(y) + 7}" text-anchor="end">${y}</text>`);
    const xTicks = [0, 0.2, 0.4, 0.6, 0.8, 1, end].map(d => `
      <path class="m-grid" d="M${chartX(d)} ${plot.top}V${plot.bottom}"/>
      <text x="${chartX(d)}" y="244" text-anchor="middle">${d}</text>`);
    return `
      <svg viewBox="0 0 585 271" role="img" aria-label="镜面位移对应的中心相对光强，蓝点指示当前，棕点记录亮暗亮循环">
        <g aria-hidden="true">
          ${yTicks.join('')}${xTicks.join('')}
          <path class="m-axis" d="M${plot.left} ${plot.top}V${plot.bottom}H${plot.right}"/>
          <text x="15" y="22">中心相对光强</text>
          <text x="558" y="266" text-anchor="end">镜面位移 (μm)</text>
          <path class="m-guide" data-m-guide/>
          <path class="m-curve" data-m-curve/>
          <g data-m-returns></g>
          <circle class="m-current" data-m-current r="6"/>
        </g>
      </svg>`;
  }

  function setupScreen(canvas) {
    const context = canvas.getContext('2d');
    const frame = context.createImageData(size, size);
    const rayCosines = new Float64Array(size * size);
    const center = (size - 1) / 2;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const normalizedR = Math.hypot(x - center, y - center) / center;
        if (normalizedR > 0.985) continue;
        const r = normalizedR * fieldRadius;
        rayCosines[y * size + x] = focalLength / Math.hypot(focalLength, r);
      }
    }
    return d => {
      for (let i = 0; i < rayCosines.length; i++) {
        const cosine = rayCosines[i];
        if (!cosine) continue;
        const level = intensity(d, cosine);
        frame.data[4 * i] = 13 + 242 * level;
        frame.data[4 * i + 1] = 12 + 157 * level;
        frame.data[4 * i + 2] = 19 + 82 * level;
        frame.data[4 * i + 3] = 255;
      }
      context.putImageData(frame, 0, 0);
      context.strokeStyle = '#fff';
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(103, 120);
      context.lineTo(112, 120);
      context.moveTo(128, 120);
      context.lineTo(137, 120);
      context.moveTo(120, 103);
      context.lineTo(120, 112);
      context.moveTo(120, 128);
      context.lineTo(120, 137);
      context.stroke();
    };
  }

  function armDiagram() {
    return `
      <svg class="michelson-arm" viewBox="0 0 246 234" role="img" aria-label="一条镜臂的往返示意，镜面移动后，去程和回程各增加相同距离">
        <defs><marker id="michelson-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#0070c0"/>
        </marker></defs>
        <g aria-hidden="true">
          <text x="10" y="33">单臂往返示意</text>
          <text x="184" y="68" text-anchor="middle">镜面</text>
          <path class="m-guide" d="M177 81 V180"/>
          <path class="m-mirror" data-m-mirror/>
          <path class="m-path" data-m-out marker-end="url(#michelson-arrow)"/>
          <path class="m-path" data-m-back marker-end="url(#michelson-arrow)"/>
          <text x="10" y="100">去程 <tspan data-m-val="out"></tspan> μm</text>
          <text x="10" y="177">回程 <tspan data-m-val="back"></tspan> μm</text>
        </g>
      </svg>`;
  }

  function mount(root) {
    root.innerHTML = `
      <p class="michelson-prompt"><strong>先预测</strong>波长 600 nm。镜面移远 1.20 μm，中心会完成几次「亮—暗—亮」？</p>
      <div class="michelson-panels">
        <div class="michelson-panel">
          <h3>等倾圆环与镜臂光程</h3>
          <div class="michelson-field"><canvas width="${size}" height="${size}" role="img" aria-label="迈克耳孙干涉视场，白色准线标出观察中心"></canvas>${armDiagram()}</div>
          <dl class="michelson-values">
            <div><dt>往返光程差的增量 (μm)</dt><dd data-m-val="path"></dd></div>
            <div><dt>中心相对光强</dt><dd data-m-val="intensity"></dd></div>
          </dl>
        </div>
        <div class="michelson-panel">
          <h3>盯住中心，记录每次复亮</h3>
          ${chart()}
          <dl class="michelson-values">
            <div><dt>已完成的亮暗循环</dt><dd data-m-val="count"></dd></div>
            <div><dt>相邻亮峰的镜移间隔 (μm)</dt><dd data-m-val="interval"></dd></div>
          </dl>
        </div>
      </div>
      <div class="michelson-controls" role="group" aria-label="镜面位移控制">
        <button type="button" class="michelson-run">移远镜面</button>
        <button type="button" class="michelson-reset">位移归零</button>
        <div class="michelson-slider">
          <label for="michelson-displacement">镜面位移</label>
          <input id="michelson-displacement" type="range" min="0" max="${end}" step="0.01" value="0">
        </div>
        <span class="michelson-travel"><span data-m-val="travel"></span> μm</span>
      </div>
      <p class="michelson-model">等效镜面平行，两束光等强，中心起初为亮点。每完成一次亮—暗—亮，右图在复亮位置记一个棕点。</p>`;

    const screen = setupScreen(root.querySelector('canvas'));
    const button = root.querySelector('.michelson-run');
    const slider = root.querySelector('input');
    const chartCurve = root.querySelector('[data-m-curve]');
    const mirror = root.querySelector('[data-m-mirror]');
    const outward = root.querySelector('[data-m-out]');
    const inward = root.querySelector('[data-m-back]');
    const guide = root.querySelector('[data-m-guide]');
    const current = root.querySelector('[data-m-current]');
    const returns = root.querySelector('[data-m-returns]');
    const setValue = (key, value) => { root.querySelector(`[data-m-val="${key}"]`).textContent = value; };
    let displacement = 0;
    let previous = -1;
    let animation = null;

    function draw() {
      const ticks = Math.floor(displacement * 100 + 1e-8);
      const d = ticks / 100;
      if (d === previous) return;
      previous = d;
      const brightness = intensity(d, 1);
      const x = chartX(d);
      const y = chartY(brightness);
      const count = Math.floor((d + 1e-9) / returnDistance);
      screen(d);
      const mirrorX = 177 + 33 * d;
      mirror.setAttribute('d', `M${mirrorX} 79 V182`);
      outward.setAttribute('d', `M10 116 H${mirrorX - 4}`);
      inward.setAttribute('d', `M${mirrorX - 4} 145 H10`);
      setValue('out', '+' + d.toFixed(2));
      setValue('back', '+' + d.toFixed(2));
      chartCurve.setAttribute('d', Array.from({ length: ticks + 1 }, (_, index) => {
        const sample = index / 100;
        return `${index ? 'L' : 'M'}${chartX(sample)} ${chartY(intensity(sample, 1))}`;
      }).join(' '));
      guide.setAttribute('d', `M${x} ${y}V${plot.bottom}`);
      returns.innerHTML = Array.from({ length: count }, (_, index) =>
        `<circle class="m-return" cx="${chartX((index + 1) * returnDistance)}" cy="${plot.top}" r="6"/>`
      ).join('');
      current.setAttribute('cx', x);
      current.setAttribute('cy', y);
      current.setAttribute('r', d > 0 && Math.abs(d - count * returnDistance) < 1e-9 ? 3 : 6);
      setValue('path', (2 * d).toFixed(2));
      setValue('intensity', brightness.toFixed(2));
      setValue('count', count);
      setValue('interval', count > 0 ? returnDistance.toFixed(2) : '待测');
      setValue('travel', d.toFixed(2));
      slider.value = d.toFixed(2);
      slider.setAttribute('aria-valuetext', `${d.toFixed(2)} 微米`);
    }

    function pause() {
      if (animation !== null) cancelAnimationFrame(animation);
      animation = null;
      button.textContent = displacement >= end ? '重播' : '移远镜面';
    }

    button.addEventListener('click', () => {
      if (animation !== null) {
        pause();
        return;
      }
      if (displacement >= end) displacement = 0;
      draw();
      button.textContent = '暂停';
      const started = performance.now();
      const initial = displacement;
      function step(timestamp) {
        displacement = Math.min(end, initial + (timestamp - started) / 5000 * end);
        draw();
        if (displacement >= end) pause();
        else animation = requestAnimationFrame(step);
      }
      animation = requestAnimationFrame(step);
    });

    root.querySelector('.michelson-reset').addEventListener('click', () => {
      displacement = 0;
      pause();
      draw();
    });
    slider.addEventListener('input', () => {
      displacement = slider.valueAsNumber;
      pause();
      draw();
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    window.Reveal?.on('slidechanged', ({ previousSlide }) => {
      if (previousSlide?.contains(root)) pause();
    });
    draw();
  }

  const stage = document.querySelector('.michelson-stage');
  if (stage) {
    const fit = () => stage.style.setProperty('--michelson-scale', Math.min(innerWidth / 1280, innerHeight / 720));
    addEventListener('resize', fit);
    fit();
  }
  for (const root of document.querySelectorAll('[data-michelson-count]')) mount(root);
})();
