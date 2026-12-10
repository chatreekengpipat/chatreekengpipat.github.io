/* ========================================================================
   Cosmos · fx-cosmos.js  (home page only)

   One WebGL2 canvas behind the home page. No library.

   Sky: a deep-space plate rendered once per size: the Milky Way band with
   star clouds and dark dust lanes, an emission and a reflection nebula,
   a few distant galaxies and a planet at the far end of the page. On top of it, a few
   thousand resolved stars with real colour temperatures in three parallax
   depths; the brightest carry diffraction spikes. The sky drifts slowly
   as the page scrolls.

   Meteors: a shower with one radiant, so every streak points back to the
   same spot in the sky. Few at a time, each born and burnt out inside the
   frame: a hot green-white head, a sodium-orange tail, an occasional
   terminal flare and an oxygen-green train that lingers and drifts. No
   particle spray.

   Machines: the page is read in six chapters, and each chapter has its own
   spacecraft that is built while it is read: blueprint lines first, then
   parts that print in and slide home from an exploded view, then power
   (lights, arrays, engines). Launch vehicle, orbital station, rover,
   space telescope, interstellar ship and a deep-space relay probe. A small
   spec plate names the craft and the stage being built.

   Light theme: the same sky as an astronomical negative (ink on white)
   and the craft as a studio render with drafted edges.

   Contract: decorative, aria-hidden, no input capture, no layout shift.
   Content columns dim the craft behind text. Reduced motion: still sky,
   no meteors, craft shown finished. Pauses in hidden tabs. Off in forced
   colours / more contrast, with <html data-fx-off> or localStorage fx=off.
   window.FxCosmos = { off, on, stats }.
   ======================================================================== */
