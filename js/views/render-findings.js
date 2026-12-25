/* ---------- Findings Workspace ---------- */
function addFinding(data){
  const now = Date.now();
  const finding = {
    id: uid(),
    target: data.target || currentTargets()[0],
    title: data.title || 'Untitled finding',
    severity: SEVERITIES.includes(data.severity) ? data.severity : 'Info',
    status: STATUSES.includes(data.status) ? data.status : 'Open',
    tags: (data.tags || '').split(',').map(s=>s.trim()).filter(Boolean),
    notes: data.notes || '',
    createdAt: now,
    updatedAt: now,
  };
  persist.findings.unshift(finding);
  savePersist(persist);
  logTimelineEvent('finding', `Finding added: ${finding.title} (${finding.severity})`);
  renderStats();
  return finding;
}
function updateFinding(id, patch){
  const f = persist.findings.find(x=>x.id===id);
  if(!f) return;
  Object.assign(f, patch, { updatedAt: Date.now() });
  savePersist(persist);
}
function deleteFinding(id){
  if(!confirm('Delete this finding? This cannot be undone.')) return;
  persist.findings = persist.findings.filter(x=>x.id!==id);
  savePersist(persist);
  renderPanel();
  renderStats();
}

function findingsMarkdown(list){
  const lines = ['# ReconQL Findings', ''];
  list.forEach(f=>{
    lines.push(`## ${f.title}`, '', `- **Target:** ${f.target}`, `- **Severity:** ${f.severity}`, `- **Status:** ${f.status}`,
      `- **Tags:** ${f.tags.join(', ') || '—'}`, `- **Logged:** ${formatDate(f.createdAt)}`, '', f.notes || '_No notes._', '');
  });
  lines.push('## ReconQL import data','','```json',JSON.stringify({schemaVersion:1,findings:list},null,2),'```');
  return lines.join('\n');
}
function findingsCsv(list){
  const rows = [['schemaVersion','target','title','severity','status','tags','notes','createdAt']];
  list.forEach(f=> rows.push([1,f.target, f.title, f.severity, f.status, f.tags.join('|'), f.notes, f.createdAt]));
  return rows.map(r=>r.map(csvEscape).join(',')).join('\n');
}
function findingsHtml(list){
  const rows = list.map(f=>`
    <tr>
      <td>${escapeHtml(f.target)}</td>
      <td>${escapeHtml(f.title)}</td>
      <td><span class="sev">${escapeHtml(f.severity)}</span></td>
      <td>${escapeHtml(f.status)}</td>
      <td>${f.tags.map(escapeHtml).join(', ')}</td>
      <td>${escapeHtml(f.notes).replace(/\n/g,'<br>')}</td>
    </tr>`).join('');
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>ReconQL Findings Report</title>
<style>
body{font-family:-apple-system,"Segoe UI",Inter,sans-serif;max-width:1000px;margin:40px auto;padding:0 20px;color:#1a1f26;}
h1{margin-bottom:4px;} .meta{color:#5c6773;font-size:13px;margin-bottom:20px;}
table{width:100%;border-collapse:collapse;} th,td{text-align:left;padding:8px 10px;border-bottom:1px solid #eee;font-size:12.5px;vertical-align:top;}
th{color:#5c6773;font-weight:600;} .sev{font-weight:600;}
@media print{ body{margin:0;} }
</style></head><body>
<h1>ReconQL Findings Report</h1>
<div class="meta">Generated ${new Date().toLocaleString()} · ${list.length} finding${list.length===1?'':'s'}</div>
<table><thead><tr><th>Target</th><th>Title</th><th>Severity</th><th>Status</th><th>Tags</th><th>Notes</th></tr></thead><tbody>${rows}</tbody></table>
</body></html>`;
}

function exportFindingsAs(format, list){
  const data = list || persist.findings;
  if(!data.length){ showToast('No findings to export yet.', 'warn'); return; }
  if(format === 'md') return showPreview('Findings Markdown preview', findingsMarkdown(data), 'Download Markdown', ()=>downloadFile('reconql-findings.md', findingsMarkdown(data), 'text/markdown'));
  if(format === 'json') return showPreview('Findings JSON preview', JSON.stringify({ schemaVersion: 1, findings: data }, null, 2), 'Download JSON', ()=>downloadFile('reconql-findings.json', JSON.stringify({ schemaVersion: 1, findings: data }, null, 2), 'application/json'));
  if(format === 'csv') return showPreview('Findings CSV preview', findingsCsv(data), 'Download CSV', ()=>downloadFile('reconql-findings.csv', findingsCsv(data), 'text/csv'));
  if(format === 'pdf'){
    return showPreview('Findings print preview', findingsHtml(data), 'Open print view', ()=>{
      const w = window.open('about:blank', '_blank');
      if(!w){ showToast('Pop-up blocked — allow pop-ups to export as PDF.', 'warn'); return; }
      w.opener=null;
      w.document.write(findingsHtml(data)); w.document.close(); w.onload = ()=>setTimeout(()=>w.print(),300);
    });
  }
}

function importFindingsFromFile(file){
  if(file.size > 2_000_000){ showToast('Findings import is limited to 2 MB.', 'warn'); return; }
  const reader=new FileReader();
  reader.onload=()=>{
    let parsed;
    try{
      if(/\.csv$/i.test(file.name)){
        const rows=parseCsvRows(reader.result), header=rows[0]||[];
        parsed={schemaVersion:1,findings:rows.slice(1).filter(row=>row.length>1).map(row=>{
          const item=Object.fromEntries(header.map((key,i)=>[key,row[i]||'']));
          return {schemaVersion:item.schemaVersion,target:item.target,title:item.title,severity:item.severity,status:item.status,tags:(item.tags||'').split('|').filter(Boolean),notes:item.notes||'',createdAt:Number(item.createdAt)||Date.now()};
        })};
      }else if(/\.md$/i.test(file.name)) parsed=parseJsonMarkdown(reader.result);
      else parsed=JSON.parse(reader.result);
    }catch(_){ showToast('Could not import — invalid or unsupported file.', 'warn'); return; }
    const rows=Array.isArray(parsed) ? parsed : parsed && parsed.findings;
    if(parsed && !Array.isArray(parsed) && parsed.schemaVersion != null && parsed.schemaVersion !== 1){ showToast('Unsupported findings schema version.','warn'); return; }
    if(!rows || (parsed.schemaVersion != null && parsed.schemaVersion !== 1) || !Array.isArray(rows)){
      showToast('Unsupported findings schema. Expected ReconQL finding version 1.', 'warn'); return;
    }
    const valid=rows.every(f=>f && (f.schemaVersion == null || Number(f.schemaVersion)===1) && typeof f.target==='string' && typeof f.title==='string' && SEVERITIES.includes(f.severity) && STATUSES.includes(f.status) && Array.isArray(f.tags) && f.tags.every(t=>typeof t==='string') && typeof f.notes==='string');
    if(!valid){ showToast('Findings file contains fields that do not match the supported schema.', 'warn'); return; }
    const preview=JSON.stringify({ schemaVersion:1, findings:rows },null,2);
    showPreview('Review findings import',preview,'Import findings',()=>{
      const now=Date.now();
      persist.findings.push(...rows.map(f=>({ ...f, id:uid(), createdAt:Number(f.createdAt)||now, updatedAt:now })));
      savePersist(persist); renderPanel(); renderStats(); showToast(`Imported ${rows.length} finding${rows.length===1?'':'s'}.`,'success');
    });
  };
  reader.readAsText(file);
}

function renderFindingsPanel(panel){
  const head = document.createElement('div');
  head.className = 'panel-head';
  head.innerHTML = `<div><h2>Findings Workspace</h2><p>Track what you've found as you go — severity, status, tags, and notes, all saved locally. Export when you're ready to write it up.</p></div>`;
  panel.appendChild(head);

  const targets = currentTargets();
  const form = document.createElement('div');
  form.className = 'finding-form';
  form.innerHTML = `
    <div class="builder-field"><label>Target</label><input type="text" id="fTarget" value="${escapeHtml(targets[0] || '')}"></div>
    <div class="builder-field"><label>Title</label><input type="text" id="fTitle" placeholder="Exposed .env with SMTP credentials"></div>
    <div class="builder-field"><label>Severity</label><select id="fSeverity">${SEVERITIES.map(s=>`<option value="${s}">${s}</option>`).join('')}</select></div>
    <div class="builder-field"><label>Status</label><select id="fStatus">${STATUSES.map(s=>`<option value="${s}">${s}</option>`).join('')}</select></div>
    <div class="builder-field"><label>Tags (comma separated)</label><input type="text" id="fTags" placeholder="secrets, env"></div>
    <div class="builder-field full-row"><label>Notes</label><textarea id="fNotes" placeholder="Contains SMTP credentials, found via dotenv leak dork…"></textarea></div>
    <div class="full-row"><button class="btn primary" id="fAddBtn" type="button">Add finding</button></div>
  `;
  panel.appendChild(form);
  document.getElementById('fAddBtn').addEventListener('click', ()=>{
    const title = document.getElementById('fTitle').value.trim();
    if(!title){ showToast('Give the finding a title first.', 'warn'); return; }
    addFinding({
      target: document.getElementById('fTarget').value.trim(),
      title, severity: document.getElementById('fSeverity').value, status: document.getElementById('fStatus').value,
      tags: document.getElementById('fTags').value, notes: document.getElementById('fNotes').value,
    });
    showToast('Finding added.', 'success');
    renderPanel();
  });

  if(!persist.findings.length){
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'No findings logged yet — add one above.';
    panel.appendChild(empty);
    return;
  }

  const exportRow = document.createElement('div');
  exportRow.className = 'card-actions';
  exportRow.style.marginBottom = '14px';
  [['Markdown','md'],['JSON','json'],['CSV','csv'],['PDF (print)','pdf']].forEach(([label,fmt])=>{
    const b = document.createElement('button');
    b.className = 'btn'; b.type = 'button'; b.textContent = label;
    b.addEventListener('click', ()=> exportFindingsAs(fmt));
    exportRow.appendChild(b);
  });
  const importBtn=document.createElement('button'); importBtn.className='btn'; importBtn.type='button'; importBtn.textContent='Import JSON'; importBtn.addEventListener('click',()=>document.getElementById('importFindingFile').click()); exportRow.appendChild(importBtn);
  panel.appendChild(exportRow);

  const list = document.createElement('div');
  list.className = 'finding-list';
  persist.findings.forEach(f=>{
    const card = document.createElement('div');
    card.className = 'finding-card';
    card.innerHTML = `
      <div class="finding-head">
        <div>
          <div class="finding-title">${escapeHtml(f.title)}</div>
          <div class="finding-target">${escapeHtml(f.target)}</div>
        </div>
        <div style="display:flex; gap:6px;">
          <span class="pill sev-${escapeHtml(f.severity)}">${escapeHtml(f.severity)}</span>
          <span class="pill">${escapeHtml(f.status)}</span>
        </div>
      </div>
      ${f.notes ? `<div class="finding-notes">${escapeHtml(f.notes)}</div>` : ''}
      ${f.tags.length ? `<div class="finding-tags">${f.tags.map(t=>`<span class="finding-tag">${escapeHtml(t)}</span>`).join('')}</div>` : ''}
    `;
    const actions = document.createElement('div');
    actions.className = 'card-actions';
    const delBtn = document.createElement('button');
    delBtn.className = 'btn ghost'; delBtn.type = 'button'; delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', ()=> deleteFinding(f.id));
    actions.appendChild(delBtn);
    card.appendChild(actions);
    list.appendChild(card);
  });
  panel.appendChild(list);
}

