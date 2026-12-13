/* Shared pure math and mesh generation. Safe without a document or WebGL. */
(function () {
  'use strict';
  if (window.SAPGeometry) return;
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

  window.SAPGeometry = { M, V, geo, TAU };
})();
