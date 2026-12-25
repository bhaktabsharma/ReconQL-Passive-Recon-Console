/* ---------- Saved Sessions ---------- */
function snapshotSession(name){
  return {
    id: uid(),
    name: name || `Session ${Object.keys(persist.sessions).length + 1}`,
    savedAt: Date.now(),
    domains: [...state.domains],
    viewDomain: state.viewDomain,
    engine: state.engine,
    dateFilter: state.dateFilter,
    customFrom: state.customFrom,
    customTo: state.customTo,
    activeCat: state.activeCat,
    workflowCompleted: [...persist.workflow.completed],
    checklistChecked: [...persist.checklist.checked],
    favorites: JSON.parse(JSON.stringify(persist.favorites)),
  };
}

function saveSession(name){
  const s = snapshotSession(name);
  s.schemaVersion = 1;
  persist.sessions[s.id] = s;
  savePersist(persist);
  showToast(`Session "${s.name}" saved.`);
  if(state.activeCat === 'sessions') renderPanel();
  renderStats();
}

function loadSession(id){
  const s = persist.sessions[id];
  if(!s) return;
  state.domains = [...(s.domains || [])];
  state.viewDomain = s.viewDomain || 'all';
  state.engine = s.engine || 'google';
  state.dateFilter = s.dateFilter || 'any';
  state.customFrom = s.customFrom || '';
  state.customTo = s.customTo || '';
  state.activeCat = s.activeCat || 'subdomains';
  persist.workflow.completed = [...(s.workflowCompleted || [])];
  persist.checklist.checked = [...(s.checklistChecked || [])];
  persist.favorites = JSON.parse(JSON.stringify(s.favorites || []));
  savePersist(persist);
  syncStaticControls();
  renderAll();
  showToast(`Session "${s.name}" loaded.`);
}

function renameSession(id){
  const s = persist.sessions[id];
  if(!s) return;
  const name = prompt('Rename session:', s.name);
  if(name === null) return;
  s.name = name.trim() || s.name;
  savePersist(persist);
  renderPanel();
}

function duplicateSession(id){
  const s = persist.sessions[id];
  if(!s) return;
  const copy = JSON.parse(JSON.stringify(s));
  copy.id = uid();
  copy.name = `${s.name} (copy)`;
  copy.savedAt = Date.now();
  persist.sessions[copy.id] = copy;
  savePersist(persist);
  renderPanel();
  showToast('Session duplicated.');
}

function deleteSession(id){
  const s = persist.sessions[id];
  if(!s) return;
  if(!confirm(`Delete session "${s.name}"? This cannot be undone.`)) return;
  delete persist.sessions[id];
  savePersist(persist);
  renderPanel();
  renderStats();
}

function exportSessionJSON(id){
  const s = persist.sessions[id];
  if(!s) return;
  exportSessionAs(id,'json');
}
function exportSessionAs(id, format){
  const s=persist.sessions[id]; if(!s) return;
  const safe=s.name.replace(/[^a-z0-9_-]/gi,'_');
  const data={schemaVersion:1,...s};
  let filename=`reconql-session-${safe}.${format}`, mime='application/json', content;
  if(format==='json') content=JSON.stringify(data,null,2);
  else if(format==='csv'){
    mime='text/csv';
    content=[['schemaVersion','name','targets','engine','dateFilter','savedAt','snapshot'],[1,s.name,(s.domains||[]).join('|'),s.engine||'',s.dateFilter||'',s.savedAt||'',JSON.stringify(data)]].map(row=>row.map(csvEscape).join(',')).join('\n');
  }else{
    mime='text/markdown'; filename=`reconql-session-${safe}.md`;
    content=`# Session: ${s.name}\n\n- Targets: ${(s.domains||[]).join(', ')||'none'}\n- Engine: ${s.engine||'google'}\n- Date filter: ${s.dateFilter||'any'}\n- Saved: ${formatDate(s.savedAt)}\n\n\`\`\`json\n${JSON.stringify(data,null,2)}\n\`\`\`\n`;
  }
  showPreview(`Session ${format.toUpperCase()} preview`,content,`Download ${format.toUpperCase()}`,()=>downloadFile(filename,content,mime));
}

