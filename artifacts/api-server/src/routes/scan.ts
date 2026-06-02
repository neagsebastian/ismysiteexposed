import { Router, type IRouter } from "express";
import rateLimit from "express-rate-limit";
import type { Readable } from "stream";
import type { IncomingHttpHeaders } from "http";
import { checkSecurityHeaders } from "../lib/checks/headers.js";
import { getTLSInfo, checkTLS } from "../lib/checks/tls.js";
import { checkCookies } from "../lib/checks/cookies.js";
import { checkInfoDisclosure } from "../lib/checks/disclosure.js";
import { checkDNSSecurity } from "../lib/checks/dns.js";
import { checkGDPR } from "../lib/checks/gdpr.js";
import { computeScore } from "../lib/score.js";
import {
  safeRequest,
  TimeoutError,
  TooManyRedirectsError,
} from "../lib/safeRequest.js";
import { BlockedAddressError, UnreachableHostError } from "../lib/ssrf.js";

const router: IRouter = Router();

const MAX_HTML_BYTES = 500_000;
const REQUEST_TIMEOUT_MS = 12_000;

// Per-IP rate limit. A scan is cheap but not free (one outbound request, a TLS
// handshake, and DNS lookups), so cap each client to a sane burst and answer
// with a clear 429 rather than silently absorbing abuse.
const scanLimiter = rateLimit({
  windowMs: 60_000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    error: "Too many scans from this IP address. Please wait a minute and try again.",
    code: "RATE_LIMITED",
  },
});

function flattenHeaders(raw: IncomingHttpHeaders): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (value === undefined) continue;
    result[key.toLowerCase()] = Array.isArray(value) ? value.join(", ") : value;
  }
  return result;
}

/**
 * Reads a response stream but stops once maxBytes have been consumed,
 * destroying the rest. Prevents unbounded memory use on huge responses. If the
 * stream is aborted mid-read (e.g. timeout), returns whatever was read so far.
 */
async function readCappedText(stream: Readable, maxBytes: number): Promise<string> {
  const chunks: Buffer[] = [];
  let total = 0;
  try {
    for await (const chunk of stream) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      chunks.push(buf);
      total += buf.length;
      if (total >= maxBytes) {
        stream.destroy();
        break;
      }
    }
  } catch {
    // Stream aborted or timed out; fall through with what we have.
  }
  return Buffer.concat(chunks).subarray(0, maxBytes).toString("utf-8");
}

router.post("/scan", scanLimiter, async (req, res) => {
  const { url: rawUrl } = req.body as { url?: string };

  if (!rawUrl || typeof rawUrl !== "string") {
    res.status(400).json({ error: "URL is required", code: "INVALID_URL" });
    return;
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawUrl.startsWith("http") ? rawUrl : `https://${rawUrl}`);
    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      throw new Error("Invalid protocol");
    }
  } catch {
    res.status(400).json({ error: "Invalid URL format", code: "INVALID_URL" });
    return;
  }

  const isHttps = parsedUrl.protocol === "https:";
  const hostname = parsedUrl.hostname;

  // SSRF-safe fetch: each hop (and each redirect) is resolved, validated
  // against the private/internal blocklist, and pinned to the validated IP.
  let response;
  try {
    response = await safeRequest(parsedUrl.toString(), {
      timeoutMs: REQUEST_TIMEOUT_MS,
      headers: {
        "User-Agent":
          "IsMyExposed-Scanner/1.0 (passive; +https://ismyexposed.com)",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
    });
  } catch (err: unknown) {
    if (err instanceof BlockedAddressError) {
      res.status(400).json({ error: err.message, code: "INVALID_URL" });
      return;
    }
    if (err instanceof UnreachableHostError) {
      res.status(422).json({
        error: "Could not resolve or reach the target host",
        code: "UNREACHABLE",
      });
      return;
    }
    if (err instanceof TimeoutError) {
      res.status(422).json({ error: "Request timed out", code: "TIMEOUT" });
      return;
    }
    if (err instanceof TooManyRedirectsError) {
      res.status(400).json({ error: err.message, code: "INVALID_URL" });
      return;
    }
    res.status(422).json({
      error: "Could not reach the target URL",
      code: "UNREACHABLE",
    });
    return;
  }

  const headers = flattenHeaders(response.headers);
  const setCookieRaw = response.setCookieHeaders;

  // Only read the body for HTML content, capped at MAX_HTML_BYTES.
  let html = "";
  if (/text\/html|application\/xhtml\+xml/i.test(response.contentType)) {
    html = await readCappedText(response.body, MAX_HTML_BYTES);
  } else {
    response.body.resume(); // drain and release the socket
  }

  const [tlsInfo, dnsCategory] = await Promise.all([
    isHttps ? getTLSInfo(hostname) : Promise.resolve(null),
    checkDNSSecurity(hostname),
  ]);

  const headersCategory = checkSecurityHeaders(headers);
  const tlsCategory = checkTLS(
    tlsInfo ?? {
      protocol: null,
      issuer: null,
      validFrom: null,
      validTo: null,
      daysUntilExpiry: null,
    },
    isHttps,
  );
  const cookiesCategory = checkCookies(setCookieRaw);
  const disclosureCategory = checkInfoDisclosure(headers);
  const gdprCategory = checkGDPR(html, setCookieRaw);

  const categories = [
    headersCategory,
    tlsCategory,
    cookiesCategory,
    disclosureCategory,
    dnsCategory,
    gdprCategory,
  ];

  const { score, grade } = computeScore(categories);

  res.json({
    url: parsedUrl.toString(),
    score,
    grade,
    scannedAt: new Date().toISOString(),
    categories,
  });
});

export default router;
