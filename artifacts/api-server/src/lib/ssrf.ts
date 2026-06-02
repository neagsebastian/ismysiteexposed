import dns from "dns/promises";
import net from "net";

/**
 * Cloud instance metadata service address (AWS / GCP / Azure / DigitalOcean).
 * It already falls inside the 169.254.0.0/16 link-local range blocked below,
 * but it is the single most common SSRF target so we name it explicitly to
 * make the intent unmistakable.
 */
const CLOUD_METADATA_IPV4 = "169.254.169.254";

/**
 * Returns true if the given IP literal points at a private, loopback,
 * link-local, carrier-grade-NAT, cloud-metadata, or otherwise non-public
 * address that the scanner must never connect to.
 */
export function isBlockedIp(ip: string): boolean {
  let addr = ip;
  // Normalize IPv4-mapped IPv6 (e.g. "::ffff:127.0.0.1") down to its IPv4 form.
  if (addr.toLowerCase().startsWith("::ffff:")) {
    addr = addr.slice(7);
  }

  if (addr === CLOUD_METADATA_IPV4) return true; // explicit cloud metadata block

  if (net.isIPv4(addr)) {
    const parts = addr.split(".").map(Number);
    const [a, b, c] = parts as [number, number, number, number];
    if (a === 0) return true; // 0.0.0.0/8 "this" network
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 10) return true; // 10.0.0.0/8 private
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 private
    if (a === 192 && b === 168) return true; // 192.168.0.0/16 private
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local + cloud metadata
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
    if (a === 192 && b === 0 && c === 0) return true; // 192.0.0.0/24 IETF protocol assignments
    if (a === 192 && b === 0 && c === 2) return true; // 192.0.2.0/24 TEST-NET-1
    if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 benchmarking
    if (a === 198 && b === 51 && c === 100) return true; // 198.51.100.0/24 TEST-NET-2
    if (a === 203 && b === 0 && c === 113) return true; // 203.0.113.0/24 TEST-NET-3
    if (a >= 224) return true; // 224.0.0.0/3 multicast + reserved + 255.255.255.255 broadcast
    return false;
  }

  if (net.isIPv6(addr)) {
    const lower = addr.toLowerCase();
    if (lower === "::1" || lower === "::") return true; // loopback / unspecified
    // fc00::/7 unique-local (also covers the IPv6 metadata address fd00:ec2::254).
    if (lower.startsWith("fc") || lower.startsWith("fd")) return true;
    if (
      lower.startsWith("fe8") ||
      lower.startsWith("fe9") ||
      lower.startsWith("fea") ||
      lower.startsWith("feb")
    ) {
      return true; // fe80::/10 link-local
    }
    if (lower.startsWith("ff")) return true; // ff00::/8 multicast
    return false;
  }

  return true; // unrecognized -> block
}

/** A resolved, validated address the connection may be pinned to. */
export interface PinnedAddress {
  address: string;
  family: number;
}

/** Thrown when a target resolves to a private/internal/non-public address. */
export class BlockedAddressError extends Error {
  readonly code = "BLOCKED_PRIVATE" as const;
  constructor(
    message = "Refusing to connect to a private, loopback, or internal address.",
  ) {
    super(message);
    this.name = "BlockedAddressError";
  }
}

/** Thrown when a hostname cannot be resolved at all. */
export class UnreachableHostError extends Error {
  readonly code = "DNS_FAIL" as const;
  constructor(message = "Could not resolve the target host.") {
    super(message);
    this.name = "UnreachableHostError";
  }
}

/** WHATWG URL.hostname keeps the brackets around IPv6 literals; strip them. */
export function stripBrackets(hostname: string): string {
  return hostname.startsWith("[") && hostname.endsWith("]")
    ? hostname.slice(1, -1)
    : hostname;
}

/**
 * Resolves a hostname to its IP address(es) and validates every one of them
 * against {@link isBlockedIp}. Returns the validated addresses so the caller
 * can *pin* the connection to exactly these IPs, closing the DNS-rebinding
 * (time-of-check/time-of-use) hole where a name resolves to a public IP during
 * validation and a private IP at connect time.
 *
 * If *any* resolved address is non-public the whole host is rejected, so a
 * record that mixes one public and one private answer can't slip through.
 */
export async function resolveAndValidatePublicIp(
  hostname: string,
): Promise<PinnedAddress[]> {
  const host = stripBrackets(hostname);

  if (net.isIP(host)) {
    if (isBlockedIp(host)) throw new BlockedAddressError();
    return [{ address: host, family: net.isIPv6(host) ? 6 : 4 }];
  }

  let resolved: Array<{ address: string; family: number }>;
  try {
    resolved = await dns.lookup(host, { all: true });
  } catch {
    throw new UnreachableHostError();
  }

  if (resolved.length === 0) throw new UnreachableHostError();

  for (const { address } of resolved) {
    if (isBlockedIp(address)) throw new BlockedAddressError();
  }

  return resolved.map(({ address, family }) => ({ address, family }));
}
