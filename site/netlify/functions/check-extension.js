const AMO_BASE = "https://addons.mozilla.org/api/v5/addons/addon/";

function send(statusCode, payload) {
  return {
    statusCode,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff"
    },
    body: JSON.stringify(payload)
  };
}

function parseSlug(rawUrl) {
  const url = new URL(rawUrl);
  if (url.protocol !== "https:") {
    throw new Error("Only HTTPS extension URLs are accepted.");
  }
  const host = url.hostname.replace(/^www\./, "");
  if (host !== "addons.mozilla.org") {
    return { host, slug: "" };
  }
  const match = url.pathname.match(/\/(?:[^/]+\/)?firefox\/addon\/([^/?#]+)/i);
  return { host, slug: match ? match[1] : "" };
}

exports.handler = async function handler(event) {
  if (event.httpMethod !== "POST") {
    return send(405, { error: "Method not allowed" });
  }

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch (error) {
    return send(400, { error: "Invalid JSON body" });
  }

  const rawUrl = String(body.url || "").trim();
  if (rawUrl.length > 2048) {
    return send(400, { error: "URL is too long" });
  }

  try {
    const parsed = parseSlug(rawUrl);
    if (!parsed.slug) {
      return send(200, { metadata: null, source: "heuristic", message: "No Firefox Add-ons slug found." });
    }

    const response = await fetch(`${AMO_BASE}${encodeURIComponent(parsed.slug)}/`, {
      headers: {
        accept: "application/json",
        "user-agent": "ExtensionSentinel/1.0 security education project"
      }
    });

    if (!response.ok) {
      return send(200, { metadata: null, source: "heuristic", message: "Marketplace metadata unavailable." });
    }

    const metadata = await response.json();
    return send(200, { metadata, source: "addons.mozilla.org" });
  } catch (error) {
    return send(400, { error: error.message || "Unable to check extension URL" });
  }
};