function importSessionFromFile(file){
  if(file.size > 2_000_000){ showToast('Session import is limited to 2 MB.', 'warn'); return; }
  const reader = new FileReader();
  reader.onload = ()=>{
    try{
      let parsed;
      if(/\.csv$/i.test(file.name)){
        const rows=parseCsvRows(reader.result); const header=rows[0]||[]; const values=rows[1]||[];
        const row=Object.fromEntries(header.map((key,i)=>[key,values[i]||'']));
        if(row.schemaVersion && Number(row.schemaVersion)!==1) throw new Error('Unsupported CSV version');
        parsed=JSON.parse(row.snapshot||'null');
      }else if(/\.md$/i.test(file.name)) parsed=parseJsonMarkdown(reader.result);
      else parsed=JSON.parse(reader.result);
      if(!parsed || (parsed.schemaVersion != null && parsed.schemaVersion !== 1) || typeof parsed.name !== 'string' || !Array.isArray(parsed.domains) || !Array.isArray(parsed.favorites)){
        showToast('Unsupported session schema. Expected ReconQL session version 1.', 'warn');
        return;
      }
      showPreview('Review session import',JSON.stringify(parsed,null,2),'Import session',()=>{
        const s = { ...parsed, id: uid(), savedAt: Date.now(), schemaVersion:1 };
        persist.sessions[s.id] = s; savePersist(persist); renderPanel(); renderStats(); showToast(`Imported session "${s.name}".`);
      });
    }catch(e){
      showToast('Could not import — invalid session file.');
    }
  };
  reader.readAsText(file);
}

function parseJsonMarkdown(markdown){
  const match=String(markdown).match(/```json\s*\n([\s\S]*)\n```\s*$/i);
  if(!match) throw new Error('No JSON block found');
  return JSON.parse(match[1]);
}

function renderSessionsPanel(panel){
  const head = document.createElement('div');
  head.className = 'panel-head';
  head.innerHTML = `<div><h2>Saved Sessions</h2><p>Snapshot the current targets, engine, date filter, workflow progress, checklist, and favorites — restore any of it later.</p></div>`;
  panel.appendChild(head);

  const saveRow = document.createElement('div');
  saveRow.className = 'session-save-row';
  saveRow.innerHTML = `
    <input type="text" id="newSessionName" placeholder="Session name (optional)">
    <button class="btn primary" id="saveSessionBtn" type="button">Save current as session</button>
    <button class="btn" id="importSessionBtn" type="button">Import JSON</button>
  `;
  panel.appendChild(saveRow);
  document.getElementById('saveSessionBtn').addEventListener('click', ()=>{
    const name = document.getElementById('newSessionName').value.trim();
    saveSession(name);
    document.getElementById('newSessionName').value = '';
  });
  document.getElementById('importSessionBtn').addEventListener('click', ()=> document.getElementById('importSessionFile').click());

  const ids = Object.keys(persist.sessions).sort((a,b)=>persist.sessions[b].savedAt - persist.sessions[a].savedAt);
  if(!ids.length){
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'No saved sessions yet.';
    panel.appendChild(empty);
    return;
  }

  const list = document.createElement('div');
  list.className = 'session-list';
  ids.forEach(id=>{
    const s = persist.sessions[id];
    const row = document.createElement('div');
    row.className = 'session-row';
    row.innerHTML = `
      <div class="session-info">
        <strong>${escapeHtml(s.name)}</strong>
        <span>${escapeHtml((s.domains||[]).join(', ') || 'no targets')} · saved ${formatDate(s.savedAt)}</span>
      </div>
    `;
    const actions = document.createElement('div');
    actions.className = 'card-actions';
    const mk = (label, fn, cls) => { const b = document.createElement('button'); b.className = cls || 'btn'; b.type='button'; b.textContent = label; b.addEventListener('click', fn); return b; };
    actions.appendChild(mk('Load', ()=>loadSession(id), 'btn primary'));
    actions.appendChild(mk('Rename', ()=>renameSession(id)));
    actions.appendChild(mk('Duplicate', ()=>duplicateSession(id)));
    actions.appendChild(mk('JSON', ()=>exportSessionAs(id,'json')));
    actions.appendChild(mk('CSV', ()=>exportSessionAs(id,'csv')));
    actions.appendChild(mk('Markdown', ()=>exportSessionAs(id,'md')));
    actions.appendChild(mk('Delete', ()=>deleteSession(id), 'btn ghost'));
    row.appendChild(actions);
    list.appendChild(row);
  });
  panel.appendChild(list);
}

