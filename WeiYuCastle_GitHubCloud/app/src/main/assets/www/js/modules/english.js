window.Castle = window.Castle || {};

window.Castle.English = (function() {
  let subTab = "study"; // study | stories | games | tutor | phonics | dict
  let studyInner = "words"; // words | dialogue
  let gameType = "bubble"; // bubble | speed | memory | speller | builder | dubbing | boss | bottle
  let gState = {}, spdTimer = null, bubbleCombo = 0;
  let activeStory = null, storyPage = 0, storyQuizDone = false, storyFilter = "all", storyAuto = false;
  let dubIdx = 0, dubScoreHtml = "";
  let liveCall = false, liveStatus = "idle", _rec = null, activeMission = null;

  function stopTimers() {
    if (spdTimer) { clearInterval(spdTimer); spdTimer = null; }
    storyAuto = false;
    stopLive();
  }
  function shuffle(a) { return [...a].sort(() => Math.random() - 0.5); }

  function render(stage, forcedSub, forcedGame) {
    if (forcedSub) subTab = forcedSub;
    if (forcedGame) gameType = forcedGame;
    const st = window.Castle.State;
    const units = window.Castle.App.getVisibleUnits();
    const curU = window.Castle.App.getCurrentUnit();
    const wrongCnt = Object.keys(st.wrongWords || {}).length;

    stage.innerHTML = `
      <div class="card" style="padding-bottom:10px">
        <div class="section-header" style="margin-bottom:8px">
          <div class="section-title">📘 魔法英语中心 · ${window.Castle.App.getGradeObj(st.grade).name}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <select class="grade-select" onchange="Castle.App.changeGrade(this.value)">
              ${window.Castle.DataEN.GRADES.map(gr => `<option value="${gr.id}" ${gr.id===st.grade?'selected':''}>${gr.name}</option>`).join("")}
            </select>
            <button class="btn btn-sm btn-primary" onclick="Castle.App.openAiCourse('english')">✨AI造英语课</button>
          </div>
        </div>
        <div class="sub-tabs" style="margin-bottom:4px">
          <button class="btn btn-sm ${subTab==='study'?'btn-primary':'btn-soft'}" onclick="Castle.English.setSub('study')">📖 同步单元</button>
          <button class="btn btn-sm ${subTab==='stories'?'btn-primary':'btn-soft'}" onclick="Castle.English.setSub('stories')">📚 16本绘本</button>
          <button class="btn btn-sm ${subTab==='games'?'btn-primary':'btn-soft'}" onclick="Castle.English.setSub('games')">🎮 游乐园(${wrongCnt?'🧪'+wrongCnt:'8玩法'})</button>
          <button class="btn btn-sm ${subTab==='tutor'?'btn-mint':'btn-soft'}" onclick="Castle.English.setSub('tutor')">💬 AI外教</button>
          <button class="btn btn-sm ${subTab==='phonics'?'btn-primary':'btn-soft'}" onclick="Castle.English.setSub('phonics')">🎵 拼读口语</button>
          <button class="btn btn-sm ${subTab==='dict'?'btn-primary':'btn-soft'}" onclick="Castle.English.setSub('dict')">🔍 词典生词</button>
        </div>
      </div>
      <div id="enArena"></div>`;

    const arena = document.getElementById("enArena");
    if (subTab === "study") renderStudy(arena, units, curU);
    else if (subTab === "stories") renderStories(arena);
    else if (subTab === "games") renderGames(arena, units, curU);
    else if (subTab === "tutor") renderTutor(arena);
    else if (subTab === "phonics") renderPhonics(arena);
    else renderDict(arena);
  }

  function setSub(t) { stopTimers(); activeStory = null; subTab = t; window.Castle.App.render(); }

  /* 1. Study */
  function renderStudy(arena, units, u) {
    const st = window.Castle.State;
    arena.innerHTML = `<div class="card">
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px">
        <select class="grade-select" style="flex:1;min-width:160px" onchange="Castle.App.selectUnit(this.value)">
          ${units.map(x => `<option value="${x.id}" ${x.id===u.id?'selected':''}>${x.emoji||'✨'} ${x.title}</option>`).join("")}
        </select>
        <button class="btn btn-sm ${studyInner==='words'?'btn-primary':'btn-soft'}" onclick="Castle.English.setInner('words')">🃏 单词卡</button>
        <button class="btn btn-sm ${studyInner==='dialogue'?'btn-primary':'btn-soft'}" onclick="Castle.English.setInner('dialogue')">💬 对话</button>
        <button class="btn btn-sm btn-gold" onclick="Castle.English.setSub('games')">🎮 玩游戏</button>
      </div>
      ${u.grammar ? `<div class="grammar-box" onclick="Castle.Audio.speak('${u.grammar.ex.replace(/'/g,"\\'")}')">
        <div style="font-size:13px;font-weight:900;color:#b86500">🪄 本课语法：${u.grammar.title}</div>
        <div style="font-size:12.5px;color:#5b4636;margin-top:3px">${u.grammar.tip}</div>
        <div style="font-size:13px;font-weight:800;color:var(--purple-dark);margin-top:4px">🔊 ${u.grammar.ex}</div>
      </div>` : ''}
      ${studyInner === 'words' ? `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:6px">
          <span style="font-size:12px;color:var(--muted)">轻触卡片听拟人发音，点 🐢 慢速跟读</span>
          <div style="display:flex;gap:6px">
            <button class="btn btn-sm btn-soft" onclick="Castle.English.playAllWords()">🔊 连读本课</button>
            <button class="btn btn-sm btn-soft" onclick="Castle.State.hideCn=!Castle.State.hideCn;Castle.App.render()">${st.hideCn?'👀 显中文':'🙈 遮中文'}</button>
          </div>
        </div>
        <div class="word-grid">${u.words.map(w => {
          const done = !!st.mastered[w.en], sEn = w.en.replace(/'/g,"\\'"), sEx = w.ex.replace(/'/g,"\\'");
          return `<div class="word-card ${done?'mastered':''}" onclick="Castle.Audio.speak('${sEn}')">
            <div style="display:flex;justify-content:space-between;align-items:flex-start">
              <div style="display:flex;gap:8px;align-items:center"><span style="font-size:30px">${w.ico||'✨'}</span>
                <div><div class="word-en">${w.en}</div><div class="word-ph">${w.ph||''}</div></div></div>
              <button class="btn btn-sm btn-soft" onclick="event.stopPropagation();Castle.Audio.speak('${sEn}',true)">🐢</button>
            </div>
            <div class="word-cn">${st.hideCn?'（盲听模式）':w.cn}</div>
            <div class="word-ex" onclick="event.stopPropagation();Castle.Audio.speak('${sEx}')">🔊 ${w.ex}<div style="font-size:11.5px;color:var(--muted)">${st.hideCn?'':w.exCn}</div></div>
            <div style="display:flex;justify-content:space-between;margin-top:9px;gap:6px">
              <button class="btn btn-sm ${done?'btn-mint':'btn-soft'}" onclick="event.stopPropagation();Castle.English.toggleMaster('${sEn}')">${done?'✅ 已掌握':'⭐ 学会了'}</button>
              <button class="btn btn-sm btn-soft" onclick="event.stopPropagation();Castle.App.addToVocab('${sEn}','${w.cn.replace(/'/g,"\\'")}','${(w.ph||'').replace(/'/g,"\\'")}')">➕ 生词</button>
            </div>
          </div>`;
        }).join("")}</div>` : `
        <div style="display:flex;flex-direction:column;gap:9px">
          ${u.dialogue.map(d => `<div class="bubble-row ${d.who==='Me'?'right':''}">
            <div class="bubble-avatar">${d.who==='Me'?'👧':'<img src="logo.png" onerror="this.outerHTML=\'🐰\'">'}</div>
            <div class="bubble" onclick="Castle.Audio.speak('${d.en.replace(/'/g,"\\'")}')">
              <div style="font-weight:800;color:var(--purple-dark)">🔊 ${d.en}</div>
              ${st.hideCn?'':`<div style="font-size:12px;color:var(--muted);margin-top:3px">${d.cn}</div>`}
            </div>
          </div>`).join("")}
        </div>`}
    </div>`;
  }
  function setInner(m) { studyInner = m; window.Castle.App.render(); }
  function toggleMaster(w) {
    const st = window.Castle.State;
    if (st.mastered[w]) delete st.mastered[w];
    else { st.mastered[w] = true; st.daily.words++; window.Castle.App.addStars(1, `学会了 ${w}！`); }
    window.Castle.App.save(); window.Castle.App.render();
  }
  function playAllWords() {
    const u = window.Castle.App.getCurrentUnit(); let i = 0;
    function next() { if (i >= u.words.length) return; window.Castle.Audio.speak(u.words[i++].en); setTimeout(next, 1750); }
    next(); window.Castle.App.toast("🔊 正在连读本课单词...");
  }

  /* 2. Stories */
  function renderStories(arena) {
    const st = window.Castle.State;
    if (activeStory) {
      const s = activeStory, isQ = storyPage >= s.pages.length;
      arena.innerHTML = `<div class="card">
        <div class="section-header">
          <div class="section-title">${s.cover} ${s.title}</div>
          <div style="display:flex;gap:6px">
            ${!isQ ? `<button class="btn btn-sm ${storyAuto?'btn-danger':'btn-mint'}" onclick="Castle.English.toggleStoryAuto()">${storyAuto?'⏹️ 停止听书':'▶️ 自动听书'}</button>` : ''}
            <button class="btn btn-sm btn-soft" onclick="Castle.English.closeStory()">⬅️ 返回绘本馆</button>
          </div>
        </div>
        ${!isQ ? (() => {
          const p = s.pages[storyPage], words = p.en.split(/\s+/);
          return `<div class="game-stage">
            <div style="font-size:12px;color:var(--muted);font-weight:800">第 ${storyPage+1}/${s.pages.length} 页 · 点击任意单词单独点读</div>
            <div style="font-size:58px;letter-spacing:6px;margin:12px 0">${p.art||'🏰✨🐰'}</div>
            <div class="story-words">${words.map(w=>`<span class="story-word-chip" onclick="Castle.Audio.speak('${w.replace(/[^a-zA-Z']/g,"")}')">${w}</span>`).join("")}</div>
            <div style="font-size:14.5px;color:var(--pink-dark);font-weight:700;margin:8px 0 14px">${p.cn}</div>
            <div style="display:flex;gap:8px;justify-content:center">
              <button class="btn btn-sm btn-primary" onclick="Castle.Audio.speak('${p.en.replace(/'/g,"\\'")}')">🔊 整页朗读</button>
              <button class="btn btn-sm btn-soft" onclick="Castle.Audio.speak('${p.en.replace(/'/g,"\\'")}',true)">🐢 慢速</button>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;margin-top:12px">
            <button class="btn btn-soft" ${storyPage===0?'disabled style="opacity:0.4"':''} onclick="Castle.English.turnPage(-1)">⬅️ 上一页</button>
            <button class="btn btn-primary" onclick="Castle.English.turnPage(1)">${storyPage===s.pages.length-1?'🎯 绘本问答':'下一页 ➡️'}</button>
          </div>`;
        })() : `<div class="game-stage">
          <div style="font-size:44px">🏆📖</div>
          <div style="font-size:16px;font-weight:900;color:var(--pink-dark);margin:10px 0;cursor:pointer" onclick="Castle.Audio.speak('${s.quiz.q.replace(/'/g,"\\'")}')">🔊 ${s.quiz.q}</div>
          <div style="display:flex;flex-direction:column;gap:9px;width:100%;max-width:340px">
            ${s.quiz.opts.map((o,i)=>`<button class="btn btn-soft" style="padding:12px" onclick="Castle.English.ansStory(${i},${s.quiz.ans})">${o}</button>`).join("")}
          </div>
        </div>`}
      </div>`;
      return;
    }
    const all = [...(st.customStories||[]), ...window.Castle.DataEN.STORIES];
    const filtered = all.filter(x => storyFilter==="all" ? true : (storyFilter==="ai" ? !!x.isAI : (storyFilter==="6+" ? x.grade>=6 : x.grade==storyFilter)));
    arena.innerHTML = `<div class="card">
      <div class="section-header">
        <div class="section-title">📚 互动绘本馆（共 ${all.length} 本）</div>
        <button class="btn btn-sm btn-primary" onclick="Castle.App.openModal('aiStoryModal')">✨ AI写新绘本</button>
      </div>
      <div class="sub-tabs">
        ${[["all","全部"],["3","三年级"],["4","四年级"],["5","五年级"],["6+","六年级/初中"],["ai","✨AI专属"]].map(([k,n])=>`<button class="btn btn-sm ${storyFilter===k?'btn-primary':'btn-soft'}" onclick="Castle.English.setStoryFilter('${k}')">${n}</button>`).join("")}
      </div>
      <div class="story-grid">${filtered.map(s => `<div class="story-cover-card" style="background:${s.bg||'var(--grad-soft)'}" onclick="Castle.English.openStory('${s.id}')">
        ${st.readStories[s.id] ? '<span style="position:absolute;top:7px;right:7px;font-size:10px;background:#3ecfb2;color:#fff;padding:2px 6px;border-radius:99px;font-weight:800">✅已读</span>' : ''}
        <div style="font-size:48px;margin:4px 0">${s.cover||'📖'}</div>
        <div style="font-size:14px;font-weight:900;color:var(--purple-dark)">${s.title}</div>
        <div style="font-size:11px;color:var(--muted);margin-top:2px">${s.enTitle||''}</div>
      </div>`).join("")}</div>
    </div>`;
  }
  function setStoryFilter(f) { storyFilter = f; window.Castle.App.render(); }
  function openStory(id) {
    const all = [...(window.Castle.State.customStories||[]), ...window.Castle.DataEN.STORIES];
    activeStory = all.find(x => x.id === id); storyPage = 0; storyQuizDone = false; storyAuto = false;
    window.Castle.Audio.playSfx("flip"); window.Castle.App.render();
    if (activeStory?.pages[0]) setTimeout(() => window.Castle.Audio.speak(activeStory.pages[0].en), 240);
  }
  function closeStory() { storyAuto = false; window.Castle.Audio.stop(); activeStory = null; window.Castle.App.render(); }
  function turnPage(d) {
    storyAuto = false; storyPage = Math.max(0, storyPage + d); window.Castle.Audio.playSfx("flip"); window.Castle.App.render();
    if (activeStory && storyPage < activeStory.pages.length) setTimeout(() => window.Castle.Audio.speak(activeStory.pages[storyPage].en), 200);
  }
  function toggleStoryAuto() {
    if (storyAuto) { storyAuto = false; window.Castle.Audio.stop(); window.Castle.App.render(); return; }
    storyAuto = true; window.Castle.App.render();
    const step = () => {
      if (!storyAuto || !activeStory || storyPage >= activeStory.pages.length) { storyAuto = false; window.Castle.App.render(); return; }
      window.Castle.Audio.speak(activeStory.pages[storyPage].en, false, () => {
        if (!storyAuto) return;
        setTimeout(() => {
          if (!storyAuto || !activeStory) return;
          storyPage++; window.Castle.Audio.playSfx("flip");
          if (storyPage >= activeStory.pages.length) { storyAuto = false; window.Castle.App.render(); }
          else { window.Castle.App.render(); step(); }
        }, 850);
      });
    };
    step();
  }
  function ansStory(i, ans) {
    if (storyQuizDone) return;
    if (i === ans) {
      storyQuizDone = true; window.Castle.State.readStories[activeStory.id] = true; window.Castle.State.daily.stories++;
      window.Castle.App.addStars(5, "读完绘本并答对啦！", true);
      setTimeout(() => { activeStory = null; window.Castle.App.render(); }, 1200);
    } else { window.Castle.Audio.playSfx("wrong"); window.Castle.App.toast("再想想故事内容哦！"); }
  }

  /* 3. Games (8 Modes) */
  function renderGames(arena, units, u) {
    if (spdTimer) { clearInterval(spdTimer); spdTimer = null; }
    const wrongCnt = Object.keys(window.Castle.State.wrongWords || {}).length;
    arena.innerHTML = `<div class="card">
      <div class="sub-tabs">
        ${[["bubble","🫧 戳泡泡"],["speed","⚡ 闪电王"],["memory","🃏 翻翻乐"],["speller","✨ 拼词师"],["dubbing","🎙️ 配音打分"],["boss","⚔️ Boss战"],["bottle",`🧪 错题瓶(${wrongCnt})`]].map(([k,n])=>`<button class="btn btn-sm ${gameType===k?'btn-primary':'btn-soft'}" onclick="Castle.English.setGame('${k}')">${n}</button>`).join("")}
      </div>
      <div id="enGameStage" class="game-stage"></div>
    </div>`;
    const box = document.getElementById("enGameStage");
    if (gameType === "bubble") initBubble(box, u);
    else if (gameType === "speed") initSpeed(box);
    else if (gameType === "memory") initMem(box, u);
    else if (gameType === "speller") initSpell(box, u);
    else if (gameType === "dubbing") initDub(box, u);
    else if (gameType === "boss") initBoss(box, u);
    else initBottle(box);
  }
  function setGame(t) { gameType = t; window.Castle.App.render(); }

  function initBubble(box, u) {
    const pool = shuffle(u.words).slice(0, Math.min(window.Castle.State.grade>=5?6:4, u.words.length));
    const t = pool[Math.floor(Math.random()*pool.length)]; gState = { target: t };
    box.innerHTML = `<span class="pill pink">🔥 连击 ${bubbleCombo}</span>
      <button class="btn btn-sm btn-primary" style="margin:10px 0 6px" onclick="Castle.Audio.speak('${t.en.replace(/'/g,"\\'")}')">🔊 听发音戳泡泡</button>
      <div style="font-size:12.5px;color:var(--muted)">${window.Castle.State.grade<=4?`提示：${t.ico||''} ${t.cn}`:'高年级盲听模式'}</div>
      <div class="bubble-arena">${pool.map(w=>`<button class="pop-bubble" onclick="Castle.English.chkBubble(this,'${w.en.replace(/'/g,"\\'")}')">${w.en}</button>`).join("")}</div>`;
    setTimeout(() => window.Castle.Audio.speak(t.en), 220);
  }
  function chkBubble(btn, ans) {
    if (ans === gState.target.en) {
      btn.classList.add("correct"); bubbleCombo++; window.Castle.State.daily.games++;
      window.Castle.App.addStars(bubbleCombo>=3?3:2, "戳中正确泡泡！", bubbleCombo%3===0);
      setTimeout(() => window.Castle.App.render(), 800);
    } else {
      btn.classList.add("wrong"); bubbleCombo = 0; window.Castle.Audio.playSfx("wrong");
      window.Castle.App.recordWrongWord(gState.target); window.Castle.Audio.speak(gState.target.en, true);
    }
  }

  function initSpeed(box) {
    box.innerHTML = `<div style="font-size:46px">⚡🏆</div><div style="font-size:18px;font-weight:900;color:var(--purple-dark);margin:6px 0">20秒英语闪电王</div>
      <div style="font-size:13px;color:var(--muted);margin-bottom:12px">最高分：<b>${window.Castle.State.speedBest||0}</b></div>
      <button class="btn btn-primary" onclick="Castle.English.startSpd()">🚀 开始挑战</button>`;
  }
  function startSpd() {
    gState = { t: 20, s: 0, c: 0 }; nextSpd();
    spdTimer = setInterval(() => {
      gState.t--; const el = document.getElementById("eSpdT"); if (el) el.textContent = gState.t;
      if (gState.t <= 0) {
        clearInterval(spdTimer); spdTimer = null;
        if (gState.s > (window.Castle.State.speedBest||0)) window.Castle.State.speedBest = gState.s;
        window.Castle.State.daily.games++;
        window.Castle.App.addStars(Math.max(2, Math.floor(gState.s/20)), `得分 ${gState.s}！`, gState.s >= 40);
        document.getElementById("enGameStage").innerHTML = `<div style="font-size:46px">🎉</div><div style="font-size:22px;font-weight:900;color:var(--pink-dark);margin:8px 0">${gState.s} 分</div><button class="btn btn-primary" onclick="Castle.English.startSpd()">🔄 再玩一局</button>`;
      }
    }, 1000);
  }
  function nextSpd() {
    const u = window.Castle.App.getCurrentUnit(), opts = shuffle(u.words).slice(0,4), t = opts[Math.floor(Math.random()*opts.length)];
    gState.target = t; window.Castle.Audio.speak(t.en);
    document.getElementById("enGameStage").innerHTML = `<div style="display:flex;gap:8px;margin-bottom:8px"><span class="pill pink">⏱️ <span id="eSpdT">${gState.t}</span>s</span><span class="pill purple">🎯 ${gState.s}</span></div>
      <div class="math-big" style="cursor:pointer" onclick="Castle.Audio.speak('${t.en.replace(/'/g,"\\'")}')">🔊 ${t.en}</div>
      <div class="speed-opts">${opts.map(w=>`<button class="speed-btn" onclick="Castle.English.pickSpd('${w.en.replace(/'/g,"\\'")}')">${w.ico||''} ${w.cn}</button>`).join("")}</div>`;
  }
  function pickSpd(en) {
    if (en === gState.target.en) { gState.c++; gState.s += 10 + Math.min(10, gState.c*2); window.Castle.Audio.playSfx("pop"); }
    else { gState.c = 0; window.Castle.Audio.playSfx("wrong"); window.Castle.App.recordWrongWord(gState.target); }
    nextSpd();
  }

  function initMem(box, u) {
    const ch = shuffle(u.words).slice(0, Math.min(4, u.words.length));
    gState = { deck: shuffle([...ch.map(w=>({k:w.en,t:w.en,sp:true})), ...ch.map(w=>({k:w.en,t:(w.ico||'')+' '+w.cn,sp:false}))]), open:[], matched:new Set() };
    renderMem(box);
  }
  function renderMem(box) {
    box.innerHTML = `<div style="font-size:15px;font-weight:900;color:var(--purple-dark)">🃏 找到配对的英文和中文</div>
      <div class="memory-grid">${gState.deck.map((c,i)=>`<button class="mem-card ${gState.open.includes(i)?'open':''} ${gState.matched.has(c.k)?'matched':''}" onclick="Castle.English.flipM(${i})">${(gState.open.includes(i)||gState.matched.has(c.k))?c.t:'✨'}</button>`).join("")}</div>`;
  }
  function flipM(i) {
    const c = gState.deck[i]; if (gState.matched.has(c.k) || gState.open.includes(i) || gState.open.length>=2) return;
    window.Castle.Audio.playSfx("flip"); if (c.sp) window.Castle.Audio.speak(c.t);
    gState.open.push(i); const box = document.getElementById("enGameStage"); renderMem(box);
    if (gState.open.length === 2) {
      const [a,b] = gState.open;
      if (gState.deck[a].k === gState.deck[b].k) {
        gState.matched.add(gState.deck[a].k); gState.open = []; window.Castle.Audio.playSfx("good"); renderMem(box);
        if (gState.matched.size === gState.deck.length/2) { window.Castle.State.daily.games++; window.Castle.App.addStars(4, "翻翻乐通关！", true); setTimeout(() => window.Castle.App.render(), 1100); }
      } else setTimeout(() => { gState.open = []; renderMem(box); }, 650);
    }
  }

  function initSpell(box, u) {
    const list = u.words.filter(w => !w.en.includes(" ")), t = (list.length?list:u.words)[Math.floor(Math.random()*(list.length||u.words.length))];
    const clean = t.en.replace(/\s+/g,"").toLowerCase();
    gState = { target:t, clean, tiles:shuffle(clean.split("")), picked:[] };
    renderSpell(box); setTimeout(() => window.Castle.Audio.speak(t.en), 220);
  }
  function renderSpell(box) {
    box.innerHTML = `<div style="font-size:19px;font-weight:900;color:var(--pink-dark)">${gState.target.ico||''} ${gState.target.cn}</div>
      <div style="display:flex;gap:7px;margin:8px 0"><button class="btn btn-sm btn-primary" onclick="Castle.Audio.speak('${gState.target.en}')">🔊 发音</button>
      <button class="btn btn-sm btn-soft" onclick="Castle.English.resetSp()">🔄 重拼</button></div>
      <div class="answer-slots">${gState.picked.map(i=>`<span class="tile">${gState.tiles[i]}</span>`).join("") || '<span style="font-size:12px;color:var(--muted)">点击字母拼词</span>'}</div>
      <div class="tile-row">${gState.tiles.map((ch,i)=>`<button class="tile ${gState.picked.includes(i)?'used':''}" onclick="Castle.English.pickL(${i})">${ch}</button>`).join("")}</div>`;
  }
  function resetSp() { gState.picked = []; renderSpell(document.getElementById("enGameStage")); }
  function pickL(i) {
    window.Castle.Audio.playSfx("flip"); gState.picked.push(i);
    const word = gState.picked.map(x => gState.tiles[x]).join(""), box = document.getElementById("enGameStage");
    renderSpell(box);
    if (word.length === gState.clean.length) {
      if (word === gState.clean) { window.Castle.State.daily.games++; window.Castle.App.addStars(3, `拼对啦：${gState.target.en}！`, true); setTimeout(() => window.Castle.App.render(), 1000); }
      else { window.Castle.Audio.playSfx("wrong"); window.Castle.App.recordWrongWord(gState.target); setTimeout(() => resetSp(), 600); }
    }
  }

  function initDub(box, u) {
    const line = u.dialogue[dubIdx % u.dialogue.length];
    box.innerHTML = `<div style="font-size:18px;font-weight:900;color:var(--purple-dark);margin:6px 0">${line.en}</div>
      <div style="font-size:13px;color:var(--pink-dark);margin-bottom:12px">${line.cn}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:10px">
        <button class="btn btn-sm btn-soft" onclick="Castle.Audio.speak('${line.en.replace(/'/g,"\\'")}')">🔊 原声</button>
        <button class="btn btn-sm btn-gold" onclick="Castle.English.scoreDub('${line.en.replace(/'/g,"\\'")}')">🎯 AI三星打分</button>
        <button class="btn btn-sm btn-primary" onclick="Castle.English.nextDub()">下一句 ➡️</button>
      </div>${dubScoreHtml}`;
  }
  function nextDub() { dubIdx++; dubScoreHtml = ""; window.Castle.App.render(); }
  function scoreDub(target) {
    const evalSp = (spoken) => {
      const norm = s => s.toLowerCase().replace(/[^a-z0-9\s]/g,"").trim().split(/\s+/).filter(Boolean);
      const tw = norm(target), ss = new Set(norm(spoken)); let hits = 0;
      const chips = tw.map(w => { const ok = ss.has(w); if (ok) hits++; return `<span class="score-chip ${ok?'hit':'miss'}">${w}</span>`; }).join("");
      const ratio = tw.length ? hits/tw.length : 0, stars = ratio>=0.85?3:(ratio>=0.55?2:1);
      dubScoreHtml = `<div style="padding:10px;background:#fff;border-radius:14px;border:1px solid var(--border);margin-top:8px"><div style="font-size:17px;font-weight:900;color:#ffb830">${"⭐".repeat(stars)}${"☆".repeat(3-stars)} (${Math.round(ratio*100)}分)</div><div style="margin-top:5px">${chips}</div></div>`;
      window.Castle.App.addStars(stars, stars===3?"发音超标准！":"继续加油！", stars===3);
      window.Castle.App.render();
    };
    if (window.AndroidBridge && typeof window.AndroidBridge.startSpeech === "function") {
      window._onAndroidSpeech = (txt) => evalSp(txt);
      window.AndroidBridge.startSpeech("en-US");
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) { const r = new SR(); r.lang = "en-US"; r.onresult = e => evalSp(e.results[0][0].transcript); r.start(); window.Castle.App.toast("🎯 请大声跟读..."); return; }
    window.Castle.App.toast("请在安卓手机或 Chrome 浏览器中使用实时打分哦");
  }

  function initBoss(box, u) { gState = { hp: 3, words: shuffle(u.words), u }; renderBoss(box); }
  function renderBoss(box) {
    if (gState.hp <= 0) {
      window.Castle.State.daily.games++; window.Castle.App.addStars(8, "打败单词大魔王！+8⭐！", true);
      box.innerHTML = `<div style="font-size:52px">🏆👑</div><div style="font-size:20px;font-weight:900;color:var(--pink-dark);margin:8px 0">Boss 通关！</div><button class="btn btn-primary" onclick="Castle.App.render()">⚔️ 再战一次</button>`;
      return;
    }
    const w = gState.words[3 - gState.hp] || gState.u.words[0];
    const opts = shuffle(gState.u.words).slice(0,4); if (!opts.some(x=>x.en===w.en)) opts[0] = w;
    box.innerHTML = `<div style="font-size:44px">👾</div><div style="font-size:22px;margin:4px 0">${"❤️".repeat(gState.hp)}${"🖤".repeat(3-gState.hp)}</div>
      <button class="btn btn-sm btn-primary" onclick="Castle.Audio.speak('${w.en.replace(/'/g,"\\'")}')">🔊 听大魔王出题</button>
      <div class="speed-opts">${shuffle(opts).map(o=>`<button class="speed-btn" onclick="Castle.English.hitBoss('${o.en.replace(/'/g,"\\'")}','${w.en.replace(/'/g,"\\'")}')">${o.en}<br/><span style="font-size:12px;color:var(--muted)">${o.cn}</span></button>`).join("")}</div>`;
    setTimeout(() => window.Castle.Audio.speak(w.en), 220);
  }
  function hitBoss(pk, tg) {
    if (pk === tg) { window.Castle.Audio.playSfx("pop"); gState.hp--; renderBoss(document.getElementById("enGameStage")); }
    else { window.Castle.Audio.playSfx("wrong"); window.Castle.App.recordWrongWord(gState.u.words.find(x=>x.en===tg)); window.Castle.Audio.speak(tg, true); }
  }

  function initBottle(box) {
    const list = Object.values(window.Castle.State.wrongWords || {});
    if (!list.length) { box.innerHTML = `<div style="font-size:48px">🧪✨</div><div style="font-size:17px;font-weight:900;color:#0f766e;margin-top:8px">错题魔法瓶空空如也！</div>`; return; }
    const t = list[Math.floor(Math.random()*list.length)];
    const allW = window.Castle.App.getAllUnits().flatMap(u => u.words);
    const opts = shuffle([...shuffle(allW.filter(x=>x.en!==t.en)).slice(0,3), t]);
    gState = { target: t };
    box.innerHTML = `<div style="font-size:12.5px;color:#b77400;font-weight:800">🧪 艾宾浩斯错题封印（连续答对 3 次清空：${t.streak||0}/3）</div>
      <div class="math-big" style="cursor:pointer" onclick="Castle.Audio.speak('${t.en.replace(/'/g,"\\'")}')">🔊 ${t.en}</div>
      <div class="speed-opts">${opts.map(o=>`<button class="speed-btn" onclick="Castle.English.chkBottle('${o.en.replace(/'/g,"\\'")}')">${o.ico||'✨'} ${o.cn}</button>`).join("")}</div>`;
    setTimeout(() => window.Castle.Audio.speak(t.en), 200);
  }
  function chkBottle(ans) {
    const t = gState.target, st = window.Castle.State;
    if (ans === t.en) {
      st.wrongWords[t.en].streak = (st.wrongWords[t.en].streak||0) + 1;
      if (st.wrongWords[t.en].streak >= 3) { delete st.wrongWords[t.en]; window.Castle.App.addStars(3, `🎉 成功封印「${t.en}」！`, true); }
      else { st.wrongWords[t.en].nextReview = window.Castle.DB.nextReviewDate(st.wrongWords[t.en].streak); window.Castle.App.addStars(1, "答对啦！"); }
      window.Castle.App.save(); setTimeout(() => window.Castle.App.render(), 700);
    } else {
      st.wrongWords[t.en].streak = 0; window.Castle.Audio.playSfx("wrong"); window.Castle.Audio.speak(t.en, true);
    }
  }

  /* 4. AI Tutor (Continuous Voice + Missions) */
  function stopLive() {
    liveCall = false; liveStatus = "idle";
    if (_rec) { try { _rec.abort(); } catch(e) {} _rec = null; }
    window.Castle.Audio.stop();
  }
  function toggleLive() {
    if (liveCall) { stopLive(); window.Castle.App.render(); window.Castle.App.toast("📞 已挂断连续通话"); return; }
    if (!window.Castle.State.apiKey) { window.Castle.App.toast("请先在「我的 → API 设置」填入 DeepSeek Key"); return; }
    liveCall = true; liveStatus = "speaking"; window.Castle.Audio.playSfx("good"); window.Castle.App.render();
    window.Castle.Audio.speak("Hello! Let us talk in English!", false, () => { if (liveCall) setTimeout(() => startVoice(true), 450); });
  }
  function renderTutor(arena) {
    const st = window.Castle.State;
    arena.innerHTML = `<div class="card">
      <div class="section-header">
        <div class="section-title">💬 露露魔法外教</div>
        <div style="display:flex;gap:6px">
          <button class="btn btn-sm ${liveCall?'btn-danger':'btn-mint'}" onclick="Castle.English.toggleLive()">${liveCall?'📴 挂断':'📞 连续语音对话'}</button>
          <button class="btn btn-sm btn-soft" onclick="Castle.English.clearChat()">🧹 清空</button>
        </div>
      </div>
      ${liveCall ? `<div class="live-banner"><div style="display:flex;align-items:center;gap:8px"><span class="live-dot"></span><b style="font-size:13px;color:var(--pink-dark)">连续通话中 (${liveStatus})</b></div>
        <button class="btn btn-sm btn-primary" onclick="Castle.English.startVoice(true)">🎤 立即说话</button></div>` : ''}
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
        ${window.Castle.DataEN.MISSIONS.map(m=>`<button class="btn btn-sm ${activeMission?.id===m.id?'btn-gold':'btn-soft'}" onclick="Castle.English.setMission('${m.id}')">${m.title}</button>`).join("")}
      </div>
      <div id="enChatLog" class="ai-chat-log">
        ${st.chatHistory.length ? st.chatHistory.map(m=>`<div class="bubble-row ${m.role==='user'?'right':''}">
          <div class="bubble-avatar">${m.role==='user'?'👧':'<img src="logo.png" onerror="this.outerHTML=\'🐰\'">'}</div>
          <div class="bubble" style="white-space:pre-wrap" onclick="Castle.Audio.speak('${m.content.replace(/[^a-zA-Z0-9 ,.!?']/g,' ').replace(/'/g,"\\'")}')">${m.content}</div>
        </div>`).join("") : `<div class="bubble-row"><div class="bubble-avatar"><img src="logo.png" onerror="this.outerHTML='🐰'"></div><div class="bubble">Hello ${st.nickname}! 点上方「📞 连续语音对话」或选一个情景任务开始聊英语吧！✨</div></div>`}
      </div>
      <div class="ai-input-row">
        <input id="enTutorIn" class="text-input" placeholder="输入英文或中文..." onkeydown="if(event.key==='Enter')Castle.English.sendTutor()" />
        <button class="btn btn-soft" onclick="Castle.English.startVoice(false)">🎤</button>
        <button id="enTutorBtn" class="btn btn-primary" onclick="Castle.English.sendTutor()">发送</button>
      </div>
    </div>`;
    const log = document.getElementById("enChatLog"); if (log) log.scrollTop = log.scrollHeight;
  }
  function clearChat() { stopLive(); window.Castle.State.chatHistory = []; window.Castle.App.render(); }
  function setMission(id) { activeMission = window.Castle.DataEN.MISSIONS.find(x=>x.id===id)||null; window.Castle.State.chatHistory = []; window.Castle.App.toast(`🎭 已切换剧本：${activeMission.title}`); window.Castle.App.render(); }
  async function sendTutor() {
    const el = document.getElementById("enTutorIn"), txt = el ? el.value.trim() : ""; if (!txt) return;
    const st = window.Castle.State;
    if (!st.apiKey) { window.Castle.App.toast("请先在「我的 → API 设置」填入 DeepSeek Key"); return; }
    el.value = ""; st.chatHistory.push({ role:"user", content:txt });
    if (liveCall) liveStatus = "thinking";
    window.Castle.App.render();
    try {
      const sys = activeMission ? activeMission.prompt : `You are Lulu the Magic Bunny, a warm English tutor for ${st.nickname} (${window.Castle.App.getGradeObj(st.grade).name} in China). Reply in 1-2 short natural English sentences + brief Chinese translation, and ask a fun follow-up question.`;
      const reply = await window.Castle.AI.chat([{ role:"system", content:sys }, ...st.chatHistory.slice(-10)]);
      st.chatHistory.push({ role:"assistant", content:reply });
      window.Castle.App.addStars(1, "完成一次外教对话！");
      if (liveCall) liveStatus = "speaking";
      window.Castle.App.render();
      const eng = reply.replace(/[\u4e00-\u9fa5（）【】《》：；，。！？]/g," ").trim();
      if (eng) window.Castle.Audio.speak(eng.slice(0, 180), false, () => { if (liveCall) setTimeout(() => startVoice(true), 600); });
    } catch(e) { window.Castle.App.toast("连接 DeepSeek 失败"); if (liveCall) liveStatus = "idle"; window.Castle.App.render(); }
  }
  function startVoice(autoSend) {
    const onText = (txt) => {
      const i = document.getElementById("enTutorIn");
      if (i && txt) { i.value = txt; if (autoSend || liveCall) setTimeout(() => sendTutor(), 200); }
    };
    if (window.AndroidBridge && typeof window.AndroidBridge.startSpeech === "function") {
      window._onAndroidSpeech = (txt) => onText(txt);
      window.AndroidBridge.startSpeech("en-US");
      return;
    }
    if (typeof window.plus !== "undefined" && plus.android) {
      try {
        const main = plus.android.runtimeMainActivity(), Intent = plus.android.importClass("android.content.Intent"), RI = plus.android.importClass("android.speech.RecognizerIntent");
        const intent = new Intent(RI.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RI.EXTRA_LANGUAGE_MODEL, RI.LANGUAGE_MODEL_FREE_FORM); intent.putExtra(RI.EXTRA_LANGUAGE, "en-US");
        if (intent.resolveActivity(main.getPackageManager())) {
          main.onActivityResult = (req, res, data) => {
            if (req === 9527 && res === -1 && data) {
              try { plus.android.importClass(data); const l = data.getStringArrayListExtra(RI.EXTRA_RESULTS); if (l) { plus.android.importClass(l); if (l.size()>0) onText(String(l.get(0))); } } catch(e) {}
            }
          };
          main.startActivityForResult(intent, 9527); return;
        }
      } catch(e) {}
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { window.Castle.App.toast("可直接点输入框用手机键盘 🎤 语音输入哦！"); return; }
    const r = new SR(); _rec = r; r.lang = "en-US"; r.onresult = e => onText(e.results[0][0].transcript); r.start();
    window.Castle.App.toast("🎤 请说英语...");
  }

  /* 5. Phonics & 6. Dict */
  function renderPhonics(arena) {
    const EN = window.Castle.DataEN;
    arena.innerHTML = `<div class="card"><div class="section-title" style="margin-bottom:10px">🗣️ 每日实用口语</div>
      ${EN.DAILY_PHRASES.map(c=>`<div style="font-size:13px;font-weight:900;color:var(--pink-dark);margin:8px 0 5px">${c.cat}</div>
      <div class="word-grid">${c.items.map(it=>`<div class="word-card" style="padding:10px" onclick="Castle.Audio.speak('${it.en.replace(/'/g,"\\'")}')"><div style="font-weight:800;color:var(--purple-dark)">🔊 ${it.en}</div><div style="font-size:12px;color:var(--muted);margin-top:3px">${it.cn}</div></div>`).join("")}</div>`).join("")}
    </div>
    <div class="card"><div class="section-title" style="margin-bottom:10px">🎵 26 字母自然拼读</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px">
        ${EN.PHONICS_LETTERS.map(([l,p,w])=>`<div class="word-card" style="text-align:center;padding:10px 5px" onclick="Castle.Audio.speak('${w}')"><div style="font-size:20px;font-weight:900;color:var(--purple-dark)">${l}${l.toLowerCase()}</div><div style="font-size:12px;color:var(--pink-dark);font-weight:800">${p}</div><div style="font-size:12px;color:var(--muted)">🔊 ${w}</div></div>`).join("")}
      </div>
    </div>`;
  }
  function renderDict(arena) {
    const st = window.Castle.State;
    arena.innerHTML = `<div class="card"><div class="section-title" style="margin-bottom:10px">🔍 联网小词典</div>
      <div class="ai-input-row" style="margin-bottom:10px"><input id="dIn" class="text-input" placeholder="输入英文单词..." onkeydown="if(event.key==='Enter')Castle.English.doDict()" /><button class="btn btn-primary" onclick="Castle.English.doDict()">查询</button></div>
      <div id="dRes" style="font-size:13px;color:var(--muted)">输入单词听真人发音并查释义。</div></div>
      <div class="card"><div class="section-title" style="margin-bottom:10px">📒 生词本（${st.vocab.length}）</div>
      ${st.vocab.length ? `<div class="word-grid">${st.vocab.map((v,i)=>`<div class="word-card" onclick="Castle.Audio.speak('${v.en.replace(/'/g,"\\'")}')"><div class="word-en">${v.en}</div><div class="word-cn">${v.cn}</div><button class="btn btn-sm btn-soft" style="margin-top:6px" onclick="event.stopPropagation();Castle.State.vocab.splice(${i},1);Castle.App.save();Castle.App.render()">移除</button></div>`).join("")}</div>` : '<div style="font-size:13px;color:var(--muted)">暂无生词</div>'}</div>`;
  }
  async function doDict() {
    const q = document.getElementById("dIn")?.value.trim().toLowerCase(); if (!q) return;
    window.Castle.Audio.speak(q);
    const box = document.getElementById("dRes"); box.textContent = "查询中...";
    try {
      const r = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(q)}`);
      if (!r.ok) throw new Error();
      const d = (await r.json())[0], def = d.meanings?.[0]?.definitions?.[0]?.definition || "";
      box.innerHTML = `<div style="padding:10px;background:var(--card-soft);border-radius:12px"><b>${q}</b>: ${def} <button class="btn btn-sm btn-primary" style="margin-left:8px" onclick="Castle.App.addToVocab('${q}','${def.slice(0,30).replace(/'/g,"\\'")}','')">➕ 收藏</button></div>`;
    } catch(e) { box.textContent = `已为你朗读「${q}」`; }
  }

  return { render, setSub, stopTimers, setInner, toggleMaster, playAllWords, setStoryFilter, openStory, closeStory, turnPage, toggleStoryAuto, ansStory, setGame, chkBubble, startSpd, pickSpd, flipM, resetSp, pickL, nextDub, scoreDub, hitBoss, chkBottle, toggleLive, clearChat, setMission, sendTutor, startVoice, doDict };
})();
