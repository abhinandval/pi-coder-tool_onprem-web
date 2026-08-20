# Pi Coder On-Prem Web Tools

Pi extension providing SearXNG-backed search, HTTPS-only web fetching, and multi-source research.

## Development

```bash
cd extension
npm install
npx tsx --test test/*.test.ts
```

## Configuration

```bash
export PI_SEARXNG_URL="http://your-searxng-host:8080"
```

The extension uses `PI_SEARXNG_URL` only. Webpage fetching is HTTPS-only.
