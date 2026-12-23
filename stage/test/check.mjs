#!/usr/bin/env node
/* Scenario Stage · validator. No dependencies.
     node stage/test/check.mjs                 every scene, world, kit and page mount
     node stage/test/check.mjs <key> [<key>]   only these scenes, their pages and the worlds they use
     --warn                                    also list the warnings (they never fail the run)
   It loads sap-geometry.js, sap3d.js and stage.js in a vm with a stub DOM, then every file in
   stage/worlds and stage/scenes. Nothing is drawn: parts, tokens, tracks and bespoke models are
   built against a stub view, which is how the acts, anchors, spans and the size of a scene are
   known. Exit code 1 and a list on failure; one line on success. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const STAGE = path.join(ROOT, 'stage');
const argv = process.argv.slice(2), only = argv.filter(a => !a.startsWith('-')), showWarn = argv.includes('--warn') || argv.includes('-w');
const rel = f => path.relative(ROOT, f).replace(/\\/g, '/');

const LANGS = ['abap', 'sql', 'config', 'posting', 'python', 'c', 'matlab', 'yaml', 'json', 'text'];
/* pages that show the owner's own projects carry 8 to 10 scenarios (SPEC 9.9); the others 4 to 6 */
const PROJECT = ['muvmi', 'project5', 'senior-project', 'project1', 'project2', 'project3', 'project4', 'sap-tax-machine', 'oman-vat-report-case-study', 'fi-tax-consultant-scope',
  'lab-wricef-portfolio', 'lab-rpt1-wht-vat-recon', 'lab-rpt2-oman-vat', 'lab-frm1-wht-attachment', 'lab-enh1-rd-text-files', 'lab-frm2-mm-wht-certificate'];
const BUDGET = { draws: 170, tris: 110000, part: 4000 };

/* ------------------------------------------------------------------ report */
const found = new Map();
let nErr = 0, nWarn = 0;
const note = (file, kind, text) => { if (!found.has(file)) found.set(file, []); const l = found.get(file); if (l.some(x => x[0] === kind && x[1] === text)) return; l.push([kind, text]); if (kind === 'error') nErr++; else nWarn++; };
const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
const len = s => { s = String(s); if (!seg) return [...s].length; let n = 0; for (const _ of seg.segment(s)) n++; return n; };
const isNum = x => typeof x === 'number' && Number.isFinite(x);
const isPt = (p, n) => !!p && p.length >= n && Array.prototype.slice.call(p, 0, n).every(isNum);
const q = s => '"' + s + '"';

/* ----------------------------------------------------------------- sandbox */
const noop = () => {};
const logs = [];
function sandbox() {
  const cl = { add: noop, remove: noop, toggle: noop, contains: () => false };
  const node = () => ({ style: {}, dataset: {}, classList: cl, setAttribute: noop, getAttribute: () => null, hasAttribute: () => false, appendChild: noop, append: noop, prepend: noop, remove: noop,
    addEventListener: noop, removeEventListener: noop, getContext: () => null, querySelector: () => null, querySelectorAll: () => [], insertBefore: noop, getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }) });
  const html = Object.assign(node(), { lang: 'en' });
  const document = { documentElement: html, currentScript: null, readyState: 'complete', hidden: false, scripts: [], head: node(), body: node(), fonts: null,
    querySelector: () => null, querySelectorAll: () => [], addEventListener: noop, removeEventListener: noop, createElement: node, createElementNS: node };
  const con = {};
  ['log', 'info', 'debug'].forEach(k => { con[k] = noop; });
  ['warn', 'error'].forEach(k => { con[k] = (...a) => logs.push({ file: current, text: a.map(x => x && x.message || String(x)).join(' ') }); });
  const win = { document, console: con, location: { href: 'http://localhost/stage/index.html', search: '', pathname: '/stage/index.html' }, navigator: { userAgent: 'node' },
    matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop, addListener: noop, removeListener: noop }),
    addEventListener: noop, removeEventListener: noop, requestAnimationFrame: () => 0, cancelAnimationFrame: noop, requestIdleCallback: () => 0,
    setTimeout: () => 0, clearTimeout: noop, setInterval: () => 0, clearInterval: noop, queueMicrotask: noop,
    performance: { now: () => 0 }, URL, URLSearchParams, devicePixelRatio: 1, innerWidth: 1280, innerHeight: 800,
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop }, MutationObserver: class { observe() {} disconnect() {} }, AbortController };
  win.window = win; win.self = win; win.globalThis = win; win.top = win;
  return vm.createContext(win);
}
let current = '', CK = null, want = [], nPages = 0;
const ctx = sandbox(), sizes = {};
function run(file, fatal) {
  current = rel(file);
  try { vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: file, timeout: 8000 }); return true; }
  catch (e) { note(current, 'error', (fatal ? '' : 'throws when it loads: ') + (e && e.message || e)); return false; }
}

if (!run(path.join(ROOT, 'sap-geometry.js'), true)) finish();
run(path.join(ROOT, 'sap3d.js'), true);
if (!run(path.join(STAGE, 'stage.js'), true) || !ctx.CKStage) { note('stage/stage.js', 'error', 'did not define window.CKStage'); finish(); }
CK = ctx.CKStage;
const G = ctx.SAPGeometry;
const S = ctx.SAP3D || { geo: G.geo, M: G.M, V: G.V, TAU: G.TAU, create: () => null, spring: () => ({ x: 0, v: 0, step: noop }), meshAngle: () => 0 };

