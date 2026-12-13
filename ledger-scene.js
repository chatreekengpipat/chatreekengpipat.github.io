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
  const gradient = (x,y,u,v,...colors) => {
    const g = ctx.createLinearGradient(x,y,u,v);
    colors.forEach((color,i) => g.addColorStop(i/(colors.length-1),color));
    return g;
  };
  function glow(x,y,r,color,strength=1) {
    const g = ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color); g.addColorStop(1,color+'00');
    ctx.save(); ctx.globalAlpha *= strength;
    ctx.fillStyle = g; ctx.fillRect(x-r,y-r,2*r,2*r); ctx.restore();
  }
  function path(points,fill,stroke,width=1) {
    ctx.beginPath(); ctx.moveTo(...points[0]);
    for(let i=1;i<points.length;i++) ctx.lineTo(...points[i]);
    if (fill) { ctx.closePath(); ctx.fillStyle=fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle=stroke; ctx.lineWidth=width; ctx.stroke(); }
  }
  function dot(x,y,r,color) {
    ctx.fillStyle=color; ctx.beginPath(); ctx.arc(x,y,r,0,tau); ctx.fill();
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
  function circuit(tone,id,focus) {
    const {edge,spark,ice,base}=tone;
    plane(9,()=>{
      const a = rim(104,14);
      path([...a,a[0]],null,spark+'a6',1.25);
      glow(0,0,116,edge,.17+focus*.28);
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
          if(p%3===0 && focus>.02) {
            const a=(time*.58+k*.42+p*.29+id*.25+3)%1*3, b=Math.floor(a);
            const px=mix(trace[b][0],trace[b+1][0],a-b),py=mix(trace[b][1],trace[b+1][1],a-b);
            glow(px,py,10,spark,.85*focus);dot(px,py,1.8,'#fff');
          }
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
    for(let j=0;j<8;j++){
      const [x,y1]=verts[j],[x2,y2]=verts[(j+1)%8];
      if(x<x2) continue;
      path([[x,y1],[x2,y2]],null,spark+'55',4+focus*3);
      path([[x,y1],[x2,y2]],null,ice,1+focus*.85);
      if(x-x2<25) continue;
      const u=(time*.3+j*.36+id*.12)%1;
      const px=mix(x2,x,u),py=mix(y2,y1,u);
      glow(px,py,9+15*focus,spark,.48+.45*focus);dot(px,py,1.45,'white');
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
    const end=verts.reduce((a,b)=>a[0]>b[0]?a:b);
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
  // Standoffs line up with the physical corners of the next plate.
  // Fade the closest pair before the camera sees them over a currency mark.
  function bridge(y, upper, id) {
    const a=tones[id], b=tones[id+1];
    centerY=y;
    for(const x of [-86,86])for(const z of [-86,86]) {
      const [px,py]=point([x,z],10);
      const top=py-(y-upper)+24;
      const fade=smooth(ramp((Math.abs(px-173)-56)/26));
      if(!fade || py<=top) continue;
      ctx.save();
      ctx.globalAlpha=fade;
      ctx.fillStyle=gradient(px-4,0,px+4,0,'#d9edff88','#5495c122','#7ac2ff88','#d6fcffcc');
      ctx.fillRect(px-4,top,8,py-top);
      path([[px,top],[px,py]],null,gradient(0,top,0,py,a.edge,b.edge),1.75);
      const h=mix(py,top,(time*.8+id*.17+(x+z+172)*.004)%1);
      glow(px,h,8,b.spark,.8);dot(px,h,1.6,b.ice);
      ctx.fillStyle=gradient(px-6,0,px+6,0,'#516079','#a5bbcd','#f1f8ff','#57758e');
      ctx.fillRect(px-6,py-5,12,6);
      ctx.fillRect(px-6,top,12,10);
      ctx.fillStyle='#aac5e0';
      ctx.beginPath();ctx.ellipse(px,py-5,6,2,0,0,tau);ctx.fill();
      ctx.fillStyle='#07172b';
      ctx.beginPath();ctx.ellipse(px,py-5,4,1.5,0,0,tau);ctx.fill();
      ctx.restore();
    }
  }
  function draw() {
    if(!scale) return;
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.clearRect(0,0,361,421);
    const start = intro ? ramp(1-time/1.3)**3 : 0;
    const angle = (view - start*80 + drift)*rad;
    sx=Math.cos(angle); sz=Math.sin(angle);rise=.345+tilt*.03-start*.065;
    ctx.lineJoin='round';
    ground();
    // Separate the layers in sequence, then hold their registered positions.
    for (let i=0;i<3;i++) {
      const unfold=intro ? smooth(ramp((time-.12*i)/1.02)) : 1;
      heights[i]=210+(i-1)*mix(59,117,unfold)-emphasis[i]*5;
    }
    for(let i=2;i>=0;i--){
      if(i<2) bridge(heights[i+1], heights[i],i);
      plate(i,heights[i],emphasis[i]);
    }
  }

  function wake() {
    if (!frame && visible && !suspended && !document.hidden && running()) {
      frame=requestAnimationFrame(tick);
    }
  }
  function tick(now) {
    frame=0;
    if(!visible || suspended || document.hidden || !running()) return;
    if(last && now-last<1000/30-1) return wake();
    const step=last?Math.min(.09,(now-last)/1000):1/60;
    time+=step; pulse+=step; last=now;
    if(time>=1.3) intro=false;
    const ease=1-Math.exp(-step*11);
    drift=mix(drift,horizontal,ease);
    tilt=mix(tilt,vertical,ease);
    let moving=intro || pulse<1.25 || Math.abs(drift-horizontal)+Math.abs(tilt-vertical)>.005;
    for (let i=0;i<3;i++) {
      const target=Number(active===i);
      emphasis[i]=mix(emphasis[i],target,ease);
      if(Math.abs(emphasis[i]-target)<.002) emphasis[i]=target;
      else moving=true;
    }
    if(!moving) {
      last=0;drift=horizontal;tilt=vertical;
    }
    draw();
    if(moving) wake();
  }
  function refresh() {
    cancelAnimationFrame(frame);
    frame=last=0;
    if (!running()) {
      horizontal=vertical=tilt=drift=0;intro=false;pulse=2;
      emphasis.fill(0);emphasis[active]=1;
    }
    if (!visible || suspended || document.hidden) return;
    draw();
    wake();
  }
  function fit() {
    const w=canvas.clientWidth;
    if(!w) return;
    const box = canvas.getBoundingClientRect();
    links = labels[0].getBoundingClientRect().left < box.right-2 ? null : labels.map(label => {
      const rect = label.getBoundingClientRect();
      return (rect.top + rect.height / 2 - box.top) * 420 / box.height;
    });
    scale=Math.min(2,Math.max(1.35,devicePixelRatio || 1))*w/360;
    canvas.width=Math.ceil(scale*360);canvas.height=Math.ceil(scale*420);
    draw();
  }
  function rotate(angle) {
    view=(angle%360+360)%360;intro=false;
    handle.setAttribute('aria-valuenow',Math.round(view));
    handle.setAttribute('aria-valuetext',Math.round(view)+' degrees');
    draw();
  }
  handle.addEventListener('keydown',e=>{
    const keys={ArrowRight:view+12,ArrowLeft:view-12,ArrowUp:view+12,ArrowDown:view-12,Home:0,End:359};
    if(!Object.hasOwn(keys,e.key)) return;
    e.preventDefault();rotate(keys[e.key]);
  });
  handle.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0) return;
    handle.setPointerCapture(e.pointerId);
    pointer={x:e.clientX,y:e.clientY,view,id:e.pointerId,drag:false};
  });
  handle.addEventListener('pointermove',e=>{
    if(!e.isPrimary) return;
    const rect=handle.getBoundingClientRect();
    if(pointer) {
      if(Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>5) pointer.drag=true;
      if(pointer.drag) rotate(pointer.view+(e.clientX-pointer.x)*300/rect.width);
    } else if(running() && e.pointerType!=='touch'){
      horizontal=28*((e.clientX-rect.x)/rect.width-.5);
      vertical=2*((e.clientY-rect.y)/rect.height-.5);
      wake();
    }
  });
  handle.addEventListener('pointerup',e=>{
    if(pointer && !pointer.drag && pointer.id===e.pointerId) {
      const rect=handle.getBoundingClientRect();
      const y=(e.clientY-rect.y)*420/rect.height;
      choose(heights.reduce((best,h,i)=>Math.abs(y-h)<Math.abs(y-heights[best]) ? i : best,0));
    }
    pointer=null;
  });
  handle.addEventListener('lostpointercapture',()=>{pointer=null;});
  handle.addEventListener('pointerleave',()=>{horizontal=vertical=0;wake();});
  function motionMode(){
    toggle.hidden=reduced;
    toggle.title=paused?'Play data flow':'Pause data flow';
    toggle.setAttribute('aria-label',toggle.title);
    toggle.querySelector('path').setAttribute('d',paused?'M7 5l11 7-11 7z':'M9 6v12m6-12v12');
    refresh();
  }
  toggle.addEventListener('click',()=>{paused=!paused;if(!paused)pulse=0;motionMode();});
  motion.addEventListener('change',event => { reduced=event.matches;motionMode(); });
  document.addEventListener('visibilitychange',refresh);
  const theme = () => {
    dark = document.documentElement.dataset.theme === 'dark';
    tones[0] = dark ? iceCompany : company;
    draw();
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
      active=i;pulse=0;
      if(running()) wake();
      else refresh();
    },
    reset(){horizontal=vertical=tilt=drift=0;rotate(36);},
    suspend(value){suspended=value;refresh();}
  };
};
