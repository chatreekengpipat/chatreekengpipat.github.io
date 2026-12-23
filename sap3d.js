/* ============================================================
   sap3d.js · a small WebGL drawing engine for this site's mechanical
   figures (gear trains, balances, exploded parts, data-model graphs).

   No library. Physically based shading in a procedural studio
   (softboxes, horizon, floor bounce), a shadow map from the key light
   with a blurred copy for the floor shadow and contact darkening, a
   faint bevel highlight in place of drafted edges, a little bloom on
   glowing parts, orbit camera with inertia, id-buffer picking and HTML
   labels that follow 3D anchors.

   Colours are read from the page tokens (--accent, --gold, --bg …),
   so both themes work and nothing here hard-codes a palette. A colour
   name also picks a finish: steel = satin aluminium, steelDark =
   graphite, navy = anodised, brass / gold = polished, paper = matt.
   Motion: renders only while on screen and only while something
   moves; `prefers-reduced-motion` stops idle drift and snaps state.

   Passes: light depth + its blur (only when a part moved), the main
   pass on the antialiased canvas, bloom (only while something glows).
   Plain WebGL1, no extension required. Without high precision in the
   fragment shader or without a render target the figure still draws,
   lit but unshadowed, on a soft blob. A phone-sized figure reads the
   shadow map nine times a pixel instead of sixteen, and a device that
   stays slow first loses resolution, then the shadow pass.

   API (window.SAP3D)
     view = SAP3D.create(hostEl, { camera, grid, autoRotate,
                                   shadows, light })
     node = view.add(geometry, { pos, rot, scale, color, edge, name,
                                 pick, shadow, parent, alpha, data,
                                 metal, rough, cast })
       edge:  default = bevel highlight · false = none · a colour = a
              drawn outline in that colour (for flat marker rings)
       metal, rough: override the finish that the colour name implies
       shadow: false or cast: false = this part casts no shadow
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

  /* ---------------- the studio ----------------
     A key softbox (it also casts the shadows), a long fill strip and a
     cool rim strip behind the model. The rig is fixed in the world, so
     reflections slide over the parts as the camera orbits. */
  function rig(c) { c = V.norm(c); var u = V.norm(V.cross([0, 1, 0], c)); return { c: c, u: u, v: V.cross(c, u) }; }
  function glv(a) { return 'vec3(' + a[0].toFixed(4) + ',' + a[1].toFixed(4) + ',' + a[2].toFixed(4) + ')'; }
  var KEY = [-0.45, 0.82, 0.36], FILL = rig([0.75, 0.30, 0.58]), RIM = rig([0.12, 0.46, -0.88]);

  /* ---------------- shaders ----------------
     GLSL ES 1.00 only. Depth is packed into RGBA8, so neither a depth
     texture nor a float texture is needed. Colour output is
     premultiplied: the canvas is transparent over the page. */
  var HP = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  var UNPACK = 'float unpack(vec4 c){return dot(c.rgb,vec3(1.0,0.00392156863,0.0000153787005));}\n';

  var VS_SOLID = [
    'attribute vec3 aP;attribute vec3 aN;',
    'uniform mat4 uVP;uniform mat4 uM;uniform mat4 uL;uniform mat3 uN;uniform float uOff;',
    'varying vec3 vN;varying vec3 vW;varying vec3 vS;',
    'void main(){',
    '  vec4 w=uM*vec4(aP,1.0);vW=w.xyz;vN=normalize(uN*aN);',
    '  vS=(uL*vec4(w.xyz+vN*uOff,1.0)).xyz;',
    '  gl_Position=uVP*w;',
    '}'].join('\n');

  var FS_SOLID = HP + [
    'varying vec3 vN;varying vec3 vW;varying vec3 vS;',
    'uniform vec3 uC;uniform vec4 uGlow;uniform vec3 uBg;uniform vec3 uEye;',
    'uniform vec3 uKey;uniform vec3 uKeyU;uniform vec3 uKeyV;',
    'uniform vec4 uMat;',   /* metal, roughness, alpha, dim */
    'uniform vec4 uFog;',   /* start, end, dark theme, shadows on */
    'uniform vec4 uShP;',   /* map size, 1/size, depth range, occlusion distance */
    'uniform float uBias;',
    'uniform vec4 uScn;',   /* scene centre x, floor height, centre z, radius */
    'uniform sampler2D uSh;uniform sampler2D uSb;',
    UNPACK,
    /* a softbox seen in direction d: centre c, axes u v, half size hs, edge softness s */
    'float card(vec3 d,vec3 c,vec3 u,vec3 v,vec2 hs,float s){',
    '  float z=dot(d,c);',
    '  vec2 p=vec2(dot(d,u),dot(d,v))/max(z,0.05);',
    '  vec2 a=1.0-smoothstep(hs-s,hs+s,abs(p));',
    '  return a.x*a.y*smoothstep(0.0,0.3,z);',
    '}',
    /* a box of texels with bilinear edges, smooth at any map size: 3x3 texels
       in 16 reads, or 2x2 in 9 reads for a phone-sized figure (its map is
       half the size, so the shadow edge is as soft on the model) */
    'float pcf(vec3 sc){',
    '#ifdef LITE',
    '  vec2 t=sc.xy*uShP.x-1.0;vec2 f=fract(t);vec2 b=(floor(t)+0.5)*uShP.y;float s=0.0;',
    '  for(int j=0;j<=2;j++){',
    '    float wy=j==0?1.0-f.y:(j==2?f.y:1.0);',
    '    for(int i=0;i<=2;i++){',
    '      float wx=i==0?1.0-f.x:(i==2?f.x:1.0);',
    '      s+=wx*wy*step(sc.z,unpack(texture2D(uSh,b+vec2(float(i),float(j))*uShP.y)));',
    '    }',
    '  }',
    '  return s*0.25;',
    '#else',
    '  vec2 t=sc.xy*uShP.x-0.5;vec2 f=fract(t);vec2 b=(floor(t)+0.5)*uShP.y;float s=0.0;',
    '  for(int j=-1;j<=2;j++){',
    '    float wy=j==-1?1.0-f.y:(j==2?f.y:1.0);',
    '    for(int i=-1;i<=2;i++){',
    '      float wx=i==-1?1.0-f.x:(i==2?f.x:1.0);',
    '      s+=wx*wy*step(sc.z,unpack(texture2D(uSh,b+vec2(float(i),float(j))*uShP.y)));',
    '    }',
    '  }',
    '  return s/9.0;',
    '#endif',
    '}',
    'void main(){',
    '  vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;',
    '  vec3 v=normalize(uEye-vW);',
    '  float dark=uFog.z,metal=uMat.x*(1.0-0.35*uFog.z),rough=uMat.y;',
    '  float NoV=max(dot(n,v),0.001),NoK=dot(n,uKey);',
    /* key shadow, and occlusion from the blurred light depth */
    '  float sh=1.0,ao=1.0;',
    '  if(uFog.w>0.5){',
    '    vec2 inb=step(vec2(0.0),vS.xy)*step(vS.xy,vec2(1.0));',
    '    float zb=dot(texture2D(uSb,vS.xy,-4.0).ba,vec2(1.0,0.00392156863));',
    '    float occ=clamp((vS.z-zb)*uShP.z/uShP.w,0.0,1.0)*inb.x*inb.y;',
    '    ao=1.0-occ;',
    '    if(NoK>0.0)sh=mix(1.0,pcf(vec3(vS.xy,vS.z-uBias*(1.0+2.5*(1.0-NoK)))),inb.x*inb.y);',
    '  }',
    '  vec3 base=uC;',
    '  vec3 F0=mix(vec3(0.04),base,metal);',
    /* the studio is a room, not a sky: brighter toward the key, duller close to the floor */
    '  vec3 rel=(vW-uScn.xyz)/uScn.w;',
    '  float near=1.0+0.22*clamp(dot(rel,uKey),-1.0,1.0);',
    '  float lift=smoothstep(0.0,0.25,rel.y);',
    /* diffuse: sky and floor bounce, key, wrapped fill, rim */
    '  float up=n.y*0.5+0.5;',
    '  vec3 skyA=mix(vec3(0.48,0.49,0.51),vec3(0.130,0.150,0.190),dark);',
    '  vec3 gndA=mix(vec3(0.38,0.38,0.39),vec3(0.046,0.054,0.068),dark)*mix(0.5,1.0,lift);',
    '  vec3 keyC=mix(vec3(0.72,0.70,0.66),vec3(1.00,0.97,0.92),dark)*near;',
    '  vec3 filC=mix(vec3(0.15,0.16,0.18),vec3(0.06,0.07,0.09),dark);',
    '  vec3 rimC=mix(vec3(0.10,0.11,0.12),vec3(0.20,0.33,0.48),dark);',
    '  float kd=max(NoK,0.0)*mix(mix(0.16,0.05,dark),1.0,sh);',
    '  float fw=dot(n,' + glv(FILL.c) + ')*0.5+0.5;',
    '  float aoA=mix(1.0,ao,mix(0.50,0.62,dark));',
    '  vec3 E=mix(gndA,skyA,up)*aoA+keyC*kd+filC*fw*fw*mix(1.0,ao,0.4)+rimC*max(dot(n,' + glv(RIM.c) + '),0.0);',
    '  vec3 col=base*(1.0-metal)*E;',
    /* reflections: the room, then the softboxes */
    '  vec3 r=normalize(reflect(-v,n)*2.6+rel-vec3(0.0,0.3,0.0));',
    '  float s=0.03+rough*0.9,w=0.03+rough*0.6;',
    '  vec3 zen=mix(vec3(0.74,0.76,0.80),vec3(0.040,0.050,0.070),dark);',
    '  vec3 hor=mix(vec3(0.46,0.48,0.52),vec3(0.110,0.135,0.175),dark);',
    '  vec3 gnd=mix(vec3(0.56,0.57,0.60),vec3(0.030,0.035,0.045),dark)*mix(0.6,1.0,lift);',
    /* the floor is brightest straight down and falls away toward the horizon */
    '  vec3 room=mix(gnd*mix(0.62,1.0,smoothstep(0.0,0.85,-r.y)),mix(hor,zen,smoothstep(0.0,0.9,r.y)),smoothstep(-w,w,r.y));',
    '  room*=1.0-0.30*(1.0-rough)*exp(-r.y*r.y*90.0);',
    '  float kc=card(r,uKey,uKeyU,uKeyV,vec2(0.52,0.38),s);',
    '  float fc=card(r,' + glv(FILL.c) + ',' + glv(FILL.u) + ',' + glv(FILL.v) + ',vec2(1.0,0.16),s);',
    '  float rc=card(r,' + glv(RIM.c) + ',' + glv(RIM.u) + ',' + glv(RIM.v) + ',vec2(1.3,0.14),s);',
    '  float tc=card(r,vec3(0.0,1.0,0.0),vec3(1.0,0.0,0.0),vec3(0.0,0.0,1.0),vec2(0.85,0.5),s);',
    '  vec3 env=room*mix(1.0,ao,0.58)',
    '    +mix(vec3(2.7,2.65,2.55),vec3(2.3,2.25,2.15),dark)*kc*mix(0.2,1.0,sh)*near',
    '    +mix(vec3(1.30,1.36,1.46),vec3(0.34,0.40,0.52),dark)*fc',
    '    +mix(vec3(1.15,1.20,1.30),vec3(1.3,1.8,2.4),dark)*rc',
    '    +mix(vec3(0.85,0.87,0.90),vec3(0.30,0.36,0.46),dark)*tc*mix(1.0,ao,0.8);',
    '  vec4 q=rough*vec4(-1.0,-0.0275,-0.572,0.022)+vec4(1.0,0.0425,1.04,-0.04);',
    '  float a004=min(q.x*q.x,exp2(-9.28*NoV))*q.x+q.y;',
    '  vec2 AB=vec2(-1.04,1.04)*a004+q.zw;',
    '  col+=env*(F0*AB.x+AB.y);',
    /* GGX lobe of the key, widened a little because the source is a softbox */
    '  if(NoK>0.0&&sh>0.0){',
    '    vec3 h=normalize(uKey+v);',
    '    float NoH=max(dot(n,h),0.0),VoH=max(dot(v,h),0.0),NoL=max(NoK,0.001);',
    '    float a=max(rough*rough,0.09),a2=a*a,dd=NoH*NoH*(a2-1.0)+1.0;',
    '    float D=a2/(3.14159*dd*dd);',
    '    float G=0.5/(NoL*sqrt(NoV*NoV*(1.0-a2)+a2)+NoV*sqrt(NoL*NoL*(1.0-a2)+a2));',
    '    col+=keyC*(F0+(1.0-F0)*pow(1.0-VoH,5.0))*(D*G*NoL*sh*1.6);',
    '  }',
    /* a highlighted part glows most where it turns away, like a lit edge */
    '  col+=uGlow.rgb*mix(1.0,0.35+1.3*pow(1.0-NoV,2.0),uGlow.a);',
    /* soft shoulder above 0.6, then sRGB */
    '  col=mix(col,0.6+0.4*(1.0-exp(-(col-0.6)*2.5)),step(0.6,col));',
    '  col=pow(max(col,0.0),vec3(0.4545));',
    '  float f=clamp((length(uEye-vW)-uFog.x)/(uFog.y-uFog.x),0.0,1.0);',
    '  col=mix(col,uBg,max(f*0.6,uMat.w));',
    '  col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-0.5)/255.0;',
    '  gl_FragColor=vec4(col*uMat.z,uMat.z);',
    '}'].join('\n');

  /* light depth, packed into rgb */
  var VS_DEPTH = 'attribute vec3 aP;uniform mat4 uL;uniform mat4 uM;varying float vZ;' +
    'void main(){vec4 p=uL*(uM*vec4(aP,1.0));vZ=p.z;gl_Position=vec4(p.xy*2.0-1.0,p.z*2.0-1.0,1.0);}';
  var FS_DEPTH = HP + 'varying float vZ;void main(){float d=clamp(vZ,0.0,0.99999);vec3 e=fract(d*vec3(1.0,255.0,65025.0));e.xy-=e.yz/255.0;gl_FragColor=vec4(e,1.0);}';

  /* one pass over the light depth: r = soft floor shadow, g = contact
     shadow (near blockers, and the floor next to a part), ba = blurred
     depth for the occlusion term on the parts */
  var VS_QUAD = 'attribute vec2 aQ;varying vec2 vUv;void main(){vUv=aQ*0.5+0.5;gl_Position=vec4(aQ,0.0,1.0);}';
  var FS_BLUR = HP + [
    'varying vec2 vUv;uniform sampler2D uSh;',
    'uniform vec4 uP;',    /* tap spacing, depth range, contact distance, floor on */
    'uniform vec4 uFl;',   /* floor depth = dot(uFl.xy, uv) + uFl.z · w = depth bias */
    UNPACK,
    'void main(){',
    '  float wide=0.0,tight=0.0,zs=0.0,ws=0.0,wt=0.0;',
    '  for(int j=0;j<6;j++){for(int i=0;i<6;i++){',
    '    vec2 o=vec2(float(i),float(j))-2.5;',
    '    vec2 uv=vUv+o*uP.x;',
    '    float z=unpack(texture2D(uSh,uv));',
    '    float zf=mix(2.0,dot(uFl.xy,uv)+uFl.z,uP.w);',
    '    float r2=dot(o,o);',
    '    float w=exp(-r2*0.16),wn=exp(-r2*0.7);',
    '    float occ=step(z+uFl.w,zf)*step(z,0.9999)*uP.w;',
    '    float h=(zf-z)*uP.y/uP.z;',
    '    wide+=w*occ*(0.3+0.7*exp(-h*0.4));ws+=w;',
    '    tight+=wn*occ*exp(-h);wt+=wn;',
    '    zs+=w*min(z,min(zf,1.0));',
    '  }}',
    '  float zb=min(zs/ws,0.9999);',
    /* what the floor itself loses to the parts standing next to it */
    '  float fo=clamp((min(dot(uFl.xy,vUv)+uFl.z,1.0)-zb)*uP.y/(uP.z*0.55),0.0,1.0)*uP.w;',
    '  vec2 e=fract(zb*vec2(1.0,255.0));e.x-=e.y/255.0;',
    '  gl_FragColor=vec4(wide/ws,min(1.0,tight/wt*0.6+fo*0.7),e);',
    '}'].join('\n');

  /* the studio floor: shadow over the page, plus a pool of light in the dark theme */
  var VS_FLOOR = 'attribute vec2 aQ;uniform mat4 uVP;uniform mat4 uL;uniform vec4 uCtr;varying vec2 vQ;varying vec3 vS;' +
    'void main(){vQ=aQ;vec4 p=vec4(uCtr.x+aQ.x*uCtr.w,uCtr.y,uCtr.z+aQ.y*uCtr.w,1.0);vS=(uL*p).xyz;gl_Position=uVP*p;}';
  var FS_FLOOR = HP + [
    'varying vec2 vQ;varying vec3 vS;',
    'uniform sampler2D uSb;',
    'uniform vec4 uA;',     /* soft strength, contact strength, ceiling, shadows on */
    'uniform vec3 uSc;uniform vec4 uPool;uniform vec3 uLod;',   /* uLod: two mip biases, half a texel of the coarser level */
    'void main(){',
    '  float fade=1.0-smoothstep(0.45,1.0,length(vQ));',
    '  float s=0.0;',
    '  if(uA.w>0.5){',
    '    vec2 inb=step(vec2(0.0),vS.xy)*step(vS.xy,vec2(1.0));',
    '    vec2 c=texture2D(uSb,vS.xy,uLod.x).rg;',
    /* four reads half a texel apart turn the coarse level into a smooth tent, not blocks */
    '    vec2 d=(texture2D(uSb,vS.xy+vec2(uLod.z,uLod.z),uLod.y).rg+texture2D(uSb,vS.xy+vec2(-uLod.z,uLod.z),uLod.y).rg',
    '      +texture2D(uSb,vS.xy+vec2(uLod.z,-uLod.z),uLod.y).rg+texture2D(uSb,vS.xy-vec2(uLod.z,uLod.z),uLod.y).rg)*0.25;',
    '    s=((c.r*0.45+d.r*0.55)*uA.x+(c.g*0.6+d.g*0.4)*uA.y)*inb.x*inb.y;',
    '  }else{',
    '    s=exp(-dot(vQ,vQ)*uPool.a)*uA.x;',
    '  }',
    '  s=min(s,uA.z)*fade;',
    '  float lit=exp(-dot(vQ,vQ)*4.5)*fade*(1.0-s/uA.z);',
    '  gl_FragColor=vec4(uSc*s+uPool.rgb*lit,s);',
    '}'].join('\n');

  /* content lines and the floor grid: screen-space quads of constant width */
  var LINE_HEAD = 'attribute vec3 aA;attribute vec3 aB;attribute vec2 aS;uniform mat4 uVP;uniform mat4 uM;uniform vec2 uRes;uniform float uW;';
  var LINE_BODY = 'vec4 wa=uM*vec4(aA,1.0);vec4 wb=uM*vec4(aB,1.0);vec4 a=uVP*wa;vec4 b=uVP*wb;vec4 p=mix(a,b,aS.y);vec3 wp=mix(wa.xyz,wb.xyz,aS.y);' +
    'vec2 sa=a.xy/max(a.w,0.0001)*uRes;vec2 sb=b.xy/max(b.w,0.0001)*uRes;vec2 dir=sb-sa;float l=length(dir);dir=l>0.0001?dir/l:vec2(1.0,0.0);' +
    'vec2 nrm=vec2(-dir.y,dir.x);p.xy+=nrm*aS.x*uW/uRes*p.w;p.z-=0.00035*p.w;';
  var VS_LINE = LINE_HEAD + 'varying float vD;varying vec3 vP;void main(){' + LINE_BODY + 'vD=p.w;vP=wp;gl_Position=p;}';
  var FS_LINE = 'precision mediump float;uniform vec3 uC;uniform vec3 uBg;uniform float uA;uniform float uFog0;uniform float uFog1;uniform vec4 uFade;varying float vD;varying vec3 vP;' +
    'void main(){float f=clamp((vD-uFog0)/(uFog1-uFog0),0.0,1.0);' +
    'float g=uFade.w>0.0?1.0-smoothstep(uFade.z,uFade.w,length(vP.xz-uFade.xy)):1.0;' +
    'float a=uA*(1.0-f*0.55)*g;gl_FragColor=vec4(mix(uC,uBg,f*0.8)*a,a);}';

  /* bevel highlight: an edge is lit as the chamfer between its two faces
     would be, added over the solid. No outline: unlit edges draw nothing. */
  var VS_BEVEL = LINE_HEAD + [
    'attribute vec3 aNb;uniform mat4 uL;uniform mat3 uN;uniform vec3 uEye;uniform vec3 uKey;',
    'varying vec3 vI;varying vec3 vS;',
    'void main(){' + LINE_BODY,
    '  vec3 nb=uN*aNb;float ln=length(nb);vec3 n=nb/max(ln,0.0001);vec3 v=normalize(uEye-wp);',
    '  float face=smoothstep(0.15,0.6,dot(n,v))*step(0.0001,ln);',
    '  float g=pow(max(dot(n,normalize(uKey+v)),0.0),14.0)*step(0.0,dot(n,uKey));',
    '  float sky=smoothstep(-0.2,0.7,reflect(-v,n).y);',
    '  vI=vec3(face*g,face*sky,p.w);',
    '  vS=(uL*vec4(wp+n*0.03,1.0)).xyz;',
    '  gl_Position=p;',
    '}'].join('\n');
  var FS_BEVEL = HP + [
    'varying vec3 vI;varying vec3 vS;',
    'uniform vec4 uK;',     /* key strength, sky strength, fog start, fog end */
    'uniform vec3 uTint;uniform float uShOn;uniform sampler2D uSh;',
    UNPACK,
    'void main(){',
    '  float f=clamp((vI.z-uK.z)/(uK.w-uK.z),0.0,1.0);',
    '  float sh=1.0;',
    '  if(uShOn>0.5)sh=step(vS.z-0.004,unpack(texture2D(uSh,vS.xy)));',
    '  gl_FragColor=vec4(uTint*((vI.x*uK.x*sh+vI.y*uK.y)*(1.0-f)),0.0);',
    '}'].join('\n');

  /* flat colour: the pick buffer and the bloom mask */
  var VS_FLAT = 'attribute vec3 aP;uniform mat4 uVP;uniform mat4 uM;void main(){gl_Position=uVP*(uM*vec4(aP,1.0));}';
  var FS_FLAT = 'precision mediump float;uniform vec3 uC;void main(){gl_FragColor=vec4(uC,1.0);}';

  /* bloom: thirteen reads of the small mask, added over the frame */
  var FS_BLOOM = 'precision mediump float;varying vec2 vUv;uniform sampler2D uT;uniform vec2 uPx;uniform vec2 uK;' +
    'vec3 t(float x,float y){return texture2D(uT,vUv+uPx*vec2(x,y)).rgb;}' +
    'void main(){vec3 s=t(0.0,0.0)*0.16+(t(0.42,0.42)+t(-0.42,0.42)+t(0.42,-0.42)+t(-0.42,-0.42))*0.11' +
    '+(t(1.0,0.0)+t(-1.0,0.0)+t(0.0,1.0)+t(0.0,-1.0)+t(0.71,0.71)+t(-0.71,0.71)+t(0.71,-0.71)+t(-0.71,-0.71))*0.05;' +
    'gl_FragColor=vec4(s*uK.x,max(s.r,max(s.g,s.b))*uK.y);}';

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
  function toLinear(o, c) { o[0] = Math.pow(c[0], 2.2); o[1] = Math.pow(c[1], 2.2); o[2] = Math.pow(c[2], 2.2); return o; }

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
    /* material tones derived from tokens: steel = pale aluminium, steelDark =
       graphite, brass = the gold token, navy = the accent fill */
    pal.steel = dark ? mix(pal.surface2, [0.80,0.85,0.89], 0.52) : mix(pal.surface2, [1,1,1], 0.32);
    pal.steelDark = dark ? mix(pal.surface2, [0.36,0.40,0.45], 0.30) : mix(pal.ink, pal.surface2, 0.34);
    pal.navy = dark ? mix(pal.accent, [1,1,1], 0.12) : pal.accent;
    pal.brass = dark ? mix(pal.gold, [0,0,0], 0.12) : mix(pal.gold, [1,1,1], 0.08);
    pal.paper = dark ? mix(bg, [1,1,1], 0.82) : [1,0.995,0.97];
    pal.signal = dark ? mix(pal.accent, [1,1,1], 0.34) : [0.02, 0.37, 0.97];
    pal.edge = dark ? mix(pal.ink, bg, 0.42) : mix(pal.ink, bg, 0.18);
    pal.grid = dark ? mix(bg, pal.border, 0.55) : mix(bg, pal.border, 0.6);
    pal.shade = dark ? [0,0,0] : mix(pal.ink, pal.accent, 0.22);
    /* the same tones in linear light, for shading */
    pal.lin = {};
    Object.keys(pal).forEach(function (k) { if (Array.isArray(pal[k])) pal.lin[k] = toLinear([0,0,0], pal[k]); });
    return pal;
  }
  var parsed = {}, parsedLin = {};
  function resolveColor(view, c) {
    if (Array.isArray(c)) return c;
    if (Array.isArray(view.pal[c])) return view.pal[c];
    return parsed[c] || (parsed[c] = parseColor(c, null)) || view.pal.steel;
  }
  /* linear colour without allocating: palette names and CSS strings are cached */
  function linearColor(view, c, scratch) {
    if (Array.isArray(c)) return toLinear(scratch, c);
    if (view.pal.lin[c]) return view.pal.lin[c];
    var p = parsedLin[c];
    if (p === undefined) { var s = parseColor(c, null); p = parsedLin[c] = s ? toLinear([0,0,0], s) : null; }
    return p || view.pal.lin.steel;
  }
  /* finish implied by a colour name: [metalness, roughness] */
  var FINISH = { steel: [0.5, 0.34], steelDark: [0.4, 0.40], navy: [0.6, 0.27], brass: [0.85, 0.27], gold: [0.9, 0.22], paper: [0, 0.62], signal: [0, 0.34, 0.22] }, ENAMEL = [0, 0.40];

  /* ---------------- matrices written in place (nothing allocated per frame) ---------------- */
  var IDENT = new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
  var tmpV = new Float32Array(16), tmpP = new Float32Array(16);
  function trsInto(o, p, r, s) {
    var cx = Math.cos(r[0]), sx = Math.sin(r[0]), cy = Math.cos(r[1]), sy = Math.sin(r[1]), cz = Math.cos(r[2]), sz = Math.sin(r[2]);
    // R = Ry * Rx * Rz  (yaw, pitch, roll), as SAPGeometry.M.trs
    o[0] = (cy*cz + sy*sx*sz)*s[0]; o[1] = cx*sz*s[0]; o[2] = (-sy*cz + cy*sx*sz)*s[0]; o[3] = 0;
    o[4] = (-cy*sz + sy*sx*cz)*s[1]; o[5] = cx*cz*s[1]; o[6] = (sy*sz + cy*sx*cz)*s[1]; o[7] = 0;
    o[8] = sy*cx*s[2]; o[9] = -sx*s[2]; o[10] = cy*cx*s[2]; o[11] = 0;
    o[12] = p[0]; o[13] = p[1]; o[14] = p[2]; o[15] = 1;
    return o;
  }
  function mulInto(o, a, b) {   // o must not be a or b
    for (var j = 0; j < 16; j += 4) {
      var b0 = b[j], b1 = b[j+1], b2 = b[j+2], b3 = b[j+3];
      o[j]   = a[0]*b0 + a[4]*b1 + a[8]*b2 + a[12]*b3;
      o[j+1] = a[1]*b0 + a[5]*b1 + a[9]*b2 + a[13]*b3;
      o[j+2] = a[2]*b0 + a[6]*b1 + a[10]*b2 + a[14]*b3;
      o[j+3] = a[3]*b0 + a[7]*b1 + a[11]*b2 + a[15]*b3;
    }
    return o;
  }
  /* projection * look-at with a fixed world up */
  function cameraInto(o, fov, asp, near, far, e, c) {
    var zx = e[0]-c[0], zy = e[1]-c[1], zz = e[2]-c[2], l = Math.sqrt(zx*zx + zy*zy + zz*zz) || 1;
    zx /= l; zy /= l; zz /= l;
    var xx = zz, xz = -zx; l = Math.sqrt(xx*xx + xz*xz) || 1; xx /= l; xz /= l;
    var yx = zy*xz, yy = zz*xx - zx*xz, yz = -zy*xx, m = tmpV, p = tmpP;
    m[0] = xx; m[1] = yx; m[2] = zx; m[3] = 0; m[4] = 0; m[5] = yy; m[6] = zy; m[7] = 0; m[8] = xz; m[9] = yz; m[10] = zz; m[11] = 0;
    m[12] = -(xx*e[0] + xz*e[2]); m[13] = -(yx*e[0] + yy*e[1] + yz*e[2]); m[14] = -(zx*e[0] + zy*e[1] + zz*e[2]); m[15] = 1;
    var t = 1 / Math.tan(fov / 2), nf = 1 / (near - far);
    p.fill(0); p[0] = t / asp; p[5] = t; p[10] = (far + near) * nf; p[11] = -1; p[14] = 2 * far * near * nf;
    return mulInto(o, p, m);
  }
  /* inverse transpose of the upper 3x3 for a scaled rotation: each axis over its squared length */
  function normalInto(o, m) {
    for (var c = 0; c < 3; c++) {
      var x = m[c*4], y = m[c*4+1], z = m[c*4+2], l = x*x + y*y + z*z || 1;
      o[c*3] = x / l; o[c*3+1] = y / l; o[c*3+2] = z / l;
    }
    return o;
  }

  /* One normal per drafted edge: the bisector of the faces that meet there.
     The bevel highlight is lit with it. Edges on a single flat face get none. */
  var bevelCache = new WeakMap();
  function bevels(g) {
    var out = bevelCache.get(g);
    if (out) return out;
    var t = g.tri, e = g.edge, ns = e.length / 6, i, j;
    out = new Float32Array(ns * 3);
    var byEdge = new Map(), byVert = new Map();
    function key(x, y, z) { return Math.round(x * 4096) + ',' + Math.round(y * 4096) + ',' + Math.round(z * 4096); }
    function put(map, id, nx, ny, nz) {
      var a = map.get(id);
      if (!a) { map.set(id, [nx, ny, nz]); return; }
      for (var q = 0; q < a.length; q += 3) if (a[q]*nx + a[q+1]*ny + a[q+2]*nz > 0.985) return;   // one face direction counts once
      a.push(nx, ny, nz);
    }
    for (i = 0; i + 17 < t.length; i += 18) {
      var ax = t[i], ay = t[i+1], az = t[i+2], bx = t[i+6], by = t[i+7], bz = t[i+8], cx = t[i+12], cy = t[i+13], cz = t[i+14];
      var ux = bx-ax, uy = by-ay, uz = bz-az, vx = cx-ax, vy = cy-ay, vz = cz-az;
      var nx = uy*vz - uz*vy, ny = uz*vx - ux*vz, nz = ux*vy - uy*vx, l = Math.sqrt(nx*nx + ny*ny + nz*nz);
      if (l < 1e-9) continue;
      nx /= l; ny /= l; nz /= l;
      if (t[i+3]*nx + t[i+4]*ny + t[i+5]*nz < 0) { nx = -nx; ny = -ny; nz = -nz; }   // follow the stored normal, not the winding
      var ka = key(ax, ay, az), kb = key(bx, by, bz), kc = key(cx, cy, cz);
      put(byEdge, ka < kb ? ka + '|' + kb : kb + '|' + ka, nx, ny, nz);
      put(byEdge, kb < kc ? kb + '|' + kc : kc + '|' + kb, nx, ny, nz);
      put(byEdge, kc < ka ? kc + '|' + ka : ka + '|' + kc, nx, ny, nz);
      put(byVert, ka, nx, ny, nz); put(byVert, kb, nx, ny, nz); put(byVert, kc, nx, ny, nz);
    }
    for (i = 0; i < ns; i++) {
      var p = key(e[i*6], e[i*6+1], e[i*6+2]), q2 = key(e[i*6+3], e[i*6+4], e[i*6+5]);
      var a = byEdge.get(p < q2 ? p + '|' + q2 : q2 + '|' + p), sx = 0, sy = 0, sz = 0, lists = a && a.length >= 6 ? [a] : [byVert.get(p), byVert.get(q2)];
      var faces = 0;
      for (j = 0; j < lists.length; j++) {
        var f = lists[j];
        if (!f) continue;
        for (var k = 0; k < f.length; k += 3) { sx += f[k]; sy += f[k+1]; sz += f[k+2]; faces++; }
      }
      var len = Math.sqrt(sx*sx + sy*sy + sz*sz);
      if (faces < 2 || len < 0.3) continue;   // a flat face, or two faces back to back
      out[i*3] = sx / len; out[i*3+1] = sy / len; out[i*3+2] = sz / len;
    }
    bevelCache.set(g, out);
    return out;
  }
  var CORNERS = [-1,0, 1,0, 1,1, -1,0, 1,1, -1,1];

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
    try { gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' }); } catch (e) {}
    if (!gl) { host.classList.add('s3d-nogl'); return null; }
    host.classList.add('s3d-on');

    var P, quadBuf, blank, hiP = false, lost = false, disposed = false, events = new AbortController();
    var lite = Math.max(host.clientWidth, host.clientHeight) < 620;   // a phone-sized figure: fewer shadow reads
    /* extras: the figure still draws when one of them does not compile */
    function optional(vs, fs) { try { return prog(gl, vs, fs); } catch (e) { if (window.console) console.warn('sap3d: optional pass disabled', e); return null; } }
    function programs() {
      P = { solid: prog(gl, VS_SOLID, (lite ? '#define LITE\n' : '') + FS_SOLID), line: prog(gl, VS_LINE, FS_LINE), floor: prog(gl, VS_FLOOR, FS_FLOOR), flat: prog(gl, VS_FLAT, FS_FLAT) };
      P.depth = optional(VS_DEPTH, FS_DEPTH); P.blur = optional(VS_QUAD, FS_BLUR);
      P.bevel = optional(VS_BEVEL, FS_BEVEL); P.bloom = optional(VS_QUAD, FS_BLOOM);
      quadBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, 1,1, -1,-1, 1,1, -1,1]), gl.STATIC_DRAW);
      blank = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, blank);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255,255,255,255]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      var pf = gl.getShaderPrecisionFormat && gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
      hiP = !!pf && pf.precision > 0;
    }
    try { programs(); } catch (e) {
      if (window.console) console.warn('sap3d: shaders unavailable, showing the text version', e);
      host.classList.remove('s3d-on'); host.classList.add('s3d-nogl');
      return null;
    }
    /* an RGBA8 render target, optionally with a depth buffer. linear may be
       'mips' for a power-of-two target whose owner rebuilds the mip chain */
    function target(w, h, depth, linear) {
      var t = { w: w, h: h, tex: gl.createTexture(), fb: gl.createFramebuffer(), rb: null, ok: false }, f = linear ? gl.LINEAR : gl.NEAREST;
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      if (linear === 'mips') gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, linear === 'mips' ? gl.LINEAR_MIPMAP_LINEAR : f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
      if (depth) {
        t.rb = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, t.rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, t.rb);
      }
      t.ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return t;
    }
    function freeTarget(t) {
      if (!t) return;
      gl.deleteFramebuffer(t.fb); gl.deleteTexture(t.tex);
      if (t.rb) gl.deleteRenderbuffer(t.rb);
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
      shadows: opt.shadows !== false,
      _frameFns: [], _ev: { pick: [], hover: [] }, _awake: 0, _visible: false, _raf: 0, _w: 0, _h: 0, _dpr: 1, _hover: null
    };

    var geoCache = new WeakMap(), meshes = new Set();
    function upload(g) {
      var c = geoCache.get(g);
      if (c) return c;
      var t = g.tri, i, j;
      c = { n: t.length / 6, en: 0, lo: [0,0,0], hi: [0,0,0] };
      c.tri = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, c.tri); gl.bufferData(gl.ARRAY_BUFFER, t, gl.STATIC_DRAW);
      // local bounds: the light frustum is fitted to them
      if (c.n) { c.lo = [Infinity, Infinity, Infinity]; c.hi = [-Infinity, -Infinity, -Infinity]; }
      for (i = 0; i < t.length; i += 6) for (j = 0; j < 3; j++) {
        if (t[i+j] < c.lo[j]) c.lo[j] = t[i+j];
        if (t[i+j] > c.hi[j]) c.hi[j] = t[i+j];
      }
      if (g.edge && g.edge.length) { c.edge = edgeBuffer(g); c.en = c.edge.n; }
      geoCache.set(g, c); meshes.add(c);
      return c;
    }
    /* drafted edges of a mesh: per vertex aA, aB, aS(side, end), aNb(bevel normal) */
    function edgeBuffer(g) {
      var seg = g.edge, nb = bevels(g), n = seg.length / 6, out = new Float32Array(n * 66), o = 0, i, c;
      for (i = 0; i < n; i++) {
        for (c = 0; c < 6; c++) {
          out[o++] = seg[i*6]; out[o++] = seg[i*6+1]; out[o++] = seg[i*6+2];
          out[o++] = seg[i*6+3]; out[o++] = seg[i*6+4]; out[o++] = seg[i*6+5];
          out[o++] = CORNERS[c*2]; out[o++] = CORNERS[c*2+1];
          out[o++] = nb[i*3]; out[o++] = nb[i*3+1]; out[o++] = nb[i*3+2];
        }
      }
      var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, out, gl.STATIC_DRAW);
      return { buf: b, n: n * 6 };
    }
    /* expand segments into screen-space quads: per vertex aA, aB, aS(side, end) */
    function lineBuffer(seg, reuse, keep) {
      var n = seg.length / 6, out = keep && keep.length === n * 48 ? keep : new Float32Array(n * 48), o = 0, i;
      for (i = 0; i < n; i++) {
        for (var c = 0; c < 6; c++) {
          out[o++] = seg[i*6]; out[o++] = seg[i*6+1]; out[o++] = seg[i*6+2];
          out[o++] = seg[i*6+3]; out[o++] = seg[i*6+4]; out[o++] = seg[i*6+5];
          out[o++] = CORNERS[c*2]; out[o++] = CORNERS[c*2+1];
        }
      }
      var b = reuse || gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, out, gl.DYNAMIC_DRAW);
      return { buf: b, n: n * 6, data: out };
    }

    function Node(o) {
      o = o || {};
      this.pos = o.pos ? o.pos.slice() : [0,0,0];
      this.rot = o.rot ? o.rot.slice() : [0,0,0];
      this.scale = o.scale == null ? [1,1,1] : (typeof o.scale === 'number' ? [o.scale,o.scale,o.scale] : o.scale.slice());
      this.parent = o.parent || null;
      this.color = o.color || 'steel';
      this.edge = o.edge === undefined ? 'edge' : o.edge;   // 'edge' → bevel highlight · false → none · a colour → outline
      this.edgeW = o.edgeW || 0.95;
      this.metal = o.metal;     // undefined → the finish of the colour name
      this.rough = o.rough;
      this.cast = o.cast !== false && o.shadow !== false;
      this.alpha = o.alpha == null ? 1 : o.alpha;
      this.glow = 0;            // 0..1 highlight, eased by the engine toward glowTo
      this.glowTo = 0;
      this.glowColor = o.glowColor || 'gold';
      this.dim = 0; this.dimTo = 0;   // 0..1 fade toward the background
      this.visible = o.visible !== false;
      this.pick = !!o.pick;
      this.shadow = o.shadow || 0;   // kept for older figures: every solid now casts its own shadow
      this.name = o.name || '';
      this.data = o.data || null;
      this.geo = null; this.world = new Float32Array(IDENT);
    }
    Node.prototype.set = function (o) { for (var k in o) this[k] = o[k]; view.frame(); return this; };

    view.group = function (o) { var n = new Node(o); view.nodes.push(n); return n; };
    view.add = function (g, o) { var n = new Node(o); n.geo = g; n.gpu = upload(g); view.nodes.push(n); view.frame(); return n; };
    view.remove = function (n) { var i = view.nodes.indexOf(n); if (i >= 0) view.nodes.splice(i, 1); shDirty = true; view.frame(); };
    /* free polyline / segment set (world or parent space). pts: flat [x,y,z,…] pairs */
    view.lines = function (seg, o) {
      o = o || {};
      var ls = { color: o.color || 'edge', width: o.width || 1.2, alpha: o.alpha == null ? 1 : o.alpha, parent: o.parent || null, visible: true, n: 0, buf: null, dash: 0 };
      ls.update = function (s) {
        var arr = s instanceof Float32Array ? s : new Float32Array(s);
        ls.points = arr;
        if (lost || disposed) return;
        var b = lineBuffer(arr, ls.buf, ls._data); ls.buf = b.buf; ls.n = b.n; ls._data = b.data; view.frame();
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
    var pickDirty = true, pick = null;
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
    var pickPx = new Uint8Array(4);
    function pickAt(e) {
      if (!view._vp || lost || disposed) return null;
      var r = canvas.getBoundingClientRect();
      var x = Math.floor((e.clientX - r.left) * view._w/r.width);
      var y = view._h - 1 - Math.floor((e.clientY - r.top) * view._h/r.height);
      if (!(x >= 0 && x < view._w && y >= 0 && y < view._h)) return null;
      if (pickDirty) { renderPick(); pickDirty = false; }
      gl.bindFramebuffer(gl.FRAMEBUFFER, pick.fb);
      gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pickPx);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      var id = pickPx[0] + pickPx[1] * 256;
      if (!id) return null;
      var n = view.nodes[id - 1];
      while (n && !n.pick && n.parent) n = n.parent;
      return n && n.pick ? n : null;
    }
    /* id buffer: its own target, flat colours, no blending. Shading and bloom never touch it. */
    function renderPick() {
      if (!pick || pick.w !== view._w || pick.h !== view._h) { freeTarget(pick); pick = target(view._w, view._h, true, false); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, pick.fb);
      gl.viewport(0, 0, pick.w, pick.h);
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var p = P.flat; gl.useProgram(p.p);
      gl.uniformMatrix4fv(p.u.uVP, false, view._vp);
      gl.enableVertexAttribArray(p.a.aP);
      for (var i = 0; i < view.nodes.length; i++) {
        var n = view.nodes[i];
        if (!n.geo || !n._vis) continue;
        var owner = n; while (owner && !owner.pick && owner.parent) owner = owner.parent;
        if (!owner || !owner.pick) continue;
        var id = i + 1;
        gl.uniform3f(p.u.uC, (id & 255) / 255, ((id >> 8) & 255) / 255, 0);
        gl.uniformMatrix4fv(p.u.uM, false, n.world);
        gl.bindBuffer(gl.ARRAY_BUFFER, n.gpu.tri);
        gl.vertexAttribPointer(p.a.aP, 3, gl.FLOAT, false, 24, 0);
        gl.drawArrays(gl.TRIANGLES, 0, n.gpu.n);
      }
      arraysOff(p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    /* ---------- frame ---------- */
    var last = 0, local = new Float32Array(16);
    function worldOf(n) {
      if (n._stamp === view._stamp) return n.world;
      var pw = n.parent ? worldOf(n.parent) : null;
      trsInto(local, n.pos, n.rot, n.scale);
      if (pw) mulInto(n.world, pw, local); else n.world.set(local);
      n._vis = n.visible && (!n.parent || n.parent._vis !== false);
      n._stamp = view._stamp;
      return n.world;
    }
    function tick(now) {
      view._raf = 0;
      if (!view._visible || document.hidden || lost || disposed) return;
      var interval = last ? now - last : 0;
      if (interval > 0 && interval < 250 && !reduce && (quality > 0.70 || view.shadows)) {
        samples++; frameMs += interval;
        if (samples === 32) {
          var avg = frameMs/samples;
          slow = avg > (quality > 0.70 ? 34 : 50) ? slow+1 : 0;
          samples = frameMs = 0;
          if (slow >= 2) {
            slow = 0;
            if (quality > 0.70) { quality = Math.max(0.70,quality-0.15); resize(); }
            else view.shadows = false;   // last step on a very slow device: the shadow pass and its reads go
          }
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

    /* ---------- light: bounds, shadow map, blurred copy ---------- */
    var keyRig = rig(opt.light || KEY), kx = keyRig.u, ky = keyRig.v, kz = keyRig.c;
    var Lm = new Float32Array(IDENT);     // world → light uv and depth, all 0..1
    var fit = { ok: false, cu: 0, cv: 0, half: 1, t0: 0, t1: 1, wx: 0, wz: 0, wr: 6 };
    var box = { n: 0, u0: 0, u1: 0, v0: 0, v1: 0, t0: 0, t1: 0, x0: 0, x1: 0, z0: 0, z1: 0 };
    var floorZ = new Float32Array(3);     // floor depth in the light map = floorZ[0]·u + floorZ[1]·v + floorZ[2]
    var SH = null, shDirty = true, shOff = false, glowT = null;
    function casts(n) { return n.geo && n._vis && n.cast && n.alpha >= 0.5; }
    function measureScene() {
      var b = box, i, k, n, g, m, x, y, z, wx, wy, wz, u, v, t;
      b.n = 0; b.u0 = b.v0 = b.t0 = b.x0 = b.z0 = Infinity; b.u1 = b.v1 = b.t1 = b.x1 = b.z1 = -Infinity;
      for (i = 0; i < view.nodes.length; i++) {
        n = view.nodes[i];
        if (!casts(n)) continue;
        g = n.gpu; m = n.world; b.n++;
        for (k = 0; k < 8; k++) {
          x = k & 1 ? g.hi[0] : g.lo[0]; y = k & 2 ? g.hi[1] : g.lo[1]; z = k & 4 ? g.hi[2] : g.lo[2];
          wx = m[0]*x + m[4]*y + m[8]*z + m[12]; wy = m[1]*x + m[5]*y + m[9]*z + m[13]; wz = m[2]*x + m[6]*y + m[10]*z + m[14];
          u = kx[0]*wx + kx[1]*wy + kx[2]*wz; v = ky[0]*wx + ky[1]*wy + ky[2]*wz; t = kz[0]*wx + kz[1]*wy + kz[2]*wz;
          if (u < b.u0) b.u0 = u; if (u > b.u1) b.u1 = u;
          if (v < b.v0) b.v0 = v; if (v > b.v1) b.v1 = v;
          if (t < b.t0) b.t0 = t; if (t > b.t1) b.t1 = t;
          if (wx < b.x0) b.x0 = wx; if (wx > b.x1) b.x1 = wx;
          if (wz < b.z0) b.z0 = wz; if (wz > b.z1) b.z1 = wz;
        }
      }
    }
    /* Square orthographic frustum around the casters. It is kept until the
       scene outgrows it or shrinks well inside it, so shadows do not swim. */
    function fitLight() {
      var b = box, f = fit;
      if (!b.n) { f.ok = false; return; }
      var half = Math.max(b.u1 - b.u0, b.v1 - b.v0) / 2, m = f.half * 0.93;
      if (f.ok && half > f.half * 0.55 && b.u0 > f.cu - m && b.u1 < f.cu + m && b.v0 > f.cv - m && b.v1 < f.cv + m && b.t0 > f.t0 && b.t1 < f.t1) return;
      var pad = (b.t1 - b.t0) * 0.12 + 0.4;
      f.ok = true; f.cu = (b.u0 + b.u1) / 2; f.cv = (b.v0 + b.v1) / 2; f.half = half * 1.16 + 0.05;
      f.t0 = b.t0 - pad; f.t1 = b.t1 + pad;
      if (view.grid) {
        // deep enough to hold the floor under the whole map, so no floor texel lies past the far plane
        var du = Math.abs(kx[1]) * f.half, dv = Math.abs(ky[1]) * f.half;
        f.t0 = Math.min(f.t0, (view.grid.y - f.cu * kx[1] - f.cv * ky[1] - du - dv) / kz[1] - 0.2);
      }
      f.wx = (b.x0 + b.x1) / 2; f.wz = (b.z0 + b.z1) / 2; f.wr = Math.sqrt((b.x1 - b.x0) * (b.x1 - b.x0) + (b.z1 - b.z0) * (b.z1 - b.z0)) / 2;
      var s = 1 / (2 * f.half), zr = f.t1 - f.t0;
      Lm[0] = kx[0]*s; Lm[1] = ky[0]*s; Lm[2] = -kz[0]/zr; Lm[3] = 0;
      Lm[4] = kx[1]*s; Lm[5] = ky[1]*s; Lm[6] = -kz[1]/zr; Lm[7] = 0;
      Lm[8] = kx[2]*s; Lm[9] = ky[2]*s; Lm[10] = -kz[2]/zr; Lm[11] = 0;
      Lm[12] = 0.5 - f.cu*s; Lm[13] = 0.5 - f.cv*s; Lm[14] = f.t1/zr; Lm[15] = 1;
      if (view.grid) {
        // a floor point with light coordinates (u, v) lies at depth A·u + B·v + C
        floorZ[0] = 2 * f.half * kx[1] / (kz[1] * zr);
        floorZ[1] = 2 * f.half * ky[1] / (kz[1] * zr);
        floorZ[2] = (f.t1 - (view.grid.y - (f.cu - f.half) * kx[1] - (f.cv - f.half) * ky[1]) / kz[1]) / zr;
      }
    }
    function shadowSize() { return Math.max(view._w, view._h) >= 1000 ? 1024 : 512; }
    /* Returns true when the shadow textures are valid for this frame. They are
       redrawn only when a caster moved, appeared or went: orbiting is free. */
    function updateLight() {
      var i, k, n, c, w, s, changed = shDirty;
      for (i = 0; i < view.nodes.length; i++) {
        n = view.nodes[i];
        c = casts(n) ? n.gpu : null;
        if (c !== n._sc) { n._sc = c; changed = true; }
        if (!c) continue;
        w = n.world; s = n._sw || (n._sw = new Float32Array(16));
        for (k = 0; k < 16; k++) if (s[k] !== w[k]) { s.set(w); changed = true; break; }
      }
      var can = view.shadows && !shOff && hiP && P.depth && P.blur && kz[1] > 0.2;
      if (!view.shadows && SH) { freeTarget(SH.map); freeTarget(SH.blur); SH = null; changed = true; }
      var size = shadowSize();
      if (can && (!SH || SH.size !== size)) {
        if (SH) { freeTarget(SH.map); freeTarget(SH.blur); }
        SH = { size: size, map: target(size, size, true, false), blur: target(size / 4, size / 4, false, 'mips') };
        if (!SH.map.ok || !SH.blur.ok) { freeTarget(SH.map); freeTarget(SH.blur); SH = null; shOff = true; can = false; }
        changed = true;
      }
      if (!changed) return can && fit.ok;
      shDirty = false;
      measureScene(); fitLight();
      if (!can || !fit.ok) return false;

      var zr = fit.t1 - fit.t0, d = P.depth, b = P.blur;
      gl.bindFramebuffer(gl.FRAMEBUFFER, SH.map.fb);
      gl.viewport(0, 0, size, size);
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
      gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(d.p);
      gl.uniformMatrix4fv(d.u.uL, false, Lm);
      gl.enableVertexAttribArray(d.a.aP);
      for (i = 0; i < view.nodes.length; i++) {
        n = view.nodes[i];
        if (!n._sc) continue;
        gl.uniformMatrix4fv(d.u.uM, false, n.world);
        gl.bindBuffer(gl.ARRAY_BUFFER, n.gpu.tri);
        gl.vertexAttribPointer(d.a.aP, 3, gl.FLOAT, false, 24, 0);
        gl.drawArrays(gl.TRIANGLES, 0, n.gpu.n);
      }
      arraysOff(d);
      // one blur pass of 36 reads: floor shadow, contact shadow and the blurred depth
      gl.bindFramebuffer(gl.FRAMEBUFFER, SH.blur.fb);
      gl.viewport(0, 0, size / 4, size / 4);
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(b.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, SH.map.tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.uniform1i(b.u.uSh, 0);
      gl.uniform4f(b.u.uP, 2.6 / size, zr, fit.half * 0.08, view.grid ? 1 : 0);
      gl.uniform4f(b.u.uFl, floorZ[0], floorZ[1], floorZ[2], 0.03 / zr);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.enableVertexAttribArray(b.a.aQ); gl.vertexAttribPointer(b.a.aQ, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      arraysOff(b);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      // the mip chain of the blurred copy is the wide penumbra of the floor shadow
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, SH.blur.tex); gl.generateMipmap(gl.TEXTURE_2D);
      gl.enable(gl.DEPTH_TEST);
      view._shadowDraws = (view._shadowDraws || 0) + 1;
      return true;
    }
    /* Small mask of the glowing parts, blurred over the frame at the end. */
    function glowMask() {
      if (!P.bloom) return false;
      var i, n, any = false;
      for (i = 0; i < view.nodes.length; i++) { n = view.nodes[i]; if (n.geo && n._vis && n.glow > 0.02) { any = true; break; } }
      if (!any) return false;
      if (!glowT) { glowT = target(256, 256, false, true); if (!glowT.ok) { freeTarget(glowT); glowT = null; P.bloom = null; return false; } }
      gl.bindFramebuffer(gl.FRAMEBUFFER, glowT.fb);
      gl.viewport(0, 0, 256, 256);
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      var p = P.flat; gl.useProgram(p.p);
      gl.uniformMatrix4fv(p.u.uVP, false, vpM);
      gl.enableVertexAttribArray(p.a.aP);
      for (; i < view.nodes.length; i++) {
        n = view.nodes[i];
        if (!n.geo || !n._vis || n.glow <= 0.02) continue;
        var gc = resolveColor(view, n.glowColor), bc = resolveColor(view, n.color), k = n.glow * n.alpha * (1 - n.dim) * 0.5;
        var bm = 1 / Math.max(bc[0], bc[1], bc[2], 0.05);
        gl.uniform3f(p.u.uC, (gc[0] + bc[0]*bm)*k, (gc[1] + bc[1]*bm)*k, (gc[2] + bc[2]*bm)*k);
        gl.uniformMatrix4fv(p.u.uM, false, n.world);
        gl.bindBuffer(gl.ARRAY_BUFFER, n.gpu.tri);
        gl.vertexAttribPointer(p.a.aP, 3, gl.FLOAT, false, 24, 0);
        gl.drawArrays(gl.TRIANGLES, 0, n.gpu.n);
      }
      arraysOff(p);
      gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
      return true;
    }

    var vpM = new Float32Array(16), eye = new Float32Array(3), n3 = new Float32Array(9), cA = [0,0,0], cB = [0,0,0];
    /* A pass switches its vertex arrays on, draws, and switches them off again. An array left on
       with no buffer behind it (a pass that found nothing to draw) makes every later drawArrays
       fail with INVALID_OPERATION, in every program, and the canvas stays empty. */
    function arraysOff(p) { for (var k in p.a) if (p.a[k] >= 0) gl.disableVertexAttribArray(p.a[k]); }
    function bindSeg(p, buf, stride) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.vertexAttribPointer(p.a.aA, 3, gl.FLOAT, false, stride, 0);
      gl.vertexAttribPointer(p.a.aB, 3, gl.FLOAT, false, stride, 12);
      gl.vertexAttribPointer(p.a.aS, 2, gl.FLOAT, false, stride, 24);
    }
    function draw() {
      var pal = view.pal, w = view._w, h = view._h;
      var haze = Math.max(0,cam.dist - view.fog[0]);
      if (!w || !h) return;
      var cp = Math.cos(cam.pitch);
      eye[0] = cam.target[0] + Math.sin(cam.yaw) * cp * cam.dist; eye[1] = cam.target[1] + Math.sin(cam.pitch) * cam.dist; eye[2] = cam.target[2] + Math.cos(cam.yaw) * cp * cam.dist;
      var asp = w / h, fov = cam.fov * (asp < 1 ? Math.min(1.9, 1 / asp * 0.92) : 1);
      cameraInto(vpM, fov, asp, 0.8, 160, eye, cam.target);
      view._vp = vpM; view._eye = eye;
      view._stamp = (view._stamp || 0) + 1;
      var i, n, c, a, dark = pal.dark ? 1 : 0;
      for (i = 0; i < view.nodes.length; i++) worldOf(view.nodes[i]);

      // off-screen work first, so the canvas is bound once per frame
      var shOn = updateLight(), blooming = glowMask();
      var zr = fit.t1 - fit.t0, texel = shOn ? 2 * fit.half / SH.size : 0;

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shOn ? SH.blur.tex : blank);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shOn ? SH.map.tex : blank);

      // studio floor: shadow and contact darkening over the page, no depth write
      if (view.grid && fit.ok) {
        var fl = P.floor, R = fit.wr * 1.9 + 2.5, blob = fit.wr * 0.62 / R;
        gl.useProgram(fl.p);
        gl.depthMask(false);
        gl.uniformMatrix4fv(fl.u.uVP, false, vpM);
        gl.uniformMatrix4fv(fl.u.uL, false, Lm);
        gl.uniform4f(fl.u.uCtr, fit.wx, view.grid.y + 0.004, fit.wz, R);
        gl.uniform1i(fl.u.uSb, 1);
        if (shOn) gl.uniform4f(fl.u.uA, dark ? 0.70 : 0.50, dark ? 0.42 : 0.40, dark ? 0.84 : 0.60, 1);
        else gl.uniform4f(fl.u.uA, dark ? 0.5 : 0.22, 0, 1, 0);
        gl.uniform3f(fl.u.uSc, pal.shade[0], pal.shade[1], pal.shade[2]);
        gl.uniform4f(fl.u.uPool, dark * 0.050, dark * 0.064, dark * 0.086, 1 / (blob * blob));
        if (shOn) {
          // two mip levels of the blurred copy, chosen by size on the floor rather than on screen
          var perPx = 2 * cam.dist * Math.tan(fov / 2) / h, bt = 8 * fit.half / SH.size;
          var lod0 = Math.log(Math.max(1e-4, perPx / bt / Math.max(0.25, Math.sin(cam.pitch)))) / Math.LN2;
          var want = Math.log(fit.half * 0.026 / bt) / Math.LN2;
          gl.uniform3f(fl.u.uLod, want - lod0, want + 1.3 - lod0, Math.pow(2, want + 1.3) * 2 / SH.size);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
        gl.enableVertexAttribArray(fl.a.aQ); gl.vertexAttribPointer(fl.a.aQ, 2, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        arraysOff(fl);
        gl.depthMask(true);
      }
      if (view.grid) drawGrid();

      // solids: opaque first, then translucent
      var s = P.solid; gl.useProgram(s.p);
      gl.uniformMatrix4fv(s.u.uVP, false, vpM);
      gl.uniformMatrix4fv(s.u.uL, false, Lm);
      gl.uniform3f(s.u.uEye, eye[0], eye[1], eye[2]);
      gl.uniform3f(s.u.uBg, pal.bg[0], pal.bg[1], pal.bg[2]);
      gl.uniform3f(s.u.uKey, kz[0], kz[1], kz[2]);
      gl.uniform3f(s.u.uKeyU, kx[0], kx[1], kx[2]);
      gl.uniform3f(s.u.uKeyV, ky[0], ky[1], ky[2]);
      gl.uniform4f(s.u.uFog, view.fog[0]+haze, view.fog[1]+haze, dark, shOn ? 1 : 0);
      gl.uniform4f(s.u.uShP, shOn ? SH.size : 1, shOn ? 1 / SH.size : 1, zr, fit.half * 0.045);
      gl.uniform1f(s.u.uBias, texel * 0.9 / zr);
      if (fit.ok) gl.uniform4f(s.u.uScn, fit.wx, view.grid ? view.grid.y : cam.target[1] - fit.wr * 0.5, fit.wz, Math.max(1, fit.wr));
      else gl.uniform4f(s.u.uScn, cam.target[0], cam.target[1] - 2, cam.target[2], 6);
      gl.uniform1f(s.u.uOff, texel * 1.6);
      gl.uniform1i(s.u.uSh, 0); gl.uniform1i(s.u.uSb, 1);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
      gl.enableVertexAttribArray(s.a.aP); gl.enableVertexAttribArray(s.a.aN);
      for (var pass = 0; pass < 2; pass++) {
        gl.depthMask(pass === 0);
        for (i = 0; i < view.nodes.length; i++) {
          n = view.nodes[i];
          if (!n.geo || !n._vis) continue;
          a = n.alpha;
          if ((pass === 0) !== (a >= 0.999)) continue;
          var fin = FINISH[n.color] || ENAMEL, lit = fin[2] || 0;
          c = linearColor(view, n.color, cA);
          if (n.glow > 0.001) {
            // lifted and warmed a little, never repainted: the finish stays readable
            var gc = linearColor(view, n.glowColor, cB), t = n.glow * 0.10, up = 1 + n.glow * 0.16, e = n.glow * (dark ? 0.34 : 0.30);
            var hm = 0.65 / Math.max(c[0], c[1], c[2], 0.05);
            gl.uniform3f(s.u.uC, (c[0] + (gc[0]-c[0])*t)*up, (c[1] + (gc[1]-c[1])*t)*up, (c[2] + (gc[2]-c[2])*t)*up);
            gl.uniform4f(s.u.uGlow, (gc[0]*0.35 + c[0]*hm)*e + c[0]*lit, (gc[1]*0.35 + c[1]*hm)*e + c[1]*lit, (gc[2]*0.35 + c[2]*hm)*e + c[2]*lit, 1);
          } else {
            gl.uniform3f(s.u.uC, c[0], c[1], c[2]);
            gl.uniform4f(s.u.uGlow, c[0]*lit, c[1]*lit, c[2]*lit, 0);
          }
          gl.uniform4f(s.u.uMat, n.metal == null ? fin[0] : n.metal, n.rough == null ? fin[1] : n.rough, a, n.dim * 0.74);
          gl.uniformMatrix4fv(s.u.uM, false, n.world);
          gl.uniformMatrix3fv(s.u.uN, false, normalInto(n3, n.world));
          gl.bindBuffer(gl.ARRAY_BUFFER, n.gpu.tri);
          gl.vertexAttribPointer(s.a.aP, 3, gl.FLOAT, false, 24, 0);
          gl.vertexAttribPointer(s.a.aN, 3, gl.FLOAT, false, 24, 12);
          gl.drawArrays(gl.TRIANGLES, 0, n.gpu.n);
        }
      }
      arraysOff(s);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.depthMask(false);

      // bevel highlights: added light on the edges that would catch it
      var bv = P.bevel;
      if (bv) {
        gl.useProgram(bv.p);
        gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE);
        gl.uniformMatrix4fv(bv.u.uVP, false, vpM);
        gl.uniformMatrix4fv(bv.u.uL, false, Lm);
        gl.uniform2f(bv.u.uRes, w, h);
        gl.uniform3f(bv.u.uEye, eye[0], eye[1], eye[2]);
        gl.uniform3f(bv.u.uKey, kz[0], kz[1], kz[2]);
        gl.uniform4f(bv.u.uK, dark ? 0.55 : 0.50, dark ? 0.10 : 0.16, view.fog[0]+haze, view.fog[1]+haze);
        gl.uniform1f(bv.u.uShOn, shOn ? 1 : 0);
        gl.uniform1i(bv.u.uSh, 0);
        gl.enableVertexAttribArray(bv.a.aA); gl.enableVertexAttribArray(bv.a.aB); gl.enableVertexAttribArray(bv.a.aS); gl.enableVertexAttribArray(bv.a.aNb);
        for (i = 0; i < view.nodes.length; i++) {
          n = view.nodes[i];
          if (!n.geo || !n._vis || !n.gpu.en || n.edge !== 'edge' || n.alpha < 0.5) continue;
          c = resolveColor(view, n.color);
          var k = (1 - n.dim) * n.alpha, g = n.glow, hc = g > 0.001 ? resolveColor(view, n.glowColor) : c;
          // a chamfer shows the colour of its part, lifted toward white
          gl.uniform3f(bv.u.uTint, (0.55 + 0.45*c[0] + (hc[0]-c[0])*g*0.6) * k * (1 + g), (0.55 + 0.45*c[1] + (hc[1]-c[1])*g*0.6) * k * (1 + g), (0.55 + 0.45*c[2] + (hc[2]-c[2])*g*0.6) * k * (1 + g));
          gl.uniform1f(bv.u.uW, (1.15 + g * 0.6) * view._dpr);
          gl.uniformMatrix4fv(bv.u.uM, false, n.world);
          gl.uniformMatrix3fv(bv.u.uN, false, normalInto(n3, n.world));
          bindSeg(bv, n.gpu.edge.buf, 44);
          gl.vertexAttribPointer(bv.a.aNb, 3, gl.FLOAT, false, 44, 32);
          gl.drawArrays(gl.TRIANGLES, 0, n.gpu.en);
        }
        arraysOff(bv);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      }

      // outlines a figure asked for by colour, then the free lines
      var l = P.line; gl.useProgram(l.p);
      gl.uniformMatrix4fv(l.u.uVP, false, vpM);
      gl.uniform2f(l.u.uRes, w, h);
      gl.uniform3f(l.u.uBg, pal.bg[0], pal.bg[1], pal.bg[2]);
      gl.uniform1f(l.u.uFog0, view.fog[0]+haze); gl.uniform1f(l.u.uFog1, view.fog[1]+haze);
      gl.uniform4f(l.u.uFade, 0, 0, 0, 0);
      gl.enableVertexAttribArray(l.a.aA); gl.enableVertexAttribArray(l.a.aB); gl.enableVertexAttribArray(l.a.aS);
      for (i = 0; i < view.nodes.length; i++) {
        n = view.nodes[i];
        if (!n.geo || !n._vis || !n.gpu.en || n.edge === false || n.edge === 'edge') continue;
        c = resolveColor(view, n.edge);
        if (n.glow > 0.001) { var oc = resolveColor(view, n.glowColor), gt = n.glow * 0.7; gl.uniform3f(l.u.uC, c[0] + (oc[0]-c[0])*gt, c[1] + (oc[1]-c[1])*gt, c[2] + (oc[2]-c[2])*gt); }
        else gl.uniform3f(l.u.uC, c[0], c[1], c[2]);
        gl.uniform1f(l.u.uA, n.alpha * (1 - n.dim * 0.72) * 0.6);
        gl.uniform1f(l.u.uW, (n.edgeW + n.glow * 0.5) * view._dpr);
        gl.uniformMatrix4fv(l.u.uM, false, n.world);
        bindSeg(l, n.gpu.edge.buf, 44);
        gl.drawArrays(gl.TRIANGLES, 0, n.gpu.en);
      }
      for (i = 0; i < view.lineSets.length; i++) {
        var ls = view.lineSets[i];
        if (!ls.visible || !ls.n || ls.alpha <= 0.001) continue;
        c = resolveColor(view, ls.color);
        gl.uniform3f(l.u.uC, c[0], c[1], c[2]);
        gl.uniform1f(l.u.uA, Math.min(1, ls.alpha * 1.25));
        gl.uniform1f(l.u.uW, (ls.width + 0.15) * view._dpr);
        gl.uniformMatrix4fv(l.u.uM, false, ls.parent ? ls.parent.world : IDENT);
        bindSeg(l, ls.buf, 32);
        gl.drawArrays(gl.TRIANGLES, 0, ls.n);
      }
      arraysOff(l);
      gl.depthMask(true);

      // bloom: the blurred mask over everything. Additive on dark, a warm tint on a light page
      if (blooming) {
        var bl = P.bloom, rad = (cssRadius(16)) * view._dpr;
        gl.useProgram(bl.p);
        gl.disable(gl.DEPTH_TEST);
        gl.bindTexture(gl.TEXTURE_2D, glowT.tex);
        gl.uniform1i(bl.u.uT, 0);
        gl.uniform2f(bl.u.uPx, rad / w, rad / h);
        gl.uniform2f(bl.u.uK, dark ? 0.36 : 0.26, dark ? 0.0 : 0.10);
        gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
        gl.enableVertexAttribArray(bl.a.aQ); gl.vertexAttribPointer(bl.a.aQ, 2, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        arraysOff(bl);
        gl.enable(gl.DEPTH_TEST);
      }

      placeLabels();
    }
    function cssRadius(px) { return Math.max(8, Math.min(px, view._cssW / 28)); }

    var gridSet = null;
    function drawGrid() {
      var g = view.grid;
      if (!gridSet) {
        var seg = [], half = g.size / 2, x;
        for (x = -half; x <= half + 0.001; x += g.step) { seg.push(x, g.y, -half, x, g.y, half); seg.push(-half, g.y, x, half, g.y, x); }
        gridSet = lineBuffer(new Float32Array(seg));
      }
      var l = P.line; gl.useProgram(l.p);
      gl.uniformMatrix4fv(l.u.uVP, false, vpM);
      gl.uniformMatrix4fv(l.u.uM, false, IDENT);
      gl.uniform2f(l.u.uRes, view._w, view._h);
      var pal = view.pal;
      gl.uniform3f(l.u.uC, pal.grid[0], pal.grid[1], pal.grid[2]);
      gl.uniform3f(l.u.uBg, pal.bg[0], pal.bg[1], pal.bg[2]);
      gl.uniform1f(l.u.uA, pal.dark ? 0.19 : 0.13);
      gl.uniform1f(l.u.uFog0, view.fog[0] * 0.5); gl.uniform1f(l.u.uFog1, view.fog[1] * 0.72);
      // the grid is a floor marking under the model, not a sheet of graph paper
      if (fit.ok) gl.uniform4f(l.u.uFade, fit.wx, fit.wz, fit.wr * 0.35 + 1, fit.wr * 1.5 + 4);
      else gl.uniform4f(l.u.uFade, 0, 0, 0, 0);
      gl.uniform1f(l.u.uW, 1 * view._dpr);
      gl.depthMask(false);
      gl.enableVertexAttribArray(l.a.aA); gl.enableVertexAttribArray(l.a.aB); gl.enableVertexAttribArray(l.a.aS);
      bindSeg(l, gridSet.buf, 32);
      gl.drawArrays(gl.TRIANGLES, 0, gridSet.n);
      arraysOff(l);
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
        pick = SH = glowT = gridSet = null; pickDirty = shDirty = true; shOff = false;
        view.nodes.forEach(function (n) { n._sc = undefined; if (n.geo) n.gpu = upload(n.geo); });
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
        Object.keys(P).forEach(function (k) { if (P[k]) gl.deleteProgram(P[k].p); });
        meshes.forEach(function (m) { gl.deleteBuffer(m.tri); if (m.edge) gl.deleteBuffer(m.edge.buf); });
        view.lineSets.forEach(function (line) { gl.deleteBuffer(line.buf); });
        if (gridSet) gl.deleteBuffer(gridSet.buf);
        gl.deleteBuffer(quadBuf); gl.deleteTexture(blank);
        freeTarget(pick); freeTarget(glowT);
        if (SH) { freeTarget(SH.map); freeTarget(SH.blur); }
      }
      meshes.clear();
      host.querySelectorAll('.s3d-tools,.s3d-hint').forEach(function (el) { el.remove(); });
      labelLayer.remove(); canvas.remove(); unavailable();
    };
    resize();
    return view;
  }

  /* critically damped spring toward a target: used by figures for needles,
     beams and rams so they settle like real parts instead of easing curves */
  function spring(state, target, dt, k, c) {
    k = k || 60; c = c == null ? 2 * Math.sqrt(k) * 0.55 : c;
    var a = (target - state.x) * k - state.v * c;
    state.v += a * dt; state.x += state.v * dt;
    return Math.abs(state.v) > 0.0006 || Math.abs(target - state.x) > 0.0006;
  }

  window.SAP3D = { create: create, geo: geo, M: M, V: V, meshAngle: meshAngle, spring: spring, TAU: TAU };
})();
