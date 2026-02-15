const MOON_PHASES = [
  "new",
  "waxing-crescent",
  "first-quarter",
  "waxing-gibbous",
  "full",
  "waning-gibbous",
  "last-quarter",
  "waning-crescent"
];

const SEASONS = ["winter", "spring", "summer", "autumn"];
const MOODS = ["alone", "with-someone", "doubtful", "hopeful", "grateful"];
const MOON_LABELS = {
  new: "New Moon",
  "waxing-crescent": "Waxing Crescent",
  "first-quarter": "First Quarter",
  "waxing-gibbous": "Waxing Gibbous",
  full: "Full Moon",
  "waning-gibbous": "Waning Gibbous",
  "last-quarter": "Last Quarter",
  "waning-crescent": "Waning Crescent"
};
const MOOD_LABELS = {
  alone: "Alone",
  "with-someone": "With Someone",
  doubtful: "Doubtful",
  hopeful: "Hopeful",
  grateful: "Grateful"
};
const MOON_SHADOW_OFFSET = {
  new: 0,
  "waxing-crescent": -60,
  "first-quarter": -108,
  "waxing-gibbous": -154,
  full: -255,
  "waning-gibbous": 154,
  "last-quarter": 108,
  "waning-crescent": 60
};
const MOON_GLOW = {
  new: "rgba(182, 199, 225, 0.08)",
  "waxing-crescent": "rgba(193, 210, 236, 0.11)",
  "first-quarter": "rgba(201, 218, 241, 0.13)",
  "waxing-gibbous": "rgba(210, 226, 246, 0.15)",
  full: "rgba(221, 235, 252, 0.18)",
  "waning-gibbous": "rgba(206, 222, 244, 0.14)",
  "last-quarter": "rgba(194, 211, 236, 0.12)",
  "waning-crescent": "rgba(184, 202, 228, 0.1)"
};

const moonSlider = document.getElementById("moonSlider");
const moonPreview = document.getElementById("moonPreview");
const moonShadow = document.getElementById("moonShadow");
const moonLabel = document.getElementById("moonLabel");
const homeMoon = document.getElementById("homeMoon");
const moodSelect = document.getElementById("moodSelect");
const seasonSelect = document.getElementById("seasonSelect");
const analyzeButton = document.getElementById("analyzeButton");
const analysisStatus = document.getElementById("analysisStatus");
const songLabel = document.getElementById("songLabel");
const songTitle = document.getElementById("songTitle");
const songMeta = document.getElementById("songMeta");
const songLine = document.getElementById("songLine");
const songEmbed = document.getElementById("songEmbed");
const starMap = document.getElementById("starMap");
const kiddushView = document.getElementById("kiddushView");
const kiddushReturn = document.getElementById("kiddushReturn");
const ritual = document.querySelector(".ritual");
let currentMoon = null;
let stopStarMap = null;
let shadowAnimFrame = 0;
let shadowCxCurrent = Number.parseFloat(moonShadow?.getAttribute("cx") || "140");
let isKiddushOpen = false;

function detectSeason(date) {
  const month = date.getMonth() + 1;
  if (month === 12 || month <= 2) return "winter";
  if (month <= 5) return "spring";
  if (month <= 8) return "summer";
  return "autumn";
}

function detectMoonPhase(date) {
  const knownNewMoonUtc = Date.UTC(2000, 0, 6, 18, 14, 0);
  const nowUtc = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
    date.getUTCHours(),
    date.getUTCMinutes(),
    date.getUTCSeconds()
  );

  const synodicMonth = 29.530588853;
  const daysSinceKnown = (nowUtc - knownNewMoonUtc) / 86400000;
  const age = ((daysSinceKnown % synodicMonth) + synodicMonth) % synodicMonth;
  const phaseIndex = Math.floor((age / synodicMonth) * 8) % 8;
  return MOON_PHASES[phaseIndex];
}

