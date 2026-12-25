const fs = require('node:fs');
const vm = require('node:vm');

const context = vm.createContext({});
vm.runInContext(fs.readFileSync('js/data.js', 'utf8') + '\n;globalThis.categories=CATEGORIES;', context);
const target = 'example.com';
const queryContext = {
  site: `site:${target}`,
  wild: `site:*.${target} -site:www.${target}`,
  mention: `"${target}"`,
  first: target,
  n: 1,
};
let markdown = '# Query reference\n\nGenerated from `js/data.js` for `example.com`.\n\n';
for (const category of context.categories) {
  markdown += `## ${category.title}\n\n`;
  for (const dork of category.dorks) {
    markdown += `- **${dork.t}** — \`${dork.q(queryContext).replaceAll('`', '\\`')}\`\n`;
  }
  markdown += '\n';
}
fs.writeFileSync('docs/queries.md', markdown);
