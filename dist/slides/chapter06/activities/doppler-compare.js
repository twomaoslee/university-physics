(() => {
  'use strict';

  const waveSpeed = 10;
  const sourcePeriod = 0.5;
  const sourceOrigin = 4;
  const receiverOrigin = 38;
  const duration = 4;
  const speedChoices = [0, 2, 4];
  const emissionTimes = Array.from({ length: 29 }, (_, index) => (index - 20) * sourcePeriod);
  const spatialX = metres => 36 + 480 * metres / 45;
  const timeX = seconds => 36 + 480 * seconds / duration;

  function caseState(time, sourceSpeed, receiverSpeed) {
    const source = sourceOrigin + sourceSpeed * time;
    const receiver = receiverOrigin - receiverSpeed * time;
    const waveSpacing = (waveSpeed - sourceSpeed) * sourcePeriod;
    const fronts = emissionTimes.filter(emitted => emitted <= time).map(
      emitted => sourceOrigin + sourceSpeed * emitted + waveSpeed * (time - emitted)
    ).filter(position => position >= 0 && position <= 45);
    const arrivals = emissionTimes.map(
      emitted => (receiverOrigin - sourceOrigin + (waveSpeed - sourceSpeed) * emitted) / (waveSpeed + receiverSpeed)
    ).filter(arrived => arrived > 0 && arrived <= time + 1e-10);
    const last = arrivals.length - 1;
    return {
      source, receiver, waveSpacing, fronts, arrivals,
      interval: last < 1 ? null : arrivals[last] - arrivals[last - 1]
    };
  }

  function ticks(values, convert, y) {
    return values.map(value => `
      <line class="grid" x1="${convert(value)}" x2="${convert(value)}" y1="${y - 9}" y2="${y + 5}"/>
      <text x="${convert(value)}" y="${y + 27}" text-anchor="middle">${value}</text>`).join('');
  }

  function panelMarkup(movingSource) {
    const mode = movingSource ? 'source' : 'receiver';
    return `
      <div class="doppler-panel" data-case="${mode}" role="group" aria-labelledby="doppler-${mode}">
        <header>
          <h3 id="doppler-${mode}">${movingSource ? '波源向右运动' : '观察者向左运动'}</h3>
          <span>${movingSource ? '观察者静止' : '波源静止'}</span>
        </header>
        <svg viewBox="0 0 552 244" role="img" aria-label="上方标出介质中波峰的位置，下方标出波峰到达观察者的时刻">
          <g aria-hidden="true">
            <text x="36" y="23">介质中的波峰向右传播</text>
            <text x="516" y="23" text-anchor="end">括号标出一个波长</text>
            <path class="axis" d="M270 16 h25 l-6 -5 m6 5 l-6 5" fill="none"/>
            <line class="axis" x1="36" x2="516" y1="83" y2="83"/>
            ${ticks([0, 10, 20, 30, 40], spatialX, 83)}
            <text x="516" y="143" text-anchor="end">位置 (m)</text>
            <g data-fronts></g>
            <path class="separation" data-spacing></path>
            <circle class="source" data-source cy="66" r="8"></circle>
            <rect class="receiver" data-receiver y="58" width="16" height="16" rx="3"></rect>
            <text class="source-label" data-source-label y="52" text-anchor="middle">波源</text>
            <text class="receiver-label" data-receiver-label y="52" text-anchor="middle">观察者</text>
            <text x="36" y="169">波峰到达时刻（每点一次）</text>
            <line class="axis" x1="36" x2="516" y1="203" y2="203"/>
            ${ticks([0, 1, 2, 3, 4], timeX, 203)}
            <text x="505" y="169" text-anchor="end">时间 (s)</text>
            <g data-arrivals></g>
            <path class="separation" data-interval></path>
            <path class="cursor" data-cursor></path>
          </g>
        </svg>
        <dl class="doppler-values">
          <div><dt>波长 (m)</dt><dd data-value="spacing"></dd></div>
          <div><dt>接收个数</dt><dd data-value="count"></dd></div>
          <div><dt>到达间隔 (s)</dt><dd data-value="interval"></dd></div>
          <div><dt>接收频率 (Hz)</dt><dd data-value="frequency"></dd></div>
        </dl>
      </div>`;
  }

  function drawPanel(panel) {
    const select = selector => panel.querySelector(selector);
    const modeLabel = select('h3');
    const fronts = select('[data-fronts]');
    const arrivals = select('[data-arrivals]');
    const spacing = select('[data-spacing]');
    const cursor = select('[data-cursor]');
    const intervalMark = select('[data-interval]');
    const intervalValue = select('[data-value="interval"]');
    const source = select('[data-source]');
    const sourceLabel = select('[data-source-label]');
    const receiver = select('[data-receiver]');
    const receiverLabel = select('[data-receiver-label]');
    const spacingValue = select('[data-value="spacing"]');
    const countValue = select('[data-value="count"]');
    const frequencyValue = select('[data-value="frequency"]');

    return (time, sourceSpeed, receiverSpeed) => {
      const frame = caseState(time, sourceSpeed, receiverSpeed);
      if (panel.dataset.case === 'source') modeLabel.textContent = sourceSpeed ? '波源向右运动' : '波源静止';
      else modeLabel.textContent = receiverSpeed ? '观察者向左运动' : '观察者静止';
      const sx = spatialX(frame.source);
      const rx = spatialX(frame.receiver);
      const recentFront = frame.fronts.find(front => front <= frame.receiver + 1e-10);
      const endMark = spatialX(recentFront);
      const startMark = spatialX(recentFront - frame.waveSpacing);
      fronts.innerHTML = frame.fronts.map(position => `
        <line class="front" x1="${spatialX(position)}" x2="${spatialX(position)}" y1="55" y2="77"/>`).join('');
      spacing.setAttribute('d', `M${startMark},115 v8 H${endMark} v-8`);
      source.setAttribute('cx', sx);
      sourceLabel.setAttribute('x', sx);
      receiver.setAttribute('x', rx - 8);
      receiverLabel.setAttribute('x', rx);
      arrivals.innerHTML = frame.arrivals.map(arrived => `
        <circle class="arrival" cx="${timeX(arrived)}" cy="191" r="4.2"/>`).join('');
      cursor.setAttribute('d', `M${timeX(time)},179 v23`);
      spacingValue.textContent = frame.waveSpacing.toFixed(2);
      countValue.textContent = frame.arrivals.length;
      if (frame.interval === null) {
        intervalValue.textContent = frequencyValue.textContent = '待测';
        intervalMark.setAttribute('d','');
      } else {
        intervalValue.textContent = frame.interval.toFixed(3);
        frequencyValue.textContent = (1/frame.interval).toFixed(2);
        const [first,second] = frame.arrivals.slice(-2).map(timeX);
        intervalMark.setAttribute('d',`M${first} 187 v-6 H${second} v6`);
      }
    };
  }

  function mount(root) {
    root.innerHTML = `
      <p class="doppler-prompt">两组的接近速率相同。先比波峰间距，再拖到 4 s，哪组相邻两次接收的时间间隔更短？</p>
      <div class="doppler-panels">${panelMarkup(true)}${panelMarkup(false)}</div>
      <div class="doppler-controls" role="group" aria-label="两组共用的速度与时间控制">
        <button type="button" class="doppler-play">播放</button>
        <button type="button" class="doppler-reset">时间归零</button>
        <div class="doppler-speeds" role="group" aria-label="设定两组相同的接近速率">
          <span>接近速率 (m/s)</span>
          ${speedChoices.map(speed => `<button type="button" data-speed="${speed}" aria-label="接近速率 ${speed} 米每秒">${speed}</button>`).join('')}
        </div>
        <div class="doppler-time">
          <label for="doppler-time">时间</label>
          <input id="doppler-time" type="range" min="0" max="${duration}" value="0" step="0.01">
        </div>
        <span class="doppler-clock"><i>t</i> = <span data-time>0.00</span> s</span>
      </div>
      <p class="doppler-model">介质静止，波速 10 m/s，波源频率 2 Hz。自 0 s 开始计数，相邻波峰的到达间隔 Δt 给出接收频率 f<sub>R</sub> = 1/Δt。</p>`;

    const drawSource = drawPanel(root.querySelector('[data-case="source"]'));
    const drawReceiver = drawPanel(root.querySelector('[data-case="receiver"]'));
    const play = root.querySelector('.doppler-play');
    const reset = root.querySelector('.doppler-reset');
    const slider = root.querySelector('#doppler-time');
    const clock = root.querySelector('[data-time]');
    const speedButtons = [...root.querySelectorAll('[data-speed]')];

    let speed = 4;
    let time = 0;
    let animation = null;

    function render() {
      const sample = Math.floor(100 * time + 1e-8) / 100;
      drawSource(sample, speed, 0);
      drawReceiver(sample, 0, speed);
      const readable = sample.toFixed(2);
      slider.value = readable;
      slider.setAttribute('aria-valuetext', `${readable} 秒`);
      clock.textContent = readable;
    }

    function pause() {
      if (animation !== null) cancelAnimationFrame(animation);
      animation = null;
      play.textContent = time === duration ? '重播' : '播放';
    }

    play.addEventListener('click', () => {
      if (animation !== null) {
        pause();
        return;
      }
      if (time === duration) time = 0;
      render();
      play.textContent = '暂停';
      const started = performance.now();
      const initial = time;
      function tick(now) {
        time = Math.min(duration, initial + (now - started) / 1000);
        render();
        if (time === duration) pause();
        else animation = requestAnimationFrame(tick);
      }
      animation = requestAnimationFrame(tick);
    });

    reset.addEventListener('click', () => {
      time = 0;
      pause();
      render();
    });
    slider.addEventListener('input', () => {
      time = slider.valueAsNumber;
      pause();
      render();
    });
    function selectSpeed(selected) {
      pause();
      speed = selected;
      speedButtons.forEach(button => button.setAttribute('aria-pressed', Number(button.dataset.speed) === speed));
      render();
    }
    speedButtons.forEach(button => button.addEventListener('click', () => selectSpeed(Number(button.dataset.speed))));
    selectSpeed(speed);
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    document.addEventListener('reader-overlay', pause);
    window.Reveal?.on('slidechanged', ({ previousSlide }) => {
      if (previousSlide?.contains(root)) pause();
    });
  }

  const stage = document.querySelector('.doppler-stage');
  if (stage) {
    const fit = () => stage.style.setProperty('--doppler-scale', Math.min(innerWidth / 1280, innerHeight / 720));
    window.addEventListener('resize', fit);
    fit();
  }
  for (const root of document.querySelectorAll('[data-doppler-compare]')) mount(root);
})();