function getStateFromUrl(defaultMoon, defaultSeason) {
  const params = new URLSearchParams(window.location.search);
  const moon = params.get("moon");
  const season = params.get("season");
  const mood = params.get("mood");

  return {
    moon: MOON_PHASES.includes(moon) ? moon : defaultMoon,
    season: SEASONS.includes(season) ? season : "",
    mood: MOODS.includes(mood) ? mood : ""
  };
}

function updateUrl(moon, season, mood) {
  const params = new URLSearchParams(window.location.search);
  params.set("moon", moon);
  if (season) params.set("season", season);
  else params.delete("season");
  if (mood) params.set("mood", mood);
  else params.delete("mood");
  const next = `${window.location.pathname}?${params.toString()}`;
  window.history.replaceState({}, "", next);
}

function moonFromSliderValue(value) {
  return MOON_PHASES[Number(value)] ?? MOON_PHASES[0];
}

function sliderValueFromMoon(moon) {
  const index = MOON_PHASES.indexOf(moon);
  return index >= 0 ? String(index) : "0";
}

function animateMoonShadow(targetCx, duration = 560) {
  if (!moonShadow) return;
  if (shadowAnimFrame) window.cancelAnimationFrame(shadowAnimFrame);

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion || duration <= 0) {
    shadowCxCurrent = targetCx;
    moonShadow.setAttribute("cx", String(targetCx));
    return;
  }

  const startCx = shadowCxCurrent;
  const delta = targetCx - startCx;
  const startTime = performance.now();

  const step = (now) => {
    const t = Math.min(1, (now - startTime) / duration);
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    shadowCxCurrent = startCx + delta * eased;
    moonShadow.setAttribute("cx", shadowCxCurrent.toFixed(2));

    if (t < 1) shadowAnimFrame = window.requestAnimationFrame(step);
    else shadowAnimFrame = 0;
  };

  shadowAnimFrame = window.requestAnimationFrame(step);
}

function updateMoonDisplay(moon) {
  const offsetX = MOON_SHADOW_OFFSET[moon] ?? 0;
  const glow = MOON_GLOW[moon] ?? "rgba(196, 212, 236, 0.11)";
  const shadowCx = 140 + offsetX;

  animateMoonShadow(shadowCx);
  moonPreview.style.setProperty("--moon-glow", glow);
  moonLabel.textContent = MOON_LABELS[moon] ?? "New Moon";
  moonPreview.classList.toggle("can-open-kiddush", moon === "new");
  if (isKiddushOpen && moon !== "new") setKiddushMode(false);
  currentMoon = moon;
}

function setAnalyzingMode(isAnalyzing) {
  ritual.classList.toggle("is-analyzing", isAnalyzing);
}

function setResultMode(isResult) {
  ritual.classList.toggle("is-result", isResult);
}

function setDevelopingMode(isDeveloping) {
  ritual.classList.toggle("is-developing", isDeveloping);
}

function setKiddushMode(isOpen) {
  isKiddushOpen = isOpen;
  ritual.classList.toggle("is-kiddush", isOpen);
  if (kiddushView) kiddushView.setAttribute("aria-hidden", isOpen ? "false" : "true");
  if (isOpen && kiddushView) kiddushView.scrollTop = 0;
}

function startMoonLoadingAnimation() {
  const cycle = ["full", "waning-gibbous", "last-quarter", "waning-crescent", "new"];
  let index = 0;
  updateMoonDisplay(cycle[index]);

  const intervalId = window.setInterval(() => {
    index = (index + 1) % cycle.length;
    updateMoonDisplay(cycle[index]);
  }, 260);

  return () => window.clearInterval(intervalId);
}

