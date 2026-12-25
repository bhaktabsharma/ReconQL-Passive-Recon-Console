/* ---------- Panel dispatcher ---------- */
function badgeClass(signal){ return signal === 'high' ? 'high' : signal === 'med' ? 'med' : 'low'; }
function badgeText(signal){ return signal === 'high' ? 'High signal' : signal === 'med' ? 'Medium signal' : 'Low signal'; }

function renderPanel(){
  const panel = document.getElementById('panel');
  panel.innerHTML = '';

  const dispatch = {
    external: renderExternalPanel,
    templates: renderTemplatesPanel,
    github: renderGithubPanel,
    workflow: renderWorkflowPanel,
    checklist: renderChecklistPanel,
    favorites: renderFavoritesPanel,
    history: renderHistoryPanel,
    sessions: renderSessionsPanel,
    findings: renderFindingsPanel,
    timeline: renderTimelinePanel,
    launcher: renderLauncherPanel,
    assistant: renderAssistantPanel,
    operators: renderOperatorsPanel,
    custompacks: renderCustomPacksPanel,
  };

  if(dispatch[state.activeCat]){ dispatch[state.activeCat](panel); return; }
  renderCategoryPanel(panel);
}

function makeCardActions(query, label, catId, dorkIndex){
  const actions = document.createElement('div');
  actions.className = 'card-actions';

  const copyBtn = document.createElement('button');
  copyBtn.className = 'btn'; copyBtn.type = 'button'; copyBtn.textContent = 'Copy';
  copyBtn.addEventListener('click', ()=>copyWithFeedback(query, copyBtn));

  const openBtn = document.createElement('button');
  openBtn.className = 'btn primary'; openBtn.type = 'button'; openBtn.textContent = 'Open ↗';
  openBtn.addEventListener('click', ()=> openQuery(query, label, catId));

  actions.appendChild(copyBtn);
  actions.appendChild(openBtn);
  return actions;
}

