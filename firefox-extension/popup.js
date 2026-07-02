const statusEl = document.querySelector("#status");

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[char]);
}

function render(scan) {
  const unsafe = scan.verdict === "Unsafe";
  const reasons = scan.reasons.length
    ? `<ul>${scan.reasons.map((reason) => `<li>${escapeHtml(reason)}</li>`).join("")}</ul>`
    : "";
  statusEl.className = unsafe ? "status status--unsafe" : "status status--safe";
  statusEl.innerHTML = `
    <span class="badge">${escapeHtml(scan.verdict)} · ${scan.score}/100</span>
    <h1>${escapeHtml(scan.advice)}</h1>
    <p>${escapeHtml(scan.parsed.href || "No extension page detected.")}</p>
    ${reasons}
  `;
}

async function getActiveTab() {
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  return tabs[0];
}

getActiveTab()
  .then((tab) => {
    render(window.ExtensionRiskEngine.scoreExtension({
      url: tab && tab.url ? tab.url : "",
      title: tab && tab.title ? tab.title : ""
    }));
  })
  .catch(() => {
    statusEl.className = "status status--unsafe";
    statusEl.innerHTML = `
      <span class="badge">Unavailable</span>
      <h1>Unable to read the current tab.</h1>
      <p>Open a Mozilla Add-ons extension page and try again.</p>
    `;
  });