/* ---------- Favorites panel ---------- */
function renderFavoritesPanel(panel){
  const head = document.createElement('div');
  head.className = 'panel-head';
  head.innerHTML = `<div><h2>Favorites</h2><p>Starred queries from any category, plus any custom queries you\u2019ve favorited from the builder.</p></div>`;
  panel.appendChild(head);

  if(!persist.favorites.length){
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'No favorites yet — click the star on any query card to add one.';
    panel.appendChild(empty);
    return;
  }

  const c = ctxFor(currentTargets());
  const grid = document.createElement('div');
  grid.className = 'card-grid';
  persist.favorites.forEach(fav=>{
    let query, label, catId;
    if(fav.type === 'preset'){
      const cat = CATEGORIES.find(cc=>cc.id===fav.catId);
      const dork = cat && cat.dorks[fav.dorkIndex];
      if(!dork) return;
      query = dork.q(c); label = dork.t; catId = cat.id;
    } else {
      query = fav.query; label = fav.label; catId = 'custom';
    }
    const card = document.createElement('div');
    card.className = 'dork-card';
    const titleRow = document.createElement('div');
    titleRow.className = 'card-title-row';
    const h3 = document.createElement('h3'); h3.textContent = label;
    const rm = document.createElement('button');
    rm.className = 'star-btn on';
    rm.type = 'button';
    rm.title = 'Remove from favorites';
    rm.textContent = '★';
    rm.addEventListener('click', ()=> removeFavorite(fav.id));
    titleRow.appendChild(h3);
    titleRow.appendChild(rm);
    const qDiv = document.createElement('div'); qDiv.className = 'dork-query'; qDiv.textContent = query;
    const actions = makeCardActions(query, label, catId);
    card.appendChild(titleRow); card.appendChild(qDiv); card.appendChild(actions);
    grid.appendChild(card);
  });
  panel.appendChild(grid);
}

/* ---------- Search History panel ---------- */
function renderHistoryPanel(panel){
  const head = document.createElement('div');
  head.className = 'panel-head';
  head.innerHTML = `<div><h2>Search History</h2><p>The last ${persist.history.length} of up to 50 searches opened from this browser.</p></div>`;
  const right = document.createElement('div');
  right.className = 'panel-head-right';
  const exportBtn = document.createElement('button');
  exportBtn.className = 'copy-all'; exportBtn.type = 'button'; exportBtn.textContent = 'Export history';
  exportBtn.addEventListener('click', ()=>{
    const lines = persist.history.map(h=>`${formatDate(h.ts)} | ${h.engine} | ${h.target} | ${h.label} | ${h.query}`);
    downloadFile('reconql-history.txt', lines.join('\n'), 'text/plain');
  });
  const clearBtn = document.createElement('button');
  clearBtn.className = 'copy-all'; clearBtn.type = 'button'; clearBtn.textContent = 'Clear all';
  clearBtn.addEventListener('click', ()=>{
    if(!persist.history.length) return;
    if(confirm('Clear all search history? This cannot be undone.')){
      persist.history = [];
      savePersist(persist);
      renderPanel();
      renderStats();
    }
  });
  right.appendChild(exportBtn);
  right.appendChild(clearBtn);
  head.appendChild(right);
  panel.appendChild(head);

  if(!persist.history.length){
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'No searches opened yet in this browser.';
    panel.appendChild(empty);
    return;
  }

  const list = document.createElement('div');
  list.className = 'history-list';
  persist.history.forEach(h=>{
    const row = document.createElement('div');
    row.className = 'history-row';
    row.innerHTML = `
      <div class="history-meta">
        <span class="history-ts">${formatDate(h.ts)}</span>
        <span class="history-engine">${escapeHtml(h.engine)}</span>
        <span class="history-target">${escapeHtml(h.target)}</span>
      </div>
      <div class="dork-query">${escapeHtml(h.query)}</div>
    `;
    const actions = document.createElement('div');
    actions.className = 'card-actions';
    const copyBtn = document.createElement('button');
    copyBtn.className = 'btn'; copyBtn.type = 'button'; copyBtn.textContent = 'Copy';
    copyBtn.addEventListener('click', ()=>copyWithFeedback(h.query, copyBtn));
    const delBtn = document.createElement('button');
    delBtn.className = 'btn ghost'; delBtn.type = 'button'; delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', ()=>{
      persist.history = persist.history.filter(x=>x.id!==h.id);
      savePersist(persist);
      renderPanel();
      renderStats();
    });
    actions.appendChild(copyBtn);
    actions.appendChild(delBtn);
    row.appendChild(actions);
    list.appendChild(row);
  });
  panel.appendChild(list);
}

