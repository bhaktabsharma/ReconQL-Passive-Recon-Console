# Query reference

Generated from `js/data.js` for `example.com`.

## Subdomain & Asset Mapping

- **Wildcard subdomain sweep** — `site:*.example.com -site:www.example.com`
- **Non-production environments** — `site:example.com (inurl:dev OR inurl:staging OR inurl:test OR inurl:uat OR inurl:qa OR inurl:sandbox)`
- **Internal-facing panels** — `site:example.com (inurl:admin OR inurl:internal OR inurl:portal OR inurl:vpn OR inurl:intranet)`
- **Open directory listings** — `site:example.com intitle:"index of"`

## Git & Version Control Exposure

- **Exposed .git directory listing** — `site:example.com inurl:.git intitle:"index of"`
- **.git/config disclosure** — `site:example.com inurl:".git/config"`
- **Subversion metadata** — `site:example.com inurl:.svn/entries`
- **Mercurial / Bazaar remnants** — `site:example.com (inurl:.hg OR inurl:.bzr) intitle:"index of"`

## CI/CD & Deployment Artifacts

- **CI pipeline configs** — `site:example.com (inurl:.gitlab-ci.yml OR inurl:.travis.yml OR inurl:Jenkinsfile OR inurl:.circleci)`
- **GitHub Actions workflow secrets** — `site:github.com "example.com" filetype:yml inurl:.github/workflows intext:secrets.`
- **Dockerfile / compose leaks** — `site:example.com (filetype:yml OR filetype:dockerfile) intext:"docker-compose" intext:password`
- **Deployment shell scripts** — `site:example.com (filetype:sh OR filetype:ps1) intext:password`

## Scope & Policy Recon

- **security.txt disclosure policy** — `site:example.com inurl:security.txt`
- **robots.txt disallow hints** — `site:example.com inurl:robots.txt`
- **.well-known paths** — `site:example.com inurl:.well-known`

## Sensitive Config & Environment Files

- **Dotenv leaks** — `site:example.com filetype:env (intext:DB_PASSWORD OR intext:API_KEY OR intext:SECRET_KEY) -intext:example -intext:sample`
- **YAML / conf secrets** — `site:example.com (filetype:yml OR filetype:yaml OR filetype:conf OR filetype:ini) intext:password -intext:example`
- **Cloud credential JSON** — `site:example.com filetype:json (intext:aws_secret_access_key OR intext:private_key_id)`
- **Application properties** — `site:example.com filetype:properties intext:password`

## Credentials & Keys on Code Hosts

- **GitHub key/token mentions** — `site:github.com "example.com" (intext:api_key OR intext:secret OR intext:access_token) -intext:example -intext:sample -intext:test`
- **Raw GitHub content secrets** — `site:raw.githubusercontent.com "example.com" (filetype:env OR filetype:json OR filetype:yaml) (intext:api_key OR intext:secret) -intext:sample -intext:test`
- **Exposed private keys** — `"example.com" filetype:pem intext:"PRIVATE KEY"`
- **Pastebin credential drops** — `site:pastebin.com "example.com" (intext:password OR intext:api_key OR intext:leaked)`

## JavaScript File & Endpoint Disclosure

- **Hardcoded endpoints in JS** — `site:example.com filetype:js (intext:"/api/" OR intext:"/v1/" OR intext:"/v2/" OR intext:"/graphql")`
- **Keys inside JS bundles** — `site:example.com filetype:js (intext:apikey OR intext:api_key OR intext:"Authorization: Bearer")`
- **Firebase config disclosure** — `site:example.com filetype:js intext:"firebaseio.com" intext:apiKey`
- **Exposed source maps** — `site:example.com filetype:map intext:sourcesContent`
- **HTTP client call patterns** — `site:example.com filetype:js (intext:"fetch(" OR intext:"axios." OR intext:"XMLHttpRequest")`
- **Auth headers & secrets in JS** — `site:example.com filetype:js (intext:"client_secret" OR intext:"Authorization" OR intext:"Bearer ")`
- **Realtime / socket endpoints** — `site:example.com filetype:js (intext:"socket.io" OR intext:"websocket" OR intext:"wss://")`
- **GraphQL / Swagger refs in JS** — `site:example.com filetype:js (intext:"graphql" OR intext:"swagger" OR intext:"openapi")`