/* who registered what */
const made = {};
['define', 'world', 'kit'].forEach(fn => { const f0 = CK[fn]; CK[fn] = (name, o) => { (made[current] || (made[current] = [])).push([fn, name]); f0(name, o); }; });
const ls = (dir, ext) => fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith(ext)).sort().map(f => path.join(dir, f)) : [];
const worldFiles = ls(path.join(STAGE, 'worlds'), '.js'), sceneFiles = ls(path.join(STAGE, 'scenes'), '.js');
worldFiles.forEach(f => {
  run(f);
  const nm = path.basename(f, '.js'), m = made[rel(f)] || [];
  if (!m.length) note(rel(f), 'warn', 'registers no world and no kit (a placeholder?)');
  else if (!m.some(x => (x[0] === 'world' || x[0] === 'kit') && x[1] === nm)) note(rel(f), 'error', 'must register a world or a kit named ' + q(nm) + ' (it registers ' + m.map(x => x[0] + ' ' + q(x[1])).join(', ') + ')');
});
sceneFiles.forEach(f => {
  run(f);
  const key = path.basename(f, '.js'), m = (made[rel(f)] || []).filter(x => x[0] === 'define');
  if (!m.some(x => x[1] === key)) note(rel(f), 'error', 'must call CKStage.define(' + q(key) + ', …): the key is the file name');
  m.filter(x => x[1] !== key).forEach(x => note(rel(f), 'error', 'defines ' + q(x[1]) + ', which is not its file name'));
});
logs.forEach(l => note(l.file, 'warn', 'console: ' + l.text.slice(0, 160)));
logs.length = 0;

/* ---------------------------------------------------------------- dry build
   A view that keeps what is added and draws nothing. */
function stubView() {
  const nodes = [], lineSets = [];
  const mk = (o, geo) => {
    o = o || {};
    const n = { pos: o.pos ? Array.from(o.pos) : [0, 0, 0], rot: o.rot ? Array.from(o.rot) : [0, 0, 0], scale: o.scale == null ? [1, 1, 1] : typeof o.scale === 'number' ? [o.scale, o.scale, o.scale] : Array.from(o.scale),
      parent: o.parent || null, color: o.color || 'steel', edge: o.edge === undefined ? 'edge' : o.edge, metal: o.metal, rough: o.rough, cast: o.cast !== false, alpha: o.alpha == null ? 1 : o.alpha,
      glow: 0, glowTo: 0, glowColor: o.glowColor || 'gold', dim: 0, dimTo: 0, visible: o.visible !== false, pick: !!o.pick, name: o.name || '', data: o.data || null, geo: geo || null,
      set(p) { Object.assign(n, p); return n; } };
    if (geo) n.gpu = { n: geo.tri ? geo.tri.length / 6 : 0, lo: [0, 0, 0], hi: [0, 0, 0] };
    nodes.push(n);
    return n;
  };
  const label = () => ({ el: { style: {}, classList: { add: noop, remove: noop, toggle: noop }, setAttribute: noop }, pos: [0, 0, 0], visible: true, remove: noop });
  return { nodes, lineSets, add: (g, o) => { if (!g || !g.tri) throw Error('view.add needs a geometry with tri'); return mk(o, g); }, group: o => mk(o, null),
    remove(n) { const i = nodes.indexOf(n); if (i >= 0) nodes.splice(i, 1); },
    lines(sg, o) { o = o || {}; const l = { color: o.color || 'edge', width: o.width || 1.2, alpha: o.alpha == null ? 1 : o.alpha, parent: o.parent || null, visible: true, n: sg ? sg.length / 6 : 0, dash: 0, update(s2) { l.n = s2 ? s2.length / 6 : 0; } }; lineSets.push(l); return l; },
    label, project: () => ({ x: 0, y: 0, behind: false }), setCamera: noop, orbit: noop, zoom: noop, kick: noop, frame: noop, on: noop, onFrame: noop, dispose: noop,
    cam: { yaw: .6, pitch: .5, dist: 12, target: [0, 0, 0] }, grid: { y: 0 }, reduce: false, shadows: true, canvas: { addEventListener: noop }, _visible: true };
}
const rand = seed => { let a = (seed | 0) % 2147483647 || 1; return () => ((a = a * 16807 % 2147483647) - 1) / 2147483646; };
const mkCtx = (view, root) => ({ view, S, geo: S.geo, root: root || view.group({}), theme: 'light', phone: false, rand });
const count = (view, from) => { let draws = 0, tris = 0; view.nodes.slice(from || 0).forEach(n => { if (n.geo) { draws++; tris += n.gpu.n / 3; } }); return { draws, tris: Math.round(tris) }; };
const attempt = fn => { try { return { v: fn() }; } catch (e) { return { err: e && e.message || String(e) }; } };

/* a part, built once per (definition, opt): what it offers */
const partCache = new Map();
function partInfo(P, opt) {
  const key = JSON.stringify(opt || {});
  if (!partCache.has(P)) partCache.set(P, {});
  const c = partCache.get(P);
  if (c[key]) return c[key];
  const view = stubView(), r = attempt(() => P.build(mkCtx(view), opt || {})), h = r.v || {}, out = { err: r.err || '', acts: {}, anchors: h.anchors || {}, idle: typeof h.idle === 'function', glow: typeof h.glow === 'function', bad: [] };
  if (!r.err && (!r.v || typeof r.v !== 'object')) out.err = 'build() returned nothing';
  Object.assign(out, count(view));
  for (const a in h.acts || {}) {
    const A = h.acts[a];
    out.acts[a] = A;
    if (!A || typeof A.run !== 'function') out.bad.push('act ' + q(a) + ' has no run(k)');
    else { if (!(A.dur > 0)) out.bad.push('act ' + q(a) + ' has no dur'); [0, .5, 1, 0].forEach(k => { const x = attempt(() => A.run(k)); if (x.err) out.bad.push('act ' + q(a) + ' run(' + k + ') throws: ' + x.err); }); }
  }
  if (out.idle) { const x = attempt(() => { h.idle(0); h.idle(1.3); }); if (x.err) out.bad.push('idle() throws: ' + x.err); }
  if (out.glow) { const x = attempt(() => { h.glow(1); h.glow(0); }); if (x.err) out.bad.push('glow() throws: ' + x.err); }
  return (c[key] = out);
}

