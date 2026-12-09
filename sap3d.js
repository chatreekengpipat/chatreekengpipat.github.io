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

  var TAU = Math.PI * 2;

  /* ---------------- maths ---------------- */
  var M = {
    ident: function () { return [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]; },
    mul: function (a, b) {
      var o = new Array(16), i, j;
      for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) {
        o[j*4+i] = a[i]*b[j*4] + a[4+i]*b[j*4+1] + a[8+i]*b[j*4+2] + a[12+i]*b[j*4+3];
      }
      return o;
    },
    persp: function (fov, asp, n, f) {
      var t = 1 / Math.tan(fov / 2), nf = 1 / (n - f);
      return [t/asp,0,0,0, 0,t,0,0, 0,0,(f+n)*nf,-1, 0,0,2*f*n*nf,0];
    },
    look: function (e, c, u) {
      var z = V.norm(V.sub(e, c)), x = V.norm(V.cross(u, z)), y = V.cross(z, x);
      return [x[0],y[0],z[0],0, x[1],y[1],z[1],0, x[2],y[2],z[2],0, -V.dot(x,e),-V.dot(y,e),-V.dot(z,e),1];
    },
    trs: function (p, r, s) {
      var cx = Math.cos(r[0]), sx = Math.sin(r[0]), cy = Math.cos(r[1]), sy = Math.sin(r[1]), cz = Math.cos(r[2]), sz = Math.sin(r[2]);
      // R = Ry * Rx * Rz  (yaw, pitch, roll)
      var m00 = cy*cz + sy*sx*sz, m01 = -cy*sz + sy*sx*cz, m02 = sy*cx;
      var m10 = cx*sz,            m11 = cx*cz,             m12 = -sx;
      var m20 = -sy*cz + cy*sx*sz, m21 = sy*sz + cy*sx*cz, m22 = cy*cx;
      return [m00*s[0],m10*s[0],m20*s[0],0, m01*s[1],m11*s[1],m21*s[1],0, m02*s[2],m12*s[2],m22*s[2],0, p[0],p[1],p[2],1];
    },
    pt: function (m, v) {
      return [m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12], m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13], m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14]];
    },
    pt4: function (m, v) {
      return [m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12], m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13], m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14], m[3]*v[0]+m[7]*v[1]+m[11]*v[2]+m[15]];
    },
    /* upper 3x3 for normals — nodes use uniform or axis scale, so the
       rotation part normalised in the shader is accurate enough */
    n3: function (m) { return [m[0],m[1],m[2], m[4],m[5],m[6], m[8],m[9],m[10]]; }
  };
  var V = {
    sub: function (a, b) { return [a[0]-b[0], a[1]-b[1], a[2]-b[2]]; },
    add: function (a, b) { return [a[0]+b[0], a[1]+b[1], a[2]+b[2]]; },
    mul: function (a, s) { return [a[0]*s, a[1]*s, a[2]*s]; },
    dot: function (a, b) { return a[0]*b[0] + a[1]*b[1] + a[2]*b[2]; },
    cross: function (a, b) { return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; },
    len: function (a) { return Math.sqrt(V.dot(a, a)); },
    norm: function (a) { var l = V.len(a) || 1; return [a[0]/l, a[1]/l, a[2]/l]; },
    lerp: function (a, b, t) { return [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t]; }
  };

  /* ---------------- geometry builders ----------------
     A geometry is { tri: Float32Array (pos xyz + normal xyz per vertex,
     unindexed), edge: Float32Array (segment pairs xyz,xyz), r: bounding radius } */
  function G() { this.t = []; this.e = []; }
  G.prototype.face = function (a, b, c, n) {
    if (!n) n = V.norm(V.cross(V.sub(b, a), V.sub(c, a)));
    this.t.push(a[0],a[1],a[2],n[0],n[1],n[2], b[0],b[1],b[2],n[0],n[1],n[2], c[0],c[1],c[2],n[0],n[1],n[2]);
  };
  G.prototype.quad = function (a, b, c, d, n) { this.face(a, b, c, n); this.face(a, c, d, n); };
  /* smooth-shaded quad: one normal per corner (used on curved walls) */
  G.prototype.squad = function (a, b, c, d, na, nb, nc, nd) {
    var t = this.t;
    function p(v, n) { t.push(v[0],v[1],v[2],n[0],n[1],n[2]); }
    p(a,na); p(b,nb); p(c,nc); p(a,na); p(c,nc); p(d,nd);
  };
  G.prototype.seg = function (a, b) { this.e.push(a[0],a[1],a[2], b[0],b[1],b[2]); };
  G.prototype.done = function () {
    var r = 0, t = this.t, i, d;
    for (i = 0; i < t.length; i += 6) { d = t[i]*t[i] + t[i+1]*t[i+1] + t[i+2]*t[i+2]; if (d > r) r = d; }
    return { tri: new Float32Array(t), edge: new Float32Array(this.e), r: Math.sqrt(r) };
  };

  /* ear clipping for simple polygons (CCW or CW), returns index triples */
  function triangulate(pts) {
    var n = pts.length, idx = [], i, out = [], area = 0;
    for (i = 0; i < n; i++) { var p = pts[i], q = pts[(i+1)%n]; area += p[0]*q[1] - q[0]*p[1]; }
    for (i = 0; i < n; i++) idx.push(area > 0 ? i : n - 1 - i);
    function cr(a, b, c) { return (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]); }
    function inside(a, b, c, p) { return cr(a,b,p) >= 0 && cr(b,c,p) >= 0 && cr(c,a,p) >= 0; }
    var guard = 0;
    while (idx.length > 3 && guard++ < 5000) {
      var clipped = false;
      for (i = 0; i < idx.length; i++) {
        var i0 = idx[(i+idx.length-1)%idx.length], i1 = idx[i], i2 = idx[(i+1)%idx.length];
        var a = pts[i0], b = pts[i1], c = pts[i2];
        if (cr(a, b, c) <= 1e-12) continue;
        var ok = true;
        for (var k = 0; k < idx.length; k++) {
          var ik = idx[k];
          if (ik === i0 || ik === i1 || ik === i2) continue;
          if (inside(a, b, c, pts[ik])) { ok = false; break; }
        }
        if (ok) { out.push(i0, i1, i2); idx.splice(i, 1); clipped = true; break; }
      }
      if (!clipped) break;
    }
    if (idx.length === 3) out.push(idx[0], idx[1], idx[2]);
    return out;
  }

  var geo = {
    box: function (w, h, d) {
      var g = new G(), x = w/2, y = h/2, z = d/2;
      var p = [[-x,-y,-z],[x,-y,-z],[x,y,-z],[-x,y,-z],[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]];
      g.quad(p[4],p[5],p[6],p[7]); g.quad(p[1],p[0],p[3],p[2]);
      g.quad(p[5],p[1],p[2],p[6]); g.quad(p[0],p[4],p[7],p[3]);
      g.quad(p[7],p[6],p[2],p[3]); g.quad(p[0],p[1],p[5],p[4]);
      [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]].forEach(function (e) { g.seg(p[e[0]], p[e[1]]); });
      return g.done();
    },
    /* cylinder along Y, centred. r2 lets it taper (cone / frustum of revolution) */
    cyl: function (r, h, seg, r2) {
      var g = new G(), n = seg || 32, y = h/2, i; if (r2 == null) r2 = r;
      var slope = (r - r2) / h;
      for (i = 0; i < n; i++) {
        var a0 = i/n*TAU, a1 = (i+1)/n*TAU, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        var b0 = [r*c0,-y,r*s0], b1 = [r*c1,-y,r*s1], t0 = [r2*c0,y,r2*s0], t1 = [r2*c1,y,r2*s1];
        var n0 = V.norm([c0, slope, s0]), n1 = V.norm([c1, slope, s1]);
        g.squad(b0, t0, t1, b1, n0, n0, n1, n1);
        if (r2 > 0) g.face([0,y,0], t1, t0, [0,1,0]);
        if (r > 0) g.face([0,-y,0], b0, b1, [0,-1,0]);
        if (r2 > 0) g.seg(t0, t1);
        if (r > 0) g.seg(b0, b1);
      }
      return g.done();
    },
    /* flat ring / washer / tube along Y */
    ring: function (ro, ri, h, seg) {
      var g = new G(), n = seg || 40, y = h/2, i;
      for (i = 0; i < n; i++) {
        var a0 = i/n*TAU, a1 = (i+1)/n*TAU, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        var ob0 = [ro*c0,-y,ro*s0], ob1 = [ro*c1,-y,ro*s1], ot0 = [ro*c0,y,ro*s0], ot1 = [ro*c1,y,ro*s1];
        var ib0 = [ri*c0,-y,ri*s0], ib1 = [ri*c1,-y,ri*s1], it0 = [ri*c0,y,ri*s0], it1 = [ri*c1,y,ri*s1];
        g.squad(ob0, ot0, ot1, ob1, [c0,0,s0],[c0,0,s0],[c1,0,s1],[c1,0,s1]);
        g.squad(ib1, it1, it0, ib0, [-c1,0,-s1],[-c1,0,-s1],[-c0,0,-s0],[-c0,0,-s0]);
        g.quad(it0, it1, ot1, ot0, [0,1,0]);
        g.quad(ob0, ob1, ib1, ib0, [0,-1,0]);
        g.seg(ot0, ot1); g.seg(ob0, ob1); g.seg(it0, it1); g.seg(ib0, ib1);
      }
      return g.done();
    },
    /* extrude a 2D outline (XY) along Z, centred on z. `smooth` skips
       the side edges of near-collinear corners so curves read as curves */
    extrude: function (pts, depth, opt) {
      opt = opt || {};
      var g = new G(), z = depth/2, n = pts.length, i;
      var area = 0; for (i = 0; i < n; i++) { var p0 = pts[i], q0 = pts[(i+1)%n]; area += p0[0]*q0[1] - q0[0]*p0[1]; }
      var P = area > 0 ? pts : pts.slice().reverse();
      var tri = triangulate(P);
      for (i = 0; i < tri.length; i += 3) {
        var a = P[tri[i]], b = P[tri[i+1]], c = P[tri[i+2]];
        g.face([a[0],a[1],z],[b[0],b[1],z],[c[0],c[1],z],[0,0,1]);
        g.face([a[0],a[1],-z],[c[0],c[1],-z],[b[0],b[1],-z],[0,0,-1]);
      }
      for (i = 0; i < n; i++) {
        var p = P[i], q = P[(i+1)%n], prev = P[(i+n-1)%n];
        g.quad([p[0],p[1],-z],[q[0],q[1],-z],[q[0],q[1],z],[p[0],p[1],z]);
        g.seg([p[0],p[1],z],[q[0],q[1],z]); g.seg([p[0],p[1],-z],[q[0],q[1],-z]);
        var d1 = V.norm([p[0]-prev[0], p[1]-prev[1], 0]), d2 = V.norm([q[0]-p[0], q[1]-p[1], 0]);
        if (!opt.smooth || V.dot(d1, d2) < 0.9) g.seg([p[0],p[1],-z],[p[0],p[1],z]);
      }
      return g.done();
    },
    /* spur gear in the XY plane, axis Z. teeth N, pitch radius r, face width w */
    gear: function (o) {
      var N = o.teeth, r = o.r, w = o.w || 0.3, bore = o.bore == null ? r*0.22 : o.bore;
      var m = 2*r/N, ra = r + m*0.95, rf = r - m*1.15, g = new G(), z = w/2;
      var pts = [], i, pitch = TAU/N;
      for (i = 0; i < N; i++) {
        var c = i*pitch;
        // root-left, flank-left, tip-left, tip-right, flank-right, root-right
        pts.push([c - pitch*0.30, rf], [c - pitch*0.24, r - m*0.2], [c - pitch*0.115, ra], [c + pitch*0.115, ra], [c + pitch*0.24, r - m*0.2], [c + pitch*0.30, rf]);
      }
      var P = pts.map(function (a) { return [Math.cos(a[0])*a[1], Math.sin(a[0])*a[1]]; });
      var n = P.length;
      // faces: strip between bore circle and outline (same angular order)
      for (i = 0; i < n; i++) {
        var j = (i+1)%n, a0 = pts[i][0], a1 = pts[j][0] + (j === 0 ? TAU : 0);
        var h0 = [Math.cos(a0)*bore, Math.sin(a0)*bore], h1 = [Math.cos(a1)*bore, Math.sin(a1)*bore];
        g.quad([h0[0],h0[1],z],[P[i][0],P[i][1],z],[P[j][0],P[j][1],z],[h1[0],h1[1],z],[0,0,1]);
        g.quad([h1[0],h1[1],-z],[P[j][0],P[j][1],-z],[P[i][0],P[i][1],-z],[h0[0],h0[1],-z],[0,0,-1]);
        // outer wall
        g.quad([P[i][0],P[i][1],-z],[P[j][0],P[j][1],-z],[P[j][0],P[j][1],z],[P[i][0],P[i][1],z]);
        g.seg([P[i][0],P[i][1],z],[P[j][0],P[j][1],z]); g.seg([P[i][0],P[i][1],-z],[P[j][0],P[j][1],-z]);
        if (i % 6 === 2 || i % 6 === 3 || i % 6 === 0 || i % 6 === 5) g.seg([P[i][0],P[i][1],-z],[P[i][0],P[i][1],z]);
        // bore wall
        var nb0 = [-Math.cos(a0), -Math.sin(a0), 0], nb1 = [-Math.cos(a1), -Math.sin(a1), 0];
        if (bore > 0) g.squad([h1[0],h1[1],-z],[h0[0],h0[1],-z],[h0[0],h0[1],z],[h1[0],h1[1],z], nb1, nb0, nb0, nb1);
      }
      if (bore > 0) for (i = 0; i < 40; i++) {
        var b0 = i/40*TAU, b1 = (i+1)/40*TAU;
        g.seg([Math.cos(b0)*bore,Math.sin(b0)*bore,z],[Math.cos(b1)*bore,Math.sin(b1)*bore,z]);
        g.seg([Math.cos(b0)*bore,Math.sin(b0)*bore,-z],[Math.cos(b1)*bore,Math.sin(b1)*bore,-z]);
      }
      // a small index mark so rotation is readable
      var res = g.done(); res.teeth = N; res.pitchR = r; return res;
    },
    /* four-sided frustum along Y (hopper / funnel / pyramid) */
    frustum: function (wb, db, wt, dt, h) {
      var g = new G(), y = h/2;
      var b = [[-wb/2,-y,-db/2],[wb/2,-y,-db/2],[wb/2,-y,db/2],[-wb/2,-y,db/2]];
      var t = [[-wt/2,y,-dt/2],[wt/2,y,-dt/2],[wt/2,y,dt/2],[-wt/2,y,dt/2]];
      for (var i = 0; i < 4; i++) { var j = (i+1)%4; g.quad(b[j], b[i], t[i], t[j]); g.seg(b[i], b[j]); g.seg(t[i], t[j]); g.seg(b[i], t[i]); }
      g.quad(t[0], t[1], t[2], t[3]); g.quad(b[3], b[2], b[1], b[0]);
      return g.done();
    },
    sphere: function (r, seg) {
      var g = new G(), n = seg || 16, m = Math.max(6, n >> 1), i, j;
      function p(u, v) { var a = u*TAU, b = v*Math.PI; return [Math.sin(b)*Math.cos(a), Math.cos(b), Math.sin(b)*Math.sin(a)]; }
      for (i = 0; i < n; i++) for (j = 0; j < m; j++) {
        var a = p(i/n, j/m), b = p((i+1)/n, j/m), c = p((i+1)/n, (j+1)/m), d = p(i/n, (j+1)/m);
        g.squad(V.mul(a,r), V.mul(b,r), V.mul(c,r), V.mul(d,r), a, b, c, d);
      }
      return g.done();
    }
  };

  /* mesh phase: angle for a driven gear so its teeth interleave the driver's */
  function meshAngle(thetaDriver, nDriver, nDriven, dir) {
    dir = dir || 0; // direction (radians) from driver centre to driven centre
    return dir + Math.PI - Math.PI / nDriven - (thetaDriver - dir) * nDriver / nDriven;
  }

  /* ---------------- shaders ---------------- */
  var VS_SOLID = 'attribute vec3 aP;attribute vec3 aN;uniform mat4 uVP;uniform mat4 uM;uniform mat3 uN;varying vec3 vN;varying vec3 vW;void main(){vec4 w=uM*vec4(aP,1.0);vW=w.xyz;vN=normalize(uN*aN);gl_Position=uVP*w;}';
  var FS_SOLID = 'precision mediump float;varying vec3 vN;varying vec3 vW;uniform vec3 uC;uniform vec3 uGlow;uniform vec3 uBg;uniform vec3 uEye;uniform float uA;uniform float uFog0;uniform float uFog1;uniform float uDark;' +
    'void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 l1=normalize(vec3(0.45,0.85,0.55));vec3 l2=normalize(vec3(-0.6,0.25,-0.5));' +
    'float d=max(dot(n,l1),0.0);float d2=max(dot(n,l2),0.0);float up=n.y*0.5+0.5;' +
    'float k=mix(0.56,0.74,up)+d*0.36+d2*0.10;' +
    'vec3 v=normalize(uEye-vW);float rim=pow(1.0-max(dot(n,v),0.0),3.0);' +
    'vec3 c=uC*k;c=mix(c,vec3(1.0),rim*mix(0.10,0.05,uDark));c+=uGlow;' +
    'float dist=length(uEye-vW);float f=clamp((dist-uFog0)/(uFog1-uFog0),0.0,1.0);c=mix(c,uBg,f*0.72);gl_FragColor=vec4(c,uA);}';
  var VS_LINE = 'attribute vec3 aA;attribute vec3 aB;attribute vec2 aS;uniform mat4 uVP;uniform mat4 uM;uniform vec2 uRes;uniform float uW;varying float vD;' +
    'void main(){vec4 a=uVP*uM*vec4(aA,1.0);vec4 b=uVP*uM*vec4(aB,1.0);vec4 p=mix(a,b,aS.y);' +
    'vec2 sa=a.xy/max(a.w,0.0001)*uRes;vec2 sb=b.xy/max(b.w,0.0001)*uRes;vec2 dir=sb-sa;float l=length(dir);dir=l>0.0001?dir/l:vec2(1.0,0.0);' +
    'vec2 nrm=vec2(-dir.y,dir.x);p.xy+=nrm*aS.x*uW/uRes*p.w;p.z-=0.00035*p.w;vD=p.w;gl_Position=p;}';
  var FS_LINE = 'precision mediump float;uniform vec3 uC;uniform vec3 uBg;uniform float uA;uniform float uFog0;uniform float uFog1;varying float vD;' +
    'void main(){float f=clamp((vD-uFog0)/(uFog1-uFog0),0.0,1.0);gl_FragColor=vec4(mix(uC,uBg,f*0.8),uA*(1.0-f*0.55));}';
  var VS_BLOB = 'attribute vec2 aQ;uniform mat4 uVP;uniform vec3 uP;uniform float uR;varying vec2 vQ;void main(){vQ=aQ;gl_Position=uVP*vec4(uP.x+aQ.x*uR,uP.y,uP.z+aQ.y*uR,1.0);}';
  var FS_BLOB = 'precision mediump float;varying vec2 vQ;uniform vec3 uC;uniform float uA;void main(){float d=length(vQ);float a=smoothstep(1.0,0.15,d);gl_FragColor=vec4(uC,a*a*uA);}';
  var FS_PICK = 'precision mediump float;uniform vec3 uC;void main(){gl_FragColor=vec4(uC,1.0);}';

  function prog(gl, vs, fs) {
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
    var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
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
    var bg = v('--surface', dark ? [0.067,0.122,0.2] : [1,0.996,0.98]);
    var pal = {
      dark: dark,
      bg: bg,
      accent: v('--accent-fill', [0.09,0.24,0.41]),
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
    pal.steel = dark ? mix(pal.surface2, [0.75,0.82,0.9], 0.38) : mix(pal.surface2, [1,1,1], 0.25);
    pal.steelDark = dark ? mix(pal.surface2, [0,0,0], 0.1) : mix(pal.surface2, pal.accent, 0.22);
    pal.navy = dark ? mix(pal.accent, [1,1,1], 0.12) : pal.accent;
    pal.brass = dark ? mix(pal.gold, [0,0,0], 0.12) : mix(pal.gold, [1,1,1], 0.08);
    pal.paper = dark ? mix(bg, [1,1,1], 0.82) : [1,0.995,0.97];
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

    var P = { solid: prog(gl, VS_SOLID, FS_SOLID), line: prog(gl, VS_LINE, FS_LINE), blob: prog(gl, VS_BLOB, FS_BLOB), pick: prog(gl, VS_SOLID, FS_PICK) };
    var blobBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, blobBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, 1,1, -1,-1, 1,1, -1,1]), gl.STATIC_DRAW);

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var cam = { target: [0,0,0], dist: 12, yaw: 0.6, pitch: 0.42, fov: 0.6, minDist: 4, maxDist: 60, minPitch: 0.05, maxPitch: 1.45 };
    if (opt.camera) for (var k in opt.camera) cam[k] = opt.camera[k];
    var goal = { yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist, target: cam.target.slice() };

    var view = {
      host: host, canvas: canvas, gl: gl, cam: cam, goal: goal, nodes: [], lineSets: [], labels: [], reduce: reduce,
      pal: readPalette(host), t: 0, autoRotate: opt.autoRotate == null ? 0.05 : opt.autoRotate,
      fog: opt.fog || [18, 46], grid: opt.grid === false ? null : (opt.grid || { size: 26, step: 1, y: 0 }),
      _frameFns: [], _ev: { pick: [], hover: [] }, _awake: 0, _visible: false, _raf: 0, _w: 0, _h: 0, _dpr: 1, _hover: null
    };

    var geoCache = new WeakMap();
    function upload(g) {
      var c = geoCache.get(g);
      if (c) return c;
      c = { n: g.tri.length / 6, en: 0 };
      c.tri = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, c.tri); gl.bufferData(gl.ARRAY_BUFFER, g.tri, gl.STATIC_DRAW);
      if (g.edge && g.edge.length) { c.edge = lineBuffer(g.edge); c.en = c.edge.n; }
      geoCache.set(g, c);
      return c;
    }
    /* expand segments into screen-space quads: per vertex aA, aB, aS(side, end) */
    function lineBuffer(seg) {
      var n = seg.length / 6, out = new Float32Array(n * 6 * 8), o = 0, i;
      var corners = [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]];
      for (i = 0; i < n; i++) {
        for (var c = 0; c < 6; c++) {
          out[o++] = seg[i*6]; out[o++] = seg[i*6+1]; out[o++] = seg[i*6+2];
          out[o++] = seg[i*6+3]; out[o++] = seg[i*6+4]; out[o++] = seg[i*6+5];
          out[o++] = corners[c][0]; out[o++] = corners[c][1];
        }
      }
      var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, out, gl.DYNAMIC_DRAW);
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
      this.edgeW = o.edgeW || 1.15;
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
        if (ls.buf) gl.deleteBuffer(ls.buf);
        var b = lineBuffer(arr); ls.buf = b.buf; ls.n = b.n; view.frame();
      };
      ls.update(seg);
      view.lineSets.push(ls);
      return ls;
    };
    view.label = function (anchor, html, o) {
      o = o || {};
      var el = document.createElement(o.tag || 'div');
      el.className = 's3d-label ' + (o.cls || '');
      el.innerHTML = html;
      labelLayer.appendChild(el);
      var L = { el: el, node: Array.isArray(anchor) ? null : anchor, at: Array.isArray(anchor) ? anchor : (o.at || [0,0,0]), dx: (o.offset || [0,0])[0], dy: (o.offset || [0,0])[1], visible: true };
      L.show = function (on) { L.visible = on; el.classList.toggle('is-off', !on); view.frame(); };
      view.labels.push(L);
      view.frame();
      return L;
    };
    view.onFrame = function (fn) { view._frameFns.push(fn); };
    view.on = function (ev, fn) { (view._ev[ev] = view._ev[ev] || []).push(fn); };
    view.frame = function () { if (!view._raf && view._visible) view._raf = requestAnimationFrame(tick); };
    view.kick = function (sec) { view._awake = Math.max(view._awake, view.t + (sec || 1)); view.frame(); };
    view.setCamera = function (c, instant) {
      for (var k2 in c) goal[k2] = Array.isArray(c[k2]) ? c[k2].slice() : c[k2];
      if (instant || reduce) { cam.yaw = goal.yaw; cam.pitch = goal.pitch; cam.dist = goal.dist; cam.target = goal.target.slice(); }
      view.kick(1.6);
    };
    view.project = function (p) {
      var c = M.pt4(view._vp, p), w = c[3] || 1e-6;
      return { x: (c[0]/w*0.5+0.5) * view._cssW, y: (1 - (c[1]/w*0.5+0.5)) * view._cssH, behind: c[3] <= 0.01, depth: c[3] };
    };

    /* ---------- sizing ---------- */
    function resize() {
      var r = host.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
      view._cssW = r.width; view._cssH = r.height;
      if (w !== view._w || h !== view._h || dpr !== view._dpr) {
        view._w = w; view._h = h; view._dpr = dpr; canvas.width = w; canvas.height = h; pickDirty = true;
      }
      view.frame();
    }
    if (window.ResizeObserver) new ResizeObserver(resize).observe(host); else window.addEventListener('resize', resize);

    /* ---------- theme ---------- */
    function retheme() { view.pal = readPalette(host); view.frame(); }
    new MutationObserver(retheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    /* ---------- visibility ---------- */
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (es) {
        view._visible = es[es.length - 1].isIntersecting;
        if (view._visible) { resize(); view.kick(0.6); }
      }, { rootMargin: '120px' }).observe(host);
    } else { view._visible = true; }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) view.frame(); });

    /* ---------- pointer: orbit, hover, pick ---------- */
    var drag = null, vel = [0, 0], pickDirty = true, pickFb = null, pickTex = null, pickRb = null, pickW = 0, pickH = 0;
    canvas.style.touchAction = 'pan-y';
    canvas.addEventListener('pointerdown', function (e) {
      drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, id: e.pointerId };
      try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
      vel = [0, 0]; host.classList.add('is-drag');
    });
    canvas.addEventListener('pointermove', function (e) {
      if (drag && drag.id === e.pointerId) {
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        drag.x = e.clientX; drag.y = e.clientY;
        if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 5) drag.moved = true;
        if (opt.orbit !== false) {
          goal.yaw -= dx * 0.0085; goal.pitch = Math.min(cam.maxPitch, Math.max(cam.minPitch, goal.pitch + dy * 0.006));
          vel = [-dx * 0.0085, dy * 0.006];
        }
        view._userMoved = true;
        view.kick(1.2);
      } else if (e.pointerType !== 'touch') {
        hoverAt(e);
      }
    });
    function endDrag(e) {
      if (!drag) return;
      var wasClick = !drag.moved;
      drag = null; host.classList.remove('is-drag');
      if (wasClick) { var n = pickAt(e); if (n) fire('pick', n, e); else fire('pick', null, e); }
      view.kick(1.5);
    }
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', function () { drag = null; host.classList.remove('is-drag'); });
    canvas.addEventListener('pointerleave', function () { if (view._hover) { view._hover = null; fire('hover', null); canvas.style.cursor = ''; } });
    canvas.addEventListener('wheel', function (e) {
      if (!(e.ctrlKey || e.metaKey)) return;       // plain wheel keeps scrolling the page
      e.preventDefault();
      goal.dist = Math.min(cam.maxDist, Math.max(cam.minDist, goal.dist * (1 + e.deltaY * 0.0015)));
      view.kick(1);
    }, { passive: false });
    function fire(ev, n, e) { (view._ev[ev] || []).forEach(function (fn) { fn(n, e); }); }
    function hoverAt(e) {
      var n = pickAt(e);
      if (n !== view._hover) { view._hover = n; canvas.style.cursor = n ? 'pointer' : ''; fire('hover', n, e); view.frame(); }
    }
    function pickAt(e) {
      var r = canvas.getBoundingClientRect();
      var x = Math.round((e.clientX - r.left) * view._dpr), y = Math.round((r.bottom - e.clientY) * view._dpr);
      renderPick();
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
      if (!view._visible || document.hidden) return;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
      view.t += dt;
      var moving = false, i;
      for (i = 0; i < view._frameFns.length; i++) if (view._frameFns[i](dt, view.t) === true) moving = true;

      // camera easing + inertia + idle drift
      if (!drag) {
        if (Math.abs(vel[0]) > 0.00005 || Math.abs(vel[1]) > 0.00005) {
          goal.yaw += vel[0]; goal.pitch = Math.min(cam.maxPitch, Math.max(cam.minPitch, goal.pitch + vel[1]));
          vel[0] *= 0.92; vel[1] *= 0.92; moving = true;
        } else if (view.autoRotate && !reduce && !view._userMoved) { goal.yaw += view.autoRotate * dt; moving = true; }
      }
      var e = reduce ? 1 : 1 - Math.pow(0.0015, dt);
      var before = cam.yaw + cam.pitch + cam.dist + cam.target[0] + cam.target[1] + cam.target[2];
      cam.yaw += (goal.yaw - cam.yaw) * e; cam.pitch += (goal.pitch - cam.pitch) * e; cam.dist += (goal.dist - cam.dist) * e;
      cam.target = V.lerp(cam.target, goal.target, e);
      if (Math.abs(cam.yaw + cam.pitch + cam.dist + cam.target[0] + cam.target[1] + cam.target[2] - before) > 0.00008) moving = true;

      // glow / dim easing
      var ge = reduce ? 1 : 1 - Math.pow(0.0008, dt);
      for (i = 0; i < view.nodes.length; i++) {
        var nd = view.nodes[i];
        if (Math.abs(nd.glowTo - nd.glow) > 0.002) { nd.glow += (nd.glowTo - nd.glow) * ge; moving = true; } else nd.glow = nd.glowTo;
        if (Math.abs(nd.dimTo - nd.dim) > 0.002) { nd.dim += (nd.dimTo - nd.dim) * ge; moving = true; } else nd.dim = nd.dimTo;
      }
      draw();
      // a frame function may have called view.frame() already: never schedule twice
      if (moving || view.t < view._awake) { if (!view._raf) view._raf = requestAnimationFrame(tick); } else if (!view._raf) last = 0;
    }

    function draw() {
      var pal = view.pal, w = view._w, h = view._h;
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
      gl.uniform1f(s.u.uFog0, view.fog[0]); gl.uniform1f(s.u.uFog1, view.fog[1]);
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
      gl.uniform1f(l.u.uFog0, view.fog[0]); gl.uniform1f(l.u.uFog1, view.fog[1]);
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
        gl.uniform1f(l.u.uA, n.alpha * (1 - n.dim * 0.72) * (pal.dark ? 0.85 : 0.9));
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

      // labels (widths are read once per canvas width, before any write, so this does not force layout every frame)
      for (i = 0; i < view.labels.length; i++) { var L0 = view.labels[i]; if (L0.visible && L0._wk !== view._cssW) { L0._w = L0.el.offsetWidth; L0._h = L0.el.offsetHeight; if (L0._w) L0._wk = view._cssW; } }
      for (i = 0; i < view.labels.length; i++) {
        var L = view.labels[i];
        if (!L.visible) continue;
        if (L.node && L.node._vis === false) { L.el.style.opacity = 0; continue; }
        var wpos = L.node ? M.pt(L.node.world, L.at) : L.at;
        var sp = view.project(wpos);
        var off = sp.behind || sp.x < -40 || sp.y < -40 || sp.x > view._cssW + 40 || sp.y > view._cssH + 40;
        L.el.style.opacity = off ? 0 : (L.node ? 1 - L.node.dim * 0.75 : 1);
        var lx = sp.x + L.dx, hw = (L._w || 0) / 2 + 4;
        var ly = sp.y + L.dy, lh = L._h || 0;
        if (sp.x < 0 || sp.y < 0 || sp.x > view._cssW || sp.y > view._cssH) lh = 0, hw = view._cssW;   /* anchor outside: no clamping */
        if (!off && L._w && view._cssW > hw * 2) lx = Math.max(hw, Math.min(view._cssW - hw, lx));   /* keep the whole label inside the figure */
        if (!off && lh && view._cssH > lh + 8) ly = Math.max(lh + 4, Math.min(view._cssH - 4, ly));
        L.el.style.transform = 'translate3d(' + lx.toFixed(1) + 'px,' + ly.toFixed(1) + 'px,0) translate(-50%,-100%)';
        L.el.style.zIndex = String(1000 - Math.round(sp.depth * 10));
      }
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
      gl.uniform1f(l.u.uA, pal.dark ? 0.5 : 0.62);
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

    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); host.classList.add('s3d-nogl'); });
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
