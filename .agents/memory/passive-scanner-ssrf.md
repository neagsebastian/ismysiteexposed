---
name: Passive scanner SSRF boundary
description: Why the security scanner must block private/internal targets server-side
---

The `/api/scan` endpoint fetches user-supplied URLs server-side. Because it is marketed as
a PASSIVE, public-only, legal/ethical tool, it MUST refuse to reach non-public addresses.

**Rule:** Before fetching, resolve the hostname and block loopback / RFC1918 / link-local
(169.254.0.0/16 incl. cloud metadata) / CGNAT / IPv6 ULA+link-local+multicast. Re-validate
the final URL host after redirects (redirect-based SSRF bypasses the pre-fetch check).

**Why:** Without this, anyone could point the public scanner at internal infrastructure or
the cloud metadata endpoint — a real SSRF, and it directly contradicts the app's stated
"publicly available information only" promise.

**How to apply:** Any new server feature that fetches a user-controlled URL/host must run the
same `assertPublicHost` guard. Also keep body reads bounded (content-type allowlist +
streaming byte cap, under the abort timeout) to avoid resource exhaustion from huge/slow
responses. Keep privacy copy honest: scanned URLs/results are not persisted, but operational
request metadata is still logged by pino-http — don't claim "nothing is logged."