function renderCategoryPanel(panel){
  const cat = allCategories().find(c=>c.id===state.activeCat) || CATEGORIES[0];
  state.activeCat = cat.id;
  const targets = currentTargets();
  const c = ctxFor(targets);

  if(!state.visitedCats.has(cat.id)){
    state.visitedCats.add(cat.id);
    logTimelineEvent('visit', `Started: ${cat.title}`);
  }

  const head = document.createElement('div');
  head.className = 'panel-head';
  head.innerHTML = `<div><h2>${escapeHtml(cat.num || '—')} — ${escapeHtml(cat.title)}</h2><p>${escapeHtml(cat.note || '')}</p></div>`;

  const right = document.createElement('div');
  right.className = 'panel-head-right';
  const badge = document.createElement('span');
  badge.className = 'badge ' + badgeClass(cat.signal);
  badge.textContent = badgeText(cat.signal);

  const runnerRow = document.createElement('div');
  runnerRow.className = 'runner-row';
  const mk = (label, count) => {
    const b = document.createElement('button');
    b.className = 'copy-all';
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', ()=> runCategoryBatch(cat, count));
    return b;
  };
  runnerRow.appendChild(mk('Open first 5', 5));
  runnerRow.appendChild(mk('Open first 10', 10));
  runnerRow.appendChild(mk('Open all', 'all'));
  const copyAllBtn = document.createElement('button');
  copyAllBtn.className = 'copy-all';
  copyAllBtn.type = 'button';
  copyAllBtn.textContent = 'Copy all';
  copyAllBtn.addEventListener('click', ()=>{
    const all = cat.dorks.map(d=>d.q(c)).join('\n');
    copyWithFeedback(all, copyAllBtn);
  });
  runnerRow.appendChild(copyAllBtn);

  right.appendChild(badge);
  right.appendChild(runnerRow);
  head.appendChild(right);

  const grid = document.createElement('div');
  grid.className = 'card-grid';
  const workbench = document.createElement('div');
  workbench.className = 'category-workbench';
  const inspector = document.createElement('aside');
  inspector.className = 'query-inspector';
  inspector.setAttribute('aria-live', 'polite');
  let firstQuery = null;
  cat.dorks.forEach((d, i)=>{
    const query = queryForDork(d, c, targets);
    if(!firstQuery) firstQuery = { d, query, index: i };
    const card = document.createElement('div');
    card.className = 'dork-card';
    card.dataset.query = query;
    card.dataset.title = d.t;
    card.dataset.cat = cat.id;
    card.addEventListener('mouseenter', ()=>{ state.lastCard = { query, title: d.t, catId: cat.id }; });

    const titleRow = document.createElement('div');
    titleRow.className = 'card-title-row';
    const h3 = document.createElement('h3'); h3.textContent = d.t;
    const star = document.createElement('button');
    star.className = 'star-btn' + (isFavorited(cat.id, i) ? ' on' : '');
    star.type = 'button';
    star.title = isFavorited(cat.id, i) ? 'Remove from favorites' : 'Add to favorites';
    star.textContent = isFavorited(cat.id, i) ? '★' : '☆';
    star.addEventListener('click', ()=> toggleFavorite(cat.id, i, d.t));
    titleRow.appendChild(h3);
    titleRow.appendChild(star);

    const tagRow = document.createElement('div');
    tagRow.className = 'finding-tags';
    (cat.tags || []).forEach(tag=>{
      const tagEl = document.createElement('span');
      tagEl.className = 'finding-tag';
      tagEl.textContent = tag;
      tagRow.appendChild(tagEl);
    });

    const tip = document.createElement('p');
    tip.className = 'dork-tip';
    tip.textContent = d.desc || '';

    const qDiv = document.createElement('div'); qDiv.className = 'dork-query'; qDiv.textContent = query;

    const warnings = validateQueryForEngine(query, state.engine);
    let warnEl = null;
    if(warnings.length){
      warnEl = document.createElement('div');
      warnEl.className = 'query-warning';
      warnEl.textContent = '⚠ ' + warnings.join(' ');
    }

    const actions = makeCardActions(query, d.t, cat.id, i);
    const inspectBtn = document.createElement('button');
    inspectBtn.type = 'button';
    inspectBtn.className = 'btn ghost';
    inspectBtn.textContent = 'Inspect';
    inspectBtn.setAttribute('aria-label', `Inspect ${d.t}`);
    inspectBtn.addEventListener('click', ()=>renderQueryInspector(inspector, cat, d, query, i, true));
    actions.appendChild(inspectBtn);

    if(d.gh){
      const ghA = document.createElement('button');
      ghA.className = 'btn ghost'; ghA.type = 'button'; ghA.textContent = 'GitHub code search ↗';
      ghA.addEventListener('click', ()=>{
        window.open(githubCodeUrl(query), '_blank', 'noopener,noreferrer');
        addHistory({ engine:'github', target: targets.join(', '), query, label: d.t, catId: cat.id });
      });
      actions.appendChild(ghA);
    }

    const whyBtn = document.createElement('button');
    whyBtn.className = 'btn ghost';
    whyBtn.type = 'button';
    whyBtn.textContent = 'Why this dork?';
    const whyPanel = document.createElement('div');
    whyPanel.className = 'why-panel';
    whyPanel.style.display = 'none';
    whyPanel.innerHTML = buildWhyPanelHtml(d, cat, query);
    whyBtn.addEventListener('click', ()=>{
      const showing = whyPanel.style.display !== 'none';
      whyPanel.style.display = showing ? 'none' : 'block';
      whyBtn.textContent = showing ? 'Why this dork?' : 'Hide explanation';
    });
    actions.appendChild(whyBtn);

    card.appendChild(titleRow);
    if((cat.tags || []).length) card.appendChild(tagRow);
    if(d.desc) card.appendChild(tip);
    card.appendChild(qDiv);
    if(warnEl) card.appendChild(warnEl);
    card.appendChild(actions);
    card.appendChild(whyPanel);
    grid.appendChild(card);
  });

  if(firstQuery) renderQueryInspector(inspector, cat, firstQuery.d, firstQuery.query, firstQuery.index);
  workbench.append(grid, inspector);

  panel.appendChild(head);
  panel.appendChild(workbench);
}