/* ---------------------------------------------------------- worlds and kits */
const used = { worlds: new Set(), kits: new Set() };
function checkWorld(nm, W, isKit) {
  const file = 'stage/worlds/' + nm + '.js' + (fs.existsSync(path.join(STAGE, 'worlds', nm + '.js')) ? '' : ' (built in)');
  const E = t => note(file, 'error', t), Wn = t => note(file, 'warn', t);
  if (!W || typeof W !== 'object') { E('is not an object'); return; }
  if (!isKit && typeof W.bed !== 'function') E('a world needs bed(ctx, def)');
  if (!isKit && !Object.keys(W.parts || {}).length) E('a world needs parts');
  if (!isKit) { const b = attempt(() => W.bed(mkCtx(stubView()), { world: nm, levels: [], stations: [{ id: 'a', part: Object.keys(W.parts || {})[0], at: [-1.2, 0], label: 'a' }, { id: 'b', part: Object.keys(W.parts || {})[0], at: [1.2, 0], label: 'b' }], tracks: [], scenarios: [] })); if (b.err) Wn('bed() throws in the dry build: ' + b.err); else if (!b.v || !b.v.size) Wn('bed() should return { size: [w, d] }'); }
  for (const p in W.parts || {}) {
    const P = W.parts[p];
    if (!P || typeof P.build !== 'function') { E('part ' + q(p) + ' has no build(ctx, opt)'); continue; }
    if (!isPt(P.size, 3)) E('part ' + q(p) + ' has no size [w, h, d]');
    else if (P.size[0] > 1.601 || P.size[2] > 1.601 || P.size[1] > 2.201) Wn('part ' + q(p) + ' is larger than a station (1.6 x 1.6, 2.2 tall): ' + P.size.join(' x '));
    const I = partInfo(P, {});
    if (I.err) { Wn('part ' + q(p) + ' could not be built in the dry run (' + I.err + '): its acts are not checked'); continue; }
    ['in', 'out', 'top'].forEach(a => { if (!isPt(I.anchors[a], 3)) E('part ' + q(p) + ' has no anchor ' + q(a)); });
    if (!isPt(I.anchors.work, 3)) Wn('part ' + q(p) + ' has no anchor "work": the runtime uses the middle of in and out');
    if (!I.acts.rest) E('part ' + q(p) + ' has no act "rest"');
    I.bad.forEach(t => E('part ' + q(p) + ': ' + t));
    if (!I.idle) Wn('part ' + q(p) + ' has no idle(t): it stands still between steps');
    if (!I.glow) Wn('part ' + q(p) + ' has no glow(v)');
    if (I.tris > BUDGET.part) Wn('part ' + q(p) + ' has ' + I.tris + ' triangles (' + BUDGET.part + ' at most)');
  }
  for (const t in W.tokens || {}) {
    const T = W.tokens[t];
    if (!T || typeof T.build !== 'function') { E('token ' + q(t) + ' has no build(ctx, opt)'); continue; }
    const view = stubView(), r = attempt(() => T.build(mkCtx(view), {}));
    if (r.err) { Wn('token ' + q(t) + ' could not be built in the dry run: ' + r.err); continue; }
    if (!r.v || typeof r.v.set !== 'function') E('token ' + q(t) + ': build() must return { set(props) }');
    else { const x = attempt(() => { r.v.set({ step: 0, steps: 4, done: false }); r.v.set({ step: 3, steps: 4, done: true }); }); if (x.err) E('token ' + q(t) + ': set() throws: ' + x.err); }
  }
  for (const k in W.tracks || {}) {
    const K = W.tracks[k];
    if (!K || typeof K.build !== 'function') { E('track ' + q(k) + ' has no build'); continue; }
    const view = stubView(), a = [-1.2, .62, 0], b = [1.2, .62, 0];
    if (K.mover) {
      if (!isPt(K.span, 2) || !(K.span[0] < K.span[1])) { E('mover ' + q(k) + ' must declare span: [min, max]'); continue; }
      const d = Math.min(Math.max(2.4, K.span[0] + 1.4), K.span[1]) - 1.4, from = [-d / 2, .62, 0], to = [d / 2, .62, 0];
      const r = attempt(() => K.build(mkCtx(view), { from, to, via: [], index: 0, count: 1 }, {})), h = r.v;
      if (r.err) { Wn('mover ' + q(k) + ' could not be built in the dry run: ' + r.err); continue; }
      if (!h || typeof h.move !== 'function') { E('mover ' + q(k) + ': build() must return { dur, release, move(u) }'); continue; }
      if (!(h.dur > 0)) E('mover ' + q(k) + ' has no dur');
      if (!(h.release > 0 && h.release < 1)) E('mover ' + q(k) + ': release must be between 0 and 1');
      const near = (p, t) => isPt(p, 3) && Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2]) < .02;
      [0, .25, .5, .75, 1].forEach(u => { const x = attempt(() => h.move(u)); if (x.err) E('mover ' + q(k) + ' move(' + u + ') throws: ' + x.err); else if (!isPt(x.v, 3)) E('mover ' + q(k) + ' move(' + u + ') must return [x, y, z]'); else if (u === 0 && !near(x.v, from)) Wn('mover ' + q(k) + ': at u = 0 the product should rest on the from point'); else if (u === 1 && !near(x.v, to)) Wn('mover ' + q(k) + ': at u = 1 the product should rest on the to point'); });
      if (h.release > 0 && h.release < 1) { const x = attempt(() => h.move(h.release)); if (!x.err && !near(x.v, to)) Wn('mover ' + q(k) + ': at u = release the product should be on the to point'); }
    } else {
      const r = attempt(() => K.build(mkCtx(view), [a, b], { from: 'a', to: 'b' }));
      if (r.err) { Wn('track ' + q(k) + ' could not be built in the dry run: ' + r.err); continue; }
      if (!r.v || typeof r.v.tick !== 'function') Wn('track ' + q(k) + ': build() should return { tick(t) }');
      else { const x = attempt(() => { r.v.tick(0); r.v.tick(1.7); }); if (x.err) E('track ' + q(k) + ': tick() throws: ' + x.err); }
    }
  }
  for (const c in W.customs || {}) if (!W.customs[c] || typeof W.customs[c].build !== 'function') E('custom ' + q(c) + ' has no build(ctx, def)');
}

