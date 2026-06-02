import http from "http";
import https from "https";
import net from "net";
import type { IncomingHttpHeaders, IncomingMessage } from "http";
import {
  BlockedAddressError,
  resolveAndValidatePublicIp,
  type PinnedAddress,
} from "./ssrf.js";

/** Thrown when the request (or a stalled body read) exceeds the time budget. */
export class TimeoutError extends Error {
  readonly code = "TIMEOUT" as const;
  constructor(message = "Request timed out.") {
    super(message);
    this.name = "TimeoutError";
  }
}

/** Thrown when a chain of redirects exceeds the allowed hop count. */
export class TooManyRedirectsError extends Error {
  readonly code = "TOO_MANY_REDIRECTS" as const;
  constructor(message = "The target issued too many redirects.") {
    super(message);
    this.name = "TooManyRedirectsError";
  }
}

export interface SafeResponse {
  statusCode: number;
  headers: IncomingHttpHeaders;
  setCookieHeaders: string[];
  contentType: string;
  finalUrl: string;
  /** The response body as a readable stream (the underlying IncomingMessage). */
  body: IncomingMessage;
}

interface SafeRequestOptions {
  headers?: Record<string, string>;
  maxRedirects?: number;
  timeoutMs?: number;
}

const DEFAULT_MAX_REDIRECTS = 5;
const DEFAULT_TIMEOUT_MS = 12_000;
const REDIRECT_STATUS = new Set([301, 302, 303, 307, 308]);

/**
 * Hands the OS resolver result back to Node from our pre-validated address
 * list instead of performing a fresh lookup. Because the address we validated
 * is the exact address Node connects to, DNS rebinding between check and
 * connect is impossible. Supports both call shapes Node uses internally
 * (`{ all: true }` for Happy-Eyeballs, and the single-address form).
 */
function makePinnedLookup(addresses: PinnedAddress[]): net.LookupFunction {
  return ((hostname: string, options: unknown, callback: unknown): void => {
    const cb = (typeof options === "function" ? options : callback) as (
      err: NodeJS.ErrnoException | null,
      address: string | PinnedAddress[],
      family?: number,
    ) => void;
    const opts =
      typeof options === "function"
        ? undefined
        : (options as { all?: boolean } | undefined);

    const first = addresses[0]!;
    if (opts?.all) {
      cb(null, addresses);
    } else {
      cb(null, first.address, first.family);
    }
  }) as unknown as net.LookupFunction;
}

/**
 * Performs an SSRF-safe HTTP(S) GET. For every hop (the initial request and
 * each redirect) it resolves the host, rejects any non-public address, and
 * pins the connection to the validated IP. Redirects are followed manually so
 * each new target gets the same validation; auto-following is never used.
 */
export async function safeRequest(
  initialUrl: string,
  opts: SafeRequestOptions = {},
): Promise<SafeResponse> {
  const maxRedirects = opts.maxRedirects ?? DEFAULT_MAX_REDIRECTS;
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  let currentUrl = new URL(initialUrl);

  for (let hop = 0; hop <= maxRedirects; hop++) {
    if (currentUrl.protocol !== "http:" && currentUrl.protocol !== "https:") {
      throw new BlockedAddressError(
        "Refusing to follow a redirect to a non-HTTP(S) URL.",
      );
    }

    const addresses = await resolveAndValidatePublicIp(currentUrl.hostname);
    const transport = currentUrl.protocol === "https:" ? https : http;

    // A fresh connection per request (agent: false) guarantees our pinned
    // lookup is honored and no pooled socket to another address is reused.
    const res = await new Promise<IncomingMessage>((resolve, reject) => {
      const req = transport.request(
        currentUrl,
        {
          method: "GET",
          headers: opts.headers,
          agent: false,
          lookup: makePinnedLookup(addresses),
        },
        resolve,
      );
      req.setTimeout(timeoutMs, () => req.destroy(new TimeoutError()));
      req.on("error", reject);
      req.end();
    });

    const status = res.statusCode ?? 0;
    const location = res.headers.location;

    if (REDIRECT_STATUS.has(status) && typeof location === "string") {
      res.resume(); // drain and release the socket before the next hop
      try {
        currentUrl = new URL(location, currentUrl);
      } catch {
        throw new BlockedAddressError(
          "Refusing to follow an invalid redirect target.",
        );
      }
      continue;
    }

    // Guard a stalled body read with the same timeout budget.
    res.setTimeout(timeoutMs, () => res.destroy(new TimeoutError()));

    const rawSetCookie = res.headers["set-cookie"];
    return {
      statusCode: status,
      headers: res.headers,
      setCookieHeaders: rawSetCookie ?? [],
      contentType: res.headers["content-type"] ?? "",
      finalUrl: currentUrl.toString(),
      body: res,
    };
  }

  throw new TooManyRedirectsError();
}