function renderQueryInspector(inspector, category, dork, query, index, showMobile=false){
  inspector.replaceChildren();
  inspector.classList.toggle('is-open', !!showMobile);
  const close=document.createElement('button'); close.type='button'; close.className='inspector-close'; close.textContent='Close inspector'; close.addEventListener('click',()=>inspector.classList.remove('is-open'));
  const title = document.createElement('h3'); title.textContent = dork.t;
  const desc = document.createElement('p'); desc.textContent = dork.desc || category.note || '';
  const preview = document.createElement('pre'); preview.className = 'inspector-query'; preview.textContent = query;
  const engineLabel = document.createElement('label'); engineLabel.textContent = 'Search engine';
  const engineSelect = document.createElement('select'); engineSelect.setAttribute('aria-label', 'Inspector search engine');
  [['google','Google'],['bing','Bing'],['ddg','DuckDuckGo']].forEach(([value,label])=>{
    const option=document.createElement('option'); option.value=value; option.textContent=label; option.selected=state.engine===value; engineSelect.appendChild(option);
  });
  engineSelect.addEventListener('change', ()=>{ state.engine=engineSelect.value; document.querySelectorAll('#engineOptions button').forEach(b=>b.classList.toggle('active',b.dataset.engine===state.engine)); renderPanel(); });
  const warnings = validateQueryForEngine(query, state.engine);
  const warning = document.createElement('p'); warning.className='query-warning'; warning.textContent=warnings.length ? `⚠ ${warnings.join(' ')}` : 'No compatibility warnings for this engine.';
  const actions=document.createElement('div'); actions.className='card-actions';
  const copy=document.createElement('button'); copy.type='button'; copy.className='btn'; copy.textContent='Copy query'; copy.addEventListener('click',()=>copyWithFeedback(query,copy));
  const save=document.createElement('button'); save.type='button'; save.className='btn'; save.textContent='Save favorite'; save.addEventListener('click',()=>toggleFavorite(category.id,index,dork.t));
  const open=document.createElement('button'); open.type='button'; open.className='btn primary'; open.textContent='Open search ↗'; open.addEventListener('click',()=>openQuery(query,dork.t,category.id));
  actions.append(copy,save,open);
  inspector.append(close,title,desc,engineLabel,engineSelect,preview,warning,actions);
}

/* ---------- "Why this dork?" explanation panel ---------- */
function buildWhyPanelHtml(dork, cat, query){
  const ops = detectOperators(query);
  const opsHtml = ops.length
    ? ops.map(o=>`<li><code>${escapeHtml(o.op)}</code> — ${escapeHtml(o.note)}</li>`).join('')
    : '<li>No indexed operators detected beyond plain keywords.</li>';
  const engineRow = ['google','bing','ddg'].map(e=>{
    const worst = ops.reduce((acc,o)=>{
      const s = o[e];
      if(s === 'dead' || s === 'no') return 'poor';
      if(s === 'partial' && acc !== 'poor') return 'partial';
      return acc;
    }, 'good');
    const label = e === 'ddg' ? 'DuckDuckGo' : e[0].toUpperCase()+e.slice(1);
    const cls = worst === 'good' ? 'high' : worst === 'partial' ? 'med' : 'low';
    const text = worst === 'good' ? 'Fully supported' : worst === 'partial' ? 'Partial support' : 'Not recommended';
    return `<span class="badge ${cls}">${label}: ${text}</span>`;
  }).join(' ');
  return `
    <div class="why-section"><strong>Purpose</strong><p>${escapeHtml(dork.desc || cat.note)}</p></div>
    <div class="why-section"><strong>Operators used</strong><ul>${opsHtml}</ul></div>
    <div class="why-section"><strong>Common false positives</strong><p>${escapeHtml(cat.falsePositives || 'Not documented for this category.')}</p></div>
    <div class="why-section"><strong>Supported engines</strong><div class="why-engines">${engineRow}</div></div>
    <div class="why-section"><strong>Example use case</strong><p>${escapeHtml(cat.note)}</p></div>
  `;
}

function runCategoryBatch(cat, count){
  const c = ctxFor(currentTargets());
  const list = count === 'all' ? cat.dorks : cat.dorks.slice(0, count);
  list.forEach((d, i)=>{
    setTimeout(()=>{
      const query = queryForDork(d, c, currentTargets());
      const url = engineUrl(state.engine, query, state.dateFilter, state.customFrom, state.customTo);
      window.open(url, '_blank', 'noopener,noreferrer');
      addHistory({ engine: state.engine, target: currentTargets().join(', '), query, label: d.t, catId: cat.id });
      if(i === list.length - 1){ renderStats(); if(state.activeCat==='history') renderPanel(); }
    }, i * state.openDelay);
  });
  showToast(`Opening ${list.length} ${list.length===1?'query':'queries'}, ${state.openDelay}ms apart — allow popups if your browser blocks extra tabs.`);
}