/* ------------------------------------------------------------------- scenes */
const listOf = def => [].concat(def.world || 'basic').map(String);
/* as the runtime, without its silent fall back to the built-in world */
function resolve(def, type, nm) {
  if (typeof nm !== 'string' || !nm) return null;
  const at = (o, n) => o && o[type] && o[type][n] || null, p = nm.split(':');
  if (p.length > 1) { const hit = at(CK.worlds[p[0]], p[1]) || at(CK.kits[p[0]], p[1]); if (hit) (CK.worlds[p[0]] ? used.worlds : used.kits).add(p[0]); return hit; }
  for (const w of listOf(def)) { const hit = at(CK.worlds[w], nm); if (hit) return hit; }
  for (const k in CK.kits) { const hit = at(CK.kits[k], nm); if (hit) { used.kits.add(k); return hit; } }
  return null;
}
const TEXT_BAD = [[/\u2014/, 'an em dash'], [/\bFSD\b/, '"FSD" (write FD)']];

function checkScene(key, def) {
  const file = 'stage/scenes/' + key + '.js', E = t => note(file, 'error', t), Wn = t => note(file, 'warn', t);
  if (!def || typeof def !== 'object') { E('the definition is not an object'); return; }
  const text = (where, v, max, need) => {
    if (v == null || v === '') { if (need) E(where + ' is missing'); return; }
    if (typeof v !== 'string') { E(where + ' must be a string'); return; }
    if (max && len(v) > max) E(where + ' is ' + len(v) + ' characters (' + max + ' at most): ' + q(v));
    TEXT_BAD.forEach(b => { if (b[0].test(v)) E(where + ' contains ' + b[1] + ': ' + q(v)); });
  };
  const uniq = (list, what) => { const seen = {}; list.forEach(x => { const id = x && x.id; if (typeof id !== 'string' || !id) E(what + ' without an id'); else if (seen[id]) E(what + ' id ' + q(id) + ' is used twice'); else seen[id] = 1; }); };

  /* worlds */
  const worlds = listOf(def);
  worlds.forEach(w => { if (!CK.worlds[w]) E('world ' + q(w) + ' is not registered (stage/worlds/' + w + '.js is missing or registers nothing)'); else used.worlds.add(w); });
  if (def.tags != null && !/^[A-Z]{1,2}$/.test(def.tags)) E('tags must be 1 or 2 capital letters: ' + q(String(def.tags)));

  /* levels */
  const levels = Array.isArray(def.levels) ? def.levels : [];
  if (levels.length < 3 || levels.length > 6) E('levels: 3 to 6 thread labels (it has ' + levels.length + ')');
  levels.forEach((l, i) => { text('levels[' + i + ']', l, 0, true); if (typeof l === 'string' && len(l) > 12) Wn('level ' + q(l) + ' is long for a thread pill (12 characters or less reads best on a phone)'); });

  /* the bespoke model, if any */
  let cu = null;
  if (def.custom != null) {
    const C = resolve(def, 'customs', def.custom);
    if (!C) E('custom ' + q(String(def.custom)) + ' is not in ' + worlds.join(', '));
    else { const r = attempt(() => C.build(mkCtx(stubView()), def)); if (r.err) Wn('custom ' + q(def.custom) + ' could not be built in the dry run (' + r.err + '): its anchors are not checked'); else if (!r.v || !r.v.anchors) E('custom ' + q(def.custom) + ': build() must return { size, anchors, update }'); else cu = r.v; }
  }

  /* stations */
  const stations = Array.isArray(def.stations) ? def.stations : [], byId = {}, info = {}, pos = {};
  if (stations.length < 7 || stations.length > 10) E('stations: 7 to 10, the hub included (it has ' + stations.length + ')');
  uniq(stations, 'station');
  stations.forEach(s => {
    if (!s || typeof s.id !== 'string') return;
    byId[s.id] = s;
    const w = 'station ' + q(s.id);
    text(w + ' label', s.label, 14, true); text(w + ' sub', s.sub, 30); text(w + ' about', s.about, 0);
    if (s.part != null) {
      const P = resolve(def, 'parts', s.part);
      if (!P) E(w + ': part ' + q(String(s.part)) + ' is not in ' + worlds.join(', ') + ' or a kit');
      else { const I = info[s.id] = partInfo(P, s.opt); if (I.err) Wn(w + ': part ' + q(s.part) + ' could not be built in the dry run (' + I.err + '): acts are not checked'); else I.bad.forEach(t => E(w + ' (part ' + q(s.part) + '): ' + t)); }
      if (!isPt(s.at, 2)) E(w + ' needs at: [x, z]');
    } else if (def.custom == null) E(w + ' has no part');
    else if (cu && !isPt(cu.anchors[s.id], 3)) E(w + ' has no part, and custom ' + q(def.custom) + ' gives no anchor with that id');
    if (s.at != null && !isPt(s.at, 2)) E(w + ': at must be [x, z]');
    if (s.rot != null && !isNum(s.rot)) E(w + ': rot must be a number (radians)');
    pos[s.id] = isPt(s.at, 2) && s.part != null ? [s.at[0], s.at[1]] : cu && isPt(cu.anchors[s.id], 3) ? [cu.anchors[s.id][0], cu.anchors[s.id][2]] : null;
  });
  const placed = stations.filter(s => s && s.part != null && isPt(s.at, 2));
  placed.forEach((a, i) => placed.slice(i + 1).forEach(b => { const d = Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]); if (d < 1.4) Wn('stations ' + q(a.id) + ' and ' + q(b.id) + ' stand ' + d.toFixed(2) + ' apart: they overlap (a station is up to 1.6 wide)'); }));
  if (placed.length) { const xs = placed.map(s => s.at[0]), zs = placed.map(s => s.at[1]), w = Math.max(...xs) - Math.min(...xs) + 1.6, d = Math.max(...zs) - Math.min(...zs) + 1.6; if (w > 12.01 || d > 7.01) Wn('the stations cover ' + w.toFixed(1) + ' x ' + d.toFixed(1) + ': the bed is 12 x 7'); }
  const isStation = id => typeof id === 'string' && !!byId[id];
  if (def.hub == null) Wn('no hub: the scene has no signal ducts and no pulses (SPEC 9.2)');
  else if (!isStation(def.hub)) E('hub ' + q(String(def.hub)) + ' is not a station');

  /* tracks */
  const tracks = Array.isArray(def.tracks) ? def.tracks : [], kinds = new Set();
  uniq(tracks, 'track');
  tracks.forEach(t => {
    if (!t) return;
    const w = 'track ' + q(String(t.id)), K = resolve(def, 'tracks', t.kind), via = Array.isArray(t.via) ? t.via : [];
    if (!K) E(w + ': kind ' + q(String(t.kind)) + ' is not in ' + worlds.join(', ') + ' or a kit'); else kinds.add(K);
    const ids = via.filter(x => typeof x === 'string');
    if (ids.length < 2) E(w + ': via needs at least two stations');
    via.forEach(x => { if (typeof x === 'string') { if (!isStation(x)) E(w + ': via ' + q(x) + ' is not a station'); } else if (!isPt(x, 2)) E(w + ': a via entry is a station id or a waypoint [x, z]'); });
    if (via.length && (typeof via[0] !== 'string' || typeof via[via.length - 1] !== 'string')) E(w + ': via must start and end with a station');
    for (let i = 1; i < ids.length; i++) {
      const a = ids[i - 1], b = ids[i], pa = pos[a], pb = pos[b];
      if (!pa || !pb) continue;
      const d = Math.hypot(pa[0] - pb[0], pa[1] - pb[1]);
      if (K && K.mover && isPt(K.span, 2) && (d < K.span[0] - 1e-6 || d > K.span[1] + 1e-6)) E(w + ' (' + t.kind + '): ' + a + ' to ' + b + ' is ' + d.toFixed(2) + ' centre to centre, outside the span ' + K.span[0] + ' to ' + K.span[1]);
      /* a belt cannot join two deck heights (SPEC 9.7) */
      const A = info[a], B = info[b];
      if (K && !K.mover && !K.lift && !/(^|:)air$/.test(String(t.kind)) && A && B && !A.err && !B.err) { const ya = (byId[a].flip ? A.anchors.in : A.anchors.out) || [], yb = (byId[b].flip ? B.anchors.out : B.anchors.in) || []; if (isNum(ya[1]) && isNum(yb[1]) && Math.abs(ya[1] - yb[1]) > .051) Wn(w + ' (' + t.kind + '): ' + a + ' and ' + b + ' have different deck heights (' + ya[1] + ' and ' + yb[1] + '); join them with a mover or air'); }
    }
  });
  /* directed legs: every consecutive pair of stations in a track's via (SPEC 10.1) */
  const legs = {};
  tracks.forEach(t => { const ids = (t && Array.isArray(t.via) ? t.via : []).filter(x => typeof x === 'string'); for (let i = 1; i < ids.length; i++) (legs[ids[i - 1]] = legs[ids[i - 1]] || new Set()).add(ids[i]); });
  const routed = (a, b) => { const seen = new Set([a]), todo = [a]; while (todo.length) { const n = todo.shift(); if (n === b) return true; (legs[n] || []).forEach(m => { if (!seen.has(m)) { seen.add(m); todo.push(m); } }); } return false; };
  if (!def.custom && kinds.size < 2) Wn('one transfer kind only: a scene should use at least two (belt + arm, rail + amr, …; SPEC 9.5)');

  /* camera */
  const camera = (w, c) => {
    if (c == null) return;
    if (typeof c !== 'object') { E(w + ' must be an object'); return; }
    ['yaw', 'pitch', 'fit'].forEach(k => { if (c[k] != null && !isNum(c[k])) E(w + '.' + k + ' must be a number'); });
    if (c.fit != null && !(c.fit > 0)) E(w + '.fit must be above 0');
    [].concat(c.at == null ? [] : c.at).forEach(id => { if (!isStation(id)) E(w + '.at: ' + q(String(id)) + ' is not a station'); });
    if (c.phone != null) { if (typeof c.phone !== 'object') E(w + '.phone must be an object'); else ['yaw', 'pitch', 'fit'].forEach(k => { if (c.phone[k] != null && !isNum(c.phone[k])) E(w + '.phone.' + k + ' must be a number'); }); }
  };
  camera('camera', def.camera);

  /* scenarios */
  const scenarios = Array.isArray(def.scenarios) ? def.scenarios : [];
  if (scenarios.length < 3 || scenarios.length > 10) E('scenarios: 3 to 10 (it has ' + scenarios.length + ')');
  else if (PROJECT.includes(key)) { if (scenarios.length < 8) Wn('a project page carries 8 to 10 scenarios (it has ' + scenarios.length + '; SPEC 9.9)'); }
  else if (scenarios.length > 6) Wn('this page is not on the project list of SPEC 9.9: 4 to 6 scenarios are expected (it has ' + scenarios.length + ')');
  else if (scenarios.length < 4) Wn('4 to 6 scenarios are expected (it has ' + scenarios.length + '; SPEC 9.9)');
  uniq(scenarios, 'scenario');
  let most = 1;
  scenarios.forEach((sc, si) => {
    if (!sc) return;
    const w = 'scenario ' + q(String(sc.id || si + 1));
    text(w + ' name', sc.name, 26, true); text(w + ' blurb', sc.blurb, 80);
    camera(w + ' camera', sc.camera);
    if (sc.token != null) { const nm = sc.token.part || sc.token.token; if (!resolve(def, 'tokens', nm)) E(w + ': token ' + q(String(nm)) + ' is not in ' + worlds.join(', ') + ' or a kit'); text(w + ' token label', sc.token.label, 14); }
    else if (!def.custom) Wn(w + ' has no token: nothing travels the line');
    let np = sc.token ? 3 : 1;
    if (sc.stream != null) {
      const sm = sc.stream;
      if (typeof sm !== 'object') E(w + ': stream must be { count, gap }');
      else { if (sm.count != null && !(Number.isInteger(sm.count) && sm.count >= 0 && sm.count <= 4)) E(w + ': stream.count is 0 to 4'); if (sm.gap != null && !(sm.gap > 0)) E(w + ': stream.gap must be above 0 (seconds)'); if (sc.token && sm.count != null) np = 1 + Math.min(4, Math.max(0, sm.count | 0)); }
    }
    most = Math.max(most, np);
    /* code */
    const code = sc.code, lines = code && Array.isArray(code.lines) ? code.lines : [];
    if (!code || typeof code !== 'object') E(w + ' has no code: { lang, title, lines }');
    else {
      if (!LANGS.includes(code.lang)) E(w + ': code.lang ' + q(String(code.lang)) + ' is not one of ' + LANGS.join(' '));
      text(w + ' code.title', code.title, 0, true);
      if (!lines.length) E(w + ': code.lines is empty');
      lines.forEach((l, i) => { if (typeof l !== 'string') E(w + ': code line ' + (i + 1) + ' must be a string'); else { if (len(l) > 64) E(w + ': code line ' + (i + 1) + ' is ' + len(l) + ' characters (64 at most): ' + q(l)); TEXT_BAD.forEach(b => { if (b[0].test(l)) E(w + ': code line ' + (i + 1) + ' contains ' + b[1]); }); } });
    }
    /* steps */
    const steps = Array.isArray(sc.steps) ? sc.steps : [];
    if (steps.length < 4 || steps.length > 8) E(w + ': 4 to 8 steps (it has ' + steps.length + ')');
    steps.forEach((st, i) => {
      if (!st) return;
      const x = w + ' step ' + (i + 1);
      text(x + ' say', st.say, 90, true);
      /* the product must have a track to ride from the step before (no bare arcs) */
      { const pv = i > 0 && steps[i - 1] ? steps[i - 1].at : null;
        if (pv != null && pv !== st.at && isStation(pv) && isStation(st.at) && byId[pv].part != null && byId[st.at].part != null && !routed(pv, st.at))
          E(x + ': no track leads from ' + q(String(pv)) + ' to ' + q(String(st.at)) + ' in that direction, so the product would fly a bare arc. Add the legs to a track (kind "air" if a hop through the air is meant)'); }
      if (!isStation(st.at)) E(x + ': at ' + q(String(st.at)) + ' is not a station');
      else if (st.act == null) E(x + ' has no act');
      else if (info[st.at]) { const I = info[st.at]; if (!I.err && !I.acts[st.act]) E(x + ': act ' + q(String(st.act)) + ' is not an act of part ' + q(byId[st.at].part) + ' (it has ' + (Object.keys(I.acts).join(', ') || 'none') + ')'); }
      else if (cu && byId[st.at].part == null) { const A = cu.acts && cu.acts[st.at]; if (A && !A[st.act] && st.act !== 'rest') Wn(x + ': act ' + q(String(st.act)) + ' is not listed for anchor ' + q(st.at) + ' of the custom model (it has ' + Object.keys(A).join(', ') + ')'); }
      if (!Number.isInteger(st.level) || st.level < 0 || st.level >= levels.length) E(x + ': level ' + st.level + ' is outside levels (0 to ' + (levels.length - 1) + ')');
      if (st.code != null) {
        const c = Array.isArray(st.code) ? st.code : [st.code, st.code];
        if (c.length !== 2 || !Number.isInteger(c[0]) || !Number.isInteger(c[1]) || c[0] < 1 || c[1] < c[0] || c[1] > lines.length) E(x + ': code ' + JSON.stringify(st.code) + ' is outside the ' + lines.length + ' code lines (1-based, inclusive)');
      }
      if (st.set != null && (typeof st.set !== 'object' || Array.isArray(st.set))) E(x + ': set must be an object for the token');
      if (st.emit != null && !Array.isArray(st.emit)) E(x + ': emit must be a list');
      (Array.isArray(st.emit) ? st.emit : []).forEach((e, j) => {
        const y = x + ' emit ' + (j + 1), nm = e && (e.token || e.part);
        if (!e) { E(y + ' is empty'); return; }
        if (!resolve(def, 'tokens', nm)) E(y + ': token ' + q(String(nm)) + ' is not in ' + worlds.join(', ') + ' or a kit');
        if (!isStation(e.to)) E(y + ': to ' + q(String(e.to)) + ' is not a station');
        if (e.kind != null && !resolve(def, 'tracks', e.kind)) E(y + ': kind ' + q(String(e.kind)) + ' is not in ' + worlds.join(', ') + ' or a kit');
        text(y + ' label', e.label, 14);
      });
    });
    /* result */
    const r = sc.result;
    if (r != null) {
      if (typeof r !== 'object') E(w + ': result must be an object');
      else {
        text(w + ' result.title', r.title, 0); text(w + ' result.note', r.note, 120);
        const head = Array.isArray(r.head) ? r.head : [], rows = Array.isArray(r.rows) ? r.rows : [];
        if (!head.length) E(w + ': result.head is empty');
        if (!rows.length) E(w + ': result.rows is empty');
        head.forEach((h, i) => { if (typeof h !== 'string') E(w + ': result.head[' + i + '] must be a string'); else TEXT_BAD.forEach(b => { if (b[0].test(h)) E(w + ': result.head contains ' + b[1]); }); });
        rows.forEach((row, i) => { if (!Array.isArray(row) || row.length !== head.length) E(w + ': result row ' + (i + 1) + ' needs ' + head.length + ' cells'); else row.forEach(c => { if (typeof c !== 'string') E(w + ': result row ' + (i + 1) + ' holds a value that is not a string'); else TEXT_BAD.forEach(b => { if (b[0].test(c)) E(w + ': result row ' + (i + 1) + ' contains ' + b[1]); }); }); });
        if (rows.length > 6) Wn(w + ': the result has ' + rows.length + ' rows; a small table reads best (6 or fewer)');
      }
    }
  });

  /* the timeline must plan */
  scenarios.forEach(sc => { if (!sc || !Array.isArray(sc.steps) || !sc.steps.length) return; const r = attempt(() => CK.plan(def, sc)); if (r.err) E('scenario ' + q(String(sc.id)) + ' cannot be planned: ' + r.err); });

  /* how heavy the scene is, roughly: bed, stations, tracks, the products of the busiest scenario, ducts */
  if (nErrOf(file) === 0) {
    const r = attempt(() => {
      const view = stubView(), W0 = CK.worlds[worlds[0]];
      if (W0 && W0.bed && stations.some(s => s.at)) W0.bed(mkCtx(view), def);
      if (def.custom && resolve(def, 'customs', def.custom)) resolve(def, 'customs', def.custom).build(mkCtx(view), def);
      const anchors = {};
      stations.forEach(s => { if (s.part == null) return; const P = resolve(def, 'parts', s.part), h = P.build(mkCtx(view, view.group({ pos: [s.at[0], 0, s.at[1]] })), s.opt || {}), A = h.anchors || {}; anchors[s.id] = { o: [s.at[0] + .7, (A.out || [0, .62])[1], s.at[1]], i: [s.at[0] - .7, (A.in || [0, .62])[1], s.at[1]] }; });
      tracks.forEach(t => { const K = resolve(def, 'tracks', t.kind), ids = t.via.filter(x => typeof x === 'string'); for (let i = 1; i < ids.length; i++) { const a = anchors[ids[i - 1]], b = anchors[ids[i]]; if (!a || !b) continue; if (K.mover) K.build(mkCtx(view), { from: a.o, to: b.i, via: [], index: i - 1, count: ids.length - 1 }, Object.assign({}, t.opt)); else K.build(mkCtx(view), [a.o, b.i], Object.assign({ from: ids[i - 1], to: ids[i] }, t.opt)); } });
      let extra = { draws: 0, tris: 0 };
      scenarios.forEach(sc => {
        const v2 = stubView(), np = !sc.token ? 1 : sc.stream && sc.stream.count != null ? 1 + sc.stream.count : 3;
        for (let j = 0; j < np; j++) { if (sc.token) resolve(def, 'tokens', sc.token.part || sc.token.token).build(mkCtx(v2), sc.token.opt || {}); sc.steps.forEach(st => (st.emit || []).forEach(e => resolve(def, 'tokens', e.token || e.part).build(mkCtx(v2), e.opt || {}))); }
        const c = count(v2);
        c.draws += sc.steps.reduce((n, st) => n + (st.emit || []).length, 0);
        if (c.draws > extra.draws) extra = c;
      });
      const c = count(view), ducts = def.hub && def.ducts !== false ? 1 + most : 0;
      return { draws: c.draws + view.lineSets.length + extra.draws + ducts, tris: c.tris + extra.tris + ducts * 300 };
    });
    if (r.err) Wn('the size of the scene could not be estimated in the dry run: ' + r.err);
    else {
      sizes[key] = r.v;
      if (r.v.draws > BUDGET.draws) Wn('about ' + r.v.draws + ' draw calls in the dry run (budget ' + BUDGET.draws + '): check stats().draws on the study page');
      if (r.v.tris > BUDGET.tris) Wn('about ' + r.v.tris + ' triangles in the dry run (budget ' + BUDGET.tris + ')');
    }
  }
}
function nErrOf(file) { return (found.get(file) || []).filter(x => x[0] === 'error').length; }

