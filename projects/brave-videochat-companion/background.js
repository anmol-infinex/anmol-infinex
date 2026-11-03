chrome.runtime.onInstalled.addListener(async () => {
  await chrome.storage.sync.get(null).then(async (settings) => {
    if (!Object.prototype.hasOwnProperty.call(settings, "disabledDomains")) {
      await chrome.storage.sync.set({ disabledDomains: [] });
    }
  });
  await chrome.storage.local.get({ sessionSeconds: 0, sessions: 0 });
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "toggle-video-tools") return;
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab?.id) return;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: "BVC_TOGGLE_PANEL" });
  } catch {
    // The content script is not active on this tab; the shortcut never injects it.
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== "BVC_PLAYBACK_TICK") return;
  (async () => {
    const increment = Math.max(0, Math.min(5, Number(message.seconds) || 0));
    const current = await chrome.storage.local.get({ sessions: 0, sessionSeconds: 0 });
    await chrome.storage.local.set({
      sessions: current.sessions + (message.newSession ? 1 : 0),
      sessionSeconds: current.sessionSeconds + increment
    });
    sendResponse({ ok: true });
  })().catch((error) => sendResponse({ ok: false, error: error?.message || String(error) }));
  return true;
});
