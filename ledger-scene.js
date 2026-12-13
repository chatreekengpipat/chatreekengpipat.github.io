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
  let time = 0, intro = true, pulse = 0, frame = 0, last = 0;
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
  function deck(size,cut,height,depth,top,side,shine) {
    const verts=rim(size,cut).map(p=>point(p,height));
    for(let j=0;j<8;j++){
      const [x,y]=verts[j], [u,v]=verts[(j+1)%8];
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
      for(let k=0;k<4;k++) {
        ctx.rotate(tau/4);
        path([[136,0],[172,0]],null,'#5e93ba99',1.2);
        dot(164,0,3,'#6cafff');
      }
    });
  }
  function circuit(tone,id) {
    const {edge,spark,ice,base}=tone;
    plane(9,()=>{
      const a = rim(104,14);
      path([...a,a[0]],null,spark,1.25);
      glow(0,0,116,edge,.8);
      for(let k=0;k<4;k++){
        ctx.rotate(tau/4);
        // Fan out four banks of plated contacts from the central die.
        for(let p=-6;p<=6;p++){
          const x=p*8, end=p*12;
          const y=55+Math.abs(p)*1.85;
          const stop=91-Math.abs(p%3)*5;
          const trace=[[x,48],[x,y],[end,y+Math.abs(end-x)*.65],[end,stop]];
          path(trace,null,base,3.8);
          path(trace,null,p%2?edge:ice,1.35);
          dot(end,stop,2.6,base);dot(end,stop,1.7,ice);
          ctx.fillStyle=p%2?'#d8dfe8':'#c1a66e';
          ctx.fillRect(end-3,96,6,5);
          if(p%3===0) {
            const a=(time*.58+k*.42+p*.29+id*.25+3)%1*3, b=Math.floor(a);
            const px=mix(trace[b][0],trace[b+1][0],a-b),py=mix(trace[b][1],trace[b+1][1],a-b);
            glow(px,py,9,spark,.82);dot(px,py,2,'#fff');
          }
        }
        for(let i=0;i<3;i++){
          ctx.fillStyle='#071d37'; ctx.fillRect(65+i*9,60,6,13);
          ctx.fillStyle='#c1d1df';ctx.fillRect(65+i*9,60,6,2);ctx.fillRect(65+i*9,71,6,2);
        }
        dot(86,86,7,'#071328');dot(86,86,5,'#9ab7d6');dot(86,86,3,'#1d2d48');
        path([[84,86],[88,86]],null,'#d9eeff',1.2);
      }
      const sheet = gradient(-70,-60,80,80,'#ffffff00','#e7fcff22','#ffffff00','#d7ffff33','#ffffff00');
      path(a,sheet);
    });
  }
  function chip(tone,id) {
    const {ice,edge,base,dim,spark}=tone;
    deck(50,7,16,8,'#102136',null,'#b2c9e1');
    deck(46,8,22,6,gradient(112,centerY,222,centerY,dim,edge,base),dim,spark);
    deck(43,6,26,4,gradient(121,centerY-42,201,centerY,base,dim,base),'#0e2540',ice);
    plane(27,()=>{
      const outline=rim(39,5);
      path([...outline,outline[0]],null,spark,1.6);
      ctx.rotate(-(Math.atan2(sz,sx))+.08);
      glow(0,0,48,spark,.7);
      ctx.fillStyle='#fff';ctx.font='bold 54px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(id===0?'฿':'$',0,2);
    });
  }
  function plate(id, y, focus) {
    centerY=y;
    const t=tones[id];
    const {ice,spark,edge,base,dim}=t;
    const flash= Math.max(0,1-pulse/1.1)*focus;
    const fill=gradient(28,y-45,315,y+47,dark?'#121619':'#142c50',base,dim,dark?'#0a1012':'#0e2940',base);
    plane(-20,()=>glow(0,0,159,edge,.46+focus*.38));
    deck(105,14,-12,9,'#0a172a','#081933','#547297');
    deck(109,14,-9,5,'#173050',null,'#b0c8eb');
    deck(108,13,-3,6,dim,gradient(20,y,320,y,dim,spark,edge,ice,edge),spark);
    deck(112,15,2,6,'#324661',null,'#a7c3de');
    deck(110,14,8,6,fill,gradient(30,y,315,y,base,edge,dim,base,dim),ice);
    circuit(t,id);
    chip(t,id);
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
      path([[x,y1],[x2,y2]],null,spark+'55',5+focus*2);
      path([[x,y1],[x2,y2]],null,ice,1+focus*.85);
      if(x-x2<25) continue;
      const u=(time*.3+j*.36+id*.12)%1;
      const px=mix(x2,x,u),py=mix(y2,y1,u);
      glow(px,py,13+12*focus,spark,.9);dot(px,py,1.65,'white');
    }
    if(flash>0) plane(28,()=>ring(55+(1-flash)*103,ice+Math.floor(210*flash).toString(16).padStart(2,'0'),2.4));
    if (!links) return;
    const end=verts.reduce((a,b)=>a[0]>b[0]?a:b);
    const target=links[id];
    const connector=[end,[end[0]+8,end[1]],[335,target],[360,target]];
    path(connector,null,edge,1.3);
    dot(...end,4,dim);dot(...end,2.3,ice);
    const position=(time*.7+id*.25)%1*3, j=Math.floor(position);
    const x=mix(connector[j][0],connector[j+1][0],position-j);
    const yy=mix(connector[j][1],connector[j+1][1],position-j);
    glow(x,yy,9,edge);dot(x,yy,1.8,ice);
  }
  function bridge(y, upper, id) {
    const {edge,spark,ice}=tones[id];
    const beam=gradient(0,y,0,upper,edge+'33',edge+'99',edge+'11');
    ctx.fillStyle=beam;ctx.fillRect(146,upper,54,y-upper);
    for(let i=0;i<9;i++){
      const x=173+Math.cos(time*.7+i*tau/9)*26;
      path([[x,y],[x,upper]],null,spark+'66',1.1);
      const h=mix(y,upper,(time*.6+id*.6+i*.31)%1);
      path([[x,h],[x,h+6]],null,ice,1.7);
    }
  }
  function draw() {
    if(!scale) return;
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.clearRect(0,0,361,421);
    const start = intro ? Math.max(0,1-time/1.95)**3 : 0;
    const angle = (view - start*95 + drift + (reduced?0:Math.sin(time*.48)*6))*rad;
    sx=Math.cos(angle); sz=Math.sin(angle);rise=.354+tilt*.032;
    ctx.lineJoin='round';
    ground();
    const gap=117-start*55;
    const heights=tones.map((_,i)=>209+(i-1)*gap+Math.sin(time*1.25+i)*2.1-(active===i ? 4:0));
    for(let i=2;i>=0;i--){
      if(i<2) bridge(heights[i+1]-25, heights[i],i);
      plate(i,heights[i],i===active?1:0);
    }
  }

  function tick(now) {
    frame=0;
    if(!visible || suspended || document.hidden || !running()) return;
    if(!last || now-last>=1000/30-1) {
      const step=last?Math.min(.09,(now-last)/1000):0;
      time+=step; pulse+=step;last=now;
      drift=mix(drift,horizontal,.14);tilt=mix(tilt,vertical,.14);
      draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    frame=last=0;
    if (reduced) {
      horizontal=vertical=tilt=drift=0;intro=false;pulse=2;
    }
    if (!visible || suspended || document.hidden) return;
    draw();
    if(running()) frame=requestAnimationFrame(tick);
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
    }
  });
  handle.addEventListener('pointerup',e=>{
    if(pointer && !pointer.drag && pointer.id===e.pointerId) {
      const rect=handle.getBoundingClientRect();
      choose(Math.max(0,Math.min(2,Math.round(((e.clientY-rect.y)*420/rect.height-210)/117)+1)));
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
    select(i){active=i;pulse=running()?0:2;draw();},
    reset(){horizontal=vertical=0;rotate(36);},
    suspend(value){suspended=value;refresh();}
  };
};
