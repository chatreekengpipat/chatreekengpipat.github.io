/* Orthographic studio renderer for the page instruments. Local axes are right,
   up and toward the viewer. It stays on a 2D canvas so it never competes with
   the interactive WebGL scenes for a context.

   Geometry is rasterised into a supersampled G-buffer (depth, normal,
   material). Each pixel is then shaded from a per-material studio lookup, with
   screen-space occlusion, a soft key shadow, bloom on the indicator lights and
   a floor shadow drawn with alpha into the same canvas. */
const {sin, cos, min, max, abs, sqrt, ceil, round, PI} = Math;
const MAT = {steel:0, white:1, dark:2, black:3, blue:4, glass:5, gold:6, red:7, green:8, cyan:9};
const N = 96, NN = N*N;             // studio lookup resolution per material
const FAR = -1e4;                   // depth of an empty pixel
const BAYER = [0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5];
const DITHER = BAYER.map(v => (v+.5)/16-.5);

// Tuning. Lengths are in model units; the object fills about 70 of 100.
const KEY = [-.55,.62,.56].map(v => v/Math.hypot(.55,.62,.56));
const EDGE = 1.7;                   // least chamfer width in samples
const TILT = .0042;                 // apparent turn of a flat face across the view
const AO_RADIUS = 6.5, AO_GAIN = 7.5;
const BLOOM_IN = .4, BLOOM_OUT = .5, BLOOM_OUT_DARK = .9;
const SHADOW_NEAR = .5, SHADOW_FAR = .26, SHADE_COLOR = [10,22,44];
const POOL = .15, POOL_RADIUS = 42, POOL_COLOR = [128,170,235];

/* Finishes. Linear albedo, specular F0, lobes of [weight, roughness] and
   emission. A metal has no albedo to speak of; its colour is its F0. The
   roughness values are shared on purpose: each one costs a reflection map. */
const FINISH = [
  /* steel: machined, satin   */ {albedo:[.020,.021,.023], f0:[.52,.54,.58],    lobes:[[.6,.36],[.4,.18]]},
  /* white: powder coat       */ {albedo:[.74,.76,.78],    f0:[.045,.045,.045], lobes:[[1,.42]]},
  /* dark: graphite anodised  */ {albedo:[.022,.027,.036], f0:[.085,.10,.13],   lobes:[[.7,.42],[.3,.18]]},
  /* black: rubber, polymer   */ {albedo:[.011,.012,.014], f0:[.04,.04,.04],    lobes:[[1,.62]]},
  /* blue: anodised aluminium */ {albedo:[.006,.045,.30],  f0:[.07,.20,.72],    lobes:[[.65,.36],[.35,.18]]},
  /* glass: smoked            */ {albedo:[.003,.010,.020], f0:[.07,.08,.09],    lobes:[[1,.07]]},
  /* gold: brass              */ {albedo:[.03,.02,.006],   f0:[.92,.63,.27],    lobes:[[.6,.30],[.4,.18]]},
  /* red: enamel              */ {albedo:[.52,.028,.02],   f0:[.05,.05,.05],    lobes:[[1,.30]], glow:[.10,.004,.002]},
  /* green: status light      */ {albedo:[.02,.20,.09],    f0:[.05,.05,.05],    lobes:[[1,.30]], glow:[.07,1.25,.5]},
  /* cyan: light guide        */ {albedo:[.02,.16,.22],    f0:[.05,.05,.05],    lobes:[[1,.30]], glow:[.15,1.35,1.95]}
];

// A rectangular light: direction, half size and edge softness as tangents,
// radiance seen in reflections, and its share of the diffuse light.
function softbox(x,y,z,w,h,soft,r,g,b,diffuse,key) {
  const l = 1/Math.hypot(x,y,z), d = [x*l,y*l,z*l];
  const tl = 1/Math.hypot(d[2],d[0]), t = [d[2]*tl,0,-d[0]*tl];
  return {d, t, b:[d[1]*t[2]-d[2]*t[1], d[2]*t[0]-d[0]*t[2], d[0]*t[1]-d[1]*t[0]], w, h, soft, rgb:[r,g,b], diffuse, key};
}
/* Two studios with the same rig: key box with a hot core, top box behind the
   object, a strip on each side and a low front fill. The light page is a pale
   cyclorama; the dark page is a black room where the strips are stronger and
   cooler, so that they separate the object from the background. */
function studio(dark) {
  return dark ? {
    exposure: 1.1,
    lights: [
      softbox(-.55,.62,.56, .46,.34,.10, 4.6,4.5,4.4, 1.25, 1),
      softbox(-.47,.58,.67, .07,.06,.03, 26,25,24, 0, 1),
      softbox(.05,.80,-.60, .75,.42,.14, 1.5,1.6,1.8, .75),
      softbox(.92,.06,-.40, .13,.80,.07, 3.2,4.2,5.6, .5),
      softbox(-.80,.22,-.56, .13,.70,.08, 2.4,3.6,5.2, .4),
      softbox(.30,-.25,.92, .8,.5,.3, .30,.33,.40, 1)
    ],
    zenith:[.03,.035,.045], horizon:[.15,.18,.23], floor:[.11,.13,.165], nadir:[.012,.014,.018],
    sky:[.085,.095,.12], bounce:[.05,.056,.07]
  } : {
    exposure: 1,
    lights: [
      softbox(-.55,.62,.56, .46,.34,.10, 4.4,4.3,4.15, 1.2, 1),
      softbox(-.47,.58,.67, .07,.06,.03, 24,23.5,22.5, 0, 1),
      softbox(.05,.80,-.60, .75,.42,.14, 1.25,1.28,1.32, .8),
      softbox(.92,.06,-.40, .13,.80,.07, 2.6,2.8,3.1, .5),
      softbox(-.80,.22,-.56, .13,.70,.08, 2.0,2.2,2.5, .4),
      softbox(.30,-.25,.92, .8,.5,.3, .34,.35,.37, 1)
    ],
    zenith:[.07,.075,.085], horizon:[.40,.42,.45], floor:[.42,.44,.47], nadir:[.07,.075,.085],
    sky:[.17,.18,.20], bounce:[.13,.14,.155]
  };
}

/* Radiance reflected toward the viewer along r, blurred by sigma. Writes the
   shadowable key part to out[3..5] and everything else to out[0..2]. */
