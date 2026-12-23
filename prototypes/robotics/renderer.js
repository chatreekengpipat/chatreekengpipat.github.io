/* Camera-controlled WebGL pass using SAP3D transforms and geometry. No ID
   buffer, texture downloads, orbit input, or frame loop inside the renderer. */
(function (arm) {
  'use strict';
  const solidVertex = `
    attribute vec3 position, normal;
    attribute vec4 material;
    uniform mat4 vp, model;
    uniform float dark;
    varying vec3 world, direction;
    varying vec4 finish;
    void main() {
      vec4 p = model * vec4(position,1.);
      world = p.xyz;
      direction = mat3(model) * normal;
      finish = material;
      // Tint only the saturated blue enamel, preserving metals and emissive LEDs.
      if (material.b - material.r > .6 && material.a < 1.) {
        finish.rgb = mix(material.rgb, vec3(.44,.815,1.), dark);
      }
      gl_Position = vp * p;
    }`;
  const solidFragment = `
    precision highp float;
    varying vec3 world, direction;
    varying vec4 finish;
    uniform vec3 eye;
    uniform vec3 joint, tool;
    float panel(float angle, float center, float width) {
      return 1. - smoothstep(width*.50,width,abs(angle-center));
    }
    void main() {
      vec3 n = normalize(direction);
      vec3 v = normalize(eye-world);
      vec3 r = reflect(-v,n);
      vec3 sun = normalize(vec3(.64,.9,-.52));
      vec3 back = normalize(vec3(-.5,.75,.46));
      float key = max(dot(n,sun),0.);
      float fill = max(dot(n,back),0.);
      float sky = n.y*.5+.5;
      float rim = pow(1.-clamp(dot(n,v),0.,1.),4.);
      vec3 base = finish.rgb;
      float m = min(finish.a,1.);
      // Large studio panels are reflected as soft bands on the machined shafts.
      float panels = panel(r.y,.62,.24)*.52 + panel(r.y,-.38,.14)*.27 +
                     panel(dot(r,normalize(vec3(.89,.22,-.41))),.72,.11)*.52;
      float gleam = pow(max(dot(r,sun),0.),16.);
      vec3 env = vec3(.65,.76,.92)*(.33+.36*sky) + vec3(.75*panels + gleam*.7);
      vec3 diffuse = vec3(.385,.425,.49) + sky*.214 + key*vec3(.59,.57,.52) + fill*.195;
      vec3 color = base * mix(diffuse, env*1.20, m);
      color += (.027+.085*m)*panels + (.103+.2*m)*gleam;
      color += rim * (.12+.19*m) * vec3(.66,.81,1.);
      color *= mix(.54,1.,smoothstep(.0,.4,world.y));
      float a = length(world.xz);
      // Rounded ambient contact at the base skirt, under the pods and housings.
      float foot = smoothstep(.75,1.08,a) + smoothstep(.23,.41,world.y);
      color *= mix(.58,1.,min(1.,foot+step(.65,world.y)));
      float armShade = smoothstep(.35,.95,length(world-joint));
      float headShade = smoothstep(.23,.75,length(world-tool));
      color *= .56+.44*armShade*headShade;
      if (finish.a>1.) color=base+vec3(.25,.06,0.);
      gl_FragColor=vec4(color,1.);
    }`;
  const groundVertex = `
    attribute vec2 position;
    uniform mat4 vp;
    varying vec2 p, screen;
    void main() {
      p=position*12.;
      gl_Position=vp*vec4(p.x,-.002,p.y,1.);\n      screen=gl_Position.xy;
    }`;
  const groundFragment = `
    precision highp float;
    varying vec2 p, screen;
    uniform vec2 fixture, wrist;
    uniform float detail;
    uniform vec4 pad[4];
    uniform vec2 reach[4];
    float shade(vec2 q, vec2 scale) {
      vec2 v=q/scale;
      return exp(-dot(v,v));
    }
    void main() {
      vec2 f=mat2(.9962,.08716,-.08716,.9962)*(p-fixture);
      float edge=max(abs(screen.x),abs(screen.y));
      float fade=1.-smoothstep(.83,1.,edge);
      vec2 q=max(abs(f)-vec2(.56,.51),0.);
      float contact=.70*(1.-smoothstep(.96,1.32,length(p)))+
                    .76*(1.-smoothstep(.094,.31,length(q)));
      float broad=shade(p+vec2(.24,-.25),vec2(1.66,1.37))*.32+
                  shade(f+vec2(.15,-.12),vec2(1.2,.95))*.29;
      float occlusion=shade(p-wrist*.54+vec2(.6,-.8),vec2(2.55,1.38))*.13*detail;
      // Props of the active program: a soft contact shade around each footprint.
      float props=0.;
      for (int i=0;i<4;i++) {
        vec2 g=mat2(pad[i].z,pad[i].w,-pad[i].w,pad[i].z)*(p-pad[i].xy);
        float d=length(max(abs(g)-reach[i],0.));
        props+=step(.001,reach[i].x)*(.66*(1.-smoothstep(.02,.24,d))+.2*exp(-d*d*2.2));
      }
      gl_FragColor=vec4(.025,.06,.109,fade*min(.94,contact+broad+occlusion+props));
    }`;

  // Orthographic framing stays identical in both stills and on every screen.
  // A program with props on the bench asks for a wider frame: zoom runs 0 to 1.
  function camera({M,V}, degrees = 0, zoom = arm.zoom || 0) {
    const center=[1.38+0.5*zoom,2.34-0.55*zoom,0];
    // Rotate around the work envelope. Allow extra room for the end-on view.
    const angle=degrees*Math.PI/180, c=Math.cos(angle), s=Math.sin(angle);
    const eye=V.add(center,[9.8*c+24*s,8+7*zoom,9.8*s-24*c]);
    const w=(7.48+1.14*Math.abs(s))*(1+0.12*zoom), h=w*5/6;
    const ortho=[2/w,0,0,0, 0,2/h,0,0, 0,0,-.04,0, 0,0,-1,1];
    const vp=M.mul(ortho,M.look(eye,center,[0,1,0]));
    return { eye,vp };
  }

  arm.camera = camera;
  arm.pins = function (S, p) {
    const { M } = S, { vp } = camera(S);
    const frames=arm.frames(M,p);
    const anchors=[['turn',[0,.72,-.75]],['turn',[0,arm.base,-1.06]],
      ['boom',[0,0,-1.02]],['boom',[arm.fore,0,-.99]],['hand',[0,-1.4,0]]];
    return anchors.map(([part,point]) => {
      const [x,y]=M.pt(vp,M.pt(frames[part],point));
      return [50*(1+x),50*(1-y)];
    });
  };
  arm.renderer = function (gl, S) {
    const { M } = S;
    let view=camera(S), bearing=0, zoomed=arm.zoom || 0;
    const empty=new Float32Array(16), spread=new Float32Array(8);
    const programs=[], buffers=[];
    function dispose() {
      for (const b of buffers.splice(0)) gl.deleteBuffer(b);
      gl.useProgram(null);
      for (const p of programs.splice(0)) gl.deleteProgram(p);
    }
    function program(vs,fs,attributes,uniforms) {
      const p=gl.createProgram();
      programs.push(p);
      for(const [kind,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]) {
        const shader=gl.createShader(kind);
        gl.shaderSource(shader,source);
        gl.compileShader(shader);
        gl.attachShader(p,shader);
        gl.deleteShader(shader);
      }
      attributes.forEach((name,i)=>gl.bindAttribLocation(p,i,name));
      gl.linkProgram(p);
      if(!gl.getProgramParameter(p,gl.LINK_STATUS)) {
        const logs=gl.getAttachedShaders(p).map(shader=>gl.getShaderInfoLog(shader));
        throw Error(logs.join('\n') || gl.getProgramInfoLog(p));
      }
      gl.useProgram(p);
      const locations={program:p, vp:gl.getUniformLocation(p,'vp')};
      gl.uniformMatrix4fv(locations.vp,false,view.vp);
      for(const name of uniforms) locations[name]=gl.getUniformLocation(p,name);
      return locations;
    }
    function buffer(target, data) {
      const b=gl.createBuffer();
      buffers.push(b);
      gl.bindBuffer(target,b);
      gl.bufferData(target,data,gl.STATIC_DRAW);
      return b;
    }

    let floor, solid, plane, body, triangles, ranges, lookup, bytes;
    try {
      floor=program(groundVertex,groundFragment,['position'],['fixture','wrist','detail','pad','reach']);
      const {yaw,radius}=arm.target;
      gl.uniform2f(floor.fixture,radius*Math.cos(yaw),-radius*Math.sin(yaw));
      solid=program(solidVertex,solidFragment,['position','normal','material'],['eye','model','joint','tool','dark']);
      gl.uniform3fv(solid.eye,view.eye);
      const shape=arm.build(S,gl.drawingBufferWidth);
      ranges=Object.entries(shape.ranges);
      lookup=shape.ranges;
      triangles=shape.indices.length/3;
      bytes=shape.vertices.byteLength+shape.indices.byteLength+32;
      plane=buffer(gl.ARRAY_BUFFER,new Float32Array([-1,-1,-1,1,1,-1,1,1]));
      body=buffer(gl.ARRAY_BUFFER,shape.vertices);
      buffer(gl.ELEMENT_ARRAY_BUFFER,shape.indices);
      gl.enableVertexAttribArray(0);
      gl.clearColor(0,0,0,0);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);
      if(gl.getError()!==gl.NO_ERROR) throw Error('Arm resources unavailable');
    } catch (error) {
      dispose();
      throw error;
    }

    function draw(pose, detail = true, degrees = 0, dark = false, position = 0) {
      const zoom = arm.zoom || 0;
      const moved = bearing !== degrees || zoomed !== zoom;
      if (moved) {
        bearing = degrees;
        zoomed = zoom;
        view = camera(S,bearing,zoom);
      }
      const frames=arm.frames(M,pose);
      const scene=arm.scene ? arm.scene(position,M,frames) : null;
      empty.fill(0);
      spread.fill(0);
      if (scene) scene.pads.slice(0,4).forEach((pad,i) => {
        empty.set(pad.slice(0,4),i*4);
        spread.set(pad.slice(4),i*2);
      });
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.useProgram(floor.program);
      if (moved) gl.uniformMatrix4fv(floor.vp,false,view.vp);
      gl.uniform2f(floor.wrist,frames.hand[12],frames.hand[14]);
      gl.uniform1f(floor.detail,detail ? 1 : 0);
      gl.uniform4fv(floor.pad,empty);
      gl.uniform2fv(floor.reach,spread);
      gl.disableVertexAttribArray(1);
      gl.disableVertexAttribArray(2);
      gl.bindBuffer(gl.ARRAY_BUFFER,plane);
      gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      gl.useProgram(solid.program);
      gl.uniform1f(solid.dark, dark ? 1 : 0);
      if (moved) {
        gl.uniformMatrix4fv(solid.vp,false,view.vp);
        gl.uniform3fv(solid.eye,view.eye);
      }
      gl.uniform3f(solid.joint, frames.boom[12],frames.boom[13],frames.boom[14]);
      gl.uniform3f(solid.tool, frames.hand[12],frames.hand[13],frames.hand[14]);
      gl.bindBuffer(gl.ARRAY_BUFFER,body);
      gl.enableVertexAttribArray(1);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(0,3,gl.FLOAT,false,40,0);
      gl.vertexAttribPointer(1,3,gl.FLOAT,false,40,12);
      gl.vertexAttribPointer(2,4,gl.FLOAT,false,40,24);
      for (const [key,range] of ranges) {
        if (!frames[key]) continue;
        gl.uniformMatrix4fv(solid.model,false,frames[key]);
        gl.drawElements(gl.TRIANGLES,range.count,gl.UNSIGNED_SHORT,range.offset);
      }
      if (scene) for (const [key,model] of scene.items) {
        const range=lookup[key];
        if (!range) continue;
        gl.uniformMatrix4fv(solid.model,false,model);
        gl.drawElements(gl.TRIANGLES,range.count,gl.UNSIGNED_SHORT,range.offset);
      }
    }
    return { draw, dispose, bytes, triangles, calls: ranges.length+1 };
  };
})(window.InspectionArm);
