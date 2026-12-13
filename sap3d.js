/* ============================================================
   sap3d.js · a small WebGL drawing engine for this site's mechanical
   figures (gear trains, balances, exploded parts, data-model graphs).

   No library. Flat-shaded solids with drafted hard edges, a faded
   floor grid, soft contact shadows, orbit camera with inertia,
   id-buffer picking and HTML labels that follow 3D anchors.

   Colours are read from the page tokens (--accent, --gold, --bg …),
   so both themes work and nothing here hard-codes a palette.
   Motion: renders only while on screen and only while something
   moves; `prefers-reduced-motion` stops idle drift and snaps state.

   API (window.SAP3D)
     view = SAP3D.create(hostEl, { camera, grid, autoRotate })
     node = view.add(geometry, { pos, rot, scale, color, edge, name,
                                 pick, shadow, parent, alpha, data })
     view.group({ pos, rot, parent })            empty transform node
     view.lines(pointsArray, { color, width, alpha, parent })
     view.label(node | [x,y,z], html, { offset, cls })
     view.onFrame(fn(dt, t))   view.on('pick'|'hover', fn(node, ev))
     view.frame()              request one redraw
     view.kick(seconds)        keep animating for a while
     SAP3D.geo.box / cyl / gear / extrude / frustum / sphere / ring
   ============================================================ */