function reflect(st, rx,ry,rz, sigma, out) {
  // The room: bright at the horizon, falling off toward the zenith and the nadir.
  const t = ry/(.08+sigma), above = .5+.5*t/sqrt(1+t*t), high = Math.exp(-3*abs(ry)), low = Math.exp(-2.2*abs(ry));
  for (let c=0;c<3;c++) {
    out[c] = (st.nadir[c]+(st.floor[c]-st.nadir[c])*low)*(1-above) + (st.zenith[c]+(st.horizon[c]-st.zenith[c])*high)*above;
    out[c+3] = 0;
  }
  for (const l of st.lights) {
    const d = l.d, c = rx*d[0]+ry*d[1]+rz*d[2];
    if (c < .03) continue;
    // A soft-edged rectangle in the tangent plane of the light.
    const s = 1/(c*sqrt(l.soft*l.soft+sigma*sigma));
    const u = (rx*l.t[0]+rz*l.t[2])*s, v = (rx*l.b[0]+ry*l.b[1]+rz*l.b[2])*s, w = l.w*s*c, h = l.h*s*c;
    const u0 = u+w, u1 = u-w, v0 = v+h, v1 = v-h;
    const e = .25*(u0/sqrt(1+u0*u0)-u1/sqrt(1+u1*u1))*(v0/sqrt(1+v0*v0)-v1/sqrt(1+v1*v1))*min(1,(c-.03)*6);
    if (e < 1e-4) continue;
    const o = l.key ? 3 : 0;
    out[o] += l.rgb[0]*e; out[o+1] += l.rgb[1]*e; out[o+2] += l.rgb[2]*e;
  }
}
// Diffuse light arriving at a surface facing n, split the same way.
function irradiance(st, nx,ny,nz, out) {
  const f = .5+.5*ny;
  for (let c=0;c<3;c++) {
    out[c] = st.bounce[c] + (st.sky[c]-st.bounce[c])*f;
    out[c+3] = 0;
  }
  for (const l of st.lights) {
    const wrap = (nx*l.d[0]+ny*l.d[1]+nz*l.d[2]+.22)/1.22;
    if (wrap <= 0 || !l.diffuse) continue;
    const e = l.diffuse*wrap*wrap*min(1.2,4*l.w*l.h)/PI;
    const o = l.key ? 3 : 0;
    out[o] += l.rgb[0]*e; out[o+1] += l.rgb[1]*e; out[o+2] += l.rgb[2]*e;
  }
}

/* One lookup per material and theme, indexed by the screen-space normal. With
   an orthographic camera and a fixed studio that fully determines the light
   leaving a surface, so all of this cost is paid once. Reflections are kept
   per roughness, because several finishes share one. */
const studios = {};
function lookup(theme) {
  return studios[theme] ||= {
    st:studio(theme === 'dark'), data:new Float32Array(10*NN*6), built:new Uint8Array(10), maps:{},
    wanted:0, busy:false, waiting:new Set()
  };
}
// Normals beyond the rim of the disc repeat the rim.
const rim = (i, j) => {
  const nx = i/(N-1)*2-1, ny = 1-j/(N-1)*2, k = sqrt(min(1,.998/(nx*nx+ny*ny || 1)));
  return [nx*k, ny*k, sqrt(1-(nx*nx+ny*ny)*k*k)];
};
function mirror(table, rough) {
  if (table.maps[rough]) return table.maps[rough];
  const map = table.maps[rough] = new Float32Array(NN*6), out = new Float64Array(6);
  const diffuse = rough === 'diffuse', sigma = diffuse ? 0 : 1.4*rough*rough;
  for (let j=0, o=0; j<N; j++) for (let i=0;i<N;i++,o+=6) {
    const [nx,ny,nz] = rim(i,j);
    if (diffuse) irradiance(table.st,nx,ny,nz,out); else reflect(table.st,2*nz*nx,2*nz*ny,2*nz*nz-1,sigma,out);
    for (let c=0;c<6;c++) map[o+c] = out[c];
  }
  return map;
}
function build(table, id) {
  const {st, data} = table, m = FINISH[id], diff = mirror(table,'diffuse'), glow = m.glow || [0,0,0];
  const base = id*NN*6, spec = m.lobes.map(lobe => mirror(table,lobe[1]));
  let rough = 0;
  for (const [weight,r] of m.lobes) rough += weight*r;
  for (let j=0, o=0; j<N; j++) for (let i=0;i<N;i++,o+=6) {
    // Schlick's edge term; a rough surface reflects less at grazing angles.
    const edge = (1-rim(i,j)[2])**5;
    for (let c=0;c<3;c++) {
      const f = m.f0[c] + (max(1-rough,m.f0[c])-m.f0[c])*edge, keep = m.albedo[c]*(1-f);
      let far = keep*diff[o+c] + glow[c], key = keep*diff[o+c+3];
      for (let k=0;k<spec.length;k++) {
        far += f*m.lobes[k][0]*spec[k][o+c];
        key += f*m.lobes[k][0]*spec[k][o+c+3];
      }
      data[base+o+c] = st.exposure*far;
      data[base+o+c+3] = st.exposure*key;
    }
  }
  table.built[id] = 1;
}
/* Build the lookups a frame asked for in short slices, so that the first paint
   of a page does not sit in one long task. The frame is drawn when they land. */
function prepare(table, wanted, done) {
  table.wanted |= wanted;
  table.waiting.add(done);
  if (table.busy) return;
  table.busy = true;
  setTimeout(function slice() {
    const start = performance.now();
    while (table.wanted && performance.now()-start < 6) {
      const id = 31-Math.clz32(table.wanted);
      table.wanted &= ~(1<<id);
      if (!table.built[id]) build(table,id);
    }
    if (table.wanted) return setTimeout(slice,0);
    table.busy = false;
    const waiting = [...table.waiting];
    table.waiting.clear();
    for (const draw of waiting) draw();
  },0);
}

// Filmic curve and sRGB encoding, indexed by the square root of the input.
const TONE = new Float32Array(4097);
for (let i=0;i<=4096;i++) {
  const x = (i/1024)**2, y = min(1, x*(2.51*x+.03)/(x*(2.43*x+.59)+.14));
  TONE[i] = 255*(y <= .0031308 ? 12.92*y : 1.055*y**(1/2.4)-.055);
}

// Cosine and sine at the middle of each of n segments.
const trig = [];
function circle(n) {
  if (!trig[n]) {
    trig[n] = new Float64Array(2*n);
    for (let i=0;i<n;i++) { trig[n][2*i] = cos((i+.5)*2*PI/n); trig[n][2*i+1] = sin((i+.5)*2*PI/n); }
  }
  return trig[n];
}