## Third-Party Service Tokens

- **Payment / comms provider keys** — `site:example.com (intext:stripe OR intext:twilio OR intext:sendgrid OR intext:mailgun) intext:key -intext:example`
- **Slack / Discord webhooks** — `"example.com" (intext:"hooks.slack.com" OR intext:"discord.com/api/webhooks")`
- **Maps / search widget keys** — `site:example.com (intext:mapbox OR intext:algolia OR intext:AIzaSy) intext:key`

## Hidden Files & Lockfiles

- **Environment file variants** — `site:example.com (inurl:.env.dev OR inurl:.env.local OR inurl:.env.production OR inurl:.env.staging)`
- **Ignore & tooling configs** — `site:example.com (inurl:.gitignore OR inurl:.npmrc OR inurl:.editorconfig OR inurl:.dockerignore)`
- **Dependency lockfiles** — `site:example.com (inurl:composer.lock OR inurl:package-lock.json OR inurl:yarn.lock OR inurl:pnpm-lock.yaml)`
- **Ad-hoc SQL dump filenames** — `site:example.com (inurl:backup.sql OR inurl:database.sql OR inurl:dump.sql)`

## Database Dumps & SQL Exposure

- **SQL dump / insert statements** — `site:example.com (filetype:sql OR filetype:dump) (intext:"INSERT INTO" OR intext:password) -intext:sample -intext:test`
- **DB password strings** — `"example.com" filetype:sql intext:DB_PASSWORD`
- **MongoDB-style export leaks** — `site:example.com filetype:json intext:_id intext:ObjectId`

## Backup & Legacy Files

- **Archived backups** — `site:example.com (filetype:zip OR filetype:tar OR filetype:gz OR filetype:rar OR filetype:bak OR filetype:old)`
- **Editor swap / temp files** — `site:example.com (filetype:swp OR filetype:tmp OR inurl:~)`
- **Hidden system files** — `site:example.com (inurl:.DS_Store OR inurl:.htpasswd OR inurl:.htaccess)`
- **Legacy web.config exposure** — `site:example.com inurl:web.config intext:connectionString`

## Cloud Storage Buckets

- **S3 bucket mentions** — `site:s3.amazonaws.com "example.com"`
- **Open storage listings** — `intitle:"index of" "example.com" (inurl:storage.googleapis.com OR inurl:blob.core.windows.net)`
- **Bucket hostnames in-site** — `site:example.com (inurl:s3.amazonaws.com OR inurl:storage.googleapis.com OR inurl:blob.core.windows.net)`
- **DigitalOcean Spaces** — `"example.com" inurl:digitaloceanspaces.com`
- **Cloudflare R2** — `"example.com" inurl:r2.cloudflarestorage.com`
- **Oracle Cloud Object Storage** — `"example.com" inurl:oraclecloud.com intext:objectstorage`
- **Backblaze B2** — `"example.com" inurl:backblazeb2.com`
- **Alibaba OSS** — `"example.com" inurl:aliyuncs.com`
- **MinIO consoles** — `site:example.com intext:"MinIO" inurl:console`
- **Linode Object Storage** — `"example.com" inurl:linodeobjects.com`

## PII & Sensitive Records

- **Personal data spreadsheets** — `site:example.com (filetype:csv OR filetype:xls OR filetype:docx) (intext:email OR intext:ssn OR intext:"credit card") -intext:sample -intext:example -intext:demo`
- **Identity documents** — `site:example.com filetype:pdf (intext:"date of birth" OR intext:passport OR intext:ssn)`

## Confidential Documents & Compliance

- **Marked-confidential files** — `site:example.com (filetype:pdf OR filetype:doc OR filetype:xls) (intext:confidential OR intext:"internal use only")`
- **Compliance / breach language** — `site:example.com (intext:GDPR OR intext:HIPAA OR intext:"data breach")`

