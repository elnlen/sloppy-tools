const runningTabs = new Set();

async function stopTab(tabId) {
  runningTabs.delete(tabId);
  await browser.scripting.executeScript({ target: { tabId, allFrames: true }, func: stopKeyLoop });
}

browser.commands.onCommand.addListener(async (cmd) => {
  if (cmd !== "stop-hold") return;
  const targets = Array.from(runningTabs);
  if (targets.length === 0) {
    const [active] = await browser.tabs.query({ active: true, currentWindow: true });
    if (active) targets.push(active.id);
  }
  for (const id of targets) {
    try { await stopTab(id); } catch {}
  }
});

browser.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  const { action, tabId } = msg;
  if (action === "start") {
    const { keyData, interval, mode } = msg;
    browser.scripting.executeScript({
      target: { tabId, allFrames: true },
      func: startKeyLoop,
      args: [keyData, interval, mode]
    }).then(() => { runningTabs.add(tabId); sendResponse({ ok: true }); })
      .catch(err => sendResponse({ ok: false, error: err.message }));
    return true;
  }
  if (action === "stop") {
    stopTab(tabId)
      .then(() => sendResponse({ ok: true }))
      .catch(err => sendResponse({ ok: false, error: err.message }));
    return true;
  }
  if (action === "status") {
    browser.scripting.executeScript({
      target: { tabId },
      func: () => ({
        running: !!window.__keyHoldTimer,
        keyData: window.__keyHoldData || null,
        mode: window.__keyHoldMode || null,
        interval: window.__keyHoldInterval || null
      })
    }).then(res => sendResponse(res?.[0]?.result || { running: false }))
      .catch(() => sendResponse({ running: false }));
    return true;
  }
});

function startKeyLoop(keyData, interval, mode) {
  if (window.__keyHoldTimer) clearInterval(window.__keyHoldTimer);
  if (window.__keyHoldTimeout) clearTimeout(window.__keyHoldTimeout);
  window.__keyHoldData = keyData;
  window.__keyHoldMode = mode;
  window.__keyHoldInterval = interval;

  const fire = (type, isRepeat) => {
    const target = document.activeElement || document.body || document.documentElement;
    const init = {
      key: keyData.key, code: keyData.code, keyCode: keyData.keyCode,
      charCode: type === "keypress" && keyData.key.length === 1 ? keyData.key.charCodeAt(0) : 0,
      which: keyData.keyCode, shiftKey: !!keyData.shiftKey, ctrlKey: !!keyData.ctrlKey,
      altKey: !!keyData.altKey, metaKey: !!keyData.metaKey, repeat: isRepeat,
      bubbles: true, cancelable: true
    };
    target.dispatchEvent(new KeyboardEvent(type, init));
  };

  let busy = false;
  const tick = (isFirst) => {
    if (busy) return;
    busy = true;
    try {
      if (mode === "tap") {
        fire("keydown", false);
        if (keyData.key.length === 1) fire("keypress", false);
        window.__keyHoldTimeout = setTimeout(() => {
          window.__keyHoldTimeout = null;
          fire("keyup", false);
        }, Math.min(20, Math.floor(interval / 2)));
      } else {
        fire("keydown", !isFirst);
        if (keyData.key.length === 1) fire("keypress", !isFirst);
      }
    } finally {
      busy = false;
    }
  };
  tick(true);
  window.__keyHoldTimer = setInterval(() => tick(false), interval);
}

function stopKeyLoop() {
  if (window.__keyHoldTimer) { clearInterval(window.__keyHoldTimer); window.__keyHoldTimer = null; }
  if (window.__keyHoldTimeout) { clearTimeout(window.__keyHoldTimeout); window.__keyHoldTimeout = null; }
  if (window.__keyHoldData) {
    const k = window.__keyHoldData;
    const target = document.activeElement || document.body || document.documentElement;
    target.dispatchEvent(new KeyboardEvent("keyup", {
      key: k.key, code: k.code, keyCode: k.keyCode, which: k.keyCode,
      shiftKey: !!k.shiftKey, ctrlKey: !!k.ctrlKey, altKey: !!k.altKey, metaKey: !!k.metaKey,
      bubbles: true, cancelable: true
    }));
    window.__keyHoldData = null; window.__keyHoldMode = null; window.__keyHoldInterval = null;
  }
}
