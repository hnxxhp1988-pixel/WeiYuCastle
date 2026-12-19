window.Castle = window.Castle || {};

window.Castle.App = (function() {
  const DEFAULTS = {
    nickname: "小公主", grade: 3, theme: "castle", accent: "us", sfx: "on",
    ttsEngine: "deepseek", dsVoice: "stella", ttsKey: "", ttsUrl: "https://api.openai.com/v1/audio/speech", ttsModel: "tts-1", ttsVoice: "nova",
    apiKey: "", model: "deepseek-chat", baseUrl: "https://api.deepseek.com/chat/completions",
    stars: 15, totalStarsEarned: 15, mastered: {}, vocab: [],
    customUnits: [], customStories: [], customMathLessons: [], customCnLessons: [],
    readStories: {}, wrongWords: {}, mathWrong: [], cnWrong: [], cnMastered: {}, examHistory: [],
    currentTab: "home", currentUnitId: "g3_u1", hideCn: false,
    speedBest: 0, mathSpeedBest: 0, mathSolved: 0,
    chatHistory: [], mathChat: [], cnChat: [],
    pet: { mood: 88, exp: 20, owned: [], wearing: [], gacha: [], activeSkin: "", activeFurn: [] },
    streak: { count: 1, lastDate: "" },
    daily: { date: "", words: 0, games: 0, stories: 0, chestOpened: false }
  };

  function todayStr() { return new Date().toISOString().slice(0, 10); }
  function getGradeObj(g) { return window.Castle.DataEN.GRADES.find(x => x.id === Number(g)) || window.Castle.DataEN.GRADES[0]; }
  function getAllUnits() { return [...(window.Castle.State.customUnits||[]), ...window.Castle.DataEN.UNITS]; }
  function getVisibleUnits() {
    const all = getAllUnits(), m = all.filter(u => Number(u.grade) === Number(window.Castle.State.grade));
    return m.length ? m : all;
  }
  function getCurrentUnit() {
    const all = getAllUnits();
    return all.find(u => u.id === window.Castle.State.currentUnitId) || getVisibleUnits()[0] || window.Castle.DataEN.UNITS[0];
  }

  function toast(msg) {
    const el = document.getElementById("toast"); if (!el) return;
    el.textContent = msg; el.classList.add("show");
    clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("show"), 2500);
  }

  function save() {
    updateHeader();
    window.Castle.DB.saveState(window.Castle.State);
  }

  function applyTheme() {
    document.body.classList.toggle("theme-academy", window.Castle.State.theme === "academy");
  }

  function updateHeader() {
    const st = window.Castle.State, g = getGradeObj(st.grade);
    const sub = document.getElementById("profileSub"); if (sub) sub.textContent = `${st.nickname} · ${g.name} ${g.title}`;
    const sc = document.getElementById("starCount"); if (sc) sc.textContent = st.stars;
    const sk = document.getElementById("streakCount"); if (sk) sk.textContent = st.streak.count || 1;
    const ac = document.getElementById("accentBtn"); if (ac) ac.textContent = st.accent === "us" ? "🇺🇸 美音" : "🇬🇧 英音";
  }

  function addStars(n, msg, celebrate = false) {
    const st = window.Castle.State;
    st.stars += n; st.totalStarsEarned += n; save();
    window.Castle.Audio.playSfx(celebrate ? "win" : "good");
    if (celebrate) window.Castle.Audio.fireConfetti();
    if (msg) toast(`⭐ +${n} 魔法星！${msg}`);
  }

  function recordWrongWord(w) {
    if (!w || !w.en) return;
    const st = window.Castle.State;
    if (!st.wrongWords[w.en]) st.wrongWords[w.en] = { en: w.en, cn: w.cn, ico: w.ico||"✨", streak: 0, nextReview: todayStr() };
    else { st.wrongWords[w.en].streak = 0; st.wrongWords[w.en].nextReview = todayStr(); }
    save();
  }

  function recordCnWrong(expr, ans, exp) {
    const st = window.Castle.State;
    if (!st.cnWrong) st.cnWrong = [];
    if (!st.cnWrong.some(x => x.expr === expr)) {
      st.cnWrong.unshift({ expr, ans: String(ans), exp: exp || ("正确答案：" + ans) });
      if (st.cnWrong.length > 50) st.cnWrong.pop();
      save();
    }
  }

  function recordMathWrong(expr, ans, exp) {
    const st = window.Castle.State;
    if (!st.mathWrong.some(x => x.expr === expr)) {
      st.mathWrong.unshift({ expr, ans: String(ans), exp: exp || ("正确答案：" + ans) });
      if (st.mathWrong.length > 50) st.mathWrong.pop();
      save();
    }
  }

  function getDueSrsCount() {
    const t = todayStr(), st = window.Castle.State;
    const enDue = Object.values(st.wrongWords || {}).filter(w => !w.nextReview || w.nextReview <= t).length;
    return enDue + (st.mathWrong || []).length + (st.cnWrong || []).length;
  }

  function addToVocab(en, cn, ph) {
    const st = window.Castle.State;
    if (!st.vocab.some(v => v.en === en)) { st.vocab.unshift({ en, cn, ph }); save(); toast(`已收藏：${en}`); }
    else toast(`${en} 已在生词本中`);
  }

  function toggleAccent() {
    const st = window.Castle.State;
    st.accent = st.accent === "us" ? "uk" : "us";
    save(); window.Castle.Audio.playSfx("pop");
    toast(st.accent === "us" ? "🇺🇸 已切换美音" : "🇬🇧 已切换英音");
    window.Castle.Audio.speak(st.accent === "us" ? "American English" : "British English");
  }

  function changeGrade(g) {
    const st = window.Castle.State;
    st.grade = Number(g);
    const vis = getVisibleUnits();
    if (vis.length && !vis.some(u => u.id === st.currentUnitId)) st.currentUnitId = vis[0].id;
    save(); render();
    toast(`已切换至 ${getGradeObj(st.grade).name}`);
  }

  function selectUnit(id) { window.Castle.State.currentUnitId = id; save(); render(); }

  function goTab(tab, sub, extra) {
    window.Castle.English.stopTimers();
    window.Castle.Math.stopTimer();
    window.Castle.Exam.stopTimer();
    window.Castle.State.currentTab = tab;
    document.querySelectorAll(".side-nav-btn, .bnav-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
    save();
    const stage = document.getElementById("stage");
    if (tab === "home") window.Castle.Home.render(stage);
    else if (tab === "chinese") window.Castle.Chinese.render(stage, sub);
    else if (tab === "english") window.Castle.English.render(stage, sub, extra);
    else if (tab === "math") window.Castle.Math.render(stage, sub);
    else if (tab === "exam") window.Castle.Exam.render(stage, sub);
    else if (tab === "profile") window.Castle.Profile.render(stage);
  }

  function render() { goTab(window.Castle.State.currentTab || "home"); }

  function openModal(id) { const el = document.getElementById(id); if (el) el.classList.add("show"); }
  function closeModal(id) { const el = document.getElementById(id); if (el) el.classList.remove("show"); }
  function openAiCourse(subj) {
    const gSel = document.getElementById("aiCourseGrade");
    if (gSel) gSel.innerHTML = window.Castle.DataEN.GRADES.map(g=>`<option value="${g.id}" ${g.id===window.Castle.State.grade?'selected':''}>${g.name}</option>`).join("");
    const sSel = document.getElementById("aiCourseSubject");
    if (sSel && subj) sSel.value = subj;
    openModal("aiCourseModal");
  }

  async function generateAICourse() {
    const subj = document.getElementById("aiCourseSubject").value;
    const topic = document.getElementById("aiCourseTopic").value.trim();
    const gId = Number(document.getElementById("aiCourseGrade").value);
    if (!topic) { toast("请输入主题"); return; }
    if (!window.Castle.State.apiKey) { closeModal("aiCourseModal"); goTab("profile"); toast("请先填入 DeepSeek API Key"); return; }
    const btn = document.getElementById("aiCourseBtn"); btn.disabled = true; btn.textContent = "🪄 正在生成...";
    try {
      if (subj === "chinese") {
        const parsed = await window.Castle.AI.chatJSON(`为中国${getGradeObj(gId).name}学生编写一节部编版语文古诗或文言文/课文精讲，主题“${topic}”。仅返回JSON：{"title":"篇名","author":"朝代·作者","ico":"📜","lines":["句子1","句子2","句子3","句子4"],"notes":"重点注释","trans":"白话译文","tip":"必考赏析与易错字"}`);
        if (!window.Castle.State.customCnLessons) window.Castle.State.customCnLessons = [];
        window.Castle.State.customCnLessons.unshift({ id:"aicn_"+Date.now(), grade:gId, isAI:true, ...parsed });
        window.Castle.State.grade = gId; closeModal("aiCourseModal");
        addStars(5, `语文新课《${parsed.title}》已生成！`, true);
        goTab("chinese", "poems");
      } else if (subj === "math") {
        const parsed = await window.Castle.AI.chatJSON(`为中国${getGradeObj(gId).name}学生编写纯中文数学专题“${topic}”。仅返回JSON：{"title":"专题名","ico":"📐","formula":"公式","tip":"避坑技巧","ex":"例题与分步解"}`);
        window.Castle.State.customMathLessons.unshift({ id:"aim_"+Date.now(), grade:gId, isAI:true, ...parsed });
        window.Castle.State.grade = gId; closeModal("aiCourseModal");
        addStars(5, `数学专题「${parsed.title}」已生成！`, true);
        goTab("math", "lessons");
      } else {
        const parsed = await window.Castle.AI.chatJSON(`Create an English unit for Chinese ${getGradeObj(gId).name} about "${topic}". Return ONLY JSON: {"title":"中文单元名","emoji":"✨","grammar":{"title":"语法","tip":"提示","ex":"Example."},"words":[{"en":"word","ph":"/ph/","cn":"中文","ico":"✨","ex":"Example.","exCn":"中文"}],"dialogue":[{"who":"Lulu","en":"...","cn":"..."},{"who":"Me","en":"...","cn":"..."}]} Include 8 words and 4 dialogue lines.`);
        const u = { id:"aien_"+Date.now(), grade:gId, isAI:true, ...parsed };
        window.Castle.State.customUnits.unshift(u);
        window.Castle.State.grade = gId; window.Castle.State.currentUnitId = u.id;
        closeModal("aiCourseModal");
        addStars(5, `英语单元「${u.title}」已生成！`, true);
        goTab("english", "study");
      }
    } catch(e) { toast("生成失败，请检查 DeepSeek Key 与网络"); }
    finally { btn.disabled = false; btn.textContent = "🪄 立即生成新课程"; }
  }

  async function generateAIStory() {
    const topic = document.getElementById("aiStoryTopic").value.trim();
    if (!topic) { toast("请输入绘本主题"); return; }
    if (!window.Castle.State.apiKey) { closeModal("aiStoryModal"); goTab("profile"); toast("请先填入 DeepSeek API Key"); return; }
    const btn = document.getElementById("aiStoryBtn"); btn.disabled = true; btn.textContent = "✨ 创作中...";
    try {
      const st = window.Castle.State;
      const parsed = await window.Castle.AI.chatJSON(`Write a 6-page children's English picture book for ${st.nickname} (${getGradeObj(st.grade).name}) about "${topic}". Return ONLY JSON: {"title":"中文书名","enTitle":"English Title","cover":"🦄","pages":[{"art":"3 emojis","en":"1-2 simple sentences.","cn":"中文"}],"quiz":{"q":"Question?","opts":["A","B","C"],"ans":0}}`, 0.8);
      const book = { id:"aist_"+Date.now(), grade:st.grade, isAI:true, bg:"linear-gradient(135deg,#ffe4f2,#e6e0ff)", ...parsed };
      st.customStories.unshift(book); save(); closeModal("aiStoryModal");
      addStars(5, `绘本《${book.title}》创作完成！`, true);
      goTab("english", "stories"); window.Castle.English.openStory(book.id);
    } catch(e) { toast("生成失败，请检查 DeepSeek Key"); }
    finally { btn.disabled = false; btn.textContent = "✨ 生成有声绘本"; }
  }

  async function boot() {
    window.Castle.State = await window.Castle.DB.loadState(DEFAULTS);
    const st = window.Castle.State;
    const t = todayStr();
    if (!st.daily || st.daily.date !== t) st.daily = { date: t, words: 0, games: 0, stories: 0, chestOpened: false };
    if (!st.streak) st.streak = { count: 1, lastDate: "" };
    if (st.streak.lastDate !== t) {
      const yest = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      st.streak.count = (st.streak.lastDate === yest) ? (st.streak.count + 1) : 1;
      st.streak.lastDate = t;
    }
    applyTheme();
    updateHeader();
    goTab(st.currentTab || "home");
    setTimeout(() => { const sp = document.getElementById("splash"); if (sp) sp.classList.add("hide"); }, 1200);
  }

  return { boot, todayStr, getGradeObj, getAllUnits, getVisibleUnits, getCurrentUnit, toast, save, applyTheme, addStars, recordWrongWord, recordMathWrong, recordCnWrong, getDueSrsCount, addToVocab, toggleAccent, changeGrade, selectUnit, goTab, render, openModal, closeModal, openAiCourse, generateAICourse, generateAIStory };
})();

window.addEventListener("DOMContentLoaded", () => window.Castle.App.boot());
