/* The hero owns the controls and the single animation clock. An idle pose
   requires no callbacks. This script is the only WebGL entry on this page. */
(function (arm) {
  'use strict';
  const root = document.getElementById('arm-study');
  const art = root.querySelector('.art'), poster = document.getElementById('still');
  const home = root.dataset.playback === 'orbit';
  const restSources = poster.srcset;
  const imagePath = poster.getAttribute('src').replace(/[^/]+$/, '');
  const controls = root.querySelector('.controls'), play = document.getElementById('play');
  const reset = document.getElementById('reset'), labels = document.getElementById('labels');
  const timeline = root.querySelector('.timeline'), time = document.getElementById('time');
  const phase = document.getElementById('phase'), clock = document.getElementById('clock');
  const feedback = document.getElementById('feedback');
  const annotations = document.getElementById('annotations');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const plain = matchMedia('(forced-colors: active), (prefers-contrast: more)');
  const compact = matchMedia('(max-width: 800px)');
  const events = new AbortController();
  const listen = (node, event, fn) => node.addEventListener(event, fn, { signal: events.signal });

  // Normalized projections of the two exported WebP poses, usable without GL.
  const stillPins = [
    [[69.37,75.82],[70.32,64.52],[78.62,19.36],[30.54,44.49],[27.51,61.4]],
    [[71.67,75.52],[73.56,64.1],[66.93,20.47],[28.55,62.26],[22.5,79.56]]
  ];
  const pins = [...root.querySelectorAll('.instruments dt span')].map(label => {
    const pin = document.createElement('span');
    pin.className = 'pin';
    pin.textContent = label.textContent;
    annotations.append(pin);
    return pin;
  });
  function svg(tag, attrs) {
    const el = document.createElementNS('http://www.w3.org/2000/svg',tag);
    for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
    return el;
  }
  // Every channel uses the same horizontal time scale, with its own vertical range.
  const values = root.querySelectorAll('.instruments dd');
  const samples = values.length ? Array.from({length: 101}, (_,i) => arm.pose(i/100).readings) : [];
  const meters = [...values].map((value, index) => {
    const rows = samples.map(row => row[index]);
    const min = Math.min(...rows), max = Math.max(...rows);
    const y = v => 27 - (v-min) * 24 / (max-min);
    const path = rows.map((v,i) => (i ? 'L' : 'M')+i+' '+y(v).toFixed(2)).join(' ');
    const chart = svg('svg', {class:'trace',viewBox:'0 0 100 30',preserveAspectRatio:'none','aria-hidden':true});
    const clip = svg('clipPath',{id:'played-'+index});
    const width = svg('rect',{height:30});
    const dot = svg('circle',{r:.1});
    clip.append(width);
    chart.append(clip,svg('path',{d:path}),svg('path',{d:path,class:'travel','clip-path':'url(#played-'+index+')'}),dot);
    const plot = document.createElement('dd');
    plot.className = 'plot';
    plot.setAttribute('aria-hidden','true');
    plot.append(chart);
    value.after(plot);
    return (v, t) => {
      const display = index === 4 ? v.toFixed(0)+' mm' : v.toFixed(1).replace('-', '−')+'°';
      if (value.textContent !== display) value.textContent = display;
      width.setAttribute('width', t*100);
      dot.setAttribute('cx',t*100);
      dot.setAttribute('cy',y(v));
    };
  });

  let position = 0, running = false, touched = false, visible = false, cached = false;
  let modules, canvas, gl, renderer, observer, sizing, idle, frame, last;
  let nextDraw = 0;
  let pending = false, stopped = false, lost = false, failed = false;
  let reason = '', quality = 0, draws = 0, interval = 0, count = 0, dpr = 1;
  const permitted = () => !stopped && visible && !document.hidden && !cached;
  const canDraw = () => permitted() && !reason && !lost && !failed;

// Both hosts share this camera. It never changes a joint angle, the tool
  // trajectory or the process clock. Vertical touch gestures remain native.
  let bearing = 0, target = 0, offset = 0, opening = 0, cameraTime = 0, drag;
  let preview = false, previousHint = '';
  const clamp = angle => Math.max(-180,Math.min(180,angle));
  function describe() {
    const value = Math.round(target);
    const hint = drag || value ? value+'°' : 'Drag to rotate';
    if (hint !== previousHint) {
      art.dataset.orbit = hint;
      art.setAttribute('aria-valuenow',value);
      art.setAttribute('aria-valuetext',value+' degrees');
      previousHint = hint;
    }
  }
  function cameraState() {
    if (reason || stopped) {
      for (const attr of ['tabindex','role','aria-label','aria-valuemin','aria-valuemax','aria-valuenow','aria-valuetext']) art.removeAttribute(attr);
      art.setAttribute('aria-hidden','true');
      bearing = target = offset = opening = cameraTime = 0;
      drag = null;
      previousHint = '';
      return;
    }
    art.removeAttribute('aria-hidden');
    art.setAttribute('role','slider');
    art.tabIndex = 0;
    art.setAttribute('aria-label','Camera rotation. Drag sideways or use arrow keys. Press 0 to center.');
    art.setAttribute('aria-valuemin','-180');
    art.setAttribute('aria-valuemax','180');
    describe();
  }
  function aim(angle) {
    if (reason || stopped) return;
    touched = true;
    opening = offset = 0;
    target = clamp(angle);
    if (labels && !annotations.hidden) {
      // Numbered pins refer to the calibrated front view.
      annotations.hidden = true;
      labels.setAttribute('aria-pressed','false');
      labels.title = 'Show joint labels';
    }
    describe();
    if (renderer) schedule();
    else ensureScene();
  }
  function easeCamera(now) {
    const dt = cameraTime ? Math.min(now-cameraTime,100) : 16;
    cameraTime = now;
    if (opening) {
      opening = Math.max(0,opening-dt);
      // Ease away from and back to the exact pose in the still.
      bearing = 40 * Math.sin(Math.PI*opening/2200)**2;
    } else {
      bearing += (clamp(target+offset)-bearing)*(1-Math.exp(-dt/(drag ? 32 : 86)));
      if (Math.abs(bearing-clamp(target+offset)) < .04) bearing = clamp(target+offset);
    }
    // A program with props on the bench widens the frame. Ease towards it.
    const wide = arm.zoomTarget || 0;
    if ((arm.zoom || 0) !== wide) {
      arm.zoom = (arm.zoom || 0) + (wide-(arm.zoom || 0))*(1-Math.exp(-dt/170));
      if (Math.abs(arm.zoom-wide) < .004) arm.zoom = wide;
    }
    const moving = opening > 0 || bearing !== clamp(target+offset) || (arm.zoom || 0) !== wide;
    if (!moving) cameraTime = 0;
    return moving;
  }
  listen(art,'keydown',e => {
    if (reason || e.altKey || e.ctrlKey || e.metaKey) return;
    const angle = {ArrowRight:target+10,ArrowUp:target+10,ArrowLeft:target-10,ArrowDown:target-10,
      PageUp:target+45,PageDown:target-45,Home:-180,End:180,'0':0}[e.key];
    if (!Number.isFinite(angle)) return;
    e.preventDefault();
    aim(angle);
  });
  listen(art,'pointerdown',e => {
    if (reason || !e.isPrimary || e.button !== 0) return;
    drag = {id:e.pointerId,x:e.clientX,start:bearing,width:art.clientWidth,moved:false};
    art.setPointerCapture(e.pointerId);
  });
  listen(art,'pointermove',e => {
    if (reason || !e.isPrimary) return;
    if (drag && drag.id===e.pointerId) {
      const distance = e.clientX-drag.x;
      if (!drag.moved && Math.abs(distance)<5) return;
      drag.moved = true;
      aim(drag.start-distance*300/drag.width);
    } else if (!drag && e.pointerType==='mouse' && !e.buttons && renderer && !opening &&
               !target && (!annotations || annotations.hidden)) {
      offset = 16*(.5-(e.clientX-art.getBoundingClientRect().left)/art.clientWidth);
      schedule();
    }
  });
  listen(art,'lostpointercapture',() => { drag = null; if (!reason && !stopped) describe(); });
  listen(art,'pointerleave',() => { if (offset) { offset = 0; schedule(); } });
  listen(art,'dblclick',() => aim(0));

  function stage(t) {
    if (t === 0) return 'At rest';
    if (t === 1) return 'Complete';
    if (t < .18) return 'Approach';
    if (t < .385) return 'Lower';
    if (t < .47) return 'Close jaws';
    if (t <= .53) return 'Inspect';
    if (t < .615) return 'Open jaws';
    return t < .82 ? 'Lift' : 'Return';
  }
  // A page script may follow each drawn pose: arm.onframe(pose, position, bearing).
  function report(pose, degrees) {
    if (arm.onframe) arm.onframe(pose, position, degrees);
  }
  let displayedPosition;
  function readings(pose) {
    displayedPosition = position;
    const sec = (position * arm.duration).toFixed(1);
    time.value = sec;
    time.style.setProperty('--progress', position*100+'%');
    const step = (arm.stage && arm.stage(position)) || stage(position);
    if (phase.textContent !== step) phase.textContent = step;
    const stamp = sec+' / '+arm.duration.toFixed(1)+' s';
    if (clock.textContent !== stamp) {
      clock.textContent = stamp;
      time.setAttribute('aria-valuetext', step+', '+sec+' seconds');
    }
    meters.forEach((update,i) => update(pose.readings[i],position));
    if (annotations && !annotations.hidden) {
      const points = renderer ? arm.pins(window.SAPGeometry,pose) : stillPins[position === .5 ? 1 : 0];
      pins.forEach((pin,i) => {
        pin.style.left = points[i][0]+'%';
        pin.style.top = points[i][1]+'%';
      });
    }
  }
  function showState() {
    root.toggleAttribute('data-running',running);
    timeline.hidden = !!reason;
    play.setAttribute('aria-busy',String(pending));
    root.toggleAttribute('data-stills',!!reason);
    reset.querySelector('span').textContent = reason ? 'Rest pose' : 'Reset';
    if (reason) {
      play.setAttribute('aria-pressed',String(position === .5));
      reset.setAttribute('aria-pressed',String(position === 0));
    } else {
      play.removeAttribute('aria-pressed');
      reset.removeAttribute('aria-pressed');
    }
    play.querySelector('span').textContent = reason ? 'Inspect pose' :
      running ? 'Pause' : position === 1 ? 'Replay' : position ? 'Resume' : 'Run cycle';
    cameraState();
    feedback.textContent = reason;
  }
  function still(t) {
    position = t;
    const src = imagePath + (t ? 'inspect.webp' : 'rest.webp');
    if (poster.getAttribute('src') !== src) {
      if (restSources) poster.srcset = t ? src : restSources;
      poster.setAttribute('src',src);
    }
    art.classList.remove('live');
    const pose = arm.pose(position);
    readings(pose);
    showState();
    report(pose, 0);
  }

  function sizeCanvas() {
    const width = art.clientWidth;
    const base = Math.min(window.devicePixelRatio || 1, width < 500 ? 1 : 1.5);
    dpr = base * (running || opening || cameraTime ? [1, .84, .65][quality] : 1);
    const w = Math.max(1,Math.round(width*dpr)), h = Math.round(w*5/6);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }
  function cancel() {
    if (frame) cancelAnimationFrame(frame);
    if (idle) {
      if (window.cancelIdleCallback) cancelIdleCallback(idle);
      else clearTimeout(idle);
    }
    idle = frame = last = interval = count = cameraTime = nextDraw = 0;
  }
  function schedule() {
    if (canDraw() && renderer && !frame) frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    frame = 0;
    if (!canDraw() || !renderer) return;
    // Pace autonomous movement on fast panels. Keep the browser's full input
    // rate for dragging, and never queue work to make up for a missed frame.
    if (!drag && last && now + .75 < nextDraw) { schedule(); return; }
    const step = 1000/60;
    nextDraw = last && !drag ? Math.max(now + 1, nextDraw + step) : now + step;
    if ((running || opening || cameraTime) && last) {
      const raw = now-last;
      // Measure raw intervals before limiting time advances after a long stall.
      interval += raw;
      if (++count === 18) {
        const budget = art.clientWidth < 500 ? 34 : 19;
        if (quality < 2 && interval/count > budget) {
          quality++;
          sizeCanvas();
        }
        count = interval = 0;
      }
      if (running) position = Math.min(1,position + Math.min(raw,120) / (1000*arm.duration));
    }
    if (position === 1 && running) {
      running = false;
      sizeCanvas();
      showState();
    }
    const p = arm.pose(position);
    const orbiting = easeCamera(now);
    if (!running && !orbiting && quality) sizeCanvas();
    renderer.draw(p,(!running && !orbiting) || quality === 0,bearing,document.documentElement.dataset.theme === 'dark',position);
    draws++;
    if (!art.classList.contains('live')) art.classList.add('live');
    if (position !== displayedPosition) readings(p);
    report(p, bearing);
    last = running || orbiting ? now : 0;
    if (running || orbiting) schedule();
  }

  // Classic scripts also let the standalone preview open from a local file.
  const baseURL = new URL('.', document.currentScript.src);
  function load(path) {
    return new Promise((resolve,reject) => {
      const tag = document.createElement('script');
      tag.src = new URL(path,baseURL).href;
      tag.onload = resolve;
      tag.onerror = reject;
      document.head.append(tag);
    });
  }
  function release() {
    cancel();
    renderer?.dispose();
    renderer = null;
    if (canvas) {
      canvas.removeEventListener('webglcontextlost',onLoss);
      canvas.removeEventListener('webglcontextrestored',onRestore);
      canvas.remove();
    }
    if (gl && !gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.loseContext();
    canvas = gl = null;
    lost = false;
    art.classList.remove('live');
  }
  function onLoss(event) {
    event.preventDefault();
    lost = true;
    renderer = null;
    policy();
  }
  function onRestore() {
    lost = false;
    policy();
  }
  function setup() {
    if (renderer || !canDraw()) return;
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.addEventListener('webglcontextlost',onLoss);
      canvas.addEventListener('webglcontextrestored',onRestore);
      art.insertBefore(canvas, annotations);
      sizeCanvas();
      gl = canvas.getContext('webgl', {
        alpha:true, antialias:true, premultipliedAlpha:false, powerPreference:'low-power'
      });
    }
    if (!gl) throw Error('WebGL unavailable');
    renderer = arm.renderer(gl,window.SAPGeometry);
    sizeCanvas();
    schedule();
  }
  async function ensureScene() {
    if (!canDraw() || pending) return;
    if (renderer) {
      sizeCanvas();
      schedule();
      return;
    }
    pending = true;
    showState();
    try {
      modules ||= Promise.all([
        window.SAPGeometry || load('../../sap-geometry.js?v=1'),
        load('assembly.js?v=2'),
        load('renderer.js?v=4')
      ]);
      await modules;
      setup();
    } catch (_) {
      if (!stopped && !lost) {
        failed = true;
        policy();
      }
    } finally {
      pending = false;
      if (!stopped) showState();
    }
  }
  function resumeVisible() {
    if (!canDraw()) { cancel(); drag = null; offset = 0; return; }
    if (touched || canvas || (preview && modules)) {
      ensureScene();
      return;
    }
    if (idle || preview || (!home && compact.matches) || navigator.connection?.saveData ||
        /2g/.test(navigator.connection?.effectiveType || '') || navigator.deviceMemory <= 2) return;
    const start = () => {
      idle = 0;
      if (!canDraw() || touched || (!home && compact.matches)) return;
      preview = true;
      if (home) opening = 2200;
      else touched = running = true;
      ensureScene();
    };
    idle = window.requestIdleCallback ? requestIdleCallback(start,{timeout:1500}) : setTimeout(start,180);
  }
  let motionOff = false;
  function disabled() {
    const html = document.documentElement;
    if (motionOff || html.hasAttribute('data-fx-off') || html.hasAttribute('data-depth-off')) return true;
    try { return localStorage.fx === 'off' || localStorage.depth === 'off'; }
    catch (_) { return false; }
  }
  function policy() {
    const next = plain.matches || reduce.matches || disabled() ? 'Motion is off. Compare the two still poses.' :
      failed || lost ? '3D view unavailable. Compare the two still poses.' : '';
    if (next) {
      running = false;
      if (!lost || plain.matches || reduce.matches || disabled()) release();
      else cancel();
      reason = next;
      still(position > .25 && position < .75 ? .5 : 0);
      return;
    }
    if (reason) {
      reason = '';
      // Changing an accessibility setting must never auto-start a cycle.
      touched = true;
      showState();
    }
    resumeVisible();
  }

  listen(play,'click',() => {
    touched = true;
    if (reason) { still(.5); return; }
    cancel();
    opening = 0;
    running = !running;
    if (position >= 1) position = 0;
    showState();
    ensureScene();
  });
  listen(reset,'click',() => {
    touched = true;
    running = false;
    cancel();
    bearing = target = offset = opening = 0;
    position = 0;
    if (renderer) { showState(); resize(); }
    else still(0);
  });
  if (labels) listen(labels,'click',() => {
    annotations.hidden = !annotations.hidden;
    if (!annotations.hidden && !reason) {
      bearing = target = offset = opening = 0;
      describe();
      schedule();
    }
    labels.setAttribute('aria-pressed',String(!annotations.hidden));
    labels.title = annotations.hidden ? 'Show joint labels' : 'Hide joint labels';
    readings(arm.pose(position));
  });
  listen(time,'input',() => {
    cancel();
    running = false;
    touched = true;
    opening = 0;
    position = time.valueAsNumber / arm.duration;
    showState();
    ensureScene();
  });
  listen(window,'storage',e => {
    if (e.key === 'fx' || e.key === null) motionOff = false;
    if (e.key === 'fx' || e.key === 'depth' || e.key === null) policy();
  });
  listen(reduce,'change',policy);
  listen(plain,'change',policy);
  listen(compact,'change',resumeVisible);
  listen(document,'ck:themechange',schedule);
  listen(document,'visibilitychange',resumeVisible);
  listen(window,'pagehide',e => {
    if (!e.persisted) dispose();
    else { cached = true; cancel(); }
  });
  listen(window,'pageshow',e => { if (e.persisted) { cached = false; policy(); } });
  function resize() {
    if (renderer && canDraw()) { sizeCanvas(); schedule(); }
  }
  listen(window,'resize',resize);
  if (window.ResizeObserver) {
    sizing = new ResizeObserver(resize);
    sizing.observe(art);
  }
  if (window.IntersectionObserver) {
    observer = new IntersectionObserver(entries => {
      visible = entries[entries.length-1].isIntersecting;
      resumeVisible();
    });
    observer.observe(art);
  } else visible = true;

  function dispose() {
    if (stopped) return;
    stopped = true;
    running = false;
    events.abort();
    observer?.disconnect();
    sizing?.disconnect();
    release();
    controls.hidden = true;
    if (annotations) annotations.hidden = true;
    still(0);
  }
  arm.dispose = dispose;
  // scenarios.js loads another program, then asks for a clean start here.
  arm.restart = function (autoplay) {
    if (stopped) return;
    cancel();
    opening = offset = 0;
    // Each program opens on the view that shows its bench best.
    if (!reason) { target = clamp(arm.bearingTarget || 0); describe(); }
    position = 0;
    displayedPosition = undefined;
    time.max = arm.duration;
    time.setAttribute('aria-label','Arm position in the '+arm.duration.toFixed(1)+' second cycle');
    touched = true;
    if (reason) { still(0); return; }
    running = !!autoplay;
    readings(arm.pose(0));
    showState();
    if (renderer) { sizeCanvas(); schedule(); }
    else ensureScene();
  };
  arm.stats = () => ({
    running, visible, lost, stopped, bearing, opening, draws, position, quality, dpr,
    active: !!renderer, scheduled: !!frame || !!idle,
    triangles: renderer?.triangles || 0, calls: renderer?.calls || 0, bytes: renderer?.bytes || 0
  });
  controls.hidden = false;
  // The home page keeps the original effects API for saved preferences and
  // existing shortcuts. It never creates a second renderer.
  if (home) {
    window.FxCosmos = {
      off() {
        motionOff = true;
        try { localStorage.setItem('fx','off'); } catch (_) {}
        policy();
      },
      on() {
        motionOff = false;
        try { localStorage.removeItem('fx'); } catch (_) {}
        policy();
      },
      stats: () => ({ started: !!renderer, ...arm.stats() }),
      spawn() { if (!stopped && !reason && !running) play.click(); }
    };
  } else document.getElementById('theme-toggle').hidden = false;
  still(0);
  policy();
})(window.InspectionArm);