(function () {
  'use strict';
  if (window.SAP3D) return;

  const { M, V, geo, TAU } = window.SAPGeometry;

  /* mesh phase: angle for a driven gear so its teeth interleave the driver's */
  function meshAngle(thetaDriver, nDriver, nDriven, dir) {
    dir = dir || 0; // direction (radians) from driver centre to driven centre
    return dir + Math.PI - Math.PI / nDriven - (thetaDriver - dir) * nDriver / nDriven;
  }

  /* ---------------- shaders ---------------- */
  var VS_SOLID = 'attribute vec3 aP;attribute vec3 aN;uniform mat4 uVP;uniform mat4 uM;uniform mat3 uN;varying vec3 vN;varying vec3 vW;void main(){vec4 w=uM*vec4(aP,1.0);vW=w.xyz;vN=normalize(uN*aN);gl_Position=uVP*w;}';
  var FS_SOLID = 'precision mediump float;varying vec3 vN;varying vec3 vW;uniform vec3 uC;uniform vec3 uGlow;uniform vec3 uBg;uniform vec3 uEye;uniform float uA;uniform float uFog0;uniform float uFog1;uniform float uDark;uniform float uMetal;' +
    'void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 l1=normalize(vec3(0.45,0.85,0.55));vec3 l2=normalize(vec3(-0.6,0.25,-0.5));' +
    'float d=max(dot(n,l1),0.0);float d2=max(dot(n,l2),0.0);float up=n.y*0.5+0.5;' +
    'float k=mix(0.47,0.66,up)+d*0.42+d2*0.12;' +
    'vec3 v=normalize(uEye-vW);float rim=pow(clamp(1.0-dot(n,v),0.0,1.0),3.0);' +
    'vec3 r=reflect(-v,n);float strip=smoothstep(0.78,0.98,abs(r.x*0.62+r.y*0.78));' +
    'float gloss=pow(max(0.0,dot(reflect(-l1,n),v)),32.0);' +
    'vec3 c=uC*k+(0.04+uMetal*0.30)*(strip*0.56+gloss)*mix(uC,vec3(1.0),0.58);' +
    'c=mix(c,vec3(0.67,0.87,1.0),rim*mix(0.16,0.23,uDark));c+=uGlow;' +
    'float dist=length(uEye-vW);float f=clamp((dist-uFog0)/(uFog1-uFog0),0.0,1.0);c=mix(c,uBg,f*0.72);gl_FragColor=vec4(c,uA);}';
  var VS_LINE = 'attribute vec3 aA;attribute vec3 aB;attribute vec2 aS;uniform mat4 uVP;uniform mat4 uM;uniform vec2 uRes;uniform float uW;varying float vD;' +
    'void main(){vec4 a=uVP*uM*vec4(aA,1.0);vec4 b=uVP*uM*vec4(aB,1.0);vec4 p=mix(a,b,aS.y);' +
    'vec2 sa=a.xy/max(a.w,0.0001)*uRes;vec2 sb=b.xy/max(b.w,0.0001)*uRes;vec2 dir=sb-sa;float l=length(dir);dir=l>0.0001?dir/l:vec2(1.0,0.0);' +
    'vec2 nrm=vec2(-dir.y,dir.x);p.xy+=nrm*aS.x*uW/uRes*p.w;p.z-=0.00035*p.w;vD=p.w;gl_Position=p;}';
  var FS_LINE = 'precision mediump float;uniform vec3 uC;uniform vec3 uBg;uniform float uA;uniform float uFog0;uniform float uFog1;varying float vD;' +
    'void main(){float f=clamp((vD-uFog0)/(uFog1-uFog0),0.0,1.0);gl_FragColor=vec4(mix(uC,uBg,f*0.8),uA*(1.0-f*0.55));}';
  var VS_BLOB = 'attribute vec2 aQ;uniform mat4 uVP;uniform vec3 uP;uniform float uR;varying vec2 vQ;void main(){vQ=aQ;gl_Position=uVP*vec4(uP.x+aQ.x*uR,uP.y,uP.z+aQ.y*uR,1.0);}';
  var FS_BLOB = 'precision mediump float;varying vec2 vQ;uniform vec3 uC;uniform float uA;void main(){float d=length(vQ);float a=1.0-smoothstep(0.15,1.0,d);gl_FragColor=vec4(uC,a*a*uA);}';
  var FS_PICK = 'precision mediump float;uniform vec3 uC;void main(){gl_FragColor=vec4(uC,1.0);}';

  function prog(gl, vs, fs) {
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
    var p = gl.createProgram();
    var vert = sh(gl.VERTEX_SHADER, vs), frag = sh(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(p, vert); gl.attachShader(p, frag); gl.linkProgram(p);
    gl.deleteShader(vert); gl.deleteShader(frag);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}, a = {}, i, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (i = 0; i < n; i++) { var info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
    n = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES);
    for (i = 0; i < n; i++) { var ia = gl.getActiveAttrib(p, i); a[ia.name] = gl.getAttribLocation(p, ia.name); }
    return { p: p, u: u, a: a };
  }

  /* ---------------- colour helpers ---------------- */
  function parseColor(str, fb) {
    if (!str) return fb;
    str = String(str).trim();
    var m;
    if ((m = /^#([0-9a-f]{3})$/i.exec(str))) { var h = m[1]; return [parseInt(h[0]+h[0],16)/255, parseInt(h[1]+h[1],16)/255, parseInt(h[2]+h[2],16)/255]; }
    if ((m = /^#([0-9a-f]{6})/i.exec(str))) { var x = m[1]; return [parseInt(x.slice(0,2),16)/255, parseInt(x.slice(2,4),16)/255, parseInt(x.slice(4,6),16)/255]; }
    if ((m = /rgba?\(([^)]+)\)/i.exec(str))) { var p = m[1].split(/[ ,\/]+/).map(parseFloat); return [p[0]/255, p[1]/255, p[2]/255]; }
    return fb;
  }
  function mix(a, b, t) { return [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t]; }

  function readPalette(el) {
    var cs = getComputedStyle(el);
    function v(name, fb) { return parseColor(cs.getPropertyValue(name), fb); }
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    var bg = v('--surface', dark ? [0.063,0.067,0.075] : [1,0.996,0.98]);
    var pal = {
      dark: dark,
      bg: bg,
      accent: v('--accent-fill', dark ? [0.573,0.863,1] : [0.09,0.24,0.41]),
      accentSoft: v('--accent-soft', [0.2,0.36,0.53]),
      gold: v('--gold', [0.77,0.67,0.44]),
      ink: v('--text-strong', [0.04,0.08,0.15]),
      muted: v('--text-muted', [0.31,0.38,0.44]),
      border: v('--border-strong', [0.68,0.74,0.79]),
      success: v('--success', [0.14,0.45,0.39]),
      danger: v('--danger', [0.71,0.14,0.09]),
      surface2: v('--surface-3', [0.87,0.9,0.93])
    };
    /* material tones derived from tokens: steel = pale blue-grey metal,
       brass = the gold token, navy = the accent fill */
    pal.steel = dark ? mix(pal.surface2, [0.78,0.84,0.87], 0.38) : mix(pal.surface2, [1,1,1], 0.25);
    pal.steelDark = dark ? mix(pal.surface2, [0,0,0], 0.1) : mix(pal.surface2, pal.accent, 0.22);
    pal.navy = dark ? mix(pal.accent, [1,1,1], 0.12) : pal.accent;
    pal.brass = dark ? mix(pal.gold, [0,0,0], 0.12) : mix(pal.gold, [1,1,1], 0.08);
    pal.paper = dark ? mix(bg, [1,1,1], 0.82) : [1,0.995,0.97];
    pal.signal = dark ? mix(pal.accent, [1,1,1], 0.34) : [0.02, 0.37, 0.97];
    pal.edge = dark ? mix(pal.ink, bg, 0.42) : mix(pal.ink, bg, 0.18);
    pal.grid = dark ? mix(bg, pal.border, 0.55) : mix(bg, pal.border, 0.6);
    return pal;
  }
  function resolveColor(view, c) {
    if (Array.isArray(c)) return c;
    return view.pal[c] || parseColor(c, view.pal.steel);
  }

  /* ---------------- the view ---------------- */
  function create(host, opt) {
    opt = opt || {};
    var canvas = document.createElement('canvas');
    canvas.className = 's3d-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.classList.add('s3d-host');
    host.insertBefore(canvas, host.firstChild);
    var labelLayer = document.createElement('div');
    labelLayer.className = 's3d-labels';
    host.appendChild(labelLayer);

    var gl = null;
    try { gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: false, powerPreference: 'low-power' }); } catch (e) {}
    if (!gl) { host.classList.add('s3d-nogl'); return null; }
    host.classList.add('s3d-on');

    var P, blobBuf, lost = false, disposed = false, events = new AbortController();
    function programs() {
      P = { solid: prog(gl, VS_SOLID, FS_SOLID), line: prog(gl, VS_LINE, FS_LINE), blob: prog(gl, VS_BLOB, FS_BLOB), pick: prog(gl, VS_SOLID, FS_PICK) };
      blobBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, blobBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, 1,1, -1,-1, 1,1, -1,1]), gl.STATIC_DRAW);
    }
    try { programs(); } catch (e) {
      host.classList.remove('s3d-on'); host.classList.add('s3d-nogl');
      return null;
    }

    var motion = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active), (prefers-contrast: more)');
    function reduced() {
      if (motion.matches || document.documentElement.hasAttribute('data-depth-off')) return true;
      try { return localStorage.getItem('fx') === 'off' || localStorage.getItem('depth') === 'off'; } catch (_) { return false; }
    }
    var reduce = reduced();
    var cam = { target: [0,0,0], dist: 12, yaw: 0.6, pitch: 0.42, fov: 0.6, minDist: 4, maxDist: 60, minPitch: 0.05, maxPitch: 1.45 };
    if (opt.camera) for (var k in opt.camera) cam[k] = opt.camera[k];
    var goal = { yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist, target: cam.target.slice() };

    var view = {
      host: host, canvas: canvas, gl: gl, cam: cam, goal: goal, nodes: [], lineSets: [], labels: [], reduce: reduce,
      pal: readPalette(host), t: 0, autoRotate: opt.autoRotate == null ? 0.05 : opt.autoRotate,
      fog: opt.fog || [18, 46], grid: opt.grid === false ? null : (opt.grid || { size: 26, step: 1, y: 0 }),
      _frameFns: [], _ev: { pick: [], hover: [] }, _awake: 0, _visible: false, _raf: 0, _w: 0, _h: 0, _dpr: 1, _hover: null
    };

    var geoCache = new WeakMap(), meshes = new Set();
    function upload(g) {
      var c = geoCache.get(g);
      if (c) return c;
      c = { n: g.tri.length / 6, en: 0 };
      c.tri = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, c.tri); gl.bufferData(gl.ARRAY_BUFFER, g.tri, gl.STATIC_DRAW);
      if (g.edge && g.edge.length) { c.edge = lineBuffer(g.edge); c.en = c.edge.n; }
      geoCache.set(g, c); meshes.add(c);
      return c;
    }
    /* expand segments into screen-space quads: per vertex aA, aB, aS(side, end) */
    function lineBuffer(seg, reuse) {
      var n = seg.length / 6, out = new Float32Array(n * 6 * 8), o = 0, i;
      var corners = [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]];
      for (i = 0; i < n; i++) {
        for (var c = 0; c < 6; c++) {
          out[o++] = seg[i*6]; out[o++] = seg[i*6+1]; out[o++] = seg[i*6+2];
          out[o++] = seg[i*6+3]; out[o++] = seg[i*6+4]; out[o++] = seg[i*6+5];
          out[o++] = corners[c][0]; out[o++] = corners[c][1];
        }
      }
      var b = reuse || gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, out, gl.DYNAMIC_DRAW);
      return { buf: b, n: n * 6 };
    }

    function Node(o) {
      o = o || {};
      this.pos = o.pos ? o.pos.slice() : [0,0,0];
      this.rot = o.rot ? o.rot.slice() : [0,0,0];
      this.scale = o.scale == null ? [1,1,1] : (typeof o.scale === 'number' ? [o.scale,o.scale,o.scale] : o.scale.slice());
      this.parent = o.parent || null;
      this.color = o.color || 'steel';
      this.edge = o.edge === undefined ? 'edge' : o.edge;   // false → no drafted edges
      this.edgeW = o.edgeW || 0.95;
      this.metal = this.color === 'steel' || this.color === 'brass' || this.color === 'steelDark' ? 1 : 0.22;
      this.alpha = o.alpha == null ? 1 : o.alpha;
      this.glow = 0;            // 0..1 highlight, eased by the engine toward glowTo
      this.glowTo = 0;
      this.glowColor = o.glowColor || 'gold';
      this.dim = 0; this.dimTo = 0;   // 0..1 fade toward the background
      this.visible = o.visible !== false;
      this.pick = !!o.pick;
      this.shadow = o.shadow || 0;   // radius of the contact shadow, 0 = none
      this.name = o.name || '';
      this.data = o.data || null;
      this.geo = null; this.world = M.ident();
    }
    Node.prototype.set = function (o) { for (var k in o) this[k] = o[k]; view.frame(); return this; };

    view.group = function (o) { var n = new Node(o); view.nodes.push(n); return n; };
    view.add = function (g, o) { var n = new Node(o); n.geo = g; n.gpu = upload(g); view.nodes.push(n); view.frame(); return n; };
    view.remove = function (n) { var i = view.nodes.indexOf(n); if (i >= 0) view.nodes.splice(i, 1); view.frame(); };
    /* free polyline / segment set (world or parent space). pts: flat [x,y,z,…] pairs */
    view.lines = function (seg, o) {
      o = o || {};
      var ls = { color: o.color || 'edge', width: o.width || 1.2, alpha: o.alpha == null ? 1 : o.alpha, parent: o.parent || null, visible: true, n: 0, buf: null, dash: 0 };
      ls.update = function (s) {
        var arr = s instanceof Float32Array ? s : new Float32Array(s);
        ls.points = arr;
        if (lost || disposed) return;
        var b = lineBuffer(arr, ls.buf); ls.buf = b.buf; ls.n = b.n; view.frame();
      };
      ls.update(seg);
      view.lineSets.push(ls);
      return ls;
    };
    // Projection and packing use CSS pixels. Read metrics only after a size,
    // font or content change. Per-frame camera motion only changes coordinates.
    labelLayer.setAttribute('aria-hidden', 'true');
    var leaders = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    leaders.setAttribute('class', 's3d-leaders');
    labelLayer.appendChild(leaders);
    var metricsDirty = true, reservation = [], observedTools = new WeakSet();
    function invalidate() { metricsDirty = true; view.frame(); }
    view.invalidateLabels = invalidate;
    var labelObserver = window.ResizeObserver && new ResizeObserver(invalidate);
    if (document.fonts) {
      document.fonts.ready.then(invalidate);
      document.fonts.addEventListener('loadingdone', invalidate, { signal:events.signal });
    }
    function measure() {
      var origin = host.getBoundingClientRect();
      reservation = [];
      host.querySelectorAll('.s3d-tools,.s3d-hint,.s3d-axes').forEach(function (item) {
        if (labelObserver && !observedTools.has(item)) {
          observedTools.add(item);
          labelObserver.observe(item);
        }
        var rect = item.getBoundingClientRect();
        if (rect.width) reservation.push({ l: rect.left - origin.left - 4, t: rect.top - origin.top - 4,
          r: rect.right - origin.left + 4, b: rect.bottom - origin.top + 4 });
      });
      view.labels.forEach(function (L) {
        L.w = L.el.offsetWidth;
        L.h = L.el.offsetHeight;
      });
      metricsDirty = false;
    }
    function intersects(a, b) {
      return a.l < b.r + 4 && a.r + 4 > b.l && a.b + 4 > b.t && a.t < b.b + 4;
    }
    function placeLabels() {
      if (metricsDirty) measure();
      var width = view._cssW, height = view._cssH, taken = reservation.slice(), queue = [];
      view.labels.forEach(function (L, index) {
        L.placed = false;
        if (!L.visible || !L.w || !L.h || (L.node && L.node._vis === false)) return;
        var sp = view.project(L.node ? M.pt(L.node.world, L.at) : L.at);
        var active = L.el.classList.contains('is-on');
        var outside = sp.behind || sp.x < 0 || sp.y < 0 || sp.x > width || sp.y > height;
        if (outside && !active) return;
        queue.push({ L:L, sp:sp, index:index, active:active, outside:outside,
          priority: active ? 100 : L.priority || 0 });
      });
      queue.sort(function (a,b) { return b.priority - a.priority || a.index - b.index; });
      // Keep the selected drum itself visible below its label.
      var selected = queue.filter(function (q) { return q.active && !q.outside; });
      var segments = [];
      function occupied(box) {
        return taken.some(function (other) { return intersects(box, other); }) ||
          segments.some(function (line) { return intersects(box, line); });
      }
      queue.forEach(function (entry) {
        var L = entry.L, s = entry.sp, w = L.w, h = L.h, pad = 7;
        if (w + pad * 2 > width || h + pad * 2 > height) return;
        var x = s.x + L.dx, y = s.y + L.dy;
        var slots = [[0,-h/2-6], [0,h/2+10], [w/2+10,0], [-w/2-10,0],
          [0,-h*1.5-12], [w/2+9,-h/2-8], [-w/2-9,-h/2-8]];
        // Reserve the perimeter as a last resort for an active trace or offscreen selection.
        if (entry.active) {
          for (var row = pad; row + h <= height - pad; row += h + 6) {
            for (var col = pad; col + w <= width - pad; col += w + 6) {
              slots.push([col + w/2 - x, row + h/2 - y]);
            }
          }
        }
        for (var i = 0; i < slots.length; i++) {
          var l = Math.max(pad, Math.min(width - pad - w, Math.round(x + slots[i][0] - w/2)));
          var t = Math.max(pad, Math.min(height - pad - h, Math.round(y + slots[i][1] - h/2)));
          var candidate = { l:l, t:t, r:l+w, b:t+h };
          if (occupied(candidate)) continue;
          if (!entry.active && selected.some(function (q) {
            return q.sp.x > l - 9 && q.sp.x < l+w+9 && q.sp.y > t - 10 && q.sp.y < t+h+5;
          })) continue;
          var endX = Math.max(l, Math.min(l+w, s.x)), endY = Math.max(t, Math.min(t+h, s.y));
          var span = { l:Math.min(s.x,endX), t:Math.min(s.y,endY), r:Math.max(s.x,endX), b:Math.max(s.y,endY) };
          var pin = entry.outside || i >= 7;
          if (!pin && taken.some(function (box) { return intersects(span, box); })) continue;
          L.placed = true;
          taken.push(candidate);
          if (!pin) segments.push(span);
          L.el.style.transform = 'translate3d(' + l + 'px,' + t + 'px,0)';
          L.el.classList.toggle('s3d-pinned', pin);
          L.el.style.opacity = entry.active ? '1' : String(L.node ? 1 - L.node.dim * 0.55 : 1);
          if (!pin) L.leader.setAttribute('d', 'M'+s.x.toFixed(1)+' '+s.y.toFixed(1)+'L'+endX.toFixed(1)+' '+endY.toFixed(1));
          L.leader.style.display = pin ? 'none' : '';
          break;
        }
      });
      view.labels.forEach(function (L) {
        L.el.style.visibility = L.placed ? '' : 'hidden';
        if (!L.placed) L.leader.style.display = 'none';
      });
    }

    view.label = function (anchor, html, o) {
      o = o || {};
      var el = document.createElement(o.tag || 'div');
      el.className = 's3d-label ' + (o.cls || '');
      el.innerHTML = html;
      el.style.visibility = 'hidden';
      labelLayer.appendChild(el);
      var L = { el: el, node: Array.isArray(anchor) ? null : anchor, at: Array.isArray(anchor) ? anchor : (o.at || [0,0,0]), dx: (o.offset || [0,0])[0], dy: (o.offset || [0,0])[1], visible: true };
      L.show = function (on) { L.visible = on; el.classList.toggle('is-off', !on); view.frame(); };
      L.leader = document.createElementNS(leaders.namespaceURI, 'path');
      leaders.appendChild(L.leader);
      if (labelObserver) labelObserver.observe(el);
      metricsDirty = true;
      view.labels.push(L);
      view.frame();
      return L;
    };
    view.onFrame = function (fn) { view._frameFns.push(fn); };
    view.on = function (ev, fn) { (view._ev[ev] = view._ev[ev] || []).push(fn); };
    view.frame = function () { if (!view._raf && !lost && !disposed && !document.hidden && view._visible) view._raf = requestAnimationFrame(tick); };
    view.kick = function (sec) { if (!reduce) view._awake = Math.max(view._awake, view.t + (sec || 1)); view.frame(); };
    view.setCamera = function (c, instant) {
      for (var k2 in c) goal[k2] = Array.isArray(c[k2]) ? c[k2].slice() : c[k2];
      if (instant || reduce) { cam.yaw = goal.yaw; cam.pitch = goal.pitch; cam.dist = goal.dist; cam.target = goal.target.slice(); }
      view.frame();
    };
    view.project = function (p) {
      var c = M.pt4(view._vp, p), w = c[3] || 1e-6;
      return { x: (c[0]/w*0.5+0.5) * view._cssW, y: (1 - (c[1]/w*0.5+0.5)) * view._cssH, behind: c[3] <= 0.01, depth: c[3] };
    };

    /* ---------- sizing ---------- */
    // Work within a pixel budget. Long sustained frame intervals can lower
    // the backing size without changing camera fit or pointer coordinates.
    var quality = 1, slow = 0, samples = 0, frameMs = 0;
    function resize() {
      if (lost || disposed) return;
      var cw = host.clientWidth, ch = host.clientHeight;
      var dpr = Math.min(window.devicePixelRatio || 1, cw < 540 ? 1.5 : 1.75,
        Math.sqrt(1750000 / Math.max(1, cw * ch))) * quality;
      var w = Math.max(1, Math.round(cw*dpr)), h = Math.max(1, Math.round(ch*dpr));
      var changed = cw !== view._cssW || ch !== view._cssH;
      view._cssW = cw; view._cssH = ch;
      if (changed || w !== view._w || h !== view._h || dpr !== view._dpr) {
        view._w = w; view._h = h; view._dpr = dpr; canvas.width = w; canvas.height = h; pickDirty = true;
        metricsDirty = true;
        if (changed && view.onResize && cw && ch) view.onResize();
      }
      view.frame();
    }
    var sizing = window.ResizeObserver && new ResizeObserver(resize);
    if (sizing) sizing.observe(host);
    window.addEventListener('resize', resize, { signal:events.signal });

    function retheme() {
      view.pal = readPalette(host);
      var next = reduced();
      if (next !== reduce) {
        reduce = view.reduce = next;
        if (reduce) { view._awake = 0; view.stopOrbit(); }
        fire('motion', next);
      }
      invalidate();
    }
    var themeObserver = new MutationObserver(retheme);
    themeObserver.observe(document.documentElement, { attributes:true, attributeFilter:['data-theme','data-depth-off'] });
    motion.addEventListener('change',retheme,{ signal:events.signal });
    window.addEventListener('storage',retheme,{ signal:events.signal });

    /* ---------- visibility ---------- */
    function suspend() {
      cancelAnimationFrame(view._raf);
      view._raf = last = 0;
      pendingHover = null;
      cancelDrag();
    }
    var visibility = window.IntersectionObserver && new IntersectionObserver(function (es) {
      view._visible = es[es.length - 1].isIntersecting;
      if (view._visible) resize(); else suspend();
    });
    if (visibility) visibility.observe(host); else view._visible = true;
    document.addEventListener('visibilitychange', function () { if (document.hidden) suspend(); else view.frame(); }, { signal:events.signal });
    window.addEventListener('pagehide', function (e) { if (e.persisted) suspend(); else view.dispose(); }, { signal:events.signal });
    window.addEventListener('pageshow', function (e) { if (e.persisted) { retheme(); resize(); } }, { signal:events.signal });

    /* ---------- pointer: orbit, hover, pick ---------- */
    var drag = null, vel = [0, 0], pendingHover = null, hoverTime = 0;
    var pickDirty = true, pickFb = null, pickTex = null, pickRb = null, pickW = 0, pickH = 0;
    var intro = reduce ? 1 : 0;
    // Stop the opening orbit at the current rendered pose before any direct
    // manipulation. The orientation is bounded even after repeated turns.
    view.stopOrbit = function () { vel = [0, 0]; intro = 1; };
    function interact() { view.stopOrbit(); view._userMoved = true; }
    view.orbit = function (yaw, pitch) {
      interact();
      goal.yaw += yaw;
      goal.pitch = Math.min(cam.maxPitch, Math.max(cam.minPitch, goal.pitch + pitch));
      view.frame();
    };
    function listen(type, fn, passive) {
      canvas.addEventListener(type, fn, { signal:events.signal, passive:!!passive });
    }
    // A vertical swipe belongs to the page. Two-finger pan and pinch are
    // captured only in the explicitly opened full-window inspector.
    canvas.style.touchAction = 'pan-y pinch-zoom';
    var fingers = new Map(), pinch;
    view.zoom = function (ratio) {
      interact();
      goal.dist = Math.min(cam.maxDist, Math.max(cam.minDist, goal.dist * ratio));
      view._userMoved = true;
      view.kick(1);
    };
    function pan(dx,dy) {
      var unit = 2 * goal.dist * Math.tan(cam.fov / 2) / view._cssH;
      var sy = Math.sin(goal.yaw), cy = Math.cos(goal.yaw), sp = Math.sin(goal.pitch);
      goal.target[0] -= (dx*cy + dy*sy*sp) * unit;
      goal.target[1] += dy*Math.cos(goal.pitch) * unit;
      goal.target[2] += (dx*sy - dy*cy*sp) * unit;
      view._userMoved = true;
      view.kick(1);
    }
    function gesture() {
      var p = Array.from(fingers.values()), a = p[0], b = p[1];
      return { x: (a.x+b.x)/2, y: (a.y+b.y)/2, span: Math.max(1, Math.hypot(a.x-b.x, a.y-b.y)) };
    }
    listen('pointerdown', function (e) {
      if (e.button !== 0 || (drag && !host.closest('.gr-dialog'))) return;
      pendingHover = null;
      if (intro < 1) {
        goal.yaw = cam.yaw; goal.pitch = cam.pitch; goal.dist = cam.dist;
      }
      interact();
      drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, time:e.timeStamp, moved: false, id: e.pointerId };
      try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
      vel = [0, 0]; host.classList.add('is-drag');
      if (host.closest('.gr-dialog')) {
        fingers.set(e.pointerId, {x:e.clientX, y:e.clientY});
        if (fingers.size >= 2) { drag.moved = true; pinch = gesture(); }
      }
    });
    listen('pointermove', function (e) {
      if (fingers.has(e.pointerId)) {
        fingers.set(e.pointerId, {x:e.clientX, y:e.clientY});
        if (pinch) {
          var next = gesture();
          view.zoom(pinch.span / next.span);
          pan(next.x - pinch.x, next.y - pinch.y);
          pinch = next;
          return;
        }
      }
      if (drag && drag.id === e.pointerId) {
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        drag.x = e.clientX; drag.y = e.clientY;
        if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 5) drag.moved = true;
        if (!drag.moved) return;
        if (host.closest('.gr-dialog') && (view.panning || e.shiftKey)) pan(dx,dy);
        else if (opt.orbit !== false) {
          goal.yaw -= dx * 0.0085; goal.pitch = Math.min(cam.maxPitch, Math.max(cam.minPitch, goal.pitch + dy * 0.006));
          if (!reduce) {
            var ms = Math.max(8,e.timeStamp-drag.time);
            vel = [Math.max(-2.8,Math.min(2.8,-dx*4/ms)),Math.max(-1.8,Math.min(1.8,dy*3/ms))];
            drag.time = e.timeStamp;
          }
        }
        view._userMoved = true;
        view.kick(1.2);
      } else if (e.pointerType !== 'touch') {
        pendingHover = e; view.frame();
      }
    });
    function endDrag(e) {
      if (!drag) return;
      if (e.timeStamp - drag.time > 100) vel = [0,0];
      var wasClick = !drag.moved && !pinch;
      fingers.clear(); pinch = null;
      drag = null; host.classList.remove('is-drag');
      if (wasClick) { var n = pickAt(e); if (n) fire('pick', n, e); else fire('pick', null, e); }
      view.kick(1.5);
    }
    listen('pointerup', endDrag);
    function cancelDrag() {
      fingers.clear(); pinch = null; drag = null; vel = [0, 0];
      host.classList.remove('is-drag');
    }
    listen('pointercancel', cancelDrag);
    listen('lostpointercapture', function () { if (drag) cancelDrag(); });
    listen('pointerleave', function () {
      pendingHover = null;
      if (view._hover) { view._hover = null; fire('hover', null); canvas.style.cursor = ''; view.frame(); }
    });
    listen('wheel', function (e) {
      if (!host.closest('.gr-dialog') || !(e.ctrlKey || e.metaKey)) return;       // plain wheel keeps scrolling the page
      e.preventDefault();
      view.zoom(1 + e.deltaY * 0.0015);
      view.kick(1);
    });
    function fire(ev, n, e) { (view._ev[ev] || []).forEach(function (fn) { fn(n, e); }); }
    function hoverAt(e) {
      var n = pickAt(e);
      if (n !== view._hover) { view._hover = n; canvas.style.cursor = n ? 'pointer' : ''; fire('hover', n, e); view.frame(); }
    }
    function pickAt(e) {
      if (!view._vp || lost || disposed) return null;
      var r = canvas.getBoundingClientRect();
      var x = Math.floor((e.clientX - r.left) * view._w/r.width);
      var y = view._h - 1 - Math.floor((e.clientY - r.top) * view._h/r.height);
      if (!(x >= 0 && x < view._w && y >= 0 && y < view._h)) return null;
      if (pickDirty) { renderPick(); pickDirty = false; }
      var px = new Uint8Array(4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, pickFb);
      gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      var id = px[0] + px[1] * 256;
      if (!id) return null;
      var n = view.nodes[id - 1];
      while (n && !n.pick && n.parent) n = n.parent;
      return n && n.pick ? n : null;
    }
    function renderPick() {
      if (!pickFb || pickW !== view._w || pickH !== view._h) {
        if (pickFb) { gl.deleteFramebuffer(pickFb); gl.deleteTexture(pickTex); gl.deleteRenderbuffer(pickRb); }
        pickW = view._w; pickH = view._h;
        pickFb = gl.createFramebuffer(); pickTex = gl.createTexture(); pickRb = gl.createRenderbuffer();
        gl.bindTexture(gl.TEXTURE_2D, pickTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, pickW, pickH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.bindRenderbuffer(gl.RENDERBUFFER, pickRb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, pickW, pickH);
        gl.bindFramebuffer(gl.FRAMEBUFFER, pickFb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pickTex, 0);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, pickRb);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, pickFb);
      gl.viewport(0, 0, pickW, pickH);
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var p = P.pick; gl.useProgram(p.p);
      gl.uniformMatrix4fv(p.u.uVP, false, view._vp);
      for (var i = 0; i < view.nodes.length; i++) {
        var n = view.nodes[i];
        if (!n.geo || !n._vis) continue;
        var owner = n; while (owner && !owner.pick && owner.parent) owner = owner.parent;
        if (!owner || !owner.pick) continue;
        var id = i + 1;
        gl.uniform3f(p.u.uC, (id & 255) / 255, ((id >> 8) & 255) / 255, 0);
        gl.uniformMatrix4fv(p.u.uM, false, n.world);
        gl.bindBuffer(gl.ARRAY_BUFFER, n.gpu.tri);
        gl.enableVertexAttribArray(p.a.aP); gl.vertexAttribPointer(p.a.aP, 3, gl.FLOAT, false, 24, 0);
        if (p.a.aN >= 0) { gl.enableVertexAttribArray(p.a.aN); gl.vertexAttribPointer(p.a.aN, 3, gl.FLOAT, false, 24, 12); }
        gl.drawArrays(gl.TRIANGLES, 0, n.gpu.n);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    /* ---------- frame ---------- */
    var last = 0;
    function worldOf(n) {
      if (n._stamp === view._stamp) return n.world;
      var local = M.trs(n.pos, n.rot, n.scale);
      n.world = n.parent ? M.mul(worldOf(n.parent), local) : local;
      n._vis = n.visible && (!n.parent || n.parent._vis !== false);
      n._stamp = view._stamp;
      return n.world;
    }
    function tick(now) {
      view._raf = 0;
      if (!view._visible || document.hidden || lost || disposed) return;
      var interval = last ? now - last : 0;
      if (interval > 0 && interval < 250 && !reduce && quality > 0.70) {
        samples++; frameMs += interval;
        if (samples === 32) {
          slow = frameMs/samples > 34 ? slow+1 : 0;
          samples = frameMs = 0;
          if (slow >= 2) { quality = Math.max(0.70,quality-0.15); slow = 0; resize(); }
        }
      }
      var dt = last ? Math.min(0.05, interval / 1000) : 0.016; last = now;
      if (pendingHover && now-hoverTime >= 75) {
        hoverAt(pendingHover); pendingHover = null; hoverTime = now;
      }
      view.t += dt;
      var moving = false, i;
      for (i = 0; i < view._frameFns.length; i++) if (view._frameFns[i](dt, view.t) === true) moving = true;

      // Ease from an oblique view once. Drag, keyboard and reset interrupt it.
      if (intro < 1) {
        intro = Math.min(1, intro + dt / 1.15);
        var arc = 1 - intro * intro * (3 - 2 * intro);
        cam.yaw = goal.yaw - arc * 0.52;
        cam.pitch = Math.min(cam.maxPitch,goal.pitch + arc * 0.16);
        cam.dist = goal.dist * (1 + arc * 0.17);
        cam.target = goal.target.slice();
        moving = true;
      } else {
        if (!drag && !reduce && (Math.abs(vel[0]) + Math.abs(vel[1]) > 0.008)) {
          goal.yaw += vel[0]*dt; goal.pitch = Math.min(cam.maxPitch, Math.max(cam.minPitch, goal.pitch + vel[1]*dt));
          vel[0] *= Math.exp(-6*dt); vel[1] *= Math.exp(-6*dt); moving = true;
        }
        var e = reduce ? 1 : 1 - Math.exp(-(drag ? 28 : 9)*dt);
        cam.yaw += (goal.yaw - cam.yaw) * e; cam.pitch += (goal.pitch - cam.pitch) * e; cam.dist += (goal.dist - cam.dist) * e;
        cam.target = V.lerp(cam.target, goal.target, e);
        if (Math.abs(cam.yaw-goal.yaw)+Math.abs(cam.pitch-goal.pitch)+Math.abs(cam.dist-goal.dist)+V.len(V.sub(cam.target,goal.target)) > 0.0002) moving = true;
      }

      // Keep explicit legacy requests bounded. Page figures use the entrance only.
      if (view.autoRotate && view.t < 4 && !view._userMoved && !reduce && !drag) {
        goal.yaw += view.autoRotate * dt; moving = true;
      }

      // glow / dim easing
      var ge = reduce ? 1 : 1 - Math.pow(0.0008, dt);
      for (i = 0; i < view.nodes.length; i++) {
        var nd = view.nodes[i];
        if (Math.abs(nd.glowTo - nd.glow) > 0.002) { nd.glow += (nd.glowTo - nd.glow) * ge; moving = true; } else nd.glow = nd.glowTo;
        if (Math.abs(nd.dimTo - nd.dim) > 0.002) { nd.dim += (nd.dimTo - nd.dim) * ge; moving = true; } else nd.dim = nd.dimTo;
      }
      draw();
      pickDirty = true;
      // a frame function may have called view.frame() already: never schedule twice
      if (pendingHover || (!reduce && (moving || view.t < view._awake))) view.frame(); else if (!view._raf) last = 0;
    }

    function draw() {
      var pal = view.pal, w = view._w, h = view._h;
      var haze = Math.max(0,cam.dist - view.fog[0]);
      if (!w || !h) return;
      var cp = Math.cos(cam.pitch), eye = [cam.target[0] + Math.sin(cam.yaw) * cp * cam.dist, cam.target[1] + Math.sin(cam.pitch) * cam.dist, cam.target[2] + Math.cos(cam.yaw) * cp * cam.dist];
      var asp = w / h, fov = cam.fov * (asp < 1 ? Math.min(1.9, 1 / asp * 0.92) : 1);
      var vp = M.mul(M.persp(fov, asp, 0.8, 160), M.look(eye, cam.target, [0,1,0]));
      view._vp = new Float32Array(vp); view._eye = eye;
      view._stamp = (view._stamp || 0) + 1;
      var i, n;
      for (i = 0; i < view.nodes.length; i++) worldOf(view.nodes[i]);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      // floor grid
      if (view.grid) drawGrid();

      // contact shadows (no depth write)
      gl.depthMask(false);
      var b = P.blob; gl.useProgram(b.p);
      gl.uniformMatrix4fv(b.u.uVP, false, view._vp);
      gl.bindBuffer(gl.ARRAY_BUFFER, blobBuf);
      gl.enableVertexAttribArray(b.a.aQ); gl.vertexAttribPointer(b.a.aQ, 2, gl.FLOAT, false, 0, 0);
      var sc = pal.dark ? [0,0,0] : mix(pal.ink, pal.accent, 0.4);
      for (i = 0; i < view.nodes.length; i++) {
        n = view.nodes[i];
        if (!n.shadow || !n._vis) continue;
        var wp = M.pt(n.world, [0,0,0]);
        var lift = Math.max(0, wp[1] - (view.grid ? view.grid.y : 0));
        gl.uniform3f(b.u.uP, wp[0], (view.grid ? view.grid.y : 0) + 0.012, wp[2]);
        gl.uniform1f(b.u.uR, n.shadow * (1 + lift * 0.12));
        gl.uniform3f(b.u.uC, sc[0], sc[1], sc[2]);
        gl.uniform1f(b.u.uA, (pal.dark ? 0.5 : 0.2) * n.alpha * (1 - n.dim) / (1 + lift * 0.35));
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      gl.depthMask(true);

      // solids: opaque first, then translucent
      var s = P.solid; gl.useProgram(s.p);
      gl.uniformMatrix4fv(s.u.uVP, false, view._vp);
      gl.uniform3f(s.u.uEye, eye[0], eye[1], eye[2]);
      gl.uniform3f(s.u.uBg, pal.bg[0], pal.bg[1], pal.bg[2]);
      gl.uniform1f(s.u.uFog0, view.fog[0]+haze); gl.uniform1f(s.u.uFog1, view.fog[1]+haze);
      gl.uniform1f(s.u.uDark, pal.dark ? 1 : 0);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
      for (var pass = 0; pass < 2; pass++) {
        gl.depthMask(pass === 0);
        for (i = 0; i < view.nodes.length; i++) {
          n = view.nodes[i];
          if (!n.geo || !n._vis) continue;
          var a = n.alpha;
          if ((pass === 0) !== (a >= 0.999)) continue;
          var c = resolveColor(view, n.color);
          if (n.dim > 0.001) c = mix(c, pal.bg, n.dim * 0.78);
          var gc = resolveColor(view, n.glowColor), gk = n.glow * (pal.dark ? 0.42 : 0.3);
          if (n.glow > 0.001) c = mix(c, gc, n.glow * 0.45);
          gl.uniform3f(s.u.uC, c[0], c[1], c[2]);
          gl.uniform3f(s.u.uGlow, gc[0]*gk, gc[1]*gk, gc[2]*gk);
          gl.uniform1f(s.u.uA, a);
          gl.uniform1f(s.u.uMetal, n.metal);
          gl.uniformMatrix4fv(s.u.uM, false, n.world);
          gl.uniformMatrix3fv(s.u.uN, false, M.n3(n.world));
          gl.bindBuffer(gl.ARRAY_BUFFER, n.gpu.tri);
          gl.enableVertexAttribArray(s.a.aP); gl.vertexAttribPointer(s.a.aP, 3, gl.FLOAT, false, 24, 0);
          gl.enableVertexAttribArray(s.a.aN); gl.vertexAttribPointer(s.a.aN, 3, gl.FLOAT, false, 24, 12);
          gl.drawArrays(gl.TRIANGLES, 0, n.gpu.n);
        }
      }
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.depthMask(true);

      // drafted edges + free lines
      var l = P.line; gl.useProgram(l.p);
      gl.uniformMatrix4fv(l.u.uVP, false, view._vp);
      gl.uniform2f(l.u.uRes, w, h);
      gl.uniform3f(l.u.uBg, pal.bg[0], pal.bg[1], pal.bg[2]);
      gl.uniform1f(l.u.uFog0, view.fog[0]+haze); gl.uniform1f(l.u.uFog1, view.fog[1]+haze);
      function bindLine(buf) {
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.enableVertexAttribArray(l.a.aA); gl.vertexAttribPointer(l.a.aA, 3, gl.FLOAT, false, 32, 0);
        gl.enableVertexAttribArray(l.a.aB); gl.vertexAttribPointer(l.a.aB, 3, gl.FLOAT, false, 32, 12);
        gl.enableVertexAttribArray(l.a.aS); gl.vertexAttribPointer(l.a.aS, 2, gl.FLOAT, false, 32, 24);
      }
      gl.depthMask(false);
      for (i = 0; i < view.nodes.length; i++) {
        n = view.nodes[i];
        if (!n.geo || !n._vis || !n.gpu.en || n.edge === false) continue;
        var ec = resolveColor(view, n.edge);
        if (n.glow > 0.001) ec = mix(ec, resolveColor(view, n.glowColor), n.glow * 0.7);
        gl.uniform3f(l.u.uC, ec[0], ec[1], ec[2]);
        gl.uniform1f(l.u.uA, n.alpha * (1 - n.dim * 0.72) * (pal.dark ? 0.61 : 0.62));
        gl.uniform1f(l.u.uW, (n.edgeW + n.glow * 0.5) * view._dpr);
        gl.uniformMatrix4fv(l.u.uM, false, n.world);
        bindLine(n.gpu.edge.buf);
        gl.drawArrays(gl.TRIANGLES, 0, n.gpu.en);
      }
      for (i = 0; i < view.lineSets.length; i++) {
        var ls = view.lineSets[i];
        if (!ls.visible || !ls.n || ls.alpha <= 0.001) continue;
        var lc = resolveColor(view, ls.color);
        gl.uniform3f(l.u.uC, lc[0], lc[1], lc[2]);
        gl.uniform1f(l.u.uA, ls.alpha);
        gl.uniform1f(l.u.uW, ls.width * view._dpr);
        gl.uniformMatrix4fv(l.u.uM, false, ls.parent ? ls.parent.world : M.ident());
        bindLine(ls.buf);
        gl.drawArrays(gl.TRIANGLES, 0, ls.n);
      }
      gl.depthMask(true);

      placeLabels();
    }

    var gridSet = null;
    function drawGrid() {
      var g = view.grid;
      if (!gridSet) {
        var seg = [], half = g.size / 2, x;
        for (x = -half; x <= half + 0.001; x += g.step) { seg.push(x, g.y, -half, x, g.y, half); seg.push(-half, g.y, x, half, g.y, x); }
        gridSet = lineBuffer(new Float32Array(seg));
      }
      var l = P.line; gl.useProgram(l.p);
      gl.uniformMatrix4fv(l.u.uVP, false, view._vp);
      gl.uniformMatrix4fv(l.u.uM, false, M.ident());
      gl.uniform2f(l.u.uRes, view._w, view._h);
      var pal = view.pal;
      gl.uniform3f(l.u.uC, pal.grid[0], pal.grid[1], pal.grid[2]);
      gl.uniform3f(l.u.uBg, pal.bg[0], pal.bg[1], pal.bg[2]);
      gl.uniform1f(l.u.uA, pal.dark ? 0.24 : 0.14);
      gl.uniform1f(l.u.uFog0, view.fog[0] * 0.5); gl.uniform1f(l.u.uFog1, view.fog[1] * 0.72);
      gl.uniform1f(l.u.uW, 1 * view._dpr);
      gl.depthMask(false);
      gl.bindBuffer(gl.ARRAY_BUFFER, gridSet.buf);
      gl.enableVertexAttribArray(l.a.aA); gl.vertexAttribPointer(l.a.aA, 3, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(l.a.aB); gl.vertexAttribPointer(l.a.aB, 3, gl.FLOAT, false, 32, 12);
      gl.enableVertexAttribArray(l.a.aS); gl.vertexAttribPointer(l.a.aS, 2, gl.FLOAT, false, 32, 24);
      gl.drawArrays(gl.TRIANGLES, 0, gridSet.n);
      gl.depthMask(true);
    }

    function unavailable() {
      lost = true; suspend();
      host.classList.add('s3d-nogl'); host.classList.remove('s3d-on');
    }
    listen('webglcontextlost', function (e) { e.preventDefault(); unavailable(); });
    listen('webglcontextrestored', function () {
      try {
        programs();
        geoCache = new WeakMap(); meshes.clear();
        pickFb = pickTex = pickRb = gridSet = null; pickDirty = true;
        view.nodes.forEach(function (n) { if (n.geo) n.gpu = upload(n.geo); });
        lost = false;
        view.lineSets.forEach(function (line) { line.buf = null; line.update(line.points); });
        host.classList.remove('s3d-nogl'); host.classList.add('s3d-on');
        metricsDirty = true; resize();
      } catch (e) { unavailable(); }
    });
    view.dispose = function () {
      if (disposed) return;
      disposed = true; suspend(); events.abort();
      [sizing, visibility, themeObserver, labelObserver].forEach(function (o) { if (o) o.disconnect(); });
      if (!lost) {
        Object.keys(P).forEach(function (k) { gl.deleteProgram(P[k].p); });
        meshes.forEach(function (m) { gl.deleteBuffer(m.tri); if (m.edge) gl.deleteBuffer(m.edge.buf); });
        view.lineSets.forEach(function (line) { gl.deleteBuffer(line.buf); });
        if (gridSet) gl.deleteBuffer(gridSet.buf);
        gl.deleteBuffer(blobBuf);
        if (pickFb) { gl.deleteFramebuffer(pickFb); gl.deleteTexture(pickTex); gl.deleteRenderbuffer(pickRb); }
      }
      meshes.clear();
      host.querySelectorAll('.s3d-tools,.s3d-hint').forEach(function (el) { el.remove(); });
      labelLayer.remove(); canvas.remove(); unavailable();
    };
    resize();
    return view;
  }

  /* critically damped spring toward a target — used by figures for needles,
     beams and rams so they settle like real parts instead of easing curves */
  function spring(state, target, dt, k, c) {
    k = k || 60; c = c == null ? 2 * Math.sqrt(k) * 0.55 : c;
    var a = (target - state.x) * k - state.v * c;
    state.v += a * dt; state.x += state.v * dt;
    return Math.abs(state.v) > 0.0006 || Math.abs(target - state.x) > 0.0006;
  }

  window.SAP3D = { create: create, geo: geo, M: M, V: V, meshAngle: meshAngle, spring: spring, TAU: TAU };
})();
