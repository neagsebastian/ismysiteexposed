# Is My Site Exposed?

> A passive web security scanner. Enter a URL, get an instant report on the site's security posture.

**🔗 Live demo: [ismysiteexposed.replit.app](https://ismysiteexposed.replit.app/)**

**Is My Site Exposed?** fetches a website the way any browser would, reads what the site already
tells the public, and turns it into a clear, graded report. You get an animated A to F score gauge
plus collapsible, per category breakdowns covering security headers, TLS/SSL, cookie flags,
information disclosure, DNS and email authentication, and privacy signals. No setup, no agents, no
account. Paste a URL and read the result.

## ⚖️ Ethical and legal use

> **This tool performs PASSIVE analysis only.** It reads publicly available information (HTTP
> response headers, the TLS certificate, and public DNS records) and nothing else. It runs **no
> intrusive scanning, no exploit testing, no fuzzing, no port scanning, and sends no payloads.** It
> never attempts to log in or access private data.
>
> Even so, only analyze sites you own or have explicit permission to assess. Responsible use is on you.

To enforce the passive boundary technically, the scanner refuses to touch private, loopback,
link local, CGNAT, or cloud metadata addresses, and it re-validates the target after every redirect
(see [ssrf.ts](artifacts/api-server/src/lib/ssrf.ts)). It can only ever reach public infrastructure.

## ✨ Features

Each scan runs six independent check categories. The first five contribute to the score; the sixth
is informational.

| 🛡️ Category | What it checks |
| --- | --- |
| **Security headers** | `Content-Security-Policy`, `Strict-Transport-Security` (HSTS), `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` |
| **TLS / SSL** | Negotiated protocol version (flags anything below TLS 1.2), certificate validity, days until expiry (warns under 30), and the issuing Certificate Authority |
| **Cookie flags** | `Secure`, `HttpOnly`, and `SameSite` on every `Set-Cookie` the response sends |
| **Information disclosure** | Version leaking `Server`, `X-Powered-By`, and `X-AspNet-Version` headers that hand attackers free reconnaissance |
| **DNS / email security** | `SPF` and `DMARC` TXT records, the baseline defenses against email spoofing and phishing |
| **Privacy & GDPR signals** | Consent banner detection, cookies set before consent, a reachable privacy or cookie policy, third party trackers (Google Analytics, Facebook Pixel, and similar), and privacy friendly cookie flags |

> **Note on the Privacy & GDPR category:** these are *informational signals only*, surfaced to help
> you spot common gaps. They are **not** a legal compliance verdict, and this category is deliberately
> excluded from the overall score.

## 🎯 Scoring

Every scanned site gets a single score from **0 to 100**, computed as a weighted average of the five
scored categories and then mapped to a letter grade.

| Category | Weight |
| --- | --- |
| Security headers | 35% |
| TLS / SSL | 30% |
| Cookie flags | 15% |
| Information disclosure | 10% |
| DNS / email security | 10% |

Within each category, individual checks carry their own weights (for example, CSP and HSTS dominate
the headers category). The Privacy & GDPR category is informational and **does not** affect the score.

The final score maps to a grade as follows:

| Grade | Score |
| --- | --- |
| **A** | 90 to 100 |
| **B** | 70 to 89 |
| **C** | 50 to 69 |
| **D** | 30 to 49 |
| **F** | 0 to 29 |

See [score.ts](artifacts/api-server/src/lib/score.ts) for the exact weighting and grade thresholds.

## 🧰 Tech stack

This is a **pnpm monorepo** running on **Node.js 24** and **TypeScript 5.9**.

- **Frontend** ([artifacts/is-my-site-exposed](artifacts/is-my-site-exposed)): **React + Vite**,
  **Tailwind CSS**, Radix UI primitives (shadcn style components), TanStack Query, Wouter for routing,
  Framer Motion, and lucide-react icons.
- **Backend** ([artifacts/api-server](artifacts/api-server)): **Express 5**, bundled with esbuild. All
  scan logic is plain Node using `fetch`, `node:tls`, and `node:dns`. The scan runs entirely
  server side and is exposed as a single API endpoint, `POST /api/scan`.
- **Shared contract** ([lib/](lib/)): an OpenAPI spec ([lib/api-spec/openapi.yaml](lib/api-spec/openapi.yaml))
  drives Orval codegen, producing typed React Query hooks ([lib/api-client-react](lib/api-client-react))
  and Zod schemas, so the frontend and backend stay in sync.
- **Deployment:** configured for **Replit** (autoscale). It is a static frontend plus a Node API, so it
  can run on any Node host.

A quick map of where things live:

```
artifacts/
  is-my-site-exposed/      # React + Vite frontend (single page)
  api-server/
    src/routes/scan.ts     # POST /api/scan entry point
    src/lib/checks/        # headers, tls, cookies, disclosure, dns, gdpr
    src/lib/score.ts       # weighting + A–F grade mapping
    src/lib/ssrf.ts        # private/internal address guard
lib/
  api-spec/                # OpenAPI source of truth
  api-client-react/        # generated typed hooks + fetch client
  api-zod/                 # generated Zod schemas
```

## 🔒 Privacy

The tool practices what it checks.

- **It stores nothing.** Scan results are generated on the fly and discarded as soon as they are
  returned to your browser. There is no database write in the scan path.
- **It logs no URLs.** The address you scan travels in the request body and is never written to a log
  or a database. Request logging records only the API path, never the target.
- **It sets no tracking cookies** and **loads no third party analytics**. Your usage is your own.

## 🚀 Running locally

This repo uses **pnpm** (npm and yarn are blocked by a preinstall guard).

```bash
# 1. install dependencies
pnpm install

# 2. run the API server (the passive scan endpoint). It requires a PORT.
PORT=3001 pnpm --filter @workspace/api-server run dev

# 3. in a second terminal, run the frontend. It requires PORT and BASE_PATH.
PORT=5173 BASE_PATH=/ pnpm --filter @workspace/is-my-site-exposed run dev
```

Other useful workspace commands:

```bash
pnpm run typecheck                                   # typecheck every package
pnpm run build                                       # typecheck + build all packages
pnpm --filter @workspace/api-spec run codegen        # regenerate hooks + Zod from the OpenAPI spec
```

The browser calls `/api/scan` on its own origin. In the deployed app, Replit's path router serves the
frontend and forwards `/api/*` to the API server behind one origin. To use it fully locally, front both
services with a reverse proxy (or run it inside Replit) so those `/api/*` calls reach the API server.

## 🔍 How it works

The passive approach is deliberately narrow. A scan does exactly three things over the network:

1. **One outbound GET request** to the target, following redirects, with a 12 second timeout. The
   response body is read only for HTML content and capped at 500 KB, so a huge response can never
   exhaust memory.
2. **One TLS handshake** to port 443 to read the certificate's metadata (protocol, issuer, validity
   dates). It reads the certificate; it never tries to break it.
