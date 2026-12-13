/* Parallel currency layers. Project the board's local X/Z plane and vertical
   offsets separately. Far plates draw first, with face normals for bevel light.
   A single small 2D context works alongside the deferred WebGL arm. */
window.createLedgerScene = function createLedgerScene(model, choose) {
  'use strict';
  const canvas = model.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const handle = model.querySelector('.fi-rotate');
  const toggle = model.querySelector('.fi-motion');
  const motion = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active), (prefers-contrast: more)');
  const tau = 2 * Math.PI, rad = tau / 360;
  const tones = [
    { edge:'#378fff', dim:'#104ea9', ice:'#b8ecff', spark:'#65c9ff', base:'#0b3378' },
    { edge:'#04cea8', dim:'#087769', ice:'#bfffee', spark:'#52ffe6', base:'#045260' },
    { edge:'#ffa42e', dim:'#aa5d09', ice:'#fff1b0', spark:'#ffda66', base:'#844812' }
  ];
  const company = tones[0];
  const iceCompany = { edge:'#6dcfff', dim:'#257ba1', ice:'#ecfcff', spark:'#adf3ff', base:'#163343' };
  let dark, scale, sx, sz, rise, centerY, active = 1;
  let view = 36, drift = 0, tilt = 0, horizontal = 0, vertical = 0;
  let time = 0, intro = !location.hash, pulse = intro ? 0 : 2, frame = 0, last = 0;
  const emphasis = [0,1,0];
  const heights = [92,206,326];
  const ramp = n => Math.min(1,Math.max(0,n));
  const smooth = n => n*n*(3-2*n);
  const labels = [...model.nextElementSibling.children];
  let links = [93,210,327];
  let visible = true, suspended = false, paused = false, pointer = null;
  let reduced = motion.matches;
  const running = () => !reduced && !paused;
  const mix = (a,b,t) => a+(b-a)*t;
  // Use the same primitives on the live projection and on the circuit textures.
  function drawingTools(ctx) {
    const gradient = (x,y,u,v,...colors) => {
      const g = ctx.createLinearGradient(x,y,u,v);
      colors.forEach((color,i) => g.addColorStop(i/(colors.length-1),color));
      return g;
    };
    function path(points,fill,stroke,width=1) {
      ctx.beginPath(); ctx.moveTo(...points[0]);
      for(let i=1;i<points.length;i++) ctx.lineTo(...points[i]);
      if (fill) { ctx.closePath(); ctx.fillStyle=fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle=stroke; ctx.lineWidth=width; ctx.stroke(); }
    }
    function dot(x,y,r,color) {
      ctx.fillStyle=color; ctx.beginPath(); ctx.arc(x,y,r,0,tau); ctx.fill();
    }
    return { gradient, path, dot };
  }
  const { gradient, path, dot } = drawingTools(ctx);
  // A small atlas of soft lights replaces per-frame radial gradient creation.
  const lights = new Map();
  function glow(x,y,r,color,strength=1,ry=r) {
    if(strength<=0) return;
    let light=lights.get(color);
    if(!light) {
      light=document.createElement('canvas');
      light.width=light.height=96;
      const brush=light.getContext('2d');
      const g=brush.createRadialGradient(48,48,0,48,48,48);
      g.addColorStop(0,color);g.addColorStop(.38,color+'89');g.addColorStop(1,color+'00');
      brush.fillStyle=g;brush.fillRect(0,0,96,96);
      lights.set(color,light);
    }
    const alpha=ctx.globalAlpha;
    ctx.globalAlpha=alpha*Math.min(1,strength);
    ctx.drawImage(light,x-r,y-ry,r*2,ry*2);
    ctx.globalAlpha=alpha;
  }
  function rim(size,cut) {
    const a=size,b=size-cut;
    return [[-b,-a],[b,-a],[a,-b],[a,b],[b,a],[-b,a],[-a,b],[-a,-b]];
  }
  function point([x,z],height=0) {
    return [173+sx*x-sz*z,centerY+(sz*x+sx*z)*rise-height];
  }
  function deck(shape,height,depth,top,side,shine) {
    const verts=shape.map(p=>point(p,height));
    for(let j=0;j<verts.length;j++){
      const [x,y]=verts[j], [u,v]=verts[(j+1)%verts.length];
      if(x<=u) continue;
      const light=(v-y)/Math.hypot(u-x,v-y);
      const metal = light<-.12 ? ['#152740','#526988','#233653','#102039'] :
        ['#617792','#c1d0e2','#526987','#aec4de','#475d7f'];
      const fill = side || gradient(x,y,u,v,...metal);
      path([[x,y],[u,v],[u,v+depth],[x,y+depth]],fill,side || '#253c58',.5);
      path([[x,y+depth],[u,v+depth]],null,shine || '#8eaccb',.8);
    }
    path(verts,top,shine || '#cbdef0',1);
  }
  function plane(h,paint) {
    ctx.save();
    ctx.transform(sx,sz*rise,-sz,sx*rise,173,centerY-h);
    paint();
    ctx.restore();
  }
  function ring(r,color,w=1) {
    ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.stroke();
  }
  function ground() {
    centerY=355;
    plane(0,()=>{
      glow(0,0,178,dark?'#579cb6':'#30496f',.48);
      for(let i=-140;i<=140;i+=20){
        const e=Math.sqrt(164**2-i**2);
        path([[i,-e],[i,e]],null,dark?'#bdedff12':'#195db213',.65);
        path([[-e,i],[e,i]],null,dark?'#aacbff12':'#195db213',.65);
      }
      ring(164,dark?'#92dcff66':'#3c68b244',1.4);
      ctx.setLineDash([2,7]); ring(159,'#5698e7aa',4); ctx.setLineDash([]);
      ring(133,'#7fbaff88');
      // Three sectors echo the selected ledger, even in the stopped pose.
      for(let n=0;n<3;n++){
        const theta=.37+n*tau/3;
        ctx.beginPath();ctx.arc(0,0,149,theta,theta+.58);
        ctx.lineWidth=1.8+3*emphasis[n];ctx.strokeStyle=tones[n].edge;ctx.stroke();
      }
      for(let k=0;k<4;k++) {
        ctx.rotate(tau/4);
        path([[136,0],[172,0]],null,'#5e93ba99',1.2);
        dot(164,0,3,'#6cafff');
      }
    });
  }
  // Paint the traces once in board coordinates. Only their moving signals and
  // the travelling reflections need new paths as the plate turns.
  const boards=new Map();
  function board(tone) {
    if(boards.has(tone)) return boards.get(tone);
    const surface=document.createElement('canvas');
    surface.width=surface.height=648;
    const ctx=surface.getContext('2d');
    const {gradient,path,dot}=drawingTools(ctx);
    const {edge,ice,base}=tone;
    ctx.setTransform(3,0,0,3,324,324);
    ctx.lineJoin='round';
    path(rim(63,12),'#07101e77',ice+'44',.7);
    for(let k=0;k<4;k++){
      ctx.rotate(tau/4);
      // Fan out four banks of plated contacts from the central die.
      for(let p=-6;p<=6;p++){
        const x=p*8, end=p*12;
        const y=55+Math.abs(p)*1.85;
        const stop=91-Math.abs(p%3)*5;
        const trace=[[x,48],[x,y],[end,y+Math.abs(end-x)*.65],[end,stop]];
        path(trace,null,'#041221',3.7);
        path(trace,null,p%2?edge+'a3':ice+'cf',1.25);
        dot(end,stop,2.6,base);dot(end,stop,1.7,ice);
        ctx.fillStyle=p%2?'#d8dfe8':'#c1a66e';
        ctx.fillRect(end-3,96,6,5);
      }
      for(let i=0;i<3;i++){
        ctx.fillStyle='#071d37'; ctx.fillRect(65+i*9,60,6,13);
        ctx.fillStyle='#c1d1df';ctx.fillRect(65+i*9,60,6,2);ctx.fillRect(65+i*9,71,6,2);
      }
      dot(86,86,8,'#071328');
      dot(86,86,6.5,gradient(83,80,90,90,'#e9f4ff','#637a9b','#c5dfff'));
      dot(86,86,3.5,'#1d2d48');
      for (let j=-5;j<=5;j++) {
        ctx.fillStyle='#071321';ctx.fillRect(8*j-3,48,6,11);
        ctx.fillStyle='#c99d62';ctx.fillRect(8*j-2,48,4,9);
        ctx.fillStyle='#ffe5b2';ctx.fillRect(8*j-2,55,4,2);
      }
      path([[84,86],[88,86]],null,'#d9eeff',1.2);
    }
    boards.set(tone,surface);
    return surface;
  }
  function circuit(tone,id,focus) {
    const {edge,spark}=tone;
    plane(9,()=>{
      const a=rim(104,14);
      path([...a,a[0]],null,spark+'a6',1.25);
      glow(0,0,116,edge,.17+focus*.28);
      ctx.imageSmoothingQuality="medium";
      ctx.drawImage(board(tone),-108,-108,216,216);
      if(focus>.015) for(let k=0;k<4;k++) {
        ctx.rotate(tau/4);
        for(let p=-6;p<=6;p+=3){
          const y=55+Math.abs(p)*1.85;
          const f=(time*.58+k*.42+p*.29+id*.25+3)%1;
          const x=p*mix(8,12,ramp(f*3-1));
          const yy=f<1/3 ? mix(48,y,3*f) : f<2/3 ? y+(f*3-1)*Math.abs(p)*2.6
            : mix(y+Math.abs(p)*2.6,91,f*3-2);
          const power=focus*Math.sin(Math.PI*f);
          glow(x,yy,12,spark,power);dot(x,yy,2*power,'#fff');
        }
      }
      const offset=sz*48+16;
      path(a,gradient(offset-148,-60,offset+80,70,'#ffffff00','#d4efff26','#ffffff00','#d7ffff25','#ffffff00'));
    });
  }
  // Distinct die profiles identify layers independently of color.
  const sockets = tones.map((_,id)=>[44,40,36].map(size=>{
    if(id===0) return rim(size,size*.18);
    if(id===2) return rim(size,size*.58);
    return Array.from({length:32},(_,i)=>[Math.cos(i*tau/32)*size,Math.sin(i*tau/32)*size]);
  }));
  function chip(tone,id,focus) {
    const {ice,edge,base,dim,spark}=tone;
    const [socket,face,outline]=sockets[id];
    deck(rim(51,8),15,7,'#101a2a',null,'#abc4df');
    deck(rim(48,6),19,4,gradient(122,centerY,236,centerY,'#879dbb','#eef9ff','#667f9e','#c4e2ff','#50617d'),base,ice);
    deck(socket,23,4,dim,base,spark);
    deck(face,27,4,gradient(110,centerY-60,235,centerY-2,dim,base,'#07111d',dim),null,ice);
    plane(28,()=>{
      path([...outline,outline[0]],null,edge,1.6);
      ctx.rotate(-Math.atan2(sz,sx));
      glow(0,0,45,spark,.3+focus*.4);
      ctx.scale(1,1.25);
      ctx.fillStyle='#fff';ctx.font='bold 47px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(id===0?'฿':'$',0,1);
    });
  }
  // One timing signal for both the vertical links and the front edge of each
  // board. Opposite ports fire half a cycle apart.
  const phaseAt=id=>(time*.62+2-id*.5)%1;
  function plate(id, y, focus) {
    centerY=y;
    const t=tones[id];
    const {ice,spark,edge,base,dim}=t;
    const flash=id===active ? ramp(1-pulse/1.25) : 0;
    const fill=gradient(28,y-45,315,y+47,'#0b131f',base,'#0c1726','#152339','#0a0f1a');
    plane(-20,()=>glow(0,0,159,edge,.28+focus*.54));
    deck(rim(105,14),-12,9,'#0a172a','#081933','#547297');
    deck(rim(109,14),-9,5,'#173050',null,'#b0c8eb');
    deck(rim(108,13),-3,6,dim,gradient(20,y,320,y,dim,spark,edge,ice,edge),spark);
    deck(rim(112,15),2,6,'#324661',null,'#a7c3de');
    deck(rim(110,14),8,6,fill,gradient(30,y,315,y,base,edge,dim,base,dim),ice);
    circuit(t,id,focus);
    chip(t,id,focus);
    // Recessed vents and activity LEDs face outwards on the two nearest edges.
    const a=rim(105,14).map(p=>point(p,-15));
    for(let k=0;k<8;k+=2){
      const [x,y1]=a[k], [x2,y2]=a[k+1]; if(x-x2<10) continue;
      ctx.save();ctx.transform((x-x2)/182,(y1-y2)/182,0,1,x2,y2);
      for(let j=8;j<104;j+=6){
        ctx.fillStyle='#4e6581';ctx.fillRect(j,0,2,4);
      }
      for(let j=0;j<4;j++){
        ctx.fillStyle=(Math.floor(time*2)+j)%4===0?ice:edge; ctx.fillRect(135+j*9,0,5,3);
      }
      ctx.restore();
    }
    const verts=rim(108,13).map(p=>point(p,-6));
    const right=Math.max(...verts.map(([x])=>x));
    const phase=phaseAt(id);
    const travel=phase<.5 ? -1 : 1;
    const fraction=Math.abs(1-2*phase);
    const tip=mix(346-right,right,fraction);
    const flare=gradient(tip-travel*66,0,tip+travel*16,0,spark+'00',spark+'45',spark+'a8','#ffffff',ice+'00');
    const strength=smooth(ramp(Math.min(fraction,1-fraction)*7));
    for(let j=0;j<8;j++){
      const [x,y1]=verts[j],[x2,y2]=verts[(j+1)%8];
      if(x<x2) continue;
      path([[x,y1],[x2,y2]],null,spark+'55',4+focus*3);
      path([[x,y1],[x2,y2]],null,ice,1+focus*.85);
      ctx.globalAlpha=strength;
      path([[x,y1],[x2,y2]],null,flare,3.3);
      if(tip>=x2 && tip<x){
        const py=mix(y2,y1,(tip-x2)/(x-x2));
        glow(tip,py,29,spark,.7,12);
        glow(tip,py,17,'#ffffff',.9,3);
        dot(tip,py,1.6,'#ffffff');
      }
      ctx.globalAlpha=1;
    }
    // Sweep a highlight across the selected board when a rate changes.
    if(flash>.01) plane(29,()=>{
      ctx.beginPath();
      for(const [x,z] of rim(110,14)) ctx.lineTo(x,z);
      ctx.clip();
      const x=245-480*flash;
      ctx.globalAlpha*=Math.sin(flash*Math.PI);
      ctx.fillStyle=gradient(x-85,-30,x+85,30,ice+'00',ice+'12',ice+'72',ice+'00');
      ctx.fillRect(-112,-112,224,224);
    });
    if (!links) return;
    // Blend adjacent vertices through an edge-on view so a leader cannot jump.
    let weight=0, anchor=0;
    for(const [x,y] of verts){
      const amount=smooth(ramp(1-(right-x)/14));
      weight+=amount;anchor+=y*amount;
    }
    const end=[right,anchor/weight];
    const target=links[id];
    const connector=[end,[end[0]+8,end[1]],[335,target],[360,target]];
    path(connector,null,edge,1.1+.65*focus);
    dot(...end,4,dim);dot(...end,2.3,ice);
    if(flash<=.01) return;
    // Constant travel speed through the leader, even as its elbow shifts.
    const lengths=[8,Math.hypot(335-end[0]-8,target-end[1]),25];
    let distance=(1-flash)*(33+lengths[1]);
    for(let j=0;j<3;j++){
      if(distance>lengths[j]) { distance-=lengths[j]; continue; }
      const f=distance/lengths[j];
      const x=mix(connector[j][0],connector[j+1][0],f);
      const yy=mix(connector[j][1],connector[j+1][1],f);
      glow(x,yy,11,edge);dot(x,yy,2.3,ice);
      break;
    }
  }
  function ellipse(x,y,w,h,fill,stroke,width=1) {
    ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,tau);
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
  }

  // A single phase travels through both gaps. Each packet leaves the middle
  // board as the corresponding one reaches it, even during unfolding.
  function column(x,top,bottom,id,fade) {
    const from=tones[id],to=tones[id+1],length=bottom-top;
    const side=x<173?-1:1;
    const phase=(phaseAt(id)+(side<0?0:.5))%1;
    const f=phase*2;
    const focus=Math.max(emphasis[id],emphasis[id+1]);
    const charge=Math.max(0,1-Math.abs(f-1)*4);
    const power=.76+.12*focus+.1*Math.sin(time*3-id);
    const beam=dark ? gradient(0,top,0,bottom,from.edge,from.spark,to.edge)
      : gradient(0,top,0,bottom,from.dim,from.edge,to.edge,to.dim);
    ctx.save();
    ctx.globalAlpha=fade;
    // Reflected light and stepped ferrule sunk into each corner of the PCB.
    glow(x,bottom+3,34,to.spark,.64,11);
    ellipse(x,bottom+3,12,4,'#061629',to.edge,1);
    const metal=gradient(x-8,0,x+8,0,'#193052','#bacdd9','#ffffff','#6989a0','#16375a');
    ctx.fillStyle=metal;ctx.fillRect(x-8,bottom-2,16,5);
    ellipse(x,bottom-2,8,3,'#071c34',to.ice,.85);
    ellipse(x,bottom-2,5.3,1.8,to.spark);
    ctx.fillStyle=metal;ctx.fillRect(x-7,top,14,9);
    ellipse(x,top+9,7,2.4,from.edge,from.ice,.8);

    // Feathered light around a narrow white core. The dark rim keeps the
    // beams legible over the light version of the page.
    ctx.fillStyle=beam;
    for(const [width,alpha] of [[26,.04],[17,.08],[11,.13],[7,.31],[4.8,.96]]){
      ctx.globalAlpha=fade*alpha*power;
      ctx.fillRect(x-width/2,top+8,width,length-10);
    }
    ctx.globalAlpha=fade;
    ctx.fillStyle='#ecffff';ctx.fillRect(x-1,top+8,2,length-10);
    // The two moving filaments meet at each port.
    for(const direction of [-1,1]){
      ctx.beginPath();
      for(let j=0;j<=28;j++){
        const u=j/28;
        const a=tau*(1.35*u-time*.48+id*.35)*side;
        const w=Math.sin(u*Math.PI)*(7.4+1.5*Math.cos(time*2));
        ctx.lineTo(x+direction*w*Math.sin(a),top+8+u*(length-10));
      }
      ctx.globalAlpha=fade*(direction>0?.85:.56);
      ctx.strokeStyle=beam;ctx.lineWidth=1.35;ctx.stroke();
    }
    // Short, staggered photon trails travel parallel to the column.
    for(let n=0;n<6;n++){
      const t=(time*(.77+n*.092)+n*.38+id*.24+side*.1+1)%1;
      const px=x+(n%2?1:-1)*(7+n*1.27),py=top+9+t*(length-12);
      ctx.globalAlpha=fade*Math.sin(t*Math.PI)*.88;
      ctx.fillStyle=beam;ctx.fillRect(px,py-3,.9,3+n*.78);
    }
    if(f<1){
      const h=top+9+(length-11)*f;
      const color=f<.5?from.spark:to.spark;
      ctx.globalAlpha=fade*Math.sin(f*Math.PI);
      glow(x,h,20,color,1,26);
      glow(x,h,15,'#ffffff',.86,3);
      ellipse(x,h,8.8,2.7,null,color,1.2);
      ellipse(x,h,5,1.6,null,'#f4ffff',.9);
      ellipse(x,h,2.1,6,'#fff');
    }
    ctx.globalAlpha=fade;
    glow(x,top+9,19,from.spark,.72);
    glow(x,bottom-3,21,to.spark,.84);
    glow(x,bottom-2,18+12*charge,to.spark,.95,4+charge*1.3);
    ellipse(x,bottom-2,4.1,1.4,'#ffffff');
    // An expanding ring shows the instant the pulse reaches a receiver.
    const wave=(phase+.5)%1;
    if(wave<.34){
      const r=8+wave*45;
      ctx.globalAlpha=fade*(1-wave/.34);
      ellipse(x,bottom+3,r,r*rise,null,to.ice,1.2);
    }
    ctx.restore();
  }
  function bridge(y,upper,id) {
    centerY=y;
    for(const x of [-86,86])for(const z of [-86,86]){
      const [px,py]=point([x,z],10);
      const top=py-(y-upper)+24;
      // Suppress ports that rotate behind the currency mark.
      const fade=smooth(ramp((Math.abs(px-173)-56)/29));
      if(fade && py>top+12) column(px,top,py,id,fade);
    }
  }
  let turn=0;
  function draw() {
    if(!scale) return;
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.clearRect(0,0,361,421);
    const start=intro ? ramp(1-time/1.65)**3 : 0;
    const swing= reduced ? 0 : Math.sin(time*.52)*10+Math.sin(time*.93)*1.8;
    const angle=(view+turn-start*80+drift+swing)*rad;
    sx=Math.cos(angle); sz=Math.sin(angle);
    rise=.338+tilt*.025-start*.06+(reduced ? 0 : .012*Math.sin(time*.75));
    ctx.lineJoin='round';
    ground();
    // Float in phase with a slight lag down the stack. The sockets and amount
    // leaders use exactly the same projected pose as their respective plates.
    for(let i=0;i<3;i++){
      const unfold=intro ? smooth(ramp((time-.13*i)/1.18)) : 1;
      const lift=reduced ? 0 : 2.5*Math.sin(time*1.37-i*.86);
      heights[i]=210+(i-1)*mix(59,119,unfold)-emphasis[i]*5+lift;
    }
    for(let i=2;i>=0;i--){
      if(i<2) bridge(heights[i+1],heights[i],i);
      plate(i,heights[i],emphasis[i]);
    }
  }

  const inView=()=>visible && !suspended && !document.hidden;
  function wake() {
    if(!frame && inView() && running()) frame=requestAnimationFrame(tick);
  }
  function tick(now) {
    frame=0;
    if(!inView() || !running()) return;
    // Time comes from the display clock. A long task or a hidden tab must
    // not jump the camera or rush a pulse through the entire stack.
    const step=last?Math.min(.05,(now-last)/1000):1/60;
    last=now;time+=step;pulse+=step;
    if(time>=1.65) intro=false;
    const ease=1-Math.exp(-step*10);
    drift=mix(drift,horizontal,ease);
    tilt=mix(tilt,vertical,ease);
    turn*=Math.exp(-step*(pointer?.drag ? 40 : 16));
    if(Math.abs(turn)<.005) turn=0;
    for(let i=0;i<3;i++){
      const target=Number(active===i);
      emphasis[i]=mix(emphasis[i],target,ease);
      if(Math.abs(emphasis[i]-target)<.002) emphasis[i]=target;
    }
    draw();
    wake();
  }
  function refresh() {
    cancelAnimationFrame(frame);
    frame=last=0;
    if(reduced) {
      horizontal=vertical=tilt=drift=turn=0;intro=false;pulse=2;
      emphasis.fill(0);emphasis[active]=1;
    }
    if(!inView()) return;
    draw();
    wake();
  }
  function fit() {
    const w=canvas.clientWidth;
    if(!w || !canvas.clientHeight) return;
    const box = canvas.getBoundingClientRect();
    links = labels[0].getBoundingClientRect().left < box.right-2 ? null : labels.map(label => {
      const rect = label.getBoundingClientRect();
      return (rect.top + rect.height / 2 - box.top) * 420 / box.height;
    });
    scale=Math.min(2,Math.max(1.35,devicePixelRatio || 1))*w/360;
    const width=Math.ceil(scale*360),height=Math.ceil(scale*420);
    if(canvas.width!==width || canvas.height!==height) {
      canvas.width=width;canvas.height=height;
    }
    if(inView()) draw();
  }
  function rotate(angle) {
    const target=(angle%360+360)%360;
    const distance=(target-view+540)%360-180;
    turn=running()?turn-distance:0;
    view=target;
    handle.setAttribute('aria-valuenow',Math.round(view));
    handle.setAttribute('aria-valuetext',Math.round(view)+' degrees');
    if(running()) wake();
    else if(inView()) draw();
  }
  handle.addEventListener('keydown',e=>{
    const keys={ArrowRight:view+12,ArrowLeft:view-12,ArrowUp:view+12,ArrowDown:view-12,Home:0,End:359};
    if(!Object.hasOwn(keys,e.key)) return;
    e.preventDefault();rotate(keys[e.key]);
  });
  handle.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0) return;
    handle.setPointerCapture(e.pointerId);
    pointer={x:e.clientX,y:e.clientY,view,id:e.pointerId,drag:false,width:handle.clientWidth};
  });
  handle.addEventListener('pointermove',e=>{
    if(!e.isPrimary) return;
    if(pointer) {
      if(Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>5) pointer.drag=true;
      if(pointer.drag) rotate(pointer.view+(e.clientX-pointer.x)*300/pointer.width);
    } else if(running() && e.pointerType!=='touch'){
      const rect=handle.getBoundingClientRect();
      horizontal=28*((e.clientX-rect.x)/rect.width-.5);
      vertical=2*((e.clientY-rect.y)/rect.height-.5);
    }
  });
  handle.addEventListener('pointerup',e=>{
    if(!pointer || pointer.id!==e.pointerId) return;
    if(!pointer.drag) {
      const rect=handle.getBoundingClientRect();
      const y=(e.clientY-rect.y)*420/rect.height;
      choose(heights.reduce((best,h,i)=>Math.abs(y-h)<Math.abs(y-heights[best]) ? i : best,0));
    }
    pointer=null;
  });
  handle.addEventListener('lostpointercapture',()=>{pointer=null;});
  handle.addEventListener('pointerleave',()=>{horizontal=vertical=0;});
  function motionMode(){
    toggle.hidden=reduced;
    toggle.title=paused?'Play data flow':'Pause data flow';
    toggle.setAttribute('aria-label',toggle.title);
    toggle.querySelector('path').setAttribute('d',paused?'M7 5l11 7-11 7z':'M9 6v12m6-12v12');
    refresh();
  }
  toggle.addEventListener('click',()=>{paused=!paused;motionMode();});
  motion.addEventListener('change',event => { reduced=event.matches;motionMode(); });
  document.addEventListener('visibilitychange',refresh);
  const theme = () => {
    dark = document.documentElement.dataset.theme === 'dark';
    tones[0] = dark ? iceCompany : company;
    if(inView()) draw();
  };
  new MutationObserver(theme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  model.hidden=false;
  theme();fit();motionMode();
  const resize = new ResizeObserver(fit);
  resize.observe(model);
  resize.observe(model.nextElementSibling);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh();}).observe(model);
  return {
    select(i){
      active=i; pulse=running()?0:2;
      if(running()) wake();
      else { emphasis.fill(0);emphasis[i]=1;refresh(); }
    },
    reset(){horizontal=vertical=tilt=drift=0;turn=0;rotate(36);},
    suspend(value){suspended=value;refresh();}
  };
};
