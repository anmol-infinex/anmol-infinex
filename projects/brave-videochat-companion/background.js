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