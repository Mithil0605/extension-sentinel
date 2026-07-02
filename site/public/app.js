const form = document.querySelector("#scan-form");
const input = document.querySelector("#extension-url");
const result = document.querySelector("#result");
const sampleButtons = document.querySelectorAll(".sample-button");

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[char]);
}

function formatNumber(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) {
    return "Unknown";
  }
  return new Intl.NumberFormat("en").format(number);
}

function renderScan(scan) {
  const className = scan.verdict === "Unsafe"
    ? "result result--unsafe"
    : scan.verdict === "Suspicious"
      ? "result result--suspicious"
      : "result result--low";
  const findings = scan.reasons.length
    ? scan.reasons.map((reason) => `<li>${escapeHtml(reason)}</li>`).join("")
    : "<li>No major warning signs found.</li>";
  const permissions = scan.addon.permissions && scan.addon.permissions.length
    ? scan.addon.permissions.slice(0, 8).map((permission) => `<span>${escapeHtml(permission)}</span>`).join("")
    : "<span>No permission metadata</span>";
  const metadataState = scan.addon.hasMetadata ? "Verified marketplace metadata" : "Heuristic-only analysis";

  result.className = className;
  result.innerHTML = `
    <div>
      <div class="result-topline">
        <span class="badge">${escapeHtml(scan.verdict)} · ${scan.score}/100</span>
        <span class="source-pill">${escapeHtml(metadataState)}</span>
      </div>
      <h3>${escapeHtml(scan.advice)}</h3>
      <p>${escapeHtml(scan.addon.name)} · ${escapeHtml(scan.addon.marketplace || "Unknown source")}</p>
      <progress class="score" max="100" value="${scan.score}" aria-label="Risk score ${scan.score} out of 100"></progress>
      <dl class="meta-grid">
        <div><dt>Users</dt><dd>${escapeHtml(formatNumber(scan.addon.users))}</dd></div>
        <div><dt>Rating</dt><dd>${escapeHtml(scan.addon.rating || "Unknown")}</dd></div>
        <div><dt>Reviews</dt><dd>${escapeHtml(formatNumber(scan.addon.reviews))}</dd></div>
      </dl>
      <div class="permission-list" aria-label="Detected permissions">${permissions}</div>
      <ul class="findings">${findings}</ul>
    </div>
  `;
}

function renderError(message) {
  result.className = "result result--unsafe";
  result.innerHTML = `
    <div>
      <span class="badge">Invalid</span>
      <h3>Unable to verify that extension URL.</h3>
      <p>${escapeHtml(message)}</p>
    </div>
  `;
}

async function fetchMetadata(url) {
  const response = await fetch("/.netlify/functions/check-extension", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ url })
  });
  if (!response.ok) {
    return null;
  }
  return response.json();
}

async function runScan(url) {
  result.className = "result result--loading";
  result.innerHTML = `
    <div>
      <span class="badge">Scanning</span>
      <h3>Checking extension metadata...</h3>
      <p>Validating URL structure, retrieving marketplace signals, and scoring risky permissions.</p>
    </div>
  `;

  try {
    let metadata = null;
    try {
      const payload = await fetchMetadata(url);
      metadata = payload && payload.metadata ? payload.metadata : null;
    } catch (error) {
      metadata = null;
    }
    renderScan(window.ExtensionRiskEngine.scoreExtension({ url, metadata }));
  } catch (error) {
    renderError(error.message || "The URL could not be checked.");
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  runScan(input.value.trim());
});

sampleButtons.forEach((button) => {
  button.addEventListener("click", () => {
    input.value = button.dataset.url;
    runScan(input.value);
  });
});
