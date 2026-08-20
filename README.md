# Pi On-Prem Web Tools

A Pi package providing three tools backed by an on-prem SearXNG instance:

- `web_search` — searches SearXNG with filtering and recency ranking.
- `web_fetch` — fetches **HTTPS-only** webpages directly and extracts readable content with Mozilla Readability.
- `research` — searches, fetches multiple sources, and returns citation-ready source blocks.

The package does not use hosted search or extraction providers. SearXNG handles search; page fetching happens directly from the machine running Pi.

## Security model

- SearXNG may use an internal HTTP or HTTPS URL.
- `web_fetch` accepts HTTPS only and rejects HTTP URLs and HTTP redirects.
- DNS-aware SSRF checks reject localhost, private, link-local, reserved, and non-global addresses.
- Credential-bearing URLs are rejected.
- Redirects are manually checked and limited to three hops.
- Requests time out after 15 seconds and responses are limited to 4 MiB.
- Webpage text is marked as untrusted data for the model.

Review the source before installing any Pi package. Pi extensions execute with the same system access as Pi.

## Requirements

- Pi Coding Agent 0.84 or newer.
- Node.js available to Pi for package installation.
- An accessible SearXNG instance with JSON output enabled.
- SearXNG's `/search` endpoint must support `format=json`.

## Install globally

Install directly from GitHub:

```bash
pi install git:github.com/abhinandval/pi-coder-tool_onprem-web
```

Pi stores the package under `~/.pi/agent/git/` and adds it to `~/.pi/agent/settings.json`.

Restart Pi after installation, or run:

```text
/reload
```

To install a specific commit or tag:

```bash
pi install git:github.com/abhinandval/pi-coder-tool_onprem-web@v0.1.0
```

To try it for one Pi run without adding it to settings:

```bash
pi -e git:github.com/abhinandval/pi-coder-tool_onprem-web
```

## Configure SearXNG

Set `PI_SEARXNG_URL` before starting Pi:

```bash
export PI_SEARXNG_URL="http://searxng.internal:8080"
```

For a persistent zsh configuration:

```bash
echo 'export PI_SEARXNG_URL="http://searxng.internal:8080"' >> ~/.zshrc
source ~/.zshrc
```

For one session only:

```bash
PI_SEARXNG_URL="http://searxng.internal:8080" pi
```

The URL must be an absolute HTTP(S) URL without credentials, query parameters, or fragments. The SearXNG endpoint may be HTTP because it is an internal service; fetched webpages remain HTTPS-only.

### Internal CA certificates

If your internal HTTPS SearXNG endpoint uses a private CA, configure Node.js with the CA certificate instead of disabling TLS verification:

```bash
export NODE_EXTRA_CA_CERTS="$HOME/path/to/internal-root-ca.crt"
```

Never use `NODE_TLS_REJECT_UNAUTHORIZED=0`.

## Use the tools

Start Pi normally and ask for the relevant tool:

```text
Search for the latest Pi coding agent documentation.
Fetch https://example.com and summarize it.
Research the security model of SearXNG using three sources.
```

The tools are also available explicitly by name:

```text
Use web_search for ...
Use web_fetch for https://...
Use research for ...
```

## Update and remove

Update the installed package:

```bash
pi update --extensions
```

Remove it:

```bash
pi remove git:github.com/abhinandval/pi-coder-tool_onprem-web
```

Inspect installed packages:

```bash
pi list
```

## Development

```bash
npm install
npx tsx --test extension/test/*.test.ts
```

The design specification and implementation plan are in `docs/superpowers/`.
