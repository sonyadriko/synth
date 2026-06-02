const promptEl = document.getElementById("prompt");
const durationEl = document.getElementById("duration");
const durationDisplay = document.getElementById("durationDisplay");
const durationFill = document.getElementById("durationFill");
const charCount = document.getElementById("charCount");
const generateBtn = document.getElementById("generateBtn");
const btnText = generateBtn.querySelector(".btn-text");
const btnLoading = generateBtn.querySelector(".btn-loading");
const errorEl = document.getElementById("error");
const playerSection = document.getElementById("playerSection");
const playPauseBtn = document.getElementById("playPauseBtn");
const playIcon = document.getElementById("playIcon");
const pauseIcon = document.getElementById("pauseIcon");
const currentTimeEl = document.getElementById("currentTime");
const totalTimeEl = document.getElementById("totalTime");
const downloadBtn = document.getElementById("downloadBtn");
const regenerateBtn = document.getElementById("regenerateBtn");

let wavesurfer = null;

// ─── Background Canvas ───

(function initBackground() {
  const canvas = document.getElementById("bgCanvas");
  const ctx = canvas.getContext("2d");
  let w, h;

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener("resize", resize);

  const waves = [
    { amplitude: 40, wavelength: 0.003, speed: 0.0008, color: "rgba(0,229,255,0.07)", phase: 0 },
    { amplitude: 30, wavelength: 0.004, speed: 0.0012, color: "rgba(178,77,255,0.06)", phase: 2 },
    { amplitude: 50, wavelength: 0.002, speed: 0.0006, color: "rgba(255,45,120,0.04)", phase: 4 },
  ];

  function draw(time) {
    ctx.clearRect(0, 0, w, h);

    // Gradient base
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.3, 0, w * 0.5, h * 0.3, w * 0.7);
    grad.addColorStop(0, "rgba(17,22,48,0.6)");
    grad.addColorStop(1, "rgba(7,10,19,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Waves
    for (const wave of waves) {
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 2) {
        const y = h * 0.55 + Math.sin(x * wave.wavelength + time * wave.speed + wave.phase) * wave.amplitude
          + Math.sin(x * wave.wavelength * 0.5 + time * wave.speed * 1.3) * wave.amplitude * 0.4;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = wave.color;
      ctx.fill();
    }

    requestAnimationFrame(draw);
  }

  requestAnimationFrame(draw);
})();

// ─── Helpers ───

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function updateDurationDisplay() {
  const val = parseInt(durationEl.value, 10);
  durationDisplay.textContent = formatTime(val);
  const pct = ((val - 5) / (300 - 5)) * 100;
  durationFill.style.width = pct + "%";
}

function showError(msg) {
  errorEl.textContent = msg;
  errorEl.hidden = false;
}

function hideError() {
  errorEl.hidden = true;
}

function setLoading(loading) {
  generateBtn.disabled = loading;
  btnText.hidden = loading;
  btnLoading.hidden = !loading;
}

// ─── Init ───

updateDurationDisplay();

durationEl.addEventListener("input", updateDurationDisplay);

promptEl.addEventListener("input", () => {
  charCount.textContent = promptEl.value.length;
});

// ─── Generate ───

async function generate() {
  if (generateBtn.disabled) return;

  const prompt = promptEl.value.trim();
  const duration = parseInt(durationEl.value, 10);

  if (!prompt) {
    showError("Please enter a prompt describing the music you want.");
    promptEl.focus();
    return;
  }

  hideError();
  setLoading(true);
  playerSection.hidden = true;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 300000);

    const res = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, duration }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.detail || `Server error (${res.status})`);
    }

    const data = await res.json();
    showPlayer(data.audio_url, data.prompt);
  } catch (err) {
    if (err.name === "AbortError") {
      showError("Generation timed out (5 min). Try a shorter duration.");
    } else {
      showError(err.message || "Generation failed. Please try again.");
    }
  } finally {
    setLoading(false);
  }
}

generateBtn.addEventListener("click", (e) => {
  e.preventDefault();
  generate();
});

// ─── Player ───

function showPlayer(audioUrl, promptText) {
  playerSection.hidden = false;

  if (wavesurfer) {
    wavesurfer.destroy();
  }

  const waveformEl = document.getElementById("waveform");
  waveformEl.innerHTML = "";

  wavesurfer = WaveSurfer.create({
    container: waveformEl,
    waveColor: "#2d3a7a",
    progressColor: "#00e5ff",
    cursorColor: "#b24dff",
    cursorWidth: 2,
    height: 80,
    barWidth: 2,
    barGap: 2,
    barRadius: 3,
    url: audioUrl,
  });

  wavesurfer.on("ready", () => {
    totalTimeEl.textContent = formatTime(wavesurfer.getDuration());
  });

  wavesurfer.on("audioprocess", () => {
    currentTimeEl.textContent = formatTime(wavesurfer.getCurrentTime());
  });

  wavesurfer.on("interaction", () => {
    currentTimeEl.textContent = formatTime(wavesurfer.getCurrentTime());
  });

  wavesurfer.on("finish", () => {
    playIcon.hidden = false;
    pauseIcon.hidden = true;
  });

  wavesurfer.on("error", (err) => {
    showError("Failed to load audio: " + (err.message || err));
  });

  downloadBtn.href = audioUrl;
  downloadBtn.download = `${promptText.replace(/\s+/g, "_").slice(0, 40)}_${Date.now()}.wav`;

  playIcon.hidden = false;
  pauseIcon.hidden = true;
  currentTimeEl.textContent = "0:00";
}

// ─── Controls ───

playPauseBtn.addEventListener("click", () => {
  if (!wavesurfer) return;
  wavesurfer.playPause();
  const playing = wavesurfer.isPlaying();
  playIcon.hidden = playing;
  pauseIcon.hidden = !playing;
});

regenerateBtn.addEventListener("click", () => {
  generate();
});

// ─── Keyboard ───

document.addEventListener("keydown", (e) => {
  if (e.code === "Space" && e.target === document.body) {
    e.preventDefault();
    playPauseBtn.click();
  }
});
