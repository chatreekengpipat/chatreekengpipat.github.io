/* Orthographic miniature renderer. Local axes are right, up and toward the
   viewer. All parts share a depth buffer, including moving parts inside bores.
   No extra WebGL context alongside the interactive course scenes. */
const palette = {
  steel: [158,183,215,.85], white: [232,244,255,.53], dark: [55,77,105,.41],
  black: [20,32,51,.23], blue: [30,99,220,.66], glass: [7,42,69,.54],
  gold: [241,166,64,.57], red: [236,83,60,.4], green: [38,214,168,.2],
  cyan: [76,229,255,.33]
};
const {sin, cos, min, max, abs} = Math;
const axisX = [1,0,0], axisY = [0,1,0];
const add = (a,b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]];
const mul = (a,k) => [a[0]*k,a[1]*k,a[2]*k];
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm = a => mul(a,1/Math.hypot(...a));
function transform([x,y,z], a,b,c) {
  return [x[0]*a+y[0]*b+z[0]*c, x[1]*a+y[1]*b+z[1]*c, x[2]*a+y[2]*b+z[2]*c];
}
const circles = new Map();
function circle(n) {
  if (!circles.has(n)) circles.set(n,Array.from({length:n},(_,i)=>{
    const a = i*2*Math.PI/n;
    return [cos(a),sin(a)];
  }));
  return circles.get(n);
}

// Soft overhead light, two studio strips reflected in the metal and a cool rim.
function light([x,y,z], material) {
  const [r,g,b,metal] = palette[material];
  const key = -.45*x + .74*y + .50*z;
  const rim = 1-max(0,z);
  const front = material==='cyan' ? 1 : .48 + .61*max(0,key) + .12*max(0,y) + .14*max(0,x);
  const strip = max(0,1-5*abs(x+.28)) * max(0,y+.3);
  const glint = max(0,1-7*abs(x-.64)) * max(0,z);
  const spec = metal*(172*strip*strip + 114*glint + 105*rim*rim);
  return [front*r+.85*spec, front*g+spec, front*b+1.16*spec];
}

