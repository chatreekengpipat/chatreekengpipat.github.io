// The two site areas have distinct quiz and glossary models.
const names = {
  'fi-tax-consultant-scope': 'Oil pumpjack',
  'muvmi': 'Regenerative brake',
  'project1': 'Warehouse retrieval',
  'project2': 'Pricing slide rule',
  'project3': 'Loyalty card reader',
  'project4': 'STEM portfolio',
  'project5': 'Assembly lift',
  'senior-project': 'LiDAR scanner',

  'ba-glossary': 'Reference binders',
  'business-architecture': 'Structural model',
  'business-process-map': 'Conveyor',
  'capability-map': 'Capability blocks',
  'colophon': 'Keyboard',
  'cv': 'ID badge',
  'data-migration-cutover': 'Migration links',
  'functional-specification': 'Drafting table',
  'information-map': 'Binary tree',
  'integration-architecture': 'Network connector',
  'knowledge-data': 'Memory module',
  'knowledge-hub': 'Router',
  'operating-model': 'Gear train',
  'organization-map': 'Organization chart',
  'ricefw-register': 'Server rack',
  'sap-design': 'Code editor',
  'traceability': 'Version graph',
  'value-streams': 'Water turbine',

  'lesson-ap-ar-invoices': 'Invoice trays',
  'lesson-essential-tables': 'Table browser',
  'lesson-fi-landscape': 'Mainboard',
  'lesson-payments-clearing': 'Clearing reader',
  'lesson-segment-derivation': 'Signal routing',
  'lesson-tax-foundations': 'Tax code blocks',
  'lesson-tax-process-map': 'Rail switch',
  'lesson-three-currencies': 'Currency counters',
  'lesson-validate-tax-posting': 'Digital calipers',
  'lesson-vat-engine': 'VAT belt drive',
  'fi-document-simulator': 'Posting tablet',
  'fico-config-simulator': 'Configuration mixer',
  'finance-functional-module': 'Module chassis',
  'glossary': 'Index drawer',
  'metrics': 'Multimeter',
  'oman-vat-report-case-study': 'Inspection microscope',
  'quiz': 'Answer pad',
  'sap-expert-track': 'Survey instrument',
  'sap-tax-machine': 'Tax engine',

  'lab/blueprint': 'Blueprint plotter',
  'lab/decisions': 'Contact switch',
  'lab/delivery-fut': 'Test probes',
  'lab/doc-verification': 'Document scanner',
  'lab/enh1-rd-text-files': 'Tape reader',
  'lab/frm1-wht-attachment': 'Attachment printer',
  'lab/frm2-mm-wht-certificate': 'Certificate press',
  'lab/glossary': 'Index carousel',
  'lab/indirect-tax': 'Valve manifold',
  'lab/kut': 'Projector',
  'lab/model-lab': 'CNC mill',
  'lab/overview': 'Telescope',
  'lab/quiz': 'Quiz buzzer',
  'lab/rel-current-tax-intl': 'Satellite link',
  'lab/rel-current-tax-th': 'Counting frame',
  'lab/rel-loss-carryforward': 'Transfer reels',
  'lab/rpt1-fut-evidence': 'Evidence camera',
  'lab/rpt1-wht-vat-recon': 'Comparator',
  'lab/rpt2-oman-vat': 'Venture tanks',
  'lab/se16n': 'Disk drive',
  'lab/sit': 'Oscilloscope',
  'lab/statutory': 'Filing calendar',
  'lab/tables-qa': 'Reference cards',
  'lab/wht-engine-xray': 'X-ray scanner',
  'lab/wht': 'Turbine',
  'lab/wricef-portfolio': 'WRICEF modules'
};

const degree = Math.PI / 180;
const clamp = (v, min, max) => Math.max(min, Math.min(v, max));
const icon = path => '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+path+'"/></svg>';

