/* Geometry for the inspection study. Rigid parts are baked in their own
   joint coordinates. All instances share a single indexed GPU allocation. */
(function (arm) {
  'use strict';
  const PI = Math.PI, HALF = PI / 2, TAU = 2 * PI;
  // Coated surfaces use a low reflectivity. Values above one emit light.
  const ivory = [.91, .935, .97, .09], white = [.985, .99, 1, .07];
  const edge = [.52, .59, .68, .49], steel = [.55, .61, .68, .94];
  const bright = [.78, .83, .88, .98], alloy = [.29, .35, .42, .85];
  const carbon = [.098, .13, .18, .28], seal = [.043, .058, .077, .06];
  const black = [.026, .036, .054, .14], blue = [.042, .285, .85, .38];
  const gold = [.88, .66, .34, .86], light = [.10, .89, 1, 2];
  const zero = [0,0,0], unit = [1,1,1], upright = [-HALF,0,0];

  arm.build = function (S, pixels = 1280) {
    const { M, V, geo } = S;
    const vertices = [], indices = [], ranges = {};
    const meshCache = new Map();
    let model = M.ident();
    // Bound chord error at the projected size. Caps on the authored segment
    // counts keep a large canvas from multiplying the cost of tiny fasteners.
    const scale = Math.max(320,pixels)/7.48;
    function sides(radius,limit) {
      return Math.min(limit, Math.max(8, 2*Math.ceil(PI*Math.sqrt(radius*scale/.65)/2)));
    }
    function at(pos, angles, draw) {
      const parent = model;
      model = M.mul(parent, M.trs(pos, angles, unit));
      draw();
      model = parent;
    }
    function part(key, draw) {
      const first = indices.length;
      draw();
      ranges[key] = { offset: first * 2, count: indices.length - first };
    }
    function vertex(p, n, c, shade = 1) {
      const i = vertices.length / 10;
      const x = M.pt(model, p);
      // SAP3D.pt4 projects a point. A normal only uses the rotation.
      const normal = [0,1,2].map(i=>model[i]*n[0] + model[i+4]*n[1] + model[i+8]*n[2]);
      vertices.push(...x, normal[0], normal[1], normal[2],
        shade*c[0], shade*c[1], shade*c[2], c[3]);
      return i;
    }
    function strip(a, b) {
      for (let i = 0; i < a.length; i++) {
        const j = (i+1) % a.length;
        indices.push(a[i], a[j], b[j], a[i], b[j], b[i]);
      }
    }

    // Index each reusable SAP3D primitive once, then bake the local transform.
    function stock(kind, args, color) {
      const key = kind + args.join(',');
      if (!meshCache.has(key)) {
        const tri = geo[kind](...args).tri, vs = [], ids = [], seen = new Map();
        for (let i = 0; i < tri.length; i += 6) {
          const item = tri.slice(i, i+6), k = item.join(',');
          if (!seen.has(k)) {
            seen.set(k, vs.length);
            vs.push([item.slice(0,3), item.slice(3)]);
          }
          ids.push(seen.get(k));
        }
        meshCache.set(key, { vs, ids });
      }
      const { vs, ids } = meshCache.get(key);
      const first = vertices.length / 10;
      vs.forEach(([p,n]) => vertex(p,n,color));
      for (const id of ids) indices.push(first + id);
    }
    function box(x,y,z,w,h,d,c,angle = 0) {
      at([x,y,z], [0,0,angle], () => stock('box',[w,h,d],c));
    }
    function ring(x,y,z,r,inner,depth,c,n = 48) {
      at([x,y,z], [HALF,0,0], () => stock('ring',[r,inner,depth,sides(r,n)],c));
    }
    function circle(n, visit, phase = 0) {
      for (let i=0; i<n; i++) {
        const a = TAU*i/n + phase;
        visit(Math.cos(a), Math.sin(a), a, i);
      }
    }

    // Lathe a shaft with rounded edge transitions. Local shaft axis is Z.
    function drum(x, y, z, r, d, c, bevel = .016, top = r, n = 48) {
      const b = Math.min(bevel, d * .45, r * .42, top * .42);
      n = sides(Math.max(r,top),n);
      if (b * scale < .72) {
        at([x,y,z],[HALF,0,0],()=>stock('cyl',[r,d,n,top],c));
        return;
      }
      let prev;
      const slope = (r-top)/d;
      const specs = [[r-b,-d/2,0,-1], [r-.26*b,-d/2+.26*b,.707,-.707],
        [r,-d/2+b,1,slope], [top,d/2-b,1,slope],
        [top-.26*b,d/2-.26*b,.707,.707], [top-b,d/2,0,1]];
      specs.forEach(([radius,h,nr,nz], k) => {
        const row = [];
        circle(n, (u,v) => row.push(vertex([x+radius*u,y+radius*v,z+h],[u*nr,v*nr,nz],c)));
        if (prev) strip(prev,row);
        if (k === 0 || k === 5) {
          const cap = vertex([x,y,z+h],[0,0,nz],c);
          row.forEach((p,i) => k === 0 ? indices.push(cap,row[(i+1)%n],p) : indices.push(cap,p,row[(i+1)%n]));
        }
        prev = row;
      });
    }

    // Rounded cast housing. The end heights can be different to taper a link.
    function shell(x,y,z,w,h,d,corner,c,h2=h,bevel=.04) {
      const r = Math.min(corner,w*.499,h*.499,h2*.499);
      const b = Math.min(bevel,r*.92,d*.46);
      const res = Math.ceil(sides(r,36)/4);
      let prev;
      for (const [depth,inset,nr,nz] of [[-d/2,b,0,-1],[-d/2+.28*b,.28*b,.7,-.7],
          [-d/2+b,0,1,0],[d/2-b,0,1,0],[d/2-.28*b,.28*b,.7,.7],[d/2,b,0,1]]) {
        const row = [];
        for (let j=0; j<4; j++) {
          const right = j===0 || j===3;
          const cx = x + (right ? 1 : -1)*(w/2-r);
          const cy = y + (j<2 ? 1 : -1)*((right ? h2 : h)/2-r);
          for (let i=0; i<=res; i++) {
            const a = (j+i/res)*HALF, u=Math.cos(a), v=Math.sin(a);
            row.push(vertex([cx+u*(r-inset),cy+v*(r-inset),z+depth],[u*nr,v*nr,nz],c));
          }
        }
        if (prev) strip(prev,row);
        if (Math.abs(nz) === 1) {
          const center = vertex([x,y,z+depth],[0,0,nz],c);
          row.forEach((v,i) => nz<0 ? indices.push(center,row[(i+1)%row.length],v) : indices.push(center,v,row[(i+1)%row.length]));
        }
        prev = row;
      }
    }
    // Socket heads and recessed hex drives, viewed towards the -Z face.
    function screw(x,y,z,r) {
      at([x,y,z], [HALF,0,0], () => {
        stock('cyl',[r,.019,sides(r,12)],alloy);
        at([0,-.011,0],zero,() => stock('cyl',[r*.51,.004,6],black));
      });
    }
    function hub(x, z, r, primary) {
      at([x,0,z], zero, () => {
        drum(0,0,0,r,.14,seal,.029);
        drum(0,0,-.059,r*.95,.105,alloy,.02);
        ring(0,0,-.116,r*.92,r*.85,.021,bright);
        drum(0,0,-.137,r*.84,.105,primary ? blue : ivory,.025);
        drum(0,0,-.188,r*.59,.047,seal,.011);
        drum(0,0,-.214,r*.54,.055,steel,.014);
        ring(0,0,-.245,r*.47,r*.442,.008,bright);
        drum(0,0,-.241,r*.375,.038,carbon,.012);
        drum(0,0,-.263,r*.216,.021,alloy,.008);
        ring(0,0,-.276,r*.165,r*.118,.008,bright,6);
        drum(0,0,-.273,r*.11,.014,black,.002,r*.11,6);
        circle(8,(u,v) => screw(u*r*.718,v*r*.718,-.19,r*.052),PI/8);
        box(0,r*.735,-.197,r*.052,r*.215,.02,primary ? gold : blue);
        box(0,r*.944,-.125,r*.034,r*.09,.015,gold);
      });
    }

    // A wire harness is a sweep along a cubic curve, fixed to one rigid link.
    function conduit(points, radius, color) {
      let prev, side = [0,0,1];
      const count = scale < 75 ? 16 : 24;
      for (let k=0; k<=count; k++) {
        const t=k/count;
        const [a,b,c]=points.slice(1).map((p,i)=>V.lerp(points[i],p,t));
        const u=V.lerp(a,b,t), v=V.lerp(b,c,t), center=V.lerp(u,v,t);
        const axis=V.norm(V.sub(v,u)), up=V.norm(V.cross(side,axis));
        side=V.cross(axis,up);
        const row=[];
        circle(sides(radius,10),(x,y)=>{
          const normal=V.add(V.mul(side,x),V.mul(up,-y));
          row.push(vertex(V.add(center,V.mul(normal,radius)),normal,color));
        });
        if (prev) strip(prev,row);
        prev=row;
      }
    }

    const { base, upper, fore, target } = arm;
    part('bench', () => {
      at(zero, upright, () => {
        drum(0,0,.058,1.11,.116,seal,.025,1.11,72);
        drum(0,0,.165,1.125,.16,alloy,.036,1.1,72);
        drum(0,0,.256,.858,.11,steel,.018,.798,64);
        drum(0,0,.428,.811,.29,ivory,.051,.752,64);
        drum(0,0,.59,.747,.087,seal);
        drum(0,0,.641,.732,.038,bright);
        circle(10,(u,v) => {
          const x=.965*u, y=.965*v;
          drum(x,y,.255,.092,.027,steel,.006,.092,16);
          drum(x,y,.292,.069,.068,carbon,.008,.069,12);
          at([x,y,.327],[HALF,0,0],()=>stock('cyl',[.039,.004,6],black));
        });
        circle(48,(u,v,a,i) => {
          const major = i%4===0;
          box(u*.735,v*.735,.598,.028,.012,major ? .057 : .028,major ? bright : edge,a);
        });
      });
      // The alignment reference and all its fasteners remain on the bench.
      at(zero, [0,target.yaw,0], () => at([target.radius,0,0],upright,() => {
        shell(0,0,.085,1.45,1.32,.17,.16,alloy);
        shell(0,0,.166,1.39,1.26,.064,.137,steel);
        for (const x of [-.575,.575]) for (const y of [-.50,.50]) {
          ring(x,y,.203,.079,.046,.012,alloy,16);
          drum(x,y,.206,.048,.016,seal,.004,.048,8);
        }
        drum(0,0,.24,.53,.09,carbon);
        drum(0,0,.315,.494,.086,bright,.012);
        drum(0,0,.37,.469,.052,blue,.008);
        drum(0,0,.425,.45,.075,alloy,.015);
        drum(0,0,.477,.405,.054,carbon,.009);
        ring(0,0,.505,.36,.346,.003,bright);
        ring(0,0,.506,.228,.202,.004,light);
        circle(4,(u,v,a)=>box(.21*u,.21*v,.507,.23,.018,.005,light,a));
        drum(0,0,.508,.034,.004,gold,.001);
      }));
    });

    part('turn', () => {
      at(zero,upright,() => {
        drum(0,0,.723,.753,.125,blue,.024,.75,64);
        drum(0,0,.812,.714,.097,alloy,.01);
        drum(0,0,.944,.717,.222,ivory,.04,.661);
      });
      shell(0,1.115,0,1.16,.57,1.23,.205,carbon);
      for (const side of [-1,1]) {
        shell(0,1.306,side<0 ? -.63 : .81,1.13,1.0,side<0 ? .28 : .19,.28,ivory);
      }
      // The arm rides between the front drive and the rear bearing.
      drum(0,base,.005,.524,1.56,alloy,.042);
      at([0,base,0],zero,()=>hub(0,-.785,.582,true));
      shell(.012,1.085,-.773,.49,.103,.05,.05,seal);
      shell(.012,1.085,-.801,.313,.037,.012,.018,light);
    });

    part('arm', () => {
      const mid=upper*.5;
      shell(mid,0,.35,upper+.43,1.008,.598,.365,carbon,.80,.059);
      shell(mid,.013,.343,upper+.27,.955,.664,.35,ivory,.747,.062);
      shell(mid,.027,.003,upper-.68,.77,.079,.215,white,.591,.034);
      shell(mid,.198,-.043,upper-1.27,.128,.023,.062,alloy,.117,.01);
      box(mid+.04,.20,-.058,1.23,.031,.012,blue);
      for (let i=0;i<6;i++) box(1.025+i*.111,-.109,-.042,.056,.207,.015,carbon,.23);
      for (const x of [.665,2.315]) for (const y of [-.201,.204]) screw(x,y,-.038,.035);
      drum(0,0,.353,.508,.703,edge,.035);
      drum(upper,0,.345,.528,.754,ivory,.045);
      drum(upper,0,.71,.397,.122,steel,.022);
      // Power and signal conduits run behind the outer edge of the upper arm.
      for(const z of [.14,.285]) {
        conduit([[.41,.373,z],[.73,.96,z],[2.45,.59,z],[upper,.41,z]],.066,seal);
      }
      shell(1.45,.5,.22,.17,.274,.44,.044,alloy);
    });

    part('boom', () => {
      const mid=fore/2;
      drum(0,0,-.336,.54,.78,alloy,.038);
      shell(mid,0,-.338,fore+.27,1.004,.665,.342,carbon,.588,.06);
      shell(mid-.03,.064,-.339,fore+.29,.91,.73,.318,ivory,.535,.074);
      shell(mid-.094,.088,-.715,fore-.84,.69,.059,.22,white,.391,.028);
      drum(0,0,-.34,.571,.775,ivory,.051);
      hub(0,-.742,.516,true);
      // Service seam and vent array on the removable front cover.
      for(let i=0;i<5;i++) box(.84+i*.114,.042,-.749,.052,.242,.015,carbon,-.26);
      for(const x of [.656,3.131]) for(const y of [-.051,.205]) screw(x,y,-.747,.029);
      // Inlaid CK monogram facing the front of the forearm.
      for(let i=0;i<3;i++) box(2.28+i*.094,.081,-.75,.056,.191,.015,blue,-.27);
      box(1.851,.081,-.75,.034,.19,.015,carbon);
      box(1.777,.127,-.75,.18,.033,.015,carbon,-.6);
      box(1.777,.036,-.75,.18,.033,.015,carbon,.6);
      box(2.066,.081,-.75,.035,.19,.015,carbon);
      box(1.994,.16,-.75,.152,.034,.015,carbon);
      box(1.994,.002,-.75,.152,.034,.015,carbon);
      shell(2.73,.083,-.752,.329,.112,.022,.05,seal);
      shell(2.73,.083,-.766,.228,.042,.01,.018,light);
      // Twin service lines terminate in cable glands fixed to the casting.
      for(const z of [-.17,-.37]) {
        conduit([[.082,.43,z],[.13,1.20,z],[2.28,.87,z],[2.78,.30,z]],.066,seal);
        shell(.094,.526,z,.216,.18,.168,.036,alloy);
        shell(2.722,.41,z,.207,.138,.163,.034,alloy);
      }
      shell(1.45,.576,-.274,.142,.475,.414,.047,edge);
      shell(1.45,.806,-.274,.15,.098,.44,.04,blue);
      drum(fore,0,-.336,.373,.76,alloy,.032);
      hub(fore,-.716,.352,false);
    });

    part('hand', () => {
      drum(0,0,.163,.345,.393,ivory,.035);
      shell(0,-.214,.127,.607,.66,.53,.174,ivory);
      at(zero,upright,()=>{
        drum(0,0,-.488,.354,.144,carbon,.022);
        drum(0,0,-.584,.346,.082,bright,.016);
        drum(0,0,-.666,.317,.102,blue,.016);
        drum(0,0,-.741,.284,.078,alloy,.012);
      });
      shell(0,-.869,0,.972,.267,.536,.054,carbon,.267,.03);
      box(0,-1.01,0,.911,.055,.364,steel);
      box(0,-.87,-.269,.668,.107,.024,seal);
      box(0,-.872,-.285,.255,.033,.012,light);
      for(const x of [-.402,.402]) screw(x,-.872,-.272,.034);
    });
    for(const side of [-1,1]) {
      part(side<0 ? 'left' : 'right', () => {
        shell(side*.09,-1.074,0,.237,.16,.402,.035,alloy);
        shell(side*.083,-1.278,0,.14,.338,.238,.032,steel);
        box(side*.056,-1.49,0,.112,.20,.203,carbon);
        for(const y of [-1.215,-1.326]) screw(side*.085,y,-.122,.023);
        for(let i=0;i<4;i++) box(side*.051,-1.423-i*.045,0,.1,.016,.207,seal);
      });
    }
    /* Bench props and workpieces for the scenario programs. Each is its own
       range, drawn once per instance with a matrix from scenarios.js. Local x
       runs along the reach, y across it, z up. Every deck is 51 mm high. */
    const prop = (key, draw) => part(key, () => at(zero, upright, draw));
    const deck = target.height;
    prop('belt', () => {
      const mid = .85, length = 2.6;
      box(mid, 0, .355, length - .08, .5, .19, carbon);
      box(mid, 0, deck - .012, length - .02, .5, .024, black);
      for (const y of [-.285, .285]) {
        box(mid, y, .43, length, .07, .2, alloy);
        box(mid - .55, y * 1.13, .485, 1.2, .012, .03, blue);
      }
      for (const x of [-.2, .85, 1.9]) {
        for (const y of [-.25, .25]) box(x, y, .13, .08, .08, .26, steel);
        box(x, 0, .03, .12, .7, .06, alloy);
      }
      at([-.45, 0, .425], [HALF, 0, 0], () => drum(0, 0, 0, .085, .5, bright, .012));
      // Part-present sensor beside the pick point.
      box(0, .35, .6, .07, .05, .16, carbon);
      box(0, .322, .64, .03, .012, .03, light);
    });
    prop('tray', () => {
      shell(0, 0, .2, 1.62, .6, .4, .09, alloy);
      shell(0, 0, .44, 1.56, .54, .08, .07, steel);
      shell(0, 0, deck - .015, 1.5, .48, .03, .05, carbon);
      for (const x of [-.56, 0, .56]) ring(x, 0, deck + .001, .19, .165, .004, bright, 32);
      for (const y of [-.306, .306]) box(0, y, .36, .5, .012, .05, blue);
      for (const x of [-.72, .72]) for (const y of [-.2, .2]) drum(x, y, .484, .03, .012, seal, .003, .03, 8);
    });
    prop('pallet', () => {
      for (const y of [-.4, 0, .4]) {
        box(0, y, .04, 1.16, .14, .08, carbon);
        for (const x of [-.5, 0, .5]) box(x, y, .22, .16, .14, .3, carbon);
      }
      for (const x of [-.5, 0, .5]) box(x, 0, .4, .16, .96, .06, alloy);
      for (let i = 0; i < 5; i++) box(-.48 + i * .24, 0, deck - .04, .2, .96, .08, blue);
    });
    prop('bin', () => {
      box(0, 0, .03, .6, .6, .06, carbon);
      for (const side of [-1, 1]) {
        box(side * .285, 0, .27, .03, .6, .46, carbon);
        box(0, side * .285, .27, .54, .03, .46, carbon);
        box(side * .285, 0, .51, .045, .615, .025, gold);
        box(0, side * .285, .51, .525, .045, .025, gold);
      }
    });
    prop('post', () => {
      shell(0, 0, .03, .4, .4, .06, .07, alloy);
      for (const x of [-.14, .14]) for (const y of [-.14, .14]) drum(x, y, .066, .03, .012, seal, .003, .03, 8);
      drum(0, 0, .3, .075, .5, bright, .012);
      drum(0, 0, .58, .11, .08, alloy, .014);
      drum(0, 0, .655, .05, .07, gold, .01);
    });
    // A cover that sits on the station: the bead follows its groove, the
    // fastening program drives its four bolts.
    prop('cover', () => {
      shell(0, 0, .02, .9, .9, .04, .1, ivory, .9, .012);
      ring(0, 0, .0405, .345, .295, .003, carbon, 48);
      for (const x of [-.3, .3]) for (const y of [-.3, .3]) {
        drum(x, y, .048, .055, .016, steel, .004, .055, 12);
        at([x, y, .057], [HALF, 0, 0], () => stock('cyl', [.028, .004, 6], black));
      }
    });
    for (const [key, cap] of [['puckB', blue], ['puckG', gold], ['puckS', bright]]) {
      prop(key, () => {
        drum(0, 0, .105, .15, .21, alloy, .02, .15, 32);
        drum(0, 0, .225, .128, .03, cap, .008, .128, 32);
        ring(0, 0, .2405, .07, .05, .003, seal, 16);
      });
    }
    prop('carton', () => {
      shell(0, 0, .15, .34, .34, .3, .025, ivory, .34, .012);
      box(0, 0, .3005, .34, .06, .003, edge);
      for (const side of [-1, 1]) box(side * .171, 0, .16, .003, .16, .1, blue);
    });
    if (vertices.length / 10 > 65535) throw new RangeError('Arm exceeds the 16-bit vertex allocation');
    return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices), ranges };
  };
})(window.InspectionArm);
