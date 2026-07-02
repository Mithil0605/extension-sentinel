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
    "bookmarks": 8,
    "history": 12,
    "tabs": 10,
    "clipboardRead": 14,
    "clipboardWrite": 8,
    "debugger": 24,
    "webNavigation": 10,
    "storage": 3
  };

  const SUSPICIOUS_WORDS = [
    "free vpn",
    "unlimited vpn",
    "crypto",
    "wallet",
    "airdrop",
    "password",
    "coupon",
    "cashback",
    "proxy",
    "unlocker",
    "downloader",
    "token",
    "login"
  ];

  const TRUSTED_HOSTS = new Set([
    "addons.mozilla.org",
    "chromewebstore.google.com",
    "microsoftedge.microsoft.com",
    "github.com",
    "gitlab.com"
  ]);

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function safeText(value) {
    return String(value || "").trim();
  }

  function parseExtensionUrl(input) {
    try {
      const url = new URL(input);
      const host = url.hostname.replace(/^www\./, "");
      const path = url.pathname;
      const firefoxMatch = path.match(/\/(?:[^/]+\/)?firefox\/addon\/([^/?#]+)/i);
      const chromeMatch = path.match(/\/detail\/(?:[^/]+\/)?([a-p]{32})(?:[/?#]|$)/i);
      return {
        valid: true,
        href: url.href,
        host,
        slug: firefoxMatch ? firefoxMatch[1] : "",
        extensionId: chromeMatch ? chromeMatch[1] : "",
        marketplace: firefoxMatch ? "Firefox Add-ons" : chromeMatch ? "Chrome Web Store" : "Unknown"
      };
    } catch (error) {
      return { valid: false, error: "Enter a complete extension URL beginning with https://." };
    }
  }

  function normalizeAddonMetadata(metadata, parsedUrl) {
    const currentVersion = metadata && metadata.current_version ? metadata.current_version : {};
    const permissions = Array.isArray(currentVersion.permissions) ? currentVersion.permissions : [];
    const optionalPermissions = Array.isArray(currentVersion.optional_permissions)
      ? currentVersion.optional_permissions
      : [];
    const ratings = metadata && metadata.ratings ? metadata.ratings : {};
    return {
      name: safeText(metadata && metadata.name && (metadata.name["en-US"] || metadata.name.en || metadata.name)) || parsedUrl.slug || "Extension",
      summary: safeText(metadata && metadata.summary && (metadata.summary["en-US"] || metadata.summary.en || metadata.summary)),
      url: parsedUrl.href,
      host: parsedUrl.host,
      marketplace: parsedUrl.marketplace,
      permissions,
      optionalPermissions,
      users: Number(metadata && metadata.average_daily_users) || 0,
      rating: Number(ratings.average) || 0,
      reviews: Number(ratings.count) || 0,
      lastUpdated: safeText(currentVersion && currentVersion.files && currentVersion.files[0] && currentVersion.files[0].created),
      hasMetadata: Boolean(metadata)
    };
  }

  function scoreExtension(input) {
    const parsedUrl = parseExtensionUrl(input.url || "");
    const metadata = input.metadata || null;
    const addon = normalizeAddonMetadata(metadata, parsedUrl.valid ? parsedUrl : { href: input.url || "", host: "", marketplace: "Unknown" });
    const reasons = [];
    let score = 0;

    if (!parsedUrl.valid) {
      score += 60;
      reasons.push("The URL could not be validated as a marketplace or repository link.");
    } else if (!TRUSTED_HOSTS.has(parsedUrl.host)) {
      score += 34;
      reasons.push("The extension is not hosted on a commonly trusted extension marketplace.");
    }

    if (parsedUrl.valid && parsedUrl.marketplace === "Unknown") {
      score += 20;
      reasons.push("The URL does not look like a direct browser extension listing.");
    }

    const permissions = [...addon.permissions, ...addon.optionalPermissions];
    const uniquePermissions = Array.from(new Set(permissions));
    uniquePermissions.forEach((permission) => {
      if (Object.prototype.hasOwnProperty.call(HIGH_RISK_PERMISSIONS, permission)) {
        score += HIGH_RISK_PERMISSIONS[permission];
        reasons.push(`Requests high-risk permission: ${permission}`);
      }
      if (/^https?:\/\/\*\/\*$/.test(permission) || permission.includes("*://*/*")) {
        score += 16;
        reasons.push("Requests broad access across many websites.");
      }
    });

    const text = `${addon.name} ${addon.summary} ${input.url || ""}`.toLowerCase();
    SUSPICIOUS_WORDS.forEach((word) => {
      if (text.includes(word)) {
        score += 5;
        reasons.push(`Contains sensitive-risk keyword: ${word}`);
      }
    });

    if (addon.hasMetadata) {
      if (addon.users > 0 && addon.users < 1000) {
        score += 10;
        reasons.push("Low user count makes reputation harder to verify.");
      }
      if (addon.rating > 0 && addon.rating < 3.2) {
        score += 12;
        reasons.push("Low average rating.");
      }
      if (addon.reviews > 0 && addon.reviews < 10) {
        score += 6;
        reasons.push("Very few reviews.");
      }
    } else {
      score += 12;
      reasons.push("Marketplace metadata was unavailable, so the result uses URL and permission heuristics only.");
    }

    if (addon.hasMetadata && addon.users >= 1000000 && addon.rating >= 4.2 && addon.reviews >= 100) {
      score -= 45;
      reasons.push("Strong marketplace reputation reduces the risk score, but sensitive permissions still require review.");
    } else if (addon.hasMetadata && addon.users >= 100000 && addon.rating >= 4 && addon.reviews >= 50) {
      score -= 30;
      reasons.push("Good marketplace reputation reduces the risk score.");
    }

    score = clamp(score, 0, 100);
    const verdict = score >= 70 ? "Unsafe" : score >= 40 ? "Suspicious" : "Low Risk";
    const advice = verdict === "Unsafe"
      ? "Unsafe extension. Do not download."
      : verdict === "Suspicious"
        ? "Review the permissions and publisher before installing."
        : "No major warning signs were found, but verify the publisher before installing.";

    return {
      score,
      verdict,
      advice,
      addon,
      reasons: reasons.slice(0, 8),
      parsedUrl
    };
  }

  root.ExtensionRiskEngine = {
    parseExtensionUrl,
    scoreExtension,
    HIGH_RISK_PERMISSIONS
  };
})(typeof window !== "undefined" ? window : globalThis);