/* -------------------------------------------------------------------- pages
   key = page file name without .html; FI-Tax Lab pages use lab-<name>. */
function pageOf(key) { return /^lab-/.test(key) ? path.join(ROOT, 'fi-tax-lab', key.slice(4) + '.html') : path.join(ROOT, key + '.html'); }
function keyOf(file) { const b = path.basename(file, '.html'); return path.basename(path.dirname(file)) === 'fi-tax-lab' ? 'lab-' + b : b; }
function checkPage(file, keys) {
  const name = rel(file), html = fs.readFileSync(file, 'utf8'), E = t => note(name, 'error', t), Wn = t => note(name, 'warn', t);
  const pre = path.basename(path.dirname(file)) === 'fi-tax-lab' ? '../' : '', want = keyOf(file);
  if (keys.length > 1) E('one stage per page (it mounts ' + keys.join(', ') + ')');
  keys.forEach(k => { if (k !== want) E('mounts data-stage=' + q(k) + ': the key of this page is ' + q(want)); if (!CK.scenes[k]) E('mounts data-stage=' + q(k) + ', but stage/scenes/' + k + '.js does not define it'); });
  const css = [...html.matchAll(/<link\b[^>]*\bhref="([^"]*stage\.css[^"]*)"[^>]*>/g)], js = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]*stage\.js[^"]*)"[^>]*>/g)];
  const okPath = (v, f) => v.split('?')[0] === pre + 'stage/' + f;
  if (!css.length) E('does not link ' + pre + 'stage/stage.css'); else if (!css.some(m => okPath(m[1], 'stage.css'))) E('links ' + q(css[0][1]) + ': the path from this page is ' + pre + 'stage/stage.css');
  if (!js.length) E('does not load ' + pre + 'stage/stage.js'); else if (!js.some(m => okPath(m[1], 'stage.js'))) E('loads ' + q(js[0][1]) + ': the path from this page is ' + pre + 'stage/stage.js');
  if (css.length > 1 || js.length > 1) Wn('stage.css or stage.js is linked more than once');
  if (css.length && !/rel="stylesheet"/.test(css[0][0])) E('the stage.css link needs rel="stylesheet"');
  if (js.length && !/\bdefer\b/.test(js[0][0])) Wn('stage.js should load with defer');
  if (css.length && !/\?v=\w+/.test(css[0][1])) Wn('stage.css has no ?v= cache key');
  if (js.length && !/\?v=\w+/.test(js[0][1])) Wn('stage.js has no ?v= cache key');
  const fx = html.search(/<script\b[^>]*\bsrc="[^"]*fx-depth\.js/);
  if (js.length && fx >= 0 && js[0].index > fx) Wn('stage.js should come before fx-depth.js');
  const head = html.slice(0, Math.max(0, html.search(/<\/head>/i)));
  if (css.length && css[0].index > head.length) Wn('the stage.css link belongs in <head>');
  else if (css.length && /<link\b[^>]*rel="stylesheet"[^>]*href="(?!https?:)[^"]+"/.test(head.slice(css[0].index + css[0][0].length))) Wn('stage.css should come after the page\'s own style sheets');
  const blk = html.match(/<(\w+)\b[^>]*\bclass="[^"]*\bstage-block\b[^"]*"[^>]*>/);
  if (!blk) E('has no .stage-block around the figure');
  else {
    if (blk[1].toLowerCase() !== 'div') E('.stage-block must be a div (the shells pad every section)');
    ['data-tdist="off"', 'data-kin-off', 'data-d3-off'].forEach(a => { if (!blk[0].includes(a)) E('.stage-block needs ' + a); });
    if (!/\brole="region"/.test(blk[0]) || !/\baria-labelledby="[^"]+"/.test(blk[0])) Wn('.stage-block should carry role="region" and aria-labelledby');
  }
  const fig = html.match(/<figure\b[^>]*\bdata-stage="[^"]*"[^>]*>([\s\S]*?)<\/figure>/);
  if (fig) {
    if (!/\bclass="[^"]*\bck-stage\b/.test(fig[0])) E('the figure needs class="ck-stage"');
    if (!/class="[^"]*\bstage-fallback\b/.test(fig[1])) E('the figure has no ol.stage-fallback (the steps of the first scenario, shown without JavaScript)');
    else if (!/<li\b/.test(fig[1])) E('ol.stage-fallback is empty');
    const nt = fig[1].match(/<figcaption\b[^>]*class="[^"]*\bstage-note\b[^"]*"[^>]*>([\s\S]*?)<\/figcaption>/);
    if (!nt || !nt[1].replace(/<[^>]+>/g, '').trim()) E('the figure has no figcaption.stage-note (the honesty line)');
    if (!/\baria-label="[^"]+"/.test(fig[0].slice(0, fig[0].indexOf('>')))) Wn('the figure should carry an aria-label');
  }
  const lede = html.match(/<p\b[^>]*class="[^"]*\bstage-lede\b[^"]*"[^>]*>([\s\S]*?)<\/p>/);
  if (lede) { const words = lede[1].replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean).length; if (words > 30 && !/[\u0E00-\u0E7F]/.test(lede[1])) Wn('.stage-lede has ' + words + ' words (30 at most)'); }
  const kick = html.match(/<p\b[^>]*class="[^"]*\bstage-kicker\b[^"]*"[^>]*>([\s\S]*?)<\/p>/);
  if (!kick) Wn('has no .stage-kicker ("Scenario stage · Concept simulation")');
  const mine = html.slice(blk ? blk.index : 0, fig ? fig.index + fig[0].length : html.length);
  TEXT_BAD.forEach(b => { if (b[0].test(mine.replace(/<!--[\s\S]*?-->/g, ''))) E('the stage block contains ' + b[1]); });
}

