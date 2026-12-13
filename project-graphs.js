/* Preserve the authored SVG as the source for every label. Indices refer to
   its <text> elements. A row is a set of peers, never an implied sequence.
   Each link explicitly names its endpoints and optional condition. */
(function () {
  'use strict';
  if (!window.GraphUI) return;
  const { element, button, expand, observe, boxes, route, svg } = window.GraphUI;
  const chain = ids => ids.slice(1).map((id,i) => [ids[i],id]);
  const charts = {
    purchase: {
      count: 16, rows: [[0],[1],[3],[7,9],[11],[13],[15]],
      fields: {1:[2],3:[4],7:[8],9:[10],11:[12],13:[14]},
      links: [[0,1],[1,3],[3,7,5],[3,9,6],[7,11],[9,11],[11,13],[13,15]]
    },
    bom: {
      count: 14, rows: [[0],[4,6],[9]], fields: {0:[1],4:[5],6:[7],9:[10]},
      links: [[0,4,2],[0,6,3],[4,9,8]], note: [11,12,13]
    },
    pricing: {
      count: 36, rows: [[0,4,7],[9,13],[17],[21],[23]],
      fields: {0:[1,2,3],4:[5,6],7:[8],9:[10,11,12],13:[14,15,16],17:[18,19,20],21:[22],23:[24]},
      links: [[0,9,[25,26]],[4,9,[27,28]],[7,13,[29,30]],[9,17,[31,32]],[17,21,[33,34]],[21,23,35]]
    },
    dunning: {
      count: 22, rows: [[0],[1],[4,6],[9],[12,15],[19]],
      fields: {1:[2],6:[7,8],9:[10],12:[13,14],15:[16],19:[20,21]},
      links: [[0,1],[1,4,3],[1,6,5],[6,9],[9,12,11],[9,15,17],[15,19,18],[15,4,3]]
    },
    defect: {
      count: 16, rows: [[3],[4],[5],[6],[7],[8],[10],[11],[13,15]],
      roles: {3:0,4:0,5:0,6:0,7:1,8:1,10:2,11:2,13:2,15:2},
      links: [...chain([3,4,5,6,7,8]),[8,10,9],[10,11],[11,13,12],[11,15,14],[15,3]]
    },
    billing: {
      count: 18, rows: [[0],[1],[3],[5,15],[8,10,12,14]],
      fields: {1:[2],3:[4],5:[6],15:[16]},
      links: [[0,1],[1,3],[3,15,17],[3,5],[5,8,7],[5,10,9],[5,12,11],[5,14,13]]
    },
    procurement: {
      count: 30, rows: Array.from({length:12},(_,i) => [6+2*i]),
      fields: Object.fromEntries(Array.from({length:12},(_,i) => [6+2*i,[7+2*i]])),
      roles: {6:0,8:0,10:0,12:0,14:2,16:2,18:2,20:2,22:4,24:4,26:4,28:4},
      links: chain([6,8,10,12,14,16,18,20,22,24,26,28]), note: [0,1,2,3,4,5]
    },
    learning: {
      count: 26, rows: [[0],[3],[8],[11],[17],[22]],
      fields: {0:[1],3:[4,5,6],8:[9],11:[12,13,14],17:[18,19,20],22:[23]},
      links: [[0,3,2],[3,8,7],[8,0,10],[8,11,15],[11,17,16],[17,3,21],[3,22],[17,22]],
      note: [24,25]
    }
  };

  function mount(source, model, index) {
    const text = [...source.querySelectorAll('text')].map(t => t.textContent.trim());
    // If the source was edited, leave its existing labels and links intact.
    if (!model || text.length !== model.count) return;
    const title = source.parentElement.querySelector('.diagram-title')?.textContent.trim() || 'Diagram';
    const root = element('div', 'gr-project');
    const controls = element('div', 'gr-bar');
    const map = element('div', 'gr-map');
    const list = element('ol', 'gr-reading');
    const original = element('div', 'gr-original');
    const graphic = svg('svg','gr-lines');
    const marker = svg('marker');
    const tip = svg('path');
    const name = 'project-arrow-' + index;
    marker.id = name;
    for (const [key,value] of Object.entries({viewBox:'0 0 8 8',refX:8,refY:4,markerWidth:6,markerHeight:6,orient:'auto'})) marker.setAttribute(key,value);
    tip.setAttribute('d','M0 0L8 4L0 8Z');
    tip.setAttribute('fill','context-stroke');
    marker.append(tip);
    graphic.append(marker);
    map.append(graphic);
    const states = new Map();
    const edges = model.links.map(([a,b,k]) => {
      const line = svg('path','gr-wire');
      const caption = Array.isArray(k) ? k.map(i => text[i]).join(' : ') : text[k] || '';
      const dashed = caption === 'parallel' || caption === 'derived';
      if (!dashed) line.setAttribute('marker-end','url(#' + name + ')');
      else line.classList.add('gr-dashed');
      graphic.append(line);
      return {a,b,line,caption,dashed};
    });
    const summary = element('div','gr-status');
    summary.setAttribute('role','status');
    root.setAttribute('role','group');
    root.setAttribute('aria-label',title);
    original.tabIndex = 0;
    original.setAttribute('role','region');
    original.setAttribute('aria-label',title + ' · original drawing');
    let active = null, mode = 0;
    const pathWords = edge => edge.caption ? edge.caption + ' · ' : '';
    const fields = id => (model.fields?.[id] || []).map(i => text[i]);
    const label = id => fields(id)[0]?.endsWith('?') ?
      text[id] + ' ' + fields(id)[0] : text[id];

    model.rows.forEach(group => {
      const level = element('div', 'gr-level');
      group.forEach(id => {
        const incoming = edges.filter(e => e.b === id);
        const outgoing = edges.filter(e => e.a === id);
        const role = text[model.roles?.[id]];
        const entry = element('li');
        const node = button('', () => select(active === id ? null : id));
        node.classList.add('gr-node');
        node.dataset.key = id;
        const badges = [...new Set(incoming.map(e => e.caption).filter(Boolean))];
        if (role) badges.unshift(role);
        if (badges.length) node.append(element('small','gr-badge',badges.join(' · ')));
        node.append(element('strong','',text[id]));
        entry.append(element('strong','',text[id]));
        if (role) entry.append(element('span','gr-badge',role));
        fields(id).forEach(value => {
          node.append(element('span','',value));
          entry.append(element('span','',value));
        });
        const connections = element('span','gr-destinations');
        connections.hidden = true;
        outgoing.forEach(edge => {
          const wording = (edge.dashed ? '' : '→ ') + pathWords(edge) + label(edge.b);
          connections.append(element('span','', wording));
          entry.append(element('span','gr-reading-edge',wording));
        });
        if (!outgoing.length) incoming.forEach(edge => {
          connections.append(element('span','', (edge.dashed ? '' : '← ') + pathWords(edge) + label(edge.a)));
        });
        node.append(connections);
        level.append(node);
        list.append(entry);
        states.set(id,{node,entry,connections});
      });
      level.style.setProperty('--gr-peers',group.length);
      map.append(level);
    });

    function select(id) {
      active = id;
      const near = new Set();
      for (const e of edges) {
        const on = e.a === id || e.b === id;
        if (on) near.add(e.a === id ? e.b : e.a);
        if (on) graphic.append(e.line);
        e.line.classList.toggle('is-current',on);
      }
      states.forEach(({node,entry,connections},key) => {
        node.setAttribute('aria-expanded',String(key === id));
        node.classList.toggle('is-near',near.has(key));
        entry.classList.toggle('is-near',near.has(key));
        connections.hidden = key !== id;
      });
      summary.textContent = id == null ? states.size + ' nodes · ' + edges.length + ' connections' :
        label(id) + ' · ' + near.size + (near.size === 1 ? ' direct connection' : ' direct connections');
      schedule();
    }

    function layout(width) {
      if (mode !== 0) return;
      const rem = parseFloat(getComputedStyle(root).fontSize) || 16;
      map.querySelectorAll('.gr-level').forEach(level => {
        level.classList.toggle('is-stacked', width - 42 < level.childElementCount * Math.max(160,rem*11));
      });
      const rects = boxes(map,[...states.values()].map(s => s.node));
      const routes = route(rects,edges.map(e => [states.get(e.a).node,states.get(e.b).node]),map.clientWidth);
      edges.forEach((edge,i) => edge.line.setAttribute('d',routes[i]));
    }

    // The reference drawing stays at a readable scale inside a local scroller.
    // Standard touch panning works inline. The dialog captures pinch locally.
    const natural = source.viewBox.baseVal.width;
    let zoom = 1.5;
    const zoomBar = element('div','gr-bar');
    const percent = element('span','gr-status');
    function setZoom(value) {
      zoom = Math.max(0.2,Math.min(5,value));
      source.style.width = natural * zoom + 'px';
      percent.textContent = Math.round(zoom * 100) + '%';
    }
    zoomBar.append(button('−',()=>setZoom(zoom / 1.25),'Zoom out'),
      button('Fit',()=>setZoom(original.clientWidth/natural)),
      button('+',()=>setZoom(zoom * 1.25),'Zoom in'),percent);
    const fingers = new Map();
    let last;
    function gesture() {
      const [a,b] = fingers.values();
      return { x:b?(a.x+b.x)/2:a.x, y:b?(a.y+b.y)/2:a.y, distance:b?Math.max(1, Math.hypot(a.x-b.x,a.y-b.y)):0 };
    }
    original.addEventListener('pointerdown',e => {
      if (!root.closest('dialog')) return;
      original.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId,e);
      last = gesture();
    });
    original.addEventListener('pointermove',e => {
      if (!fingers.has(e.pointerId)) return;
      fingers.set(e.pointerId,e);
      const now = gesture(), before = zoom, bounds = original.getBoundingClientRect();
      const x = original.scrollLeft + last.x - bounds.x, y = original.scrollTop + last.y - bounds.y;
      if (now.distance && last.distance) setZoom(zoom * now.distance/last.distance);
      original.scrollLeft = x*zoom/before - now.x + bounds.x;
      original.scrollTop = y*zoom/before - now.y + bounds.y;
      last = now;
    });
    original.addEventListener('lostpointercapture',e => {
      fingers.delete(e.pointerId);
      if (fingers.size) last = gesture();
    });

    const views = ['Map','List','Original'].map((name,i) => button(name,()=>choose(i)));
    function choose(i) {
      mode = i;
      views.forEach((b,j) => b.setAttribute('aria-pressed',String(i === j)));
      map.hidden = i !== 0;
      list.hidden = i !== 1;
      if (i === 2) setZoom(zoom);
      original.hidden = zoomBar.hidden = i !== 2;
      schedule();
    }
    controls.append(...views,button('Reset',()=>{
      select(null);
      setZoom(1.5);
      original.scrollTo(0,0);
      choose(0);
    }),expand(root,title));
    source.before(root);
    original.append(source);
    root.append(controls,summary,map,list,zoomBar,original);
    if (model.note) root.append(element('p','gr-note',model.note.map(i=>text[i]).join(' · ')));
    const schedule = observe(root,layout,[map,...[...states.values()].map(s=>s.node)]);
    select(null);
    choose(0);
  }
  document.querySelectorAll('.diagram-svg[data-diagram]').forEach((source,i)=>mount(source,charts[source.dataset.diagram],i));
})();