3. **Public DNS TXT lookups** for the domain's SPF and `_dmarc` records.

That is the entire footprint. There are no login attempts, no injected payloads, no fuzzing, and no
port scanning. Before any request goes out, and again after every redirect, the target host is resolved
and checked against a private and internal address blocklist, so the scanner can only reach publicly
available infrastructure. Everything is computed in memory and returned in a single JSON response.

## 🛡️ Security considerations

A tool that fetches arbitrary user supplied URLs is itself a juicy target, so the scan endpoint is
hardened against the two classic abuses.

**Server side request forgery (SSRF) guard** ([ssrf.ts](artifacts/api-server/src/lib/ssrf.ts),
[safeRequest.ts](artifacts/api-server/src/lib/safeRequest.ts)):

- The hostname is **resolved to an IP first**, and every resolved address is checked against a
  blocklist covering private, loopback, link local, carrier grade NAT, and cloud metadata ranges for
  **both IPv4 and IPv6**. The cloud metadata address `169.254.169.254` is blocked explicitly.
- The connection is then **pinned to the validated IP**. Node connects to exactly the address that was
  checked, with no second DNS lookup, which closes the DNS rebinding (time of check to time of use)
  window where a name resolves to a public IP during validation and a private one at connect time.
- **Redirects are followed manually**, and every hop is resolved, re-validated, and pinned the same
  way. Auto following is never used, and a redirect to a non HTTP(S) target is rejected.

**Per IP rate limiting** ([scan.ts](artifacts/api-server/src/routes/scan.ts)): the `POST /api/scan`
endpoint is capped at **10 scans per minute per IP** via `express-rate-limit`. Over the limit, it
returns a clear **`429`** with a `RATE_LIMITED` code, a `Retry-After` header, and standard `RateLimit`
headers. The app trusts exactly one proxy hop so it keys on the real client IP without letting callers
spoof it.

**Resource bounds:** each scan uses a single GET with a 12 second timeout, reads at most 500 KB of the
response body, and only reads the body at all for HTML content, so a hostile target cannot exhaust
memory or tie up the server.

---

Built by **Sebastian Neag** · [neagsebastian.com](https://neagsebastian.com) · [GitHub](https://github.com/sebastianneag06-code) · [LinkedIn](https://linkedin.com/in/neagsebastian)
