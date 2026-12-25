/* ---------- Custom Query Builder ---------- */
function readList(id){
  return document.getElementById(id).value.split(',').map(s=>s.trim()).filter(Boolean);
}

function renderFiletypeChips(){
  const wrap = document.getElementById('filetypeChips');
  wrap.innerHTML = '';
  FILETYPES.forEach(ft=>{
    const chip = document.createElement('span');
    chip.className = 'chip' + (state.filetypes.has(ft) ? ' on' : '');
    chip.textContent = ft;
    chip.addEventListener('click', ()=>{
      if(state.filetypes.has(ft)) state.filetypes.delete(ft); else state.filetypes.add(ft);
      renderFiletypeChips();
      renderBuilder();
    });
    wrap.appendChild(chip);
  });
}

function buildCustomQuery(){
  const targets = currentTargets();
  const parts = [];

  if(state.scope === 'target') parts.push(siteClause(targets));
  else if(state.scope !== 'none') parts.push(`site:${state.scope}`);
  if(state.scope !== 'target') parts.push(mentionClause(targets));

  if(state.filetypes.size){
    const fts = [...state.filetypes].map(f=>`filetype:${f}`).join(' OR ');
    parts.push(state.filetypes.size > 1 ? `(${fts})` : fts);
  }

  const must = readList('mustInput');
  if(must.length){
    const clause = must.map(w=> w.includes(' ') ? `intext:"${w}"` : `intext:${w}`).join(' OR ');
    parts.push(must.length > 1 ? `(${clause})` : clause);
  }

  const andTerms = readList('andInput');
  andTerms.forEach(w=> parts.push(w.includes(' ') ? `intext:"${w}"` : `intext:${w}`));

  const inurl = readList('inurlInput');
  if(inurl.length){
    const clause = inurl.map(w=>`inurl:${w.replace(/\s+/g,'')}`).join(' OR ');
    parts.push(inurl.length > 1 ? `(${clause})` : clause);
  }

  const intitle = readList('intitleInput');
  if(intitle.length){
    const clause = intitle.map(w=> w.includes(' ') ? `intitle:"${w}"` : `intitle:${w}`).join(' OR ');
    parts.push(intitle.length > 1 ? `(${clause})` : clause);
  }

  const exclude = readList('excludeInput');
  exclude.forEach(w=> parts.push(w.includes(' ') ? `-intext:"${w}"` : `-intext:${w}`));

  const t1 = document.getElementById('aroundTerm1').value.trim();
  const t2 = document.getElementById('aroundTerm2').value.trim();
  const dist = document.getElementById('aroundDistance').value.trim();
  if(t1 && t2) parts.push(`"${t1}" AROUND(${dist || 5}) "${t2}"`);

  const before = document.getElementById('beforeDateInput').value;
  const after = document.getElementById('afterDateInput').value;
  if(before) parts.push(`before:${before}`);
  if(after) parts.push(`after:${after}`);

  const cache = document.getElementById('cacheInput').value.trim();
  if(cache) parts.push(`cache:${cache}`);

  const related = document.getElementById('relatedInput').value.trim();
  if(related) parts.push(`related:${related}`);

  return parts.filter(Boolean).join(' ') || siteClause(targets);
}

function renderBuilder(){
  const query = buildCustomQuery();
  document.getElementById('builderQuery').textContent = query;
  document.getElementById('builderOpen').href = engineUrl(state.engine, query, state.dateFilter, state.customFrom, state.customTo);
  const warnings = validateQueryForEngine(query, state.engine);
  const warnEl = document.getElementById('builderWarning');
  if(warnEl){
    warnEl.textContent = warnings.length ? '⚠ ' + warnings.join(' ') : '';
    warnEl.style.display = warnings.length ? 'block' : 'none';
  }
}

/* ---------- Advanced Export ---------- */
function collectFullReconData(){
  const targets = currentTargets();
  const c = ctxFor(targets);
  const categories = allCategories().map(cat=>({
    id: cat.id, title: cat.title, num: cat.num,
    dorks: cat.dorks.map(d=>({ title: d.t, query: queryForDork(d,c,targets) })),
  }));
  return {
    tool: 'ReconQL',
    generatedAt: new Date().toISOString(),
    targets,
    engine: state.engine,
    workflowProgress: `${persist.workflow.completed.length}/${WORKFLOW_STEPS.length} (${workflowPercent()}%)`,
    checklistProgress: `${persist.checklist.checked.length}/${CHECKLIST_ITEMS.length}`,
    categories,
  };
}

function toPlainText(data){
  const lines = [
    `ReconQL recon set — ${data.targets.join(', ')}`,
    `Generated: ${data.generatedAt}`,
    `Engine: ${data.engine}`,
    `Workflow: ${data.workflowProgress}`,
    `Checklist: ${data.checklistProgress}`,
    '',
  ];
  data.categories.forEach(cat=>{
    lines.push(`## ${cat.num} ${cat.title}`);
    cat.dorks.forEach(d=> lines.push(`${d.title}: ${d.query}`));
    lines.push('');
  });
  return lines.join('\n');
}