// The larger canvas and its depth buffer exist only for the life of the dialog.
export async function openModel(renderer, model, key) {
  const dialog = document.createElement('dialog');
  dialog.className = 'ck-model-view';
  dialog.setAttribute('aria-labelledby', 'ck-model-name');
  dialog.innerHTML = `
    <div class="ck-model-head">
      <div><small>3D model</small><strong id="ck-model-name"></strong></div>
      <button type="button" aria-label="Close model" data-close>${icon('M6 6l12 12M6 18L18 6')}</button>
    </div>
    <div class="ck-model-stage">
      <canvas width="480" height="480" tabindex="0" role="group" aria-describedby="ck-model-hint"></canvas>
      <span id="ck-model-hint">Drag to rotate or use the arrow keys</span>
    </div>
    <div class="ck-model-presets" role="group" aria-label="Camera view">
      <button type="button">Front</button>
      <button type="button">Angle</button>
      <button type="button">Top</button>
      <button type="button" data-reset aria-label="Reset model and camera" title="Reset model and camera">${icon('M4 4v6h6M4 10a8 8 0 1 1 .7 6')}</button>
    </div>
    <div class="ck-model-playback">
      <button type="button" data-play></button>
      <label>Mechanism <span aria-hidden="true"></span>
        <input type="range" min="0" max="100" step="1" value="0">
      </label>
    </div>`;
  const find = selector => dialog.querySelector(selector);
  find('strong').textContent = names[key] || 'Instrument';
  const canvas = find('canvas'), draw = renderer(canvas, model);
  const play = find('[data-play]'), slider = find('input'), value = find('label span');
  const presets = [...dialog.querySelectorAll('.ck-model-presets button:not([data-reset])')];
  const views = [[0,0], [22,25], [0,90]];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let yaw = 22, pitch = 25, position = 0, drag, frame = 0;
  let running = false, previous = 0, phase = 0, burst = false, settle = 0;

  // Arrow keys and the slider arrive in bursts: draw those frames small,
  // then the full frame once the input rests.
  function nudge() {
    burst = true;
    clearTimeout(settle);
    settle = setTimeout(() => { burst = false; schedule(); },170);
  }
  function pose(x,y) {
    yaw = ((x % 360) + 360) % 360;
    pitch = clamp(y,-90,90);
    presets.forEach((button,i) => button.setAttribute('aria-pressed',
      String(yaw === views[i][0] && pitch === views[i][1])));
    canvas.setAttribute('aria-label','Rotation ' + Math.round(yaw) + '°, elevation ' + Math.round(pitch) + '°');
    schedule();
  }
  function playback(on) {
    running = on;
    previous = 0;
    play.innerHTML = on ? icon('M8 5v14M16 5v14')+'Pause' : icon('M6 4l13 8-13 8z')+'Play';
    schedule();
  }
  function schedule() {
    if (!frame && dialog.open && !document.hidden) frame = requestAnimationFrame(render);
  }
  function render(now) {
    frame = 0;
    if (!dialog.open || document.hidden) return;
    if (running) {
      if (previous && now - previous < 30) return schedule();
      if (previous) phase += Math.min(now - previous, 80) * Math.PI/2200;
      previous = now;
      position = .5-.5*Math.cos(phase);
      // An explicit Play in reduced motion runs one cycle, then settles.
      if (reduce.matches && phase >= Math.PI*2) {
        position = phase = 0;
        playback(false);
      }
    }
    const percent = Math.round(position*100);
    if (+slider.value !== percent) slider.value = percent;
    value.textContent = percent+'%';
    slider.setAttribute('aria-valuetext',value.textContent);
    const moving = running || drag || burst;
    /* The renderer antialiases on its own, so the settled frame only has to
       match the device pixels. A moving frame stays within one display frame. */
    const width = canvas.clientWidth, ratio = Math.min(2,window.devicePixelRatio || 1);
    const res = moving ? Math.min(360,Math.ceil(width*ratio)) : Math.min(720,Math.ceil(width*Math.max(1.5,ratio)));
    if (res) draw(res,yaw*degree,pitch*degree,position);
    if (running) schedule();
  }

  presets.forEach((button,i) => button.onclick = () => pose(...views[i]));
  find('[data-reset]').onclick = () => {
    playback(false);
    position = phase = 0;
    pose(...views[1]);
  };
  play.onclick = () => playback(!running);
  slider.oninput = () => {
    if (running) playback(false);
    position = +slider.value/100;
    phase = Math.acos(1-2*position);
    nudge();
    schedule();
  };
  canvas.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    drag = { id:event.pointerId, x:event.clientX, y:event.clientY, yaw, pitch, ratio:180/canvas.clientWidth };
  };
  canvas.onpointermove = event => {
    if (drag && drag.id === event.pointerId) {
      pose(drag.yaw - (event.clientX - drag.x)*drag.ratio, drag.pitch + (event.clientY - drag.y)*drag.ratio);
    }
  };
  canvas.onlostpointercapture = () => { drag = null; schedule(); };
  canvas.onkeydown = e => {
    const delta = {ArrowLeft:[10,0],ArrowRight:[-10,0],ArrowUp:[0,10],ArrowDown:[0,-10]}[e.key];
    if (!delta) return;
    e.preventDefault();
    if (e.repeat) nudge();
    pose(yaw+delta[0],pitch+delta[1]);
  };
  find('[data-close]').onclick = () => dialog.close();
  // Do not leak arrows or Enter to an underlying lesson or quiz.
  dialog.onkeydown = e => e.stopPropagation();
  let backdrop = false;
  const outside = e => {
    const b = dialog.getBoundingClientRect();
    return e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom;
  };
  dialog.onpointerdown = e => { backdrop = outside(e); };
  dialog.onclick = e => { if (backdrop && e.target === dialog && outside(e)) dialog.close(); };

  const stop = () => playback(false);
  const resize = window.ResizeObserver ? new ResizeObserver(schedule) : null;
  document.body.append(dialog);
  try {
    dialog.showModal();
    canvas.focus({preventScroll:true});
    resize?.observe(canvas);
    document.addEventListener('visibilitychange',stop);
    reduce.addEventListener?.('change',stop);
    pose(...views[1]);
    playback(false);
    await new Promise(resolve => dialog.addEventListener('close',resolve,{once:true}));
  } finally {
    cancelAnimationFrame(frame);
    clearTimeout(settle);
    document.removeEventListener('visibilitychange',stop);
    reduce.removeEventListener?.('change',stop);
    resize?.disconnect();
    dialog.remove();
  }
}