/* -------------------------------------------------------------------- run */
const keys = Object.keys(CK.scenes).sort();
want = only.length ? only : keys;
only.forEach(k => { if (!CK.scenes[k]) note('stage/scenes/' + k + '.js', 'error', 'no such scene (stage/scenes/' + k + '.js is missing or does not define it)'); });
want.filter(k => CK.scenes[k]).forEach(k => {
  const r = attempt(() => checkScene(k, CK.scenes[k]));
  if (r.err) note('stage/scenes/' + k + '.js', 'error', 'the validator could not read this scene: ' + r.err);
});
/* worlds: all of them, or the ones the chosen scenes use */
const allW = Object.keys(CK.worlds), allK = Object.keys(CK.kits);
(only.length ? allW.filter(w => used.worlds.has(w)) : allW).forEach(w => { const r = attempt(() => checkWorld(w, CK.worlds[w], false)); if (r.err) note('stage/worlds/' + w + '.js', 'error', 'the validator could not read this world: ' + r.err); });
(only.length ? allK.filter(k => used.kits.has(k)) : allK).forEach(k => { const r = attempt(() => checkWorld(k, CK.kits[k], true)); if (r.err) note('stage/worlds/' + k + '.js', 'error', 'the validator could not read this kit: ' + r.err); });
logs.forEach(l => note(l.file || 'stage', 'warn', 'console in the dry run: ' + l.text.slice(0, 160)));

