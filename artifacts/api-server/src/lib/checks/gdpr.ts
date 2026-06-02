import type { CategoryResult, CheckResult } from "./types.js";

const CONSENT_MARKERS = [
  "cookie-consent",
  "cookieconsent",
  "cookie consent",
  "cookie-banner",
  "cookie banner",
  "cookie-notice",
  "cookie notice",
  "accept cookies",
  "accept all cookies",
  "we use cookies",
  "manage cookies",
  "cookie preferences",
  "cookie settings",
  "onetrust",
  "cookiebot",
  "usercentrics",
  "trustarc",
  "didomi",
  "klaro",
  "cc-banner",
  "cmp-",
];

const PRIVACY_LINK_MARKERS = [
  "privacy policy",
  "privacy-policy",
  "/privacy",
  'href="/privacy',
  "cookie policy",
  "cookie-policy",
  "data protection",
  "datenschutz",
  "politique de confidentialit",
];

const TRACKER_SIGNATURES: Array<{ name: string; patterns: string[] }> = [
  {
    name: "Google Analytics",
    patterns: [
      "google-analytics.com",
      "googletagmanager.com",
      "gtag(",
      "ga('create'",
    ],
  },
  {
    name: "Facebook Pixel",
    patterns: ["connect.facebook.net", "fbq("],
  },
  { name: "DoubleClick", patterns: ["doubleclick.net"] },
  { name: "Hotjar", patterns: ["static.hotjar.com", "hjsetting"] },
  {
    name: "Google Ads",
    patterns: ["googleadservices.com", "googlesyndication.com"],
  },
  { name: "TikTok Pixel", patterns: ["analytics.tiktok.com"] },
  { name: "LinkedIn Insight", patterns: ["snap.licdn.com"] },
];

export function checkGDPR(
  html: string,
  setCookieHeaders: string[]
): CategoryResult {
  const lowerHtml = html.toLowerCase();

  const consentMarker = CONSENT_MARKERS.find((m) => lowerHtml.includes(m));
  const consentChecks: CheckResult = {
    id: "gdpr-consent",
    label: "Cookie Consent Mechanism",
    passed: consentMarker !== undefined,
    description:
      "Under GDPR/ePrivacy, sites serving EU visitors generally need a consent mechanism before setting non-essential cookies. We look for common consent banner markers in the page HTML.",
    detail: consentMarker
      ? `Detected marker: "${consentMarker}"`
      : "No common consent banner markers detected",
    severity: "info",
  };

  const cookiesBeforeConsent: CheckResult = {
    id: "gdpr-cookies-before-consent",
    label: "No Cookies Set Before Consent",
    passed: setCookieHeaders.length === 0,
    description:
      "Setting cookies in the initial response — before the user has interacted with any consent banner — is a common GDPR red flag for non-essential cookies.",
    detail:
      setCookieHeaders.length === 0
        ? "No cookies set in the initial response"
        : `${setCookieHeaders.length} cookie(s) set before any consent interaction`,
    severity: "info",
  };

  const privacyMarker = PRIVACY_LINK_MARKERS.find((m) => lowerHtml.includes(m));
  const privacyLink: CheckResult = {
    id: "gdpr-privacy-link",
    label: "Privacy / Cookie Policy Link",
    passed: privacyMarker !== undefined,
    description:
      "A clearly accessible Privacy Policy or Cookie Policy is a baseline transparency requirement under GDPR. We look for links or text referencing such a policy.",
    detail: privacyMarker
      ? `Detected reference: "${privacyMarker}"`
      : "No privacy/cookie policy reference detected in HTML",
    severity: "info",
  };

  const detectedTrackers = TRACKER_SIGNATURES.filter((sig) =>
    sig.patterns.some((p) => lowerHtml.includes(p))
  ).map((sig) => sig.name);
  const trackers: CheckResult = {
    id: "gdpr-trackers",
    label: "No Obvious Third-Party Trackers",
    passed: detectedTrackers.length === 0,
    description:
      "Third-party analytics and advertising trackers (e.g. Google Analytics, Facebook Pixel) typically require prior consent under GDPR. Loading them unconditionally is a common compliance gap.",
    detail:
      detectedTrackers.length === 0
        ? "No obvious third-party trackers detected"
        : `Detected: ${detectedTrackers.join(", ")}`,
    severity: "info",
  };

  const privacyFriendlyCookies = setCookieHeaders.every((c) => {
    const lower = c.toLowerCase();
    return lower.includes("secure") && /samesite=(strict|lax)/.test(lower);
  });
  const cookieFlags: CheckResult = {
    id: "gdpr-cookie-flags",
    label: "Cookie Flags Align With Privacy Best Practices",
    passed: setCookieHeaders.length === 0 || privacyFriendlyCookies,
    description:
      "Privacy-respecting cookies should use the Secure flag and a restrictive SameSite policy (Strict or Lax) to limit exposure and cross-site leakage of user data.",
    detail:
      setCookieHeaders.length === 0
        ? "No cookies to evaluate"
        : privacyFriendlyCookies
          ? "All cookies use Secure + SameSite=Strict/Lax"
          : "One or more cookies lack Secure or a restrictive SameSite",
    severity: "info",
  };

  const checks: CheckResult[] = [
    consentChecks,
    cookiesBeforeConsent,
    privacyLink,
    trackers,
    cookieFlags,
  ];

  const passedCount = checks.filter((c) => c.passed).length;

  return {
    id: "gdpr",
    label: "Privacy & GDPR Signals",
    score: passedCount,
    maxScore: checks.length,
    checks,
  };
}
