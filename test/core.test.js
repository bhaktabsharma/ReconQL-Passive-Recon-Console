const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
function source(file) { return fs.readFileSync(path.join(root, file), 'utf8'); }
function run(file, setup = {}) {
  const context = vm.createContext({ URL, ...setup });
  vm.runInContext(`${source(file)}\n;globalThis.__exports={normalizeDomainTarget,csvEscape,escapeHtml};`, context);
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

test('domain input normalizes IDNs and wildcards and rejects URLs and malformed names', () => {
  const { normalizeDomainTarget } = run('js/utils.js');
  assert.equal(normalizeDomainTarget('*.Example.com'), '*.example.com');
  assert.equal(normalizeDomainTarget('bücher.de'), 'xn--bcher-kva.de');
  assert.equal(normalizeDomainTarget('https://example.com/path'), null);
  assert.equal(normalizeDomainTarget('not a domain'), null);
  assert.equal(normalizeDomainTarget('-bad.example.com'), null);
});

test('HTML values are escaped and CSV formula prefixes are neutralized', () => {
  const { escapeHtml, csvEscape } = run('js/utils.js');
  assert.equal(escapeHtml('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;');
  assert.match(csvEscape('=1+1'), /^'=1\+1$/);
  assert.match(csvEscape('  @SUM(A1:A2)'), /^'  @SUM/);
  assert.equal(csvEscape('safe'), 'safe');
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
