/* ---------- Operator Compatibility & Browse panel ---------- */
const ALL_TAGS = [...new Set(CATEGORIES.flatMap(c=>c.tags || []))].sort();

function renderOperatorsPanel(panel){
  const head = document.createElement('div');
  head.className = 'panel-head';
  head.innerHTML = `<div><h2>Operators & Tags</h2><p>What each operator actually supports across engines, plus every dork filterable by tag or operator in one flat list.</p></div>`;
  panel.appendChild(head);

  const table = document.createElement('table');
  table.className = 'op-table';
  table.innerHTML = `
    <thead><tr><th>Operator</th><th>Google</th><th>Bing</th><th>DuckDuckGo</th><th>Notes</th></tr></thead>
    <tbody>${OPERATOR_INFO.map(o=>`
      <tr>
        <td><code>${escapeHtml(o.op)}</code></td>
        <td>${supportCell(o.google)}</td>
        <td>${supportCell(o.bing)}</td>
        <td>${supportCell(o.ddg)}</td>
        <td class="op-note">${escapeHtml(o.note)}</td>
      </tr>`).join('')}</tbody>
  `;
  panel.appendChild(table);

  const browseHead = document.createElement('div');
  browseHead.className = 'nav-group-label';
  browseHead.style.padding = '20px 2px 8px';
  browseHead.textContent = 'Browse all dorks by tag or operator';
  panel.appendChild(browseHead);

  const filterRow = document.createElement('div');
  filterRow.className = 'chip-grid';
  filterRow.innerHTML = ALL_TAGS.map(tag=>`<button type="button" class="template-chip" data-tag="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`).join('') +
    OPERATOR_INFO.filter(o=>!['"..."','( )','-term'].includes(o.op)).map(o=>`<button type="button" class="template-chip" data-op="${escapeHtml(o.op)}">${escapeHtml(o.op)}</button>`).join('');
  panel.appendChild(filterRow);

  const resultsWrap = document.createElement('div');
  resultsWrap.className = 'card-grid';
  resultsWrap.style.marginTop = '14px';
  panel.appendChild(resultsWrap);

  let activeTag = null, activeOp = null;
  function renderResults(){
    resultsWrap.innerHTML = '';
    const c = ctxFor(currentTargets());
    let count = 0;
    allCategories().forEach(cat=>{
      if(activeTag && !(cat.tags || []).includes(activeTag)) return;
      cat.dorks.forEach((d, i)=>{
        const query = typeof d.q === 'function' ? d.q(c) : renderCustomTemplate(d.q, c, currentTargets());
        if(activeOp && !query.includes(activeOp.replace('(n)','').replace(':',':'))) return;
        count++;
        const card = document.createElement('div');
        card.className = 'dork-card';
        card.innerHTML = `<h3>${escapeHtml(d.t)}</h3><div class="dork-query">${escapeHtml(query)}</div>`;
        const actions = document.createElement('div');
        actions.className = 'card-actions';
        const copyBtn = document.createElement('button');
        copyBtn.className = 'btn'; copyBtn.type = 'button'; copyBtn.textContent = 'Copy';
        copyBtn.addEventListener('click', ()=>copyWithFeedback(query, copyBtn));
        const openBtn = document.createElement('button');
        openBtn.className = 'btn primary'; openBtn.type = 'button'; openBtn.textContent = 'Open ↗';
        openBtn.addEventListener('click', ()=> openQuery(query, d.t, cat.id));
        actions.appendChild(copyBtn); actions.appendChild(openBtn);
        card.appendChild(actions);
        resultsWrap.appendChild(card);
      });
    });
    if(!count && (activeTag || activeOp)){
      resultsWrap.innerHTML = '<p class="empty-state">No dorks match that filter.</p>';
    }
  }

  filterRow.addEventListener('click', (e)=>{
    const btn = e.target.closest('button');
    if(!btn) return;
    [...filterRow.children].forEach(b=>b.classList.remove('on'));
    if(btn.dataset.tag){
      activeTag = activeTag === btn.dataset.tag ? null : btn.dataset.tag;
      activeOp = null;
    } else if(btn.dataset.op){
      activeOp = activeOp === btn.dataset.op ? null : btn.dataset.op;
      activeTag = null;
    }
    if(activeTag) [...filterRow.children].find(b=>b.dataset.tag===activeTag)?.classList.add('on');
    if(activeOp) [...filterRow.children].find(b=>b.dataset.op===activeOp)?.classList.add('on');
    renderResults();
  });

  renderResults();
}

function supportCell(level){
  const map = { yes:['high','Yes'], partial:['med','Partial'], no:['low','No'], dead:['low','Dead'] };
  const [cls, text] = map[level] || ['low','—'];
  return `<span class="badge ${cls}">${text}</span>`;
}

