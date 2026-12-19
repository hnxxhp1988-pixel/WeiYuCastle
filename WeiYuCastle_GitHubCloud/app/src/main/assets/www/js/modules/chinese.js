window.Castle = window.Castle || {};

window.Castle.Chinese = (function() {
  let subTab = "poems"; // poems | fly | judge | idiom | essay | wrong
  let hideRecite = false;
  let cState = {};
  let flyCombo = 0, judgeCombo = 0;

  function shuffle(a) { return [...a].sort(() => Math.random() - 0.5); }

  function getPoems(g) {
    const key = String(Math.min(12, Math.max(3, Number(g))));
    const builtin = window.Castle.DataCN.POEMS[key] || window.Castle.DataCN.POEMS["3"];
    const custom = (window.Castle.State.customCnLessons || []).filter(x => Number(x.grade) === Number(g));
    return [...custom, ...builtin];
  }

  function render(stage, forcedSub) {
    if (forcedSub) subTab = forcedSub;
    const st = window.Castle.State;
    const g = window.Castle.App.getGradeObj(st.grade);
    const wrongCnt = (st.cnWrong || []).length;

    stage.innerHTML = `
      <div class="card">
        <div class="section-header">
          <div>
            <div class="section-title">📕 魔法语文书院 · ${g.name}部编版</div>
            <div style="font-size:12px;color:var(--muted);margin-top:2px">3~12年级必背古诗文 · 字词成语闯关 · AI作文批改</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <select class="grade-select" onchange="Castle.App.changeGrade(this.value)">
              ${window.Castle.DataEN.GRADES.map(gr => `<option value="${gr.id}" ${gr.id===st.grade?'selected':''}>${gr.name}</option>`).join("")}
            </select>
            <button class="btn btn-sm btn-primary" onclick="Castle.App.openAiCourse('chinese')">✨AI造语文课</button>
          </div>
        </div>
        <div class="sub-tabs">
          <button class="btn btn-sm ${subTab==='poems'?'btn-primary':'btn-soft'}" onclick="Castle.Chinese.setSub('poems')">📜 古诗文精讲</button>
          <button class="btn btn-sm ${subTab==='fly'?'btn-primary':'btn-soft'}" onclick="Castle.Chinese.setSub('fly')">🎋 飞花对句</button>
          <button class="btn btn-sm ${subTab==='judge'?'btn-primary':'btn-soft'}" onclick="Castle.Chinese.setSub('judge')">⚖️ 字词大法官</button>
          <button class="btn btn-sm ${subTab==='idiom'?'btn-primary':'btn-soft'}" onclick="Castle.Chinese.setSub('idiom')">🃏 成语翻翻乐</button>
          <button class="btn btn-sm ${subTab==='essay'?'btn-mint':'btn-soft'}" onclick="Castle.Chinese.setSub('essay')">✍️ AI作文/老师</button>
          <button class="btn btn-sm ${subTab==='wrong'?'btn-gold':'btn-soft'}" onclick="Castle.Chinese.setSub('wrong')">📕 错题(${wrongCnt})</button>
        </div>
        <div id="cnArena"></div>
      </div>`;

    const arena = document.getElementById("cnArena");
    if (subTab === "poems") renderPoems(arena);
    else if (subTab === "fly") initFly(arena);
    else if (subTab === "judge") initJudge(arena);
    else if (subTab === "idiom") initIdiom(arena);
    else if (subTab === "essay") renderEssayTutor(arena);
    else renderWrong(arena);
  }

  function setSub(t) { subTab = t; window.Castle.App.render(); }

  /* 1. Poems & Classical Chinese with Recitation Blanks */
  function renderPoems(arena) {
    const st = window.Castle.State;
    const list = getPoems(st.grade);
    arena.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:6px">
        <span style="font-size:12.5px;color:var(--muted)">点击喇叭听朗读，开启「🙈 挖空背诵」检验默写记忆！</span>
        <button class="btn btn-sm ${hideRecite?'btn-gold':'btn-soft'}" onclick="Castle.Chinese.toggleRecite()">${hideRecite?'👀 显示全文':'🙈 挖空背诵模式'}</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:12px">
        ${list.map(p => {
          const done = !!(st.cnMastered && st.cnMastered[p.id]);
          const fullText = (p.lines || []).join("");
          const renderedLines = (p.lines || []).map((ln, idx) => {
            if (!hideRecite) return ln;
            return idx % 2 === 1 ? "________________" : ln;
          }).join("\n");
          return `<div class="word-card ${done?'mastered':''}" style="cursor:default">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
              <div>
                <span style="font-size:22px">${p.ico||'📜'}</span>
                <span style="font-size:17px;font-weight:900;color:var(--purple-dark);margin-left:4px">${p.title}</span>
                <span style="font-size:12px;color:var(--muted);margin-left:6px">${p.author||''}</span>
                ${p.isAI ? '<span class="badge ai" style="margin-left:4px">AI定制</span>' : ''}
              </div>
              <div style="display:flex;gap:6px">
                <button class="btn btn-sm btn-soft" onclick="Castle.Audio.speakZh('${(p.title + '，' + (p.author||'') + '。' + fullText).replace(/'/g,"\\'")}')">🔊 朗读</button>
                <button class="btn btn-sm ${done?'btn-mint':'btn-primary'}" onclick="Castle.Chinese.toggleMaster('${p.id}','${p.title.replace(/'/g,"\\'")}')">${done?'✅ 已背熟':'⭐ 背熟打卡'}</button>
              </div>
            </div>
            <div style="background:var(--card-soft);padding:12px 14px;border-radius:14px;font-size:16.5px;font-weight:900;color:var(--text);text-align:center;white-space:pre-line;line-height:1.8;letter-spacing:1px">${renderedLines}</div>
            ${p.notes ? `<div style="font-size:12.5px;color:var(--purple-dark);margin-top:8px">📌 重点注释：${p.notes}</div>` : ''}
            ${p.trans ? `<div style="font-size:12.5px;color:var(--muted);margin-top:5px;line-height:1.55">📖 译文：${p.trans}</div>` : ''}
            ${p.tip ? `<div style="font-size:12.5px;color:#b86500;background:#fff8e6;padding:8px 11px;border-radius:11px;margin-top:7px">💡 必考赏析/易错字：${p.tip}</div>` : ''}
          </div>`;
        }).join("")}
      </div>`;
  }
  function toggleRecite() { hideRecite = !hideRecite; window.Castle.App.render(); }
  function toggleMaster(id, title) {
    const st = window.Castle.State;
    if (!st.cnMastered) st.cnMastered = {};
    if (st.cnMastered[id]) delete st.cnMastered[id];
    else { st.cnMastered[id] = true; window.Castle.App.addStars(3, `背熟《${title}》！`, true); }
    window.Castle.App.save(); window.Castle.App.render();
  }

  /* 2. Poem Fly (古诗飞花对句) */
  function initFly(arena) {
    const g = Number(window.Castle.State.grade);
    const pool = window.Castle.DataCN.POEM_QUIZ.filter(x => Math.abs(x.g - g) <= 2);
    const list = pool.length ? pool : window.Castle.DataCN.POEM_QUIZ;
    const q = list[Math.floor(Math.random() * list.length)];
    cState = { flyQ: q };
    arena.innerHTML = `<div class="game-stage">
      <span class="pill pink">🔥 飞花连击 ${flyCombo}</span>
      <div style="font-size:17px;font-weight:900;color:var(--purple-dark);max-width:480px;line-height:1.6;margin:12px 0">${q.q}</div>
      <div class="speed-opts">
        ${shuffle(q.opts).map(o => `<button class="speed-btn" style="font-size:14px" onclick="Castle.Chinese.ansFly('${o.replace(/'/g,"\\'")}')">${o}</button>`).join("")}
      </div>
    </div>`;
  }
  function ansFly(pick) {
    const q = cState.flyQ;
    if (pick === q.ans) {
      flyCombo++; window.Castle.State.daily.games++;
      window.Castle.App.addStars(flyCombo >= 3 ? 2 : 1, `出口成章！${q.exp}`, flyCombo % 4 === 0);
    } else {
      flyCombo = 0; window.Castle.Audio.playSfx("wrong");
      window.Castle.App.recordCnWrong(q.q, q.ans, q.exp);
      window.Castle.App.toast(`差点就对啦！${q.exp}`);
    }
    setTimeout(() => initFly(document.getElementById("cnArena")), 1250);
  }

  /* 3. Word/Literature Trap Judge (字词大法官) */
  function initJudge(arena) {
    const g = Number(window.Castle.State.grade);
    const pool = window.Castle.DataCN.TF_LIST.filter(x => Math.abs(x.g - g) <= 2);
    const list = pool.length ? pool : window.Castle.DataCN.TF_LIST;
    const q = list[Math.floor(Math.random() * list.length)];
    cState = { judgeQ: q };
    arena.innerHTML = `<div class="game-stage">
      <span class="pill pink">🔥 判案连击 ${judgeCombo}</span>
      <div style="font-size:16.5px;font-weight:900;color:var(--purple-dark);max-width:460px;line-height:1.65;margin:14px 0 18px">“${q.q}”</div>
      <div style="display:flex;gap:12px;width:100%;max-width:320px">
        <button class="btn btn-mint" style="flex:1;padding:14px" onclick="Castle.Chinese.ansJudge(true)">✅ 正确</button>
        <button class="btn btn-danger" style="flex:1;padding:14px" onclick="Castle.Chinese.ansJudge(false)">❌ 错误</button>
      </div>
    </div>`;
  }
  function ansJudge(pick) {
    const q = cState.judgeQ;
    if (pick === q.ans) {
      judgeCombo++; window.Castle.State.daily.games++;
      window.Castle.App.addStars(judgeCombo >= 3 ? 2 : 1, `火眼金睛！${q.exp}`, judgeCombo % 4 === 0);
    } else {
      judgeCombo = 0; window.Castle.Audio.playSfx("wrong");
      window.Castle.App.recordCnWrong(q.q, q.ans ? "正确" : "错误", q.exp);
      window.Castle.App.toast(`掉进陷阱啦！${q.exp}`);
    }
    setTimeout(() => initJudge(document.getElementById("cnArena")), 1350);
  }

  /* 4. Idiom Memory Match (成语翻翻乐) */
  function initIdiom(arena) {
    const g = Number(window.Castle.State.grade);
    const key = g <= 6 ? "elem" : (g <= 9 ? "mid" : "high");
    const chosen = shuffle(window.Castle.DataCN.IDIOMS[key]).slice(0, 6);
    cState = {
      deck: shuffle([...chosen.map((p,i)=>({key:i,text:p[0]})), ...chosen.map((p,i)=>({key:i,text:p[1]}))]),
      open: [], matched: new Set(), steps: 0
    };
    renderIdiom(arena);
  }
  function renderIdiom(arena) {
    arena.innerHTML = `<div class="game-stage">
      <div style="font-size:15px;font-weight:900;color:var(--purple-dark)">🃏 成语释义翻翻乐（步数：${cState.steps}）</div>
      <div class="memory-grid">${cState.deck.map((c,i)=>{
        const isM = cState.matched.has(c.key), isO = cState.open.includes(i);
        return `<button class="mem-card ${isO?'open':''} ${isM?'matched':''}" onclick="Castle.Chinese.flipIdiom(${i})">${(isO||isM)?c.text:'📕'}</button>`;
      }).join("")}</div></div>`;
  }
  function flipIdiom(i) {
    const c = cState.deck[i];
    if (cState.matched.has(c.key) || cState.open.includes(i) || cState.open.length >= 2) return;
    window.Castle.Audio.playSfx("flip"); cState.open.push(i);
    const arena = document.getElementById("cnArena"); renderIdiom(arena);
    if (cState.open.length === 2) {
      cState.steps++; const [a,b] = cState.open;
      if (cState.deck[a].key === cState.deck[b].key) {
        cState.matched.add(cState.deck[a].key); cState.open = []; window.Castle.Audio.playSfx("good"); renderIdiom(arena);
        if (cState.matched.size === cState.deck.length / 2) {
          window.Castle.State.daily.games++;
          window.Castle.App.addStars(5, "通关成语翻翻乐！", true);
          setTimeout(() => initIdiom(arena), 1200);
        }
      } else setTimeout(() => { cState.open = []; renderIdiom(arena); }, 650);
    }
  }

  /* 5. AI Essay Grader & Chinese Tutor */
  function renderEssayTutor(arena) {
    const st = window.Castle.State, g = window.Castle.App.getGradeObj(st.grade);
    arena.innerHTML = `
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
        <button class="pill pink" onclick="Castle.Chinese.quickAi('请批改我下面这段作文（按${g.name}满分标准打分，指出错别字/病句，并把其中两句升级成优美的高分句子）：')">✍️ 作文打分与润色</button>
        <button class="pill purple" onclick="Castle.Chinese.quickAi('教我${g.name}阅读理解“赏析句子表达效果”的万能答题模板，并举一个例子！')">📖 阅读答题模板</button>
        <button class="pill mint" onclick="Castle.State.cnChat=[];Castle.App.render()">🧹 清空</button>
      </div>
      <div id="cnChatLog" class="ai-chat-log">
        ${(st.cnChat||[]).length ? st.cnChat.map(m => `<div class="bubble-row ${m.role==='user'?'right':''}">
          <div class="bubble-avatar">${m.role==='user'?'👧':'📕'}</div>
          <div class="bubble" style="cursor:default;white-space:pre-wrap">${m.content}</div>
        </div>`).join("") : `<div class="bubble-row"><div class="bubble-avatar">📕</div><div class="bubble" style="cursor:default">你好呀 ${st.nickname}！我是你的专属语文名师 ✨<br/>把你写的日记、作文片段或不会的阅读理解发给我，我会帮你打分、改病句、升级好词好句！</div></div>`}
      </div>
      <div class="ai-input-row">
        <input id="cnAiIn" class="text-input" placeholder="粘贴作文段落，或问语文阅读/古诗问题..." onkeydown="if(event.key==='Enter')Castle.Chinese.sendAi()" />
        <button id="cnAiBtn" class="btn btn-primary" onclick="Castle.Chinese.sendAi()">发送</button>
      </div>`;
    const log = document.getElementById("cnChatLog"); if (log) log.scrollTop = log.scrollHeight;
  }
  function quickAi(t) { const el = document.getElementById("cnAiIn"); if (el) { el.value = t; el.focus(); } }
  async function sendAi() {
    const el = document.getElementById("cnAiIn"), txt = el ? el.value.trim() : ""; if (!txt) return;
    const st = window.Castle.State;
    if (!st.apiKey) { window.Castle.App.toast("请先在「我的 → API 设置」填入 DeepSeek Key"); return; }
    el.value = "";
    if (!st.cnChat) st.cnChat = [];
    st.cnChat.push({ role: "user", content: txt });
    window.Castle.App.render();
    const btn = document.getElementById("cnAiBtn"); if (btn) { btn.disabled = true; btn.textContent = "批改中..."; }
    try {
      const reply = await window.Castle.AI.chat([
        { role: "system", content: `你是一位温柔、博学、擅长启发中国学生的语文特级教师（露露老师），正在辅导一位${window.Castle.App.getGradeObj(st.grade).name}学生（昵称：${st.nickname}）。如果学生发来作文或句子，请按该年级标准给出：1. 百分制打分与暖心表扬；2. 错别字/病句指出；3. 好词好句升格示范。回答条理清晰、充满鼓励。` },
        ...st.cnChat.slice(-10)
      ]);
      st.cnChat.push({ role: "assistant", content: reply });
      window.Castle.App.addStars(2, "完成一次语文名师辅导！");
      window.Castle.App.render();
    } catch(e) { window.Castle.App.toast("连接 DeepSeek 失败，请检查 Key 或网络"); window.Castle.App.render(); }
  }

  /* 6. Wrong Book */
  function renderWrong(arena) {
    const list = window.Castle.State.cnWrong || [];
    if (!list.length) { arena.innerHTML = `<div class="game-stage"><div style="font-size:48px">📕✨</div><div style="font-size:16px;font-weight:900;color:#0f766e;margin-top:8px">语文错题本是空的，继续保持！</div></div>`; return; }
    arena.innerHTML = `<div style="display:flex;flex-direction:column;gap:10px">
      ${list.map((w, i) => `<div class="word-card" style="cursor:default">
        <div style="font-size:14.5px;font-weight:900;color:var(--purple-dark)">${w.expr}</div>
        <div style="font-size:12.5px;color:#0f766e;font-weight:800;margin-top:6px">✅ 解析：${w.exp}</div>
        <div style="margin-top:8px"><button class="btn btn-sm btn-mint" onclick="Castle.Chinese.clearWrong(${i})">✅ 已掌握，移出错题本</button></div>
      </div>`).join("")}
    </div>`;
  }
  function clearWrong(i) {
    window.Castle.State.cnWrong.splice(i, 1);
    window.Castle.App.addStars(1, "订正了一道语文错题！");
    window.Castle.App.render();
  }

  return { render, setSub, toggleRecite, toggleMaster, ansFly, ansJudge, flipIdiom, quickAi, sendAi, clearWrong };
})();