function toMarkdown(data){
  const lines = [
    '# ReconQL Recon Set', '',
    `**Targets:** ${data.targets.join(', ')}  `,
    `**Generated:** ${data.generatedAt}  `,
    `**Engine:** ${data.engine}  `,
    `**Workflow progress:** ${data.workflowProgress}  `,
    `**Checklist progress:** ${data.checklistProgress}`,
    '',
  ];
  data.categories.forEach(cat=>{
    lines.push(`## ${cat.num} ${cat.title}`, '', '| Query | Search |', '|---|---|');
    cat.dorks.forEach(d=> lines.push(`| ${d.title} | \`${d.query.replace(/\|/g,'\\|')}\` |`));
    lines.push('');
  });
  return lines.join('\n');
}

function toCsv(data){
  const rows = [['category','query_title','query']];
  data.categories.forEach(cat=> cat.dorks.forEach(d=> rows.push([cat.title, d.title, d.query])));
  return rows.map(r=>r.map(csvEscape).join(',')).join('\n');
}

function toHtmlReport(data){
  const catsHtml = data.categories.map(cat=>`
    <section>
      <h2>${escapeHtml(cat.num)} — ${escapeHtml(cat.title)}</h2>
      <table>
        <thead><tr><th>Query</th><th>Search</th></tr></thead>
        <tbody>${cat.dorks.map(d=>`<tr><td>${escapeHtml(d.title)}</td><td><code>${escapeHtml(d.query)}</code></td></tr>`).join('')}</tbody>
      </table>
    </section>`).join('');
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>ReconQL Report — ${escapeHtml(data.targets.join(', '))}</title>
<style>
body{font-family:-apple-system,"Segoe UI",Inter,sans-serif;max-width:960px;margin:40px auto;padding:0 20px;color:#1a1f26;}
h1{margin-bottom:4px;} .meta{color:#5c6773;font-size:14px;margin-bottom:24px;}
h2{margin-top:36px;border-bottom:1px solid #ddd;padding-bottom:6px;font-size:18px;}
table{width:100%;border-collapse:collapse;margin-top:10px;}
th,td{text-align:left;padding:8px 10px;border-bottom:1px solid #eee;font-size:13px;vertical-align:top;}
th{color:#5c6773;font-weight:600;}
code{font-family:"JetBrains Mono",monospace;background:#f4f4f4;padding:2px 5px;border-radius:3px;word-break:break-word;}
</style></head><body>
<h1>ReconQL Recon Report</h1>
<div class="meta">Targets: ${escapeHtml(data.targets.join(', '))} &middot; Generated: ${escapeHtml(data.generatedAt)} &middot; Engine: ${escapeHtml(data.engine)} &middot; Workflow: ${escapeHtml(data.workflowProgress)} &middot; Checklist: ${escapeHtml(data.checklistProgress)}</div>
${catsHtml}
</body></html>`;
}

function exportAs(format){
  const data = collectFullReconData();
  const targetLabel = (data.targets.join('_').replace(/[^a-z0-9_.-]/gi,'') || 'reconql').slice(0,60);
  if(format === 'copy'){
    return showPreview('Recon set copy preview',toPlainText(data),'Copy',()=>copyTextToClipboard(toPlainText(data)).then(()=>showToast('Full recon set copied to clipboard.')));
  }
  const variants={txt:[toPlainText(data),'text/plain'],md:[toMarkdown(data),'text/markdown'],json:[JSON.stringify(data,null,2),'application/json'],csv:[toCsv(data),'text/csv'],html:[toHtmlReport(data),'text/html']};
  if(variants[format]){
    const [content,mime]=variants[format];
    return showPreview(`${format.toUpperCase()} export preview`,content,`Download ${format.toUpperCase()}`,()=>downloadFile(`reconql-${targetLabel}.${format}`,content,mime));
  }
}

/* ---------- Sync static controls after a session load ---------- */
function syncStaticControls(){
  document.getElementById('domainInput').value = state.domains.join('\n');
  [...document.querySelectorAll('#engineOptions button')].forEach(b=>{
    b.classList.toggle('active', b.dataset.engine === state.engine);
  });
  document.getElementById('dateFilterSelect').value = state.dateFilter;
  document.getElementById('customFromInput').value = state.customFrom || '';
  document.getElementById('customToInput').value = state.customTo || '';
  document.getElementById('customDateRow').style.display = state.dateFilter === 'custom' ? 'flex' : 'none';
}

/* ---------- Master render ---------- */
function renderAll(){
  renderDomainChips();
  renderScopeWarnings();
  renderViewToggle();
  renderStats();
  renderSidebar();
  renderPanel();
  renderBuilder();
}