(function () {
  'use strict';
  var w = window, d = document, root = d.documentElement;
  if (w.FxCosmos || root.hasAttribute('data-fx-off')) return;
  try { if (localStorage.getItem('fx') === 'off') return; } catch (e) {}

  var PI = Math.PI, TAU = PI * 2;
  function media(q) { return w.matchMedia ? w.matchMedia(q) : null; }
  var mqReduce = media('(prefers-reduced-motion: reduce)');
  var mqPlain = media('(forced-colors: active), (prefers-contrast: more)');
  var mqFine = media('(hover: hover) and (pointer: fine)');
  if (mqPlain && mqPlain.matches) return;
  function reduced() { return !!(mqReduce && mqReduce.matches); }

  var api = { destroy: null, stats: null, spawn: null, removed: false };
  w.FxCosmos = {
    off: function () {
      try { localStorage.setItem('fx', 'off'); } catch (e) {}
      api.removed = true;
      if (api.destroy) api.destroy();
    },
    on: function () { try { localStorage.removeItem('fx'); } catch (e) {} w.location.reload(); },
    stats: function () { return api.stats ? api.stats() : { started: false }; },
    spawn: function (big) { if (api.spawn) api.spawn(!!big); }
  };

  /* ---- small maths ---------------------------------------------------- */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function sstep(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function easeOut(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function easeInOut(t) { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function rng(seed) {
    var a = seed | 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* column-major 4x4 */
  var M4 = {
    id: function () { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
    mul: function (a, b) {
      var o = new Array(16);
      for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) {
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
      return o;
    },
    /* perspective with a lens shift: (sx, sy) move the image in NDC units */
    persp: function (fovy, asp, n, f, sx, sy) {
      var t = 1 / Math.tan(fovy / 2), nf = 1 / (n - f);
      return [t / asp, 0, 0, 0, 0, t, 0, 0, -(sx || 0), -(sy || 0), (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0];
    },
    T: function (x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; },
    S: function (x, y, z) { if (y === undefined) { y = x; z = x; } return [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]; },
    RX: function (a) { var c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
    RY: function (a) { var c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
    RZ: function (a) { var c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
    /* rotation about an arbitrary unit axis */
    RA: function (x, y, z, a) {
      var l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
      var c = Math.cos(a), s = Math.sin(a), t = 1 - c;
      return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, 0,
              t * x * y - s * z, t * y * y + c, t * y * z + s * x, 0,
              t * x * z + s * y, t * y * z - s * x, t * z * z + c, 0, 0, 0, 0, 1];
    },
    chain: function () { var m = arguments[0]; for (var i = 1; i < arguments.length; i++) m = M4.mul(m, arguments[i]); return m; },
    pt: function (m, x, y, z) {
      return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
    },
    dir: function (m, x, y, z) {
      var v = [m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z];
      var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l];
    },
    look: function (e, c, u) {
      var zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2], zl = Math.hypot(zx, zy, zz); zx /= zl; zy /= zl; zz /= zl;
      var xx = u[1] * zz - u[2] * zy, xy = u[2] * zx - u[0] * zz, xz = u[0] * zy - u[1] * zx, xl = Math.hypot(xx, xy, xz); xx /= xl; xy /= xl; xz /= xl;
      var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      return [xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
        -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1];
    }
  };
  function project(vp, p, vw, vh) {
    var x = vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12];
    var y = vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13];
    var ww = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15];
    if (ww <= 0.0001) return null;
    return [(x / ww * 0.5 + 0.5) * vw, (1 - (y / ww * 0.5 + 0.5)) * vh];
  }

  /* ---- GL helpers ----------------------------------------------------- */
  function compile(gl, type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      var log = gl.getShaderInfoLog(s); gl.deleteShader(s);
      throw new Error('shader: ' + log);
    }
    return s;
  }
  function program(gl, vs, fs, attrs) {
    var p = gl.createProgram();
    var a = compile(gl, gl.VERTEX_SHADER, '#version 300 es\nprecision highp float;\n' + vs);
    var b = compile(gl, gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;\n' + fs);
    gl.attachShader(p, a); gl.attachShader(p, b);
    if (attrs) for (var i = 0; i < attrs.length; i++) gl.bindAttribLocation(p, i, attrs[i]);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
    gl.deleteShader(a); gl.deleteShader(b);
    var cache = {};
    return {
      p: p,
      u: function (name) { if (!(name in cache)) cache[name] = gl.getUniformLocation(p, name); return cache[name]; }
    };
  }

  /* ==== shaders ========================================================= */
  var GLSL_COMMON = [
    'float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }',
    'float h31(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }',
    'float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);',
    '  return mix(mix(h21(i),h21(i+vec2(1,0)),u.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),u.x), u.y); }',
    'float vnoise3(vec3 p){ vec3 i=floor(p), f=fract(p); vec3 u=f*f*(3.-2.*f);',
    '  float a=mix(mix(h31(i),h31(i+vec3(1,0,0)),u.x), mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),u.x), u.y);',
    '  float b=mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),u.x), mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),u.x), u.y);',
    '  return mix(a,b,u.z); }',
    'float fbm(vec2 p){ float a=.5, s=0.; mat2 r=mat2(.8,-.6,.6,.8); for(int i=0;i<6;i++){ s+=a*vnoise(p); p=r*p*2.03+11.7; a*=.5; } return s; }',
    'float ridged(vec2 p){ float a=.5, s=0.; mat2 r=mat2(.8,-.6,.6,.8); for(int i=0;i<5;i++){ float n=1.-abs(vnoise(p)*2.-1.); s+=a*n*n; p=r*p*2.1+3.1; a*=.5; } return s; }',
    /* light theme: emission becomes ink on white, keeping a hint of the hue */
    'uniform float uLight;',
    'vec4 inkOf(vec3 e, float k){ float l=max(max(e.r,e.g),e.b); vec3 hue=e/max(l,1e-4);',
    '  vec3 c=mix(vec3(.055,.08,.13), hue*.30, .38); float a=clamp(l*k,0.,1.); return vec4(c*a,a); }',
    'vec4 outEmit(vec3 e, float k){ return uLight>.5 ? inkOf(e,k) : vec4(e,1.); }'
  ].join('\n');

  var VS_FULL = 'out vec2 vQ; void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2), float(gl_VertexID&2)); vQ=p; gl_Position=vec4(p*2.-1.,0.,1.); }';

  /* ---- sky plate: rendered once per size into a texture ---------------- */
  var FS_SKYGEN = GLSL_COMMON + [
    'in vec2 vQ; out vec4 o;',
    'uniform vec2 uSize; uniform float uScale, uVW, uVH, uH, uSeed;',
    'vec3 galaxy(vec2 q, vec2 c, float size, float ang, float incl, float seed){',
    '  vec2 r=q-c; r=mat2(cos(ang),-sin(ang),sin(ang),cos(ang))*r; r.y/=incl; r/=size;',
    '  float R=length(r); if(R>3.) return vec3(0);',
    '  float th=atan(r.y,r.x), lr=log(R+.06)*2.7;',
    '  float arms=pow(.5+.5*cos(2.*(th-lr)+seed),3.);',
    '  float lane=smoothstep(.62,.95,.5+.5*cos(2.*(th-lr)+seed+.75))*exp(-R*1.6);',
    '  float n=fbm(r*7.+seed*3.);',
    '  float disk=exp(-R*2.9), bulge=exp(-R*R*30.);',
    '  float I=disk*(.22+1.1*arms*n)*(1.-.7*lane)+bulge*1.5;',
    '  vec3 col=mix(vec3(.62,.74,1.), vec3(1.,.84,.62), clamp(exp(-R*3.2)*1.6,0.,1.));',
    '  col+=vec3(1.,.35,.5)*arms*smoothstep(.6,.9,n)*disk*.9;',
    '  return col*I; }',
    'void main(){',
    '  vec2 P=gl_FragCoord.xy/uScale;',  /* sky px, y down: texture row 0 is the top of the sky */
    '  vec2 q=P/uVH; float A=uVW/uVH, Hq=uH/uVH;',
    '  vec3 col=vec3(0); float cover=0.;',
    /* Milky Way: a band from the lower left to the upper right of the first screen */
    '  vec2 p0=vec2(.30*A,1.14), p1=vec2(1.12*A,-.08); vec2 dr=normalize(p1-p0), nr=vec2(-dr.y,dr.x);',
    '  float s=dot(q-p0,dr), dist=dot(q-p0,nr);',
    '  float hw=.25*(.75+.5*fbm(vec2(s*1.3,4.)+uSeed));',
    '  float dens=exp(-pow(dist/hw,2.)*1.5);',
    '  vec2 bp=vec2(s*2.4, dist*5.2)+uSeed;',
    '  float clouds=pow(fbm(bp*1.25+3.),1.7)*1.9;',
    '  float lanes=ridged(bp*vec2(.85,1.5)+7.);',
    '  float dust=smoothstep(.42,.80,lanes)*exp(-pow((dist-.035*sin(s*3.1))/(hw*.5),2.));',
    '  float sB=length(p1-p0)*.20; float bulge=exp(-pow((s-sB)/.40,2.)-pow(dist/(hw*.85),2.));',
    '  float mw=dens*(.16+clouds)*(1.-.88*dust);',
    '  vec3 mwc=mix(vec3(.60,.70,1.), vec3(1.,.80,.58), clamp(bulge*1.2+.25*fbm(bp*2.),0.,1.));',
    '  col+=mwc*mw*(.21+bulge*.24);',
    '  float knots=smoothstep(.72,.9,fbm(bp*3.3+19.))*dens*(1.-dust);',
    '  col+=vec3(1.,.32,.42)*knots*.10;',
    /* unresolved stars: granular light, densest inside the band */
    '  float g=h21(floor(gl_FragCoord.xy)+uSeed); float g2=h21(floor(gl_FragCoord.xy)*1.7+3.1);',
    '  col+=vec3(.85,.9,1.)*step(.993-dens*.05*(1.-dust),g)*g2*(.03+dens*.22);',
    /* emission nebula, a third of the way down the page */
    '  vec2 c1=vec2(.80*A, Hq*.40); vec2 r1=q-c1; float R1=length(r1*vec2(1.,1.25));',
    '  if(R1<1.1){',
    '    vec2 wq=r1*2.8+vec2(fbm(r1*3.+1.),fbm(r1*3.+7.))*1.3;',
    '    float n=fbm(wq*1.25); float shape=smoothstep(.85,.0,R1);',
    '    float neb=pow(n,2.6)*shape*2.2;',
    '    float glob=smoothstep(.56,.74,fbm(wq*2.2+3.))*shape;',
    '    vec3 nc=mix(vec3(.95,.26,.36), vec3(.30,.78,.82), smoothstep(.45,0.,R1)*smoothstep(.45,.7,n));',
    '    col=col*(1.-.65*glob)+nc*neb*.42*(1.-.75*glob);',
    '  }',
    /* reflection nebula, blue, deeper down */
    '  vec2 c2=vec2(.16*A, Hq*.70); vec2 r2=q-c2; float R2=length(r2*vec2(1.2,1.));',
    '  if(R2<1.){',
    '    vec2 wq=r2*3.4+vec2(fbm(r2*2.6+5.),fbm(r2*2.6+9.))*1.5;',
    '    float n=fbm(wq); float sh=smoothstep(.8,0.,R2);',
    '    col+=vec3(.42,.58,1.)*pow(n,2.8)*sh*.85;',
    '    col*=1.-.55*smoothstep(.6,.78,fbm(wq*2.6+1.))*sh;',
    '  }',
    /* distant galaxies */
    '  col+=galaxy(q, vec2(.13*A,.27), .055, -.62, .30, 1.3)*.55;',
    '  col+=galaxy(q, vec2(.90*A,Hq*.56), .035, .4, .78, 4.1)*.45;',
    '  col+=galaxy(q, vec2(.55*A,Hq*.83), .018, 1.1, .45, 2.2)*.35;',
    '  for(int i=0;i<9;i++){ float fi=float(i); vec2 c=vec2(h21(vec2(fi,uSeed))*A, h21(vec2(fi*3.,uSeed+1.))*Hq);',
    '    vec2 r=(q-c); float an=fi*1.7; r=mat2(cos(an),-sin(an),sin(an),cos(an))*r; r.y/=.45;',
    '    col+=vec3(1.,.9,.78)*exp(-dot(r,r)/.000012)*.35; }',
    /* a planet rises at the very end of the page */
    '  vec2 pc=vec2(.30*A, Hq+.80); float pR=.98; vec2 pr=(q-pc)/pR; float rr=dot(pr,pr);',
    '  vec3 L=normalize(vec3(.78,.42,-.30));',
    '  if(rr<1.){',
    '    vec3 n=vec3(pr.x,-pr.y,sqrt(1.-rr));',
    '    float lat=asin(n.y), lon=atan(n.x,n.z);',
    '    float land=smoothstep(.52,.6,fbm(vec2(lon*2.,lat*3.)+uSeed));',
    '    float cl=smoothstep(.45,.85,fbm(vec2(lon*3.5+lat,lat*7.)+9.));',
    '    vec3 surf=mix(vec3(.02,.07,.17), vec3(.16,.14,.10), land);',
    '    surf=mix(surf, vec3(.85), cl*.8);',
    '    float dl=dot(n,L); float lit=smoothstep(-.06,.25,dl);',
    '    float rim=pow(1.-n.z,2.6);',
    '    col=surf*lit*.72 + vec3(.30,.55,1.)*rim*smoothstep(-.2,.35,dl)*.75;',
    '    col+=vec3(1.,.72,.42)*smoothstep(.06,-.04,abs(dl-.02))*.06*(1.-cl);',
    '    cover=1.;',
    '  } else {',
    '    float rd=sqrt(rr)-1.; vec3 n=normalize(vec3(pr.x,-pr.y,0.));',
    '    float side=smoothstep(-.35,.45,dot(n,L));',
    '    col+=vec3(.35,.60,1.)*exp(-rd*20.)*side*.55 + vec3(.25,.45,1.)*exp(-rd*5.)*side*.06;',
    '  }',
    '  o=vec4(col, cover);',
    '}'
  ].join('\n');

  var FS_SKY = GLSL_COMMON + [
    'in vec2 vQ; out vec4 o;',
    'uniform sampler2D uTex; uniform vec2 uRes; uniform float uDpr, uVW, uH, uOff, uGain;',
    'void main(){',
    '  vec2 P=vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y)/uDpr;',
    '  vec4 t=texture(uTex, vec2(P.x/uVW, (P.y+uOff)/uH));',
    '  vec3 e=t.rgb*uGain;',
    '  o=uLight>.5 ? inkOf(e*mix(.48,.16,t.a),1.) : vec4(e,1.);',
    '}'
  ].join('\n');

  /* ---- resolved stars ---------------------------------------------------- */
  var VS_STAR = [
    'in vec2 aPos; in vec4 aProp; in vec3 aCol;',      /* aProp: size, magnitude, seed, parallax */
    'uniform vec2 uView; uniform float uScroll, uTime, uDpr, uWrap, uSkyOff, uH, uMotion; uniform vec2 uPtr;',
    'uniform sampler2D uSky;',
    'out vec3 vCol; out float vMag; out float vSpike; out float vSize; out float vCore;',
    'void main(){',
    '  float k=aProp.w;',
    '  float y=mod(aPos.y-uScroll*k, uWrap)-30.;',
    '  vec2 p=vec2(aPos.x+uPtr.x*k*90., y+uPtr.y*k*90.);',
    '  float tw=1.+uMotion*.28*sin(uTime*(.9+aProp.z*2.3)+aProp.z*61.)*step(.30,aProp.y);',
    '  float occl=texture(uSky, vec2(p.x/uView.x, (p.y+uSkyOff)/uH)).a;',
    '  vMag=aProp.y*tw*(1.-occl);',
    '  vCol=aCol; vCore=aProp.x;',
    '  vSpike=step(2.35,aProp.x);',
    '  float ps=aProp.x*(vSpike>.5?10.:3.4)+1.;',
    '  vSize=ps; gl_PointSize=ps*uDpr;',
    '  gl_Position=vec4(p.x/uView.x*2.-1., 1.-p.y/uView.y*2., 0., 1.);',
    '}'
  ].join('\n');
  var FS_STAR = GLSL_COMMON + [
    'in vec3 vCol; in float vMag; in float vSpike; in float vSize; in float vCore; out vec4 o;',
    'void main(){',
    '  vec2 c=(gl_PointCoord*2.-1.)*vSize*.5;',  /* css px from centre */
    '  float rp=length(c);',
    '  float core=exp(-rp*rp/(.30*vCore*vCore+.06));',
    '  float halo=exp(-rp/(vCore*1.25+.35))*.22;',
    '  float sp=0.;',
    '  if(vSpike>.5){ vec2 a=abs(c); float L=vSize*.24;',
    '    sp=(exp(-a.y*1.7)*exp(-a.x/L)+exp(-a.x*1.7)*exp(-a.y/L))*.55;',
    '    vec2 b=abs(mat2(.7071,-.7071,.7071,.7071)*c); sp+=(exp(-b.y*2.2)*exp(-b.x/(L*.45))+exp(-b.x*2.2)*exp(-b.y/(L*.45)))*.12; }',
    '  float I=(core+halo+sp)*vMag;',
    '  if(I<.004) discard;',
    '  if(uLight>.5) I=(core*.9+halo*.6+sp*.45)*vMag;',
    '  vec3 col=mix(vCol, vec3(1.), clamp(core*.55,0.,1.))*I;',
    '  o=outEmit(col, uLight>.5?.95:1.5);',
    '}'
  ].join('\n');

  /* ---- meteors: one quad each, the streak is solved per pixel ------------ */
  var VS_QUAD = 'in vec2 aC; uniform vec4 uRect; uniform vec2 uView; void main(){ vec2 p=mix(uRect.xy,uRect.zw,aC); gl_Position=vec4(p.x/uView.x*2.-1., 1.-p.y/uView.y*2., 0., 1.); }';
  var FS_METEOR = GLSL_COMMON + [
    'out vec4 o;',
    'uniform vec2 uRes; uniform float uDpr;',
    'uniform vec2 uHead, uDir; uniform float uTrav, uTail, uWidth, uI, uHeadR, uSpeed, uDead, uPersist, uTrain, uTime, uSeed;',
    'uniform vec3 uTint; uniform vec3 uFrag[2]; uniform vec4 uQuiet;',
    'void main(){',
    '  vec2 P=vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y)/uDpr;',
    '  vec2 r=P-uHead; float along=dot(r,-uDir); float across=dot(r,vec2(-uDir.y,uDir.x));',
    '  vec3 col=vec3(0);',
    '  float alive=uDead>0.?exp(-uDead*16.):1.;',
    '  float d2=dot(r,r);',
    '  float head=(exp(-d2/(uHeadR*uHeadR))*2.4+exp(-sqrt(d2)/(uHeadR*4.))*.32+exp(-sqrt(d2)/(uHeadR*14.))*.05)*uI*alive;',
    '  col+=head*mix(vec3(1.),uTint,.5);',
    '  if(along>-uHeadR && along<uTrav){',
    '    float al=max(along,0.);',
    '    float tl=max(uTail*(uDead>0.?exp(-uDead*8.):1.),1.);',
    '    float f=al/tl;',
    '    float fall=exp(-f*2.7);',
    '    float wd=uWidth*(1.+f*.7);',
    '    float prof=exp(-across*across/(wd*wd));',
    '    float flick=.82+.18*vnoise(vec2(al*.045-uTime*26.,uSeed));',
    '    vec3 tc=mix(mix(vec3(.82,1.,.86),vec3(1.,.78,.47),smoothstep(0.,.3,f)),vec3(1.,.40,.28),smoothstep(.3,1.,f));',
    '    col+=tc*fall*prof*uI*flick*1.35*smoothstep(-uHeadR,0.,along);',
    '    float tage=al/uSpeed+uDead;',
    '    float tr=uTrain*exp(-tage/uPersist)*smoothstep(.0,.10,tage);',
    '    float tw=uWidth*(1.1+tage*2.4);',
    '    float drift=(sin(al*.011+uSeed)*.8+sin(al*.031+uSeed*2.)*.4)*tage*3.5;',
    '    float tp=exp(-pow((across-drift)/tw,2.));',
    '    float fadeStart=smoothstep(0.,40.,uTrav-al);',
    '    col+=vec3(.55,.95,.74)*tr*tp*fadeStart;',
    '  }',
    '  for(int i=0;i<2;i++){ vec3 fr=uFrag[i]; if(fr.z>0.){ vec2 q=P-fr.xy; col+=vec3(1.,.86,.62)*(exp(-dot(q,q)/(uHeadR*uHeadR*.35))*1.6+exp(-length(q)/(uHeadR*2.2))*.12)*fr.z; } }',
    '  vec2 qd=max(uQuiet.xy-P,P-uQuiet.zw); col*=mix(.28,1.,smoothstep(-12.,36.,max(qd.x,qd.y)));',
    '  if(max(col.r,max(col.g,col.b))<.002) discard;',
    '  o=outEmit(col, 1.35);',
    '}'
  ].join('\n');

  /* ---- spacecraft ---------------------------------------------------------- */
  var VS_SOLID = [
    'in vec3 aPos; in vec3 aNrm; in vec2 aUV; in float aB; in float aMat;',
    'uniform mat4 uModel, uVP;',
    'out vec3 vW; out vec3 vN; out vec2 vUV; out float vB; out float vMat;',
    'void main(){ vec4 wp=uModel*vec4(aPos,1.); vW=wp.xyz; vN=mat3(uModel)*aNrm; vUV=aUV; vB=aB; vMat=aMat; gl_Position=uVP*wp; }'
  ].join('\n');

  var GLSL_SCENE = [
    'uniform vec3 uCam, uSun, uBg; uniform vec3 uCol; uniform float uFade, uDpr, uPower, uTime;',
    'float colMask(){ float px=gl_FragCoord.x/uDpr; float dx=abs(px-uCol.x); return mix(uCol.z,1.,smoothstep(uCol.y-90.,uCol.y+70.,dx)); }'
  ].join('\n');

  var FS_SOLID = GLSL_COMMON + GLSL_SCENE + [
    'in vec3 vW; in vec3 vN; in vec2 vUV; in float vB; in float vMat; out vec4 o;',
    'uniform float uReveal, uEdgeGlow;',
    'const float PI=3.14159265;',
    'float lineAA(float x, float w){ float fw=max(fwidth(x),1e-4); float dd=min(fract(x),1.-fract(x)); return 1.-smoothstep(w*fw, (w+1.2)*fw, dd); }',
    'vec3 env(vec3 r){',
    '  if(uLight>.5){ vec3 c=mix(vec3(.50,.53,.58),vec3(1.),smoothstep(-.35,.75,r.y));',
    '    c+=vec3(1.4)*smoothstep(.86,.97,dot(r,normalize(vec3(-.45,.55,.70))));',
    '    c+=vec3(.6)*smoothstep(.90,.99,dot(r,normalize(vec3(.8,.2,.4)))); return c; }',
    '  vec3 c=vec3(.010,.013,.022);',
    '  c+=vec3(.05,.12,.26)*smoothstep(.05,-.85,r.y);',                    /* earthshine from below */
    '  c+=vec3(1.,.92,.80)*pow(max(dot(r,normalize(uSun)),0.),90.)*6.;',   /* the sun itself */
    '  c+=vec3(.20,.10,.16)*smoothstep(.3,1.,dot(r,normalize(vec3(-.6,.3,-.7))))*.25;',
    '  c+=vec3(.09,.08,.07)*smoothstep(-.2,1.,dot(r,normalize(vec3(-.3,.6,.7))));',
    '  return c; }',
    'vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }',
    'void main(){',
    '  if(vB>uReveal) discard;',
    '  vec3 N=normalize(vN); vec3 V=normalize(uCam-vW);',
    '  if(dot(N,V)<0.) N=-N;',
    '  int m=int(vMat+.5); vec2 uv=vUV;',
    '  vec3 alb=vec3(.8); float met=0., rough=.5; vec3 emi=vec3(0.);',
    '  if(m==0){ alb=vec3(.84,.84,.82)*(.94+.06*vnoise(uv*9.)); rough=.48;',            /* white paint / beta cloth */
    '    float seam=max(lineAA(uv.y*1.25,.6),lineAA(uv.x*2.,.5)*.6); alb*=1.-.28*seam; }',
    '  else if(m==1){ alb=vec3(.032); rough=.30; alb*=1.+.3*lineAA(uv.y*2.5,.5); }',     /* black carbon */
    '  else if(m==2){ alb=vec3(.70,.71,.74); met=1.; rough=.30+.10*vnoise(vec2(uv.x*80.,uv.y*2.)); }', /* brushed metal */
    '  else if(m==3){ vec3 q=vW*7.; vec3 nn=vec3(vnoise3(q),vnoise3(q+7.1),vnoise3(q+13.7))-.5;',   /* gold MLI */
    '    N=normalize(N+nn*.45); alb=mix(vec3(1.,.70,.30),vec3(.95,.80,.45),vnoise3(q*.5)); met=1.; rough=.20; }',
    '  else if(m==4){ vec2 c=uv*vec2(10.,4.); float g=max(lineAA(c.x,.7),lineAA(c.y,.7));',           /* solar cells */
    '    float f=max(lineAA(uv.x*40.,.35),0.)*.25;',
    '    alb=mix(vec3(.025,.045,.12),vec3(.55,.58,.62),g*.9+f); met=.35; rough=.16+g*.3; }',
    '  else if(m==5){ float t=clamp(uv.y,0.,1.); alb=mix(vec3(.62,.36,.24),vec3(.22,.20,.30),t); met=1.; rough=.34;', /* engine bell */
    '    alb*=1.-.22*lineAA(uv.x*48.,.4); }',
    '  else if(m==6){ alb=vec3(1.,.77,.36); met=1.; rough=.20; }',                                    /* gold mirror */
    '  else if(m==7){ vec3 q=vW*9.; N=normalize(N+(vec3(vnoise3(q),vnoise3(q+3.),vnoise3(q+9.))-.5)*.35);', /* kapton sunshield */
    '    alb=vec3(.86,.74,.90); met=.9; rough=.18; }',
    '  else if(m==8){ alb=vec3(.05); rough=.3; emi=vec3(1.,.80,.52)*(.25+2.4*uPower); }',                 /* lit window */
    '  else if(m==9){ alb=vec3(.80,.81,.80)*(1.-.18*lineAA(uv.x*14.,.8)); rough=.55; }',                  /* radiator */
    '  else if(m==10){ alb=vec3(.075,.078,.085); rough=.72; }',                                         /* dark composite */
    '  else if(m==11){ alb=vec3(.01,.015,.03); rough=.05; met=.2; emi=vec3(.25,.65,1.)*uPower*.6; }',    /* lens / sensor */
    '  else if(m==12){ alb=vec3(.86,.40,.10); rough=.5; }',                                             /* orange */
    '  else if(m==13){ vec2 c=uv*vec2(14.,10.); alb=vec3(.045)*(1.+.5*max(lineAA(c.x,.5),lineAA(c.y+.5*floor(c.x),.5))); rough=.6; }', /* heat tiles */
    '  else if(m==14){ alb=vec3(.10,.22,.52); rough=.42; }',                                            /* blue paint */
    '  else if(m==15){ alb=vec3(.78,.62,.30); met=1.; rough=.42; }',                                    /* bronze */
    '  vec3 L=normalize(uSun); float NdL=max(dot(N,L),0.);',
    '  vec3 H=normalize(L+V); float NdH=max(dot(N,H),0.), NdV=max(dot(N,V),1e-3);',
    '  float a=max(rough*rough,.002), a2=a*a; float dd=NdH*NdH*(a2-1.)+1.; float D=a2/(PI*dd*dd);',
    '  float k=(rough+1.)*(rough+1.)/8.; float G=NdV/(NdV*(1.-k)+k)*NdL/(NdL*(1.-k)+k);',
    '  vec3 F0=mix(vec3(.04),alb,met); vec3 F=F0+(1.-F0)*pow(1.-max(dot(H,V),0.),5.);',
    '  vec3 spec=D*G*F/(4.*NdV*max(NdL,1e-3)+1e-4);',
    '  vec3 kd=(1.-F)*(1.-met);',
    '  vec3 sunC=uLight>.5?vec3(2.3):vec3(3.4,3.2,2.95);',
    '  vec3 col=(kd*alb/PI+spec)*sunC*NdL;',
    '  vec3 R=reflect(-V,N); vec3 Fe=F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-NdV,5.);',
    '  col+=kd*alb*env(N)*(uLight>.5?.75:1.)+Fe*env(R)*(1.-rough*.6);',
    '  if(uLight<.5) col+=pow(1.-NdV,4.)*vec3(.10,.18,.34)*.5;',
    '  col+=emi;',
    '  float seam=exp(-(uReveal-vB)*110.)*step(uReveal,.999);',
    '  col+=(uLight>.5?vec3(.0,.25,.9):vec3(.35,.85,1.))*seam*2.2*uEdgeGlow;',
    '  col=aces(col*(uLight>.5?.95:1.15)); col=pow(col,vec3(1./2.2));',
    '  float vis=uFade*colMask();',
    '  o=vec4(mix(uBg,col,vis),1.);',
    '}'
  ].join('\n');

  /* hologram of a part that is not printed yet */
  var FS_GHOST = GLSL_COMMON + GLSL_SCENE + [
    'in vec3 vW; in vec3 vN; in vec2 vUV; in float vB; in float vMat; out vec4 o;',
    'uniform float uReveal, uGhost;',
    'void main(){',
    '  if(vB<=uReveal) discard;',
    '  vec3 N=normalize(vN); vec3 V=normalize(uCam-vW);',
    '  float fr=pow(1.-abs(dot(N,V)),2.2);',
    '  float scan=.6+.4*sin(vW.y*70.-uTime*3.);',
    '  float a=uGhost*(.05+.55*fr)*scan*uFade*colMask();',
    '  vec3 c=uLight>.5?vec3(.05,.22,.62):vec3(.30,.72,1.);',
    '  o=uLight>.5?vec4(c*a,a):vec4(c*a,1.);',
    '}'
  ].join('\n');

  var VS_LINE = [
    'in vec3 aPos; in float aT;',
    'uniform mat4 uModel, uVP; out float vT;',
    'void main(){ vT=aT; gl_Position=uVP*(uModel*vec4(aPos,1.)); gl_Position.z-=.0006*gl_Position.w; }'
  ].join('\n');
  var FS_LINE = GLSL_COMMON + GLSL_SCENE + [
    'in float vT; out vec4 o;',
    'uniform float uProg, uAlpha; uniform vec3 uTint;',
    'void main(){',
    '  if(vT>uProg) discard;',
    '  float tip=exp(-(uProg-vT)*60.)*step(uProg,.999);',
    '  float a=clamp(uAlpha+tip*.8,0.,1.)*uFade*colMask();',
    '  vec3 c=mix(uTint, uLight>.5?vec3(0.,.2,.8):vec3(.85,.97,1.), tip);',
    '  o=uLight>.5?vec4(c*a,a):vec4(c*a,1.);',
    '}'
  ].join('\n');

  /* point lights, engine glow, beacons */
  var VS_GLOW = [
    'in vec3 aPos; in vec4 aCol; in float aSize;',
    'uniform mat4 uVP; uniform float uDpr; out vec4 vCol;',
    'void main(){ vCol=aCol; gl_Position=uVP*vec4(aPos,1.); gl_PointSize=aSize*uDpr; }'
  ].join('\n');
  var FS_GLOW = GLSL_COMMON + GLSL_SCENE + [
    'in vec4 vCol; out vec4 o;',
    'void main(){ vec2 c=gl_PointCoord*2.-1.; float r=dot(c,c); if(r>1.) discard;',
    '  float I=(exp(-r*14.)*1.6+exp(-r*3.5)*.30)*vCol.a*uFade*colMask();',
    '  vec3 e=vCol.rgb*I;',
    '  o=uLight>.5?vec4(vCol.rgb*.75*min(I,1.),min(I,1.)):vec4(e,1.); }'
  ].join('\n');

  /* rocket exhaust: an additive cone */
  var FS_PLUME = GLSL_COMMON + GLSL_SCENE + [
    'in vec3 vW; in vec3 vN; in vec2 vUV; in float vB; in float vMat; out vec4 o;',
    'uniform float uThrust; uniform vec3 uTintA, uTintB;',
    'void main(){',
    '  vec3 N=normalize(vN); vec3 V=normalize(uCam-vW); float fr=abs(dot(N,V));',
    '  float t=clamp(vUV.y/7.,0.,1.);',
    '  float diam=pow(fr,1.6);',
    '  float n=vnoise(vec2(vUV.x*6.,t*9.-uTime*22.));',
    '  float shock=.5+.5*sin(t*38.-uTime*3.);',
    '  float I=uThrust*diam*(1.-t)*(.65+.35*n)*(1.+.35*shock*(1.-t))*uFade*colMask();',
    '  vec3 c=mix(uTintA,uTintB,smoothstep(.0,.45,t));',
    '  c=mix(c,vec3(.55,.35,.9),smoothstep(.55,1.,t)*.35);',
    '  o=uLight>.5?vec4(c*.55*min(I,1.),min(I*.8,1.)):vec4(c*I*1.6,1.);',
    '}'
  ].join('\n');

  /* ==== geometry ===========================================================
     A craft is a list of parts. Every primitive writes solid triangles
     (pos, normal, uv, material) and the blueprint lines a draughtsman would
     draw for it (rims, creases, a few generators, panel outlines). */
  var MAT = { white: 0, black: 1, metal: 2, gold: 3, solar: 4, bell: 5, mirror: 6, kapton: 7, window: 8,
              radiator: 9, dark: 10, lens: 11, orange: 12, tiles: 13, blue: 14, bronze: 15 };

  function Builder() { this.parts = []; this.cur = null; this.anchors = {}; }
  Builder.prototype.part = function (o) {
    var p = {
      name: o.name || '', label: o.label || '', order: o.order, axis: o.axis || [0, 1, 0],
      explode: o.explode || [0, 0, 0], pivot: o.pivot || [0, 0, 0], motion: o.motion || null,
      plume: !!o.plume, ground: !!o.ground, parent: o.parent || null, v: [], idx: [], l: []
    };
    this.parts.push(p); this.cur = p; return this;
  };
  Builder.prototype.anchor = function (name, x, y, z) { this.anchors[name] = [x, y, z]; return this; };
  /* a polyline in model space; t runs 0..1 along it */
  Builder.prototype.poly = function (pts, closed) {
    var l = this.cur.l, n = pts.length, segs = closed ? n : n - 1;
    for (var i = 0; i < segs; i++) {
      var a = pts[i], b = pts[(i + 1) % n];
      l.push(a[0], a[1], a[2], i / segs, b[0], b[1], b[2], (i + 1) / segs);
    }
    return this;
  };
  Builder.prototype.vert = function (P, N, u, v, mat) {
    var a = this.cur.v; a.push(P[0], P[1], P[2], N[0], N[1], N[2], u, v, mat); return a.length / 9 - 1;
  };
  Builder.prototype.quad = function (a, b, c, e) { this.cur.idx.push(a, b, c, a, c, e); };

  /* surface of revolution about +Y. prof: [[r, y], ...] from bottom to top. */
  Builder.prototype.lathe = function (prof, segs, mat, M, o) {
    o = o || {}; M = M || M4.id();
    var n = prof.length, i, s, e;
    var a0 = o.a0 || 0, a1 = o.a1 === undefined ? TAU : o.a1;
    var sn = [], len = [0], rMax = 0.05;
    for (i = 0; i < n; i++) rMax = Math.max(rMax, prof[i][0]);
    for (i = 0; i < n - 1; i++) {
      var dr = prof[i + 1][0] - prof[i][0], dy = prof[i + 1][1] - prof[i][1], l = Math.hypot(dr, dy) || 1e-6;
      sn.push([dy / l, -dr / l]); len.push(len[i] + l);
    }
    var total = len[n - 1] || 1, rRef = o.rRef || rMax;
    function smoothN(i0, i1) { var x = sn[i0][0] + sn[i1][0], y = sn[i0][1] + sn[i1][1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }
    function soft(i0, i1) { return sn[i0][0] * sn[i1][0] + sn[i0][1] * sn[i1][1] > 0.80; }
    for (i = 0; i < n - 1; i++) {
      var nA = (i > 0 && soft(i - 1, i)) ? smoothN(i - 1, i) : sn[i];
      var nB = (i < n - 2 && soft(i, i + 1)) ? smoothN(i, i + 1) : sn[i];
      if (o.flat) {
        for (s = 0; s < segs; s++) {
          var ua = s / segs, ub = (s + 1) / segs, am = a0 + (a1 - a0) * (ua + ub) / 2;
          var fn = M4.dir(M, sn[i][0] * Math.cos(am), sn[i][1], sn[i][0] * Math.sin(am)), ids = [];
          for (e = 0; e < 4; e++) {
            var uu = e === 0 || e === 3 ? ua : ub, pr = prof[i + (e >= 2 ? 1 : 0)], ang = a0 + (a1 - a0) * uu;
            ids.push(this.vert(M4.pt(M, pr[0] * Math.cos(ang), pr[1], pr[0] * Math.sin(ang)), fn, uu * TAU * rRef, len[i + (e >= 2 ? 1 : 0)], mat));
          }
          this.quad(ids[0], ids[1], ids[2], ids[3]);
        }
      } else {
        var base = this.cur.v.length / 9;
        for (s = 0; s <= segs; s++) {
          var u = s / segs, an = a0 + (a1 - a0) * u, c = Math.cos(an), si = Math.sin(an);
          for (e = 0; e < 2; e++) {
            var p = prof[i + e], nn = e ? nB : nA;
            this.vert(M4.pt(M, p[0] * c, p[1], p[0] * si), M4.dir(M, nn[0] * c, nn[1], nn[0] * si), u * TAU * rRef, len[i + e], mat);
          }
        }
        for (s = 0; s < segs; s++) {
          var k = base + s * 2;
          this.quad(k, k + 2, k + 3, k + 1);
        }
      }
    }
    /* drafting: rims at creases and ends, plus a few generators */
    if (o.lines !== false) {
      var ringSegs = Math.max(24, segs);
      for (i = 0; i < n; i++) {
        var r = prof[i][0];
        if (r < 1e-3) continue;
        var isEnd = i === 0 || i === n - 1, crease = !isEnd && !soft(i - 1, i);
        if (!(isEnd || crease || (o.rings && o.rings.indexOf(i) >= 0))) continue;
        var pts = [];
        for (s = 0; s <= ringSegs; s++) { var aa = a0 + (a1 - a0) * s / ringSegs; pts.push(M4.pt(M, r * Math.cos(aa), prof[i][1], r * Math.sin(aa))); }
        this.poly(pts, false);
      }
      var gens = o.gens === undefined ? 4 : o.gens;
      for (var g = 0; g < gens; g++) {
        var ga = a0 + (a1 - a0) * (g + 0.5) / gens, gp = [];
        for (i = 0; i < n; i++) gp.push(M4.pt(M, prof[i][0] * Math.cos(ga), prof[i][1], prof[i][0] * Math.sin(ga)));
        this.poly(gp, false);
      }
    }
    return this;
  };

  Builder.prototype.cyl = function (r, h, segs, mat, M, o) {
    return this.lathe([[0, 0], [r, 0], [r, h], [0, h]], segs, mat, M, o);
  };
  Builder.prototype.sphere = function (r, segs, mat, M, o) {
    var prof = [], rings = Math.max(6, segs >> 1);
    for (var i = 0; i <= rings; i++) { var a = -PI / 2 + PI * i / rings; prof.push([Math.cos(a) * r, Math.sin(a) * r]); }
    o = o || {}; if (o.gens === undefined) o.gens = 2;
    return this.lathe(prof, segs, mat, M, o);
  };

  /* box centred on the origin; o.uv01: uv runs 0..1 over each face (solar cells) */
  Builder.prototype.box = function (sx, sy, sz, mat, M, o) {
    o = o || {}; M = M || M4.id();
    var hx = sx / 2, hy = sy / 2, hz = sz / 2;
    var F = [
      [[1, 0, 0], [0, 0, -1], [0, 1, 0], hx, sz, sy], [[-1, 0, 0], [0, 0, 1], [0, 1, 0], hx, sz, sy],
      [[0, 1, 0], [1, 0, 0], [0, 0, -1], hy, sx, sz], [[0, -1, 0], [1, 0, 0], [0, 0, 1], hy, sx, sz],
      [[0, 0, 1], [1, 0, 0], [0, 1, 0], hz, sx, sy], [[0, 0, -1], [-1, 0, 0], [0, 1, 0], hz, sx, sy]
    ];
    for (var f = 0; f < 6; f++) {
      var n = F[f][0], uA = F[f][1], vA = F[f][2], dd = F[f][3], w = F[f][4], h = F[f][5], ids = [];
      var N = M4.dir(M, n[0], n[1], n[2]);
      for (var c = 0; c < 4; c++) {
        var su = (c === 1 || c === 2) ? 0.5 : -0.5, sv = c >= 2 ? 0.5 : -0.5;
        var x = n[0] * dd + uA[0] * su * w + vA[0] * sv * h, y = n[1] * dd + uA[1] * su * w + vA[1] * sv * h, z = n[2] * dd + uA[2] * su * w + vA[2] * sv * h;
        var U = o.uv01 ? su + 0.5 : (su + 0.5) * w, V = o.uv01 ? sv + 0.5 : (sv + 0.5) * h;
        ids.push(this.vert(M4.pt(M, x, y, z), N, U, V, mat));
      }
      this.quad(ids[0], ids[1], ids[2], ids[3]);
    }
    if (o.lines !== false) {
      var P = function (a, b, c) { return M4.pt(M, a * hx, b * hy, c * hz); };
      this.poly([P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1)], true);
      this.poly([P(-1, 1, -1), P(1, 1, -1), P(1, 1, 1), P(-1, 1, 1)], true);
      this.poly([P(-1, -1, -1), P(-1, 1, -1)]); this.poly([P(1, -1, -1), P(1, 1, -1)]);
      this.poly([P(1, -1, 1), P(1, 1, 1)]); this.poly([P(-1, -1, 1), P(-1, 1, 1)]);
    }
    return this;
  };
  /* flat panel in the XZ plane (thin box) with a drafted cell grid */
  Builder.prototype.panel = function (sx, sz, mat, M, o) {
    o = o || {}; M = M || M4.id();
    this.box(sx, o.t || 0.02, sz, mat, M, { uv01: true, lines: true });
    var gx = o.gx || 0, gz = o.gz || 0, i;
    for (i = 1; i < gx; i++) { var x = -sx / 2 + sx * i / gx; this.poly([M4.pt(M, x, 0.011, -sz / 2), M4.pt(M, x, 0.011, sz / 2)]); }
    for (i = 1; i < gz; i++) { var z = -sz / 2 + sz * i / gz; this.poly([M4.pt(M, -sx / 2, 0.011, z), M4.pt(M, sx / 2, 0.011, z)]); }
    return this;
  };
  /* matrix that takes +Y onto the segment a -> b */
  function alongM(a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1e-6;
    dx /= l; dy /= l; dz /= l;
    var ax = dz, az = -dx, s = Math.hypot(ax, az), ang = Math.acos(clamp(dy, -1, 1));
    var R = s < 1e-6 ? (dy > 0 ? M4.id() : M4.RX(PI)) : M4.RA(ax, 0, az, ang);
    return { M: M4.mul(M4.T(a[0], a[1], a[2]), R), len: l };
  }
  Builder.prototype.strut = function (a, b, r, mat, M, o) {
    o = o || {}; M = M || M4.id();
    var t = alongM(a, b), MM = M4.mul(M, t.M);
    this.lathe([[r, 0], [r, t.len]], o.segs || 6, mat, MM, { lines: false });
    if (o.lines !== false) this.poly([M4.pt(M, a[0], a[1], a[2]), M4.pt(M, b[0], b[1], b[2])]);
    return this;
  };
  Builder.prototype.torus = function (R, r, segs, tsegs, mat, M, o) {
    o = o || {}; M = M || M4.id();
    var base = this.cur.v.length / 9, i, j;
    for (i = 0; i <= segs; i++) {
      var u = i / segs * TAU, cu = Math.cos(u), su = Math.sin(u);
      for (j = 0; j <= tsegs; j++) {
        var v = j / tsegs * TAU, cv = Math.cos(v), sv = Math.sin(v);
        this.vert(M4.pt(M, (R + r * cv) * cu, r * sv, (R + r * cv) * su), M4.dir(M, cv * cu, sv, cv * su), i / segs * TAU * R, j / tsegs * TAU * r, mat);
      }
    }
    for (i = 0; i < segs; i++) for (j = 0; j < tsegs; j++) {
      var a = base + i * (tsegs + 1) + j;
      this.quad(a, a + tsegs + 1, a + tsegs + 2, a + 1);
    }
    if (o.lines !== false) {
      var rings = [[R + r, 0], [R - r, 0], [R, r], [R, -r]];
      for (var k = 0; k < rings.length; k++) {
        var pts = [];
        for (i = 0; i <= 64; i++) { var a2 = i / 64 * TAU; pts.push(M4.pt(M, rings[k][0] * Math.cos(a2), rings[k][1], rings[k][0] * Math.sin(a2))); }
        this.poly(pts, false);
      }
    }
    return this;
  };
  /* a lattice truss between two points: four longerons and zig-zag bracing */
  Builder.prototype.truss = function (a, b, w, mat, M, o) {
    o = o || {}; M = M || M4.id();
    var t = alongM(a, b), MM = M4.mul(M, t.M), n = Math.max(2, Math.round(t.len / (w * 1.2))), h = w / 2, r = w * 0.045, i;
    var C = [[-h, -h], [h, -h], [h, h], [-h, h]];
    for (i = 0; i < 4; i++) this.strut([C[i][0], 0, C[i][1]], [C[i][0], t.len, C[i][1]], r, mat, MM, { segs: 5 });
    for (var k = 0; k < n; k++) {
      var y0 = t.len * k / n, y1 = t.len * (k + 1) / n;
      for (i = 0; i < 4; i++) {
        var c0 = C[i], c1 = C[(i + 1) % 4];
        this.strut([c0[0], y0, c0[1]], [c1[0], y1, c1[1]], r * 0.7, mat, MM, { segs: 4, lines: !!o.dense });
        if (k === 0) this.strut([c0[0], y0, c0[1]], [c1[0], y0, c1[1]], r * 0.7, mat, MM, { segs: 4 });
      }
    }
    return this;
  };

  /* pack a builder into GPU-ready arrays; the build coordinate (0 at the
     start of a part's print, 1 at its end) runs along the part's axis */
  function finalize(B) {
    var vCount = 0, iCount = 0, lCount = 0, i, j, p;
    for (i = 0; i < B.parts.length; i++) { p = B.parts[i]; vCount += p.v.length / 9; iCount += p.idx.length; lCount += p.l.length / 4; }
    var V = new Float32Array(vCount * 10), I = new Uint32Array(iCount), L = new Float32Array(lCount * 4);
    var vo = 0, io = 0, lo = 0, meta = [];
    var lo3 = [1e9, 1e9, 1e9], hi3 = [-1e9, -1e9, -1e9];
    for (i = 0; i < B.parts.length; i++) {
      p = B.parts[i];
      var ax = p.axis, al = Math.hypot(ax[0], ax[1], ax[2]) || 1, mn = 1e9, mx = -1e9, nV = p.v.length / 9;
      for (j = 0; j < nV; j++) {
        var x = p.v[j * 9], y = p.v[j * 9 + 1], z = p.v[j * 9 + 2], dd = (x * ax[0] + y * ax[1] + z * ax[2]) / al;
        if (dd < mn) mn = dd; if (dd > mx) mx = dd;
        if (x < lo3[0]) lo3[0] = x; if (y < lo3[1]) lo3[1] = y; if (z < lo3[2]) lo3[2] = z;
        if (x > hi3[0]) hi3[0] = x; if (y > hi3[1]) hi3[1] = y; if (z > hi3[2]) hi3[2] = z;
      }
      var span = Math.max(mx - mn, 1e-4), base = vo;
      for (j = 0; j < nV; j++) {
        var s = p.v, k = j * 9, o = (vo + j) * 10;
        V[o] = s[k]; V[o + 1] = s[k + 1]; V[o + 2] = s[k + 2]; V[o + 3] = s[k + 3]; V[o + 4] = s[k + 4]; V[o + 5] = s[k + 5];
        V[o + 6] = s[k + 6]; V[o + 7] = s[k + 7];
        V[o + 8] = ((s[k] * ax[0] + s[k + 1] * ax[1] + s[k + 2] * ax[2]) / al - mn) / span * 0.985;
        V[o + 9] = s[k + 8];
      }
      for (j = 0; j < p.idx.length; j++) I[io + j] = p.idx[j] + base;
      var nL = p.l.length / 4;
      for (j = 0; j < nL; j++) {
        var q = j * 4, lp = (lo + j) * 4;
        L[lp] = p.l[q]; L[lp + 1] = p.l[q + 1]; L[lp + 2] = p.l[q + 2];
        var b = ((p.l[q] * ax[0] + p.l[q + 1] * ax[1] + p.l[q + 2] * ax[2]) / al - mn) / span;
        L[lp + 3] = clamp(b * 0.72 + p.l[q + 3] * 0.28, 0, 1);
      }
      meta.push({
        name: p.name, label: p.label, order: p.order, explode: p.explode, pivot: p.pivot, motion: p.motion, plume: p.plume,
        ground: p.ground, parent: p.parent,
        iOff: io, iCount: p.idx.length, lOff: lo, lCount: nL, center: [0, 0, 0]
      });
      vo += nV; io += p.idx.length; lo += nL;
    }
    var n = meta.length;
    for (i = 0; i < n; i++) if (meta[i].order === undefined) meta[i].order = n > 1 ? i / (n - 1) : 0;
    return { V: V, I: I, L: L, parts: meta, anchors: B.anchors, lo: lo3, hi: hi3 };
  }

  /* ==== the six craft =====================================================
     Units are metres-ish; every craft is framed from its own bounds. */

  /* 1 · launch vehicle. Its stages are the career so far. */
  function mRocket() {
    var B = new Builder(), R = 0.55, i, a;
    B.part({ name: 'pad', label: 'LAUNCH MOUNT', order: 0, explode: [0, -1.4, 0], ground: true });
    B.cyl(1.55, 0.32, 8, MAT.dark, M4.T(0, -1.27, 0), { flat: true, gens: 0 });
    B.box(4.2, 0.10, 4.2, MAT.metal, M4.T(0, -1.32, 0));
    for (i = 0; i < 4; i++) {
      a = i * PI / 2 + PI / 4;
      B.strut([Math.cos(a) * 1.2, -0.95, Math.sin(a) * 1.2], [Math.cos(a) * 0.58, -0.02, Math.sin(a) * 0.58], 0.055, MAT.metal);
    }
    B.part({ name: 'tower', label: 'SERVICE TOWER', order: 0.04, explode: [2.4, 0, 0], ground: true, axis: [0, 1, 0] });
    B.truss([1.85, -0.95, 0], [1.85, 13.2, 0], 0.72, MAT.metal);
    B.box(1.25, 0.10, 0.34, MAT.metal, M4.T(1.0, 10.25, 0));
    B.box(1.25, 0.10, 0.34, MAT.metal, M4.T(1.0, 6.55, 0));
    B.box(0.5, 0.42, 0.5, MAT.white, M4.T(0.55, 10.5, 0));
    B.strut([1.5, 8.2, 0.12], [R + 0.02, 7.7, 0.08], 0.03, MAT.dark);
    B.strut([1.5, 3.2, 0.12], [R + 0.02, 2.9, 0.08], 0.03, MAT.dark);
    B.anchor('beacon', 1.85, 13.3, 0);

    B.part({ name: 'engines', label: 'ENGINE SECTION · 9 ENGINES', order: 0.1, explode: [0, -1.8, 0] });
    var bell = [[0.17, -0.64], [0.155, -0.44], [0.12, -0.25], [0.085, -0.11], [0.074, -0.03], [0.095, 0.05], [0.12, 0.1]];
    var ep = [[0, 0]];
    for (i = 0; i < 8; i++) { a = i / 8 * TAU; ep.push([Math.cos(a) * 0.36, Math.sin(a) * 0.36]); }
    for (i = 0; i < ep.length; i++) B.lathe(bell, 18, MAT.bell, M4.T(ep[i][0], 0, ep[i][1]), { gens: 0 });
    B.lathe([[0, 0.08], [R * 0.97, 0.08], [R, 0.24], [0, 0.24]], 36, MAT.black, null, { gens: 0 });

    B.part({ name: 'plume', order: 1, plume: true });
    B.lathe([[0.50, -0.66], [0.72, -1.9], [0.98, -4.2], [1.15, -7.0]], 28, MAT.white, null, { lines: false });
    B.lathe([[0.30, -0.66], [0.34, -1.6], [0.30, -3.0], [0.12, -4.6]], 20, MAT.white, null, { lines: false });

    B.part({ name: 's1', label: 'STAGE 1 · MECHANICAL ENGINEERING · CHULALONGKORN', order: 0.25, explode: [0, -0.7, 0] });
    B.lathe([[R, 0.24], [R, 6.0]], 44, MAT.white, null, { gens: 4 });
    for (i = 0; i < 4; i++) {
      a = i * PI / 2 + PI / 4;
      B.box(0.09, 2.5, 0.24, MAT.black, M4.chain(M4.RY(-a), M4.T(R + 0.045, 1.5, 0)));
      B.box(0.16, 0.16, 0.30, MAT.dark, M4.chain(M4.RY(-a), M4.T(R + 0.07, 0.42, 0)));
    }
    B.box(0.06, 5.2, 0.13, MAT.white, M4.chain(M4.RY(0.35), M4.T(R + 0.028, 3.2, 0)));
    B.anchor('s1', R, 3.2, 0);

    B.part({ name: 'inter', label: 'INTERSTAGE · MITSUBISHI MOTORS → MUVMI', order: 0.45, explode: [0, 0.7, 0] });
    B.lathe([[R, 6.0], [R, 7.05]], 44, MAT.black, null, { gens: 4 });
    for (i = 0; i < 4; i++) {
      a = i * PI / 2;
      B.panel(0.52, 0.44, MAT.metal, M4.chain(M4.RY(-a), M4.T(R + 0.27, 6.62, 0)), { gx: 6, gz: 5, t: 0.035 });
    }
    B.anchor('inter', R, 6.5, 0);

    B.part({ name: 's2', label: 'STAGE 2 · CLOUD ERP · FOUR GO-LIVES', order: 0.63, explode: [0, 1.4, 0] });
    B.lathe([[R, 7.05], [R, 9.45]], 44, MAT.white, null, { gens: 4 });
    B.lathe([[R + 0.006, 8.95], [R + 0.006, 9.18]], 44, MAT.blue, null, { gens: 0 });
    B.anchor('s2', R, 8.2, 0);

    var fair = [[R, 0], [R + 0.07, 0.16], [R + 0.07, 1.35], [R, 1.9], [0.40, 2.35], [0.22, 2.65], [0.06, 2.8], [0, 2.83]];
    for (i = 0; i < fair.length; i++) fair[i] = [fair[i][0], fair[i][1] + 9.45];
    B.part({ name: 'fairL', label: 'PAYLOAD FAIRING · SAP FI-TAX · ACCENTURE', order: 0.82, explode: [-1.6, 1.9, 0] });
    B.lathe(fair, 26, MAT.white, null, { a0: PI / 2, a1: PI * 1.5, gens: 2 });
    B.part({ name: 'fairR', order: 0.88, explode: [1.6, 1.9, 0] });
    B.lathe(fair, 26, MAT.white, null, { a0: -PI / 2, a1: PI / 2, gens: 2 });
    B.anchor('fair', R + 0.07, 10.6, 0);

    var lights = [
      { part: 'tower', pos: [1.85, 13.35, 0], col: [1, 0.15, 0.1], size: 14, blink: 1.6 },
      { part: 'pad', pos: [2.0, -1.2, 2.0], col: [1, 0.9, 0.7], size: 10, blink: 0 },
      { part: 'pad', pos: [-2.0, -1.2, -2.0], col: [1, 0.9, 0.7], size: 10, blink: 0 }
    ];
    for (i = 0; i < ep.length; i++) lights.push({ part: 'engines', pos: [ep[i][0], -0.66, ep[i][1]], col: [1, 0.62, 0.25], size: 26, engine: true });
    return {
      id: 'rocket', geo: finalize(B), lights: lights,
      title: 'CK-1 · LAUNCH VEHICLE', sub: 'THREE STAGES · ONE CAREER',
      specs: ['HEIGHT 14.2 m · Ø 1.1 m', 'PROPELLANT · LOX / RP-1', 'PAYLOAD · SAP FI-TAX'],
      liftoff: { at: 0.9, h: 16 },
      view: { fov: 30, yaw0: -0.75, yaw1: 0.55, pitch: -0.10, fit: 1.0, ty: 0.05 }
    };
  }

  /* 2 · orbital station. Its modules are the tax chain of the section. */
  function mStation() {
    var B = new Builder(), i, a, z;
    function mod(len) { return [[0, 0], [0.30, 0], [0.48, 0.10], [0.56, 0.32], [0.56, len - 0.32], [0.48, len - 0.10], [0.30, len], [0, len]]; }
    function alongZ(x, y, z0) { return M4.chain(M4.T(x, y, z0), M4.RX(PI / 2)); }

    B.part({ name: 'truss', label: 'INTEGRATED TRUSS', order: 0, explode: [0, 1.8, 0], axis: [1, 0, 0] });
    B.truss([-6.4, 0, 0], [6.4, 0, 0], 0.58, MAT.metal);
    B.box(0.9, 0.62, 0.9, MAT.white, M4.T(0, 0, 0));

    B.part({ name: 'node', label: 'NODE 1 · SET-UP', order: 0.12, explode: [0, -1.6, 0], axis: [0, 0, 1] });
    B.lathe(mod(1.8), 30, MAT.white, alongZ(0, -0.95, -0.9), { gens: 4 });
    B.cyl(0.32, 0.4, 22, MAT.metal, M4.chain(M4.T(0.5, -0.95, 0), M4.RZ(-PI / 2)), { gens: 0 });
    B.cyl(0.32, 0.4, 22, MAT.metal, M4.chain(M4.T(-0.5, -0.95, 0), M4.RZ(PI / 2)), { gens: 0 });
    B.strut([0, -0.4, 0], [0, -0.3, 0], 0.2, MAT.metal);
    B.anchor('node', 0.56, -0.95, 0);

    B.part({ name: 'lab', label: 'LAB · POST', order: 0.26, explode: [0, 0, 3.2], axis: [0, 0, 1] });
    B.lathe(mod(4.2), 30, MAT.white, alongZ(0, -0.95, 0.9), { gens: 6, rings: [3] });
    B.box(0.5, 0.06, 2.6, MAT.metal, M4.T(0, -0.37, 3.0));
    B.anchor('lab', 0, -0.4, 3.0);

    B.part({ name: 'adjust', label: 'MODULE · ADJUST', order: 0.4, explode: [0, 0, 4.0], axis: [0, 0, 1] });
    B.lathe(mod(2.6), 30, MAT.metal, alongZ(0, -0.95, 5.1), { gens: 6 });
    B.box(1.6, 0.03, 0.7, MAT.radiator, M4.chain(M4.T(0.95, -0.95, 6.4), M4.RZ(0.25)), {});
    B.anchor('adjust', 0.56, -0.95, 6.4);

    B.part({ name: 'report', label: 'MODULE · REPORT', order: 0.52, explode: [0, 0, -3.6], axis: [0, 0, -1] });
    B.lathe(mod(3.8), 30, MAT.white, alongZ(0, -0.95, -4.7), { gens: 6 });
    B.anchor('report', 0.56, -0.95, -2.8);

    B.part({ name: 'cupola', label: 'CUPOLA · OUTPUT', order: 0.62, explode: [0, -1.8, 0] });
    B.lathe([[0.42, 0], [0.42, 0.18], [0.34, 0.34], [0, 0.42]], 7, MAT.metal, M4.chain(M4.T(0, -1.45, -2.2), M4.RX(PI)), { flat: true, gens: 0 });
    B.lathe([[0.36, 0.20], [0.30, 0.33], [0.0, 0.40]], 7, MAT.window, M4.chain(M4.T(0, -1.46, -2.2), M4.RX(PI)), { flat: true, gens: 7 });
    B.anchor('cupola', 0, -1.85, -2.2);

    B.part({ name: 'capsule', label: 'CREW VEHICLE · FILE & HAND OVER', order: 0.74, explode: [0, 0, 4.5], axis: [0, 0, 1] });
    B.lathe([[0, 0], [0.62, 0], [0.62, 1.1], [0.58, 1.2], [0, 1.2]], 32, MAT.white, alongZ(0, -0.95, 9.0), { gens: 4 });
    B.lathe([[0.0, 0], [0.66, 0], [0.62, 0.08], [0.30, 0.95], [0.18, 1.05], [0, 1.05]], 32, MAT.white, M4.chain(M4.T(0, -0.95, 9.0), M4.RX(-PI / 2)), { gens: 4 });
    B.lathe([[0.62, -0.02], [0.66, -0.02], [0.66, 0.06], [0.62, 0.06]], 32, MAT.black, alongZ(0, -0.95, 9.0), { gens: 0 });
    B.cyl(0.2, 0.35, 16, MAT.metal, alongZ(0, -0.95, 7.7), { gens: 0 });
    B.panel(2.2, 0.55, MAT.solar, M4.T(1.75, -0.95, 9.6), { gx: 6, gz: 2 });
    B.panel(2.2, 0.55, MAT.solar, M4.T(-1.75, -0.95, 9.6), { gx: 6, gz: 2 });
    B.anchor('capsule', 0.62, -0.95, 9.6);

    var deploy = function (s) { return M4.S(1, 1, Math.max(0.03, s.deploy)); };
    B.part({ name: 'arrayP', label: 'SOLAR ARRAYS · PORT', order: 0.84, explode: [-2.5, 0, 0], pivot: [0, 0, 0], motion: deploy });
    B.part({ name: 'arrayS', label: 'SOLAR ARRAYS · STARBOARD', order: 0.9, explode: [2.5, 0, 0], pivot: [0, 0, 0], motion: deploy });
    for (var side = -1; side <= 1; side += 2) {
      B.cur = B.parts[side < 0 ? B.parts.length - 2 : B.parts.length - 1];
      for (i = 0; i < 2; i++) {
        var x = side * (5.0 + i * 1.15);
        for (z = -1; z <= 1; z += 2) {
          B.panel(0.86, 5.2, MAT.solar, M4.T(x, 0.0, z * 3.05), { gx: 2, gz: 16, t: 0.018 });
          B.strut([x, 0, z * 0.32], [x, 0, z * 5.7], 0.025, MAT.metal, null, { segs: 4 });
        }
        B.box(0.3, 0.3, 0.5, MAT.metal, M4.T(x, 0, 0));
      }
    }
    B.part({ name: 'rad', label: 'THERMAL RADIATORS', order: 0.56, explode: [0, -2.0, 0] });
    for (i = -1; i <= 1; i += 2) {
      for (var k = 0; k < 3; k++) B.box(0.9, 0.03, 1.4, MAT.radiator, M4.chain(M4.T(i * 2.6, -0.55 - k * 0.0, (k - 1) * 1.45), M4.RX(0.08)));
      B.strut([i * 2.6, -0.3, -2.2], [i * 2.6, -0.3, 2.2], 0.03, MAT.metal);
    }

    var S = [1.6, 0.34, 0], E = [1.6, 3.0, 0], W = [3.9, 3.0, 0];
    B.part({ name: 'arm1', label: 'ROBOTIC ARM · 7 DOF', order: 0.68, explode: [0, 2.2, 0], pivot: S,
      motion: function (s) { return M4.RZ(-0.35 + 0.22 * Math.sin(s.t * 0.35) * s.power); } });
    B.cyl(0.13, 0.3, 16, MAT.metal, M4.T(S[0], S[1], S[2]), { gens: 0 });
    B.strut([S[0], S[1] + 0.2, 0], E, 0.085, MAT.white, null, { segs: 12 });
    B.cyl(0.12, 0.28, 16, MAT.metal, M4.chain(M4.T(E[0], E[1], E[2] - 0.14), M4.RX(PI / 2)), { gens: 0 });
    B.anchor('arm', E[0], E[1], E[2]);
    B.part({ name: 'arm2', order: 0.72, parent: 'arm1', explode: [0, 1.2, 0], pivot: E,
      motion: function (s) { return M4.RZ(-0.55 + 0.30 * Math.sin(s.t * 0.47 + 1.3) * s.power); } });
    B.strut(E, W, 0.075, MAT.white, null, { segs: 12 });
    B.cyl(0.11, 0.42, 16, MAT.metal, M4.chain(M4.T(W[0], W[1], W[2]), M4.RZ(-PI / 2)), { gens: 0 });
    B.box(0.18, 0.18, 0.18, MAT.dark, M4.T(W[0] + 0.5, W[1], W[2]));

    return {
      id: 'station', geo: finalize(B),
      lights: [
        { part: 'arrayP', pos: [-6.2, 0, 5.75], col: [1, 0.12, 0.1], size: 13, blink: 1.2 },
        { part: 'arrayS', pos: [6.2, 0, 5.75], col: [0.2, 1, 0.4], size: 13, blink: 1.2, phase: 0.5 },
        { part: 'capsule', pos: [0, -0.3, 10.1], col: [1, 1, 1], size: 12, blink: 2.3 },
        { part: 'cupola', pos: [0, -1.9, -2.2], col: [1, 0.8, 0.5], size: 20, blink: 0, power: true }
      ],
      title: 'ORBITAL STATION · TAX MACHINE', sub: 'SIX MODULES · ONE DOCUMENT CHAIN',
      specs: ['ORBIT · 412 km · 51.6°', 'ARRAYS · 4 WINGS · 120 kW', 'CREW · 4 · DOCKED'],
      view: { fov: 32, yaw0: 0.55, yaw1: 1.25, pitch: -0.42, fit: 1.02, ty: 0 }
    };
  }

  /* 3 · survey rover: a six-wheel robot on rocker-bogie suspension */
  function mRover() {
    var B = new Builder(), i, z, x;
    B.part({ name: 'bay', label: 'ASSEMBLY TURNTABLE', order: 0, explode: [0, -1.2, 0], ground: true });
    B.lathe([[0, -0.06], [2.35, -0.06], [2.35, 0], [0, 0]], 64, MAT.dark, null, { gens: 0, rings: [] });
    for (i = 1; i < 4; i++) {
      var pts = [];
      for (var k = 0; k <= 72; k++) { var a = k / 72 * TAU; pts.push([Math.cos(a) * i * 0.58, 0.002, Math.sin(a) * i * 0.58]); }
      B.poly(pts, false);
    }

    var wheels = [[1.08, 0.95], [1.08, -0.95], [0, 0.98], [0, -0.98], [-1.08, 0.95], [-1.08, -0.95]];
    for (i = 0; i < wheels.length; i++) {
      var W = wheels[i], wc = [W[0], 0.32, W[1]];
      B.part({ name: 'wheel' + i, label: i === 0 ? 'WHEELS · 6 × Ø 0.6 m · INDEPENDENT DRIVE' : '', order: 0.08 + i * 0.03,
        explode: [0, -0.4, W[1] * 1.4], pivot: wc, axis: [0, 0, 1],
        motion: function (s) { return M4.RZ(-s.t * 0.9 * s.power); } });
      B.lathe([[0, -0.21], [0.27, -0.21], [0.315, -0.17], [0.315, 0.17], [0.27, 0.21], [0, 0.21]], 20, MAT.metal,
        M4.chain(M4.T(wc[0], wc[1], wc[2]), M4.RX(PI / 2)), { flat: true, gens: 6 });
      B.cyl(0.09, 0.46, 12, MAT.dark, M4.chain(M4.T(wc[0], wc[1], wc[2] - 0.23), M4.RX(PI / 2)), { gens: 0 });
    }
    B.anchor('wheels', 1.08, 0.32, 1.2);

    B.part({ name: 'susp', label: 'ROCKER-BOGIE SUSPENSION', order: 0.27, explode: [0, 0.6, 0] });
    for (z = -1; z <= 1; z += 2) {
      var zz = z * 0.86, piv = [-0.15, 0.95, zz], bog = [-0.55, 0.66, zz];
      B.strut(piv, [1.08, 0.48, zz], 0.05, MAT.metal);
      B.strut(piv, bog, 0.05, MAT.metal);
      B.strut(bog, [0, 0.48, zz], 0.045, MAT.metal);
      B.strut(bog, [-1.08, 0.48, zz], 0.045, MAT.metal);
      for (x = 0; x < 3; x++) B.strut([[1.08, 0, -1.08][x], 0.48, zz], [[1.08, 0, -1.08][x], 0.32, zz * 1.06], 0.04, MAT.metal);
      B.cyl(0.08, 0.12, 12, MAT.dark, M4.chain(M4.T(piv[0], piv[1], zz - 0.06), M4.RX(PI / 2)), { gens: 0 });
    }

    B.part({ name: 'body', label: 'WARM ELECTRONICS BOX', order: 0.4, explode: [0, 1.4, 0] });
    B.box(2.1, 0.5, 1.45, MAT.white, M4.T(0, 1.08, 0));
    B.box(2.0, 0.05, 1.38, MAT.gold, M4.T(0, 0.81, 0), { lines: false });
    B.box(2.16, 0.04, 1.5, MAT.metal, M4.T(0, 1.35, 0));
    B.box(0.5, 0.18, 0.4, MAT.white, M4.T(0.55, 1.46, -0.4));
    B.box(0.32, 0.12, 0.32, MAT.orange, M4.T(-0.1, 1.43, 0.45));
    B.anchor('body', 0, 1.1, 0.73);

    B.part({ name: 'rtg', label: 'POWER · RADIOISOTOPE GENERATOR', order: 0.52, explode: [-1.6, 0.4, 0], axis: [1, 0, 0] });
    var Mr = M4.chain(M4.T(-1.15, 1.2, 0), M4.RZ(1.05));
    B.cyl(0.2, 0.75, 20, MAT.dark, M4.chain(Mr, M4.T(0, -0.1, 0)), { gens: 0 });
    for (i = 0; i < 8; i++) B.box(0.02, 0.7, 0.16, MAT.dark, M4.chain(Mr, M4.RY(i / 8 * PI), M4.T(0, 0.27, 0.22)), { lines: i % 2 === 0 });
    B.anchor('rtg', -1.5, 1.4, 0);

    B.part({ name: 'hga', label: 'HIGH-GAIN ANTENNA', order: 0.6, explode: [0, 1.6, -0.6] });
    B.strut([-0.55, 1.37, -0.5], [-0.55, 1.62, -0.5], 0.05, MAT.metal);
    B.lathe([[0, 0], [0.36, 0], [0.36, 0.05], [0, 0.05]], 6, MAT.white, M4.chain(M4.T(-0.55, 1.68, -0.5), M4.RX(-1.1)), { flat: true, gens: 0 });

    B.part({ name: 'mast', label: 'REMOTE SENSING MAST', order: 0.66, explode: [0, 1.6, 0] });
    B.strut([0.72, 1.37, 0.48], [0.72, 2.55, 0.48], 0.06, MAT.white, null, { segs: 12 });
    B.cyl(0.1, 0.12, 14, MAT.metal, M4.T(0.72, 1.9, 0.48), { gens: 0 });
    B.part({ name: 'head', label: 'MAST CAMERAS · STEREO PAIR', order: 0.74, parent: 'mast', explode: [0, 0.8, 0], pivot: [0.72, 2.6, 0.48],
      motion: function (s) { return M4.RY(Math.sin(s.t * 0.32) * 0.7 * s.power); } });
    B.box(0.26, 0.22, 0.52, MAT.white, M4.T(0.76, 2.7, 0.48));
    B.cyl(0.055, 0.09, 14, MAT.lens, M4.chain(M4.T(0.88, 2.72, 0.33), M4.RZ(-PI / 2)), { gens: 0 });
    B.cyl(0.055, 0.09, 14, MAT.lens, M4.chain(M4.T(0.88, 2.72, 0.63), M4.RZ(-PI / 2)), { gens: 0 });
    B.cyl(0.075, 0.1, 14, MAT.lens, M4.chain(M4.T(0.88, 2.72, 0.48), M4.RZ(-PI / 2)), { gens: 0 });
    B.anchor('head', 0.9, 2.72, 0.48);

    var Sh = [1.1, 1.0, -0.42], El = [1.62, 1.32, -0.42], Wr = [2.0, 0.72, -0.42];
    B.part({ name: 'arm', label: 'ROBOTIC ARM · 5 DOF · TURRET', order: 0.82, explode: [1.4, 0.6, 0], pivot: Sh,
      motion: function (s) { return M4.RY(Math.sin(s.t * 0.25) * 0.35 * s.power); } });
    B.strut(Sh, El, 0.05, MAT.white, null, { segs: 10 });
    B.strut(El, Wr, 0.045, MAT.white, null, { segs: 10 });
    B.cyl(0.08, 0.14, 12, MAT.metal, M4.chain(M4.T(El[0], El[1], El[2] - 0.07), M4.RX(PI / 2)), { gens: 0 });
    B.lathe([[0, 0], [0.2, 0], [0.2, 0.16], [0, 0.16]], 5, MAT.metal, M4.T(Wr[0], Wr[1] - 0.2, Wr[2]), { flat: true, gens: 5 });
    B.cyl(0.04, 0.2, 10, MAT.dark, M4.T(Wr[0] + 0.1, Wr[1] - 0.42, Wr[2]), { gens: 0 });
    B.anchor('arm', Wr[0], Wr[1], Wr[2]);

    return {
      id: 'rover', geo: finalize(B),
      lights: [
        { part: 'rtg', pos: [-1.52, 1.52, 0], col: [1, 0.35, 0.12], size: 22, blink: 0, power: true },
        { part: 'head', pos: [0.92, 2.72, 0.48], col: [0.3, 0.8, 1], size: 10, blink: 0, power: true },
        { part: 'body', pos: [0.6, 1.58, -0.4], col: [0.3, 1, 0.5], size: 8, blink: 1.0 }
      ],
      title: 'R-4 SURVEY ROVER', sub: 'FOUR GO-LIVES · ONE ROBOT IN THE FIELD',
      specs: ['MASS 899 kg · 6 WHEELS', 'POWER · 110 W RTG', 'ARM · 2.1 m · 5 DOF'],
      view: { fov: 30, yaw0: -1.0, yaw1: -0.15, pitch: -0.30, fit: 0.95, ty: 0.05 }
    };
  }

  /* 4 · space telescope: 18 gold segments, a five-layer sunshield */
  function mTelescope() {
    var B = new Builder(), rs = 0.5, i, k;
    var tilt = M4.chain(M4.T(0, 0.75, 0), M4.RX(-0.28));      /* the optical assembly leans back */
    function seg(cx, cy) {
      var zc = -(cx * cx + cy * cy) * 0.045;
      var M = M4.chain(tilt, M4.T(cx, cy, zc), M4.RY(cx * 0.09), M4.RX(-cy * 0.09), M4.RX(PI / 2));
      B.lathe([[0, -0.06], [rs * 0.97, -0.06], [rs * 0.97, 0.02], [0, 0.02]], 6, MAT.mirror, M, { flat: true, gens: 0 });
    }
    var cells = [], q, r;
    for (q = -2; q <= 2; q++) for (r = -2; r <= 2; r++) {
      var s3 = -q - r; if (Math.abs(s3) > 2 || (q === 0 && r === 0)) continue;
      cells.push([rs * 1.5 * q, rs * Math.sqrt(3) * (r + q / 2), q]);
    }

    B.part({ name: 'bus', label: 'SPACECRAFT BUS', order: 0, explode: [0, -1.6, 0] });
    B.box(1.4, 0.65, 1.4, MAT.gold, M4.T(0, -2.75, 0));
    B.panel(2.6, 0.9, MAT.solar, M4.chain(M4.T(0, -2.95, -1.35), M4.RX(0.25)), { gx: 8, gz: 3 });
    B.lathe([[0, 0], [0.32, 0.12], [0.34, 0.14]], 24, MAT.white, M4.chain(M4.T(0.65, -3.15, 0.6), M4.RX(PI)), { gens: 3 });
    B.anchor('bus', 0.7, -2.75, 0.7);

    B.part({ name: 'shield', label: 'SUNSHIELD · 5 LAYERS', order: 0.18, explode: [0, -0.6, 0], pivot: [0, -2.0, 0],
      motion: function (s) { var u = 0.06 + 0.94 * s.deploy; return M4.S(u, 1, u); } });
    for (k = 0; k < 5; k++) {
      var y = -2.25 + k * 0.11, sc = 1 - k * 0.05;
      B.lathe([[0, 0], [3.2 * sc, 0]], 6, MAT.kapton, M4.chain(M4.T(0, y, 0.1), M4.S(1.45, 1, 1)), { flat: true, gens: 0 });
    }
    for (i = 0; i < 6; i++) {
      var aa = i / 6 * TAU;
      B.strut([0, -2.3, 0.1], [Math.cos(aa) * 3.2 * 1.45, -2.28, Math.sin(aa) * 3.2 + 0.1], 0.03, MAT.metal, null, { segs: 4 });
    }
    B.anchor('shield', 3.3, -1.9, 0.6);

    B.part({ name: 'tower', label: 'DEPLOYABLE TOWER', order: 0.32, explode: [0, -0.9, 0] });
    B.strut([0, -2.0, -0.35], [0, -0.2, -0.75], 0.12, MAT.black, null, { segs: 12 });
    B.box(1.1, 1.3, 0.8, MAT.black, M4.chain(tilt, M4.T(0, 0, -0.85)));
    B.anchor('isim', 0.55, 0.3, -0.9);

    B.part({ name: 'backplane', label: 'BACKPLANE · COMPOSITE', order: 0.4, explode: [0, 0, -1.2] });
    for (i = 0; i < 6; i++) {
      var ba = i / 6 * TAU + PI / 6;
      B.strut(M4.pt(tilt, 0, 0, -0.45), M4.pt(tilt, Math.cos(ba) * 2.2, Math.sin(ba) * 2.2, -0.35), 0.05, MAT.black);
    }
    B.lathe([[0.25, 0], [0.25, 0.7], [0.32, 0.72]], 20, MAT.black, M4.chain(tilt, M4.RX(PI / 2)), { gens: 2 });

    B.part({ name: 'primary', label: 'PRIMARY MIRROR · 18 SEGMENTS · Ø 6.5 m', order: 0.55, explode: [0, 0, 1.8], axis: [0, 1, 0] });
    for (i = 0; i < cells.length; i++) if (Math.abs(cells[i][2]) < 2) seg(cells[i][0], cells[i][1]);
    B.anchor('primary', 0, 1.6, 0.2);
    var hinge = rs * 1.5 * 1.5;                              /* between the second and third columns */
    B.part({ name: 'wingL', label: 'MIRROR WINGS · FOLD OUT', order: 0.68, explode: [-1.0, 0, 0.6], pivot: M4.pt(tilt, -hinge, 0, 0),
      motion: function (s) { return M4.RA(0, Math.cos(0.28), -Math.sin(0.28), -(1 - s.deploy) * 1.9); } });
    for (i = 0; i < cells.length; i++) if (cells[i][2] === -2) seg(cells[i][0], cells[i][1]);
    B.part({ name: 'wingR', order: 0.72, explode: [1.0, 0, 0.6], pivot: M4.pt(tilt, hinge, 0, 0),
      motion: function (s) { return M4.RA(0, Math.cos(0.28), -Math.sin(0.28), (1 - s.deploy) * 1.9); } });
    for (i = 0; i < cells.length; i++) if (cells[i][2] === 2) seg(cells[i][0], cells[i][1]);

    B.part({ name: 'secondary', label: 'SECONDARY MIRROR · TRIPOD', order: 0.86, explode: [0, 0, 1.6] });
    var F = M4.pt(tilt, 0, 0, 3.1);
    B.strut(M4.pt(tilt, 0, 1.95, 0), F, 0.035, MAT.black);
    B.strut(M4.pt(tilt, -1.7, -1.0, 0), F, 0.035, MAT.black);
    B.strut(M4.pt(tilt, 1.7, -1.0, 0), F, 0.035, MAT.black);
    B.lathe([[0, 0], [0.36, 0.02], [0.36, 0.1], [0, 0.1]], 24, MAT.mirror, M4.chain(tilt, M4.T(0, 0, 3.12), M4.RX(PI / 2)), { gens: 0 });
    B.anchor('secondary', F[0], F[1], F[2]);

    return {
      id: 'telescope', geo: finalize(B),
      lights: [{ part: 'bus', pos: [0.72, -2.4, 0.72], col: [0.4, 1, 0.6], size: 8, blink: 1.4 }],
      title: 'DEEP-FIELD SPACE TELESCOPE', sub: 'METHOD · ALIGN, TEST, VERIFY',
      specs: ['APERTURE · 6.5 m · 18 SEGMENTS', 'WAVEBAND · 0.6–28 μm', 'L2 HALO ORBIT · 40 K'],
      view: { fov: 30, yaw0: 0.65, yaw1: -0.35, pitch: -0.22, fit: 0.9, ty: 0.05 }
    };
  }

  /* 5 · interstellar vessel: keel, spin ring, tanks, radiators, drive */
  function mStarship() {
    var B = new Builder(), i, a;
    var X = M4.RZ(-PI / 2);                                    /* lathe axis +Y -> +X */
    function onX(x) { return M4.chain(M4.T(x, 0, 0), X); }

    B.part({ name: 'keel', label: 'KEEL TRUSS · 14 m', order: 0, explode: [0, 1.4, 0], axis: [1, 0, 0] });
    B.truss([-5.0, 0, 0], [4.6, 0, 0], 0.5, MAT.metal);

    B.part({ name: 'bridge', label: 'COMMAND MODULE · BRIDGE', order: 0.12, explode: [2.2, 0, 0], axis: [1, 0, 0] });
    B.lathe([[0, 0], [0.62, 0], [0.74, 0.25], [0.74, 1.0], [0.62, 1.45], [0.36, 1.78], [0, 1.9]], 36, MAT.white, onX(4.5), { gens: 4 });
    B.lathe([[0.745, 0.55], [0.745, 0.72]], 36, MAT.window, onX(4.5), { gens: 0 });
    B.lathe([[0, 0], [1.15, 0.22], [1.2, 0.28], [0, 0.32]], 40, MAT.metal, onX(6.55), { gens: 6 });
    B.anchor('bridge', 5.2, 0.75, 0);

    var hub = 1.4;
    B.part({ name: 'ring', label: 'HABITAT RING · 1 g AT 2 rpm', order: 0.3, explode: [0, 0, 2.6], pivot: [hub, 0, 0], axis: [0, 1, 0],
      motion: function (s) { return M4.RX(0.4 + s.t * 0.16 * s.power); } });
    B.torus(2.7, 0.34, 72, 14, MAT.white, onX(hub));
    for (i = 0; i < 24; i++) {
      a = i / 24 * TAU;
      B.box(0.06, 0.1, 0.28, MAT.window, M4.chain(M4.T(hub, 0, 0), M4.RX(a), M4.T(0, 3.04, 0)), { lines: false });
    }
    for (i = 0; i < 4; i++) {
      a = i / 4 * TAU + PI / 4;
      B.strut([hub, Math.cos(a) * 0.45, Math.sin(a) * 0.45], [hub, Math.cos(a) * 2.4, Math.sin(a) * 2.4], 0.09, MAT.metal, null, { segs: 10 });
    }
    B.cyl(0.55, 0.9, 28, MAT.metal, onX(hub - 0.45), { gens: 4 });
    B.anchor('ring', hub, 2.9, 0.6);

    B.part({ name: 'tanks', label: 'PROPELLANT · 6 TANKS · MLI', order: 0.48, explode: [0, -1.8, 0] });
    for (i = 0; i < 6; i++) {
      a = (i % 3) / 3 * TAU + (i >= 3 ? PI / 3 : 0);
      var tx = i < 3 ? -1.1 : -2.35;
      B.sphere(0.56, 24, MAT.gold, M4.T(tx, Math.cos(a) * 0.62, Math.sin(a) * 0.62));
    }
    B.anchor('tanks', -1.7, 0.9, 0.6);

    B.part({ name: 'rads', label: 'RADIATORS · 2 × 40 m²', order: 0.64, explode: [0, 0, 0], pivot: [-2.9, 0, 0],
      motion: function (s) { return M4.S(1, 1, 0.05 + 0.95 * s.deploy); } });
    for (var sd = -1; sd <= 1; sd += 2) {
      B.box(2.6, 0.04, 3.4, MAT.radiator, M4.T(-2.9, 0, sd * 2.05));
      B.strut([-4.15, 0, sd * 0.3], [-4.15, 0, sd * 3.75], 0.04, MAT.metal);
      B.strut([-1.65, 0, sd * 0.3], [-1.65, 0, sd * 3.75], 0.04, MAT.metal);
    }
    B.anchor('rads', -2.9, 0, 3.6);

    B.part({ name: 'reactor', label: 'FISSION REACTOR · SHADOW SHIELD', order: 0.78, explode: [-1.8, 0, 0], axis: [-1, 0, 0] });
    B.lathe([[0, 0], [0.95, 0], [0.55, 0.65], [0, 0.65]], 36, MAT.dark, M4.chain(M4.T(-4.35, 0, 0), M4.RZ(PI / 2)), { gens: 4 });
    B.cyl(0.42, 0.9, 24, MAT.metal, M4.chain(M4.T(-5.0, 0, 0), M4.RZ(PI / 2)), { gens: 4 });
    B.anchor('reactor', -4.7, 0.6, 0);

    B.part({ name: 'drive', label: 'ION DRIVE · 4 THRUSTERS', order: 0.9, explode: [-2.4, 0, 0], axis: [-1, 0, 0] });
    for (i = 0; i < 4; i++) {
      a = i / 4 * TAU + PI / 4;
      B.lathe([[0.34, 0], [0.3, 0.3], [0.2, 0.55], [0.16, 0.62]], 22, MAT.bell, M4.chain(M4.T(-5.85, Math.cos(a) * 0.55, Math.sin(a) * 0.55), M4.RZ(-PI / 2)), { gens: 0 });
    }
    B.box(0.5, 1.5, 1.5, MAT.metal, M4.T(-5.35, 0, 0));
    B.part({ name: 'plume', order: 1, plume: true });
    for (i = 0; i < 4; i++) {
      a = i / 4 * TAU + PI / 4;
      B.lathe([[0.30, 0], [0.42, -1.8], [0.5, -4.5], [0.4, -7.5]], 18, MAT.white, M4.chain(M4.T(-5.85, Math.cos(a) * 0.55, Math.sin(a) * 0.55), M4.RZ(-PI / 2)), { lines: false });
    }

    var lights = [
      { part: 'bridge', pos: [6.7, 0, 1.2], col: [1, 1, 1], size: 12, blink: 2.0 },
      { part: 'rads', pos: [-2.9, 0, 3.75], col: [0.2, 1, 0.4], size: 11, blink: 1.3 },
      { part: 'rads', pos: [-2.9, 0, -3.75], col: [1, 0.15, 0.1], size: 11, blink: 1.3, phase: 0.5 }
    ];
    for (i = 0; i < 4; i++) { a = i / 4 * TAU + PI / 4; lights.push({ part: 'drive', pos: [-6.47, Math.cos(a) * 0.55, Math.sin(a) * 0.55], col: [0.45, 0.7, 1], size: 28, engine: true }); }
    return {
      id: 'starship', geo: finalize(B), lights: lights, plumeTint: [[0.75, 0.9, 1], [0.35, 0.55, 1]],
      title: 'ICV-7 · INTERSTELLAR VESSEL', sub: 'BUILT ON ENGINEERING · CREWED BY CURIOSITY',
      specs: ['LENGTH 14 m · SPIN RING Ø 6 m', 'DRIVE · 4 ION THRUSTERS · 90 mN', 'POWER · 1 MWe FISSION'],
      engineAt: 0.88,
      view: { fov: 30, yaw0: -0.35, yaw1: 0.65, pitch: -0.32, fit: 0.88, ty: 0 }
    };
  }

  /* 6 · deep-space relay probe for the contact chapter */
  function mProbe() {
    var B = new Builder(), i, a;
    B.part({ name: 'bus', label: 'BUS · 10 BAYS · MLI', order: 0, explode: [0, -1.2, 0] });
    B.lathe([[0, -0.5], [0.95, -0.5], [0.95, 0], [0, 0]], 10, MAT.gold, null, { flat: true, gens: 10 });
    B.cyl(0.5, 0.35, 24, MAT.white, M4.T(0, -0.85, 0), { gens: 0 });
    for (i = 0; i < 4; i++) { a = i / 4 * TAU; B.cyl(0.05, 0.14, 10, MAT.metal, M4.chain(M4.T(Math.cos(a) * 0.98, -0.25, Math.sin(a) * 0.98), M4.RZ(PI / 2 * Math.cos(a))), { gens: 0 }); }
    B.anchor('bus', 0.95, -0.25, 0);

    B.part({ name: 'dish', label: 'HIGH-GAIN ANTENNA · Ø 3.7 m · X-BAND', order: 0.25, explode: [0, 1.6, 0] });
    B.lathe([[0, 0.02], [0.6, 0.06], [1.2, 0.2], [1.75, 0.44], [1.85, 0.48], [1.85, 0.52]], 48, MAT.white, null, { gens: 12, rings: [2, 3] });
    for (i = 0; i < 3; i++) { a = i / 3 * TAU; B.strut([Math.cos(a) * 1.3, 0.25, Math.sin(a) * 1.3], [0, 1.35, 0], 0.025, MAT.dark); }
    B.cyl(0.12, 0.3, 16, MAT.metal, M4.T(0, 1.3, 0), { gens: 0 });
    B.anchor('dish', 1.85, 0.5, 0);

    B.part({ name: 'rtg', label: 'POWER · 3 RTGs ON BOOM', order: 0.45, explode: [-1.4, 0, 0], axis: [-1, 0, 0] });
    B.truss([-0.9, -0.3, 0], [-3.6, -0.55, 0], 0.22, MAT.metal);
    for (i = 0; i < 3; i++) {
      var x = -1.8 - i * 0.7, Mr = M4.chain(M4.T(x, -0.47 - i * 0.03, 0), M4.RZ(PI / 2));
      B.cyl(0.17, 0.5, 18, MAT.dark, M4.chain(Mr, M4.T(0, -0.25, 0)), { gens: 0 });
      for (var f = 0; f < 6; f++) B.box(0.02, 0.48, 0.12, MAT.dark, M4.chain(Mr, M4.RY(f / 6 * PI), M4.T(0, 0, 0.22)), { lines: false });
    }
    B.anchor('rtg', -2.5, -0.5, 0);

    B.part({ name: 'sci', label: 'SCAN PLATFORM · CAMERAS & SPECTROMETERS', order: 0.62, explode: [1.4, 0, 0], axis: [1, 0, 0] });
    B.truss([0.9, -0.3, 0.2], [2.9, -0.4, 0.6], 0.2, MAT.metal);
    B.box(0.55, 0.4, 0.5, MAT.white, M4.T(3.15, -0.4, 0.62));
    B.cyl(0.11, 0.42, 16, MAT.black, M4.chain(M4.T(3.15, -0.42, 0.87), M4.RX(PI / 2)), { gens: 0 });
    B.cyl(0.07, 0.32, 14, MAT.lens, M4.chain(M4.T(3.3, -0.25, 0.87), M4.RX(PI / 2)), { gens: 0 });
    B.anchor('sci', 3.2, -0.4, 0.62);

    B.part({ name: 'mag', label: 'MAGNETOMETER BOOM · 13 m', order: 0.78, explode: [0, 0, 0], pivot: [0, -0.3, -0.9],
      motion: function (s) { return M4.S(1, 1, 0.04 + 0.96 * s.deploy); } });
    B.truss([0, -0.3, -0.9], [0.4, -0.35, -6.4], 0.14, MAT.white);
    B.box(0.2, 0.2, 0.3, MAT.dark, M4.T(0.4, -0.35, -6.5));
    B.anchor('mag', 0.4, -0.35, -6.4);

    return {
      id: 'probe', geo: finalize(B),
      lights: [
        { part: 'dish', pos: [0, 1.48, 0], col: [0.55, 0.85, 1], size: 18, blink: 0, power: true },
        { part: 'bus', pos: [0.96, -0.1, 0.3], col: [1, 0.25, 0.15], size: 9, blink: 1.7 }
      ],
      packets: { from: [0, 1.5, 0], dir: [0, 1, 0], len: 9, n: 5 },
      title: 'DSR-1 · DEEP-SPACE RELAY', sub: 'CONTACT · THE LINK IS OPEN',
      specs: ['X-BAND · 8.4 GHz · 160 kbps', 'RANGE · 24 BILLION km', 'POWER · 3 × RTG · 470 W'],
      view: { fov: 30, yaw0: 0.5, yaw1: -0.3, pitch: -0.18, fit: 1.5, ty: 0, tiltX: -0.45, tiltZ: 0.6, center: [0, 0.1, -0.4], radius: 3.4, sy: 0.30 }
    };
  }

  /* ==== colour of a star from its temperature (K) ======================== */
  function kelvin(T) {
    var t = T / 100, r, g, b;
    if (t <= 66) { r = 255; g = 99.47 * Math.log(t) - 161.12; } else { r = 329.7 * Math.pow(t - 60, -0.1332); g = 288.12 * Math.pow(t - 60, -0.0755); }
    if (t >= 66) b = 255; else if (t <= 19) b = 0; else b = 138.52 * Math.log(t - 10) - 305.04;
    return [clamp(r, 0, 255) / 255, clamp(g, 0, 255) / 255, clamp(b, 0, 255) / 255];
  }

  /* The page is read in six chapters; each one builds its own craft. The
     Method section is left as a rest between chapters: its defect board is
     a dense, solid instrument and nothing should move behind it. */
  var CHAPTERS = [
    { build: mRocket, from: '#start', to: '.journey', side: 1 },
    { build: mStation, from: '#sap-tax', to: '#expert-track', side: -1 },
    { build: mRover, from: '#impact', to: '#projects', side: 1 },
    { build: mTelescope, from: '#delivered', to: '.workplace-section', side: -1 },
    { build: mStarship, from: '#about', to: '#academic', side: 1 },
    { build: mProbe, from: '#education', to: '#contact', side: 1 }
  ];

  function start() {
    if (api.removed || !d.body || d.querySelector('.fx-cosmos')) return;
    var canvas = d.getElementById('techCanvas');
    if (!canvas) { canvas = d.createElement('canvas'); d.body.insertBefore(canvas, d.body.firstChild); }
    var gl = null;
    try {
      gl = canvas.getContext('webgl2', { alpha: false, antialias: true, depth: true, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
    } catch (e) { gl = null; }
    if (!gl) return;
    canvas.classList.add('fx-cosmos');
    canvas.setAttribute('aria-hidden', 'true');
    var hud = d.createElement('canvas');
    hud.className = 'fx-cosmos-hud';
    hud.setAttribute('aria-hidden', 'true');
    canvas.parentNode.insertBefore(hud, canvas.nextSibling);
    var hx = hud.getContext('2d');
    var styleEl = d.createElement('style');
    styleEl.textContent =
      '.fx-cosmos,.fx-cosmos-hud{position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;opacity:0;transition:opacity 1.2s ease}' +
      '.fx-cosmos{z-index:-999}.fx-cosmos-hud{z-index:-998}' +
      '.fx-cosmos.on,.fx-cosmos-hud.on{opacity:1}' +
      '@media print{.fx-cosmos,.fx-cosmos-hud{display:none!important}}' +
      '@media (forced-colors:active),(prefers-contrast:more){.fx-cosmos,.fx-cosmos-hud{display:none!important}}';
    d.head.appendChild(styleEl);

    var R0 = rng(0x51ce + (location.pathname.length * 97));
    var vw = 0, vh = 0, dpr = 1, dprCap = Math.min(w.devicePixelRatio || 1, 1.75), maxScroll = 1, kSky = 0.05, skyH = 1, skyRange = 0;
    var small = false, light = false, running = false, raf = 0, lastT = 0, clock = 0, frameAvg = 16, slowFor = 0;
    var P = {}, skyTex = null, skyFbo = null, skyW = 0, skyHt = 0, starBuf = null, starVao = null, layers = [];
    var quadBuf = null, quadVao = null, glowBuf = null, glowVao = null, glowData = new Float32Array(64 * 8);
    var models = [], meteors = [], nextSpawn = 1.2, ptr = { x: 0, y: 0, tx: 0, ty: 0 }, chapterTick = 0;

    /* ---- stars ------------------------------------------------------------ */
    function bandDensity(x, y) {                    /* the Milky Way band, as in the sky shader */
      var A = vw / vh, qx = x / vh, qy = y / vh;
      var p0x = -0.15 * A, p0y = 1.02, dx = 1.3 * A, dy = -1.04, l = Math.hypot(dx, dy);
      dx /= l; dy /= l;
      var dist = (qx - p0x) * -dy + (qy - p0y) * dx;
      return Math.exp(-Math.pow(dist / 0.25, 2) * 1.5);
    }
    function buildStars() {
      var area = vw * vh, total = clamp(Math.round(area / (small ? 1300 : 900)), 400, 1900);
      var specs = [
        { k: kSky * 0.55, wrap: vh + 60, n: Math.round(total * 0.42), band: false, bright: 0.8 },
        { k: kSky, wrap: skyH + 60, n: Math.round(total * 0.48 * skyH / vh), band: true, bright: 1.0 },
        { k: kSky * 1.7, wrap: vh + 60, n: Math.round(total * 0.10), band: false, bright: 1.25 }
      ];
      var data = [], off = 0;
      layers = [];
      for (var L = 0; L < specs.length; L++) {
        var S = specs[L], made = 0, guard = 0;
        while (made < S.n && guard++ < S.n * 8) {
          var x = R0() * vw, y = R0() * S.wrap;
          if (S.band && R0() > 0.35 + 0.65 * bandDensity(x, y)) continue;
          var m = Math.pow(R0(), 3.4), size = 0.5 + m * 1.9, mag = (0.22 + 0.78 * m) * S.bright;
          if (R0() < 0.0035 * (L === 2 ? 2 : 1)) { size = 2.45 + R0() * 0.8; mag = 1.1; }
          var T = R0() < 0.12 ? 3000 + R0() * 1800 : (R0() < 0.25 ? 9000 + R0() * 16000 : 4800 + R0() * 3600);
          var c = kelvin(T); c = [lerp(c[0], 1, 0.25), lerp(c[1], 1, 0.25), lerp(c[2], 1, 0.25)];
          data.push(x, y, size, Math.min(mag, 1.3), R0(), S.k, c[0], c[1], c[2]);
          made++;
        }
        layers.push({ first: off, count: made, wrap: S.wrap, k: S.k });
        off += made;
      }
      if (!starBuf) { starBuf = gl.createBuffer(); starVao = gl.createVertexArray(); }
      gl.bindVertexArray(starVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, starBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      var pr = P.star.p, st = 36;
      attr(pr, 'aPos', 2, st, 0); attr(pr, 'aProp', 4, st, 8); attr(pr, 'aCol', 3, st, 24);
      gl.bindVertexArray(null);
    }
    function attr(prog, name, size, stride, offset) {
      var loc = gl.getAttribLocation(prog, name);
      if (loc < 0) return;
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset);
    }

    /* ---- meteors ----------------------------------------------------------
       One radiant above the top right corner. Each meteor is placed so that
       it is born and burns out inside the frame. */
    function spawnMeteor() {
      var bolide = R0() < 0.14, rad = [vw * 1.1, -vh * 0.32], sc = clamp(vw / 1440, 0.55, 1.4);
      for (var tries = 0; tries < 12; tries++) {
        var sx = vw * (0.04 + R0() * 0.9), sy = vh * (0.04 + R0() * 0.5);
        var dx = sx - rad[0], dy = sy - rad[1], l = Math.hypot(dx, dy); dx /= l; dy /= l;
        var j = (R0() - 0.5) * 0.10, c = Math.cos(j), s = Math.sin(j), ddx = dx * c - dy * s, ddy = dx * s + dy * c;
        var speed = (bolide ? 620 : 820 + R0() * 900) * sc;
        var life = bolide ? 1.5 + R0() * 0.7 : 0.45 + R0() * 0.65;
        var m = 48, tx = ddx > 0 ? (vw - m - sx) / ddx : (m - sx) / ddx, ty = ddy > 0 ? (vh * 0.92 - sy) / ddy : (m - sy) / ddy;
        var maxTravel = Math.min(tx, ty), travel = speed * life * 0.875;
        if (travel > maxTravel) { travel = maxTravel; life = travel / (speed * 0.875); }
        if (travel < (bolide ? 260 : 150) * sc) continue;
        var tint = R0() < 0.6 ? [0.62, 1.0, 0.78] : [1.0, 0.86, 0.62];
        meteors.push({
          sx: sx, sy: sy, dx: ddx, dy: ddy, speed: speed, life: life, travel: travel, age: 0, seed: R0() * 100,
          tail: clamp(travel * 0.5, 80 * sc, (bolide ? 460 : 300) * sc), width: (bolide ? 2.3 : 1.05 + R0() * 0.6) * sc,
          headR: (bolide ? 3.8 : 1.9 + R0() * 0.9) * sc, peak: bolide ? 1.7 : 0.62 + R0() * 0.5,
          flare: bolide ? 0.6 + R0() * 0.25 : (R0() < 0.3 ? 0.7 + R0() * 0.2 : -1),
          persist: bolide ? 1.0 + R0() * 0.6 : 0.22 + R0() * 0.3, train: bolide ? 0.30 : 0.05 + R0() * 0.06,
          frags: bolide && R0() < 0.65 ? 1 + (R0() < 0.4 ? 1 : 0) : 0, tint: tint, bolide: bolide
        });
        return;
      }
    }
    function meteorState(M) {
      var f = clamp(M.age / M.life, 0, 1);
      var along = M.travel * (f * 1.25 - 0.25 * f * f);
      var I = M.peak * sstep(0, 0.16, f) * (1 - sstep(0.74, 1, f)) * (0.86 + 0.14 * Math.sin(M.age * 83 + M.seed));
      if (M.flare > 0) I += M.peak * 1.5 * Math.exp(-Math.pow((f - M.flare) / 0.045, 2));
      return { along: along, I: I, dead: Math.max(0, M.age - M.life), f: f };
    }

    /* ---- chapters ---------------------------------------------------------- */
    var heroText = null;
    function measureChapters() {
      var sy = w.scrollY || 0;
      var ht = d.querySelector('.hero-v7-left');
      if (ht) { var hr = ht.getBoundingClientRect(); heroText = [hr.left - 8, hr.top + sy - 8, hr.right + 8, hr.bottom + sy + 8]; }
      maxScroll = Math.max(1, (d.documentElement.scrollHeight || d.body.scrollHeight) - vh);
      for (var i = 0; i < models.length; i++) {
        var m = models[i], a = d.querySelector(m.ch.from), b = d.querySelector(m.ch.to);
        if (!a || !b) { m.a = m.b = -1; continue; }
        var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
        m.a = ra.top + sy - vh * 0.78;
        m.b = rb.bottom + sy - vh * 0.62;
        if (m.b - m.a < vh * 0.8) m.b = m.a + vh * 0.8;
      }
    }

    /* ---- GPU resources ------------------------------------------------------ */
    var A_SOLID = ['aPos', 'aNrm', 'aUV', 'aB', 'aMat'];
    function buildPrograms() {
      P.skygen = program(gl, VS_FULL, FS_SKYGEN);
      P.sky = program(gl, VS_FULL, FS_SKY);
      P.star = program(gl, VS_STAR, FS_STAR, ['aPos', 'aProp', 'aCol']);
      P.meteor = program(gl, VS_QUAD, FS_METEOR, ['aC']);
      P.solid = program(gl, VS_SOLID, FS_SOLID, A_SOLID);
      P.ghost = program(gl, VS_SOLID, FS_GHOST, A_SOLID);
      P.plume = program(gl, VS_SOLID, FS_PLUME, A_SOLID);
      P.line = program(gl, VS_LINE, FS_LINE, ['aPos', 'aT']);
      P.glow = program(gl, VS_GLOW, FS_GLOW, ['aPos', 'aCol', 'aSize']);
      P.empty = gl.createVertexArray();
      quadVao = gl.createVertexArray(); gl.bindVertexArray(quadVao);
      quadBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
      glowVao = gl.createVertexArray(); gl.bindVertexArray(glowVao);
      glowBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, glowBuf);
      gl.bufferData(gl.ARRAY_BUFFER, glowData.byteLength, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 12);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 32, 28);
      gl.bindVertexArray(null);
    }
    function uploadModels() {
      models = [];
      for (var i = 0; i < CHAPTERS.length; i++) {
        var spec = CHAPTERS[i].build(), g = spec.geo;
        var vaoS = gl.createVertexArray(); gl.bindVertexArray(vaoS);
        var vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, g.V, gl.STATIC_DRAW);
        var off = [0, 12, 24, 32, 36], sz = [3, 3, 2, 1, 1];
        for (var k = 0; k < 5; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, sz[k], gl.FLOAT, false, 40, off[k]); }
        var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.I, gl.STATIC_DRAW);
        var vaoL = gl.createVertexArray(); gl.bindVertexArray(vaoL);
        var lb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, lb); gl.bufferData(gl.ARRAY_BUFFER, g.L, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0);
        gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 12);
        gl.bindVertexArray(null);
        var byName = {};
        for (k = 0; k < g.parts.length; k++) byName[g.parts[k].name] = k;
        var c = spec.view.center || [(g.lo[0] + g.hi[0]) / 2, (g.lo[1] + g.hi[1]) / 2, (g.lo[2] + g.hi[2]) / 2];
        var r = spec.view.radius || 0.5 * Math.hypot(g.hi[0] - g.lo[0], g.hi[1] - g.lo[1], g.hi[2] - g.lo[2]);
        models.push({ idx: i, ch: CHAPTERS[i], spec: spec, vaoS: vaoS, vaoL: vaoL, bufs: [vb, ib, lb], byName: byName, c: c, r: r,
          a: -1, b: -1, mats: [], st: [], VP: null, base: null, eye: null });
      }
    }
    function renderSky() {
      var scale = small ? 0.5 : 0.6, maxT = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;
      skyW = Math.min(maxT, Math.ceil(vw * scale)); skyHt = Math.min(maxT, Math.ceil(skyH * scale));
      if (!skyTex) { skyTex = gl.createTexture(); skyFbo = gl.createFramebuffer(); }
      gl.bindTexture(gl.TEXTURE_2D, skyTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, skyW, skyHt, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, skyFbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, skyTex, 0);
      gl.viewport(0, 0, skyW, skyHt);
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      gl.useProgram(P.skygen.p);
      gl.uniform2f(P.skygen.u('uSize'), skyW, skyHt);
      gl.uniform1f(P.skygen.u('uScale'), skyW / vw);
      gl.uniform1f(P.skygen.u('uVW'), vw); gl.uniform1f(P.skygen.u('uVH'), vh);
      gl.uniform1f(P.skygen.u('uH'), skyH); gl.uniform1f(P.skygen.u('uSeed'), 7.31);
      gl.bindVertexArray(P.empty);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    /* ---- layout ------------------------------------------------------------ */
    function resize() {
      var nw = Math.max(1, root.clientWidth || w.innerWidth), nh = Math.max(1, w.innerHeight);
      var budget = 3.4e6, nd = Math.min(dprCap, Math.sqrt(budget / (nw * nh)));
      nd = Math.max(1, nd);
      var changedSize = nw !== vw || Math.abs(nh - vh) > 120;
      vw = nw; vh = nh; dpr = nd; small = vw < 760;
      canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
      hud.width = Math.round(vw * dpr); hud.height = Math.round(vh * dpr);
      measureChapters();
      if (changedSize || !skyTex) {
        kSky = clamp(1.2 * vh / maxScroll, 0.015, 0.08);
        skyRange = maxScroll * kSky; skyH = vh + skyRange;
        renderSky();
        buildStars();
      }
    }

    /* ---- per-frame ------------------------------------------------------------ */
    function blendEmit() {
      gl.enable(gl.BLEND);
      if (light) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); else gl.blendFunc(gl.ONE, gl.ONE);
    }
    function colMaskUniform(prog) {
      var colHalf = small ? vw / 2 : Math.min(vw, 1360) / 2 - 30;
      gl.uniform3f(prog.u('uCol'), vw / 2, colHalf, small ? 0.42 : (light ? 0.5 : 0.52));
    }
    function maskAt(x) {
      var colHalf = small ? vw / 2 : Math.min(vw, 1360) / 2 - 30, dim = small ? 0.42 : (light ? 0.5 : 0.52);
      return lerp(dim, 1, sstep(colHalf - 90, colHalf + 70, Math.abs(x - vw / 2)));
    }

    function drawSky(scroll) {
      gl.useProgram(P.sky.p);
      blendEmit();
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, skyTex);
      gl.uniform1i(P.sky.u('uTex'), 0);
      gl.uniform2f(P.sky.u('uRes'), canvas.width, canvas.height);
      gl.uniform1f(P.sky.u('uDpr'), dpr); gl.uniform1f(P.sky.u('uVW'), vw); gl.uniform1f(P.sky.u('uH'), skyH);
      gl.uniform1f(P.sky.u('uOff'), Math.min(scroll * kSky, skyRange)); gl.uniform1f(P.sky.u('uGain'), light ? 1.0 : 1.0);
      gl.uniform1f(P.sky.u('uLight'), light ? 1 : 0);
      gl.bindVertexArray(P.empty);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function drawStars(scroll, motion) {
      gl.useProgram(P.star.p);
      blendEmit();
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, skyTex);
      gl.uniform1i(P.star.u('uSky'), 0);
      gl.uniform2f(P.star.u('uView'), vw, vh);
      gl.uniform1f(P.star.u('uScroll'), scroll); gl.uniform1f(P.star.u('uTime'), clock);
      gl.uniform1f(P.star.u('uDpr'), dpr); gl.uniform1f(P.star.u('uSkyOff'), Math.min(scroll * kSky, skyRange)); gl.uniform1f(P.star.u('uH'), skyH);
      gl.uniform1f(P.star.u('uMotion'), motion ? 1 : 0);
      gl.uniform2f(P.star.u('uPtr'), ptr.x, ptr.y);
      gl.uniform1f(P.star.u('uLight'), light ? 1 : 0);
      gl.bindVertexArray(starVao);
      for (var i = 0; i < layers.length; i++) {
        gl.uniform1f(P.star.u('uWrap'), layers[i].wrap);
        gl.drawArrays(gl.POINTS, layers[i].first, layers[i].count);
      }
    }
    function drawMeteors(dt, scroll, motion) {
      if (!motion) { meteors.length = 0; return; }
      var hero = scroll < vh * 0.85;
      nextSpawn -= dt;
      if (nextSpawn <= 0) {
        if (meteors.length < (hero ? 2 : 1)) spawnMeteor();
        nextSpawn = hero ? 2.2 + R0() * 2.6 : 7 + R0() * 6;
      }
      if (!meteors.length) return;
      gl.useProgram(P.meteor.p);
      blendEmit();
      var u = P.meteor.u;
      gl.uniform2f(u('uView'), vw, vh); gl.uniform2f(u('uRes'), canvas.width, canvas.height); gl.uniform1f(u('uDpr'), dpr);
      gl.uniform1f(u('uTime'), clock); gl.uniform1f(u('uLight'), light ? 1 : 0);
      if (hero && heroText) gl.uniform4f(u('uQuiet'), heroText[0], heroText[1] - scroll, heroText[2], heroText[3] - scroll);
      else { var ch = small ? vw / 2 : Math.min(vw, 1360) / 2 - 30; gl.uniform4f(u('uQuiet'), vw / 2 - ch, -1e4, vw / 2 + ch, 1e4); }
      gl.bindVertexArray(quadVao);
      for (var i = meteors.length - 1; i >= 0; i--) {
        var M = meteors[i]; M.age += dt;
        var S = meteorState(M);
        if (S.dead > M.persist * 3.2 + 0.3) { meteors.splice(i, 1); continue; }
        var hx0 = M.sx + M.dx * S.along, hy0 = M.sy + M.dy * S.along;
        var pad = Math.max(M.headR * 16, M.width * (1.1 + M.persist * 2.4 * 3.4) * 2.2 + 30);
        gl.uniform4f(u('uRect'), Math.min(M.sx, hx0) - pad, Math.min(M.sy, hy0) - pad, Math.max(M.sx, hx0) + pad, Math.max(M.sy, hy0) + pad);
        gl.uniform2f(u('uHead'), hx0, hy0); gl.uniform2f(u('uDir'), M.dx, M.dy);
        gl.uniform1f(u('uTrav'), S.along); gl.uniform1f(u('uTail'), M.tail); gl.uniform1f(u('uWidth'), M.width);
        gl.uniform1f(u('uI'), S.I); gl.uniform1f(u('uHeadR'), M.headR); gl.uniform1f(u('uSpeed'), M.speed);
        gl.uniform1f(u('uDead'), S.dead); gl.uniform1f(u('uPersist'), M.persist); gl.uniform1f(u('uTrain'), M.train);
        gl.uniform1f(u('uSeed'), M.seed); gl.uniform3f(u('uTint'), M.tint[0], M.tint[1], M.tint[2]);
        var fr = [0, 0, 0, 0, 0, 0];
        if (M.frags && M.flare > 0) {
          var tf = M.age - M.flare * M.life;
          if (tf > 0) {
            for (var k = 0; k < M.frags; k++) {
              var sgn = k ? 1 : -1, lat = tf * (16 + k * 9) * sgn, back = tf * M.speed * (0.06 + k * 0.05);
              fr[k * 3] = hx0 - M.dx * back - M.dy * lat; fr[k * 3 + 1] = hy0 - M.dy * back + M.dx * lat;
              fr[k * 3 + 2] = Math.exp(-tf * 3.2) * 0.9 * (S.dead > 0 ? Math.exp(-S.dead * 6) : 1);
            }
          }
        }
        gl.uniform3fv(u('uFrag[0]'), fr);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }

    /* the state of one craft at chapter progress p */
    function craftState(m, p, motion) {
      var g = m.spec.geo, parts = g.parts, i;
      var s = { p: p, t: motion ? clock : 0, power: clamp((p - 0.80) / 0.08, 0, 1), deploy: easeInOut(clamp((p - 0.74) / 0.14, 0, 1)), lift: 0, thrust: 0 };
      if (m.spec.liftoff) {
        var lo = m.spec.liftoff, q = clamp((p - lo.at) / (1 - lo.at), 0, 1);
        s.lift = lo.h * q * q * q * (motion ? 1 : 0);
        s.thrust = sstep(lo.at - 0.05, lo.at, p) * (motion ? 1 : 0);
      }
      if (m.spec.engineAt) s.thrust = sstep(m.spec.engineAt - 0.02, m.spec.engineAt + 0.05, p) * 0.75;
      for (i = 0; i < parts.length; i++) {
        var o = parts[i].order;
        m.st[i] = {
          line: clamp((p - (0.03 + o * 0.40)) / 0.12, 0, 1),
          assemble: easeOut(clamp((p - (0.12 + o * 0.50)) / 0.16, 0, 1)),
          reveal: easeInOut(clamp((p - (0.17 + o * 0.50)) / 0.13, 0, 1))
        };
      }
      return s;
    }
    function placeCraft(m, s, motion) {
      var v = m.spec.view, fov = v.fov * PI / 180, side = m.ch.side;
      var yaw = lerp(v.yaw0, v.yaw1, easeInOut(s.p)) + (motion ? Math.sin(clock * 0.05 + m.idx * 1.7) * 0.04 : 0);
      m.base = M4.chain(M4.RY(yaw), M4.RX(v.tiltX || 0), M4.RZ(v.tiltZ || 0), M4.T(-m.c[0], -m.c[1], -m.c[2]));
      /* frame the craft against the narrower of the two fields of view */
      var half = Math.min(fov / 2, Math.atan(Math.tan(fov / 2) * vw / vh));
      var fit = v.fit * (small ? 1.12 : (vw / vh < 1.25 ? 1.3 : 1.22));
      /* wide screens: the craft stands in the margin beside the reading column */
      var colHalf = Math.min(vw, 1360) / 2 - 30, gutter = vw / 2 - colHalf, cx;
      if (!small && gutter >= 200) { cx = 0.5 + side * (colHalf + gutter * 0.45 - 60) / vw; fit *= 1.08; }
      else cx = 0.5 + side * (small ? 0.17 : clamp(0.26 + (vw / vh - 1.6) * 0.04, 0.21, 0.31));
      var sx = (cx - 0.5) * 2, sy = small ? 0.30 : (v.sy || 0.02);
      var dist = m.r / Math.sin(half) * fit;
      var eye = [0, dist * Math.sin(-v.pitch), dist * Math.cos(v.pitch)];
      var view = M4.look(eye, [0, (v.ty || 0) * m.r, 0], [0, 1, 0]);
      var proj = M4.persp(fov, vw / vh, dist * 0.15, dist * 3.5, sx, sy);
      m.VP = M4.mul(proj, view); m.eye = eye;
      var parts = m.spec.geo.parts;
      for (var i = 0; i < parts.length; i++) {
        var pt = parts[i], st = m.st[i], ex = 1 - st.assemble;
        var L = M4.T(pt.explode[0] * ex, pt.explode[1] * ex, pt.explode[2] * ex);
        if (pt.motion) L = M4.chain(L, M4.T(pt.pivot[0], pt.pivot[1], pt.pivot[2]), pt.motion(s), M4.T(-pt.pivot[0], -pt.pivot[1], -pt.pivot[2]));
        if (pt.parent && m.byName[pt.parent] !== undefined) L = M4.mul(m.mats[m.byName[pt.parent]].local, L);
        var W = (!pt.ground && s.lift) ? M4.chain(m.base, M4.T(0, s.lift, 0), L) : M4.mul(m.base, L);
        m.mats[i] = { local: L, world: W };
      }
    }
    var SUN = [-0.52, 0.58, 0.63];
    function sceneUniforms(prog, m, fade, s) {
      gl.useProgram(prog.p);
      gl.uniformMatrix4fv(prog.u('uVP'), false, m.VP);
      gl.uniform3f(prog.u('uCam'), m.eye[0], m.eye[1], m.eye[2]);
      gl.uniform3f(prog.u('uSun'), SUN[0], SUN[1], SUN[2]);
      gl.uniform3f(prog.u('uBg'), light ? 1 : 0, light ? 1 : 0, light ? 1 : 0);
      colMaskUniform(prog);
      gl.uniform1f(prog.u('uFade'), fade); gl.uniform1f(prog.u('uDpr'), dpr);
      gl.uniform1f(prog.u('uPower'), s.power); gl.uniform1f(prog.u('uTime'), clock);
      gl.uniform1f(prog.u('uLight'), light ? 1 : 0);
    }
    function drawCraft(m, p, fade, motion) {
      var s = craftState(m, p, motion);
      placeCraft(m, s, motion);
      var g = m.spec.geo, parts = g.parts, i, st, pt;
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);

      /* printed surfaces */
      gl.disable(gl.BLEND); gl.depthMask(true);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
      sceneUniforms(P.solid, m, fade, s);
      gl.uniform1f(P.solid.u('uEdgeGlow'), 1);
      gl.bindVertexArray(m.vaoS);
      for (i = 0; i < parts.length; i++) {
        pt = parts[i]; st = m.st[i];
        if (pt.plume || st.reveal <= 0.001 || !pt.iCount) continue;
        gl.uniformMatrix4fv(P.solid.u('uModel'), false, m.mats[i].world);
        gl.uniform1f(P.solid.u('uReveal'), st.reveal >= 0.999 ? 2 : st.reveal);
        gl.drawElements(gl.TRIANGLES, pt.iCount, gl.UNSIGNED_INT, pt.iOff * 4);
      }
      gl.disable(gl.POLYGON_OFFSET_FILL);

      /* holograms of what is still to print */
      gl.depthMask(false); blendEmit();
      sceneUniforms(P.ghost, m, fade, s);
      for (i = 0; i < parts.length; i++) {
        pt = parts[i]; st = m.st[i];
        var gh = st.line * (1 - st.reveal) * 0.9;
        if (pt.plume || gh < 0.01 || !pt.iCount) continue;
        gl.uniformMatrix4fv(P.ghost.u('uModel'), false, m.mats[i].world);
        gl.uniform1f(P.ghost.u('uReveal'), st.reveal); gl.uniform1f(P.ghost.u('uGhost'), gh);
        gl.drawElements(gl.TRIANGLES, pt.iCount, gl.UNSIGNED_INT, pt.iOff * 4);
      }

      /* blueprint lines */
      sceneUniforms(P.line, m, fade, s);
      if (light) gl.uniform3f(P.line.u('uTint'), 0.07, 0.15, 0.30); else gl.uniform3f(P.line.u('uTint'), 0.50, 0.78, 1.0);
      gl.bindVertexArray(m.vaoL);
      for (i = 0; i < parts.length; i++) {
        pt = parts[i]; st = m.st[i];
        if (!pt.lCount || st.line <= 0) continue;
        var aBuild = light ? 0.62 : 0.55, aDone = light ? 0.26 : 0.06;
        gl.uniformMatrix4fv(P.line.u('uModel'), false, m.mats[i].world);
        gl.uniform1f(P.line.u('uProg'), st.line >= 0.999 ? 2 : st.line);
        gl.uniform1f(P.line.u('uAlpha'), lerp(aBuild, aDone, st.reveal));
        gl.drawArrays(gl.LINES, pt.lOff, pt.lCount);
      }

      /* exhaust */
      if (s.thrust > 0.01) {
        sceneUniforms(P.plume, m, fade, s);
        var tint = m.spec.plumeTint || [[1, 0.95, 0.85], [1, 0.55, 0.18]];
        gl.uniform3f(P.plume.u('uTintA'), tint[0][0], tint[0][1], tint[0][2]);
        gl.uniform3f(P.plume.u('uTintB'), tint[1][0], tint[1][1], tint[1][2]);
        gl.uniform1f(P.plume.u('uThrust'), s.thrust * (0.9 + 0.1 * Math.sin(clock * 37)));
        gl.bindVertexArray(m.vaoS);
        for (i = 0; i < parts.length; i++) {
          pt = parts[i];
          if (!pt.plume) continue;
          gl.uniformMatrix4fv(P.plume.u('uModel'), false, m.mats[i].world);
          gl.drawElements(gl.TRIANGLES, pt.iCount, gl.UNSIGNED_INT, pt.iOff * 4);
        }
      }

      /* lights, engine glow, signal packets */
      var n = 0, L = m.spec.lights || [];
      for (i = 0; i < L.length && n < 60; i++) {
        var lt = L[i], pi = m.byName[lt.part];
        if (pi === undefined || m.st[pi].reveal < 0.9) continue;
        var I = 1;
        if (lt.blink) I = ((clock / lt.blink + (lt.phase || 0)) % 1) < 0.1 ? 1 : 0.06;
        if (lt.power) I *= s.power;
        if (lt.engine) I = Math.max(s.power * 0.22, s.thrust * 1.1);
        if (!motion && lt.blink) I = 0.6;
        if (I < 0.02) continue;
        var wp = M4.pt(m.mats[pi].world, lt.pos[0], lt.pos[1], lt.pos[2]);
        glowData.set([wp[0], wp[1], wp[2], lt.col[0], lt.col[1], lt.col[2], I, lt.size * (small ? 0.7 : 1)], n * 8); n++;
      }
      var pk = m.spec.packets;
      if (pk && s.power > 0.5 && motion) {
        var di = m.byName.dish;
        for (i = 0; i < pk.n && n < 64; i++) {
          var f = ((clock * 0.35 + i / pk.n) % 1), dd = f * pk.len;
          var pp = M4.pt(m.mats[di].world, pk.from[0] + pk.dir[0] * dd, pk.from[1] + pk.dir[1] * dd, pk.from[2] + pk.dir[2] * dd);
          glowData.set([pp[0], pp[1], pp[2], 0.55, 0.85, 1, (1 - f) * 0.9 * s.power, 16 * (1 - f * 0.5)], n * 8); n++;
        }
      }
      if (n) {
        sceneUniforms(P.glow, m, fade, s);
        gl.disable(gl.DEPTH_TEST);
        gl.bindVertexArray(glowVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, glowBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, glowData.subarray(0, n * 8));
        gl.drawArrays(gl.POINTS, 0, n);
      }
      gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
      return s;
    }

    /* ---- the spec plate: a draughtsman's title block for the craft ----- */
    function drawHud(m, s, fade) {
      var c = hx, sc = dpr, side = m.ch.side, g = m.spec.geo, parts = g.parts, i;
      var ink = light ? '23,38,58' : '200,225,255', acc = light ? '23,61,105' : '140,200,255';
      var colHalf = small ? vw / 2 : Math.min(vw, 1360) / 2 - 30, gutter = vw / 2 - colHalf;
      var full = gutter >= 230 && !small;
      if (!full) return;
      var built = 0, now = null;
      for (i = 0; i < parts.length; i++) {
        if (parts[i].plume) continue;
        built += m.st[i].reveal;
        if (m.st[i].assemble > 0 && m.st[i].reveal < 1 && parts[i].label) now = i;
      }
      var total = 0; for (i = 0; i < parts.length; i++) if (!parts[i].plume) total++;
      var pct = Math.round(built / total * 100);
      var status = now !== null ? parts[now].label : (pct < 1 ? 'BLUEPRINT' : (s.power < 1 ? 'POWER-ON SEQUENCE' : (s.lift > 0.2 ? 'LIFT-OFF' : 'ALL SYSTEMS NOMINAL')));
      var W = full ? Math.min(gutter - 40, 300) : 214, x0 = side > 0 ? vw - W - (full ? 24 : 18) : (full ? 24 : 18);
      var y0 = vh - (full ? 176 : 92);
      var a = fade * (full ? 0.9 : 0.55) * maskAt(x0 + W / 2);
      if (a < 0.02) return;
      c.save(); c.scale(sc, sc);
      c.globalAlpha = a;
      c.strokeStyle = 'rgba(' + ink + ',.35)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + W, y0); c.stroke();
      c.fillStyle = 'rgba(' + acc + ',1)';
      c.font = '600 10.5px "JetBrains Mono", ui-monospace, monospace';
      c.textBaseline = 'top';
      c.fillText(m.spec.title, x0, y0 + 8);
      c.fillStyle = 'rgba(' + ink + ',.72)';
      c.font = '500 9.5px "JetBrains Mono", ui-monospace, monospace';
      if (full) c.fillText(m.spec.sub, x0, y0 + 24);
      var by = y0 + (full ? 44 : 26), bw = W - 44;
      c.fillStyle = 'rgba(' + ink + ',.16)'; c.fillRect(x0, by, bw, 3);
      c.fillStyle = 'rgba(' + acc + ',.95)'; c.fillRect(x0, by, bw * pct / 100, 3);
      c.fillStyle = 'rgba(' + ink + ',.85)'; c.fillText((pct < 10 ? '  ' : pct < 100 ? ' ' : '') + pct + '%', x0 + bw + 8, by - 4);
      c.fillStyle = 'rgba(' + ink + ',.78)';
      var st = status.length > (full ? 44 : 34) ? status.slice(0, full ? 43 : 33) + '…' : status;
      c.fillText('▸ ' + st, x0, by + 12);
      if (full) {
        c.fillStyle = 'rgba(' + ink + ',.55)';
        for (i = 0; i < m.spec.specs.length; i++) c.fillText(m.spec.specs[i], x0, by + 34 + i * 15);
        /* callout on the part being printed */
        if (now !== null) {
          var an = g.anchors[parts[now].name] || g.anchors[parts[now].name.replace(/[LR]$/, '')];
          if (an) {
            var wp = M4.pt(m.mats[now].world, an[0], an[1], an[2]), sp = project(m.VP, wp, vw, vh);
            if (sp && sp[0] > 0 && sp[0] < vw && sp[1] > 60 && sp[1] < vh) {
              var lx = side > 0 ? vw - 24 : 24, ly = clamp(sp[1] - 24, 90, vh - 220), ma = maskAt(sp[0]);
              c.globalAlpha = a * ma;
              c.strokeStyle = 'rgba(' + acc + ',.8)';
              c.beginPath(); c.arc(sp[0], sp[1], 4, 0, TAU); c.stroke();
              c.beginPath(); c.moveTo(sp[0], sp[1]);
              var kx = side > 0 ? Math.max(sp[0] + 30, lx - 170) : Math.min(sp[0] - 30, lx + 170);
              c.lineTo(kx, ly); c.lineTo(lx, ly); c.stroke();
              c.fillStyle = 'rgba(' + acc + ',1)';
              c.textAlign = side > 0 ? 'right' : 'left';
              c.font = '600 9.5px "JetBrains Mono", ui-monospace, monospace';
              var lb = parts[now].label, cut = lb.indexOf(' · ');
              c.fillText(cut > 0 ? lb.slice(0, cut) : lb, lx, ly - 14);
              c.textAlign = 'left';
            }
          }
        }
      }
      c.restore();
    }

    /* ---- frame --------------------------------------------------------- */
    var hudDirty = false;
    function frame(now) {
      raf = 0;
      if (!running) return;
      var motion = !reduced();
      var dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016; lastT = now;
      if (motion) clock += dt;
      frameAvg = frameAvg * 0.95 + dt * 1000 * 0.05;
      if (frameAvg > 26 && dpr > 1) { slowFor += dt; if (slowFor > 2) { dprCap = Math.max(1, dpr * 0.8); slowFor = 0; resize(); } } else slowFor = 0;
      light = root.getAttribute('data-theme') === 'light';
      chapterTick += dt; if (chapterTick > 1.2) { chapterTick = 0; measureChapters(); }
      ptr.x += (ptr.tx - ptr.x) * 0.04; ptr.y += (ptr.ty - ptr.y) * 0.04;
      var scroll = w.scrollY || 0;

      gl.viewport(0, 0, canvas.width, canvas.height);
      if (light) gl.clearColor(1, 1, 1, 1); else gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      drawSky(scroll);
      drawStars(scroll, motion);
      drawMeteors(dt, scroll, motion);

      if (hudDirty) { hx.setTransform(1, 0, 0, 1, 0, 0); hx.clearRect(0, 0, hud.width, hud.height); hudDirty = false; }
      for (var i = 0; i < models.length; i++) {
        var m = models[i];
        if (m.b <= m.a) continue;
        var p = (scroll - m.a) / (m.b - m.a);
        if (p <= 0 || p >= 1) continue;
        var fade = sstep(0, 0.06, p) * (1 - sstep(m.spec.liftoff ? 0.975 : 0.94, 1, p));
        if (fade < 0.004) continue;
        var pe = motion ? p : Math.min(0.93, Math.max(p, 0.93));
        var s = drawCraft(m, pe, fade, motion);
        drawHud(m, s, fade);
        hudDirty = true;
      }
      if (!canvas.classList.contains('on')) { canvas.classList.add('on'); hud.classList.add('on'); root.classList.add('cosmos-on'); }
      if (motion || meteors.length) schedule();
    }
    function schedule() { if (!raf && running) raf = w.requestAnimationFrame(frame); }
    function onScroll() { schedule(); }
    function onResize() { clearTimeout(onResize.t); onResize.t = setTimeout(function () { resize(); schedule(); }, 120); }
    function onVis() { if (d.hidden) { running = false; if (raf) w.cancelAnimationFrame(raf); raf = 0; } else { running = true; lastT = 0; schedule(); } }
    function onPtr(e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      ptr.tx = (e.clientX / vw - 0.5) * -0.12; ptr.ty = (e.clientY / vh - 0.5) * -0.12;
    }
    function onLost(e) { e.preventDefault(); running = false; if (raf) w.cancelAnimationFrame(raf); raf = 0; }
    function onRestored() { try { init(); running = true; schedule(); } catch (err) { destroy(); } }
    function init() {
      P = {}; skyTex = null; skyFbo = null; starBuf = null; starVao = null;
      buildPrograms();
      uploadModels();
      vw = 0; resize();
    }
    function destroy() {
      running = false; if (raf) w.cancelAnimationFrame(raf); raf = 0;
      w.removeEventListener('scroll', onScroll); w.removeEventListener('resize', onResize);
      d.removeEventListener('visibilitychange', onVis); w.removeEventListener('pointermove', onPtr);
      root.classList.remove('cosmos-on');
      canvas.classList.remove('on', 'fx-cosmos');
      if (hud.parentNode) hud.parentNode.removeChild(hud);
      if (styleEl.parentNode) styleEl.parentNode.removeChild(styleEl);
      try { var ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); } catch (e) {}
    }

    try { init(); } catch (err) {
      if (w.console && console.warn) console.warn('fx-cosmos:', err && err.message);
      destroy(); return;
    }
    canvas.addEventListener('webglcontextlost', onLost, false);
    canvas.addEventListener('webglcontextrestored', onRestored, false);
    w.addEventListener('scroll', onScroll, { passive: true });
    w.addEventListener('resize', onResize, { passive: true });
    d.addEventListener('visibilitychange', onVis);
    if (mqFine && mqFine.matches) w.addEventListener('pointermove', onPtr, { passive: true });
    if (mqReduce) { var re = function () { lastT = 0; schedule(); }; if (mqReduce.addEventListener) mqReduce.addEventListener('change', re); }
    d.addEventListener('ck:themechange', function () { schedule(); });
    api.destroy = destroy;
    api.spawn = function (big) { var keep = R0; if (big) { var once = true; R0 = function () { if (once) { once = false; return 0; } return keep(); }; } spawnMeteor(); R0 = keep; schedule(); };
    api.stats = function () {
      return { started: true, w: canvas.width, h: canvas.height, dpr: +dpr.toFixed(2), frameMs: +frameAvg.toFixed(1), meteors: meteors.length,
        chapters: models.map(function (m) { return { id: m.spec.id, a: Math.round(m.a), b: Math.round(m.b) }; }), light: light };
    };
    running = !d.hidden;
    schedule();
  }

  /* start after load and an idle moment, so the page paints first */
  function boot() { (w.requestIdleCallback || function (fn) { return w.setTimeout(fn, 200); })(start, { timeout: 1500 }); }
  if (d.readyState === 'complete') boot(); else w.addEventListener('load', boot, { once: true });
})();
