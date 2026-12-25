/*!
 * ArsenalAI Copilot v1.2.0 — Professional AI Assistant for bhaktabsharma Security Suite
 * Providers: Cyber-AI-Backend (Render + OpenRouter), Offline Smart Analyzer, Local Ollama, Gemini, OpenAI-Compatible.
 * Zero dependencies, Shadow DOM isolated, CSP-friendly (no inline scripts/eval).
 */
(function () {
  'use strict';

  if (window.__ARSENAL_AI_LOADED__) return;
  window.__ARSENAL_AI_LOADED__ = true;

  const STORAGE_KEY = 'arsenal_ai_settings_v1';
  const scriptEl = document.currentScript || document.querySelector('script[data-tool]');
  const TOOL_ID = (scriptEl && scriptEl.getAttribute('data-tool')) || 'bugbounty';

  const SUITE_LINKS = [
    { id: 'bugbounty', label: 'Bug Bounty Arsenal', url: 'https://bhaktabsharma.github.io/BugBountyArsenal/' },
    { id: 'reconql', label: 'ReconQL', url: 'https://bhaktabsharma.github.io/ReconQL-Passive-Recon-Console/' },
    { id: 'crawlspace', label: 'Crawlspace', url: 'https://bhaktabsharma.github.io/Crawlspace-Attack-Surface/' },
    { id: 'hashhunter', label: 'HashHunter', url: 'https://bhaktabsharma.github.io/HashHunter/' },
    { id: 'payloads', label: 'PayloadsArsenal', url: 'https://bhaktabsharma.github.io/PayloadsArsenal/' },
    { id: 'casefile', label: 'CaseFile', url: 'https://bhaktabsharma.github.io/CaseFile/' },
    { id: 'forensicsoc', label: 'ForensicSOC Arsenal', url: 'https://bhaktabsharma.github.io/ForensicSocArsenal/' },
  ];

  const OUTPUT_STYLE_RULE =
    'Format output cleanly with short headings, bullet points, and code blocks. Keep explanations concise and high-signal: lead with the direct answer/result, then a brief "Why it matters" explanation, and finish with concrete next steps.';

  const PROFILES = {
    bugbounty: {
      backendApp: 'bugbountyarsenal',
      name: 'Bug Bounty Arsenal',
      subtitle: '31 Web Security & Reporting Tools',
      systemPrompt:
        'You are a Senior AppSec & Bug Bounty Copilot inside Bug Bounty Arsenal (HTTP, CSP, JWT, OpenAPI, JS, crypto, and reporting tools). ' +
        OUTPUT_STYLE_RULE,
      quickActions: [
        { label: '⚡ Analyze Output', task: 'analyze', prompt: 'Analyze the current tool output. Give: (1) Key findings/weaknesses, (2) Brief explanation of impact, and (3) Concrete next test steps.' },
        { label: '📝 Draft Report', task: 'report', prompt: 'Draft a crisp HackerOne/Bugcrowd report (Title, Severity/CVSS, Summary, Steps to Reproduce, Impact, Fix) from the current context.' },
        { label: '🎯 Explain Risk', task: 'explain', prompt: 'Briefly explain the security risk, realistic attack path, and why it matters for the current finding.' },
        { label: '🔍 Next Pivots', task: 'learn', prompt: 'Suggest 4 high-signal follow-up tests or edge cases to check next based on this output.' },
      ],
    },
    reconql: {
      backendApp: 'reconql',
      name: 'ReconQL',
      subtitle: 'Passive Reconnaissance Console',
      systemPrompt:
        'You are an OSINT & Passive Reconnaissance Copilot inside ReconQL (23 search-operator categories). ' +
        'Craft accurate Google/GitHub/Shodan/Censys dorks and briefly explain what each operator uncovers. ' + OUTPUT_STYLE_RULE,
      quickActions: [
        { label: '🔎 Generate Dorks', task: 'analyze', prompt: 'Generate 6 targeted passive recon dorks (Google, GitHub, Shodan) for the target/goal in context, with a 1-line explanation for each.' },
        { label: '📖 Explain Operators', task: 'explain', prompt: 'Briefly explain how the current search operators work and what sensitive assets or misconfigurations they expose.' },
        { label: '🧭 Next Recon Pivot', task: 'learn', prompt: 'Suggest the next 4 passive recon pivots and which Crawlspace or Bug Bounty Arsenal tool to use next.' },
        { label: '🛡️ Scope & Noise Tips', task: 'summarize', prompt: 'Review the current queries and suggest refinements to reduce false positives and stay strictly in scope.' },
      ],
    },
    crawlspace: {
      backendApp: 'crawlspace',
      name: 'Crawlspace',
      subtitle: 'Attack-Surface & Candidate Discovery',
      systemPrompt:
        'You are an Attack Surface & Web Recon Copilot inside Crawlspace. ' +
        'Prioritize discovered candidates/endpoints by exploitability and give concise testing checklists. ' + OUTPUT_STYLE_RULE,
      quickActions: [
        { label: '🎯 Prioritize Targets', task: 'analyze', prompt: 'Rank the attack-surface candidates in context (High/Medium/Low impact) with a brief reason for each.' },
        { label: '✅ Test Checklist', task: 'report', prompt: 'Create a compact, actionable vulnerability testing checklist for the current candidate or endpoint.' },
        { label: '🔎 Scoped Dorks', task: 'learn', prompt: 'Suggest 5 scoped dork queries to expand on the current attack surface.' },
        { label: '⚠️ Parameter Risks', task: 'explain', prompt: 'List the top vulnerability classes (IDOR, SSRF, XSS, SQLi, Open Redirect) relevant to these endpoints/parameters and why.' },
      ],
    },
    hashhunter: {
      backendApp: 'hashhunter',
      name: 'HashHunter',
      subtitle: 'Hash Analysis & Crypto Workbench',
      systemPrompt:
        'You are a Cryptography & Password Security Copilot inside HashHunter. ' +
        'Identify hash formats, assess entropy/salt posture, and provide exact Hashcat (-m) / John commands with brief explanations. ' + OUTPUT_STYLE_RULE,
      quickActions: [
        { label: '🔐 Crack Strategy', task: 'analyze', prompt: 'Identify the likely hash algorithm(s), security weaknesses, and the fastest practical cracking strategy.' },
        { label: '💻 Hashcat / John', task: 'learn', prompt: 'Provide exact Hashcat (-m mode, attack mode, mask/rule) and John the Ripper commands for this hash context, with brief flag explanations.' },
        { label: '📊 Entropy & Risk', task: 'explain', prompt: 'Briefly assess the cryptographic strength, entropy, and salt/work-factor posture of the current input.' },
        { label: '🛡️ Secure Upgrade', task: 'report', prompt: 'Recommend modern hashing/crypto parameters (e.g. Argon2id) to remediate weak hashes.' },
      ],
    },
    payloads: {
      backendApp: 'payloadsarsenal',
      name: 'PayloadsArsenal',
      subtitle: 'Offline Payload Reference & Encoder',
      systemPrompt:
        'You are an Offensive Security Payload Specialist inside PayloadsArsenal. ' +
        'Explain payload mechanics concisely, adapt payloads to specific injection contexts, and explain WAF bypasses for authorized testing. ' + OUTPUT_STYLE_RULE,
      quickActions: [
        { label: '🔬 Explain Payload', task: 'explain', prompt: 'Briefly explain how the visible payload(s) execute and what parser/filter behavior they exploit.' },
        { label: '🧬 WAF Variants', task: 'analyze', prompt: 'Provide 4 context-aware variations or encoding chains for authorized WAF testing, with a 1-line note on each.' },
        { label: '🎯 Adapt Context', task: 'learn', prompt: 'Show how to adapt these payloads for HTML attributes, JS strings, JSON, or URLs.' },
        { label: '🛡️ Root-Cause Fix', task: 'summarize', prompt: 'Summarize the exact validation/encoding fix needed to block this payload class.' },
      ],
    },
    casefile: {
      backendApp: 'casefile',
      name: 'CaseFile',
      subtitle: 'Pentesting & DFIR Knowledgebase',
      systemPrompt:
        'You are a Technical Security Knowledgebase Copilot inside CaseFile (56+ pentesting & DFIR write-ups). ' +
        'Summarize write-ups crisply, extract MITRE ATT&CK TTPs, and highlight defensive takeaways. ' + OUTPUT_STYLE_RULE,
      quickActions: [
        { label: '📋 Summarize', task: 'summarize', prompt: 'Give a crisp summary of the current write-up: Initial Access, Escalation/Pivot, Impact, and Key Lesson.' },
        { label: '🗺️ Extract TTPs', task: 'analyze', prompt: 'Extract the attack chain, key commands, and map each step to MITRE ATT&CK technique IDs.' },
        { label: '🛡️ Detections & Fix', task: 'explain', prompt: 'List the top detection rules/log sources and remediation steps for the techniques in this write-up.' },
        { label: '🎓 Quick Quiz', task: 'learn', prompt: 'Generate 3 concise practical review questions (with hidden/brief answers) based on this write-up.' },
      ],
    },
    forensicsoc: {
      backendApp: 'forensicsoc',
      name: 'ForensicSOC Arsenal',
      subtitle: 'DFIR & SOC Investigation Platform',
      systemPrompt:
        'You are a Senior DFIR & SOC Tier-3 Analyst Copilot inside ForensicSOC Arsenal. ' +
        'Triage IOCs/logs concisely, map behaviors to MITRE ATT&CK, and provide actionable next investigation pivots. ' + OUTPUT_STYLE_RULE,
      quickActions: [
        { label: '🚨 Triage Artifact', task: 'analyze', prompt: 'Triage the current artifact, log, or IOC: highlight suspicious indicators, severity, and a brief assessment.' },
        { label: '🗺️ MITRE ATT&CK', task: 'explain', prompt: 'Map the observed behaviors/artifacts to MITRE ATT&CK tactics & techniques with brief justification.' },
        { label: '🔎 Next Pivots', task: 'learn', prompt: 'List the next 5 concrete DFIR/SOC checks (event IDs, processes, network/persistence artifacts) to confirm scope.' },
        { label: '📝 Incident Note', task: 'report', prompt: 'Draft a clean SOC triage note (Indicators, Assessment, Containment, Next Steps) from this context.' },
      ],
    },
  };

  const profile = PROFILES[TOOL_ID] || PROFILES.bugbounty;

  const DEFAULT_RENDER_URL = '';

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (!parsed.aiOptIn) parsed.provider = 'disabled';
        if (!parsed.rememberKeys && (parsed.geminiKey || parsed.openaiKey)) {
          const memoryKeys = { geminiKey: parsed.geminiKey || '', openaiKey: parsed.openaiKey || '' };
          saveSettings({ ...parsed, ...memoryKeys, rememberKeys: false });
          Object.assign(parsed, memoryKeys);
        }
        return parsed;
      }
    } catch (_) {}
    return {
      provider: 'disabled',
      renderUrl: '',
      ollamaUrl: 'http://localhost:11434',
      ollamaModel: 'llama3.2',
      geminiKey: '',
      geminiModel: 'gemini-2.5-flash',
      openaiUrl: 'https://api.openai.com/v1/chat/completions',
      openaiKey: '',
      openaiModel: 'gpt-4o-mini',
    };
  }

  function saveSettings(s) {
    try {
      const stored = { ...s };
      if (!stored.rememberKeys) {
        stored.geminiKey = '';
        stored.openaiKey = '';
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    } catch (_) {}
  }

  let settings = loadSettings();
  let customContext = null;
  let messages = [];
  let isOpen = false;
  let isExpanded = false;
  let showSettings = false;
  let includeContext = false;
  let isBusy = false;

  window.ArsenalAI = {
    setContext(ctx) {
      customContext = ctx;
      updateContextBadge();
    },
    clearContext() {
      customContext = null;
      updateContextBadge();
    },
    open() {
      setOpen(true);
    },
    close() {
      setOpen(false);
    },
    ask(promptText, task) {
      setOpen(true);
      handleSend(promptText, task);
    },
  };

  function grabPageContext() {
    if (customContext) {
      const str = typeof customContext === 'string' ? customContext : JSON.stringify(customContext, null, 2);
      return str.slice(0, 3500);
    }

    const parts = [];
    parts.push('Page: ' + (document.title || profile.name));

    const h1 = document.querySelector('h1, h2, .active, [aria-selected="true"]');
    if (h1 && h1.textContent) {
      parts.push('Active Section: ' + h1.textContent.trim().slice(0, 140));
    }

    const inputs = Array.from(document.querySelectorAll('textarea, input[type="text"], input[type="search"], input:not([type])'));
    const inputVals = [];
    for (const el of inputs) {
      if (el.closest('#arsenal-ai-host')) continue;
      const val = (el.value || '').trim();
      if (val && val.length > 1) {
        const label = el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.id || el.name || 'Input';
        inputVals.push(label + ': ' + val.slice(0, 600));
      }
      if (inputVals.length >= 4) break;
    }
    if (inputVals.length) parts.push('User Inputs:\n' + inputVals.join('\n'));

    const outputs = Array.from(
      document.querySelectorAll(
        'pre, .output, .result, #output, #result, [data-output], #payload-list, .payload-list, #content, .content, article, main'
      )
    );
    let outText = '';
    for (const el of outputs) {
      if (el.closest('#arsenal-ai-host')) continue;
      const t = (el.innerText || el.textContent || '').trim();
      if (t && t.length > 20) outText += t.slice(0, 1800) + '\n';
      if (outText.length >= 2500) break;
    }
    if (!outText && document.body) {
      const clone = document.body.cloneNode(true);
      const aiHost = clone.querySelector('#arsenal-ai-host');
      if (aiHost) aiHost.remove();
      outText = (clone.innerText || clone.textContent || '').trim().slice(0, 2200);
    }
    if (outText) parts.push('Visible Content/Output:\n' + outText.slice(0, 2500));

    return parts.join('\n\n').slice(0, 3500);
  }

  function runOfflineAnalyzer(userQuery, ctxText) {
    const combined = (userQuery + '\n' + (ctxText || '')).trim();
    const findings = [];

    const jwtMatch = combined.match(/eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*/);
    if (jwtMatch) {
      try {
        const segs = jwtMatch[0].split('.');
        const hdr = JSON.parse(atob(segs[0].replace(/-/g, '+').replace(/_/g, '/')));
        const pay = JSON.parse(atob(segs[1].replace(/-/g, '+').replace(/_/g, '/')));
        findings.push(
          `### JWT Detected\n` +
            `- **Algorithm:** \`${hdr.alg || 'unknown'}\` ${hdr.alg === 'none' ? '⚠️ CRITICAL: `alg: none`!' : ''}\n` +
            `- **Header:** \`${JSON.stringify(hdr)}\`\n` +
            `- **Claims:** \`${Object.keys(pay).join(', ')}\`\n` +
            `- **Next Checks:** Test \`alg: none\`, RS256→HS256 key confusion, weak HMAC brute-force (\`hashcat -m 16500\`), and \`kid\`/\`jku\` injection.`
        );
      } catch (_) {}
    }

    const md5 = combined.match(/\b[a-fA-F0-9]{32}\b/);
    const sha1 = combined.match(/\b[a-fA-F0-9]{40}\b/);
    const sha256 = combined.match(/\b[a-fA-F0-9]{64}\b/);
    const bcrypt = combined.match(/\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}/);
    if (bcrypt || sha256 || sha1 || md5) {
      const hashNotes = [];
      if (bcrypt) hashNotes.push('- **bcrypt** (`hashcat -m 3200`) — Slow KDF with built-in salt.');
      if (sha256) hashNotes.push('- **SHA-256** (64 hex chars, `hashcat -m 1400`) — Fast hash; check for salt.');
      if (sha1) hashNotes.push('- **SHA-1** (40 hex chars, `hashcat -m 100`) — Deprecated/weak.');
      if (md5) hashNotes.push('- **MD5 / NTLM** (32 hex chars, `hashcat -m 0` or `-m 1000`) — Fast/broken.');
      findings.push(`### Hash Pattern(s) Detected\n${hashNotes.join('\n')}`);
    }

    if (/content-security-policy/i.test(combined)) {
      const cspIssues = [];
      if (/unsafe-inline/i.test(combined)) cspIssues.push('`unsafe-inline` allows inline script execution (XSS risk).');
      if (/unsafe-eval/i.test(combined)) cspIssues.push('`unsafe-eval` allows `eval()` / `Function()` execution.');
      if (/\*\s|https:\s/i.test(combined)) cspIssues.push('Wildcard (`*` or `https:`) allows loading scripts from arbitrary origins.');
      findings.push(
        `### CSP Observations\n` +
          (cspIssues.length ? cspIssues.map((i) => `- ⚠️ ${i}`).join('\n') : '- CSP present. Audit `script-src`, `object-src`, and `base-uri` for CDN/JSONP bypasses.')
      );
    }

    const domainMatch = combined.match(/\b([a-z0-9-]+\.[a-z]{2,}(?:\.[a-z]{2,})?)\b/i);
    if (domainMatch && (TOOL_ID === 'reconql' || TOOL_ID === 'crawlspace' || /dork|recon|domain/i.test(userQuery))) {
      const d = domainMatch[1];
      findings.push(
        `### Quick Passive Dorks for \`${d}\`\n` +
          `- \`site:${d} ext:env OR ext:yml OR ext:json OR ext:bak\`\n` +
          `- \`site:${d} inurl:admin OR inurl:login OR inurl:api\`\n` +
          `- \`"${d}" (password OR secret OR api_key) site:github.com\``
      );
    }

    const header = `**Offline Smart Analyzer** · *${profile.name}*\n\n`;
    const body = findings.length
      ? findings.join('\n\n')
      : `Captured **${(ctxText || '').length} chars** from **${profile.name}**.\n\n` +
        `- Paste a JWT, hash, CSP header, payload, or target domain into the tool and click a quick action.\n` +
        `- Switch to **Cyber-AI-Backend (Render)** or **Local Ollama** in **⚙ Settings** for full generative analysis.`;

    return header + body;
  }

  async function callLLM(userText, ctxText, taskOverride) {
    if (settings.provider === 'disabled') {
      throw new Error('AI is disabled. Choose a provider in Settings to enable it.');
    }
    if (settings.provider === 'offline') {
      return runOfflineAnalyzer(userText, ctxText);
    }

    const contextBlock =
      includeContext && ctxText
        ? `\n\n--- ACTIVE TOOL CONTEXT (${profile.name}) ---\n${ctxText}\n--- END CONTEXT ---`
        : '';

    const fullUserMsg = userText + contextBlock;

    if (settings.provider === 'render') {
      const base = (settings.renderUrl || '').trim().replace(/\/+$/, '');
      if (!base) throw new Error('Set a backend URL in Settings before sending data.');
      const payload = { app: profile.backendApp || 'bugbountyarsenal', task: taskOverride || 'explain', input: fullUserMsg.slice(0, 9500) };
      if (!confirm(`Send this payload to ${base}/api/ai?\n\n${JSON.stringify(payload, null, 2)}`)) return 'Send cancelled.';
      const res = await fetch(`${base}/api/ai`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Cyber-AI-Backend error (${res.status}). Check Render URL or switch to Offline/Ollama in ⚙ Settings.`);
      }
      return data.output || 'No response from Cyber-AI-Backend.';
    }

    if (settings.provider === 'ollama') {
      const base = (settings.ollamaUrl || 'http://localhost:11434').replace(/\/+$/, '');
      const payload = {
        model: settings.ollamaModel || 'llama3.2',
        stream: false,
        messages: [
          { role: 'system', content: profile.systemPrompt },
          ...messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
          { role: 'user', content: fullUserMsg },
        ],
      };
      if (!confirm(`Send this payload to ${base}/api/chat?\n\n${JSON.stringify(payload, null, 2)}`)) return 'Send cancelled.';
      const res = await fetch(`${base}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`Ollama error (${res.status}). Ensure Ollama is running with OLLAMA_ORIGINS="*".`);
      const data = await res.json();
      return (data.message && data.message.content) || 'No response from Ollama.';
    }

    if (settings.provider === 'gemini') {
      if (!settings.geminiKey) throw new Error('Gemini API key is missing. Add it in ⚙ Settings.');
      const model = settings.geminiModel || 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      const payload = { systemInstruction: { parts: [{ text: profile.systemPrompt }] }, contents: [{ role: 'user', parts: [{ text: fullUserMsg }] }] };
      if (!confirm(`Send this payload to ${url}? Your API key will be sent in a request header.\n\n${JSON.stringify(payload, null, 2)}`)) return 'Send cancelled.';
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': settings.geminiKey },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 180)}`);
      }
      const data = await res.json();
      return (
        (data.candidates &&
          data.candidates[0] &&
          data.candidates[0].content &&
          data.candidates[0].content.parts &&
          data.candidates[0].content.parts.map((p) => p.text).join('')) ||
        'No response from Gemini.'
      );
    }

    if (settings.provider === 'openai') {
      const endpoint = settings.openaiUrl || 'https://api.openai.com/v1/chat/completions';
      const headers = { 'Content-Type': 'application/json' };
      if (settings.openaiKey) headers['Authorization'] = `Bearer ${settings.openaiKey}`;
      const payload = { model: settings.openaiModel || 'gpt-4o-mini', messages: [{ role: 'system', content: profile.systemPrompt }, ...messages.slice(-6).map((m) => ({ role: m.role, content: m.content })), { role: 'user', content: fullUserMsg }] };
      if (!confirm(`Send this payload to ${endpoint}?\n\n${JSON.stringify(payload, null, 2)}`)) return 'Send cancelled.';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: settings.openaiModel || 'gpt-4o-mini',
          messages: [
            { role: 'system', content: profile.systemPrompt },
            ...messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
            { role: 'user', content: fullUserMsg },
          ],
        }),
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`API error (${res.status}): ${errText.slice(0, 180)}`);
      }
      const data = await res.json();
      return (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || 'No response.';
    }

    throw new Error('Unknown provider selected.');
  }

  // Safe markdown renderer with tables, blockquotes, lists, headings, and code blocks
  function renderMarkdown(md) {
    const esc = (s) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    const blocks = [];
    let text = md.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
      const idx = blocks.length;
      blocks.push(
        `<div class="ai-code-wrap"><div class="ai-code-head"><span>${esc(lang || 'code')}</span><button class="ai-copy-code" data-code="${esc(code.trim())}">Copy</button></div><pre><code>${esc(code.trim())}</code></pre></div>`
      );
      return `@@CODE_BLOCK_${idx}@@`;
    });

    // Basic markdown table support
    text = text.replace(/((?:\|.*\|\n)+)/g, (tbl) => {
      const rows = tbl.trim().split('\n').filter((r) => !/^\|[\s:-]+\|$/.test(r.trim()));
      if (rows.length < 1) return tbl;
      const idx = blocks.length;
      const htmlRows = rows
        .map((r, ri) => {
          const cells = r.split('|').slice(1, -1).map((c) => c.trim());
          const tag = ri === 0 ? 'th' : 'td';
          return `<tr>${cells.map((c) => `<${tag}>${esc(c)}</${tag}>`).join('')}</tr>`;
        })
        .join('');
      blocks.push(`<div class="ai-table-wrap"><table>${htmlRows}</table></div>`);
      return `@@CODE_BLOCK_${idx}@@\n`;
    });

    text = esc(text)
      .replace(/^### (.*)$/gm, '<h4>$1</h4>')
      .replace(/^## (.*)$/gm, '<h3>$1</h3>')
      .replace(/^> (.*)$/gm, '<blockquote>$1</blockquote>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code class="ai-inline">$1</code>')
      .replace(/^\d+\. (.*)$/gm, '<li>$1</li>')
      .replace(/^- (.*)$/gm, '<li>$1</li>')
      .replace(/(<li>.*<\/li>\n?)+/g, (m) => `<ul>${m}</ul>`)
      .replace(/\n{2,}/g, '</p><p>')
      .replace(/\n/g, '<br>');

    text = `<p>${text}</p>`.replace(/<p><\/p>/g, '');
    blocks.forEach((b, i) => {
      text = text.replace(`@@CODE_BLOCK_${i}@@`, b);
    });
    return text;
  }

  const host = document.createElement('div');
  host.id = 'arsenal-ai-host';
  const shadow = host.attachShadow({ mode: 'open' });

  shadow.innerHTML = `
    <style>
      :host { all: initial; font-family: Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }
      * { box-sizing: border-box; }
      .fab {
        position: fixed; bottom: 20px; right: 20px; z-index: 2147483000;
        display: flex; align-items: center; gap: 8px;
        background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
        color: #f8fafc; border: 1px solid rgba(56,189,248,0.45);
        border-radius: 999px; padding: 10px 16px; font-size: 13px; font-weight: 600;
        cursor: pointer; box-shadow: 0 12px 28px rgba(0,0,0,0.45), 0 0 0 1px rgba(56,189,248,0.12);
        transition: transform .18s cubic-bezier(0.16,1,0.3,1), border-color .18s ease, box-shadow .18s ease;
      }
      .fab:hover { transform: translateY(-2px); border-color: #38bdf8; box-shadow: 0 16px 34px rgba(2,132,199,0.28); }
      .fab-dot { width: 8px; height: 8px; border-radius: 50%; background: #10b981; box-shadow: 0 0 10px #10b981; }
      .fab-kbd { font-size: 10px; color: #94a3b8; background: rgba(15,23,42,0.8); padding: 2px 6px; border-radius: 5px; border: 1px solid rgba(148,163,184,0.2); }
      .panel {
        position: fixed; bottom: 74px; right: 20px; z-index: 2147483000;
        width: min(450px, calc(100vw - 24px)); height: min(650px, calc(100vh - 96px));
        background: #0b1120;
        color: #e2e8f0; border: 1px solid rgba(148,163,184,0.22); border-radius: 16px;
        display: none; flex-direction: column; overflow: hidden;
        box-shadow: 0 28px 70px rgba(0,0,0,0.72);
        animation: aiSlideUp .2s cubic-bezier(0.16,1,0.3,1);
      }
      .panel.expanded { width: min(740px, calc(100vw - 32px)); height: min(82vh, calc(100vh - 96px)); }
      .panel.open { display: flex; }
      @keyframes aiSlideUp { from { opacity: 0; transform: translateY(12px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
      .head {
        display: flex; align-items: center; justify-content: space-between;
        padding: 12px 14px; background: linear-gradient(180deg, #0f172a 0%, #0b1120 100%);
        border-bottom: 1px solid rgba(148,163,184,0.16);
      }
      .head-title { display: flex; flex-direction: column; gap: 2px; }
      .head-title strong { font-size: 14px; color: #f8fafc; display: flex; align-items: center; gap: 7px; }
      .head-title span { font-size: 11px; color: #94a3b8; }
      .badge {
        font-size: 10px; padding: 2px 7px; border-radius: 999px;
        background: rgba(56,189,248,0.14); color: #38bdf8; border: 1px solid rgba(56,189,248,0.32);
        text-transform: uppercase; letter-spacing: .04em;
      }
      .head-actions { display: flex; gap: 4px; }
      .icon-btn {
        background: rgba(148,163,184,0.08); color: #cbd5e1; border: 1px solid transparent;
        border-radius: 8px; padding: 5px 8px; font-size: 12px; cursor: pointer; transition: all .15s ease;
      }
      .icon-btn:hover { background: rgba(56,189,248,0.16); color: #38bdf8; border-color: rgba(56,189,248,0.25); }
      .chips {
        display: flex; gap: 6px; padding: 9px 12px; overflow-x: auto;
        background: #0d1526; border-bottom: 1px solid rgba(148,163,184,0.12);
      }
      .chips::-webkit-scrollbar { height: 4px; }
      .chips::-webkit-scrollbar-thumb { background: rgba(148,163,184,0.25); border-radius: 4px; }
      .chip {
        white-space: nowrap; font-size: 11px; font-weight: 500; padding: 5px 11px; border-radius: 999px;
        background: rgba(56,189,248,0.1); color: #7dd3fc; border: 1px solid rgba(56,189,248,0.24);
        cursor: pointer; transition: all .15s ease;
      }
      .chip:hover { background: rgba(56,189,248,0.24); color: #fff; transform: translateY(-1px); }
      .ctx-bar {
        display: flex; align-items: center; justify-content: space-between;
        padding: 6px 12px; font-size: 11px; color: #94a3b8;
        background: #090e1a; border-bottom: 1px solid rgba(148,163,184,0.1);
      }
      .ctx-bar label { display: flex; align-items: center; gap: 6px; cursor: pointer; }
      .msgs { flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 12px; }
      .msgs::-webkit-scrollbar { width: 6px; }
      .msgs::-webkit-scrollbar-thumb { background: rgba(148,163,184,0.2); border-radius: 6px; }
      .msg { padding: 11px 13px; border-radius: 12px; font-size: 13px; line-height: 1.55; max-width: 96%; word-wrap: break-word; }
      .msg.user { align-self: flex-end; background: linear-gradient(135deg, #0369a1, #1e3a5f); color: #f8fafc; border: 1px solid rgba(56,189,248,0.35); }
      .msg.assistant { align-self: flex-start; background: #111c33; color: #e2e8f0; border: 1px solid rgba(148,163,184,0.18); width: 100%; }
      .msg.error { background: rgba(239,68,68,0.12); border: 1px solid rgba(239,68,68,0.35); color: #fca5a5; }
      .msg.thinking { color: #94a3b8; font-style: italic; display: flex; align-items: center; gap: 8px; }
      .pulse { width: 8px; height: 8px; border-radius: 50%; background: #38bdf8; animation: aiPulse 1.1s infinite ease-in-out; }
      @keyframes aiPulse { 0%, 100% { opacity: 0.3; transform: scale(0.85); } 50% { opacity: 1; transform: scale(1.15); } }
      .msg h3, .msg h4 { margin: 10px 0 4px; color: #38bdf8; font-size: 13px; font-weight: 600; }
      .msg h3:first-child, .msg h4:first-child { margin-top: 2px; }
      .msg p { margin: 5px 0; }
      .msg ul { margin: 5px 0 7px 18px; padding: 0; }
      .msg li { margin-bottom: 3px; }
      .msg blockquote { margin: 6px 0; padding: 6px 10px; border-left: 3px solid #38bdf8; background: rgba(56,189,248,0.06); color: #cbd5e1; border-radius: 0 6px 6px 0; }
      .msg code.ai-inline { background: rgba(15,23,42,0.95); color: #34d399; padding: 1px 5px; border-radius: 4px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; border: 1px solid rgba(148,163,184,0.15); }
      .ai-code-wrap { margin: 8px 0; border-radius: 8px; overflow: hidden; border: 1px solid rgba(148,163,184,0.22); background: #060a14; }
      .ai-code-head { display: flex; justify-content: space-between; align-items: center; padding: 4px 10px; background: #0f172a; font-size: 11px; color: #94a3b8; }
      .ai-copy-code { background: transparent; border: 1px solid rgba(148,163,184,0.25); color: #cbd5e1; border-radius: 5px; padding: 2px 7px; font-size: 10px; cursor: pointer; }
      .ai-copy-code:hover { border-color: #38bdf8; color: #38bdf8; }
      .ai-code-wrap pre { margin: 0; padding: 10px; overflow-x: auto; font-size: 12px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; color: #e2e8f0; }
      .ai-table-wrap { overflow-x: auto; margin: 8px 0; }
      .ai-table-wrap table { width: 100%; border-collapse: collapse; font-size: 12px; }
      .ai-table-wrap th, .ai-table-wrap td { border: 1px solid rgba(148,163,184,0.2); padding: 5px 8px; text-align: left; }
      .ai-table-wrap th { background: #0f172a; color: #38bdf8; }
      .msg-foot { display: flex; justify-content: flex-end; margin-top: 6px; border-top: 1px solid rgba(148,163,184,0.08); padding-top: 4px; }
      .copy-msg { background: transparent; border: none; color: #94a3b8; font-size: 11px; cursor: pointer; padding: 2px 6px; border-radius: 4px; }
      .copy-msg:hover { color: #38bdf8; background: rgba(56,189,248,0.08); }
      .composer {
        display: flex; gap: 8px; padding: 10px 12px; background: #0f172a;
        border-top: 1px solid rgba(148,163,184,0.16);
      }
      .composer textarea {
        flex: 1; resize: none; height: 42px; max-height: 110px;
        background: #0b1120; color: #f8fafc; border: 1px solid rgba(148,163,184,0.25);
        border-radius: 9px; padding: 9px 11px; font-size: 13px; font-family: inherit;
      }
      .composer textarea:focus { outline: none; border-color: #38bdf8; box-shadow: 0 0 0 2px rgba(56,189,248,0.15); }
      .send-btn {
        background: linear-gradient(135deg, #0284c7, #0ea5e9); color: #fff; border: none; border-radius: 9px;
        padding: 0 15px; font-size: 13px; font-weight: 600; cursor: pointer; transition: opacity .15s ease;
      }
      .send-btn:hover { opacity: 0.92; }
      .send-btn:disabled { opacity: 0.45; cursor: not-allowed; }
      .settings { display: none; flex: 1; overflow-y: auto; padding: 14px; flex-direction: column; gap: 10px; font-size: 12px; }
      .settings.open { display: flex; }
      .field { display: flex; flex-direction: column; gap: 4px; }
      .field label { color: #94a3b8; font-weight: 600; }
      .field input, .field select {
        background: #0f172a; color: #f8fafc; border: 1px solid rgba(148,163,184,0.25);
        border-radius: 7px; padding: 8px; font-size: 12px;
      }
      .suite-links { margin-top: 8px; padding-top: 10px; border-top: 1px solid rgba(148,163,184,0.16); }
      .suite-links strong { display: block; margin-bottom: 6px; color: #cbd5e1; }
      .suite-grid { display: flex; flex-wrap: wrap; gap: 6px; }
      .suite-grid a {
        font-size: 11px; color: #7dd3fc; text-decoration: none; padding: 4px 8px;
        border-radius: 6px; background: rgba(56,189,248,0.1); border: 1px solid rgba(56,189,248,0.2);
      }
      .suite-grid a:hover { background: rgba(56,189,248,0.22); }
      .privacy-note { font-size: 11px; color: #94a3b8; background: rgba(16,185,129,0.08); border: 1px solid rgba(16,185,129,0.22); padding: 9px; border-radius: 8px; line-height: 1.45; }
    </style>

    <button class="fab" id="fab" title="Open AI Copilot (Ctrl+Shift+A)">
      <span class="fab-dot"></span>
      <span>AI Copilot</span>
      <span class="fab-kbd">Ctrl+Shift+A</span>
    </button>

    <div class="panel" id="panel" role="dialog" aria-label="Arsenal AI Copilot">
      <div class="head">
        <div class="head-title">
          <strong>${profile.name} <span class="badge" id="providerBadge">${settings.provider || 'render'}</span></strong>
          <span>${profile.subtitle}</span>
        </div>
        <div class="head-actions">
          <button class="icon-btn" id="btnExpand" title="Expand / Compact">⤢</button>
          <button class="icon-btn" id="btnSettings" title="AI Provider Settings">⚙</button>
          <button class="icon-btn" id="btnClear" title="Clear Chat">🗑</button>
          <button class="icon-btn" id="btnClose" title="Close">✕</button>
        </div>
      </div>

      <div class="chips" id="chips">
        ${profile.quickActions.map((a, i) => `<button class="chip" data-idx="${i}">${a.label}</button>`).join('')}
      </div>

      <div class="ctx-bar" id="ctxBar">
        <label><input type="checkbox" id="chkContext" /> Include active tool data (<span id="ctxLen">0</span> chars)</label>
        <button class="icon-btn" id="btnRefreshCtx" style="padding:2px 7px;font-size:10px;">Refresh</button>
      </div>

      <div class="msgs" id="msgs"></div>

      <div class="settings" id="settingsView">
        <div class="privacy-note">
          🔒 <strong>Privacy-First:</strong> Avoid sending private tokens or sensitive evidence to public endpoints. Use <strong>Offline</strong> or <strong>Local Ollama</strong> for sensitive JWTs, hashes, or IOCs.
        </div>
        <div class="field">
          <label>AI Provider</label>
          <select id="selProvider">
            <option value="disabled">Disabled (no AI requests)</option>
            <option value="render">Cyber-AI-Backend (Render + OpenRouter)</option>
            <option value="offline">Offline Smart Analyzer (Zero Network)</option>
            <option value="ollama">Local Ollama (http://localhost:11434)</option>
            <option value="gemini">Google Gemini (BYOK)</option>
            <option value="openai">OpenAI / Groq / Custom Proxy</option>
          </select>
        </div>
        <div class="field" id="grpRender">
          <label>Cyber-AI-Backend Render URL</label>
          <input id="inpRenderUrl" placeholder="https://cyber-ai-backend-dh7o.onrender.com" />
        </div>
        <div class="field" id="grpOllama">
          <label>Ollama URL &amp; Model</label>
          <input id="inpOllamaUrl" placeholder="http://localhost:11434" />
          <input id="inpOllamaModel" placeholder="llama3.2" />
        </div>
        <div class="field" id="grpGemini">
          <label>Gemini API Key &amp; Model</label>
          <input id="inpGeminiKey" type="password" placeholder="AIza..." />
          <input id="inpGeminiModel" placeholder="gemini-2.5-flash" />
        </div>
        <div class="field" id="grpOpenai">
          <label>Endpoint URL, API Key &amp; Model</label>
          <input id="inpOpenaiUrl" placeholder="https://api.openai.com/v1/chat/completions" />
          <input id="inpOpenaiKey" type="password" placeholder="sk-... (optional for custom proxy)" />
          <input id="inpOpenaiModel" placeholder="gpt-4o-mini" />
        </div>
        <div class="privacy-note"><label><input type="checkbox" id="chkRememberKeys" /> Remember API keys on this device</label><br>Keys are kept in memory by default. Remembering stores them in browser localStorage, where anyone with access to this browser profile can read them.</div>
        <button class="send-btn" id="btnSaveSettings" style="padding:10px;">Save &amp; Return to Chat</button>

        <div class="suite-links">
          <strong>bhaktabsharma Security Suite</strong>
          <div class="suite-grid">
            ${SUITE_LINKS.map((s) => `<a href="${s.url}" target="_blank" rel="noopener noreferrer">${s.label}</a>`).join('')}
          </div>
        </div>
      </div>

      <div class="composer" id="composer">
        <textarea id="inpPrompt" placeholder="Ask about this tool's output, or click a quick action..."></textarea>
        <button class="send-btn" id="btnSend">Ask</button>
      </div>
    </div>
  `;

  document.body.appendChild(host);

  const $ = (id) => shadow.getElementById(id);
  const fab = $('fab');
  const panel = $('panel');
  const msgsEl = $('msgs');
  const settingsView = $('settingsView');
  const composer = $('composer');
  const chipsEl = $('chips');
  const ctxBar = $('ctxBar');
  const inpPrompt = $('inpPrompt');

  function setOpen(next) {
    isOpen = next;
    panel.classList.toggle('open', isOpen);
    if (isOpen) {
      updateContextBadge();
      if (messages.length === 0) {
        addMessage(
          'assistant',
          `Ready to assist with **${profile.name}** (*${profile.subtitle}*).\n\nClick a **quick action** above for instant structured output, or ask your own question below.`
        );
      }
      inpPrompt.focus();
    }
  }

  function updateContextBadge() {
    const ctx = grabPageContext();
    $('ctxLen').textContent = String(ctx.length);
  }

  function addMessage(role, content, isError) {
    if (role !== 'error') messages.push({ role, content });
    const div = document.createElement('div');
    div.className = `msg ${isError ? 'error' : role}`;
    if (role === 'user') div.textContent = content;
    else div.innerHTML = renderMarkdown(content);
    if (role === 'assistant' && !isError) {
      const foot = document.createElement('div');
      foot.className = 'msg-foot';
      const btn = document.createElement('button');
      btn.className = 'copy-msg';
      btn.textContent = 'Copy Markdown';
      btn.onclick = () => {
        navigator.clipboard.writeText(content).then(() => {
          btn.textContent = '✓ Copied';
          setTimeout(() => (btn.textContent = 'Copy Markdown'), 1400);
        });
      };
      foot.appendChild(btn);
      div.appendChild(foot);
    }
    div.querySelectorAll('.ai-copy-code').forEach((b) => {
      b.addEventListener('click', () => {
        navigator.clipboard.writeText(b.getAttribute('data-code') || '').then(() => {
          b.textContent = 'Copied';
          setTimeout(() => (b.textContent = 'Copy'), 1200);
        });
      });
    });
    msgsEl.appendChild(div);
    msgsEl.scrollTop = msgsEl.scrollHeight;
  }

  async function handleSend(overrideText, taskOverride) {
    if (isBusy) return;
    const text = (overrideText || inpPrompt.value || '').trim();
    if (!text) return;
    if (!overrideText) inpPrompt.value = '';

    addMessage('user', text);
    isBusy = true;
    $('btnSend').disabled = true;
    $('btnSend').textContent = '...';

    const thinking = document.createElement('div');
    thinking.className = 'msg assistant thinking';
    const pulse = document.createElement('span'); pulse.className = 'pulse';
    const label = document.createElement('span'); label.textContent = `Analyzing with ${settings.provider === 'render' ? 'Cyber-AI-Backend (may wake if idle)' : settings.provider}...`;
    thinking.append(pulse,label);
    msgsEl.appendChild(thinking);
    msgsEl.scrollTop = msgsEl.scrollHeight;

    try {
      const ctx = includeContext ? grabPageContext() : '';
      const reply = await callLLM(text, ctx, taskOverride);
      thinking.remove();
      addMessage('assistant', reply);
    } catch (err) {
      thinking.remove();
      addMessage('error', `**Error:** ${err.message || String(err)}`, true);
    } finally {
      isBusy = false;
      $('btnSend').disabled = false;
      $('btnSend').textContent = 'Ask';
    }
  }

  function syncSettingsUI() {
    $('selProvider').value = settings.provider || 'disabled';
    $('inpRenderUrl').value = settings.renderUrl || '';
    $('inpOllamaUrl').value = settings.ollamaUrl || '';
    $('inpOllamaModel').value = settings.ollamaModel || '';
    $('inpGeminiKey').value = settings.geminiKey || '';
    $('inpGeminiModel').value = settings.geminiModel || '';
    $('inpOpenaiUrl').value = settings.openaiUrl || '';
    $('inpOpenaiKey').value = settings.openaiKey || '';
    $('inpOpenaiModel').value = settings.openaiModel || '';
    $('chkRememberKeys').checked = !!settings.rememberKeys;
    $('providerBadge').textContent = settings.provider || 'render';

    const p = $('selProvider').value;
    $('grpRender').style.display = p === 'render' ? 'flex' : 'none';
    $('grpOllama').style.display = p === 'ollama' ? 'flex' : 'none';
    $('grpGemini').style.display = p === 'gemini' ? 'flex' : 'none';
    $('grpOpenai').style.display = p === 'openai' ? 'flex' : 'none';
  }

  function toggleSettings(force) {
    showSettings = typeof force === 'boolean' ? force : !showSettings;
    settingsView.classList.toggle('open', showSettings);
    msgsEl.style.display = showSettings ? 'none' : 'flex';
    composer.style.display = showSettings ? 'none' : 'flex';
    chipsEl.style.display = showSettings ? 'none' : 'flex';
    ctxBar.style.display = showSettings ? 'none' : 'flex';
    if (showSettings) syncSettingsUI();
  }

  fab.addEventListener('click', () => setOpen(!isOpen));
  $('btnClose').addEventListener('click', () => setOpen(false));
  $('btnExpand').addEventListener('click', () => {
    isExpanded = !isExpanded;
    panel.classList.toggle('expanded', isExpanded);
  });
  $('btnSettings').addEventListener('click', () => toggleSettings());
  $('selProvider').addEventListener('change', () => {
    const p = $('selProvider').value;
    $('grpRender').style.display = p === 'render' ? 'flex' : 'none';
    $('grpOllama').style.display = p === 'ollama' ? 'flex' : 'none';
    $('grpGemini').style.display = p === 'gemini' ? 'flex' : 'none';
    $('grpOpenai').style.display = p === 'openai' ? 'flex' : 'none';
  });
  $('btnSaveSettings').addEventListener('click', () => {
    settings = {
      provider: $('selProvider').value,
      aiOptIn: $('selProvider').value !== 'disabled',
      renderUrl: $('inpRenderUrl').value.trim(),
      ollamaUrl: $('inpOllamaUrl').value.trim(),
      ollamaModel: $('inpOllamaModel').value.trim(),
      geminiKey: $('inpGeminiKey').value.trim(),
      geminiModel: $('inpGeminiModel').value.trim(),
      openaiUrl: $('inpOpenaiUrl').value.trim(),
      openaiKey: $('inpOpenaiKey').value.trim(),
      openaiModel: $('inpOpenaiModel').value.trim(),
      rememberKeys: $('chkRememberKeys').checked,
    };
    saveSettings(settings);
    $('providerBadge').textContent = settings.provider;
    toggleSettings(false);
  });
  $('btnClear').addEventListener('click', () => {
    messages = [];
    msgsEl.innerHTML = '';
    addMessage('assistant', `Chat cleared. Ready for **${profile.name}**.`);
  });
  $('chkContext').addEventListener('change', (e) => {
    includeContext = e.target.checked;
  });
  $('btnRefreshCtx').addEventListener('click', updateContextBadge);
  $('btnSend').addEventListener('click', () => handleSend());
  inpPrompt.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  });
  chipsEl.querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const idx = Number(chip.getAttribute('data-idx'));
      const act = profile.quickActions[idx];
      if (act) handleSend(act.prompt, act.task);
    });
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
      e.preventDefault();
      setOpen(!isOpen);
    }
  });

  syncSettingsUI();
})();