/* ---------- External Recon Tools panel ---------- */
function renderExternalPanel(panel){
  const targets = currentTargets();
  const head = document.createElement('div');
  head.className = 'panel-head';
  head.innerHTML = `<div><h2>External Recon Tools</h2><p>Passive-recon services that complement search-operator dorking — certificate transparency, historical crawl data, and exposed-service indexes. Tools marked <span class="badge low" style="vertical-align:middle;">Login</span> need a free account for full results.</p></div>`;
  panel.appendChild(head);

  const grid = document.createElement('div');
  grid.className = 'card-grid';
  EXTERNAL_TOOLS.forEach(tool=>{
    const card = document.createElement('div');
    card.className = 'tool-card';
    const h3 = document.createElement('h3');
    h3.textContent = tool.name;
    if(tool.login){
      const tag = document.createElement('span');
      tag.className = 'badge low';
      tag.style.marginLeft = '8px';
      tag.textContent = 'Login';
      h3.appendChild(tag);
    }
    const p = document.createElement('p'); p.textContent = tool.desc;
    const links = document.createElement('div'); links.className = 'tool-links';
    targets.forEach(d=>{
      const a = document.createElement('a');
      a.href = tool.url(d);
      a.target = '_blank'; a.rel = 'noopener';
      a.textContent = targets.length > 1 ? `${d} ↗` : 'Open ↗';
      a.addEventListener('click', ()=> addHistory({ engine: tool.name, target: d, query: tool.url(d), label: tool.name, catId:'external' }));
      links.appendChild(a);
    });
    card.appendChild(h3); card.appendChild(p); card.appendChild(links);
    grid.appendChild(card);
  });
  panel.appendChild(grid);
}

/* ---------- Search Templates panel ---------- */
function applyTemplate(item){
  state.scope = item.scope || 'target';
  state.filetypes = new Set(item.filetypes || []);
  document.getElementById('scopeSelect').value = state.scope;
  document.getElementById('mustInput').value = (item.must || []).join(', ');
  document.getElementById('inurlInput').value = (item.inurl || []).join(', ');
  document.getElementById('intitleInput').value = (item.intitle || []).join(', ');
  renderFiletypeChips();
  renderBuilder();
  document.getElementById('builderSection').scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block:'start' });
  showToast(`"${item.name}" template loaded into the builder.`);
}

function renderTemplatesPanel(panel){
  const head = document.createElement('div');
  head.className = 'panel-head';
  head.innerHTML = `<div><h2>Search Templates</h2><p>Ready-made keyword sets for the Custom Query Builder below — pick one to pre-fill scope, file types, and keywords, then adjust as needed.</p></div>`;
  panel.appendChild(head);

  const sections = [
    { key:'secrets', label:'Secrets' },
    { key:'cloud', label:'Cloud' },
    { key:'auth', label:'Authentication' },
    { key:'api', label:'API' },
  ];
  sections.forEach(sec=>{
    const h = document.createElement('div');
    h.className = 'nav-group-label';
    h.style.padding = '14px 2px 8px';
    h.textContent = sec.label;
    panel.appendChild(h);

    const grid = document.createElement('div');
    grid.className = 'chip-grid';
    TEMPLATES[sec.key].forEach(item=>{
      const b = document.createElement('button');
      b.className = 'template-chip';
      b.type = 'button';
      b.textContent = item.name;
      b.addEventListener('click', ()=> applyTemplate(item));
      grid.appendChild(b);
    });
    panel.appendChild(grid);
  });
}