/* Custom-pack dorks store q as a string template (JSON-safe) rather than a
   function. Supports {site}, {mention}, {wild}, and {target} placeholders. */
function renderCustomTemplate(template, c, targets){
  return String(template)
    .replace(/\{site\}/g, c.site)
    .replace(/\{mention\}/g, c.mention)
    .replace(/\{wild\}/g, c.wild)
    .replace(/\{target\}/g, targets[0] || DEFAULT_TARGET);
}
function queryForDork(dork, context, targets){
  return typeof dork.q === 'function' ? dork.q(context) : renderCustomTemplate(dork.q, context, targets);
}

/* ---------- Custom Dork Packs (community/local import-export) ---------- */
function renderCustomPacksPanel(panel){
  const head = document.createElement('div');
  head.className = 'panel-head';
  head.innerHTML = `<div><h2>Custom Dork Packs</h2><p>Add your own categories as JSON. Query templates use <code>{site}</code>, <code>{mention}</code>, <code>{wild}</code>, or <code>{target}</code> placeholders instead of functions, so packs are plain, shareable JSON.</p></div>`;
  panel.appendChild(head);

  const example = JSON.stringify([{
    id: 'my-pack', title: 'My Custom Pack', note: 'Example pack — edit or replace this.',
    tags: ['Secrets'],
    dorks: [{ t: 'Example dork', desc: 'One-line search tip.', q: '{site} filetype:env intext:password' }],
  }], null, 2);

  const wrap = document.createElement('div');
  wrap.className = 'custompack-wrap';
  wrap.innerHTML = `
    <textarea id="customPackInput" class="custompack-textarea" placeholder='${escapeHtml(example)}'></textarea>
    <div class="card-actions">
      <button class="btn primary" id="customPackImportBtn" type="button">Import pack</button>
      <button class="btn" id="customPackFileBtn" type="button">Import from file</button>
      <button class="btn" id="customPackExampleBtn" type="button">Load example</button>
    </div>
  `;
  panel.appendChild(wrap);

  document.getElementById('customPackExampleBtn').addEventListener('click', ()=>{
    document.getElementById('customPackInput').value = example;
  });
  document.getElementById('customPackImportBtn').addEventListener('click', ()=>{
    importCustomPackJson(document.getElementById('customPackInput').value);
  });
  document.getElementById('customPackFileBtn').addEventListener('click', ()=> document.getElementById('customPackFile').click());

  if(persist.customCategories.length){
    const listHead = document.createElement('div');
    listHead.className = 'nav-group-label';
    listHead.style.padding = '18px 2px 8px';
    listHead.textContent = 'Imported packs';
    panel.appendChild(listHead);

    const list = document.createElement('div');
    list.className = 'session-list';
    persist.customCategories.forEach(cat=>{
      const row = document.createElement('div');
      row.className = 'session-row';
      row.innerHTML = `<div class="session-info"><strong>${escapeHtml(cat.title)}</strong><span>${cat.dorks.length} dork${cat.dorks.length===1?'':'s'}</span></div>`;
      const actions = document.createElement('div');
      actions.className = 'card-actions';
      const exportBtn = document.createElement('button');
      exportBtn.className = 'btn'; exportBtn.type = 'button'; exportBtn.textContent = 'Export';
      exportBtn.addEventListener('click', ()=> downloadFile(`reconql-pack-${cat.id}.json`, JSON.stringify([cat], null, 2), 'application/json'));
      const delBtn = document.createElement('button');
      delBtn.className = 'btn ghost'; delBtn.type = 'button'; delBtn.textContent = 'Remove';
      delBtn.addEventListener('click', ()=>{
        persist.customCategories = persist.customCategories.filter(c=>c.id!==cat.id);
        persist.pinnedCategories = persist.pinnedCategories.filter(id=>id!==cat.id);
        savePersist(persist);
        renderSidebar();
        renderPanel();
      });
      actions.appendChild(exportBtn);
      actions.appendChild(delBtn);
      row.appendChild(actions);
      list.appendChild(row);
    });
    panel.appendChild(list);
  }
}

