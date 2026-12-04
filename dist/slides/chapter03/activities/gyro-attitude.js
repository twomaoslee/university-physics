(() => {
  'use strict';
  const tilt = Math.PI / 6, elevation = 38 * Math.PI / 180;
  const endTime = .4, tau = 2 * Math.PI;
  const ink = '#314e60', blue = '#126ca0', orange = '#ac551b', teal = '#167568';
  const {sin, cos} = Math;
  const scaled = (v, s) => v.map(x => x*s);
  function label(x,y,value,color=ink,anchor='middle') {
    return `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}" font-size="19">${value}</text>`;
  }
  function line(a,b,color,width=2,dash='') {
    return `<path d="M${a.join(',')} L${b.join(',')}" fill="none" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}"/>`;
  }
  function arrow(a,b,color,width=3) {
    const direction = Math.atan2(b[1]-a[1],b[0]-a[0]);
    const barb = delta => [b[0]-10*cos(direction+delta),b[1]-10*sin(direction+delta)];
    return line(a,b,color,width)+line(barb(-.47),b,color,width)+line(b,barb(.47),color,width);
  }
  function poly(points,color,width=2,fill='none',dash='') {
    return `<polyline points="${points.map(p=>p.join(',')).join(' ')}" stroke="${color}" stroke-width="${width}" fill="${fill}" stroke-dasharray="${dash}" stroke-linejoin="round"/>`;
  }
  function dot(p,r,color) {return `<circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="${color}"/>`;}
  function project([x,y,z]) {
    return [244+150*(.8660254*x+.5*y),233-150*((-.5*x+.8660254*y)*sin(elevation)+z*cos(elevation))];
  }
  function rotorDiagram(phi,spin,time,rate) {
    const normal=[sin(tilt)*cos(phi),sin(tilt)*sin(phi),cos(tilt)];
    const meridian=[cos(tilt)*cos(phi),cos(tilt)*sin(phi),-sin(tilt)];
    const azimuth=[-sin(phi),cos(phi),0];
    const base=project([0,0,0]),center=project(normal);
    function discPoint(angle,shift) {
      return project(normal.map((n,i)=>n*(1+shift)+.45*(meridian[i]*cos(angle)+azimuth[i]*sin(angle))));
    }
    const rim=shift=>Array.from({length:73},(_,i)=>discPoint(tau*i/72,shift));
    const top=rim(.045),bottom=rim(-.045);
    let body=line(project([-1,0,0]),project([1,0,0]),'#c5d3db')+line(project([0,-.85,0]),project([0,.85,0]),'#c5d3db');
    body+=line(base,project([0,0,1.65]),'#87a1b1',1.8,'5 4')+label(...project([0,0,1.72]),'z');
    const orbit=Array.from({length:91},(_,i)=>project([sin(tilt)*cos(tau*i/90),sin(tilt)*sin(tau*i/90),cos(tilt)]));
    body+=poly(orbit,'#8eb6ae',1.5,'none','4 4')+line(base,project(scaled(normal,1.04)),teal,7);
    // The rim of the cylinder in orthographic projection is the convex hull of its two rims.
    const points=[...top,...bottom].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    function hullPart(sorted){
      const hull=[];
      for(const p of sorted){
        while(hull.length>1) {
          const a=hull[hull.length-2],b=hull[hull.length-1];
          if((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])>0)break;
          hull.pop();
        }
        hull.push(p);
      }
      return hull;
    }
    const hull=[...hullPart(points),...hullPart(points.reverse())];
    body+=poly(hull,'#68889b',1.5,'#9dbdcb')+poly(top,'#5b7e90',2,'#dcebf1');
    // The rotating basis also contributes rate*cos(tilt) to spin about the symmetry axis.
    const marker=discPoint((spin-rate*cos(tilt))*time,.05),hub=project(scaled(normal,1.05));
    body+=line(hub,marker,'#be851b',3.4)+dot(marker,5.3,'#d5a02e')+line(hub,project(scaled(normal,1.39)),teal,5);
    body+=dot(center,4.6,teal)+label(center[0]-11,center[1]-5,'C',teal,'end');
    const forceEnd=[center[0],center[1]+77];
    body+=arrow(center,forceEnd,orange)+label(forceEnd[0]+10,forceEnd[1]+2,'mg',orange,'start');
    return body+dot(base,5,ink)+label(base[0]-8,base[1]+20,'O',ink,'end');
  }
  // World X, Y, Z map to physical x, z, -y. The camera and the plan view
  // therefore agree on the right-handed sense of both rotations.
  function makeRotorScene(stage) {
    const T = window.GyroThree;
    if (!T) return null;
    const canvas = stage.querySelector('canvas');
    const overlay = stage.querySelector('[data-rotor-labels]');
    let renderer;
    try {
      const context=canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power'});
      if(!context)return null;
      renderer = new T.WebGLRenderer({canvas,context,antialias:true,alpha:true,powerPreference:'low-power'});
    } catch (_) { return null; }
    renderer.setClearColor(0xffffff, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.12;
    const scene = new T.Scene();
    const camera = new T.OrthographicCamera(-2, 2, 1, -1, .1, 30);
    const light = (position, intensity, color) => {
      const lamp = new T.DirectionalLight(color, intensity);
      lamp.position.set(...position);
      scene.add(lamp);
    };
    scene.add(new T.HemisphereLight(0xeef9ff,0x63717a,1.9));
    light([2,5,4],3.2,0xffffff);
    light([-4,2,-3],2.1,0xa3d8ff);
    light([4,.9,-2],1.15,0xffda9e);
    const metal=(color,metalness=.45,roughness=.33)=>
      new T.MeshStandardMaterial({color,metalness,roughness});
    const steel=metal(0x91a9b5),darkSteel=metal(0x264255,.52,.32);
    const enamel=metal(0x02658c,.37,.27),silver=metal(0xd5dfe0,.60,.25);
    const brass=metal(0xe5a642,.38,.30),graphite=metal(0x344855,.15,.56);
    const mesh=(parent,geometry,material,x=0,y=0,z=0)=>{
      const object=new T.Mesh(geometry,material);
      object.position.set(x,y,z);parent.add(object);return object;
    };
    const turned=(parent,profile,material,y=0)=>mesh(parent,
      new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),72),material,0,y,0);
    const cylinder=(parent,top,bottom,h,material,y)=>mesh(parent,
      new T.CylinderGeometry(top,bottom,h,64),material,0,y,0);
    function ring(parent,r,tube,material,y) {
      const item=mesh(parent,new T.TorusGeometry(r,tube,10,72),material,0,y,0);
      item.rotation.x=Math.PI/2;return item;
    }
    function polyline(points,material) {
      const item=new T.Line(new T.BufferGeometry().setFromPoints(points),material);
      scene.add(item);
      if(material.isLineDashedMaterial)item.computeLineDistances();
      return item;
    }
    const patch=document.createElement('canvas');
    patch.width=patch.height=128;
    const painter=patch.getContext('2d');
    const haze=painter.createRadialGradient(64,64,0,64,64,64);
    haze.addColorStop(0,'rgba(43,68,80,.36)');haze.addColorStop(.55,'rgba(57,83,94,.22)');haze.addColorStop(1,'rgba(57,83,94,0)');
    painter.fillStyle=haze;painter.fillRect(0,0,128,128);
    const floor=mesh(scene,new T.PlaneGeometry(1.94,1.72),
      new T.MeshBasicMaterial({map:new T.CanvasTexture(patch),transparent:true,depthWrite:false}),.015,-.265,.04);
    floor.rotation.x=-Math.PI/2;
    // A low fixed bearing with a recessed cup; only the tip touches the pivot.
    turned(scene,[[.01,-.26],[.52,-.26],[.54,-.235],[.54,-.185],[.50,-.15],[.15,-.15],[.11,-.06],[.065,-.023],[.01,-.006]],graphite);
    ring(scene,.508,.009,steel,-.148);
    ring(scene,.073,.012,brass,-.029);
    // The azimuth ring is the horizontal trajectory of the center of mass.
    const centerRadius=1.08*sin(tilt), centerHeight=1.08*cos(tilt);
    const orbit=Array.from({length:97},(_,i)=>new T.Vector3(
      centerRadius*cos(tau*i/96),centerHeight,-centerRadius*sin(tau*i/96)));
    polyline(orbit,new T.LineDashedMaterial({color:0x499085,dashSize:.055,gapSize:.035}));
    polyline([new T.Vector3(0,0,0),new T.Vector3(0,1.62,0)],
      new T.LineDashedMaterial({color:0x7c95a6,dashSize:.046,gapSize:.036}));
    const yaw = new T.Group(), axis = new T.Group(), rotor = new T.Group();
    scene.add(yaw);yaw.add(axis);axis.add(rotor);axis.rotation.z=-tilt;
    cylinder(rotor,.045,.016,.30,darkSteel,.15);
    cylinder(rotor,.039,.039,1.02,steel,.80);
    cylinder(rotor,.038,.055,.12,brass,1.42);
    const wheel = new T.Group();rotor.add(wheel);wheel.position.y=1.08;
    // Annular flywheel and open spokes make the tilted symmetry axis visible.
    turned(wheel,[[.405,-.078],[.547,-.078],[.578,-.046],[.578,.046],
      [.547,.078],[.405,.078],[.391,.061],[.391,-.061],[.405,-.078]],enamel);
    ring(wheel,.55,.014,silver,.070);ring(wheel,.55,.014,silver,-.070);
    ring(wheel,.572,.009,steel,0);
    cylinder(wheel,.109,.114,.19,darkSteel,0);
    cylinder(wheel,.086,.092,.055,brass,.105);
    cylinder(wheel,.055,.055,.077,silver,.12);
    for(let i=0;i<6;i++){
      const a=tau*i/6,group=new T.Group();wheel.add(group);group.rotation.y=a;
      mesh(group,new T.BoxGeometry(.345,.061,.058),steel,.255,0,0);
    }
    // A unique inlaid stripe spans both faces and the rim, visible edge-on.
    const stripe=new T.Group();wheel.add(stripe);
    for(const y of [-.081,.081])mesh(stripe,new T.BoxGeometry(.131,.008,.045),brass,.481,y,0);
    mesh(stripe,new T.BoxGeometry(.016,.131,.045),brass,.576,0,0);
    let width=0,height=0,last={phi:0,spin:150,time:0,rate:0};
    const startBearing=.53,initialElevation=.48;
    let bearing=startBearing,viewElevation=initialElevation;
    let suspended=false;
    function updatePose(phi,spin,time,rate) {
      last={phi,spin,time,rate};if(suspended)return;
      const w=stage.clientWidth,h=stage.clientHeight;
      if(!w||!h)return;
      if(w!==width||h!==height) {
        width=w;height=h;renderer.setSize(w,h,false);
        const half=.97;
        camera.left=-half*w/h;camera.right=half*w/h;camera.top=half;camera.bottom=-half;
        camera.updateProjectionMatrix();overlay.setAttribute('viewBox','0 0 '+w+' '+h);
      }
      const target=new T.Vector3(.12,.58,0);
      camera.position.set(target.x+5*sin(bearing)*cos(viewElevation),
        target.y+5*sin(viewElevation),target.z+5*cos(bearing)*cos(viewElevation));
      camera.lookAt(target);camera.updateMatrixWorld();
      yaw.rotation.y=phi;
      rotor.rotation.y=(spin-rate*cos(tilt))*time;
      renderer.render(scene,camera);
      const projectWorld=v=>{v.project(camera);return [(v.x+1)*w/2,(1-v.y)*h/2];};
      const origin=projectWorld(new T.Vector3(0,0,0));
      const center=projectWorld(new T.Vector3(centerRadius*cos(phi),centerHeight,-centerRadius*sin(phi)));
      const foot=[origin[0]-57,origin[1]+17];
      const tip=projectWorld(new T.Vector3(centerRadius*cos(phi),centerHeight-.48,-centerRadius*sin(phi)));
      const bearingLabel=label(foot[0]-5,foot[1]+6,'支点 O',ink,'end');
      overlay.innerHTML=line(origin,foot,ink,1.6)+dot(origin,3.4,ink)+bearingLabel+
        arrow(center,tip,orange,3.2)+dot(center,3.8,orange)+
        label(tip[0]+11,tip[1]+11,'重力 mg',orange,'start')+
        line([center[0]+4,center[1]-2],[center[0]+49,center[1]-24],ink,1.4)+
        label(center[0]+54,center[1]-24,'质心 C',ink,'start');
    }
    const repaint=()=>updatePose(last.phi,last.spin,last.time,last.rate);
    let drag=null;
    stage.addEventListener('pointerdown',event=>{
      if(!stage.classList.contains('gyro-webgl')||event.button!==0)return;
      drag={id:event.pointerId,x:event.clientX,y:event.clientY,bearing,viewElevation};
      stage.setPointerCapture(event.pointerId);
    });
    stage.addEventListener('pointermove',event=>{
      if(!drag||drag.id!==event.pointerId)return;
      const extent=Math.max(1,stage.getBoundingClientRect().width);
      bearing=drag.bearing-4*(event.clientX-drag.x)/extent;
      viewElevation=Math.max(.12,Math.min(1.18,drag.viewElevation+2.3*(event.clientY-drag.y)/extent));
      repaint();
    });
    const endDrag=()=>{drag=null;};
    stage.addEventListener('pointerup',endDrag);
    stage.addEventListener('lostpointercapture',endDrag);
    const resetView=()=>{bearing=startBearing;viewElevation=initialElevation;repaint();};
    stage.addEventListener('dblclick',resetView);
    canvas.addEventListener('webglcontextlost',event=>{
      event.preventDefault();suspended=true;stage.classList.remove('gyro-webgl');
      stage.querySelector('[data-rotor]').innerHTML=rotorDiagram(last.phi,last.spin,last.time,last.rate);
    });
    canvas.addEventListener('webglcontextrestored',()=>{
      suspended=false;stage.classList.add('gyro-webgl');repaint();
    });
    stage.classList.add('gyro-webgl');
    new ResizeObserver(repaint).observe(stage);
    return {draw:updatePose,resetView};
  }

  function topDiagram(phi,spin) {
    const cx=219,cy=128,sign=Math.sign(spin);
    const radius=600*.001*Math.abs(spin)*sin(tilt);
    const map=(r,a)=>[cx+r*cos(a),cy-r*sin(a)];
    const o=[cx,cy],radial=map(105,phi),L=map(sign*radius,phi);
    let plot=arrow([cx-139,cy],[cx+145,cy],'#b2c2cb',1.5)+label(cx+157,cy+7,'x');
    plot+=arrow([cx,cy+90],[cx,cy-98],'#b2c2cb',1.5)+label(cx+11,cy-98,'y');
    plot+='<circle cx="'+cx+'" cy="'+cy+'" r="'+radius+'" fill="none" stroke="#beced7" stroke-dasharray="4 5"/>';
    plot+=line(o,radial,teal,2.6,'5 5')+dot(radial,4.4,teal);
    if(Math.abs(phi)>.005) {
      const arc=Array.from({length:37},(_,i)=>map(sign*radius,phi*i/36));
      plot+=poly(arc,blue,2.6,'none','4 3');
      const first=map(sign*radius,0);
      plot+='<circle cx="'+first[0]+'" cy="'+first[1]+'" r="4" fill="white" stroke="'+blue+'" stroke-width="2"/>';
    }
    const torqueEnd=[L[0]-43*sin(phi),L[1]-43*cos(phi)];
    plot+=arrow(o,L,blue,4)+arrow(L,torqueEnd,orange,3.4)+dot(o,3.3,ink);
    // Keep the vector names tied to their tips without crossing the shaft.
    const midpoint=[(o[0]+L[0])/2,(o[1]+L[1])/2];
    const textAnchor=sign>0?'start':'end';
    const momentumLabel=[midpoint[0]+sign*19,midpoint[1]+38];
    const torqueLabel=[torqueEnd[0]+sign*10,Math.max(26,torqueEnd[1]-9)];
    return plot+line(midpoint,[momentumLabel[0],momentumLabel[1]-17],blue,1.1)+
      label(...momentumLabel,'角动量水平分量',blue,textAnchor)+
      label(...torqueLabel,'重力矩',orange,textAnchor)+
      label(radial[0]+12,radial[1]+(phi>=0?3:9),'C',teal,'start');
  }
  function mount(root) {
    root.innerHTML=`<p class="gyro-task">先在起点切换正反自转，看重力矩。推进 0.10 s 后直接切换，在同一时刻比较轴的转向。</p>
      <div class="gyro-charts">
        <div class="gyro-chart gyro-apparatus"><h3>轴的空间运动<span class="gyro-orbit-hint">拖动换视角</span></h3>
          <div class="gyro-stage" data-stage3d role="img" aria-label="倾斜的陀螺绕固定支点转动。金色刻线随飞轮自转，质心沿绿色虚圆进动。拖动可改变观察视角。">
            <canvas data-gyro-canvas aria-hidden="true"></canvas>
            <svg data-rotor-labels aria-hidden="true"></svg>
            <svg data-rotor viewBox="40 0 420 272" aria-hidden="true"></svg>
          </div>
          <p class="gyro-caption"><span class="gyro-mark-key"></span>金色刻线随轮自转<span class="gyro-orbit-key"></span>质心的进动轨迹</p>
        </div>
        <div class="gyro-chart"><h3>俯视角动量与重力矩</h3>
          <svg data-plan viewBox="-32 -2 502 248" role="img" aria-label="绿色虚线从支点指向质心投影；蓝色为角动量水平分量，橙色为重力矩。"></svg>
          <p class="gyro-caption"><span class="gyro-orbit-key"></span>支点到质心的水平投影</p>
        </div>
      </div>
      <div class="gyro-controls">
        <button data-play type="button">慢速播放</button><button data-reset type="button">复位</button><button data-step type="button">推进 0.10 s</button>
        <span>自转方向</span><button data-sign="1" type="button">正向</button><button data-sign="-1" type="button">反向</button>
        <label>自转速率 <select data-speed><option value="150">150</option><option value="300">300</option></select> rad/s</label>
      </div>
      <div class="gyro-metrics"><span>时间 <b data-time></b></span><span>轴的方位角变化 <b data-azimuth></b></span><span>进动角速度 <b data-rate></b></span></div>
      <p class="gyro-note">轴与竖直方向成 30°，取高速自转、稳定进动近似。正向自转时角动量从支点指向质心。俯视逆时针为正，按实际速度的 ¼ 播放。</p>`;
    const q=s=>root.querySelector(s);
    const section=root.closest('section'), stage=q('[data-stage3d]');
    let sign=1,time=0,running=false,start=0,frame=0,scene=null,triedScene=false;
    function draw(){
      const spin=sign*Number(q('[data-speed]').value);
      const rate=.50*9.8*.10/(.001*spin);
      const phi=rate*time;
      if(!triedScene && section.classList.contains('present')){
        triedScene=true;scene=makeRotorScene(stage);
      }
      scene?.draw(phi,spin,time,rate);
      if(!stage.classList.contains('gyro-webgl'))q('[data-rotor]').innerHTML=rotorDiagram(phi,spin,time,rate);
      q('[data-plan]').innerHTML=topDiagram(phi,spin);
      for(const button of root.querySelectorAll('[data-sign]')) button.setAttribute('aria-pressed',String(Number(button.dataset.sign)===sign));
      q('[data-time]').textContent=time.toFixed(2)+' s';
      q('[data-azimuth]').textContent=(phi*180/Math.PI||0).toFixed(1)+'°';
      q('[data-rate]').textContent=rate.toFixed(2)+' rad/s';
      q('[data-play]').textContent=running?'暂停':time>=endTime?'重播':'慢速播放';
      q('[data-step]').disabled=time>=endTime;
    }
    function stop(){running=false;cancelAnimationFrame(frame);draw();}
    function reset(){time=0;sign=1;q('[data-speed]').value='150';scene?.resetView();stop();}
    function tick(now){
      if(!running)return;
      time=Math.min(endTime,(now-start)/4000);
      if(time>=endTime){stop();return;}
      draw();frame=requestAnimationFrame(tick);
    }
    q('[data-play]').onclick=()=>{
      if(running){stop();return;}
      if(time>=endTime)time=0;
      running=true;start=performance.now()-4000*time;frame=requestAnimationFrame(tick);
    };
    q('[data-step]').onclick=()=>{time=Math.min(endTime,Math.round((time+.10)*1000)/1000);stop();};
    q('[data-reset]').onclick=reset;
    q('[data-speed]').onchange=stop;
    for(const button of root.querySelectorAll('[data-sign]')) button.onclick=()=>{sign=Number(button.dataset.sign);stop();};
    new MutationObserver(()=>{if(section.classList.contains('present'))draw();else if(running)stop();})
      .observe(section,{attributes:true,attributeFilter:['class']});
    document.addEventListener('visibilitychange',()=>{if(running&&document.hidden)stop();});
    document.addEventListener('reader-overlay',()=>{if(running)stop();});
    draw();
  }
  document.querySelectorAll('[data-gyro-attitude]').forEach(mount);
})();