/* ---------- GitHub Advanced Search panel ---------- */
function renderGithubPanel(panel){
  const head = document.createElement('div');
  head.className = 'panel-head';
  head.innerHTML = `<div><h2>GitHub Advanced Search</h2><p>Build a query using GitHub's own code/commit search qualifiers instead of Google's site: operator — more reliable for source-level searches.</p></div>`;
  panel.appendChild(head);

  const wrap = document.createElement('div');
  wrap.className = 'gh-builder';
  wrap.innerHTML = `
    <div class="builder-grid">
      <div class="builder-field"><label>Keywords</label><input type="text" id="ghKeywords" placeholder="api_key OR secret"></div>
      <div class="builder-field"><label>Organization (org:)</label><input type="text" id="ghOrg" placeholder="tesla"></div>
      <div class="builder-field"><label>Repository (repo:)</label><input type="text" id="ghRepo" placeholder="openai/openai-python"></div>
      <div class="builder-field"><label>User (user:)</label><input type="text" id="ghUser" placeholder="octocat"></div>
      <div class="builder-field"><label>Filename (filename:)</label><input type="text" id="ghFilename" placeholder=".env"></div>
      <div class="builder-field"><label>Extension (extension:)</label><input type="text" id="ghExtension" placeholder="yml"></div>
      <div class="builder-field"><label>Language (language:)</label><input type="text" id="ghLanguage" placeholder="javascript"></div>
      <div class="builder-field"><label>Path (path:)</label><input type="text" id="ghPath" placeholder=".github"></div>
      <div class="builder-field"><label>Fork (fork:)</label>
        <select id="ghFork"><option value="">any</option><option value="true">true</option><option value="false">false</option><option value="only">only</option></select>
      </div>
      <div class="builder-field"><label>Archived (archived:)</label>
        <select id="ghArchived"><option value="">any</option><option value="true">true</option><option value="false">false</option></select>
      </div>
      <div class="builder-field"><label>Author (commits — author:)</label><input type="text" id="ghAuthor" placeholder="jane-doe"></div>
      <div class="builder-field"><label>Committer (commits — committer:)</label><input type="text" id="ghCommitter" placeholder="jane-doe"></div>
      <div class="builder-field"><label>Commit hash (commits — hash:)</label><input type="text" id="ghHash" placeholder="a1b2c3d"></div>
      <div class="builder-field"><label>Merge commits (commits — merge:)</label>
        <select id="ghMerge"><option value="">any</option><option value="true">true</option><option value="false">false</option></select>
      </div>
    </div>
    <div class="builder-output">
      <div class="dork-query" id="ghQuery"></div>
      <div class="card-actions">
        <button class="btn" id="ghCopy" type="button">Copy</button>
        <button class="btn primary" id="ghOpenCode" type="button">Open in Code Search ↗</button>
        <button class="btn ghost" id="ghOpenCommits" type="button">Open in Commit Search ↗</button>
      </div>
    </div>
  `;
  panel.appendChild(wrap);

  const fieldIds = ['ghKeywords','ghOrg','ghRepo','ghUser','ghFilename','ghExtension','ghLanguage','ghPath','ghFork','ghArchived','ghAuthor','ghCommitter','ghHash','ghMerge'];
  const rebuild = ()=>{
    const fields = {
      keywords: v('ghKeywords'), org: v('ghOrg'), repo: v('ghRepo'), user: v('ghUser'),
      filename: v('ghFilename'), extension: v('ghExtension'), language: v('ghLanguage'), path: v('ghPath'),
      fork: v('ghFork'), archived: v('ghArchived'), author: v('ghAuthor'), committer: v('ghCommitter'),
      hash: v('ghHash'), merge: v('ghMerge'),
    };
    const query = buildGithubAdvancedQuery(fields) || 'site:github.com';
    document.getElementById('ghQuery').textContent = query;
    return query;
  };
  function v(id){ return document.getElementById(id).value; }

  fieldIds.forEach(id=> document.getElementById(id).addEventListener('input', rebuild));
  fieldIds.forEach(id=> document.getElementById(id).addEventListener('change', rebuild));

  document.getElementById('ghCopy').addEventListener('click', (e)=> copyWithFeedback(document.getElementById('ghQuery').textContent, e.currentTarget));
  document.getElementById('ghOpenCode').addEventListener('click', ()=>{
    const q = rebuild();
    window.open(githubSearchUrl(q, 'code'), '_blank', 'noopener,noreferrer');
    addHistory({ engine:'github', target: currentTargets().join(', '), query:q, label:'GitHub code search', catId:'github' });
  });
  document.getElementById('ghOpenCommits').addEventListener('click', ()=>{
    const q = rebuild();
    window.open(githubSearchUrl(q, 'commits'), '_blank', 'noopener,noreferrer');
    addHistory({ engine:'github', target: currentTargets().join(', '), query:q, label:'GitHub commit search', catId:'github' });
  });

  rebuild();
}

/* ---------- Recon Workflow panel ---------- */
function toggleWorkflowStep(id){
  const i = persist.workflow.completed.indexOf(id);
  const wasCompleting = i === -1;
  if(i > -1) persist.workflow.completed.splice(i, 1);
  else persist.workflow.completed.push(id);
  if(wasCompleting){
    const step = WORKFLOW_STEPS.find(s=>s.id===id);
    if(step) logTimelineEvent('workflow', `Workflow step done: ${step.label}`);
  }
  savePersist(persist);
  renderPanel();
  renderStats();
}