## Admin Panels & Login Portals

- **Login pages on known panels** — `site:example.com intitle:login (inurl:admin OR inurl:portal OR inurl:cpanel OR inurl:wp-admin)`
- **phpMyAdmin instances** — `site:example.com inurl:phpmyadmin`
- **Admin dashboards** — `site:example.com intitle:"dashboard" inurl:admin`

## DevOps & Monitoring Dashboards

- **Jenkins panels** — `site:example.com intitle:"Dashboard [Jenkins]"`
- **Grafana / Kibana instances** — `site:example.com (intitle:Grafana OR intitle:Kibana)`
- **Prometheus targets** — `site:example.com intitle:"Prometheus Time Series"`
- **Portainer / container managers** — `site:example.com intitle:Portainer`

## API Surface & Parameters

- **Versioned / GraphQL endpoints** — `site:example.com inurl:/api/ (inurl:v1 OR inurl:v2 OR inurl:graphql)`
- **Swagger / OpenAPI specs** — `site:example.com filetype:json (intext:swagger OR intext:openapi)`
- **API documentation UIs** — `site:example.com (inurl:swagger-ui OR inurl:api-docs OR inurl:redoc)`
- **Common vulnerable parameters** — `site:example.com inurl:? (intext:id= OR intext:token= OR intext:redirect= OR intext:callback= OR intext:debug=)`
- **Postman / Insomnia collections** — `site:example.com (filetype:json intext:postman_collection OR inurl:insomnia)`
- **GraphQL dev consoles** — `site:example.com (inurl:graphql-playground OR inurl:graphiql)`

## Errors, Debug Output & Stack Traces

- **Stack traces / fatal errors** — `site:example.com (intext:"stack trace" OR intext:"unhandled exception" OR intext:"fatal error")`
- **DB driver errors** — `site:example.com (intext:"Warning: mysql_" OR intext:"ORA-01756" OR intext:"Microsoft OLE DB Provider")`
- **Debug mode indicators** — `site:example.com (intext:"debug mode" OR intext:"X-Debug-Token")`

## CMS & Tech Fingerprint

- **WordPress structure** — `site:example.com (inurl:wp-content OR inurl:wp-includes)`
- **CMS footer credit** — `site:example.com intext:"Powered by" (WordPress OR Joomla OR Drupal OR Magento)`
- **Sitemaps** — `site:example.com filetype:xml inurl:sitemap`

## Web3 & Wallet Exposure

- **Private key / seed phrase mentions** — `"example.com" (intext:privateKey OR intext:seedPhrase OR intext:mnemonic) (filetype:js OR filetype:json OR filetype:sol)`
- **Solidity contracts on GitHub** — `site:github.com "example.com" filetype:sol intext:"pragma solidity"`
- **Mnemonic in JSON** — `"example.com" filetype:json intext:mnemonic`

## AI/ML Artifact Leaks

- **Notebooks / model files with keys** — `"example.com" (filetype:ipynb OR filetype:h5 OR filetype:pth) intext:api_key`
- **Raw GitHub notebooks** — `site:raw.githubusercontent.com "example.com" filetype:ipynb intext:api_key`

## People & Social Footprint

- **Employee LinkedIn profiles** — `site:linkedin.com/in "example.com"`
- **Combolist / leak mentions** — `site:pastebin.com "example.com" (intext:leaked OR intext:combolist)`

## Mobile & App Footprint

- **Play Store presence** — `site:play.google.com "example.com"`
- **App Store presence** — `site:apps.apple.com "example.com"`
- **Android App Links verification** — `site:example.com inurl:.well-known/assetlinks.json`
- **iOS Universal Links verification** — `site:example.com inurl:.well-known/apple-app-site-association`
- **Deep link / scheme mentions** — `site:example.com (intext:"deeplink" OR intext:"universal link" OR intext:"custom URL scheme")`
- **Indexed APK artifacts** — `site:example.com filetype:apk`

