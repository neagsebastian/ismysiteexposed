import tls from "tls";
import type { CategoryResult, CheckResult } from "./types.js";

export interface TLSInfo {
  protocol: string | null;
  issuer: string | null;
  validFrom: string | null;
  validTo: string | null;
  daysUntilExpiry: number | null;
}

export async function getTLSInfo(hostname: string): Promise<TLSInfo> {
  return new Promise((resolve) => {
    const socket = tls.connect(
      { host: hostname, port: 443, servername: hostname, rejectUnauthorized: false, timeout: 8000 },
      () => {
        const cert = socket.getPeerCertificate(false);
        const protocol = socket.getProtocol() ?? null;

        const issuerRaw = cert?.issuer?.O ?? cert?.issuer?.CN ?? null;
        const issuer = Array.isArray(issuerRaw) ? issuerRaw.join(", ") : issuerRaw;
        const validFrom = cert?.valid_from ?? null;
        const validTo = cert?.valid_to ?? null;

        let daysUntilExpiry: number | null = null;
        if (validTo) {
          const expiry = new Date(validTo).getTime();
          const now = Date.now();
          daysUntilExpiry = Math.floor((expiry - now) / (1000 * 60 * 60 * 24));
        }

        socket.end();
        resolve({ protocol, issuer, validFrom, validTo, daysUntilExpiry });
      }
    );

    socket.on("error", () => {
      resolve({ protocol: null, issuer: null, validFrom: null, validTo: null, daysUntilExpiry: null });
    });

    socket.setTimeout(8000, () => {
      socket.destroy();
      resolve({ protocol: null, issuer: null, validFrom: null, validTo: null, daysUntilExpiry: null });
    });
  });
}

export function checkTLS(tlsInfo: TLSInfo, isHttps: boolean): CategoryResult {
  const checks: CheckResult[] = [];

  const modernProtocols = ["TLSv1.2", "TLSv1.3"];
  const protocolOk =
    isHttps &&
    tlsInfo.protocol !== null &&
    modernProtocols.includes(tlsInfo.protocol);
  checks.push({
    id: "tls-protocol",
    label: "TLS Protocol Version",
    passed: protocolOk,
    description:
      "TLS 1.2 or higher is required. Older versions (TLS 1.0, TLS 1.1, SSL) have known vulnerabilities and are deprecated.",
    detail: isHttps ? (tlsInfo.protocol ?? "Unknown") : "Not HTTPS",
    severity: "critical",
  });

  const certValid =
    isHttps && tlsInfo.daysUntilExpiry !== null && tlsInfo.daysUntilExpiry > 0;
  checks.push({
    id: "cert-valid",
    label: "Certificate Not Expired",
    passed: certValid,
    description:
      "An expired certificate causes browsers to block access to the site and destroys user trust.",
    detail: isHttps && tlsInfo.validTo ? `Expires: ${tlsInfo.validTo}` : null,
    severity: "critical",
  });

  const certExpiringSoon =
    isHttps &&
    tlsInfo.daysUntilExpiry !== null &&
    tlsInfo.daysUntilExpiry > 0 &&
    tlsInfo.daysUntilExpiry > 30;
  checks.push({
    id: "cert-expiry",
    label: "Certificate Expiry > 30 Days",
    passed: certExpiringSoon,
    description:
      "Certificates expiring within 30 days risk site downtime if renewal is delayed.",
    detail:
      isHttps && tlsInfo.daysUntilExpiry !== null
        ? `${tlsInfo.daysUntilExpiry} days remaining`
        : null,
    severity: "high",
  });

  const hasCertInfo = isHttps && tlsInfo.issuer !== null;
  checks.push({
    id: "cert-issuer",
    label: "Certificate Issuer",
    passed: hasCertInfo,
    description:
      "Confirms the certificate was issued by a recognized Certificate Authority (CA), not self-signed.",
    detail: hasCertInfo ? `Issuer: ${tlsInfo.issuer}` : null,
    severity: "info",
  });

  const totalMaxScore = 30 + 30 + 25 + 15;
  const scoreMap: Record<string, number> = {
    "tls-protocol": 30,
    "cert-valid": 30,
    "cert-expiry": 25,
    "cert-issuer": 15,
  };

  const score = checks.reduce((acc, check) => {
    return check.passed ? acc + (scoreMap[check.id] ?? 0) : acc;
  }, 0);

  return {
    id: "tls",
    label: "TLS / SSL",
    score,
    maxScore: totalMaxScore,
    checks,
  };
}