// A theme change repaints the last frame. Renderers are held weakly.
const live = new Set();
if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined' && typeof WeakRef !== 'undefined') {
  new MutationObserver(() => {
    for (const ref of live) {
      const draw = ref.deref();
      if (draw) draw.again(); else live.delete(ref);
    }
  }).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});
}

export function renderer(canvas, model) {
  const ctx = canvas.getContext('2d');
  /* Buffers for one resolution. S samples per pixel side, W samples per side,
     unit samples and px pixels per model unit. Pixel buffers are P wide with a
     margin of pad, so that neighbourhood taps need no bounds test. The floor
     and bloom layers are Q cells wide, each cell low pixels. */
  const sets = new Map();
  let size = 0, S, W, half, unit, px, depth, gbuf, frame, pixels;
  let P, pad, pz, pnx, pny, pcov, pmat, occA, occB;
  let Q, low, shadowA, shadowB, bloom, line, cells;
  let taps, tapX, tapY, tapL, tapR, tapCount, march, marchZ, marchCount;
  let boxL, boxR, boxT, boxB;
  let table, lut, missing, ground, upY, upZ;
  const m = new Float64Array(12), stack = new Float64Array(12*16);
  let level = 0;
  // Screen position in samples, depth, quantised normal and its z for culling.
  let VX = new Float64Array(2048), VY = new Float64Array(2048), VZ = new Float64Array(2048),
      VA = new Float64Array(2048), VB = new Float64Array(2048), VC = new Float64Array(2048);
  const rows = new Float64Array(5*64);
  const sumA = new Float64Array(9), sumB = new Float64Array(9), sumN = new Uint8Array(9), sumK = new Int32Array(9);

  function reserve(n) {
    if (n <= VX.length) return;
    const grow = a => { const b = new Float64Array(n*2); b.set(a); return b; };
    VX = grow(VX); VY = grow(VY); VZ = grow(VZ); VA = grow(VA); VB = grow(VB); VC = grow(VC);
  }
  function put(i, x,y,z, nx,ny,nz) {
    VX[i] = half + unit*x;
    VY[i] = half - unit*y;
    VZ[i] = z;
    VA[i] = 2047.5 + 2046*nx;
    VB[i] = 2047.5 - 2046*ny;
    VC[i] = nz;
    const h = y*upY + z*upZ;
    if (h < ground) ground = h;
  }
  // A covered sample: flag, material, then the normal in twelve bits a side.
  const pack = (id, nx, ny) => 1<<28 | id<<24 | (2047.5-2046*ny)<<12 | (2047.5+2046*nx);
  function finish(color) {
    const id = MAT[color] ?? 0;
    if (!table.built[id]) missing |= 1<<id;
    return id;
  }

  /* Scanline fill with samples at pixel centres. Depth and the normal are
     planes over the triangle, so each span only adds increments. */
  function tri(a,b,c,base,flat) {
    let t;
    if (VY[a] > VY[b]) { t=a; a=b; b=t; }
    if (VY[b] > VY[c]) { t=b; b=c; c=t; }
    if (VY[a] > VY[b]) { t=a; a=b; b=t; }
    const x0=VX[a], y0=VY[a], x1=VX[b], y1=VY[b], x2=VX[c], y2=VY[c];
    let ys = ceil(y0-.5), ye = ceil(y2-.5)-1;
    if (ys < 0) ys = 0;
    if (ye >= W) ye = W-1;
    if (ys > ye) return;
    const e1x=x1-x0, e1y=y1-y0, e2x=x2-x0, e2y=y2-y0, det=e1x*e2y-e2x*e1y;
    if (det > -1e-7 && det < 1e-7) return;
    const inv = 1/det, z0 = VZ[a], d1 = VZ[b]-z0, d2 = VZ[c]-z0;
    const zx = (d1*e2y-d2*e1y)*inv, zy = (d2*e1x-d1*e2x)*inv;
    let ax=0, ay=0, bx=0, by=0, a0=0, b0=0;
    if (!flat) {
      a0 = VA[a]; b0 = VB[a];
      const a1 = VA[b]-a0, a2 = VA[c]-a0, b1 = VB[b]-b0, b2 = VB[c]-b0;
      ax = (a1*e2y-a2*e1y)*inv; ay = (a2*e1x-a1*e2x)*inv;
      bx = (b1*e2y-b2*e1y)*inv; by = (b2*e1x-b1*e2x)*inv;
    }
    const long = e2x/e2y, upper = e1y > 0 ? e1x/e1y : 0, lower = y2 > y1 ? (x2-x1)/(y2-y1) : 0;
    for (let y=ys; y<=ye; y++) {
      const yc = y+.5, xa = x0+(yc-y0)*long, xb = yc < y1 ? x0+(yc-y0)*upper : x1+(yc-y1)*lower;
      let xs, xe;
      if (xa < xb) { xs = ceil(xa-.5); xe = ceil(xb-.5)-1; } else { xs = ceil(xb-.5); xe = ceil(xa-.5)-1; }
      if (xs < 0) xs = 0;
      if (xe >= W) xe = W-1;
      if (xs > xe) continue;
      const dx = xs+.5-x0, dy = yc-y0;
      let z = z0+zx*dx+zy*dy, p = y*W+xs;
      const end = p+xe-xs;
      if (flat) {
        for (; p<=end; p++, z+=zx) if (z > depth[p]) { depth[p] = z; gbuf[p] = base; }
      } else {
        let qa = a0+ax*dx+ay*dy, qb = b0+bx*dx+by*dy;
        for (; p<=end; p++, z+=zx, qa+=ax, qb+=bx) if (z > depth[p]) {
          depth[p] = z;
          gbuf[p] = base | qb<<12 | qa;
        }
      }
    }
  }
  function quad(a,b,c,d,base,flat) {
    tri(a,b,c,base,flat);
    tri(a,c,d,base,flat);
  }

  function group(x,y,z,rx,ry,rz,draw) {
    const s = level*12;
    stack.set(m,s);
    level++;
    m[9] += m[0]*x+m[3]*y+m[6]*z;
    m[10] += m[1]*x+m[4]*y+m[7]*z;
    m[11] += m[2]*x+m[5]*y+m[8]*z;
    // Columns of Rz * Ry * Rx, in the parent frame.
    const a=cos(rx), b=sin(rx), c=cos(ry), d=sin(ry), e=cos(rz), f=sin(rz);
    const r = [c*e,c*f,-d, e*d*b-f*a,f*d*b+e*a,c*b, e*d*a+f*b,f*d*a-e*b,c*a];
    for (let j=0;j<3;j++) for (let i=0;i<3;i++) {
      m[3*j+i] = stack[s+i]*r[3*j]+stack[s+3+i]*r[3*j+1]+stack[s+6+i]*r[3*j+2];
    }
    try { draw(); } finally {
      level--;
      m.set(stack.subarray(s,s+12));
    }
  }

  /* Every box edge carries a narrow chamfer whose normal runs from one face to
     the next, so it catches the light like a machined radius. */
  function box(x,y,z,w,h,d,color) {
    const id = finish(color), base = 1<<28 | id<<24;
    w = abs(w); h = abs(h); d = abs(d);
    const cx = m[9]+m[0]*x+m[3]*y+m[6]*z, cy = m[10]+m[1]*x+m[4]*y+m[7]*z, cz = m[11]+m[2]*x+m[5]*y+m[8]*z;
    // A chamfer narrower than a sample or two would only sparkle.
    const least = min(w,h,d);
    let bevel = max(EDGE/unit,min(.42,.11*least));
    if (bevel > .3*least) bevel = 0;
    const hx = w/2-bevel, hy = h/2-bevel, hz = d/2-bevel;
    // Three vertices per corner, one on each face that meets there.
    for (let i=0;i<8;i++) {
      const s0 = i&1 ? 1 : -1, s1 = i&2 ? 1 : -1, s2 = i&4 ? 1 : -1;
      const u = s0*hx, v = s1*hy, q = s2*hz;
      const ox = cx+m[0]*u+m[3]*v+m[6]*q, oy = cy+m[1]*u+m[4]*v+m[7]*q, oz = cz+m[2]*u+m[5]*v+m[8]*q;
      const e0 = s0*bevel, e1 = s1*bevel, e2 = s2*bevel;
      put(i*3,   ox+e0*m[0], oy+e0*m[1], oz+e0*m[2], s0*m[0], s0*m[1], s0*m[2]);
      put(i*3+1, ox+e1*m[3], oy+e1*m[4], oz+e1*m[5], s1*m[3], s1*m[4], s1*m[5]);
      put(i*3+2, ox+e2*m[6], oy+e2*m[7], oz+e2*m[8], s2*m[6], s2*m[7], s2*m[8]);
    }
    for (let j=0;j<3;j++) {
      const k = (j+1)%3, l = (j+2)%3, bj = 1<<j, bk = 1<<k, bl = 1<<l;
      const nz = m[3*j+2];
      if (abs(nz) > 1e-5) {
        const s = nz > 0 ? 1 : -1, i = nz > 0 ? bj : 0;
        quad(i*3+j, (i|bk)*3+j, (i|bk|bl)*3+j, (i|bl)*3+j, pack(id,s*m[3*j],s*m[3*j+1]), true);
      }
      if (bevel) for (let e=0;e<4;e++) {
        const sj = e&1 ? 1 : -1, sk = e&2 ? 1 : -1;
        if (sj*nz+sk*m[3*k+2] <= 0) continue;
        const a = (e&1 ? bj : 0) | (e&2 ? bk : 0), b = a|bl;
        quad(a*3+j, a*3+k, b*3+k, b*3+j, base, false);
      }
    }
    if (bevel) for (let i=0;i<8;i++) {
      if ((i&1 ? 1 : -1)*m[2]+(i&2 ? 1 : -1)*m[5]+(i&4 ? 1 : -1)*m[8] > 0) tri(i*3,i*3+1,i*3+2,base,false);
    }
  }

  /* Revolve a cross-section about a shaft d, with a and b across it. Rows hold
     radius, axial position, the radial and axial parts of the normal, and
     whether they join the row before. Six sides or fewer make a faceted prism
     such as a hex nut; anything rounder gets as many segments as its size on
     screen needs. */
  function revolve(cx,cy,cz, dx,dy,dz, ax,ay,az, bx,by,bz, count, id, sides, radius) {
    const base = 1<<28 | id<<24, faceted = sides <= 6;
    const n = faceted ? max(3,sides|0) : max(10,min(72,ceil(PI*sqrt(radius*unit/.7))));
    const ring = circle(n);
    reserve(count*n+2);
    for (let r=0;r<count;r++) {
      const rad = rows[5*r], pos = rows[5*r+1], nr = rows[5*r+2], na = rows[5*r+3];
      const ox = cx+dx*pos, oy = cy+dy*pos, oz = cz+dz*pos;
      for (let i=0;i<n;i++) {
        // A prism has its vertices between the facets that own the normals.
        const c = ring[2*i], s = ring[2*i+1], vc = faceted ? cos(i*2*PI/n) : c, vs = faceted ? sin(i*2*PI/n) : s;
        put(r*n+i, ox+(ax*vc+bx*vs)*rad, oy+(ay*vc+by*vs)*rad, oz+(az*vc+bz*vs)*rad,
          (ax*c+bx*s)*nr+dx*na, (ay*c+by*s)*nr+dy*na, (az*c+bz*s)*nr+dz*na);
      }
      if (!rows[5*r+4]) continue;
      const q = (r-1)*n, p = r*n;
      if (!nr && !rows[5*r-3]) {
        // A flat cap faces along the shaft.
        if (dz*na > 0) {
          const flat = pack(id,dx*na,dy*na);
          for (let i=0;i<n;i++) { const j = (i+1)%n; quad(q+i,p+i,p+j,q+j,flat,true); }
        }
        continue;
      }
      for (let i=0;i<n;i++) {
        const j = (i+1)%n;
        if (faceted) {
          // Both ends of a facet share its normal, copied to the next column.
          if (VC[q+i] <= 0 && VC[p+i] <= 0) continue;
          const t = count*n;
          VX[t] = VX[q+j]; VY[t] = VY[q+j]; VZ[t] = VZ[q+j]; VA[t] = VA[q+i]; VB[t] = VB[q+i];
          VX[t+1] = VX[p+j]; VY[t+1] = VY[p+j]; VZ[t+1] = VZ[p+j]; VA[t+1] = VA[p+i]; VB[t+1] = VB[p+i];
          quad(q+i,p+i,t+1,t,base,false);
        } else if (VC[q+i] > 0 || VC[p+i] > 0 || VC[q+j] > 0 || VC[p+j] > 0) {
          quad(q+i,p+i,p+j,q+j,base,false);
        }
      }
    }
  }
  function row(i, radius, pos, nr, na, join) {
    rows[5*i] = radius; rows[5*i+1] = pos; rows[5*i+2] = nr; rows[5*i+3] = na; rows[5*i+4] = join;
  }
  function turned(cx,cy,cz, dx,dy,dz, ax,ay,az, bx,by,bz, r,inner,length,id,sides) {
    const h = length*.5, least = min(r-inner,length);
    let e = max(EDGE/unit,min(.45,.15*least));
    if (e > .3*least) e = 0;
    let n = 0;
    row(n++,inner,-h,0,-1,0);
    row(n++,r-e,-h,0,-1,1);
    if (e) { row(n++,r,-h+e,1,0,1); row(n++,r,h-e,1,0,1); }
    else { row(n++,r,-h,1,0,0); row(n++,r,h,1,0,1); }
    row(n++,r-e,h,0,1,e ? 1 : 0);
    row(n++,inner,h,0,1,1);
    if (inner) { row(n++,inner,h,-1,0,0); row(n++,inner,-h,-1,0,1); }
    revolve(cx,cy,cz,dx,dy,dz,ax,ay,az,bx,by,bz,n,id,sides,r);
  }
  function ring(x,y,z,r,inner,length,color,axis='y',sides=32) {
    const id = finish(color);
    const cx = m[9]+m[0]*x+m[3]*y+m[6]*z, cy = m[10]+m[1]*x+m[4]*y+m[7]*z, cz = m[11]+m[2]*x+m[5]*y+m[8]*z;
    r = abs(r); inner = max(0,min(abs(inner),r)); length = abs(length);
    if (typeof axis === 'string') {
      // The polygon is anchored to the part, so a hex nut turns with it.
      const j = max(0,'xyz'.indexOf(axis))*3, k = (j+3)%9, l = (j+6)%9;
      turned(cx,cy,cz, m[j],m[j+1],m[j+2], m[k],m[k+1],m[k+2], m[l],m[l+1],m[l+2], r,inner,length,id,sides);
    } else {
      const [dx,dy,dz] = axis;
      let ax, ay, az;
      if (abs(dy) < .95) { ax = -dz; ay = 0; az = dx; } else { ax = 0; ay = dz; az = -dy; }
      const l = 1/Math.hypot(ax,ay,az);
      ax *= l; ay *= l; az *= l;
      turned(cx,cy,cz, dx,dy,dz, ax,ay,az, dy*az-dz*ay,dz*ax-dx*az,dx*ay-dy*ax, r,inner,length,id,sides);
    }
  }
  function cyl(x,y,z,r,length,color,axis='y',sides=28) {
    ring(x,y,z,r,0,length,color,axis,sides);
  }
  function rod(x,y,z,a,b,c,r,color) {
    const u = a-x, v = b-y, q = c-z;
    const dx = m[0]*u+m[3]*v+m[6]*q, dy = m[1]*u+m[4]*v+m[7]*q, dz = m[2]*u+m[5]*v+m[8]*q;
    const len = Math.hypot(dx,dy,dz);
    if (len > 1e-5) cyl((x+a)/2,(y+b)/2,(z+c)/2,r,len,color,[dx/len,dy/len,dz/len],12);
  }
  function ball(x,y,z,r,color) {
    const id = finish(color), n = max(6,min(24,ceil(PI*sqrt(r*unit/.7)/2)));
    for (let i=0;i<=n;i++) {
      const a = i*PI/n;
      row(i,r*sin(a),r*cos(a),sin(a),cos(a),i ? 1 : 0);
    }
    revolve(m[9]+m[0]*x+m[3]*y+m[6]*z, m[10]+m[1]*x+m[4]*y+m[7]*z, m[11]+m[2]*x+m[5]*y+m[8]*z,
      0,1,0, 1,0,0, 0,0,1, n+1, id, 32, r);
  }
  const tools = {group,box,cyl,rod,ring,ball};

  /* Callers alternate between a small moving frame and a large settled one,
     so the buffers of the two most recent resolutions are kept. */
  function allocate(resolution) {
    canvas.width = canvas.height = resolution;
    let b = sets.get(resolution);
    sets.delete(resolution);
    if (!b) {
      if (sets.size > 1) sets.delete(sets.keys().next().value);
      // A small settled frame is shown near one to one and gets nine samples.
      // Anything smaller is only ever a frame in motion.
      b = {size:resolution, S:resolution > 128 && resolution <= 256 ? 3 : 2};
      b.W = b.S*resolution;
      b.px = resolution/100;
      b.frame = ctx.createImageData(resolution,resolution);
      b.depth = new Float32Array(b.W*b.W);
      b.gbuf = new Uint32Array(b.W*b.W);
      b.pad = ceil(13*b.px)+3;
      b.P = resolution+2*b.pad;
      const area = b.P*b.P;
      b.pz = new Float32Array(area).fill(FAR);
      b.pnx = new Float32Array(area);
      b.pny = new Float32Array(area);
      b.pcov = new Uint8Array(area);
      b.pmat = new Uint8Array(area);
      b.occA = new Uint8Array(2*area);
      b.occB = new Uint8Array(2*area);
      b.low = max(1,round(resolution/80));
      b.Q = ceil(resolution/b.low)+2;
      b.shadowA = new Float32Array(b.Q*b.Q);
      b.shadowB = new Float32Array(b.Q*b.Q);
      b.bloom = new Float32Array(3*b.Q*b.Q);
      b.line = new Float32Array(b.Q*b.Q);
      b.cells = new Uint8Array(b.Q*b.Q);
      /* Occlusion taps: a spiral that turns by one of sixteen phases per
         pixel, so that the small blur afterwards sees every direction. The
         key shadow marches toward the light, offset by the same phase. */
      const tapCount = b.tapCount = resolution > 420 ? 9 : 7, marchCount = b.marchCount = resolution > 420 ? 8 : 6;
      b.taps = new Int32Array(16*tapCount);
      b.tapX = new Float32Array(16*tapCount);
      b.tapY = new Float32Array(16*tapCount);
      b.tapL = new Float32Array(16*tapCount);
      b.tapR = new Float32Array(16*tapCount);
      b.march = new Int32Array(16*marchCount);
      b.marchZ = new Float32Array(16*marchCount);
      for (let phase=0;phase<16;phase++) {
        const jitter = (BAYER[phase]+.5)/16, other = (BAYER[15-phase]+.5)/16;
        for (let j=0;j<tapCount;j++) {
          const angle = (j+jitter)*2.4+phase*.39, r = max(1.5,AO_RADIUS*b.px*sqrt((j+other)/tapCount));
          const dx = round(r*cos(angle)), dy = round(r*sin(angle)), i = phase*tapCount+j;
          b.taps[i] = dy*b.P+dx;
          b.tapX[i] = dx/b.px;
          b.tapY[i] = dy/b.px;
          b.tapL[i] = (dx*dx+dy*dy)/(b.px*b.px);
          b.tapR[i] = Math.hypot(dx,dy)/b.px;
        }
        for (let j=0;j<marchCount;j++) {
          const t = .7+11.3*((j+jitter)/marchCount)**1.6, i = phase*marchCount+j;
          const dx = round(KEY[0]*t*b.px), dy = round(-KEY[1]*t*b.px);
          b.march[i] = dy*b.P+dx;
          b.marchZ[i] = Math.hypot(dx,dy)/b.px*KEY[2]/Math.hypot(KEY[0],KEY[1]);
        }
      }
    }
    sets.set(resolution,b);
    ({size, S, W, px, frame, depth, gbuf, pad, P, pz, pnx, pny, pcov, pmat, occA, occB, low, Q, shadowA, shadowB,
      bloom, line, cells, tapCount, marchCount, taps, tapX, tapY, tapL, tapR, march, marchZ} = b);
    pixels = frame.data;
    half = W/2;
    unit = W/100;
  }

  /* Reduce the samples to one record per pixel: coverage, nearest depth, the
     normal of the nearest surface, and whether all samples agree. */
  function gather() {
    const s2 = S*S, unpack = 1/2046;
    boxL = boxT = size; boxR = boxB = -1;
    for (let y=0;y<size;y++) for (let x=0, i=(y+pad)*P+pad, g=y*S*W; x<size; x++, i++, g+=S) {
      let any = 0, same = 1;
      const first = gbuf[g];
      for (let v=0, q=g; v<S; v++, q+=W) for (let u=0;u<S;u++) {
        const value = gbuf[q+u];
        any |= value;
        if (value !== first) same = 0;
      }
      if (!any) { pcov[i] = 0; pz[i] = FAR; continue; }
      if (x < boxL) boxL = x;
      if (x > boxR) boxR = x;
      if (y < boxT) boxT = y;
      boxB = y;
      if (same) {
        pcov[i] = s2 | 128;
        pmat[i] = first>>24 & 15;
        pnx[i] = ((first & 4095)-2047.5)*unpack;
        pny[i] = ((first>>12 & 4095)-2047.5)*unpack;
        pz[i] = depth[g];
        continue;
      }
      let near = FAR, id = 0, count = 0;
      for (let v=0, q=g; v<S; v++, q+=W) for (let u=0;u<S;u++) if (gbuf[q+u]) {
        count++;
        if (depth[q+u] > near) { near = depth[q+u]; id = gbuf[q+u]>>24 & 15; }
      }
      let sx = 0, sy = 0, k = 0;
      for (let v=0, q=g; v<S; v++, q+=W) for (let u=0;u<S;u++) {
        const value = gbuf[q+u];
        if (value && (value>>24 & 15) === id) { sx += value & 4095; sy += value>>12 & 4095; k++; }
      }
      pcov[i] = count;
      pmat[i] = id;
      pnx[i] = (sx/k-2047.5)*unpack;
      pny[i] = (sy/k-2047.5)*unpack;
      pz[i] = near;
    }
  }

  /* Ambient occlusion and the key shadow from the pixel depth. Both are
     written per pixel with a rotating pattern, then blurred along surfaces. */
  function occlude() {
    const r2 = AO_RADIUS*AO_RADIUS, fade = 1/r2, lx = KEY[0], ly = -KEY[1], lz = KEY[2];
    for (let y=boxT;y<=boxB;y++) for (let x=boxL, i=(y+pad)*P+pad+boxL; x<=boxR; x++, i++) {
      if (!pcov[i]) continue;
      const z = pz[i], nx = pnx[i], ny = pny[i], nz = sqrt(max(.0004,1-nx*nx-ny*ny));
      const phase = x&3 | (y&3)<<2;
      let sum = 0;
      for (let j=phase*tapCount, end=j+tapCount; j<end; j++) {
        const dz = pz[i+taps[j]]-z;
        if (dz < -900) continue;
        const d = nx*tapX[j]+ny*tapY[j]+nz*dz;
        if (d <= 0) continue;
        const l2 = tapL[j]+dz*dz;
        if (l2 >= r2) continue;
        // Cosine to the occluder, fading with its distance in depth and range.
        const c = d*tapR[j]/l2-.08;
        if (c > 0) sum += c*(1-l2*fade);
      }
      occA[2*i] = 255*max(0,1-AO_GAIN*sum/tapCount);
      let lit = 1;
      if (nx*lx+ny*ly+nz*lz > .02) {
        for (let j=phase*marchCount, end=j+marchCount; j<end; j++) {
          // Something stands between this point of the ray and the camera.
          const rise = marchZ[j], d = pz[i+march[j]]-z-rise-.25-.07*rise;
          if (d > 0 && d < 9) {
            const s = min(1,d*1.4)*(1-rise/14);
            if (1-s < lit) lit = 1-s;
          }
        }
      }
      occA[2*i+1] = 255*lit;
    }
    // Separable blur over the four-pixel pattern, kept on the same surface.
    for (let pass=0;pass<2;pass++) {
      const from = pass ? occB : occA, to = pass ? occA : occB, step = pass ? P : 1;
      for (let y=boxT;y<=boxB;y++) for (let x=boxL, i=(y+pad)*P+pad+boxL; x<=boxR; x++, i++) {
        if (!pcov[i]) continue;
        const z = pz[i], nz = max(.2,sqrt(max(0,1-pnx[i]*pnx[i]-pny[i]*pny[i])));
        const slope = -(pass ? pny[i] : pnx[i])/(nz*px);
        let a = 2*from[2*i], b = 2*from[2*i+1], w = 2;
        for (let k=-2;k<=2;k++) if (k) {
          const j = i+k*step, e = pz[j]-z-slope*k;
          if (e > .7 || e < -.7) continue;
          const weight = k === 2 || k === -2 ? 1 : 2;
          a += weight*from[2*j]; b += weight*from[2*j+1]; w += weight;
        }
        to[2*i] = a/w; to[2*i+1] = b/w;
      }
    }
  }

  // Three box passes approximate a Gaussian. Radius in cells.
  function blur(data, channels, radius) {
    const span = 2*radius+1;
    for (let pass=0;pass<3;pass++) for (let axis=0;axis<2;axis++) {
      const step = (axis ? Q : 1)*channels, cross = (axis ? 1 : Q)*channels;
      for (let c=0;c<channels;c++) for (let n=0;n<Q;n++) {
        const start = n*cross+c;
        let sum = 0;
        for (let k=0;k<=radius && k<Q;k++) sum += data[start+k*step];
        for (let k=0;k<Q;k++) {
          line[k] = sum/span;
          if (k+radius+1 < Q) sum += data[start+(k+radius+1)*step];
          if (k-radius >= 0) sum -= data[start+(k-radius)*step];
        }
        for (let k=0;k<Q;k++) data[start+k*step] = line[k];
      }
    }
  }

  /* Project every visible pixel straight down to the floor under the lowest
     point of the model. The near layer keeps contact tight, the far layer is
     the broad shade of the whole object. Lights add to the bloom layer. */
  function cast(strength) {
    shadowA.fill(0);
    shadowB.fill(0);
    bloom.fill(0);
    const s2 = S*S, cell = 1/low, offset = size/2, lean = .16*px, part = 2*cell*cell;
    let lights = 0;
    for (let y=boxT;y<=boxB;y++) for (let x=boxL, i=(y+pad)*P+pad+boxL; x<=boxR; x++, i++) {
      const cover = pcov[i] & 127;
      if (!cover) continue;
      const id = pmat[i];
      if (id >= 8) {
        const q = 3*(((y*cell)|0)+1)*Q+3*(((x*cell)|0)+1), glow = FINISH[id].glow, k = cover/s2*cell*cell;
        bloom[q] += k*glow[0]; bloom[q+1] += k*glow[1]; bloom[q+2] += k*glow[2];
        lights = 1;
      }
      if (!strength) continue;
      const height = (offset-y-.5)/px*upY+pz[i]*upZ-ground;
      const gx = x+lean*height, gy = y+height*upY*px;
      if (gx < 0 || gy < 0 || gx >= size || gy >= size) continue;
      const q = (((gy*cell)|0)+1)*Q+((gx*cell)|0)+1;
      shadowB[q] += part;
      if (height < 7 && 1-height/7 > shadowA[q]) shadowA[q] = 1-height/7;
    }
    if (lights) blur(bloom,3,max(1,round(1.25*px/low)));
    if (strength) {
      for (let q=0;q<Q*Q;q++) if (shadowB[q]) {
        if (shadowB[q] > 1) shadowB[q] = 1;
        shadowA[q] *= shadowB[q];
      }
      blur(shadowA,1,max(1,round(1.2*px/low)));
      blur(shadowB,1,max(1,round(4.4*px/low)));
    }
    // Which cells have anything to add, so that most pixels skip the read.
    for (let q=0;q<Q*Q;q++) {
      line[q] = (lights && bloom[3*q]+bloom[3*q+1]+bloom[3*q+2] > .003 ? 1 : 0) | (shadowA[q]+shadowB[q] > .004 ? 2 : 0);
    }
    let l = Q, r = 0, t = Q, b = 0;
    cells.fill(0);
    for (let y=0;y<Q-1;y++) for (let x=0, q=y*Q; x<Q-1; x++, q++) {
      const any = cells[q] = line[q] | line[q+1] | line[q+Q] | line[q+Q+1];
      if (any) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
    }
    if (l <= r) {
      boxL = min(boxL,max(0,(l-1)*low)); boxR = max(boxR,min(size-1,(r+1)*low));
      boxT = min(boxT,max(0,(t-1)*low)); boxB = max(boxB,min(size-1,(b+1)*low));
    }
  }

  // Light leaving a surface: the studio lookup at its normal, turned a little
  // with screen position so that a flat face is not one flat colour.
  let red = 0, green = 0, blue = 0, tilt = 0, mid = 0;
  function light(id, nx, ny, x, y, ao, lit) {
    const H = (N-1)/2, top = N-1.001;
    let u = (nx+tilt*(x-mid))*H+H, v = (ny+tilt*(y-mid))*H+H;
    u = u < 0 ? 0 : u > top ? top : u;
    v = v < 0 ? 0 : v > top ? top : v;
    const iu = u|0, iv = v|0, fu = u-iu, fv = v-iv;
    const o = (id*NN+iv*N+iu)*6, p = o+N*6, w00 = (1-fu)*(1-fv), w10 = fu*(1-fv), w01 = (1-fu)*fv, w11 = fu*fv;
    red = (lut[o]*w00+lut[o+6]*w10+lut[p]*w01+lut[p+6]*w11)*ao + (lut[o+3]*w00+lut[o+9]*w10+lut[p+3]*w01+lut[p+9]*w11)*lit;
    green = (lut[o+1]*w00+lut[o+7]*w10+lut[p+1]*w01+lut[p+7]*w11)*ao + (lut[o+4]*w00+lut[o+10]*w10+lut[p+4]*w01+lut[p+10]*w11)*lit;
    blue = (lut[o+2]*w00+lut[o+8]*w10+lut[p+2]*w01+lut[p+8]*w11)*ao + (lut[o+5]*w00+lut[o+11]*w10+lut[p+5]*w01+lut[p+11]*w11)*lit;
  }

  function paint(dark, strength) {
    const s2 = S*S, unpack = 1/2046, cell = 1/low;
    const shade = dark ? POOL_COLOR : SHADE_COLOR, bloomOut = dark ? BLOOM_OUT_DARK : BLOOM_OUT;
    const poolX = 1/(POOL_RADIUS*px), poolY = 1/(POOL_RADIUS*px*max(.05,upZ)), poolC = size/2-ground*upY*px;
    tilt = TILT/px;
    mid = size/2-.5;
    pixels.fill(0);
    if (dark && strength) {
      boxL = max(0,min(boxL,Math.floor(mid-POOL_RADIUS*px))); boxR = min(size-1,max(boxR,ceil(mid+POOL_RADIUS*px)));
      boxT = max(0,min(boxT,Math.floor(poolC-POOL_RADIUS*px*upZ))); boxB = min(size-1,max(boxB,ceil(poolC+POOL_RADIUS*px*upZ)));
    }
    for (let y=boxT;y<=boxB;y++) {
      const fy = (y+.5)*cell+.5, qy = fy|0, wy = fy-qy;
      for (let x=boxL, i=(y+pad)*P+pad+boxL, o=(y*size+boxL)*4; x<=boxR; x++, i++, o+=4) {
        const cover = pcov[i];
        const fx = (x+.5)*cell+.5, qx = fx|0, q = qy*Q+qx, any = cells[q];
        let glowR = 0, glowG = 0, glowB = 0, w00 = 0, w10 = 0, w01 = 0, w11 = 0;
        if (any) {
          // Bilinear read of the low-resolution floor and bloom layers.
          const wx = fx-qx;
          w00 = (1-wx)*(1-wy); w10 = wx*(1-wy); w01 = (1-wx)*wy; w11 = wx*wy;
          if (any & 1) {
            const k = 3*q, n = k+3*Q;
            glowR = bloom[k]*w00+bloom[k+3]*w10+bloom[n]*w01+bloom[n+3]*w11;
            glowG = bloom[k+1]*w00+bloom[k+4]*w10+bloom[n+1]*w01+bloom[n+4]*w11;
            glowB = bloom[k+2]*w00+bloom[k+5]*w10+bloom[n+2]*w01+bloom[n+5]*w11;
          }
        }
        let cr = 0, cg = 0, cb = 0, alpha = 0;
        if (cover) {
          const ao = occA[2*i]*(1/255), lit = occA[2*i+1]*(1/255);
          if (cover & 128) {
            const id = pmat[i];
            if (id >= 8) light(id,pnx[i],pny[i],x,y,1,1); else light(id,pnx[i],pny[i],x,y,ao,lit);
            cr = red; cg = green; cb = blue;
            alpha = 1;
          } else {
            /* Mixed pixel. Samples of one material that face nearly the same
               way are shaded together; an edge between two faces is shaded
               on both sides and the colours are averaged. */
            let groups = 0;
            for (let v=0, s=y*S*W+x*S; v<S; v++, s+=W) for (let u=0;u<S;u++) {
              const value = gbuf[s+u];
              if (!value) continue;
              const key = value & 0xFF00F00;
              let g = 0;
              while (g < groups && sumK[g] !== key) g++;
              if (g === groups) { sumK[g] = key; sumA[g] = sumB[g] = sumN[g] = 0; groups++; }
              sumA[g] += value & 4095; sumB[g] += value>>12 & 4095; sumN[g]++;
            }
            for (let g=0;g<groups;g++) {
              const id = sumK[g]>>24, k = sumN[g];
              light(id,(sumA[g]/k-2047.5)*unpack,(sumB[g]/k-2047.5)*unpack,x,y,id >= 8 ? 1 : ao,id >= 8 ? 1 : lit);
              cr += red*k; cg += green*k; cb += blue*k;
            }
            const k = cover & 127;
            cr /= k; cg /= k; cb /= k;
            alpha = k/s2;
          }
          cr += BLOOM_IN*glowR; cg += BLOOM_IN*glowG; cb += BLOOM_IN*glowB;
          const d = DITHER[x&3 | (y&3)<<2];
          cr = TONE[min(4096,sqrt(cr)*1024)|0]+d;
          cg = TONE[min(4096,sqrt(cg)*1024)|0]+d;
          cb = TONE[min(4096,sqrt(cb)*1024)|0]+d;
        }
        if (alpha < 1) {
          // Under the object: floor shadow, then the halo of the lights.
          let under = 0, ur = shade[0], ug = shade[1], ub = shade[2];
          if (strength) {
            if (any & 2) {
              const near = shadowA[q]*w00+shadowA[q+1]*w10+shadowA[q+Q]*w01+shadowA[q+Q+1]*w11;
              const far = shadowB[q]*w00+shadowB[q+1]*w10+shadowB[q+Q]*w01+shadowB[q+Q+1]*w11;
              under = 1-(1-SHADOW_NEAR*min(1,near*1.5))*(1-SHADOW_FAR*min(1,far*1.25));
            }
            if (dark) {
              // A black page cannot be darkened, so the floor is lit instead
              // and the shadow is what is missing from that pool of light.
              const u = (x-mid)*poolX, v = (y-poolC)*poolY, d = 1-u*u-v*v;
              under = d > 0 ? POOL*d*d*max(0,1-2.6*under) : 0;
            }
            under *= strength;
          }
          const peak = max(glowR,glowG,glowB);
          if (peak > .003) {
            const halo = min(.8,bloomOut*peak), k = 1.5/peak, total = halo+under*(1-halo);
            const hr = TONE[min(4096,sqrt(glowR*k)*1024)|0], hg = TONE[min(4096,sqrt(glowG*k)*1024)|0],
                  hb = TONE[min(4096,sqrt(glowB*k)*1024)|0];
            ur = (hr*halo+ur*under*(1-halo))/total;
            ug = (hg*halo+ug*under*(1-halo))/total;
            ub = (hb*halo+ub*under*(1-halo))/total;
            under = total;
          }
          const total = alpha+under*(1-alpha);
          if (total <= 0) continue;
          cr = (cr*alpha+ur*under*(1-alpha))/total;
          cg = (cg*alpha+ug*under*(1-alpha))/total;
          cb = (cb*alpha+ub*under*(1-alpha))/total;
          alpha = total;
        }
        pixels[o] = cr; pixels[o+1] = cg; pixels[o+2] = cb; pixels[o+3] = 255*alpha;
      }
    }
  }

  let drawn = false, lastSize = 0, lastYaw = 0, lastPitch = 0, lastT = 0;
  function draw(resolution,yaw,pitch,t) {
    resolution = max(16,resolution|0);
    drawn = true; lastSize = resolution; lastYaw = yaw; lastPitch = pitch; lastT = t;
    if (size !== resolution) allocate(resolution);
    const dark = typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark';
    table = lookup(dark ? 'dark' : 'light');
    lut = table.data;
    depth.fill(-Infinity);
    gbuf.fill(0);
    // Rotate the world by yaw then pitch about the camera's horizontal axis.
    const c=cos(yaw), s=sin(yaw), a=cos(pitch), b=sin(pitch);
    m.set([c,-b*s,a*s, 0,a,b, -s,-b*c,a*c, 0,0,0]);
    level = 0;
    upY = a; upZ = b;
    ground = Infinity;
    missing = 0;
    model(tools,t);
    // A finish seen for the first time: this frame follows its lookup.
    if (missing) return prepare(table,missing,draw.again);
    gather();
    occlude();
    // The floor is edge-on at eye level and hidden from below.
    const strength = max(0,min(1,(b-.04)/.26));
    cast(strength);
    paint(dark,strength);
    ctx.putImageData(frame,0,0);
  }
  draw.again = () => { if (drawn && canvas.isConnected !== false) draw(lastSize,lastYaw,lastPitch,lastT); };
  if (typeof WeakRef !== 'undefined') {
    for (const ref of live) if (!ref.deref()) live.delete(ref);
    live.add(new WeakRef(draw));
  }
  return draw;
}
