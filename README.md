# ReconQL

A static passive recon query workbench. Build, organize, preview, and export search-operator queries in your browser.

[Live demo](https://bhaktabsharma.github.io/ReconQL-Passive-Recon-Console/)

## Features

- 23 categories with 91 preset queries and 19 external reference tools
- Google, Bing, and DuckDuckGo query previews, custom builder, and command palette (`Ctrl/Cmd+K`)
- Local favorites, sessions, workflow progress, and a findings workspace
- JSON, CSV, Markdown, and print exports
- Works as static files; no build step, account, or API key is required

## Quick start

```bash
git clone https://github.com/bhaktabsharma/ReconQL-Passive-Recon-Console.git
cd ReconQL-Passive-Recon-Console
```

Open `index.html` directly, or run `python3 -m http.server 8080` and visit `http://localhost:8080`.

GitHub Pages: in **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save. The live demo link above was present in the repository README; its current availability has not been verified in this change.

## Worked workflow: `example.com`

1. Enter `example.com` and confirm that it is in your authorized scope.
2. Review the target preview and choose a search engine.
3. Open the Subdomain & Asset Mapping category and inspect a query before copying or opening it.
4. Save useful observations in Findings, then export a report.

```mermaid
flowchart LR
  A[Target input] --> B[Query template]
  B --> C[Preview and validate]
  C --> D[External search]
```

## Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl/Cmd + K` | Open the command palette |
| `Ctrl/Cmd + Enter` | Open the focused or first query |
| `Ctrl/Cmd + Shift + C` | Copy the focused or first query |
| `Ctrl/Cmd + S` | Save a session |
| `Ctrl/Cmd + /` or `?` | Show shortcuts |

## AI privacy

The optional assistant starts disabled. Choosing a provider opts in to using it; active page context is off unless enabled. Before sending, ReconQL shows the destination and payload for confirmation. API keys stay in memory by default; the explicit remember option saves them in this browser's local storage. Offline analysis makes no request. A hosted proxy, Gemini, OpenAI-compatible endpoint, or local Ollama sends the confirmed content to the selected destination.

## Limitations

Search indexes and operator support vary by engine. ReconQL does not scrape search engines or verify results. Use it only for targets you are authorized to assess. Target validation rejects URL-shaped inputs and accepts DNS names, IDNs, and wildcard names. Optional allowlist and exclusion rules warn when an entered target does not match; they do not verify ownership or block use.

Full generated query reference: [docs/queries.md](docs/queries.md).

Saved sessions and findings can be previewed before JSON, CSV, or Markdown export. JSON, CSV, and Markdown imports are schema-version checked where the format carries a version, then previewed before being added.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Report security issues privately using [SECURITY.md](SECURITY.md).

### ☕ Support This Project

If you find this project useful, consider supporting its development. Support is optional and helps maintain the project and create more free open-source cybersecurity and developer tools.

[![Buy Me a Coffee](https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png)](https://www.buymeacoffee.com/bhaktabsharma)

[Buy me a coffee](https://www.buymeacoffee.com/bhaktabsharma)

[![GitHub Sponsors](https://img.shields.io/badge/Sponsor-GitHub%20Sponsors-EA4AAA?logo=githubsponsors&logoColor=white)](https://github.com/sponsors/bhaktabsharma)

## License

MIT — see [LICENSE](LICENSE).
