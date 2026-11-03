const domainNode = document.getElementById("domain");
const statusNode = document.getElementById("status");
const enableButton = document.getElementById("enable");
const disableButton = document.getElementById("disable");
let currentTab = null;
let currentUrl = null;
let currentDomain = "";

function setStatus(message) {
  statusNode.textContent = message;
}

function getDomain(url) {
  try {
    const parsed = new URL(url);
    if (!["http:", "https:"].includes(parsed.protocol)) return "";
    return parsed.hostname.toLowerCase();
  } catch {
    return "";
  }
}

async function initialize() {
  const [tabs, settings] = await Promise.all([
    chrome.tabs.query({ active: true, lastFocusedWindow: true }),
    chrome.storage.sync.get({ disabledDomains: [] })
  ]);
  currentTab = tabs[0] || null;
  currentUrl = currentTab?.url || "";
  currentDomain = getDomain(currentUrl);
  domainNode.textContent = currentDomain || "This page cannot be enabled";
  const disabled = currentDomain && settings.disabledDomains.includes(currentDomain);
  const permitted = currentUrl && await chrome.permissions.contains({
    origins: [new URL(currentUrl).origin + "/*"]
  }).catch(() => false);

  enableButton.disabled = !currentDomain || Boolean(disabled);
  disableButton.disabled = !currentDomain || (!permitted && !disabled);
  if (!currentDomain) {
    setStatus("Open a normal HTTP or HTTPS website to use the companion.");
  } else if (disabled) {
    setStatus("The companion is disabled on this website. Re-enable it by removing the site from the exclusion list in Settings.");
  } else if (permitted) {
    setStatus("Site permission is already granted. Enable the controls on this tab.");
  } else {
    setStatus("This website is not enabled. Your permission is requested only when you press the button.");
  }
}

enableButton.addEventListener("click", () => {
  if (!currentTab || !currentUrl || !currentDomain) return;
  const originPattern = new URL(currentUrl).origin + "/*";
  chrome.permissions.request({ origins: [originPattern] }, async (granted) => {
    if (chrome.runtime.lastError) {
      setStatus("Permission request failed: " + chrome.runtime.lastError.message);
      return;
    }
    if (!granted) {
      setStatus("Permission was not granted. No page script was injected.");
      return;
    }
    try {
      const settings = await chrome.storage.sync.get({ disabledDomains: [] });
      if (settings.disabledDomains.includes(currentDomain)) {
        setStatus("This website is on your disabled list. Remove it in Settings first.");
        return;
      }
      await chrome.scripting.executeScript({
        target: { tabId: currentTab.id },
        files: ["content.js"]
      });
      setStatus("Video controls enabled for this tab. Select a video inside the page panel.");
    } catch (error) {
      setStatus("Could not enable this tab: " + (error?.message || String(error)));
    }
  });
});

disableButton.addEventListener("click", async () => {
  if (!currentDomain) return;
  const settings = await chrome.storage.sync.get({ disabledDomains: [] });
  const disabledDomains = [...new Set([...settings.disabledDomains, currentDomain])];
  await chrome.storage.sync.set({ disabledDomains });
  setStatus("Disabled on this website. Existing page controls disappear after you reload the tab.");
  enableButton.disabled = true;
});

document.getElementById("options").addEventListener("click", () => chrome.runtime.openOptionsPage());
initialize().catch((error) => setStatus("Initialization error: " + (error?.message || String(error))));