(function (root) {
  const HIGH_RISK_PERMISSIONS = {
    "<all_urls>": 22,
    "webRequest": 18,
    "webRequestBlocking": 18,
    "proxy": 16,
    "cookies": 14,
    "downloads": 12,
    "nativeMessaging": 20,
    "management": 18,
    "privacy": 12,
    "history": 12,
    "tabs": 10,
    "clipboardRead": 14,
    "debugger": 24
  };

  const SUSPICIOUS_WORDS = ["free vpn", "crypto", "wallet", "coupon", "proxy", "downloader", "password", "login"];

  function parseExtensionUrl(input) {
    try {
      const url = new URL(input);
      const host = url.hostname.replace(/^www\./, "");
      const match = url.pathname.match(/\/(?:[^/]+\/)?firefox\/addon\/([^/?#]+)/i);
      return { valid: true, href: url.href, host, slug: match ? match[1] : "", marketplace: match ? "Firefox Add-ons" : "Unknown" };
    } catch (error) {
      return { valid: false, href: input || "", host: "", slug: "", marketplace: "Unknown" };
    }
  }

  function scoreExtension(input) {
    const parsed = parseExtensionUrl(input.url || "");
    const text = `${input.title || ""} ${input.summary || ""} ${input.url || ""}`.toLowerCase();
    const reasons = [];
    let score = 0;

    if (!parsed.valid || parsed.host !== "addons.mozilla.org" || !parsed.slug) {
      score += 35;
      reasons.push("This is not a verified Mozilla Add-ons listing URL.");
    }

    SUSPICIOUS_WORDS.forEach((word) => {
      if (text.includes(word)) {
        score += 8;
        reasons.push(`Sensitive-risk keyword detected: ${word}`);
      }
    });

    const permissionText = text.match(/permission|access your data|download|proxy|tabs|cookies|history/) ? text : "";
    Object.keys(HIGH_RISK_PERMISSIONS).forEach((permission) => {
      if (permissionText.includes(permission.toLowerCase())) {
        score += HIGH_RISK_PERMISSIONS[permission];
        reasons.push(`Possible high-risk permission: ${permission}`);
      }
    });

    if (text.includes("access your data for all websites")) {
      score += 28;
      reasons.push("The listing mentions access to data on all websites.");
    }

    score = Math.max(0, Math.min(100, score));
    const verdict = score >= 50 ? "Unsafe" : "Low Risk";
    return {
      score,
      verdict,
      advice: verdict === "Unsafe" ? "Unsafe extension. Do not download." : "No major warning signs found on this page.",
      reasons: reasons.slice(0, 5),
      parsed
    };
  }

  root.ExtensionRiskEngine = { scoreExtension, parseExtensionUrl };
})(typeof window !== "undefined" ? window : globalThis);
