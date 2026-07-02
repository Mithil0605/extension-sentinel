(function () {
  const pageText = document.body ? document.body.innerText : "";
  const scan = window.ExtensionRiskEngine.scoreExtension({
    url: window.location.href,
    title: document.title,
    summary: pageText.slice(0, 8000)
  });

  if (scan.verdict !== "Unsafe") {
    return;
  }

  const banner = document.createElement("section");
  banner.setAttribute("role", "alert");
  banner.id = "extension-sentinel-warning";
  banner.textContent = "UNSAFE EXTENSION - DO NOT DOWNLOAD";
  Object.assign(banner.style, {
    position: "fixed",
    top: "0",
    left: "0",
    right: "0",
    zIndex: "2147483647",
    padding: "14px 18px",
    background: "#b3261e",
    color: "#ffffff",
    font: "800 16px system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
    textAlign: "center",
    boxShadow: "0 6px 24px rgba(0,0,0,0.22)"
  });
  document.documentElement.appendChild(banner);
})();
