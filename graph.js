/* Shared measurement, orthogonal connectors and full-window inspection. */
(function () {
  'use strict';
  const ns = 'http://www.w3.org/2000/svg';

  function element(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  function button(label, action, title) {
    const b = element('button', 'gr-btn', label);
    b.type = 'button';
    if (title) { b.title = title; b.setAttribute('aria-label', title); }
    if (action) b.addEventListener('click', action);
    return b;
  }

  // All consumers measure the rendered container, including when a closed tab opens.
  function observe(root, layout, items = []) {
    let frame = 0;
    function schedule() {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (root.clientWidth) layout(root.clientWidth);
      });
    }
    if (window.ResizeObserver) {
      const observer = new ResizeObserver(schedule);
      observer.observe(root);
      for (const item of items) observer.observe(item);
    }
    window.addEventListener('resize', schedule, { passive: true });
    document.fonts?.ready.then(schedule);
    document.fonts?.addEventListener('loadingdone', schedule);
    document.addEventListener('ck:themechange', schedule);
    schedule();
    return schedule;
  }

  function expand(root, title, onResize) {
    const launch = button('Full screen', () => {
      const marker = document.createComment('diagram');
      const dialog = element('dialog', 'gr-dialog');
      const heading = element('div', 'gr-bar gr-heading');
      const close = button('Close', () => dialog.close());
      dialog.setAttribute('aria-label', title);
      heading.append(element('strong', '', title), close);
      root.before(marker, dialog);
      dialog.append(heading, root);
      dialog.addEventListener('close', () => {
        marker.replaceWith(root);
        dialog.remove();
        launch.hidden = false;
        launch.focus({ preventScroll: true });
        onResize?.();
      }, { once: true });
      launch.hidden = true;
      dialog.showModal();
      close.focus();
      onResize?.();
    });
    return launch;
  }

  // Convert to local CSS pixels. Each rect represents the border, not the center.
  function boxes(host, elements) {
    const origin = host.getBoundingClientRect();
    const result = new Map();
    for (const el of elements) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const l = r.left - origin.left, t = r.top - origin.top;
      result.set(el, { l, t, r: l + r.width, b: t + r.height, x: l + r.width / 2, y: t + r.height / 2 });
    }
    return result;
  }

  function clear(points, rects, from, to) {
    for (const box of rects) {
      if (box === from || box === to) continue;
      for (let i = 1; i < points.length; i++) {
        const [x, y] = points[i - 1], [u, v] = points[i];
        if (Math.max(x,u) > box.l - 3 && Math.min(x,u) < box.r + 3 &&
            Math.max(y,v) > box.t - 3 && Math.min(y,v) < box.b + 3) return false;
      }
    }
    return true;
  }

  // Adjacent rows use their shared gap. Return paths use the reserved outer gutter.
  // For a left-to-right lane map the same calculation runs on transposed axes.
  function route(rectangles, links, extent, across = false) {
    const boxes = new Map();
    rectangles.forEach((b, el) => boxes.set(el, across ?
      { l:b.t, t:b.l, r:b.b, b:b.r, x:b.y, y:b.x } : b));
    const all = [...boxes.values()];
    const used = [], gutters = [];
    return links.map(([source, target]) => {
      const a = boxes.get(source), b = boxes.get(target);
      if (!a || !b) return '';
      const start = a.b, end = b.t;
      let points;
      if (end > start + 6) {
        const lo = start + 5, hi = end - 5;
        const lanes = [0.5, 0.25, 0.75, 0, 1].map(t => lo + (hi - lo) * t);
        const left = Math.min(a.x, b.x), right = Math.max(a.x, b.x);
        const free = y => !used.some(k => Math.abs(k.y - y) < 3 && k.r > left && k.l < right);
        for (const y of [...lanes.filter(free), ...lanes]) {
          const candidate = [[a.x,start], [a.x,y], [b.x,y], [b.x,end]];
          if (clear(candidate, all, a, b)) {
            points = candidate;
            used.push({ l:left, r:right, y });
            break;
          }
        }
      }
      if (!points) {
        // Skip occupied rows entirely. A direction reversal uses the opposite ports.
        const forward = b.y > a.y;
        const y1 = forward ? a.b : a.t, y2 = forward ? b.t : b.b;
        const offset = forward ? 1 : -1;
        const low = Math.min(y1,y2), high = Math.max(y1,y2);
        const load = x => gutters.filter(g => Math.abs(g.x-x) < 4 && g.high > low && g.low < high).length;
        const channels = [extent - 7, 7, extent - 13, 13].sort((u,v) => load(u) - load(v));
        for (const x of channels) {
          const p = [[a.x,y1],[a.x,y1+offset*7],[x,y1+offset*7],[x,y2-offset*7],[b.x,y2-offset*7],[b.x,y2]];
          if (clear(p, all, a, b)) { points = p; gutters.push({ x, low, high }); break; }
        }
      }
      if (!points) return '';
      return points.map(([x,y],i) => (i ? 'L' : 'M') + (across ? y : x).toFixed(1) + ' ' + (across ? x : y).toFixed(1)).join(' ');
    });
  }

  function svg(tag, cls) {
    const el = document.createElementNS(ns, tag);
    if (cls) el.setAttribute('class', cls);
    el.setAttribute('aria-hidden', 'true');
    return el;
  }

  window.GraphUI = { element, button, observe, expand, boxes, route, svg };
})();
