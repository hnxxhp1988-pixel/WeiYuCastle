window.Castle = window.Castle || {};

window.Castle.Math = (function() {
  let subTab = "lessons"; // lessons | blitz | judge | mem | boss | word | ai | wrong
  let timer = null;
  let mState = {};
  let wpIdx = 0, wpShowHint = false, judgeCombo = 0;

  function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }
  function shuffle(arr) { return [...arr].sort(() => Math.random() - 0.5); }

  function getLessons(g) {
    const key = String(Math.min(12, Math.max(3, Number(g))));
    const builtin = window.Castle.DataMath.LESSONS[key] || window.Castle.DataMath.LESSONS["3"];
    const custom = (window.Castle.State.customMathLessons || []).filter(x => Number(x.grade) === Number(g));
    return [...custom, ...builtin];
  }

  function renderVisualizer(vizType) {
    if (vizType === "rect") {
      return `<div class="svg-viz-box">
        <div style="font-size:12px;font-weight:800;color:var(--purple-dark);margin-bottom:6px">📐 互动图示：长方形周长与面积</div>
        <svg width="220" height="105" viewBox="0 0 220 105">
          <rect x="35" y="18" width="150" height="65" rx="6" fill="#f3edff" stroke="#744ee8" stroke-width="3"/>
          <text x="110" y="13" text-anchor="middle" font-size="12" font-weight="bold" fill="#eb4d91">长 = 12cm</text>
          <text x="198" y="54" text-anchor="middle" font-size="12" font-weight="bold" fill="#eb4d91">宽=8</text>
          <text x="110" y="55" text-anchor="middle" font-size="13" font-weight="bold" fill="#4a2d82">面积 = 12×8 = 96cm²</text>
        </svg>
      </div>`;
    }
    if (vizType === "fraction") {
      return `<div class="svg-viz-box">
        <div style="font-size:12px;font-weight:800;color:var(--purple-dark);margin-bottom:6px">🍰 互动图示：把蛋糕平均分成 4 份，取 3 份 = 3/4</div>
        <svg width="110" height="110" viewBox="0 0 110 110">
          <circle cx="55" cy="55" r="46" fill="#fff0f7" stroke="#eb4d91" stroke-width="2.5"/>
          <path d="M55,55 L55,9 A46,46 0 1,1 9,55 Z" fill="#ff99c8" stroke="#eb4d91" stroke-width="2"/>
          <line x1="55" y1="9" x2="55" y2="101" stroke="#eb4d91" stroke-width="2"/>
          <line x1="9" y1="55" x2="101" y2="55" stroke="#eb4d91" stroke-width="2"/>
        </svg>
      </div>`;
    }
    if (vizType === "parabola") {
      return `<div class="svg-viz-box">
        <div style="font-size:12px;font-weight:800;color:var(--purple-dark);margin-bottom:6px">📈 互动图示：二次函数 y = a(x-h)² + k (a>0 开口向上)</div>
        <svg width="200" height="100" viewBox="0 0 200 100">
          <line x1="20" y1="85" x2="180" y2="85" stroke="#94a3b8" stroke-width="1.5"/>
          <line x1="100" y1="10" x2="100" y2="95" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4"/>
          <path d="M40,15 Q100,130 160,15" fill="none" stroke="#6366f1" stroke-width="3"/>
          <circle cx="100" cy="72" r="4.5" fill="#eb4d91"/>
          <text x="100" y="96" text-anchor="middle" font-size="11" font-weight="bold" fill="#eb4d91">顶点 (h, k) 最小值</text>
        </svg>
      </div>`;
    }
    return "";
  }

  // Smart Calc Generator with Realistic Student Distractors
  function genCalc() {
    const g = Number(window.Castle.State.grade);
    const makeOpts = (ans, traps = [], isFloat = false) => {
      const s = new Set([ans]);
      traps.forEach(t => { if (t !== ans && (g >= 7 || t >= 0)) s.add(t); });
      let tries = 0;
      while (s.size < 4 && tries < 30) {
        tries++;
        const d = isFloat ? Number((ans + (Math.floor(Math.random()*5)-2)*0.5).toFixed(2))
          : ans + (Math.floor(Math.random()*7)-3) * (Math.abs(ans)>50 ? 10 : 1);
        if (d !== ans && (g >= 7 || d >= 0)) s.add(d);
      }
      return shuffle([...s]).slice(0, 4);
    };
    if (g <= 3) {
      const m = Math.floor(Math.random() * 5);
      if (m === 0) { const a = 120+Math.floor(Math.random()*420), b = 80+Math.floor(Math.random()*290), ans = a+b; return { tag:"万以内加法", expr:`${a} + ${b} = ?`, ans, opts:makeOpts(ans,[ans-10,ans+10]), exp:`${a}+${b}=${ans}` }; }
      if (m === 1) { const a = 320+Math.floor(Math.random()*480), b = 90+Math.floor(Math.random()*220), ans = a-b; return { tag:"万以内减法", expr:`${a} - ${b} = ?`, ans, opts:makeOpts(ans,[ans+10,ans-10]), exp:`${a}-${b}=${ans}` }; }
      if (m === 2) { const a = 12+Math.floor(Math.random()*16), b = 3+Math.floor(Math.random()*7), ans = a*b; return { tag:"两位数乘法", expr:`${a} × ${b} = ?`, ans, opts:makeOpts(ans,[ans+b,ans-b]), exp:`${a}×${b}=${ans}` }; }
      if (m === 3) { const b = 3+Math.floor(Math.random()*7), ans = 11+Math.floor(Math.random()*18), a = b*ans; return { tag:"一位数除法", expr:`${a} ÷ ${b} = ?`, ans, opts:makeOpts(ans,[ans+1,ans-1]), exp:`${a}÷${b}=${ans}` }; }
      const l = 6+Math.floor(Math.random()*10), w = 3+Math.floor(Math.random()*6), ans = (l+w)*2;
      return { tag:"长方形周长", expr:`长 ${l}cm、宽 ${w}cm，周长 = ? cm`, ans, opts:makeOpts(ans,[l+w, l*w]), exp:`(${l}+${w})×2 = ${ans}（注意不是面积，也别忘×2！）` };
    }
    if (g === 4) {
      const m = Math.floor(Math.random() * 3);
      if (m === 0) { const pairs = [[25,4,100],[25,8,200],[25,12,300],[125,8,1000],[25,44,1100]]; const p = pairs[Math.floor(Math.random()*pairs.length)]; return { tag:"巧算速算", expr:`${p[0]} × ${p[1]} = ?`, ans:p[2], opts:makeOpts(p[2],[p[2]/10, p[2]+100]), exp:`凑整巧算得 ${p[2]}` }; }
      if (m === 1) { const a = Number((2+Math.floor(Math.random()*12)+0.5).toFixed(1)), b = Number((1+Math.floor(Math.random()*8)+0.5).toFixed(1)), ans = Number((a+b).toFixed(1)); return { tag:"小数加法", expr:`${a} + ${b} = ?`, ans, opts:makeOpts(ans,[ans-1,ans+1],true), exp:`小数点对齐相加得 ${ans}` }; }
      const a1 = 30+Math.floor(Math.random()*55), a2 = 30+Math.floor(Math.random()*55), ans = 180-a1-a2;
      return { tag:"三角形内角和", expr:`两角为 ${a1}° 和 ${a2}°，第三角 = ?°`, ans, opts:makeOpts(ans,[a1+a2, 90-a1]), exp:`180°-${a1}°-${a2}° = ${ans}°` };
    }
    if (g === 5) {
      const m = Math.floor(Math.random() * 2);
      if (m === 0) { const x = 2+Math.floor(Math.random()*10), a = 2+Math.floor(Math.random()*5), b = 4+Math.floor(Math.random()*12), rhs = a*x+b; return { tag:"简易方程", expr:`${a}x + ${b} = ${rhs}，x = ?`, ans:x, opts:makeOpts(x,[x+2, Math.max(1,x-1)]), exp:`${a}x=${a*x} → x=${x}` }; }
      const base = 6+Math.floor(Math.random()*8)*2, h = 4+Math.floor(Math.random()*8), ans = (base*h)/2;
      return { tag:"三角形面积", expr:`底 ${base}m、高 ${h}m，三角形面积 = ?`, ans, opts:makeOpts(ans,[base*h, base+h]), exp:`${base}×${h}÷2 = ${ans}（别忘除以2！）` };
    }
    if (g === 6) {
      const pct = [10,20,25,50,75][Math.floor(Math.random()*5)], base = [40,60,80,100,200][Math.floor(Math.random()*5)], ans = (base*pct)/100;
      return { tag:"百分数", expr:`${base} 的 ${pct}% 是多少？`, ans, opts:makeOpts(ans,[base-ans, ans+10]), exp:`${base}×${pct}% = ${ans}` };
    }
    if (g === 7) {
      const a = -(2+Math.floor(Math.random()*10)), b = 3+Math.floor(Math.random()*12), c = -(1+Math.floor(Math.random()*8)), ans = a+b-c;
      return { tag:"有理数运算", expr:`(${a}) + ${b} - (${c}) = ?`, ans, opts:makeOpts(ans,[a+b+c, -ans]), exp:`负负得正：${a}+${b}+${-c}=${ans}` };
    }
    if (g === 8) {
      const trips = [[3,4,5],[6,8,10],[5,12,13],[8,15,17]], t = trips[Math.floor(Math.random()*trips.length)];
      return { tag:"勾股定理", expr:`直角边 ${t[0]} 和 ${t[1]}，斜边 = ?`, ans:t[2], opts:makeOpts(t[2],[t[0]+t[1], t[2]+2]), exp:`√(${t[0]}²+${t[1]}²)=${t[2]}` };
    }
    if (g === 9) {
      const h = 1+Math.floor(Math.random()*6), k = 2+Math.floor(Math.random()*9);
      return { tag:"二次函数最值", expr:`y = (x - ${h})² + ${k} 的最小值 = ?`, ans:k, opts:makeOpts(k,[h, -k]), exp:`开口向上，顶点纵坐标 k=${k} 为最小值` };
    }
    if (g === 10) {
      const a = [2,3,4,5][Math.floor(Math.random()*4)], ans = 2*a;
      return { tag:"基本不等式", expr:`x > 0，x + ${a*a}/x 的最小值 = ?`, ans, opts:makeOpts(ans,[a, a*a]), exp:`≥ 2√(${a*a}) = ${ans}` };
    }
    if (g === 11) {
      const a1 = 2+Math.floor(Math.random()*5), d = 2+Math.floor(Math.random()*4), n = 5+Math.floor(Math.random()*5), ans = a1+(n-1)*d;
      return { tag:"等差数列", expr:`a₁=${a1}, d=${d}，第 ${n} 项 = ?`, ans, opts:makeOpts(ans,[a1+n*d, ans-d]), exp:`${a1}+(${n}-1)×${d}=${ans}` };
    }
    const n = 4+Math.floor(Math.random()*5), ans = (n*(n-1))/2;
    return { tag:"排列组合", expr:`组合数 C(${n}, 2) = ?`, ans, opts:makeOpts(ans,[n*(n-1), ans+n]), exp:`${n}×${n-1}÷2=${ans}` };
  }

  function render(stage, forcedSub) {
    stopTimer();
    if (forcedSub) subTab = forcedSub;
    const st = window.Castle.State;
    const g = window.Castle.App.getGradeObj(st.grade);
    const wrongCnt = (st.mathWrong || []).length;
    stage.innerHTML = `
      <div class="card">
        <div class="section-header">
          <div>
            <div class="section-title">🧮 魔法数学城堡 · ${g.name}同步课标</div>
            <div style="font-size:12px;color:var(--muted);margin-top:2px">人教版同步精讲（3~12年级）· 累计答对 <b>${st.mathSolved||0}</b> 题</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <select class="grade-select" onchange="Castle.App.changeGrade(this.value)">
              ${window.Castle.DataEN.GRADES.map(gr => `<option value="${gr.id}" ${gr.id===st.grade?'selected':''}>${gr.name}</option>`).join("")}
            </select>
            <button class="btn btn-sm btn-primary" onclick="Castle.App.openAiCourse('math')">✨AI造数学课</button>
          </div>
        </div>
        <div class="sub-tabs">
          <button class="btn btn-sm ${subTab==='lessons'?'btn-primary':'btn-soft'}" onclick="Castle.Math.setSub('lessons')">📖 同步讲义</button>
          <button class="btn btn-sm ${subTab==='blitz'?'btn-primary':'btn-soft'}" onclick="Castle.Math.setSub('blitz')">⚡ 闪电口算</button>
          <button class="btn btn-sm ${subTab==='judge'?'btn-primary':'btn-soft'}" onclick="Castle.Math.setSub('judge')">⚖️ 大法官</button>
          <button class="btn btn-sm ${subTab==='mem'?'btn-primary':'btn-soft'}" onclick="Castle.Math.setSub('mem')">🃏 公式翻翻乐</button>
          <button class="btn btn-sm ${subTab==='boss'?'btn-danger':'btn-soft'}" onclick="Castle.Math.setSub('boss')">👹 Boss战</button>
          <button class="btn btn-sm ${subTab==='word'?'btn-primary':'btn-soft'}" onclick="Castle.Math.setSub('word')">🧠 应用题</button>
          <button class="btn btn-sm ${subTab==='ai'?'btn-mint':'btn-soft'}" onclick="Castle.Math.setSub('ai')">🤖 AI老师</button>
          <button class="btn btn-sm ${subTab==='wrong'?'btn-gold':'btn-soft'}" onclick="Castle.Math.setSub('wrong')">📕 错题(${wrongCnt})</button>
        </div>
        <div id="mathArena"></div>
      </div>`;
    const arena = document.getElementById("mathArena");
    if (subTab === "lessons") renderLessons(arena);
    else if (subTab === "blitz") initBlitz(arena);
    else if (subTab === "judge") initJudge(arena);
    else if (subTab === "mem") initMem(arena);
    else if (subTab === "boss") initBoss(arena);
    else if (subTab === "word") renderWord(arena);
    else if (subTab === "ai") renderAi(arena);
    else renderWrong(arena);
  }

  function setSub(t) { subTab = t; window.Castle.App.render(); }

  function renderLessons(arena) {
    const list = getLessons(window.Castle.State.grade);
    arena.innerHTML = `<div style="display:flex;flex-direction:column;gap:11px">
      ${list.map(it => `
        <div class="word-card" style="cursor:default">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
            <div style="font-size:15.5px;font-weight:900;color:var(--purple-dark)">${it.ico||'📐'} ${it.title} ${it.isAI?'<span class="badge ai">AI定制</span>':''}</div>
          </div>
          <div style="background:var(--card-soft);padding:9px 12px;border-radius:12px;font-size:13.5px;font-weight:800;color:var(--text);white-space:pre-line">📌 核心公式：${it.formula}</div>
          <div style="font-size:12.5px;color:#b86500;background:#fff8e6;padding:8px 11px;border-radius:11px;margin-top:7px">💡 避坑技巧：${it.tip}</div>
          ${it.viz ? renderVisualizer(it.viz) : ''}
          ${it.ex ? `<div style="font-size:12.5px;color:var(--text);margin-top:8px;padding-top:8px;border-top:1px dashed var(--border);white-space:pre-line">✏️ ${it.ex}</div>` : ''}
        </div>`).join("")}
    </div>`;
  }

  function initBlitz(arena) {
    const st = window.Castle.State;
    arena.innerHTML = `<div class="game-stage">
      <div style="font-size:48px">⚡🧮</div>
      <div style="font-size:18px;font-weight:900;color:var(--purple-dark);margin:6px 0">60秒闪电口算王</div>
      <div style="font-size:13px;color:var(--muted);margin-bottom:14px">历史最高分：<b>${st.mathSpeedBest||0} 分</b></div>
      <button class="btn btn-primary" onclick="Castle.Math.startBlitz()">🚀 开始挑战！</button>
    </div>`;
  }
  function startBlitz() {
    stopTimer(); mState = { timeLeft: 60, score: 0, combo: 0 }; nextBlitz();
    timer = setInterval(() => {
      mState.timeLeft--;
      const el = document.getElementById("mBT"); if (el) el.textContent = mState.timeLeft;
      if (mState.timeLeft <= 0) {
        stopTimer();
        const st = window.Castle.State;
        if (mState.score > (st.mathSpeedBest||0)) st.mathSpeedBest = mState.score;
        st.daily.games++;
        window.Castle.App.addStars(Math.max(2, Math.floor(mState.score/25)), `闪电口算得分 ${mState.score}！`, mState.score >= 50);
        document.getElementById("mathArena").innerHTML = `<div class="game-stage">
          <div style="font-size:46px">🏆⚡</div>
          <div style="font-size:22px;font-weight:900;color:var(--pink-dark);margin:6px 0">${mState.score} 分</div>
          <button class="btn btn-primary" onclick="Castle.Math.startBlitz()">🔄 再来一局</button>
        </div>`;
      }
    }, 1000);
  }
  function nextBlitz() {
    const q = genCalc(); mState.q = q;
    document.getElementById("mathArena").innerHTML = `<div class="game-stage">
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:8px">
        <span class="pill pink">⏱️ <span id="mBT">${mState.timeLeft}</span>s</span>
        <span class="pill purple">🎯 ${mState.score}分</span><span class="pill">🔥 ${mState.combo}连击</span>
      </div>
      <div class="math-big">${q.expr}</div>
      <div class="speed-opts">${q.opts.map(o=>`<button class="speed-btn" onclick="Castle.Math.pickBlitz('${o}')">${o}</button>`).join("")}</div>
    </div>`;
  }
  function pickBlitz(pick) {
    const q = mState.q;
    if (String(pick) === String(q.ans)) {
      mState.combo++; mState.score += 10 + Math.min(10, mState.combo*2);
      window.Castle.State.mathSolved++; window.Castle.Audio.playSfx("pop");
    } else {
      mState.combo = 0; window.Castle.Audio.playSfx("wrong");
      window.Castle.App.recordMathWrong(q.expr, q.ans, q.exp);
      window.Castle.App.toast(`解析：${q.exp}`);
    }
    nextBlitz();
  }

  function initJudge(arena) {
    const g = Number(window.Castle.State.grade);
    const pool = window.Castle.DataMath.TF_LIST.filter(x => Math.abs(x.g - g) <= 2);
    const list = pool.length ? pool : window.Castle.DataMath.TF_LIST;
    const q = list[Math.floor(Math.random() * list.length)];
    mState = { judgeQ: q };
    arena.innerHTML = `<div class="game-stage">
      <span class="pill pink">🔥 判案连击 ${judgeCombo}</span>
      <div style="font-size:17px;font-weight:900;color:var(--purple-dark);max-width:460px;line-height:1.65;margin:14px 0 18px">“${q.q}”</div>
      <div style="display:flex;gap:12px;width:100%;max-width:320px">
        <button class="btn btn-mint" style="flex:1;padding:14px" onclick="Castle.Math.ansJudge(true)">✅ 正确</button>
        <button class="btn btn-danger" style="flex:1;padding:14px" onclick="Castle.Math.ansJudge(false)">❌ 错误</button>
      </div>
    </div>`;
  }
  function ansJudge(pick) {
    const q = mState.judgeQ;
    if (pick === q.ans) {
      judgeCombo++; window.Castle.State.mathSolved++;
      window.Castle.App.addStars(judgeCombo>=3?2:1, `答对啦！${q.exp}`, judgeCombo%4===0);
    } else {
      judgeCombo = 0; window.Castle.Audio.playSfx("wrong");
      window.Castle.App.recordMathWrong(q.q, q.ans?"正确":"错误", q.exp);
      window.Castle.App.toast(`掉进陷阱啦！${q.exp}`);
    }
    setTimeout(() => initJudge(document.getElementById("mathArena")), 1300);
  }

  function initMem(arena) {
    const g = Number(window.Castle.State.grade);
    const key = g <= 6 ? "elem" : (g <= 9 ? "mid" : "high");
    const chosen = shuffle(window.Castle.DataMath.MEM_PAIRS[key]).slice(0, 6);
    mState = { deck: shuffle([...chosen.map((p,i)=>({key:i,text:p[0]})), ...chosen.map((p,i)=>({key:i,text:p[1]}))]), open: [], matched: new Set(), steps: 0 };
    renderMem(arena);
  }
  function renderMem(arena) {
    arena.innerHTML = `<div class="game-stage">
      <div style="font-size:15px;font-weight:900;color:var(--purple-dark)">🃏 公式/速算翻翻乐（步数：${mState.steps}）</div>
      <div class="memory-grid">${mState.deck.map((c,i)=>{
        const isM = mState.matched.has(c.key), isO = mState.open.includes(i);
        return `<button class="mem-card ${isO?'open':''} ${isM?'matched':''}" onclick="Castle.Math.flipMem(${i})">${(isO||isM)?c.text:'🧮'}</button>`;
      }).join("")}</div></div>`;
  }
  function flipMem(i) {
    const c = mState.deck[i];
    if (mState.matched.has(c.key) || mState.open.includes(i) || mState.open.length >= 2) return;
    window.Castle.Audio.playSfx("flip"); mState.open.push(i);
    const arena = document.getElementById("mathArena"); renderMem(arena);
    if (mState.open.length === 2) {
      mState.steps++; const [a,b] = mState.open;
      if (mState.deck[a].key === mState.deck[b].key) {
        mState.matched.add(mState.deck[a].key); mState.open = []; window.Castle.Audio.playSfx("good"); renderMem(arena);
        if (mState.matched.size === mState.deck.length/2) {
          window.Castle.State.daily.games++;
          window.Castle.App.addStars(5, `通关公式翻翻乐！`, true);
          setTimeout(() => initMem(arena), 1200);
        }
      } else setTimeout(() => { mState.open = []; renderMem(arena); }, 650);
    }
  }

  function initBoss(arena) { mState = { hp: 3, round: 1 }; renderBoss(arena); }
  function renderBoss(arena) {
    if (mState.hp <= 0) {
      window.Castle.State.daily.games++;
      window.Castle.App.addStars(8, "击败算术大魔王！奖励 +8⭐！", true);
      arena.innerHTML = `<div class="game-stage"><div style="font-size:52px">🏆👑</div><div style="font-size:20px;font-weight:900;color:var(--pink-dark);margin:8px 0">大魔王已被封印！</div><button class="btn btn-primary" onclick="Castle.Math.initBoss(document.getElementById('mathArena'))">⚔️ 再战一次</button></div>`;
      return;
    }
    const q = genCalc(); mState.bossQ = q;
    arena.innerHTML = `<div class="game-stage">
      <div style="font-size:44px">👹</div>
      <div style="font-size:14.5px;font-weight:900;color:var(--pink-dark)">算术大魔王 · 第 ${mState.round}/3 回合（${q.tag}）</div>
      <div style="font-size:22px;margin:4px 0">${"❤️".repeat(mState.hp)}${"🖤".repeat(3-mState.hp)}</div>
      <div class="math-big">${q.expr}</div>
      <div class="speed-opts">${q.opts.map(o=>`<button class="speed-btn" onclick="Castle.Math.hitBoss('${o}')">${o}</button>`).join("")}</div>
    </div>`;
  }
  function hitBoss(pick) {
    const q = mState.bossQ;
    if (String(pick) === String(q.ans)) {
      window.Castle.Audio.playSfx("pop"); window.Castle.State.mathSolved++; mState.hp--; mState.round++;
      window.Castle.App.toast("💥 暴击！大魔王血量 -1！");
      renderBoss(document.getElementById("mathArena"));
    } else {
      window.Castle.Audio.playSfx("wrong"); window.Castle.App.recordMathWrong(q.expr, q.ans, q.exp);
      window.Castle.App.toast(`没打中！解析：${q.exp}`);
    }
  }

  function renderWord(arena) {
    const g = Number(window.Castle.State.grade);
    const matched = window.Castle.DataMath.WORD_PROBLEMS.filter(p => p.grade === g);
    const list = matched.length ? matched : window.Castle.DataMath.WORD_PROBLEMS;
    const p = list[wpIdx % list.length];
    arena.innerHTML = `<div class="game-stage">
      <span class="pill purple">${p.type} · ${(wpIdx%list.length)+1}/${list.length}</span>
      <div style="font-size:16px;font-weight:900;color:var(--purple-dark);line-height:1.65;max-width:480px;margin:10px 0">${p.q}</div>
      ${wpShowHint ? `<div style="font-size:13px;color:#b86500;background:#fff8e6;padding:8px 12px;border-radius:11px;margin-bottom:10px">💡 思路：${p.hint}</div>` : `<button class="btn btn-soft btn-sm" style="margin-bottom:10px" onclick="Castle.Math.showWpHint()">💡 看解题思路</button>`}
      <div class="speed-opts">${p.opts.map(o=>`<button class="speed-btn" onclick="Castle.Math.checkWp('${o}','${p.ans}','${p.exp.replace(/'/g,"\\'")}','${p.q.replace(/'/g,"\\'")}')">${o}</button>`).join("")}</div>
      <div style="display:flex;gap:8px;margin-top:12px">
        <button class="btn btn-soft btn-sm" onclick="Castle.Math.stepWp(-1,${list.length})">⬅️ 上一题</button>
        <button class="btn btn-soft btn-sm" onclick="Castle.Math.stepWp(1,${list.length})">下一题 ➡️</button>
      </div>
    </div>`;
  }
  function showWpHint() { wpShowHint = true; renderWord(document.getElementById("mathArena")); }
  function stepWp(d, len) { wpShowHint = false; wpIdx = (wpIdx + d + len) % len; renderWord(document.getElementById("mathArena")); }
  function checkWp(pick, ans, exp, qText) {
    if (String(pick) === String(ans)) {
      window.Castle.State.mathSolved++;
      window.Castle.App.addStars(3, `答对啦！${exp}`, true);
      wpShowHint = false; wpIdx++;
      setTimeout(() => renderWord(document.getElementById("mathArena")), 1400);
    } else {
      window.Castle.Audio.playSfx("wrong"); window.Castle.App.recordMathWrong(qText, ans, exp);
      window.Castle.App.toast("差点就对啦，点「看解题思路」再想想！");
    }
  }

  function renderWrong(arena) {
    const list = window.Castle.State.mathWrong || [];
    if (!list.length) { arena.innerHTML = `<div class="game-stage"><div style="font-size:48px">📕✨</div><div style="font-size:16px;font-weight:900;color:#0f766e;margin-top:8px">数学错题本空空如也！</div></div>`; return; }
    arena.innerHTML = `<div style="display:flex;flex-direction:column;gap:10px">
      ${list.map((w, i) => `<div class="word-card" style="cursor:default">
        <div style="font-size:14.5px;font-weight:900;color:var(--purple-dark)">${w.expr}</div>
        <div style="font-size:12.5px;color:#0f766e;font-weight:800;margin-top:6px">✅ 解析：${w.exp}</div>
        <div style="margin-top:8px"><button class="btn btn-sm btn-mint" onclick="Castle.Math.clearWrong(${i})">✅ 已学会，移出错题本</button></div>
      </div>`).join("")}
    </div>`;
  }
  function clearWrong(i) {
    window.Castle.State.mathWrong.splice(i, 1);
    window.Castle.App.addStars(1, "订正了一道数学错题！");
    window.Castle.App.render();
  }

  function renderAi(arena) {
    const st = window.Castle.State, g = window.Castle.App.getGradeObj(st.grade);
    arena.innerHTML = `
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
        <button class="pill purple" onclick="Castle.Math.quickAi('请给我出一道${g.name}的经典大题，先别给答案，一步步引导我！')">🎲 出一道大题</button>
        <button class="pill pink" onclick="Castle.Math.quickAi('总结一下${g.name}数学最容易考的3个重难点！')">📌 重难点总结</button>
        <button class="pill mint" onclick="Castle.State.mathChat=[];Castle.App.render()">🧹 清空</button>
      </div>
      <div id="mChatLog" class="ai-chat-log">
        ${(st.mathChat||[]).length ? st.mathChat.map(m => `<div class="bubble-row ${m.role==='user'?'right':''}">
          <div class="bubble-avatar">${m.role==='user'?'👧':'🧮'}</div>
          <div class="bubble" style="cursor:default;white-space:pre-wrap">${m.content}</div>
        </div>`).join("") : `<div class="bubble-row"><div class="bubble-avatar">🧮</div><div class="bubble" style="cursor:default">你好呀 ${st.nickname}！我是你的苏格拉底式 AI 数学老师，发来不会的题，我会一步步启发你解出来！✨</div></div>`}
      </div>
      <div class="ai-input-row">
        <input id="mAiIn" class="text-input" placeholder="输入不会的数学题..." onkeydown="if(event.key==='Enter')Castle.Math.sendAi()" />
        <button id="mAiBtn" class="btn btn-primary" onclick="Castle.Math.sendAi()">发送</button>
      </div>`;
    const log = document.getElementById("mChatLog"); if (log) log.scrollTop = log.scrollHeight;
  }
  function quickAi(t) { const el = document.getElementById("mAiIn"); if (el) { el.value = t; sendAi(); } }
  async function sendAi() {
    const el = document.getElementById("mAiIn"), txt = el ? el.value.trim() : ""; if (!txt) return;
    const st = window.Castle.State;
    if (!st.apiKey) { window.Castle.App.toast("请先在「我的 → API 设置」填入 DeepSeek Key"); return; }
    el.value = ""; st.mathChat.push({ role: "user", content: txt }); window.Castle.App.render();
    const btn = document.getElementById("mAiBtn"); if (btn) { btn.disabled = true; btn.textContent = "思考中..."; }
    try {
      const reply = await window.Castle.AI.chat([
        { role: "system", content: `你是苏格拉底式中文数学老师（露露老师），辅导中国${window.Castle.App.getGradeObj(st.grade).name}学生${st.nickname}。请用纯中文分步启发讲解，先给思路提示，条理清晰。` },
        ...st.mathChat.slice(-10)
      ]);
      st.mathChat.push({ role: "assistant", content: reply });
      window.Castle.App.addStars(1, "完成一次数学请教！");
      window.Castle.App.render();
    } catch(e) { window.Castle.App.toast("连接 DeepSeek 失败，请检查 Key 或网络"); window.Castle.App.render(); }
  }

  return { render, setSub, stopTimer, genCalc, startBlitz, pickBlitz, ansJudge, flipMem, initBoss, hitBoss, showWpHint, stepWp, checkWp, clearWrong, quickAi, sendAi };
})();
