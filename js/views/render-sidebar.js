/* ==========================================================================
   ReconQL — render.js
   All DOM rendering plus the state-mutating actions each feature needs.
   Reads/writes the globals `state` and `persist` declared in app.js.
   ========================================================================== */

/* ---------- Toast notifications ---------- */
let pendingPreviewAction = null;
function showPreview(title, content, actionLabel, action){
  document.getElementById('previewTitle').textContent = title;
  document.getElementById('previewBody').textContent = String(content).slice(0,150000);
  document.getElementById('previewMeta').textContent = String(content).length > 150000 ? `Showing first 150,000 of ${String(content).length} characters.` : `${String(content).length} characters`;
  document.getElementById('previewConfirm').textContent = actionLabel;
  pendingPreviewAction = action;
  document.getElementById('previewModal').classList.add('show');
  document.getElementById('previewConfirm').focus();
}
function closePreview(){
  document.getElementById('previewModal').classList.remove('show');
  pendingPreviewAction = null;
}

function showToast(msg, msOrType, maybeType){
  // supports showToast(msg), showToast(msg, ms), showToast(msg, ms, type), showToast(msg, type)
  let ms = 2600, type = 'default';
  if(typeof msOrType === 'string'){ type = msOrType; }
  else if(typeof msOrType === 'number'){ ms = msOrType; if(typeof maybeType === 'string') type = maybeType; }
  const wrap = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = 'toast' + (type !== 'default' ? ` ${type}` : '');
  el.textContent = msg;
  wrap.appendChild(el);
  requestAnimationFrame(()=> el.classList.add('show'));
  setTimeout(()=>{
    el.classList.remove('show');
    setTimeout(()=> el.remove(), 250);
  }, ms);
}

/* ---------- Copy / open with feedback + history logging ---------- */
function copyWithFeedback(str, btn){
  copyTextToClipboard(str).then(()=>{
    const original = btn.textContent;
    btn.textContent = 'Copied';
    btn.classList.add('copied');
    setTimeout(()=>{ btn.textContent = original; btn.classList.remove('copied'); }, 1100);
  }).catch(()=>{
    showToast('Copy failed — select and copy manually.');
  });
}

function addHistory(entry){
  persist.history.unshift({
    id: uid(),
    ts: Date.now(),
    engine: entry.engine,
    target: entry.target,
    query: entry.query,
    label: entry.label || '',
    catId: entry.catId || '',
  });
  if(persist.history.length > 50) persist.history.length = 50;
  savePersist(persist);
}

function openQuery(query, label, catId){
  const targets = currentTargets();
  const url = engineUrl(state.engine, query, state.dateFilter, state.customFrom, state.customTo);
  window.open(url, '_blank', 'noopener,noreferrer');
  addHistory({ engine: state.engine, target: targets.join(', '), query, label, catId });
  if(state.activeCat === 'history') renderPanel();
  renderStats();
}

/* ---------- Favorites ---------- */
function favoriteKey(fav){
  return fav.type === 'preset' ? `preset:${fav.catId}:${fav.dorkIndex}` : `custom:${fav.id}`;
}
function isFavorited(catId, dorkIndex){
  return persist.favorites.some(f => f.type === 'preset' && f.catId === catId && f.dorkIndex === dorkIndex);
}
function toggleFavorite(catId, dorkIndex, label){
  const idx = persist.favorites.findIndex(f => f.type === 'preset' && f.catId === catId && f.dorkIndex === dorkIndex);
  if(idx > -1){
    persist.favorites.splice(idx, 1);
    showToast('Removed from favorites.');
  } else {
    persist.favorites.push({ id: uid(), type:'preset', catId, dorkIndex, label });
    showToast('Added to favorites.');
  }
  savePersist(persist);
  renderPanel();
  if(state.activeCat === 'favorites') renderPanel();
  renderStats();
}
function addCustomFavorite(query, label){
  persist.favorites.push({ id: uid(), type:'custom', label: label || 'Custom query', query });
  savePersist(persist);
  showToast('Added to favorites.');
  renderStats();
  if(state.activeCat === 'favorites') renderPanel();
}
function removeFavorite(id){
  persist.favorites = persist.favorites.filter(f => f.id !== id);
  savePersist(persist);
  renderPanel();
  renderStats();
}

