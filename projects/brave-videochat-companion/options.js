const disabledInput = document.getElementById("disabled");
const message = document.getElementById("message");

function formatDuration(totalSeconds) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  return hours ? hours + "h " + minutes + "m" : minutes + "m";
}

async function loadSettings() {
  const [settings, stats] = await Promise.all([
    chrome.storage.sync.get({ disabledDomains: [] }),
    chrome.storage.local.get({ sessions: 0, sessionSeconds: 0 })
  ]);
  disabledInput.value = settings.disabledDomains.join("\n");
  document.getElementById("sessions").textContent = String(stats.sessions);
  document.getElementById("time").textContent = formatDuration(stats.sessionSeconds);
}

document.getElementById("save").addEventListener("click", async () => {
  const values = disabledInput.value.split(/\r?\n/).map((value) => value.trim().toLowerCase()).filter(Boolean);
  const valid = values.filter((value) => /^[a-z0-9.-]+$/.test(value) && !value.startsWith(".") && !value.endsWith("."));
  if (valid.length !== values.length) {
    message.textContent = "Some entries are invalid. Use hostnames only, without paths or protocols.";
    return;
  }
  await chrome.storage.sync.set({ disabledDomains: [...new Set(valid)] });
  message.textContent = "Site exclusions saved.";
});

document.getElementById("reset").addEventListener("click", async () => {
  await chrome.storage.local.set({ sessions: 0, sessionSeconds: 0 });
  await loadSettings();
  message.textContent = "Statistics reset.";
});

loadSettings().catch((error) => { message.textContent = "Could not load settings: " + (error?.message || String(error)); });