export function renderer(canvas, model) {
  const ctx = canvas.getContext('2d');
  let size, scale, frame, depth, pixels;
  let axes, origin;
  // Pixel centers are expressed in the local square of the instrument.
  function project(v,rgb) {
    return [size/2+scale*v[0],size/2-scale*v[1],v[2],...rgb];
  }
  function triangle(a,b,c) {
    const x0=max(0,Math.ceil(min(a[0],b[0],c[0]))), x1=min(size-1,Math.floor(max(a[0],b[0],c[0])));
    const y0=max(0,Math.ceil(min(a[1],b[1],c[1]))), y1=min(size-1,Math.floor(max(a[1],b[1],c[1])));
    if (x1<x0 || y1<y0) return;
    const bx=b[0]-a[0], by=b[1]-a[1], cx=c[0]-a[0], cy=c[1]-a[1];
    const det=bx*cy-by*cx;
    if (abs(det)<.001) return;
    const du=cy/det, dv=-by/det;
    for(let y=y0;y<=y1;y++) {
      let u=(x0-a[0])*du-(y-a[1])*cx/det, v=(x0-a[0])*dv+(y-a[1])*bx/det;
      for(let x=x0, p=y*size+x;x<=x1;x++,p++,u+=du,v+=dv) {
        const w=1-u-v;
        if (u<-.00001 || v<-.00001 || w<-.00001) continue;
        const z=w*a[2]+u*b[2]+v*c[2];
        if (z<=depth[p]) continue;
        depth[p]=z;
        const k=p*4;
        pixels[k]=w*a[3]+u*b[3]+v*c[3];
        pixels[k+1]=w*a[4]+u*b[4]+v*c[4];
        pixels[k+2]=w*a[5]+u*b[5]+v*c[5];
        pixels[k+3]=255;
      }
    }
  }

  function group(x,y,z,rx,ry,rz,draw) {
    const previous=axes, pivot=origin;
    origin=add(origin,transform(axes,x,y,z));
    // Columns of Rz * Ry * Rx, in the parent frame.
    const a=cos(rx), b=sin(rx), c=cos(ry), d=sin(ry), e=cos(rz), f=sin(rz);
    axes=[transform(previous,c*e,c*f,-d),transform(previous,e*d*b-f*a,f*d*b+e*a,c*b),
      transform(previous,e*d*a+f*b,f*d*a-e*b,c*a)];
    draw();
    axes=previous;
    origin=pivot;
  }

  function box(x,y,z,w,h,d,color) {
    const center = add(origin,transform(axes,x,y,z));
    const half=[w/2,h/2,d/2], bevel=min(.75,w*.14,h*.14,d*.14);
    // Three face vertices meet at each chamfered corner.
    const corners=[];
    for (let i=0;i<8;i++) {
      const offset=axes.map((v,j)=>mul(v,(i&(1<<j)) ? 1 : -1));
      let p=center;
      for(let j=0;j<3;j++) p=add(p,mul(offset[j],half[j]-bevel));
      corners.push(offset.map(v=>add(p,mul(v,bevel))));
    }
    function face(n,a,b,c,d) {
      if (n[2]<=0) return;
      const l=light(n,color);
      const first=project(a,l), third=project(c,l);
      triangle(first,project(b,l),third);
      if(d)triangle(first,third,project(d,l));
    }
    for(let j=0;j<3;j++) {
      const k=(j+1)%3, l=(j+2)%3;
      const i=axes[j][2]>0 ? 1<<j : 0;
      face(mul(axes[j],i?1:-1),corners[i][j],corners[i^(1<<k)][j],
        corners[i^(1<<k)^(1<<l)][j],corners[i^(1<<l)][j]);
      for(let a=0;a<8;a++) if(!(a&(1<<l))) {
        const edge=add(mul(axes[j],a&(1<<j)?1:-1),mul(axes[k],a&(1<<k)?1:-1));
        const b=a^(1<<l);
        face(mul(edge,Math.SQRT1_2),corners[a][j],corners[a][k],corners[b][k],corners[b][j]);
      }
    }
    for(let i=0;i<8;i++) face(transform(axes,...[1,2,4].map(bit=>(i & bit) ? .57735 : -.57735)),...corners[i]);
  }

  // Revolve a cross-section about a shaft. Profiles contain radius, axial
  // position, and the radial/axial components of the surface normal.
  function revolve(center,axis,profile,color,segments) {
    const dir=typeof axis==='string' ? axes['xyz'.indexOf(axis)] : axis;
    const a=norm(cross(dir,abs(dir[1])<.95?axisY:axisX)), b=cross(dir,a);
    const radial=circle(segments).map(([u,v])=>add(mul(a,u),mul(b,v)));
    let prev;
    for(const [r,y,nr,ny,join] of profile) {
      const p=add(center,mul(dir,y));
      const row=radial.map(v=>{
        const n=add(mul(v,nr),mul(dir,ny));
        return project(add(p,mul(v,r)),light(n,color));
      });
      if(join) {
        for(let i=0;i<segments;i++) {
          const j=(i+1)%segments;
          triangle(prev[i],row[i],row[j]);
          triangle(prev[i],prev[j],row[j]);
        }
      }
      prev=row;
    }
  }
  function ring(x,y,z,r,inner,length,color,axis='y',sides=32) {
    const h=length*.5, e=min(.7,(r-inner)*.18,length*.17);
    const profile=[
      [inner,-h,0,-1],[r-e,-h,0,-1,true],[r,-h+e,1,0,true],
      [r,h-e,1,0,true],[r-e,h,0,1,true],[inner,h,0,1,true]
    ];
    if(inner)profile.push([inner,h,-1,0],[inner,-h,-1,0,true]);
    revolve(add(origin,transform(axes,x,y,z)),axis,profile,color,sides);
  }
  function cyl(x,y,z,r,length,color,axis='y',sides=28) {
    ring(x,y,z,r,0,length,color,axis,sides);
  }
  function rod(x,y,z,a,b,c,r,color) {
    const v=transform(axes,a-x,b-y,c-z);
    const len=Math.hypot(...v);
    if(len>1e-5)cyl((x+a)/2,(y+b)/2,(z+c)/2,r,len,color,mul(v,1/len),12);
  }
  function ball(x,y,z,r,color) {
    const profile=[];
    for(let i=0;i<=8;i++){
      const angle=i*Math.PI/8;
      profile.push([r*sin(angle),r*cos(angle),sin(angle),cos(angle),i]);
    }
    revolve(add(origin,transform(axes,x,y,z)),axisY,profile,color,16);
  }
  const tools={group,box,cyl,rod,ring,ball};

  // Short contact shadows around overlapping parts; fine bevels catch the light.
  function shade() {
    const radius=max(1,Math.round(scale*.75));
    for(let i=0;i<depth.length;i++) {
      const z=depth[i];
      if (z===-Infinity) continue;
      const k=i*4, threshold=z+1.1;
      const shade = 1 - .115*((depth[i-radius]>threshold)+(depth[i+radius]>threshold)+
        (depth[i-radius*size]>threshold)+(depth[i+radius*size]>threshold));
      pixels[k]*=shade;
      pixels[k+1]*=shade;
      pixels[k+2]*=shade;
    }
  }
  return function draw(resolution,yaw,pitch,t) {
    if(size!==resolution) {
      size=canvas.width=canvas.height=resolution;
      frame=ctx.createImageData(size,size);
      pixels=frame.data;
      depth=new Float32Array(size*size);
    }
    scale=size/100;
    depth.fill(-Infinity);
    pixels.fill(0);
    // Rotate the world by yaw then pitch about the camera's horizontal axis.
    const c=cos(yaw), s=sin(yaw), a=cos(pitch), b=sin(pitch);
    axes=[[c,-b*s,a*s],[0,a,b],[-s,-b*c,a*c]];
    origin=[0,0,0];
    model(tools,t);
    shade();
    ctx.putImageData(frame,0,0);
  };
}