/* ---------- Domain input ---------- */
function parseDomains(raw){
  return [...new Set(raw.split(/[\n,]/).map(normalizeDomainTarget).filter(Boolean))];
}

function parseScopeRules(raw){
  return [...new Set(String(raw || '').split(/[\n,]/).map(normalizeDomainTarget).filter(Boolean))];
}

function renderScopeWarnings(){
  const wrap = document.getElementById('scopeWarnings');
  if(!wrap) return;
  const warnings = targetScopeWarnings(state.domains, persist.scope.allowlist, persist.scope.exclusions);
  wrap.replaceChildren();
  warnings.forEach(message=>{
    const item = document.createElement('p');
    item.className = 'scope-warning';
    item.textContent = `⚠ ${message} Review authorization before using it.`;
    wrap.appendChild(item);
  });
}

function renderDomainChips(){
  const wrap = document.getElementById('domainChips');
  wrap.innerHTML = '';
  state.domains.forEach(d=>{
    const chip = document.createElement('span');
    chip.className = 'domain-chip';
    const label = document.createElement('span');
    label.textContent = d;
    const rm = document.createElement('button');
    rm.type = 'button';
    rm.textContent = '×';
    rm.setAttribute('aria-label', `Remove ${d}`);
    rm.addEventListener('click', ()=>{
      state.domains = state.domains.filter(x=>x!==d);
      if(state.viewDomain === d) state.viewDomain = 'all';
      document.getElementById('domainInput').value = state.domains.join('\n');
      renderAll();
    });
    chip.appendChild(label);
    chip.appendChild(rm);
    wrap.appendChild(chip);
  });
}

function renderViewToggle(){
  const wrap = document.getElementById('viewToggle');
  wrap.innerHTML = '';
  if(state.domains.length <= 1) return;
  const allBtn = document.createElement('button');
  allBtn.className = 'view-btn' + (state.viewDomain==='all' ? ' active' : '');
  allBtn.textContent = `All (${state.domains.length} combined)`;
  allBtn.addEventListener('click', ()=>{ state.viewDomain='all'; renderAll(); });
  wrap.appendChild(allBtn);
  state.domains.forEach(d=>{
    const b = document.createElement('button');
    b.className = 'view-btn' + (state.viewDomain===d ? ' active' : '');
    b.textContent = d;
    b.addEventListener('click', ()=>{ state.viewDomain=d; renderAll(); });
    wrap.appendChild(b);
  });
}

/* ---------- Recent targets ---------- */
function addRecentTarget(d){
  if(!d) return;
  persist.recentTargets = [d, ...persist.recentTargets.filter(x=>x!==d)].slice(0, 8);
  savePersist(persist);
}

function renderRecentTargets(){
  const wrap = document.getElementById('recentTargets');
  const list = persist.recentTargets.filter(d=>!state.domains.includes(d));
  if(!list.length){ wrap.innerHTML = ''; return; }
  wrap.innerHTML = '<span class="recent-label">Recent:</span>';
  list.forEach(d=>{
    const chip = document.createElement('button');
    chip.className = 'recent-chip';
    chip.type = 'button';
    chip.textContent = d;
    chip.addEventListener('click', ()=>{
      state.domains = [...new Set([...state.domains, d])];
      document.getElementById('domainInput').value = state.domains.join('\n');
      renderAll();
    });
    wrap.appendChild(chip);
  });
}

/* ---------- Stats ---------- */
function totalQueryCount(){
  return CATEGORIES.reduce((sum,c)=>sum+c.dorks.length, 0);
}
function workflowPercent(){
  return Math.round((persist.workflow.completed.length / WORKFLOW_STEPS.length) * 100) || 0;
}
function renderStats(){
  const targets = currentTargets();
  const el = document.getElementById('statsRow');
  const totalCats = allCategories().length;
  el.innerHTML = `
    <span class="stats-sentence">${totalQueryCount()} dorks across ${totalCats} categories</span>
    <span title="Targets loaded"><b>${targets.length}</b> target${targets.length===1?'':'s'}</span>
    <span title="Favorited queries"><b>${persist.favorites.length}</b> favorites</span>
    <span title="Searches opened this session/before"><b>${persist.history.length}</b> history</span>
    <span title="Guided workflow completion"><b>${workflowPercent()}%</b> workflow</span>
    <span title="Recon checklist items ticked"><b>${persist.checklist.checked.length}/${CHECKLIST_ITEMS.length}</b> checklist</span>
    <span title="Findings logged"><b>${persist.findings.length}</b> findings</span>
    <span title="Saved sessions"><b>${Object.keys(persist.sessions).length}</b> sessions</span>
  `;
}

