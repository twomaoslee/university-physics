(() => {
  'use strict';

  const pi = Math.PI;
  const sinDegrees = angle => Math.sin(pi * angle / 180);
  const cosDegrees = angle => Math.cos(pi * angle / 180);
  const sinc = x => Math.abs(x) < 1e-9 ? 1 : Math.sin(x) / x;
  const fixed = (number, decimals = 2) => Number(number).toFixed(decimals);
  const range = (key, label, unit, min, max, step, value) => ({ key, label, unit, min, max, step, value });
  const choices = (key, label, values, value) => ({ key, label, values, value });

  const action = (key, label, values, run) => ({ key, label, values, run });
  const firstSidePeak = 1.4302966531242028;
  const braggWavelength = 0.154;
  const braggSpacing = 0.20;
  const models = {
    slit: {
      task: '比较侧峰',
      title: '单缝衍射：从缝内相位到屏上光强',
      question: '先看三个半波带处的棕色合相量，再点“首侧峰”。右下图中，三带位置是否正好位于光强峰顶？',
      panels: ['缝内相位与子波的相量和', '同一观察点的远场光强'],
      note: '观察角 θ 从缝面法线量起。横轴 u = a sin θ / λ 表示缝两端的光程差相当于几个波长。沿缝依次相加，弧的首尾连线给出合相量。',
      controls: [
        range('direction', '光程差 / λ', '', 0, 3, 0.001, 1.5),
        action('landmark', '定位', [[1, '首暗纹'], [1.5, '三个半波带'], [firstSidePeak, '首侧峰']], (s,v) => {s.direction = v;})
      ],
      update: slit
    },
    exposure: {
      task: '比较曝光',
      title: '曝光时间与条纹可见度',
      question: '条纹每秒向一侧移动两个间距。曝光多久，相机记录的明暗差会第一次消失？',
      panels: ['开快门瞬间的条纹', '曝光期间的平均光强'],
      note: '等强、同偏振，两光频差 2 Hz。曝光均从同一时刻开始；横坐标以条纹间距为单位，两图共用亮度标尺。',
      controls: [
        range('duration', '曝光时间', 's', 0, 1, 0.025, 0.1),
        action('shutter', '曝光', [[0.25, '半周期'], [0.5, '一周期'], [1, '两周期']], (s,v) => {s.duration = v;})
      ],
      update: exposure
    },
    bragg: {
      task: '测量峰位',
      title: '布拉格衍射的峰位与测角',
      question: '点左峰，再按“记录一级峰”。用同样的方法记录右峰，比较两次测得的晶面间距。',
      panels: ['晶面转过 θ，探测器转过 2θ', '衍射强度随探测器角度的变化'],
      note: '波长 λ = 0.154 nm，12 个等距晶面等幅散射。将探测器角度的一半代入 d = kλ / (2 sin θ)，k 为峰的级次。',
      controls: [
        range('detector', '探测器角', '°', 10, 110, 0.1, 36),
        action('peak', '', [[1, '记录一级峰'], [2, '记录二级峰']], recordBraggPeak)
      ],
      onChange(s) { s.message = ''; },
      update: bragg
    },
    young: {title:'杨氏双缝干涉与波长测量'},
    newton: {
      title: '介质折射率对牛顿环半径的影响',
      question: '透镜与玻璃板保持点接触。从空气换成水，中心的亮暗和第 3 条暗环的半径怎样变？',
      panels: ['反射光中的同心圆环', '沿半径测得的光强'],
      note: '玻璃折射率 1.52，膜折射率低于玻璃。正入射真空波长 600 nm，透镜曲率半径 0.80 m。光强按条纹最大值归一。',
      controls: [
        choices('medium', '间隙介质', [[1, '空气 1.00'], [1.33, '水 1.33'], [1.45, '液体 1.45']], 1)
      ],
      update: newton
    },
    rayleigh: {
      task: '调到临界',
      title: '圆孔成像的瑞利分辨判据',
      question: '缩小两斑中心距，让右斑中心落在左斑的虚线圆上。观察此时右图：两个亮峰之间还有凹谷吗？',
      panels: ['像面上的强度分布', '穿过两斑中心的光强剖面'],
      note: '虚线圆标出左斑的第一暗环。右斑中心恰落在这条环上，就是瑞利分辨位置。两点光源互不相干且等亮，剖面以单斑峰值为 1。',
      controls: [
        range('separation', '两斑中心距', '倍', 0.4, 1.8, 0.02, 1.5),
        choices('rayleigh', '定位', [[1, '瑞利位置']], 0)
      ],
      update: rayleigh
    },
    grating: {
      title: '光栅衍射的主峰宽度与缺级',
      question: '增加缝数，观察主峰怎样变窄。保持缝数，依次比较五档缝宽，哪些会使第 +4 级消失？',
      panels: ['多缝干涉因子', '叠加单缝包络后的光强'],
      note: '横坐标为无量纲光程差 d sinθ/λ，整数对应干涉主极大。光强以各自的零级强度归一。',
      controls: [
        range('slits', '缝数', '条', 2, 12, 1, 4),
        choices('ratio', '缝宽 / 缝距', [[0.125, '1/8'], [0.2, '1/5'], [0.25, '1/4'], [1/3, '1/3'], [0.5, '1/2']], 0.125)
      ],
      update: grating
    },
    polarizers: {
      task: '转动中间片',
      title: '三片偏振片的透射光强',
      question: '转动中间片找最亮位置。将外片夹角从 90° 改为 60°，峰顶移到哪个角度？',
      panels: ['依次通过三片的光强', '第三片后的光强（占入射光的 %）'],
      note: '自然光入射，三片均为理想线偏振片。各片透振轴的角度从竖直方向量起。',
      controls: [
        choices('outer', '外片夹角', [[90, '90°'], [60, '60°']], 90),
        range('angle', '中间片与第一片夹角', '°', 0, 90, 1, 0)
      ],
      update: polarizers
    }
  };

  function controlsMarkup(key, definitions) {
    return definitions.map(control => {
      const id = `optics-${key}-${control.key}`;
      if (control.values) {
        return `<div class="optics-control" data-optics-control="${control.key}" role="group" aria-labelledby="${id}">
          <span id="${id}">${control.label}</span>
          <div class="optics-buttons">${control.values.map(([value, name]) =>
            `<button type="button" data-choice="${value}" aria-pressed="false">${name}</button>`).join('')}</div>
        </div>`;
      }
      return `<div class="optics-control" data-optics-control="${control.key}">
        <label for="${id}">${control.label}</label>
        <input type="range" id="${id}" name="${control.key}" min="${control.min}" max="${control.max}" step="${control.step}" value="${control.value}">
        <output for="${id}"></output>
      </div>`;
    }).join('');
  }

  function mount(root, key) {
    if (key === 'young') {mountYoung(root);return;}
    const model = models[key];
    const initial = () => Object.fromEntries(model.controls.filter(c => !c.run).map(c => [c.key, c.value]));
    let state = initial();
    root.innerHTML = `
      <div class="optics-question"><strong>${model.task || '先预测'}</strong>${model.question}</div>
      <div class="optics-panels">${model.panels.map(title =>
        `<div class="optics-panel"><h3>${title}</h3><div class="optics-frame"></div><div class="optics-readout"></div></div>`).join('')}</div>
      <div class="optics-controls">${controlsMarkup(key, model.controls)}<button type="button" data-optics-reset>重置</button></div>
      <div class="optics-note">${model.note}</div>`;
    const view = {
      frames: root.querySelectorAll('.optics-frame'),
      readouts: root.querySelectorAll('.optics-readout')
    };
    const bindings = model.controls.map(control => {
      const group = root.querySelector(`[data-optics-control="${control.key}"]`);
      const input = group.querySelector('input');
      const output = group.querySelector('output');
      const buttons = [...group.querySelectorAll('[data-choice]')];
      if (input) input.addEventListener('input', () => {
        state[control.key] = input.valueAsNumber;
        model.onChange?.(state, control.key);
        update();
      });
      buttons.forEach(button => button.addEventListener('click', () => {
        const value = Number(button.dataset.choice);
        if (control.run) control.run(state, value);
        else if (control.key === 'rayleigh') state.separation = value;
        else {
          state[control.key] = value;
          model.onChange?.(state, control.key);
        }
        update();
      }));
      return { control, input, output, buttons };
    });

    if (key === 'bragg') {
      const spectrum = view.frames[1];
      spectrum.classList.add('optics-pick-angle');
      spectrum.addEventListener('click', event => {
        const chart = spectrum.querySelector('svg');
        const local = new DOMPoint(event.clientX, event.clientY).matrixTransform(chart.getScreenCTM().inverse());
        if (local.x < bounds.left || local.x > bounds.right || local.y < bounds.top - 8 || local.y > bounds.bottom + 8) return;
        const angle = 10 + (local.x - bounds.left) * 100 / (bounds.right - bounds.left);
        state.detector = Math.round(angle * 10) / 10;
        state.message = '';
        update();
      });
    }

    function update() {
      for (const { control, input, output, buttons } of bindings) {
        const value = control.key === 'rayleigh' ? state.separation : state[control.key];
        if (input) {
          input.value = value;
          const decimals = Math.min(3, String(control.step).split('.')[1]?.length || 0);
          const readable = decimals ? fixed(value, decimals) : String(value);
          output.value = control.unit === '°' ? readable + control.unit : readable + ' ' + control.unit;
          input.setAttribute('aria-valuetext', output.value);
        }
        buttons.forEach(button => {
          if (control.run) button.removeAttribute('aria-pressed');
          else button.setAttribute('aria-pressed', String(Math.abs(Number(button.dataset.choice) - value) < 1e-9));
        });
      }
      model.update(state, view);
    }
    root.querySelector('[data-optics-reset]').addEventListener('click', () => {
      state = initial();
      update();
    });
    update();
  }

  const bounds = { left: 55, right: 534, top: 14, bottom: 234 };
  const svg = (width, height, label, content) =>
    `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}">${content}</svg>`;
  const line = (x1,y1,x2,y2,style) =>
    `<line class="${style}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const text = (x,y,label,anchor='middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}">${label}</text>`;
  const marker = (x,y,r=5) => `<circle class="optics-cursor" cx="${x}" cy="${y}" r="${r}"/>`;
  const readouts = (view, index, ...items) => {
    view.readouts[index].innerHTML = items.map(([label,value]) => `<span>${label} <b>${value}</b></span>`).join('');
  };

  function profile({ domain, ticks, units, end = 1, yTicks = [0, 0.5, 1], series, guides = [], points = [], curveLabels = [], description }) {
    const [lo, hi] = domain;
    const { left, right, top, bottom } = bounds;
    const xAt = x => left + (x-lo)/(hi-lo)*(right-left);
    const yAt = y => bottom - y/end*(bottom-top);
    let content = '';
    for (const x of ticks) content += line(xAt(x),top,xAt(x),bottom,'optics-grid') + text(xAt(x),258,x);
    for (const y of yTicks) content += line(left,yAt(y),right,yAt(y),'optics-grid') + text(left-10,yAt(y)+6,y,'end');
    content += line(left,top,left,bottom,'optics-axis') + line(left,bottom,right,bottom,'optics-axis');
    content += text(right,286,units,'end');
    for (const guide of guides) content += line(xAt(guide),top,xAt(guide),bottom,'optics-guide');
    for (const [fn, style] of series) {
      const samples = 1400;
      const path = Array.from({length:samples+1}, (_, ix) => {
        const x = lo+(hi-lo)*ix/samples;
        return `${fixed(xAt(x))},${fixed(yAt(fn(x)))}`;
      }).join(' ');
      content += `<polyline class="${style}" points="${path}"/>`;
    }
    for (const [x,y,label,style] of curveLabels) {
      content += '<text class="optics-line-label '+style+'" x="'+xAt(x)+'" y="'+yAt(y)+'">'+label+'</text>';
    }
    for (const [x,y] of points) content += marker(xAt(x),yAt(y));
    return svg(552,294,description,content);
  }

  function grayscale(i) {
    const value = Math.round(17 + Math.min(1, Math.max(0,i))*228);
    return `rgb(${value},${value},${value})`;
  }


  function polyline(coords, color, width = 3, extra = '') {
    const pairs = coords.map(([x,y]) => fixed(x)+','+fixed(y)).join(' ');
    return '<polyline points="'+pairs+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linejoin="round" '+extra+'/>';
  }

  function slit({ direction: u }, view) {
    const intensity = x => sinc(pi*x)**2;
    const phase = 2*pi*u;
    const x0 = 78, width = 408;
    let band = text(x0,24,'缝左沿','start')+text(x0+width,24,'缝右沿','end');
    for (let n = 0; n < Math.max(1,Math.ceil(2*u)); n++) {
      const start = u === 0 ? 0 : n/(2*u);
      const end = u === 0 ? 1 : Math.min(1,(n+1)/(2*u));
      band += '<rect x="'+(x0+width*start)+'" y="37" width="'+width*(end-start)+'" height="45" fill="'+(n%2 ? '#e4eff5' : '#f2e4cf')+'"/>';
    }
    band += '<rect x="78" y="37" width="408" height="45" fill="none" stroke="#7795a8"/>';
    for (let j=0;j<=14;j++) {
      const fraction = j/14, cx=x0+width*fraction, cy=60;
      const a=phase*fraction, vx=13*Math.cos(a), vy=-13*Math.sin(a);
      band += '<path d="M'+(cx-vx*.65)+','+(cy-vy*.65)+' L'+(cx+vx)+','+(cy+vy)+' l'+(-.33*vx+.22*vy)+','+(-.33*vy-.22*vx)+' M'+(cx+vx)+','+(cy+vy)+' l'+(-.33*vx-.22*vy)+','+(-.33*vy+.22*vx)+'" fill="none" stroke="#244f6b" stroke-width="1.8"/>';
    }
    band += text(282,112,'各位置的子波相位（箭头每转半圈为一带）');
    const origin = [181,239], scale = Math.min(340,116 * Math.max(1,pi*u));
    const tip = f => phase === 0 ? [origin[0]+scale*f,origin[1]] :
      [origin[0]+scale*Math.sin(phase*f)/phase, origin[1]-scale*(1-Math.cos(phase*f))/phase];
    let diagram = line(111,239,424,239,'optics-axis')+line(181,246,181,118,'optics-axis') + text(421,261,'实部')+text(107,142,'虚部');
    const chunks = Math.max(1,Math.ceil(2*u));
    for (let n=0;n<chunks;n++) {
      const a=u ? n/(2*u):0, b=u ? Math.min(1,(n+1)/(2*u)):1;
      const pts=Array.from({length:34},(_,j)=>tip(a+(b-a)*j/33));
      diagram += polyline(pts,n%2?'#447b7c':'#0070c0',4);
    }
    const end=tip(1), dx=end[0]-origin[0], dy=end[1]-origin[1], l=Math.hypot(dx,dy);
    if (l>5) {
      const a=Math.atan2(dy,dx), arrow=7;
      diagram += polyline([origin,end],'#a75710',3)+polyline([[end[0]-arrow*Math.cos(a-.48),end[1]-arrow*Math.sin(a-.48)],end,[end[0]-arrow*Math.cos(a+.48),end[1]-arrow*Math.sin(a+.48)]],'#a75710',3);
    } else diagram += marker(...end,4);
    diagram += line(351,194,411,194,'optics-axis') + text(381,180,'A₀ 为中央振幅') + text(381,220,fixed(60/scale,2)+' A₀');
    diagram += text(286,291,'蓝绿弧段对应各半波带，棕箭头连接首尾');
    view.frames[0].innerHTML=svg(552,300,'缝上的相位逐点改变；按缝宽积分，弧段的首尾连线给出合振幅。',band+diagram);
    const left=68, right=522;
    let plot='';
    const windows = [
      {label:'全强度', top:25, bottom:111, start:0, stop:3, limit:1, ticks:[0,1,2,3]},
      {label:'首侧峰放大', top:166, bottom:246, start:1, stop:2, limit:.06, ticks:[1,1.25,1.5,1.75,2]}
    ];
    for (const {label,top,bottom,start,stop,limit,ticks} of windows) {
      const xAt=v=>left+(right-left)*(v-start)/(stop-start);
      const yAt=val=>bottom-(bottom-top)*val/limit;
      plot+=text(left,top-7,label,'start')+line(left,top,left,bottom,'optics-axis')+line(left,bottom,right,bottom,'optics-axis');
      for (const val of [0,limit]) plot+=text(left-8,yAt(val)+4,val,'end');
      for (const val of ticks) plot+=line(xAt(val),top,xAt(val),bottom,'optics-grid')+text(xAt(val),bottom+19,val);
      plot+=line(xAt(1.5),top,xAt(1.5),bottom,'optics-guide');
      const pts=Array.from({length:501},(_,i)=>{
        const x=start+(stop-start)*i/500;
        return [xAt(x),yAt(intensity(x))];
      });
      plot+=polyline(pts,'#0070c0');
      if (limit<1) plot+='<circle cx="'+xAt(firstSidePeak)+'" cy="'+yAt(intensity(firstSidePeak))+'" r="4.5" fill="#0070c0"/>';
      if (u>=start && u<=stop) plot+=line(xAt(u),top,xAt(u),bottom,'optics-measure')+marker(xAt(u),yAt(intensity(u)),4);
    }
    plot+=text(285,295,'横轴 u；虚线为三带位置，蓝点为首侧峰');
    view.frames[1].innerHTML=svg(552,305,'上图为全部光强，下图放大第一、第二暗纹间的区域。对照三带位置与实际峰顶。',plot);
    readouts(view,0,['两端相位差',fixed(2*u,3)+'π'],['合振幅 / 中央振幅',fixed(Math.abs(sinc(pi*u)),4)]);
    readouts(view,1,['光程差 / λ',fixed(u,3)],['相对中央强度',fixed(intensity(u)*100,2)+'%']);
  }

  function exposure({ duration }, view) {
    const cycles=2*duration;
    const signed=sinc(pi*cycles);
    const instant=x=>(1+Math.cos(2*pi*x))/2;
    const averaged=x=>(1+signed*Math.cos(2*pi*x+pi*cycles))/2;
    function frame(fn, description, name) {
      const xAt=x=>56+(x+2)*119, yAt=y=>222-106*y;
      // One continuous strip avoids subpixel seams at projector and browser zoom levels.
      const stops=Array.from({length:241},(_,i)=>'<stop offset="'+i/240+'" stop-color="'+grayscale(fn(-2+i/60))+'"/>').join('');
      let out='<defs><linearGradient id="'+name+'">'+stops+'</linearGradient></defs><rect x="56" y="11" width="476" height="72" fill="url(#'+name+')"/>';
      for(const x of [-2,-1,0,1,2]) out+=line(xAt(x),105,xAt(x),222,'optics-grid')+text(xAt(x),250,x);
      for(const y of [0,.5,1]) out+=line(56,yAt(y),532,yAt(y),'optics-grid')+text(48,yAt(y)+6,y,'end');
      out+=line(56,105,56,222,'optics-axis')+line(56,222,532,222,'optics-axis');
      out+=polyline(Array.from({length:481},(_,j)=>{const x=-2+j/120;return [xAt(x),yAt(fn(x))]}),'#0070c0');
      return svg(552,290,description,out+text(530,282,'屏上位置 / 条纹间距','end'));
    }
    view.frames[0].innerHTML=frame(instant,'开快门时各处的条纹与强度剖面，瞬时峰值为一。','exposure-instant-strip');
    view.frames[1].innerHTML=frame(averaged,'曝光窗内取平均，强度剖面与条纹共用相同位置和亮度标尺。','exposure-average-strip');
    readouts(view,0,['单个漂移周期','0.500 s'],['瞬时可见度','1.000']);
    readouts(view,1,['曝光跨过',fixed(cycles,2)+' 周期'],['记录可见度',fixed(Math.abs(signed),3)]);
  }

  function braggSignal(angle) {
    const q = 2 * braggSpacing * sinDegrees(angle/2) / braggWavelength;
    const denominator = Math.sin(pi*q);
    return Math.abs(denominator) < 1e-8 ? 1 : (Math.sin(12*pi*q)/(12*denominator))**2;
  }

  function recordBraggPeak(state, order) {
    const q = 2 * braggSpacing * sinDegrees(state.detector/2) / braggWavelength;
    if (Math.round(q) !== order || braggSignal(state.detector) < .95) {
      state.message = order === 1 ? '将游标移到左侧高峰顶端' : '将游标移到右侧高峰顶端';
      return;
    }
    state.peaks = {...state.peaks, [order]:state.detector};
    state.message = '';
  }

  function bragg({detector, peaks={}, message}, view) {
    const theta=detector/2;
    const cx=241, cy=161;
    const point=(angle,r)=>[cx+r*cosDegrees(angle),cy-r*sinDegrees(angle)];
    const arc=(angle,r,cls)=>{const end=point(angle,r);return '<path class="'+cls+'" d="M'+(cx+r)+','+cy+' A'+r+','+r+' 0 0 0 '+end.join(',')+'"/>';};
    let apparatus=line(34,cy,cx,cy,'optics-curve')+polyline([[100,cy-5],[113,cy],[100,cy+5]],'#0070c0')+
      text(77,cy-17,'入射束')+line(cx,cy,526,cy,'optics-grid')+text(520,cy+27,'前向（0°）','end');
    for(let j=-1;j<=1;j++) {
      const offset=j*8, shift=[offset*sinDegrees(theta),offset*cosDegrees(theta)];
      const a=point(theta,-109),b=point(theta,109);
      apparatus+=polyline([[a[0]+shift[0],a[1]+shift[1]],[b[0]+shift[0],b[1]+shift[1]]],'#487d77',j===0?3:1.8);
    }
    const det=point(detector,125), start=point(detector,0);
    apparatus+=polyline([start,det],'#0070c0',3)+arc(detector,83,'optics-guide')+arc(theta,42,'optics-axis')+
      '<circle cx="'+det[0]+'" cy="'+det[1]+'" r="9" fill="#925112"/>'+
      text(det[0]+12,det[1]-13,'探测器','start')+
      text(...point(detector*.8,101),'2θ') +
      text(...point(theta*.47,61),'θ') +
      text(point(theta,-110)[0]-10,point(theta,-110)[1]+23,'晶面','end');
    view.frames[0].innerHTML=svg(552,294,'入射束水平，晶面从水平转过掠射角，探测器转过其两倍。',apparatus);
    view.frames[1].innerHTML=profile({domain:[10,110],ticks:[10,30,50,70,90,110],units:'探测器角 2θ (°)',series:[[braggSignal,'optics-curve']],guides:[detector],points:[[detector,braggSignal(detector)]],description:'十二个晶面的归一化衍射强度随探测器角度变化，标记为当前读数。'});
    readouts(view,0,['晶面掠射角 θ',fixed(theta,2)+'°'],['当前相对强度',fixed(braggSignal(detector),3)]);
    const saved=k=>peaks[k]===undefined?'待记录':fixed(peaks[k],1)+'° · '+fixed(k*braggWavelength/(2*sinDegrees(peaks[k]/2)),3)+' nm';
    readouts(view,1,['一级',saved(1)],['二级',saved(2)]);
    if (message) {
      const notice = document.createElement('div');
      notice.className = 'optics-feedback';
      notice.setAttribute('role','status');
      notice.textContent = message;
      view.frames[1].append(notice);
    }
  }
  function mountYoung(root) {
    // Distances along the rail are in metres. Transverse screen coordinates are in mm.
    const initial = {lamp:1, slit:.40, screen:1.60, gap:.40, position:0};
    const limits = {slit:[.25,.65,.01], screen:[1.30,2.00,.01], position:[0,12,.02]};
    const optics = {
      1: {wavelength:500, rgb:[78,238,178], beam:'#12a97e'},
      2: {wavelength:600, rgb:[255,169,76], beam:'#ed8a24'}
    };
    const railX = x => 103 + 230*x;
    const field = {left:22,right:510,min:-3,max:13};
    const mmToX = (field.right-field.left)/(field.max-field.min);
    const chartX = x => field.left+(x-field.min)*mmToX;
    let state = {...initial};
    let checked = false;
    const id = 'young-optical-bench';
    root.innerHTML = `
      <p class="optics-question">沿导轨拖动观察屏或双缝，看亮纹怎样疏密变化。将游标对准右侧第 4 级亮纹，测出光源波长。</p>
      <div class="optics-panels young-panels">
        <div class="optics-panel young-scene"><h3>双缝干涉装置</h3><div class="optics-frame">
          <svg data-young-bench viewBox="0 0 645 282" aria-label="光学导轨，双缝与观察屏可左右移动" role="group">
            <defs>
              <linearGradient id="${id}-rail" x2="0" y2="1" gradientUnits="objectBoundingBox" gradientTransform="scale(1 1)"><stop stop-color="#d4e2e9"/><stop offset=".36" stop-color="#f8fbfc"/><stop offset=".48" stop-color="#829cac"/><stop offset=".76" stop-color="#587384"/><stop offset="1" stop-color="#aec2cb"/></linearGradient>
              <linearGradient id="${id}-metal" x2="0%" y2="100%"><stop stop-color="#d7e5ea"/><stop offset=".31" stop-color="#7894a3"/><stop offset=".65" stop-color="#3d5969"/><stop offset="1" stop-color="#1f394b"/></linearGradient>
            </defs>
            <path d="M18 221 L583 221 625 205 61 205 Z" fill="#c4d3da"/>
            <path d="M18 221 H583 V235 H18 Z" fill="url(#${id}-rail)" stroke="#617d8d"/>
            <path d="M583 221 L625 205 V219 L583 235 Z" fill="#698495"/>
            <path d="M34 217 H586 M48 211 H600" fill="none" stroke="#5a788b" stroke-width="2"/>
            <path data-light fill-opacity=".09"/><path data-rays fill="none" stroke-width="1.8" stroke-linejoin="round"/>
            <g data-laser></g>
            <g data-device="slit" class="young-device" role="slider" tabindex="0" aria-label="双缝架沿导轨的位置" aria-orientation="horizontal"></g>
            <g data-device="screen" class="young-device" role="slider" tabindex="0" aria-label="观察屏沿导轨的位置" aria-orientation="horizontal"></g>
            <g data-dimension></g>
          </svg>
        </div><div class="young-model">导轨方向 <span aria-hidden="true">↔</span>　缝距与屏上条纹横向放大示意</div></div>
        <div class="optics-panel"><h3>观察屏正视与相对光强</h3><div class="optics-frame">
          <svg data-young-chart viewBox="0 0 530 282" role="img" aria-label="毫米尺、亮暗条纹与相对光强共用屏上位置横轴"></svg>
        </div><div class="optics-readout young-readout"><span>游标读数 ÷ 4　<b data-spacing></b></span><span>推算波长 <b data-inferred></b></span></div></div>
      </div>
      <div class="optics-controls young-controls">
        ${controlsMarkup('young', [choices('lamp','光源',[[1,'A'],[2,'B']],1),
          range('gap','缝距 d','mm',.36,.60,.02,initial.gap),
          range('position','屏上游标','mm',0,12,.02,initial.position)])}
        <button type="button" data-verify>核对波长</button><button type="button" data-optics-reset>重置</button>
      </div>
      <div class="young-footer"><span>傍轴近似　<math aria-label="波长等于缝距乘条纹间距除以屏距"><mi>λ</mi><mo>=</mo><mfrac><mrow><mi>d</mi><mi>Δ</mi><mi>x</mi></mrow><mi>D</mi></mfrac></math></span><span class="young-status" role="status" data-feedback></span></div>`;
    const q = sel=>root.querySelector(sel);
    const bench = q('[data-young-bench]'), chart = q('[data-young-chart]');
    const stage = key => q('[data-device="'+key+'"]');
    const post = (x, top) => `<path d="M${x-19} 214 l12 -6 h34 l-12 6 z" fill="#93a9b4"/><path d="M${x-19} 214 h34 v7 h-34z" fill="#3f5867"/>
      <rect x="${x-5}" y="${top}" width="10" height="${212-top}" fill="url(#${id}-rail)" stroke="#698290"/>
      <rect x="${x-10}" y="196" width="20" height="13" rx="3" fill="#587181"/><circle cx="${x+7}" cy="200" r="3" fill="#304c5d"/>`;
    const xAxis=132;
    const tilt = 'matrix(.82,-.34,0,1,0,'+xAxis+')';
    const deviceTag=(name,x,y,width) => `<rect class="young-hit" x="${x-width/2}" y="${y-23}" width="${width}" height="33" rx="6"/><text class="young-tag" x="${x}" y="${y}" text-anchor="middle">${name} ↔</text>`;
    q('[data-laser]').innerHTML = post(84,145)+`<path d="M32 117 L46 109 H106 L98 117 Z" fill="#95aebb"/><rect x="32" y="117" width="66" height="31" rx="4" fill="url(#${id}-metal)"/><path d="M98 117 L106 109 V141 L98 148 Z" fill="#375464"/>
      <ellipse cx="104" cy="${xAxis}" rx="7" ry="12" fill="#203b49"/><ellipse data-aperture cx="106" cy="${xAxis}" rx="3" ry="7"/>
      <text x="65" y="79" text-anchor="middle">光源</text><path d="M65 87 v19" stroke="#7b919e"/>`;
    function stripePattern(key, zero, period, rgb) {
      const dark = [13,24,32], stops=[];
      for(let i=0;i<=16;i++){
        const fraction=i/16, intensity=Math.cos(pi*fraction)**2;
        const color=rgb.map((v,j)=>Math.round(dark[j]+intensity*(v-dark[j])));
        stops.push(`<stop offset="${fraction}" stop-color="rgb(${color.join(',')})"/>`);
      }
      return `<defs><linearGradient id="${id}-color-${key}">${stops.join('')}</linearGradient><pattern id="${id}-stripe-${key}" patternUnits="userSpaceOnUse" x="${zero}" y="0" width="${period}" height="250" viewBox="0 0 1 1" preserveAspectRatio="none"><rect width="1" height="1" fill="url(#${id}-color-${key})"/></pattern></defs>`;
    }
    function draw() {
      const {lamp,slit,screen,gap,position}=state;
      const source=optics[lamp], distance=screen-slit, interval=source.wavelength*distance/(1000*gap);
      const inferred=position*gap*1000/(4*distance);
      const intensity=x=>Math.cos(pi*x/interval)**2;
      const slitX=railX(slit), screenX=railX(screen), apertureHalf=gap*37;
      const setDevice=(key,label,x,value,art)=>{
        const el=stage(key);el.setAttribute('transform','translate('+x+' 0)');
        el.setAttribute('aria-valuemin',limits[key][0]);el.setAttribute('aria-valuemax',limits[key][1]);
        el.setAttribute('aria-valuenow',fixed(value,2));
        el.setAttribute('aria-valuetext','导轨位置 '+fixed(value,2)+' 米');
        el.innerHTML=art+deviceTag(label,0,42,key==='slit'?98:122);
      };
      const point=(center,u)=>[center+.82*u,xAxis-.34*u];
      const s1=point(slitX,-apertureHalf), s2=point(slitX,apertureHalf);
      const screenTarget=point(screenX,position*3.2);
      const screenEnds=[point(screenX,-48),point(screenX,48)];
      q('[data-light]').setAttribute('d',`M105 ${xAxis-5} L${s2} L${screenEnds[1]} L${screenEnds[0]} L${s1} L105 ${xAxis+5}Z`);
      q('[data-light]').setAttribute('fill',source.beam);
      q('[data-rays]').setAttribute('d',`M105 ${xAxis} L${s1} L${screenTarget} L${s2} Z`);
      q('[data-rays]').setAttribute('stroke',source.beam);
      q('[data-aperture]').setAttribute('fill',source.beam);
      setDevice('slit','双缝架',slitX,slit,post(0,164)+`<g transform="${tilt}"><rect x="-43" y="-60" width="86" height="112" rx="4" fill="#3e5966" stroke="#162f40" stroke-width="3"/><rect x="-37" y="-54" width="74" height="99" rx="1" fill="#233b47" stroke="#77909d"/>
        ${[-apertureHalf,apertureHalf].map(u=>`<rect x="${u-2.3}" y="-37" width="4.6" height="72" fill="rgb(${source.rgb.join(',')})"/>`).join('')}</g>`);
      setDevice('screen','观察屏',screenX,screen,post(0,172)+`<g transform="${tilt}">${stripePattern('plate',0,3.2*interval,source.rgb)}
        <rect x="-53" y="-65" width="106" height="126" rx="4" fill="#e4eaec" stroke="#57707f" stroke-width="3"/>
        <rect x="-48" y="-59" width="96" height="114" fill="url(#${id}-stripe-plate)"/>
        <path d="M${position*3.2-3} 54 l3 -7 3 7" fill="#fff"/><circle cx="${position*3.2}" cy="0" r="3.6" stroke="#172d35" fill="white"/></g>`);
      const dim=q('[data-dimension]'), mid=(slitX+screenX)/2;
      dim.innerHTML=`<path d="M${slitX} 239v19 m0 -8 H${screenX} m0 -11 v19" fill="none" stroke="#5c798c" stroke-width="2"/><path d="M${slitX} 250l8 -4v8z M${screenX} 250l-8 -4v8z" fill="#5c798c"/>
        <text class="young-distance" x="${mid}" y="277" text-anchor="middle">屏距 D = ${fixed(distance)} m</text>`;
      const curve=Array.from({length:641},(_,i)=>{
        const x=field.min+(field.max-field.min)*i/640;
        return `${i?'L':'M'}${fixed(chartX(x),2)} ${fixed(192-48*intensity(x),2)}`;
      }).join(' ');
      const cursor=chartX(position), zero=chartX(0), ticks=[];
      for(let x=-2;x<=12;x++){
        ticks.push(`<path d="M${chartX(x)} 201 v${x%2?5:10}" stroke="#526f7f"/>`);
        if(x%2===0)ticks.push(text(chartX(x),232,x));
      }
      chart.innerHTML=stripePattern('chart',zero,interval*mmToX,source.rgb)+
        `<text x="${zero}" y="24" text-anchor="middle">中央亮纹</text><path d="M${zero} 30v12" stroke="#446675" stroke-width="2"/>
        <rect x="${field.left}" y="43" width="${field.right-field.left}" height="83" rx="3" fill="url(#${id}-stripe-chart)"/>
        <path d="M${field.left} 144 v48" stroke="#7792a2"/><text x="17" y="150" text-anchor="end">1</text><text x="17" y="196" text-anchor="end">0</text><path d="${curve}" fill="none" stroke="#0874a3" stroke-width="2.6"/>
        <path d="M${field.left} 201H${field.right}" stroke="#526f7f"/>${ticks.join('')}
        <path d="M${cursor} 43V197" stroke="#aa5117" stroke-width="2" stroke-dasharray="6 4"/>
        <circle cx="${cursor}" cy="${192-48*intensity(position)}" r="4.4" fill="white" stroke="#a05219" stroke-width="2"/>
        <path d="M${cursor} 201l-5 -8 h10z" fill="#a05219"/>
        <text x="${field.right}" y="270" text-anchor="end">屏上位置 x（mm）</text>`;
      q('[data-spacing]').textContent=position>0 ? fixed(position/4,3)+' mm' : '待测';
      const onFourth = Math.abs(position-4*interval) <= .05*interval;
      q('[data-inferred]').textContent = checked && onFourth ? fixed(inferred,1)+' nm' : '待核对';
      let feedback='游标对准右侧第 4 级亮纹后，按“核对波长”。';
      if(checked){
        if(onFourth)
          feedback='已对准第 4 级。光源 '+(lamp===1?'A':'B')+' 的波长为 '+source.wavelength+' nm。';
        else if(position===0) feedback='游标在中央亮纹。向右数四条亮纹，再核对。';
        else feedback='游标尚未对准第 4 级亮纹。请从中央向右数四个间距。';
      }
      q('[data-feedback]').textContent=feedback;
      for(const key of ['gap','position']){
        const inp=q('input[name="'+key+'"]'), val=state[key];
        inp.value=val;
        const valueText=fixed(val)+' mm';
        inp.setAttribute('aria-valuetext',valueText);
        inp.nextElementSibling.value=valueText;
      }
      for(const b of root.querySelectorAll('[data-choice]')) b.setAttribute('aria-pressed',String(Number(b.dataset.choice)===lamp));
    }

    function setValue(key,raw){
      const [lo,hi,step]=limits[key];
      state[key]=Number(Math.max(lo,Math.min(hi,lo+Math.round((raw-lo)/step)*step)).toFixed(2));
      checked=false;
      draw();
    }
    const localX=(svg,e)=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse()).x;
    function wireDrag(svg) {
      let active=null;
      svg.addEventListener('pointerdown', e=>{
        if(e.button!==0 || !e.isPrimary)return;
        const device=e.target.closest('[data-device]');
        if(svg===bench&&!device)return;
        const key=device?.dataset.device || 'position';
        const x=localX(svg,e);
        active={key, x, value:state[key], pointer:e.pointerId};
        svg.setPointerCapture(e.pointerId);
        e.preventDefault();
        if(key==='position')setValue(key,field.min+(x-field.left)/mmToX);
      });
      svg.addEventListener('pointermove',e=>{
        if(!active||e.pointerId!==active.pointer)return;
        const x=localX(svg,e), {key}=active;
        setValue(key,key==='position'?field.min+(x-field.left)/mmToX : active.value+(x-active.x)/230);
      });
      const end=e=>{
        if(!active||e.pointerId!==active.pointer)return;
        active=null;
        if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);
        const section=root.closest('section.lecture-slide');
        if(section) {section.tabIndex=-1;section.focus({preventScroll:true});}
      };
      for(const type of ['pointerup','pointercancel','lostpointercapture']) svg.addEventListener(type,end);
    }
    wireDrag(bench);wireDrag(chart);
    bench.addEventListener('keydown',e=>{
      const el=e.target.closest('[data-device]');
      if(!el||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.stopPropagation();e.preventDefault();
      const key=el.dataset.device,[lo,hi,step]=limits[key];
      const raw=e.key==='Home'?lo:e.key==='End'?hi:state[key]+(e.key==='ArrowRight'?step:-step);
      setValue(key,raw);
    });
    for(const key of ['position','gap'])q('input[name="'+key+'"]').addEventListener('input',e=>{
      state[key]=e.target.valueAsNumber;checked=false;draw();
    });
    root.querySelectorAll('[data-choice]').forEach(b=>b.addEventListener('click',()=>{
      state.lamp=Number(b.dataset.choice);state.position=0;checked=false;draw();
    }));
    q('[data-verify]').addEventListener('click',()=>{checked=true;draw();});
    q('[data-optics-reset]').addEventListener('click',()=>{state={...initial};checked=false;draw();});
    draw();
  }

  function newton({ medium }, view) {
    const radius = Math.sqrt(3 * 0.80 * 600e-9 / medium)*1000;
    const rMax = 1.75;
    const intensity = r => Math.sin(pi*medium*(r*1e-3)**2/(0.80*600e-9))**2;
    const scale = 128 / rMax;
    const cx = 268;
    const cy = 132;
    const circles = Array.from({length:210},(_,i)=>{
      const r = rMax*(209-i)/209;
      return `<circle cx="${cx}" cy="${cy}" r="${fixed(r*scale+0.6)}" fill="${grayscale(intensity(r))}"/>`;
    }).join('');
    const comparison = [[1,'#0070c0',''],[1.33,'#39746f','7 4'],[1.45,'#a6560e','2 3']]
      .map(([n,color,dash]) => `<circle cx="${cx}" cy="${cy}" r="${scale*Math.sqrt(1.44/n)}" fill="none" stroke="${color}" stroke-width="2.2" stroke-dasharray="${dash}"/>`).join('');
    view.frames[0].innerHTML = svg(552,294,'同一视野叠加三种介质的第三暗环，底图显示当前介质的条纹。',
      circles + comparison + line(cx,cy,cx+radius*scale,cy,'optics-guide') + marker(cx+radius*scale,cy) +
      text(cx,286,'蓝实线 空气 · 绿长虚线 水 · 棕点线 液体'));
    view.frames[1].innerHTML = profile({
      domain:[0,rMax], ticks:[0,0.25,0.5,0.75,1,1.25,1.5,1.75], units:'距接触点的半径 (mm)',
      series:[[intensity,'optics-curve']], guides:[radius], points:[[0,0],[radius,0]], description:'从接触点向外的归一化光强，圈出第三级暗纹。'
    });
    readouts(view,0,['膜折射率',fixed(medium)],['接触中心','暗纹']);
    readouts(view,1,['归一化光强','0–1'],['第 3 条暗环半径',fixed(radius,3)+' mm']);
  }

  const airyTable = Array.from({length:1501}, (_, i) => {
    if (i === 0) return 1;
    const x = 3.8317059702075125 * i/250;
    let term = x/2;
    let sum = term;
    for (let k=1; k<=48; k++) {
      term *= -(x*x/4)/(k*(k+1));
      sum += term;
    }
    return (2*sum/x)**2;
  });

  function airy(r) {
    const index = Math.abs(r)*250;
    const bottom = Math.floor(index);
    return (airyTable[bottom] ?? 0) + (index-bottom)*((airyTable[bottom+1] ?? 0) - (airyTable[bottom] ?? 0));
  }

  function rayleigh({ separation }, view) {
    const left = x => airy(x+separation/2);
    const right = x => airy(x-separation/2);
    const sum = x => left(x)+right(x);
    const max = 3;
    const xAt = x => bounds.left + (x+max)/(2*max)*(bounds.right-bounds.left);
    const unitSize = (bounds.right-bounds.left)/(2*max);
    const screenWidth = bounds.right-bounds.left;
    const screenHeight = 226;
    view.frames[0].innerHTML = svg(552,294,'两个不相干点光源形成的像，左斑第一暗环以亮色虚线圆标出。',
      `<image data-optics-airy-image x="${bounds.left}" y="12" width="${screenWidth}" height="${screenHeight}" preserveAspectRatio="none"/>` +
      `<circle class="optics-airy-guide" cx="${xAt(-separation/2)}" cy="125" r="${unitSize}"/>` +
      marker(xAt(-separation/2),125,4)+marker(xAt(separation/2),125,4) +
      line(bounds.left,243,bounds.right,243,'optics-axis') +
      [-3,-2,-1,0,1,2,3].map(x => text(xAt(x),263,x)).join('') +
      text(bounds.right,287,'横向位置 / 第一暗环半径','end'));
    const image = document.createElement('canvas');
    image.width = 320;
    image.height = 151;
    const context = image.getContext('2d');
    const pixels = context.createImageData(image.width,image.height);
    for (let i = 0; i < image.height; i++) {
      const y = (i+0.5-image.height/2)*screenHeight/image.height/unitSize;
      for (let j = 0; j < image.width; j++) {
        const x = (j+0.5-image.width/2)*6/image.width;
        const value = (airy(Math.hypot(x+separation/2,y))+airy(Math.hypot(x-separation/2,y)))/2;
        const color = Math.round(17 + 228*value);
        const k = (i*image.width+j)*4;
        pixels.data[k] = pixels.data[k+1] = pixels.data[k+2] = color;
        pixels.data[k+3] = 255;
      }
    }
    context.putImageData(pixels,0,0);
    view.frames[0].querySelector('image').setAttribute('href',image.toDataURL());
    view.frames[1].innerHTML = profile({
      domain:[-3,3], ticks:[-3,-2,-1,0,1,2,3], units:'横向位置 / 第一暗环半径',
      yTicks:[0,0.5,1,1.5,2], end:2,
      series:[[left,'optics-alt-curve'],[right,'optics-third-curve'],[sum,'optics-curve']],
      guides:[-separation/2,separation/2], points:[[0,sum(0)]], description:'两个单独爱里斑的剖面及两者总强度，标出正中间强度。'
    });
    readouts(view,0,['两斑中心距',fixed(separation)+' 倍暗环半径'],['虚线圆','左斑第一暗环']);
    readouts(view,1,['蓝实线','合强度'],['短虚线','两单斑'],['中点强度',fixed(sum(0))]);
  }

  function grating({ slits, ratio }, view) {
    const array = x => {
      const denominator = Math.sin(pi*x);
      return Math.abs(denominator) < 1e-9 ? 1 : (Math.sin(slits*pi*x)/(slits*denominator))**2;
    };
    const envelope = x => sinc(pi*ratio*x)**2;
    const intensity = x => envelope(x)*array(x);
    const domain = [-4.65,4.65];
    const ticks = [-4,-3,-2,-1,0,1,2,3,4];
    const units = 'd sinθ/λ（无量纲）';
    view.frames[0].innerHTML = profile({
      domain,ticks,units,series:[[array,'optics-curve']], guides:[4], points:[[4,1]],
      description:'归一化的多缝干涉因子。棕色游标指向第四级。'
    });
    view.frames[1].innerHTML = profile({
      domain,ticks,units,series:[[envelope,'optics-alt-curve'],[intensity,'optics-curve']], guides:[4], points:[[4,intensity(4)]],
      description:'多缝干涉因子乘以单缝衍射包络所得的归一化强度。'
    });
    readouts(view,0,['第 +4 级干涉因子',fixed(array(4))],['主极大至邻近零点',fixed(1/slits,3)]);
    readouts(view,1,['棕虚线','单缝包络'],['第 +4 级强度',fixed(intensity(4),3)]);
  }

  function polarizers({ angle, outer }, view) {
    const afterMiddle = theta => 50 * cosDegrees(theta)**2;
    const transmitted = (theta,outerAngle) => afterMiddle(theta)*cosDegrees(outerAngle-theta)**2;
    const output = theta => transmitted(theta,outer);
    const values = [100, 50, afterMiddle(angle), output(angle)];
    const heights = [0,angle,outer];
    const cardCenters = [152, 298, 444];
    const beamY = 103;
    const stageCenters = [57,203,349,495];
    let apparatus = line(24,beamY,529,beamY,'optics-axis') +
      `<path class="optics-axis" d="M529,103 l-11,-5 m11,5 l-11,5"/>`;
    for (let i=0;i<cardCenters.length;i++) {
      const cx = cardCenters[i];
      const rotation = heights[i];
      const axisX = sinDegrees(rotation)*30;
      const axisY = cosDegrees(rotation)*30;
      apparatus += `<circle cx="${cx}" cy="${beamY}" r="37" fill="#eaf3fa" stroke="#0070c0" stroke-width="2"/>
        <path d="M${cx-axisX},${beamY+axisY} L${cx+axisX},${beamY-axisY}" stroke="#0070c0" stroke-width="4"/>`;
      apparatus += text(cx,46,['第一片','中间片','第三片'][i]) + text(cx,159,rotation+'°');
    }
    for (let i=0;i<values.length;i++) {
      const cx = stageCenters[i];
      const v = values[i];
      const height = v*.56;
      apparatus += `<rect x="${cx-23}" y="${250-height}" width="46" height="${height}" fill="#0070c0"/>`;
      apparatus += text(cx,Math.min(239,240-height),fixed(v,1)+'%') + text(cx,281,['入射','第一片后','中间片后','第三片后'][i]);
    }
    apparatus += line(24,250,529,250,'optics-axis');
    view.frames[0].innerHTML = svg(552,294,'三片偏振片沿传播方向排列。每次透射后的光强用同一比例的蓝色柱表示。', apparatus);
    view.frames[1].innerHTML = profile({
      domain:[0,90], ticks:[0,15,30,45,60,75,90], units:'中间片与第一片夹角 (°)', end:30, yTicks:[0,10,20,30],
      series:[[theta=>transmitted(theta,90),'optics-curve'],[theta=>transmitted(theta,60),'optics-alt-curve']], guides:[angle], points:[[angle,output(angle)]],
      curveLabels:[[17,27.8,'外片 60°','optics-sixty'],[32,8.3,'外片 90°','optics-ninety']],
      description:'蓝实线和棕虚线分别表示外片夹角为 90° 和 60° 时的输出百分比，圆点跟随当前设置。'
    });
    readouts(view,0,['外片夹角',outer+'°'],['移去中间片后的输出',fixed(50*cosDegrees(outer)**2,1)+'%']);
    readouts(view,1,['当前输出',fixed(output(angle),2)+'%']);
  }

  const standalone = document.querySelector('.optics-stage');
  if (standalone) {
    const requested = new URLSearchParams(location.search).get('lab');
    const lab = Object.hasOwn(models, requested) ? requested : 'young';
    standalone.querySelector('h1').textContent = models[lab].title;
    standalone.querySelector('.optics-lab').dataset.opticsLab = lab;
    document.title = models[lab].title;
    const fit = () => standalone.style.setProperty('--optics-scale', Math.min(innerWidth/1280,innerHeight/720));
    window.addEventListener('resize', fit);
    fit();
  }

  document.querySelectorAll('.optics-lab[data-optics-lab]').forEach(root => {
    const key = root.dataset.opticsLab;
    if (Object.hasOwn(models,key)) mount(root,key);
  });
})();