/* pages, both directions */
const pages = ls(ROOT, '.html').concat(ls(path.join(ROOT, 'fi-tax-lab'), '.html')), mounts = new Map();
pages.forEach(f => { const html = fs.readFileSync(f, 'utf8'), ks = [...html.matchAll(/<figure\b[^>]*\bdata-stage="([^"]*)"/g)].map(m => m[1]); if (ks.length) mounts.set(f, ks); });
mounts.forEach((ks, f) => { if (only.length && !ks.some(k => only.includes(k)) && !only.includes(keyOf(f))) return; nPages++; checkPage(f, ks); });
want.filter(k => CK.scenes[k]).forEach(k => {
  const page = pageOf(k);
  if (!fs.existsSync(page)) note('stage/scenes/' + k + '.js', 'error', 'there is no page ' + rel(page) + ' for this key');
  else if (!(mounts.get(page) || []).includes(k)) note('stage/scenes/' + k + '.js', 'error', rel(page) + ' does not mount it: no <figure class="ck-stage" data-stage=' + q(k) + '>');
});
finish();

function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }
function finish() {
  const files = [...found.keys()].sort();
  const shown = files.filter(f => found.get(f).some(x => x[0] === 'error' || showWarn));
  shown.forEach(f => {
    console.log(f);
    found.get(f).filter(x => x[0] === 'error' || showWarn).sort((a, b) => (a[0] > b[0] ? 1 : a[0] < b[0] ? -1 : 0)).forEach(x => console.log('  ' + (x[0] === 'error' ? 'error  ' : 'warn   ') + x[1]));
  });
  const nS = want.filter(k => CK && CK.scenes[k]).length;
  if (showWarn && Object.keys(sizes).length) { console.log('dry-run size (draw calls, triangles; the study page gives the real figures)'); Object.keys(sizes).sort().forEach(k => console.log('  ' + k + '  ' + sizes[k].draws + '  ' + sizes[k].tris)); }
  if (nErr) { console.log('stage check FAILED · ' + nErr + ' error' + (nErr > 1 ? 's' : '') + (nWarn ? ' · ' + nWarn + ' warning' + (nWarn > 1 ? 's' : '') + (showWarn ? '' : ' (--warn lists them)') : '')); process.exit(1); }
  console.log('stage check OK · ' + nS + ' scene' + (nS === 1 ? '' : 's') + ' · ' + nPages + ' page' + (nPages === 1 ? '' : 's') + ' · ' + plural(CK ? Object.keys(CK.worlds).length : 0, 'world') + ' · ' + plural(CK ? Object.keys(CK.kits).length : 0, 'kit') + ' · ' + nWarn + ' warning' + (nWarn === 1 ? '' : 's') + (nWarn && !showWarn ? ' (--warn lists them)' : ''));
  process.exit(0);
}
