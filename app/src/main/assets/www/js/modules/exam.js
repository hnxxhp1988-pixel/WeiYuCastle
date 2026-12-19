window.Castle = window.Castle || {};

window.Castle.Exam = (function() {
  let subject = "english";
  let active = null;
  let timer = null;

  function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }
  function fmtSec(s) { const m = Math.floor(s/60), r = s%60; return `${m}分${r<10?'0':''}${r}秒`; }
  function shuffle(a) { return [...a].sort(() => Math.random() - 0.5); }

  function render(stage, forcedSubj) {
    if (forcedSubj) subject = forcedSubj;
    if (active) { renderActive(stage); return; }
    const st = window.Castle.State;
    const g = window.Castle.App.getGradeObj(st.grade);
    const hist = st.examHistory || [];

    // Weak point diagnosis
    const weakTags = {};
    (st.mathWrong || []).forEach(w => { weakTags["数学计算/应用"] = (weakTags["数学计算/应用"]||0)+1; });
    const enWrongCnt = Object.keys(st.wrongWords || {}).length;
    if (enWrongCnt) weakTags["英语高频错词"] = enWrongCnt;
    if ((st.cnWrong||[]).length) weakTags["语文古诗/字词"] = st.cnWrong.length;

    stage.innerHTML = `
      <div class="card">
        <div class="section-header">
          <div>
            <div class="section-title">📝 模拟试卷 & 自动打分中心</div>
            <div style="font-size:12px;color:var(--muted);margin-top:2px">100分制自动批改 · S/A/B/C评级 · 错题自动入库</div>
          </div>
          <select class="grade-select" onchange="Castle.App.changeGrade(this.value)">
            ${window.Castle.DataEN.GRADES.map(gr => `<option value="${gr.id}" ${gr.id===st.grade?'selected':''}>${gr.name}</option>`).join("")}
          </select>
        </div>
        <div style="display:flex;gap:8px;margin-bottom:14px">
          <button class="btn btn-sm ${subject==='chinese'?'btn-primary':'btn-soft'}" style="flex:1" onclick="Castle.Exam.setSubj('chinese')">📕 语文卷</button>
          <button class="btn btn-sm ${subject==='english'?'btn-primary':'btn-soft'}" style="flex:1" onclick="Castle.Exam.setSubj('english')">📘 英语卷</button>
          <button class="btn btn-sm ${subject==='math'?'btn-primary':'btn-soft'}" style="flex:1" onclick="Castle.Exam.setSubj('math')">🧮 数学卷</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px">
          <div class="word-card" style="cursor:default;text-align:center;padding:18px">
            <div style="font-size:38px">${subject==='chinese'?'📕⚡':(subject==='english'?'📘⚡':'🧮⚡')}</div>
            <div style="font-size:15.5px;font-weight:900;color:var(--purple-dark);margin:6px 0">${g.name}${subject==='chinese'?'语文':(subject==='english'?'英语':'数学')}综合卷 (10题)</div>
            <div style="font-size:12px;color:var(--muted);margin-bottom:12px">离线秒出卷，交卷立刻自动打分并生成逐题解析！</div>
            <button class="btn btn-primary" style="width:100%" onclick="Castle.Exam.startBuiltin()">🚀 开始考试</button>
          </div>
          <div class="word-card" style="cursor:default;text-align:center;padding:18px;background:var(--card-soft)">
            <div style="font-size:38px">✨🤖</div>
            <div style="font-size:15.5px;font-weight:900;color:var(--pink-dark);margin:6px 0">DeepSeek AI 押题卷 (5题)</div>
            <div style="font-size:12px;color:var(--muted);margin-bottom:12px">紧扣${g.name}期中/期末/中高考考点现场命制！</div>
            <button id="aiExamBtn" class="btn btn-gold" style="width:100%" onclick="Castle.Exam.startAi()">🪄 AI 现出押题卷</button>
          </div>
        </div>
      </div>

      ${Object.keys(weakTags).length ? `<div class="card">
        <div class="section-title" style="margin-bottom:8px">🩺 学情薄弱点诊断</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${Object.entries(weakTags).map(([k,v])=>`<span class="pill pink">${k}：待巩固 ${v} 项</span>`).join("")}
        </div>
      </div>` : ''}

      <div class="card">
        <div class="section-title" style="margin-bottom:10px">📊 历次成绩档案（${hist.length}次）</div>
        ${hist.length ? `<div style="display:flex;flex-direction:column;gap:8px">
          ${hist.slice(0, 10).map(h => `<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;background:var(--card-soft);border-radius:12px">
            <div><div style="font-size:13.5px;font-weight:800;color:var(--purple-dark)">${h.title}</div>
            <div style="font-size:11px;color:var(--muted)">${h.date} · 用时 ${h.time}</div></div>
            <div><span style="font-size:18px;font-weight:900;color:${h.score>=90?'#0f766e':(h.score>=60?'#6d47b8':'#e04f8b')}">${h.score}分</span> <span class="badge">${h.rank}</span></div>
          </div>`).join("")}
        </div>` : '<div style="font-size:13px;color:var(--muted)">还没有考试记录，快来拿第一个 100 分吧！</div>'}
      </div>`;
  }

  function setSubj(s) { subject = s; window.Castle.App.render(); }

  function startBuiltin() {
    const st = window.Castle.State, g = window.Castle.App.getGradeObj(st.grade), qs = [];
    if (subject === "chinese") {
      const pPool = shuffle(window.Castle.DataCN.POEM_QUIZ);
      for (let i = 0; i < 4; i++) {
        const p = pPool[i % pPool.length], opts = shuffle(p.opts);
        qs.push({ type:"古诗文默写", q:p.q, opts, ans:opts.indexOf(p.ans), exp:p.exp });
      }
      const tPool = shuffle(window.Castle.DataCN.TF_LIST);
      for (let i = 0; i < 3; i++) {
        const tf = tPool[i % tPool.length];
        qs.push({ type:"字词/常识判断", q:tf.q, opts:["✅ 正确","❌ 错误"], ans:tf.ans?0:1, exp:tf.exp });
      }
      const gKey = st.grade <= 6 ? "elem" : (st.grade <= 9 ? "mid" : "high");
      const idPool = shuffle(window.Castle.DataCN.IDIOMS[gKey]);
      for (let i = 0; i < 3; i++) {
        const pair = idPool[i % idPool.length];
        const dist = shuffle(idPool.filter(x => x[0] !== pair[0])).slice(0,3).map(x => x[1]);
        const opts = shuffle([pair[1], ...dist]);
        qs.push({ type:"成语辨析", q:`成语「${pair[0]}」最准确的释义是？`, opts, ans:opts.indexOf(pair[1]), exp:`「${pair[0]}」意为：${pair[1]}。` });
      }
    } else if (subject === "english") {
      const units = window.Castle.App.getVisibleUnits();
      const allW = units.flatMap(u => u.words), pool = shuffle(allW);
      for (let i = 0; i < 10; i++) {
        const w = pool[i % pool.length];
        const dist = shuffle(allW.filter(x => x.en !== w.en)).slice(0, 3);
        if (i < 4) {
          const opts = shuffle([w, ...dist]).map(x => `${x.ico||''} ${x.cn}`);
          qs.push({ type:"听力/词汇", q:`听发音选出 “${w.en}” 的正确中文意思：`, speak:w.en, opts, ans:opts.indexOf(`${w.ico||''} ${w.cn}`), exp:`${w.en} ${w.ph||''} 意为「${w.cn}」。例句：${w.ex}`, wrongWord:w });
        } else if (i < 7) {
          const opts = shuffle([w, ...dist]).map(x => x.en);
          qs.push({ type:"英汉互译", q:`中文「${w.cn}」对应的正确英文是？`, opts, ans:opts.indexOf(w.en), exp:`「${w.cn}」是 ${w.en}。`, wrongWord:w });
        } else {
          const blank = w.ex.replace(new RegExp(w.en.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),"i"), "______");
          const opts = shuffle([w, ...dist]).map(x => x.en);
          qs.push({ type:"语境填空", q:`补全句子：${blank} （${w.exCn}）`, speak:w.ex, opts, ans:opts.indexOf(w.en), exp:`完整句子：${w.ex}`, wrongWord:w });
        }
      }
    } else {
      for (let i = 0; i < 5; i++) {
        const c = window.Castle.Math.genCalc(), opts = c.opts.map(String);
        qs.push({ type:"计算题", q:`【${c.tag}】${c.expr}`, opts, ans:opts.indexOf(String(c.ans)), exp:c.exp });
      }
      const tfs = shuffle(window.Castle.DataMath.TF_LIST.filter(x => Math.abs(x.g - st.grade) <= 2));
      const tfL = tfs.length >= 2 ? tfs : shuffle(window.Castle.DataMath.TF_LIST);
      for (let i = 0; i < 2; i++) {
        const tf = tfL[i % tfL.length];
        qs.push({ type:"判断题", q:`【概念判断】${tf.q}`, opts:["✅ 正确","❌ 错误"], ans:tf.ans?0:1, exp:tf.exp });
      }
      const wps = shuffle(window.Castle.DataMath.WORD_PROBLEMS.filter(p => p.grade === Number(st.grade)));
      const wpL = wps.length >= 3 ? wps : shuffle(window.Castle.DataMath.WORD_PROBLEMS);
      for (let i = 0; i < 3; i++) {
        const wp = wpL[i % wpL.length], opts = wp.opts.map(String);
        qs.push({ type:"应用题", q:`【${wp.type}】${wp.q}`, opts, ans:opts.indexOf(String(wp.ans)), exp:wp.exp });
      }
    }
    launch(`${g.name}${subject==='chinese'?'语文':(subject==='english'?'英语':'数学')}综合模拟卷`, subject, qs);
  }

  async function startAi() {
    const st = window.Castle.State;
    if (!st.apiKey) { window.Castle.App.toast("请先在「我的 → API 设置」填入 DeepSeek Key"); return; }
    const btn = document.getElementById("aiExamBtn");
    if (btn) { btn.disabled = true; btn.textContent = "🪄 DeepSeek 正在出卷..."; }
    const g = window.Castle.App.getGradeObj(st.grade), sub = subject === "chinese" ? "部编版语文" : (subject === "english" ? "英语" : "纯中文数学");
    try {
      const parsed = await window.Castle.AI.chatJSON(`为中国${g.name}学生命制 5 道高质量${sub}选择题。仅返回JSON：{"title":"试卷名","questions":[{"type":"题型","q":"题目","opts":["A","B","C","D"],"ans":0,"exp":"解析"}]}`);
      if (!parsed.questions?.length) throw new Error();
      launch(parsed.title || `${g.name}${sub} AI押题卷`, subject, parsed.questions);
    } catch(e) {
      window.Castle.App.toast("AI 出卷失败，请检查 DeepSeek Key 与网络");
      if (btn) { btn.disabled = false; btn.textContent = "🪄 AI 现出押题卷"; }
    }
  }

  function launch(title, subj, questions) {
    stopTimer();
    active = { title, subject: subj, questions, answers: {}, submitted: false, score: 0, elapsed: 0 };
    timer = setInterval(() => {
      if (active && !active.submitted) {
        active.elapsed++;
        const el = document.getElementById("exClk"); if (el) el.textContent = fmtSec(active.elapsed);
      }
    }, 1000);
    window.Castle.Audio.playSfx("flip"); window.Castle.App.render();
  }

  function renderActive(stage) {
    const ex = active, total = ex.questions.length;
    const rank = ex.score >= 95 ? "S 满级学霸" : (ex.score >= 85 ? "A 非常优秀" : (ex.score >= 60 ? "B 继续加油" : "C 查漏补缺"));
    stage.innerHTML = `<div class="card">
      <div class="section-header">
        <div><div class="section-title">📝 ${ex.title}</div>
        <div style="font-size:12px;color:var(--muted)">已答 ${Object.keys(ex.answers).length}/${total} · 用时 <b id="exClk">${fmtSec(ex.elapsed)}</b></div></div>
        <button class="btn btn-soft btn-sm" onclick="Castle.Exam.exit()">⬅️ 退出</button>
      </div>
      ${ex.submitted ? `<div class="score-banner">
        <div class="grade-stamp">${ex.score} 分 · ${rank}</div>
        <div style="font-size:13px;color:var(--purple-dark);font-weight:800">答对 ${ex.correctCnt}/${total} 题 · 错题已自动入库！</div>
        <div style="display:flex;gap:8px;justify-content:center;margin-top:10px">
          <button class="btn btn-primary btn-sm" onclick="Castle.Exam.exit();Castle.Exam.startBuiltin()">🔄 再测一套</button>
          <button class="btn btn-soft btn-sm" onclick="Castle.Exam.exit()">📊 返回成绩单</button>
        </div></div>` : ''}
      ${ex.questions.map((q, qi) => {
        const pk = ex.answers[qi], isR = ex.submitted && pk === q.ans, isW = ex.submitted && pk !== q.ans;
        return `<div class="exam-q-card ${isR?'correct':''} ${isW?'wrong':''}">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
            <span class="badge">${qi+1}. ${q.type||'选择题'}</span>
            ${q.speak ? `<button class="btn btn-sm btn-soft" onclick="Castle.Audio.speak('${q.speak.replace(/'/g,"\\'")}')">🔊 听发音</button>` : ''}
            ${ex.submitted ? `<span style="font-size:12px;font-weight:900;color:${isR?'#15803d':'#b91c1c'}">${isR?'✅ 正确':'❌ 错误'}</span>` : ''}
          </div>
          <div style="font-size:14.5px;font-weight:800;line-height:1.55">${q.q}</div>
          <div>${q.opts.map((o, oi) => {
            let cls = "exam-opt";
            if (!ex.submitted && pk === oi) cls += " selected";
            if (ex.submitted) { if (oi === q.ans) cls += " right-ans"; else if (pk === oi) cls += " wrong-ans"; }
            return `<button class="${cls}" ${ex.submitted?'disabled':''} onclick="Castle.Exam.pick(${qi},${oi})">${String.fromCharCode(65+oi)}. ${o}</button>`;
          }).join("")}</div>
          ${ex.submitted ? `<div style="font-size:12.5px;color:#0f766e;background:#eefcf8;padding:8px 10px;border-radius:10px;margin-top:8px">💡 解析：${q.exp}</div>` : ''}
        </div>`;
      }).join("")}
      ${!ex.submitted ? `<button class="btn btn-primary" style="width:100%;padding:14px;font-size:15.5px" onclick="Castle.Exam.submit()">✅ 交卷并自动打分</button>` : ''}
    </div>`;
  }

  function pick(qi, oi) { if (!active || active.submitted) return; window.Castle.Audio.playSfx("flip"); active.answers[qi] = oi; window.Castle.App.render(); }
  function exit() { stopTimer(); active = null; window.Castle.App.render(); }
  function submit() {
    if (!active || active.submitted) return;
    const un = active.questions.length - Object.keys(active.answers).length;
    if (un > 0 && !confirm(`还有 ${un} 题没选，确定交卷打分吗？`)) return;
    stopTimer(); active.submitted = true;
    let right = 0;
    active.questions.forEach((q, i) => {
      if (active.answers[i] === q.ans) { right++; if (active.subject === "math") window.Castle.State.mathSolved++; }
      else {
        if (active.subject === "math") window.Castle.App.recordMathWrong(q.q, q.opts[q.ans], q.exp);
        else if (active.subject === "chinese") window.Castle.App.recordCnWrong(q.q, q.opts[q.ans], q.exp);
        else if (q.wrongWord) window.Castle.App.recordWrongWord(q.wrongWord);
      }
    });
    active.correctCnt = right;
    active.score = Math.round((right / active.questions.length) * 100);
    const rank = active.score >= 95 ? "S" : (active.score >= 85 ? "A" : (active.score >= 60 ? "B" : "C"));
    window.Castle.State.examHistory.unshift({ title: active.title, score: active.score, rank, date: window.Castle.App.todayStr(), time: fmtSec(active.elapsed) });
    window.Castle.App.addStars(active.score >= 90 ? 10 : (active.score >= 60 ? 5 : 2), `交卷完成！得分 ${active.score} 分！`, active.score >= 80);
    window.Castle.App.render();
    document.getElementById("stage").scrollTop = 0;
  }

  return { render, setSubj, stopTimer, startBuiltin, startAi, pick, exit, submit };
})();
