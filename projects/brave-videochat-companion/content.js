(() => {
  if (window.__BRAVE_VIDEOCHAT_COMPANION__) {
    window.__BRAVE_VIDEOCHAT_COMPANION__.toggle();
    return;
  }

  const state = {
    videos: [],
    selected: null,
    effects: new WeakMap(),
    seconds: 0,
    countedSession: false
  };

  const host = document.createElement("div");
  host.id = "brave-videochat-companion-root";
  host.style.cssText = "all:initial;position:fixed;z-index:2147483647;right:16px;bottom:16px;";
  const shadow = host.attachShadow({ mode: "closed" });
  shadow.innerHTML = \`
    <style>
      * { box-sizing: border-box; }
      .panel { width: 280px; overflow: hidden; border: 1px solid #bdbdbd; border-radius: 12px; background: #f6f6f6; color: #202124; box-shadow: 0 8px 30px #0003; font: 12px/1.45 system-ui, sans-serif; }
      .head { display:flex; justify-content:space-between; align-items:center; padding:10px 12px; background:#e9e9e9; border-bottom:1px solid #d0d0d0; }
      .brand { font-weight:750; letter-spacing:.01em; }
      button, select { font: inherit; }
      button { border:1px solid #bdbdbd; border-radius:7px; background:#fff; color:#222; padding:7px 8px; cursor:pointer; }
      button:hover { background:#ededed; }
      .close { padding:3px 7px; font-weight:700; }
      .body { padding:10px 12px 12px; }
      .hint { color:#666; font-size:10px; margin:0 0 8px; }
      select { width:100%; padding:8px; border:1px solid #bdbdbd; border-radius:7px; background:#fff; color:#222; margin-bottom:8px; }
      .grid { display:grid; grid-template-columns:1fr 1fr; gap:6px; }
      .grid button:last-child { grid-column:1 / -1; }
      .stat { margin-top:9px; padding-top:8px; border-top:1px solid #ddd; color:#555; font-size:10px; }
      .notice { color:#666; font-size:10px; margin-top:8px; }
      .launcher { display:none; border-radius:20px; padding:9px 12px; background:#222; color:white; border:1px solid #222; box-shadow:0 3px 15px #0003; }
      .collapsed .panel { display:none; }
      .collapsed .launcher { display:block; }
      button:disabled { opacity:.45; cursor:not-allowed; }
    </style>
    <div class="panel">
      <div class="head"><span class="brand">VIDEOCHAT COMPANION</span><button class="close" id="minimize" title="Minimize">—</button></div>
      <div class="body">
        <p class="hint">Choose the video element you want to control. Selection is manual.</p>
        <select id="video-select" aria-label="Select a video"><option value="">Scanning videos…</option></select>
        <div class="grid">
          <button id="refresh">Refresh videos</button>
          <button id="blur">Blur video</button>
          <button id="hide">Hide video</button>
          <button id="mute">Mute video</button>
          <button id="pip">Picture-in-Picture</button>
        </div>
        <div class="stat" id="stats">Session time: 0m 0s · Videos found: 0</div>
        <div class="notice">Peer IP and location are intentionally not collected. Browser privacy and site moderation controls are left unchanged.</div>
      </div>
    </div>
    <button class="launcher" id="restore">Video tools</button>
  \`;

  document.documentElement.appendChild(host);
  const panel = shadow.querySelector(".panel");
  const select = shadow.querySelector("#video-select");
  const stats = shadow.querySelector("#stats");

  function getEffects(video) {
    if (!state.effects.has(video)) {
      state.effects.set(video, {
        blurred: false,
        hidden: false,
        originalFilter: video.style.filter,
        originalVisibility: video.style.visibility,
        originalOpacity: video.style.opacity,
        originalPointerEvents: video.style.pointerEvents
      });
    }
    return state.effects.get(video);
  }

  function selectedVideo() {
    return state.videos[Number(select.value)] || null;
  }

  function scanVideos() {
    state.videos = Array.from(document.querySelectorAll("video")).filter((video) => {
      const rect = video.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });
    const previous = select.value;
    select.replaceChildren();
    if (!state.videos.length) {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = "No visible videos detected";
      select.append(option);
      state.selected = null;
    } else {
      state.videos.forEach((video, index) => {
        const option = document.createElement("option");
        option.value = String(index);
        option.textContent = "Video " + (index + 1) + (video.paused ? " · paused" : " · playing");
        select.append(option);
      });
      select.value = previous && Number(previous) < state.videos.length ? previous : "0";
      state.selected = selectedVideo();
    }
    updateStats();
    updateButtons();
  }

  function updateButtons() {
    const video = selectedVideo();
    const effects = video ? getEffects(video) : null;
    shadow.querySelector("#blur").textContent = effects?.blurred ? "Remove blur" : "Blur video";
    shadow.querySelector("#hide").textContent = effects?.hidden ? "Show video" : "Hide video";
    shadow.querySelector("#mute").textContent = video?.muted ? "Unmute video" : "Mute video";
    for (const id of ["blur", "hide", "mute", "pip"]) shadow.querySelector("#" + id).disabled = !video;
  }

  function updateStats() {
    const minutes = Math.floor(state.seconds / 60);
    const seconds = state.seconds % 60;
    stats.textContent = "Session time: " + minutes + "m " + seconds + "s · Videos found: " + state.videos.length;
  }

  shadow.querySelector("#refresh").addEventListener("click", scanVideos);
  select.addEventListener("change", () => {
    state.selected = selectedVideo();
    updateButtons();
  });
  shadow.querySelector("#blur").addEventListener("click", () => {
    const video = selectedVideo();
    if (!video) return;
    const effects = getEffects(video);
    effects.blurred = !effects.blurred;
    video.style.filter = effects.blurred ? "blur(14px)" : effects.originalFilter;
    updateButtons();
  });
  shadow.querySelector("#hide").addEventListener("click", () => {
    const video = selectedVideo();
    if (!video) return;
    const effects = getEffects(video);
    effects.hidden = !effects.hidden;
    video.style.visibility = effects.hidden ? "hidden" : effects.originalVisibility;
    video.style.opacity = effects.hidden ? "0" : effects.originalOpacity;
    video.style.pointerEvents = effects.hidden ? "none" : effects.originalPointerEvents;
    updateButtons();
  });
  shadow.querySelector("#mute").addEventListener("click", () => {
    const video = selectedVideo();
    if (!video) return;
    video.muted = !video.muted;
    updateButtons();
  });
  shadow.querySelector("#pip").addEventListener("click", async () => {
    const video = selectedVideo();
    if (!video) return;
    try {
      if (document.pictureInPictureElement === video) await document.exitPictureInPicture();
      else if (document.pictureInPictureEnabled && video.requestPictureInPicture) await video.requestPictureInPicture();
      else throw new Error("Picture-in-Picture is not supported for this video.");
    } catch (error) {
      window.alert("Picture-in-Picture could not start: " + (error?.message || String(error)));
    }
  });
  shadow.querySelector("#minimize").addEventListener("click", () => host.classList.add("collapsed"));
  shadow.querySelector("#restore").addEventListener("click", () => host.classList.remove("collapsed"));

  function toggle() {
    host.classList.toggle("collapsed");
  }
  window.__BRAVE_VIDEOCHAT_COMPANION__ = { toggle };
  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === "BVC_TOGGLE_PANEL") toggle();
  });

  async function tick() {
    const playing = state.videos.some((video) => !video.paused && !video.ended);
    if (playing) {
      state.seconds += 5;
      if (!state.countedSession) {
        state.countedSession = true;
        const current = await chrome.storage.local.get({ sessions: 0 });
        await chrome.storage.local.set({ sessions: current.sessions + 1 });
      }
      const current = await chrome.storage.local.get({ sessionSeconds: 0 });
      await chrome.storage.local.set({ sessionSeconds: current.sessionSeconds + 5 });
    }
    updateStats();
  }

  scanVideos();
  const observer = new MutationObserver(() => {
    clearTimeout(window.__bvcScanTimer);
    window.__bvcScanTimer = setTimeout(scanVideos, 700);
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  setInterval(tick, 5000);
})();