function startStarMapAnimation() {
  if (!starMap) return () => {};

  const ctx = starMap.getContext("2d");
  if (!ctx) return () => {};

  let rafId = 0;
  let running = true;
  const stars = [];

  const resize = () => {
    const rect = ritual.getBoundingClientRect();
    starMap.width = Math.max(1, Math.floor(rect.width * window.devicePixelRatio));
    starMap.height = Math.max(1, Math.floor(rect.height * window.devicePixelRatio));
    starMap.style.width = `${rect.width}px`;
    starMap.style.height = `${rect.height}px`;
    ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
  };

  const resetStars = () => {
    stars.length = 0;
    const width = starMap.width / window.devicePixelRatio;
    const height = starMap.height / window.devicePixelRatio;
    const count = Math.max(26, Math.floor((width * height) / 21000));

    for (let i = 0; i < count; i += 1) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.09,
        vy: (Math.random() - 0.5) * 0.09,
        r: 0.9 + Math.random() * 1.45,
        a: 0.34 + Math.random() * 0.48
      });
    }
  };

  const draw = () => {
    if (!running) return;
    const width = starMap.width / window.devicePixelRatio;
    const height = starMap.height / window.devicePixelRatio;
    ctx.clearRect(0, 0, width, height);

    for (const s of stars) {
      s.x += s.vx;
      s.y += s.vy;
      if (s.x < 0 || s.x > width) s.vx *= -1;
      if (s.y < 0 || s.y > height) s.vy *= -1;
    }

    ctx.strokeStyle = "rgba(72, 58, 39, 0.28)";
    ctx.lineWidth = 0.75;
    for (let i = 0; i < stars.length; i += 1) {
      for (let j = i + 1; j < stars.length; j += 1) {
        const a = stars[i];
        const b = stars[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 92) {
          ctx.globalAlpha = (1 - dist / 92) * 0.9;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;

    for (const s of stars) {
      ctx.fillStyle = `rgba(45, 36, 24, ${s.a})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    rafId = window.requestAnimationFrame(draw);
  };

  resize();
  resetStars();
  draw();
  window.addEventListener("resize", resize);

  return () => {
    running = false;
    window.cancelAnimationFrame(rafId);
    window.removeEventListener("resize", resize);
    ctx.clearRect(0, 0, starMap.width, starMap.height);
  };
}

function pickSong(songs, moon, season, mood) {
  let topScore = -1;
  let candidates = [];

  for (const song of songs) {
    let score = 0;
    if (Array.isArray(song.moon) && song.moon.includes(moon)) score += 3;
    if (Array.isArray(song.season) && song.season.includes(season)) score += 2;
    if (Array.isArray(song.mood) && song.mood.includes(mood)) score += 1;

    if (score > topScore) {
      topScore = score;
      candidates = [song];
    } else if (score === topScore) {
      candidates.push(song);
    }
  }

  return candidates[Math.floor(Math.random() * candidates.length)];
}

function renderEmbed(embedUrl) {
  if (!embedUrl || !embedUrl.startsWith("https://open.spotify.com/embed/track/")) {
    songEmbed.innerHTML = "";
    return;
  }

  songEmbed.innerHTML = "";
  const iframe = document.createElement("iframe");
  iframe.src = embedUrl;
  iframe.loading = "eager";
  iframe.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
  iframe.style.opacity = "1";
  iframe.style.transform = "translateY(0)";
  songEmbed.appendChild(iframe);
}

function fadeInSong(song) {
  songLabel.classList.add("is-fading");
  songTitle.classList.add("is-fading");
  songMeta.classList.add("is-fading");
  songLine.classList.add("is-fading");
  songEmbed.classList.add("is-fading");

  songLabel.textContent = "Tonight's song:";
  songTitle.textContent = song.title;
  songMeta.textContent = `${song.album} (${song.year})`;
  songLine.textContent = song.descriptor;
  renderEmbed(song.embedUrl);

  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      songLabel.classList.remove("is-fading");
      songTitle.classList.remove("is-fading");
      songMeta.classList.remove("is-fading");
      songLine.classList.remove("is-fading");
      songEmbed.classList.remove("is-fading");
    });
  });
}

async function main() {
  const state = getStateFromUrl("full", "");
  moonSlider.value = sliderValueFromMoon(state.moon);
  updateMoonDisplay(state.moon);
  moodSelect.value = state.mood || "";
  seasonSelect.value = state.season || "";
  let songs = [];

  const renderSky = () => {
    const moon = moonFromSliderValue(moonSlider.value);
    const mood = MOODS.includes(moodSelect.value) ? moodSelect.value : "";
    const season = SEASONS.includes(seasonSelect.value) ? seasonSelect.value : "";
    updateMoonDisplay(moon);
    updateUrl(moon, season, mood);
    return { moon, season, mood };
  };

  const runMockAnalysis = async (moon, season, mood) => {
    const moodText = MOOD_LABELS[mood] ?? "Hopeful";
    const moonText = MOON_LABELS[moon] ?? "Moon";
    const steps = [
      `Reading ${moonText} pressure...`,
      `Holding ${season} light against ${moodText.toLowerCase()} weather...`,
      "Listening for the nearest true note..."
    ];

    for (const step of steps) {
      analysisStatus.textContent = step;
      await new Promise((resolve) => window.setTimeout(resolve, 720));
    }
  };

  const analyze = async () => {
    const { moon, season, mood } = renderSky();
    if (songs.length === 0) {
      analysisStatus.textContent = "The songs are sleeping for a moment.";
      return;
    }
    if (!season || !mood) {
      analysisStatus.textContent = "Choose a mood and season first.";
      return;
    }

    analyzeButton.disabled = true;
    setKiddushMode(false);
    setResultMode(false);
    setAnalyzingMode(true);
    setDevelopingMode(false);
    stopStarMap = startStarMapAnimation();
    const stopMoonLoading = startMoonLoadingAnimation();

    await runMockAnalysis(moon, season, mood);
    stopMoonLoading();
    if (stopStarMap) {
      stopStarMap();
      stopStarMap = null;
    }
    updateMoonDisplay(moon);
    const song = pickSong(songs, moon, season, mood);
    setAnalyzingMode(false);
    songLabel.textContent = "";
    songTitle.textContent = "";
    songMeta.textContent = "";
    songLine.textContent = "";
    songEmbed.innerHTML = "";
    setResultMode(true);
    fadeInSong(song);
    analysisStatus.textContent = "Analysis complete.";
    analyzeButton.disabled = false;
  };

  moonSlider.addEventListener("input", () => {
    renderSky();
  });
  moodSelect.addEventListener("change", () => {
    renderSky();
  });
  seasonSelect.addEventListener("change", () => {
    renderSky();
  });
  analyzeButton.addEventListener("click", analyze);
  moonPreview.addEventListener("click", () => {
    if (currentMoon === "new" && !ritual.classList.contains("is-analyzing") && !ritual.classList.contains("is-result")) {
      setKiddushMode(true);
    }
  });
  if (kiddushView) {
    kiddushView.addEventListener("click", (event) => {
      if (isKiddushOpen && event.target === kiddushView) setKiddushMode(false);
    });
  }
  if (kiddushReturn) {
    kiddushReturn.addEventListener("click", () => {
      setKiddushMode(false);
    });
  }
  homeMoon.addEventListener("click", () => {
    setResultMode(false);
    setDevelopingMode(false);
    setKiddushMode(false);
    songLabel.textContent = "";
    songTitle.textContent = "";
    songMeta.textContent = "";
    songLine.textContent = "";
    songEmbed.innerHTML = "";
    analysisStatus.textContent = "";
    if (stopStarMap) {
      stopStarMap();
      stopStarMap = null;
    }
  });

  renderSky();
  songLabel.textContent = "";
  songTitle.textContent = "";
  songMeta.textContent = "";
  songLine.textContent = "";
  songEmbed.innerHTML = "";

  try {
    const response = await fetch("songs.json", { cache: "no-store" });
    songs = await response.json();
  } catch (error) {
    songLabel.textContent = "";
    songTitle.textContent = "Sky is quiet";
    songMeta.textContent = "";
    songLine.textContent = "The songs are sleeping for a moment.";
    songEmbed.innerHTML = "";
    console.error(error);
  }
}

main();
