let selectedKeyData = null;

function sendWithTimeout(msg, ms = 1200) {
  return Promise.race([
    browser.runtime.sendMessage(msg),
    new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))
  ]);
}

document.addEventListener("DOMContentLoaded", async () => {
  const tabSelect = document.getElementById("tabSelect");
  const keyInput = document.getElementById("keyInput");
  const modeSelect = document.getElementById("modeSelect");
  const intervalInput = document.getElementById("intervalInput");
  const startBtn = document.getElementById("startBtn");
  const stopBtn = document.getElementById("stopBtn");
  const status = document.getElementById("status");

  keyInput.focus();

  const updateTabStatus = async () => {
    const tabId = parseInt(tabSelect.value, 10);
    if (!tabId) return;
    try {
      const res = await sendWithTimeout({ action: "status", tabId }, 800);
      if (res && res.running && res.keyData) {
        status.textContent = `Running: ${res.keyData.key} (${res.mode}, ${res.interval}ms)`;
        status.className = "running";
      } else {
        status.textContent = "Ready (Alt+Shift+S to stop)";
        status.className = "";
      }
    } catch {
      status.textContent = "Ready (Alt+Shift+S to stop)";
      status.className = "";
    }
  };

  try {
    const tabs = await browser.tabs.query({});
    tabs.forEach(tab => {
      if (tab.url && (tab.url.startsWith("http") || tab.url.startsWith("file"))) {
        const opt = document.createElement("option");
        opt.value = tab.id;
        const host = tab.url.startsWith("file") ? "local file" : new URL(tab.url).hostname;
        opt.textContent = `${tab.title.slice(0, 28)} (${host})`;
        if (tab.active) opt.selected = true;
        tabSelect.appendChild(opt);
      }
    });
    updateTabStatus(); // non-blocking
  } catch (err) {
    status.textContent = "Failed to load tabs: " + err.message;
    status.className = "error";
  }

  tabSelect.addEventListener("change", updateTabStatus);

  keyInput.addEventListener("keydown", (e) => {
    e.preventDefault(); e.stopPropagation();
    selectedKeyData = {
      key: e.key, code: e.code, keyCode: e.keyCode || e.which,
      shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, altKey: e.altKey, metaKey: e.metaKey
    };
    keyInput.value = `${e.key} (${e.code})`;
    status.textContent = "Key selected";
    status.className = "";
  });

  startBtn.addEventListener("click", async () => {
    const tabId = parseInt(tabSelect.value, 10);
    const interval = Math.max(20, parseInt(intervalInput.value, 10) || 50);
    const mode = modeSelect.value;
    if (!tabId) { status.textContent = "Select a valid tab."; status.className = "error"; return; }
    if (!selectedKeyData) { status.textContent = "Press a key first."; status.className = "error"; keyInput.focus(); return; }
    try {
      const res = await sendWithTimeout({ action: "start", tabId, keyData: selectedKeyData, interval, mode });
      if (res && res.ok) window.close();
      else { status.textContent = "Error: " + (res?.error || "Unknown"); status.className = "error"; }
    } catch (err) {
      status.textContent = "Error: " + err.message;
      status.className = "error";
    }
  });

  stopBtn.addEventListener("click", async () => {
    const tabId = parseInt(tabSelect.value, 10);
    if (!tabId) return;
    try {
      const res = await sendWithTimeout({ action: "stop", tabId });
      if (res && res.ok) window.close();
      else { status.textContent = "Error: " + (res?.error || "Unknown"); status.className = "error"; }
    } catch (err) {
      status.textContent = "Error: " + err.message;
      status.className = "error";
    }
  });
});
