/* ---------- Recon Timeline ---------- */
function logTimelineEvent(type, label){
  persist.timeline.unshift({ id: uid(), ts: Date.now(), type, label });
  if(persist.timeline.length > 100) persist.timeline.length = 100;
  savePersist(persist);
}

function renderTimelinePanel(panel){
  const head = document.createElement('div');
  head.className = 'panel-head';
  head.innerHTML = `<div><h2>Recon Timeline</h2><p>A milestone log for this engagement — first visit to each category, workflow steps completed, checklist items ticked, and findings logged.</p></div>`;
  panel.appendChild(head);

  if(!persist.timeline.length){
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'Nothing logged yet — visit a category or complete a workflow step to start the timeline.';
    panel.appendChild(empty);
    return;
  }

  const list = document.createElement('div');
  list.className = 'timeline-list';
  persist.timeline.forEach(ev=>{
    const row = document.createElement('div');
    row.className = 'timeline-row';
    row.innerHTML = `<span class="timeline-ts">${formatDate(ev.ts)}</span><span class="timeline-label">${escapeHtml(ev.label)}</span><span class="timeline-type">${escapeHtml(ev.type)}</span>`;
    list.appendChild(row);
  });
  panel.appendChild(list);
}

/* ---------- Integrated Tool Launcher ---------- */
function renderLauncherPanel(panel){
  const targets = currentTargets();
  const head = document.createElement('div');
  head.className = 'panel-head';
  head.innerHTML = `<div><h2>Integrated Tool Launcher</h2><p>Copy-ready commands for standard recon CLI tools, using each tool's own default usage with your target substituted in. Run them in your own terminal — nothing executes from the browser.</p></div>`;
  panel.appendChild(head);

  const grid = document.createElement('div');
  grid.className = 'card-grid';
  TOOL_COMMANDS.forEach(tool=>{
    const cmd = tool.cmd(targets[0] || DEFAULT_TARGET);
    const card = document.createElement('div');
    card.className = 'tool-cmd-card';
    const h3 = document.createElement('h3'); h3.textContent = tool.name;
    const p = document.createElement('p'); p.textContent = tool.desc;
    const qDiv = document.createElement('div'); qDiv.className = 'dork-query'; qDiv.textContent = cmd;
    const actions = document.createElement('div'); actions.className = 'card-actions';
    const copyBtn = document.createElement('button');
    copyBtn.className = 'btn'; copyBtn.type = 'button'; copyBtn.textContent = 'Copy command';
    copyBtn.addEventListener('click', ()=>copyWithFeedback(cmd, copyBtn));
    actions.appendChild(copyBtn);
    card.appendChild(h3); card.appendChild(p); card.appendChild(qDiv); card.appendChild(actions);
    grid.appendChild(card);
  });
  panel.appendChild(grid);

  const manualHead = document.createElement('div');
  manualHead.className = 'nav-group-label';
  manualHead.style.padding = '18px 2px 8px';
  manualHead.textContent = 'GUI tools (no CLI)';
  panel.appendChild(manualHead);

  const manualGrid = document.createElement('div');
  manualGrid.className = 'card-grid';
  MANUAL_TOOLS.forEach(tool=>{
    const note = tool.note(targets[0] || DEFAULT_TARGET);
    const card = document.createElement('div');
    card.className = 'tool-cmd-card';
    card.innerHTML = `<h3>${escapeHtml(tool.name)}</h3><p>${escapeHtml(tool.desc)}</p><div class="dork-query">${escapeHtml(note)}</div>`;
    manualGrid.appendChild(card);
  });
  panel.appendChild(manualGrid);
}

/* ---------- Recon Assistant (rule-based, not a live scan) ---------- */
function renderAssistantPanel(panel){
  const head = document.createElement('div');
  head.className = 'panel-head';
  head.innerHTML = `<div><h2>Recon Assistant</h2><p>Rule-based suggestions from your saved workflow progress — this reads your local checklist state, not a live scan of the target. For real tech-stack detection, use BuiltWith or httpx's <code>-tech-detect</code> from the tool launcher.</p></div>`;
  panel.appendChild(head);

  const remaining = WORKFLOW_STEPS.filter(s=>!persist.workflow.completed.includes(s.id));
  const box = document.createElement('div');
  box.className = 'assistant-box';
  if(!remaining.length){
    box.innerHTML = `<h3>Workflow complete</h3><p class="assistant-note">Every workflow step is marked done. Check the Recon Checklist for anything still unticked, or start logging Findings.</p>`;
  } else {
    const next = remaining.slice(0, 3);
    box.innerHTML = `<h3>Suggested next steps</h3>`;
    const ul = document.createElement('ul');
    ul.className = 'assistant-list';
    next.forEach(step=>{
      const li = document.createElement('li');
      const span = document.createElement('span');
      span.textContent = step.label;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = 'Go';
      btn.addEventListener('click', ()=> goToCategory(step.mapsTo));
      li.appendChild(span);
      li.appendChild(btn);
      ul.appendChild(li);
    });
    box.appendChild(ul);
  }
  panel.appendChild(box);

  const checklistRemaining = CHECKLIST_ITEMS.filter(c=>!persist.checklist.checked.includes(c.id));
  if(checklistRemaining.length){
    const box2 = document.createElement('div');
    box2.className = 'assistant-box';
    box2.innerHTML = `<h3>Unticked checklist items (${checklistRemaining.length})</h3><p class="assistant-note">${checklistRemaining.slice(0,6).map(c=>escapeHtml(c.label)).join(' · ')}${checklistRemaining.length>6 ? '…' : ''}</p>`;
    const goBtn = document.createElement('button');
    goBtn.className = 'btn';
    goBtn.type = 'button';
    goBtn.textContent = 'Open checklist';
    goBtn.addEventListener('click', ()=> goToCategory('checklist'));
    box2.appendChild(goBtn);
    panel.appendChild(box2);
  }
}

