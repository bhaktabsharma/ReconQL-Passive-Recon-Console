const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
function source(file) { return fs.readFileSync(path.join(root, file), 'utf8'); }
function run(file, setup = {}) {
  const context = vm.createContext({ URL, ...setup });
  vm.runInContext(`${source(file)}\n;globalThis.__exports={normalizeDomainTarget,csvEscape,escapeHtml,scopeRuleMatches,targetScopeWarnings,queryLengthWarning,parseCsvRows};`, context);
  return context.__exports;
}

test('every catalog category and query has a valid shape and renders a query', () => {
  const context = vm.createContext({});
  vm.runInContext(`${source('js/data.js')}\n;globalThis.__catalog={categories:CATEGORIES,tools:EXTERNAL_TOOLS,groups:GROUPS};`, context);
  const { categories, tools, groups } = context.__catalog;
  assert.equal(categories.length, 23);
  assert.equal(categories.reduce((n, cat) => n + cat.dorks.length, 0), 91);
  assert.equal(tools.length, 19);
  assert.equal(groups.length, 6);
  for (const cat of categories) {
    assert.ok(cat.id && cat.title && Array.isArray(cat.dorks), `invalid category ${cat.id}`);
    for (const dork of cat.dorks) {
      assert.equal(typeof dork.t, 'string');
      assert.equal(typeof dork.q, 'function');
      assert.equal(typeof dork.q({site:'site:example.com',wild:'site:*.example.com',mention:'"example.com"',first:'example.com',n:1}), 'string');
    }
  }
});

test('classic view scripts load together without global declaration conflicts', () => {
  const context=vm.createContext({ URL });
  vm.runInContext(source('js/data.js'),context);
  vm.runInContext(source('js/utils.js'),context);
  vm.runInContext(source('js/storage.js'),context);
  for(const file of fs.readdirSync(path.join(root,'js/views')).filter(f=>f.endsWith('.js')).sort()) {
    assert.doesNotThrow(()=>vm.runInContext(source(`js/views/${file}`),context),file);
  }
});

test('domain input normalizes IDNs and wildcards and rejects URLs and malformed names', () => {
  const { normalizeDomainTarget, scopeRuleMatches, targetScopeWarnings, queryLengthWarning } = run('js/utils.js');
  assert.equal(normalizeDomainTarget('*.Example.com'), '*.example.com');
  assert.equal(normalizeDomainTarget('bücher.de'), 'xn--bcher-kva.de');
  assert.equal(normalizeDomainTarget('https://example.com/path'), null);
  assert.equal(normalizeDomainTarget('not a domain'), null);
  assert.equal(normalizeDomainTarget('-bad.example.com'), null);
  assert.equal(scopeRuleMatches('app.example.com','example.com'), true);
  assert.equal(scopeRuleMatches('example.org','example.com'), false);
  assert.deepEqual(Array.from(targetScopeWarnings(['secret.example.com'],['example.com'],['secret.example.com'])), ['secret.example.com matches an excluded domain.']);
  assert.match(queryLengthWarning('x'.repeat(1900),'google'),/shortening/);
  assert.equal(queryLengthWarning('site:example.com','google'),'');
});

test('HTML values are escaped and CSV formula prefixes are neutralized', () => {
  const { escapeHtml, csvEscape, parseCsvRows } = run('js/utils.js');
  assert.equal(escapeHtml('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;');
  assert.match(csvEscape('=1+1'), /^'=1\+1$/);
  assert.match(csvEscape('  @SUM(A1:A2)'), /^'  @SUM/);
  assert.equal(csvEscape('safe'), 'safe');
  assert.deepEqual(Array.from(parseCsvRows('a,b\r\n"x,y","line1\nline2"'),row=>Array.from(row)),[['a','b'],['x,y','line1\nline2']]);
});

test('export schemas parse and pin supported schema versions',()=>{
  for(const file of ['schemas/catalog.schema.json','schemas/session.schema.json','schemas/finding.schema.json']) assert.doesNotThrow(()=>JSON.parse(source(file)),file);
  const session=JSON.parse(source('schemas/session.schema.json'));
  const finding=JSON.parse(source('schemas/finding.schema.json'));
  assert.equal(session.properties.schemaVersion.const,1);
  assert.equal(finding.properties.schemaVersion.const,1);
});

test('storage migrates legacy data and catches corrupt JSON and quota errors', () => {
  let data = { reconql_state_v1: JSON.stringify({favorites:[{id:'old'}],findings:[]}) };
  const context = vm.createContext({ localStorage: {
    getItem: key => data[key] || null,
    setItem: (key, value) => { if (key === 'reconql_state_v2' && context.failWrite) throw new Error('quota'); data[key] = value; },
  }, console: { warn() {} } });
  vm.runInContext(`${source('js/storage.js')}\n;globalThis.__exports={loadPersist,savePersist};`, context);
  const { loadPersist, savePersist } = context.__exports;
  assert.equal(loadPersist().favorites[0].id, 'old');
  data.reconql_state_v2 = '{broken';
  assert.deepEqual(Array.from(loadPersist().favorites), []);
  context.failWrite = true;
  assert.equal(savePersist({}), false);
});

test('AI starts disabled, omits context, and does not put Gemini keys in URLs', () => {
  const ai = source('js/arsenal-ai.js');
  assert.match(ai, /provider: 'disabled'/);
  assert.match(ai, /let includeContext = false/);
  assert.match(ai, /x-goog-api-key/);
  assert.doesNotMatch(ai, /generateContent\?key=/);
  assert.match(ai, /if \(!parsed\.aiOptIn\) parsed\.provider = 'disabled'/);
});

test('AI markdown and code blocks keep markup payloads inert', () => {
  const ai=source('js/arsenal-ai.js');
  const start=ai.indexOf('function renderMarkdown(md) {');
  const end=ai.indexOf('\n  const host = document.createElement',start);
  const context=vm.createContext({});
  vm.runInContext(`${ai.slice(start,end)}\n;globalThis.renderMarkdown=renderMarkdown;`,context);
  const html=context.renderMarkdown('Hello <img src=x onerror=alert(1)>\n\n```html\n<img src=x onerror=alert(1)>\n```');
  assert.doesNotMatch(html,/<img\s/i);
  assert.match(html,/&lt;img/);
  assert.match(html,/ai-code-wrap/);
});

test('session, finding, and custom category sinks escape user controlled values', () => {
  const render=fs.readdirSync(path.join(root,'js/views')).map(f=>source(`js/views/${f}`)).join('\n');
  assert.match(render,/escapeHtml\(s\.name\)/);
  assert.match(render,/escapeHtml\(f\.title\)/);
  assert.match(render,/escapeHtml\(f\.target\)/);
  assert.match(render,/escapeHtml\(cat\.title\)/);
  assert.match(render,/escapeHtml\(query\)/);
});
