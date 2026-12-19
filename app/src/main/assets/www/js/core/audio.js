window.Castle = window.Castle || {};

window.Castle.Audio = (function() {
  let _currentAudio = null;
  let _audioCtx = null;
  let _androidTTS = null;
  let _androidTTSReady = false;
  const _memUrls = new Map();

  function initAndroidTTS() {
    try {
      if (typeof window.plus === "undefined" || !plus.android || _androidTTS) return;
      const main = plus.android.runtimeMainActivity();
      const TTS = plus.android.importClass("android.speech.tts.TextToSpeech");
      const Locale = plus.android.importClass("java.util.Locale");
      const listener = plus.android.implements("android.speech.tts.TextToSpeech$OnInitListener", {
        onInit: function(status) {
          if (status === 0 && _androidTTS) {
            const acc = window.Castle.State?.accent || "us";
            _androidTTS.setLanguage(acc === "uk" ? Locale.UK : Locale.US);
            try {
              const voices = _androidTTS.getVoices();
              if (voices) {
                const it = voices.iterator();
                const prefix = acc === "uk" ? "en-gb" : "en-us";
                let best = null, bestScore = -1;
                while (it.hasNext()) {
                  const v = it.next();
                  const name = String(v.getName() || "").toLowerCase();
                  if (name.includes(prefix)) {
                    let score = 1;
                    if (name.includes("network") || name.includes("neural") || name.includes("wavenet")) score += 5;
                    if (name.includes("sfg") || name.includes("tpf") || name.includes("iol") || name.includes("female")) score += 2;
                    if (score > bestScore) { bestScore = score; best = v; }
                  }
                }
                if (best) _androidTTS.setVoice(best);
              }
            } catch(err) {}
            _androidTTSReady = true;
          }
        }
      });
      _androidTTS = new TTS(main, listener);
    } catch(e) {}
  }
  document.addEventListener("plusready", initAndroidTTS, false);

  function stop() {
    if (_currentAudio) {
      try { _currentAudio.pause(); _currentAudio.src = ""; } catch(e) {}
      _currentAudio = null;
    }
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch(e) {}
  }

  function playSfx(type) {
    if (window.Castle.State?.sfx === "off") return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!_audioCtx) _audioCtx = new AC();
      if (_audioCtx.state === "suspended") _audioCtx.resume();
      const now = _audioCtx.currentTime;
      const tone = (freq, start, dur, wave = "sine", vol = 0.13) => {
        const o = _audioCtx.createOscillator(), g = _audioCtx.createGain();
        o.type = wave; o.frequency.setValueAtTime(freq, now + start);
        g.gain.setValueAtTime(vol, now + start); g.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
        o.connect(g); g.connect(_audioCtx.destination); o.start(now + start); o.stop(now + start + dur);
      };
      if (type === "pop") { tone(520, 0, 0.08, "sine", 0.15); tone(880, 0.04, 0.09, "triangle", 0.11); }
      else if (type === "good") { tone(523, 0, 0.11); tone(659, 0.09, 0.11); tone(784, 0.18, 0.16); }
      else if (type === "win") { tone(523, 0, 0.11); tone(659, 0.09, 0.11); tone(784, 0.18, 0.11); tone(1046, 0.27, 0.3); }
      else if (type === "wrong") { tone(250, 0, 0.14, "sawtooth", 0.07); tone(200, 0.12, 0.16, "sawtooth", 0.07); }
      else if (type === "flip") { tone(440, 0, 0.05, "triangle", 0.09); }
      else if (type === "pet") { tone(660, 0, 0.08); tone(880, 0.08, 0.13); }
    } catch(e) {}
  }

  function fireConfetti() {
    const c = document.getElementById("confettiCanvas");
    if (!c) return;
    const ctx = c.getContext("2d");
    c.width = window.innerWidth; c.height = window.innerHeight;
    const colors = ["#ff7eb3","#9b7bff","#ffb830","#3ecfb2","#60a5fa","#f472b6"];
    const pieces = Array.from({length: 52}, () => ({
      x: c.width * (0.2 + Math.random() * 0.6), y: c.height * 0.35,
      vx: (Math.random() - 0.5) * 11, vy: -4 - Math.random() * 8,
      size: 6 + Math.random() * 6, color: colors[Math.floor(Math.random()*colors.length)],
      rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.25, life: 64
    }));
    function step() {
      ctx.clearRect(0, 0, c.width, c.height);
      let alive = false;
      pieces.forEach(p => {
        if (p.life <= 0) return;
        alive = true; p.x += p.vx; p.y += p.vy; p.vy += 0.32; p.rot += p.vr; p.life--;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.color; ctx.fillRect(-p.size/2, -p.size/2, p.size, p.size * 0.65);
        ctx.restore();
      });
      if (alive) requestAnimationFrame(step); else ctx.clearRect(0, 0, c.width, c.height);
    }
    step();
  }

  function speakNative(cleanText, slowMode, finish) {
    const st = window.Castle.State || {};
    try {
      if (typeof window.plus !== "undefined" && plus.android) {
        if (!_androidTTS) initAndroidTTS();
        if (_androidTTS && _androidTTSReady) {
          _androidTTS.setPitch(1.06);
          _androidTTS.setSpeechRate(slowMode ? 0.78 : 0.96);
          _androidTTS.speak(cleanText, 0, null);
          setTimeout(finish, Math.max(1500, cleanText.length * 70));
          return true;
        }
      }
      if (typeof window.speechSynthesis !== "undefined") {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(cleanText);
        const lang = st.accent === "uk" ? "en-GB" : "en-US";
        u.lang = lang; u.rate = slowMode ? 0.78 : 0.96; u.pitch = 1.06;
        const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
        const good = voices.find(v => v.lang.startsWith(lang) && /natural|neural|google|samantha|aria|jenny|sonia/i.test(v.name))
          || voices.find(v => v.lang.startsWith(lang));
        if (good) u.voice = good;
        u.onend = finish; u.onerror = finish;
        window.speechSynthesis.speak(u);
        return true;
      }
    } catch(e) {}
    return false;
  }

  async function playCachedOrFetch(cacheKey, fetcher, slowMode, finish, fallbackFn) {
    const playBlobUrl = (url) => {
      const audio = new Audio();
      _currentAudio = audio;
      audio.src = url;
      audio.playbackRate = slowMode ? 0.82 : 1.0;
      audio.onended = () => { if (_currentAudio === audio) finish(); };
      audio.onerror = () => { if (_currentAudio === audio) fallbackFn(); };
      const p = audio.play();
      if (p && typeof p.catch === "function") p.catch(() => { if (_currentAudio === audio) fallbackFn(); });
    };

    if (_memUrls.has(cacheKey)) { playBlobUrl(_memUrls.get(cacheKey)); return; }
    const cachedBlob = await window.Castle.DB.getAudio(cacheKey);
    if (cachedBlob) {
      const u = URL.createObjectURL(cachedBlob);
      _memUrls.set(cacheKey, u);
      playBlobUrl(u);
      return;
    }

    try {
      const blob = await fetcher();
      if (!blob) throw new Error("Empty blob");
      await window.Castle.DB.setAudio(cacheKey, blob);
      const u = URL.createObjectURL(blob);
      _memUrls.set(cacheKey, u);
      playBlobUrl(u);
    } catch(e) {
      fallbackFn();
    }
  }

  function speak(text, slowMode = false, onEnd = null) {
    let done = false;
    const finish = () => { if (!done) { done = true; if (typeof onEnd === "function") onEnd(); } };
    if (!text) { finish(); return; }
    const cleanText = String(text).replace(/[\r\n]+/g, " ").replace(/[^\w\s.,!?'-]/g, "").trim();
    if (!cleanText) { finish(); return; }
    stop();

    const st = window.Castle.State || {};
    const speakFreeOnline = () => {
      const isUK = st.accent === "uk";
      const urls = [
        "https://dict.youdao.com/dictvoice?audio=" + encodeURIComponent(cleanText) + "&type=" + (isUK ? 1 : 2),
        "https://fanyi.baidu.com/gettts?lan=" + (isUK ? "uk" : "en") + "&text=" + encodeURIComponent(cleanText) + "&spd=" + (slowMode ? 2 : 3) + "&source=web"
      ];
      let idx = 0;
      function tryNext() {
        if (idx >= urls.length) {
          if (!speakNative(cleanText, slowMode, finish)) { finish(); }
          return;
        }
        const audio = new Audio(); _currentAudio = audio; audio.src = urls[idx++];
        audio.playbackRate = slowMode ? 0.8 : 1.0;
        audio.onended = () => { if (_currentAudio === audio) finish(); };
        audio.onerror = () => { if (_currentAudio === audio) tryNext(); };
        const p = audio.play();
        if (p && typeof p.catch === "function") p.catch(() => { if (_currentAudio === audio) tryNext(); });
      }
      tryNext();
    };

    if (st.ttsEngine === "deepseek" && st.apiKey) {
      const voice = st.dsVoice || "stella";
      playCachedOrFetch(`ds|${voice}|${cleanText}`, async () => {
        const res = await fetch("https://api.deepseek.com/v1/tools/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": `Bearer ${st.apiKey.trim()}` },
          body: JSON.stringify({ text: cleanText, voice_id: voice })
        });
        if (!res.ok) throw new Error("DS TTS " + res.status);
        return await res.blob();
      }, slowMode, finish, () => { if (!speakNative(cleanText, slowMode, finish)) speakFreeOnline(); });
      return;
    }

    if (st.ttsEngine === "ai_tts" && st.ttsKey) {
      const voice = st.ttsVoice || "nova", model = st.ttsModel || "tts-1", url = st.ttsUrl || "https://api.openai.com/v1/audio/speech";
      playCachedOrFetch(`ai|${model}|${voice}|${cleanText}`, async () => {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": `Bearer ${st.ttsKey.trim()}` },
          body: JSON.stringify({ model, input: cleanText, voice, response_format: "mp3" })
        });
        if (!res.ok) throw new Error("AI TTS " + res.status);
        return await res.blob();
      }, slowMode, finish, speakFreeOnline);
      return;
    }

    if (st.ttsEngine === "native") {
      if (!speakNative(cleanText, slowMode, finish)) speakFreeOnline();
      return;
    }
    speakFreeOnline();
  }

  
  function speakZh(text) {
    if (!text) return;
    stop();
    const clean = String(text).replace(/[\r\n]+/g, "，").trim();
    const fallbackOnline = () => {
      const audio = new Audio(); _currentAudio = audio;
      audio.src = "https://fanyi.baidu.com/gettts?lan=zh&text=" + encodeURIComponent(clean) + "&spd=4&source=web";
      audio.play().catch(() => {});
    };
    try {
      if (typeof window.speechSynthesis !== "undefined") {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(clean);
        u.lang = "zh-CN"; u.rate = 0.92;
        const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
        const zhV = voices.find(v => v.lang.startsWith("zh") && /natural|neural|xiaoxiao|google/i.test(v.name)) || voices.find(v => v.lang.startsWith("zh"));
        if (zhV) u.voice = zhV;
        u.onerror = fallbackOnline;
        window.speechSynthesis.speak(u);
        return;
      }
    } catch(e) {}
    fallbackOnline();
  }

  return { speak, speakZh, stop, playSfx, fireConfetti };
})();