function importCustomPackJson(raw){
  let parsed;
  try{ parsed = JSON.parse(raw); }
  catch(e){ showToast('Invalid JSON — check the format and try again.', 'warn'); return; }
  const packs = Array.isArray(parsed) ? parsed : [parsed];
  let added = 0;
  packs.forEach(p=>{
    if(!p || typeof p.title !== 'string' || !Array.isArray(p.dorks)) return;
    if(p.title.length > 120 || p.dorks.length > 300) return;
    if(p.dorks.some(d=>!d || typeof d.t !== 'string' || typeof d.q !== 'string' || d.t.length > 160 || d.q.length > 2000)) return;
    const rawId = typeof p.id === 'string' ? p.id : p.title;
    const id = 'custom-' + rawId.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || uid();
    const cat = {
      id, num: '—', title: String(p.title), signal: p.signal || 'med',
      tags: Array.isArray(p.tags) ? p.tags.filter(t=>typeof t==='string').slice(0,30).map(t=>t.slice(0,60)) : [],
      note: typeof p.note === 'string' ? p.note.slice(0,2000) : 'Custom imported pack.',
      falsePositives: typeof p.falsePositives === 'string' ? p.falsePositives.slice(0,2000) : 'Not documented for this custom pack.',
      dorks: p.dorks.filter(d=>d && d.t && d.q).map(d=>({ t: String(d.t), desc: d.desc || '', q: String(d.q) })),
    };
    if(!cat.dorks.length) return;
    persist.customCategories = persist.customCategories.filter(c=>c.id !== id);
    persist.customCategories.push(cat);
    added++;
  });
  if(added){
    savePersist(persist);
    showToast(`Imported ${added} custom pack${added===1?'':'s'}.`, 'success');
    renderSidebar();
    renderPanel();
  } else {
    showToast('No valid packs found in that JSON.', 'warn');
  }
}

function goToCategory(id){
  if(!id) { showToast('This step has no linked category — it\u2019s a manual checkpoint.'); return; }
  if(id === 'export'){
    document.getElementById('exportSection').scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block:'start' });
    return;
  }
  state.activeCat = id;
  renderSidebar();
  renderPanel();
  document.getElementById('panel').scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block:'start' });
}

/* ---------- Command palette ---------- */
let paletteActiveIndex = -1;
let paletteCurrentResults = [];

function buildCommandIndex(){
  const items = [];
  allCategories().forEach(cat=>{
    items.push({ type:'Category', label:`${cat.num} ${cat.title}`, action: ()=>goToCategory(cat.id) });
  });
  UTILITY_PANELS.forEach(p=>{
    items.push({ type:'Panel', label:p.label, action: ()=>{ state.activeCat = p.id; renderSidebar(); renderPanel(); } });
  });
  Object.keys(TEMPLATES).forEach(key=>{
    TEMPLATES[key].forEach(item=>{
      items.push({ type:'Template', label:`${item.name} template`, action: ()=>{ state.activeCat='templates'; renderSidebar(); renderPanel(); setTimeout(()=>applyTemplate(item), 0); } });
    });
  });
  EXTERNAL_TOOLS.forEach(tool=>{
    items.push({ type:'External tool', label:tool.name, action: ()=>{ state.activeCat='external'; renderSidebar(); renderPanel(); } });
  });
  TOOL_COMMANDS.forEach(tool=>{
    items.push({ type:'CLI tool', label:tool.name, action: ()=>{ state.activeCat='launcher'; renderSidebar(); renderPanel(); } });
  });
  return items;
}

function openCommandPalette(){
  const modal = document.getElementById('commandPalette');
  modal.classList.add('show');
  const input = document.getElementById('paletteInput');
  input.value = '';
  input.focus();
  filterCommandResults('');
}
function closeCommandPalette(){
  document.getElementById('commandPalette').classList.remove('show');
}

function filterCommandResults(query){
  const all = buildCommandIndex();
  const q = query.trim().toLowerCase();
  const results = q ? all.filter(i => i.label.toLowerCase().includes(q)) : all.slice(0, 40);
  paletteCurrentResults = results.slice(0, 40);
  paletteActiveIndex = paletteCurrentResults.length ? 0 : -1;
  renderPaletteResults();
}

function renderPaletteResults(){
  const wrap = document.getElementById('paletteResults');
  wrap.innerHTML = '';
  if(!paletteCurrentResults.length){
    wrap.innerHTML = '<div class="palette-empty">No matches.</div>';
    return;
  }
  paletteCurrentResults.forEach((item, i)=>{
    const row = document.createElement('div');
    row.className = 'palette-item' + (i === paletteActiveIndex ? ' active' : '');
    row.innerHTML = `<span>${escapeHtml(item.label)}</span><span class="p-type">${escapeHtml(item.type)}</span>`;
    row.addEventListener('mouseenter', ()=>{ paletteActiveIndex = i; renderPaletteResults(); });
    row.addEventListener('click', ()=> executeCommandItem(item));
    wrap.appendChild(row);
  });
}

function executeCommandItem(item){
  if(!item) return;
  closeCommandPalette();
  item.action();
}