/* ---------- Accent picker ---------- */
const ACCENTS = {
  teal:   { accent:'#39C7B8', dim:'#2B9C90', soft:'rgba(57,199,184,0.12)' },
  amber:  { accent:'#E3A73B', dim:'#B5842B', soft:'rgba(227,167,59,0.12)' },
  violet: { accent:'#8B7CF6', dim:'#6E5FD6', soft:'rgba(139,124,246,0.12)' },
  rose:   { accent:'#E8617A', dim:'#C24A61', soft:'rgba(232,97,122,0.12)' },
};
// Darker/more saturated variants for adequate text contrast on light backgrounds
const LIGHT_ACCENTS = {
  teal:   { accent:'#127D72', dim:'#0E5F57', soft:'rgba(18,125,114,0.10)' },
  amber:  { accent:'#96650C', dim:'#7A5109', soft:'rgba(150,101,12,0.10)' },
  violet: { accent:'#5B4BC4', dim:'#4738A0', soft:'rgba(91,75,196,0.10)' },
  rose:   { accent:'#C13655', dim:'#9C2B44', soft:'rgba(193,54,85,0.10)' },
};

function currentThemeMode(){ return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'; }
function accentMap(){ return currentThemeMode() === 'light' ? LIGHT_ACCENTS : ACCENTS; }

function applyAccent(name){
  const map = accentMap();
  const a = map[name] || map.teal;
  const root = document.documentElement.style;
  root.setProperty('--accent', a.accent);
  root.setProperty('--accent-dim', a.dim);
  root.setProperty('--accent-soft', a.soft);
  persist.ui.accent = name;
  savePersist(persist);
  renderAccentPicker();
}

function renderAccentPicker(){
  const wrap = document.getElementById('accentPicker');
  wrap.innerHTML = '';
  const map = accentMap();
  Object.keys(map).forEach(name=>{
    const b = document.createElement('button');
    b.className = 'accent-swatch' + (persist.ui.accent === name ? ' active' : '');
    b.type = 'button';
    b.style.background = map[name].accent;
    b.title = name;
    b.addEventListener('click', ()=> applyAccent(name));
    wrap.appendChild(b);
  });
}

/* ---------- Appearance theme (dark / light / system) ---------- */
function effectiveTheme(mode){
  if(mode === 'system'){
    return (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) ? 'light' : 'dark';
  }
  return mode === 'light' ? 'light' : 'dark';
}

function applyTheme(mode){
  persist.ui.theme = mode;
  savePersist(persist);
  document.documentElement.dataset.theme = effectiveTheme(mode);
  applyAccent(persist.ui.accent || 'teal'); // re-apply so contrast-adjusted variant matches the new theme
  renderThemeToggle();
}

function renderThemeToggle(){
  const wrap = document.getElementById('themeToggle');
  if(!wrap) return;
  wrap.innerHTML = '';
  [['dark','Dark'],['light','Light'],['system','System']].forEach(([value,label])=>{
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.className = persist.ui.theme === value ? 'active' : '';
    b.addEventListener('click', ()=> applyTheme(value));
    wrap.appendChild(b);
  });
}

/* ---------- Sidebar ---------- */
const UTILITY_PANELS = [
  { id:'workflow',  label:'Recon Workflow' },
  { id:'assistant', label:'Recon Assistant' },
  { id:'templates', label:'Search Templates' },
  { id:'github',    label:'GitHub Advanced Search' },
  { id:'launcher',  label:'Tool Launcher' },
  { id:'operators', label:'Operators & Tags' },
  { id:'custompacks', label:'Custom Dork Packs' },
  { id:'checklist', label:'Recon Checklist' },
  { id:'findings',  label:'Findings' },
  { id:'timeline',  label:'Recon Timeline' },
  { id:'favorites', label:'Favorites' },
  { id:'history',   label:'Search History' },
  { id:'sessions',  label:'Saved Sessions' },
  { id:'external',  label:'External Recon Tools' },
];

function renderSidebar(){
  const nav = document.getElementById('sidebar');
  nav.innerHTML = '';

  const utilBlock = document.createElement('div');
  utilBlock.className = 'nav-group';
  UTILITY_PANELS.forEach(p=>{
    const b = document.createElement('button');
    b.className = 'sidebar-tool-link' + (state.activeCat === p.id ? ' active' : '');
    b.innerHTML = `<span class="dot"></span><span>${escapeHtml(p.label)}</span>`;
    b.title = p.label;
    b.addEventListener('click', ()=>{ state.activeCat = p.id; renderSidebar(); renderPanel(); });
    utilBlock.appendChild(b);
  });
  nav.appendChild(utilBlock);

  function makeNavItem(cat){
    const b = document.createElement('button');
    b.className = 'nav-item' + (state.activeCat === cat.id ? ' active' : '');
    const pinned = persist.pinnedCategories.includes(cat.id);
    b.innerHTML = `<span class="num">${escapeHtml(cat.num || '—')}</span><span>${escapeHtml(cat.title)}</span>`;
    b.title = cat.title;
    b.addEventListener('click', ()=>{ state.activeCat = cat.id; renderSidebar(); renderPanel(); });

    const pin = document.createElement('button');
    pin.className = 'pin-btn' + (pinned ? ' on' : '');
    pin.type = 'button';
    pin.title = pinned ? 'Unpin' : 'Pin to top';
    pin.textContent = pinned ? '📌' : '📍';
    pin.addEventListener('click', (e)=>{
      e.stopPropagation();
      togglePinnedCategory(cat.id);
    });

    const wrap = document.createElement('div');
    wrap.className = 'nav-item-row';
    wrap.appendChild(b);
    wrap.appendChild(pin);
    return wrap;
  }

  if(persist.pinnedCategories.length){
    const pinnedGroup = document.createElement('div');
    pinnedGroup.className = 'nav-group';
    const label = document.createElement('div');
    label.className = 'nav-group-label';
    label.textContent = 'Pinned';
    pinnedGroup.appendChild(label);
    persist.pinnedCategories.forEach(id=>{
      const cat = allCategories().find(c=>c.id===id);
      if(cat) pinnedGroup.appendChild(makeNavItem(cat));
    });
    nav.appendChild(pinnedGroup);
  }

  const filter = (state.sidebarFilter || '').toLowerCase();
  GROUPS.forEach(g=>{
    const visibleIds = g.ids.filter(id=>{
      if(!filter) return true;
      const cat = CATEGORIES.find(c=>c.id===id);
      return cat.title.toLowerCase().includes(filter);
    });
    if(!visibleIds.length) return;
    const group = document.createElement('div');
    group.className = 'nav-group';
    const label = document.createElement('div');
    label.className = 'nav-group-label';
    label.textContent = g.label;
    group.appendChild(label);
    visibleIds.forEach(id=>{
      const cat = CATEGORIES.find(c=>c.id===id);
      group.appendChild(makeNavItem(cat));
    });
    nav.appendChild(group);
  });

  if(persist.customCategories.length){
    const customGroup = document.createElement('div');
    customGroup.className = 'nav-group';
    const label = document.createElement('div');
    label.className = 'nav-group-label';
    label.textContent = 'Custom Packs';
    customGroup.appendChild(label);
    persist.customCategories.forEach(cat=> customGroup.appendChild(makeNavItem(cat)));
    nav.appendChild(customGroup);
  }
}

function togglePinnedCategory(id){
  const i = persist.pinnedCategories.indexOf(id);
  if(i > -1) persist.pinnedCategories.splice(i, 1);
  else persist.pinnedCategories.push(id);
  savePersist(persist);
  renderSidebar();
}

/* Merges built-in categories with any imported custom dork packs. */
function allCategories(){
  return CATEGORIES.concat(persist.customCategories || []);
}