function renderWorkflowPanel(panel){
  const completed = persist.workflow.completed;
  const remaining = WORKFLOW_STEPS.filter(s=>!completed.includes(s.id));
  const estMinutes = remaining.reduce((sum,s)=>sum+s.est, 0);

  const head = document.createElement('div');
  head.className = 'panel-head';
  head.innerHTML = `<div><h2>Recon Workflow</h2><p>A suggested order for the recon phase. Click a step to jump to it; use the checkbox to mark it done. Progress is saved locally.</p></div>`;
  panel.appendChild(head);

  const summary = document.createElement('div');
  summary.className = 'workflow-summary';
  summary.innerHTML = `
    <div class="wf-stat"><span class="wf-num">${workflowPercent()}%</span><span>Overall progress</span></div>
    <div class="wf-stat"><span class="wf-num">${completed.length}</span><span>Completed steps</span></div>
    <div class="wf-stat"><span class="wf-num">${remaining.length}</span><span>Remaining steps</span></div>
    <div class="wf-stat"><span class="wf-num">~${estMinutes}m</span><span>Est. time remaining (rough guide)</span></div>
  `;
  panel.appendChild(summary);

  const bar = document.createElement('div');
  bar.className = 'progress-bar';
  bar.innerHTML = `<div class="progress-fill" style="width:${workflowPercent()}%"></div>`;
  panel.appendChild(bar);

  const list = document.createElement('div');
  list.className = 'workflow-steps';
  WORKFLOW_STEPS.forEach((s, i)=>{
    const done = completed.includes(s.id);
    const row = document.createElement('div');
    row.className = 'workflow-step' + (done ? ' done' : '');

    const check = document.createElement('button');
    check.className = 'wf-check';
    check.type = 'button';
    check.textContent = done ? '✓' : String(i+1);
    check.title = done ? 'Mark as not done' : 'Mark as done';
    check.addEventListener('click', (e)=>{ e.stopPropagation(); toggleWorkflowStep(s.id); });

    const label = document.createElement('button');
    label.className = 'wf-label';
    label.type = 'button';
    label.textContent = s.label;
    label.addEventListener('click', ()=> goToCategory(s.mapsTo));

    const est = document.createElement('span');
    est.className = 'wf-est';
    est.textContent = `~${s.est}m`;

    row.appendChild(check);
    row.appendChild(label);
    row.appendChild(est);
    list.appendChild(row);
  });
  panel.appendChild(list);
}

/* ---------- Recon Checklist panel ---------- */
function toggleChecklistItem(id){
  const i = persist.checklist.checked.indexOf(id);
  const wasChecking = i === -1;
  if(i > -1) persist.checklist.checked.splice(i, 1);
  else persist.checklist.checked.push(id);
  if(wasChecking){
    const item = CHECKLIST_ITEMS.find(c=>c.id===id);
    if(item) logTimelineEvent('checklist', `Checklist: ${item.label}`);
  }
  savePersist(persist);
  renderPanel();
  renderStats();
}

function renderChecklistPanel(panel){
  const checked = persist.checklist.checked;
  const head = document.createElement('div');
  head.className = 'panel-head';
  head.innerHTML = `<div><h2>Recon Checklist</h2><p>A flat pass/fail list for a final review before wrapping up. Persists locally per browser.</p></div>`;
  panel.appendChild(head);

  const bar = document.createElement('div');
  bar.className = 'progress-bar';
  bar.innerHTML = `<div class="progress-fill" style="width:${Math.round((checked.length/CHECKLIST_ITEMS.length)*100)}%"></div>`;
  panel.appendChild(bar);

  const list = document.createElement('div');
  list.className = 'checklist';
  CHECKLIST_ITEMS.forEach(item=>{
    const done = checked.includes(item.id);
    const row = document.createElement('label');
    row.className = 'checklist-item' + (done ? ' done' : '');
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = done;
    cb.addEventListener('change', ()=> toggleChecklistItem(item.id));
    const span = document.createElement('span');
    span.textContent = item.label;
    row.appendChild(cb);
    row.appendChild(span);
    list.appendChild(row);
  });
  panel.appendChild(list);
}

