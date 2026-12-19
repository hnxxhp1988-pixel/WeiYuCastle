window.Castle = window.Castle || {};

window.Castle.Home = (function() {
  const PRAISES = [
    "You are my best friend!", "Keep going, little princess!",
    "I love learning English and math with you!", "You are so smart and sweet!",
    "Let us win more magic stars today!"
  ];

  function render(stage) {
    const App = window.Castle.App;
    const st = window.Castle.State;
    const EN = window.Castle.DataEN;
    const p = st.pet;
    const lv = Math.floor(p.exp / 40) + 1;
    const expPct = Math.min(100, ((p.exp % 40) / 40) * 100);
    const wearTop = p.wearing.includes("wear_crown") ? "👑" : (p.wearing.includes("wear_bow") ? "🎀" : "");
    const wearSide = p.wearing.includes("wear_wand") ? "🪄" : (p.wearing.includes("wear_glasses") ? "🕶️" : "");
    const wearLeft = p.wearing.includes("wear_wings") ? "🦋" : "";
    const skinObj = EN.GACHA_POOL.find(x => x.id === p.activeSkin);
    const furnIcons = (p.activeFurn || []).map(id => (EN.GACHA_POOL.find(x => x.id === id) || {}).ico || "").join(" ");

    const dueCount = App.getDueSrsCount();
    const q1 = Math.min(5, st.daily.words), q2 = Math.min(2, st.daily.games), q3 = Math.min(1, st.daily.stories);
    const allDone = q1 >= 5 && q2 >= 2 && q3 >= 1;

    stage.innerHTML = `
      ${dueCount > 0 ? `
        <div class="srs-banner">
          <div>
            <div style="font-size:15px;font-weight:900;color:#b85000">🧪 今日艾宾浩斯 3 分钟复习（待封印 ${dueCount} 项）</div>
            <div style="font-size:12px;color:#7c4d00;margin-top:2px">按记忆曲线把快忘的单词和错题封印掉，记忆留存率翻倍！</div>
          </div>
          <button class="btn btn-gold btn-sm" onclick="Castle.App.goTab('english','games','bottle')">🚀 立即封印</button>
        </div>` : ''}

      <div class="pet-room" style="${skinObj ? 'background:' + skinObj.bg : ''}">
        <div class="pet-speech" id="petSpeech">摸摸我的头听英文鼓励，或用魔法星抽扭蛋装扮城堡吧！✨</div>
        <div class="pet-stage" id="petStage" onclick="Castle.Home.patPet()">
          <div class="pet-avatar-wrap"><img src="logo.png" alt="露露" onerror="this.outerHTML='<div style=&quot;font-size:70px;line-height:122px&quot;>🐰</div>'" /></div>
          ${wearTop ? `<div class="pet-acc top">${wearTop}</div>` : ''}
          ${wearSide ? `<div class="pet-acc side">${wearSide}</div>` : ''}
          ${wearLeft ? `<div class="pet-acc left">${wearLeft}</div>` : ''}
        </div>
        <div style="font-size:16px;font-weight:900;color:var(--purple-dark);margin-top:6px">
          ${skinObj ? skinObj.ico + ' ' + skinObj.name : '魔法兔露露'} · 亲密度 Lv.${lv}
        </div>
        ${furnIcons ? `<div style="font-size:26px;margin-top:6px;letter-spacing:6px" title="城堡已摆放家具">${furnIcons}</div>` : ''}
        <div style="max-width:300px;margin:8px auto 0">
          <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:800;color:var(--purple-dark);margin-bottom:4px">
            <span>💖 心情 ${p.mood}%</span><span>✨ 成长 ${p.exp % 40}/40</span>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${expPct}%"></div></div>
        </div>
      </div>

      <div class="card">
        <div class="section-header">
          <div class="section-title">🗓️ 今日魔法任务 · 连续打卡 🔥 ${st.streak.count} 天</div>
          <button class="btn btn-sm ${allDone && !st.daily.chestOpened ? 'btn-gold' : 'btn-soft'}" onclick="Castle.Home.openChest()">
            ${st.daily.chestOpened ? '✅ 宝箱已领' : (allDone ? '🎁 领宝箱 (+10⭐)' : '🔒 完成任务开宝箱')}
          </button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center">
          <div style="background:var(--card-soft);padding:10px;border-radius:14px;cursor:pointer" onclick="Castle.App.goTab('english','study')">
            <div style="font-size:12px;color:var(--muted)">掌握新词</div>
            <div style="font-size:17px;font-weight:900;color:var(--pink-dark);margin-top:2px">${q1} / 5</div>
          </div>
          <div style="background:var(--card-soft);padding:10px;border-radius:14px;cursor:pointer" onclick="Castle.App.goTab('math','blitz')">
            <div style="font-size:12px;color:var(--muted)">通关游戏</div>
            <div style="font-size:17px;font-weight:900;color:var(--purple-dark);margin-top:2px">${q2} / 2</div>
          </div>
          <div style="background:var(--card-soft);padding:10px;border-radius:14px;cursor:pointer" onclick="Castle.App.goTab('english','stories')">
            <div style="font-size:12px;color:var(--muted)">读完绘本</div>
            <div style="font-size:17px;font-weight:900;color:#0f766e;margin-top:2px">${q3} / 1</div>
          </div>
        </div>
      </div>

      <div class="gacha-box">
        <div style="font-size:17px;font-weight:900;color:#c83276">🎁 魔法盲盒扭蛋机（已集齐 ${(p.gacha||[]).length}/${EN.GACHA_POOL.length}）</div>
        <div style="font-size:12px;color:#6d47b8;margin:4px 0 10px">抽取 SSR 稀有露露皮肤 & 梦幻城堡家具，重复返还 ⭐4！</div>
        <button class="btn btn-primary" onclick="Castle.Home.pullGacha()">🎰 抽一次扭蛋（⭐ 10 魔法星）</button>
        ${(p.gacha||[]).length ? `<div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-top:10px">
          ${(p.gacha||[]).map(id => {
            const it = EN.GACHA_POOL.find(x => x.id === id); if (!it) return "";
            const act = p.activeSkin === id || (p.activeFurn||[]).includes(id);
            return `<button class="btn btn-sm ${act?'btn-mint':'btn-soft'}" onclick="Castle.Home.toggleGacha('${id}')">${it.ico} ${it.name}</button>`;
          }).join("")}
        </div>` : ''}
      </div>

      <div class="card">
        <div class="section-header"><div class="section-title">🛍️ 零食与换装商店</div><span class="pill">可用 ⭐ ${st.stars}</span></div>
        <div class="shop-grid">
          ${EN.PET_ITEMS.map(it => {
            const owned = p.owned.includes(it.id), wearing = p.wearing.includes(it.id);
            return `<div class="shop-item">
              <div style="font-size:32px">${it.ico}</div>
              <div style="font-size:12.5px;font-weight:800;margin:4px 0">${it.name}</div>
              ${it.type === 'food'
                ? `<button class="btn btn-sm btn-primary" style="width:100%" onclick="Castle.Home.buyItem('${it.id}')">喂食 ⭐${it.cost}</button>`
                : (owned
                  ? `<button class="btn btn-sm ${wearing?'btn-mint':'btn-soft'}" style="width:100%" onclick="Castle.Home.toggleWear('${it.id}')">${wearing?'✅ 已佩戴':'👗 戴上'}</button>`
                  : `<button class="btn btn-sm btn-gold" style="width:100%" onclick="Castle.Home.buyItem('${it.id}')">兑换 ⭐${it.cost}</button>`)}
            </div>`;
          }).join("")}
        </div>
      </div>`;
  }

  function patPet() {
    const st = window.Castle.State;
    const el = document.getElementById("petStage");
    if (el) {
      el.classList.remove("joy"); void el.offsetWidth; el.classList.add("joy");
      const h = document.createElement("div"); h.className = "floating-heart"; h.textContent = "💖";
      h.style.left = "50%"; h.style.top = "8px"; el.appendChild(h); setTimeout(() => h.remove(), 900);
    }
    window.Castle.Audio.playSfx("pet");
    const line = PRAISES[Math.floor(Math.random() * PRAISES.length)];
    const sp = document.getElementById("petSpeech"); if (sp) sp.textContent = "🔊 " + line;
    window.Castle.Audio.speak(line);
    st.pet.mood = Math.min(100, st.pet.mood + 2);
    st.pet.exp += 2;
    window.Castle.App.save();
  }

  function pullGacha() {
    const st = window.Castle.State, pool = window.Castle.DataEN.GACHA_POOL;
    if (st.stars < 10) { window.Castle.Audio.playSfx("wrong"); window.Castle.App.toast("扭蛋需要 10 颗魔法星，快去学英语或算数学赚星星吧！"); return; }
    st.stars -= 10;
    const item = pool[Math.floor(Math.random() * pool.length)];
    if (!st.pet.gacha) st.pet.gacha = [];
    if (!st.pet.gacha.includes(item.id)) {
      st.pet.gacha.push(item.id);
      if (item.type === "skin") st.pet.activeSkin = item.id;
      else { if (!st.pet.activeFurn) st.pet.activeFurn = []; st.pet.activeFurn.push(item.id); }
      st.pet.exp += 20;
      window.Castle.Audio.playSfx("win"); window.Castle.Audio.fireConfetti();
      window.Castle.App.toast(`🎊 抽中 ${item.rarity}「${item.ico} ${item.name}」！已自动装扮！`);
    } else {
      st.stars += 4;
      window.Castle.Audio.playSfx("good");
      window.Castle.App.toast(`抽中重复「${item.name}」，返还 ⭐4 魔法星！`);
    }
    window.Castle.App.save(); window.Castle.App.render();
  }

  function toggleGacha(id) {
    const st = window.Castle.State, it = window.Castle.DataEN.GACHA_POOL.find(x => x.id === id);
    if (!it) return;
    if (it.type === "skin") st.pet.activeSkin = (st.pet.activeSkin === id) ? "" : id;
    else {
      if (!st.pet.activeFurn) st.pet.activeFurn = [];
      const i = st.pet.activeFurn.indexOf(id);
      if (i >= 0) st.pet.activeFurn.splice(i, 1); else st.pet.activeFurn.push(id);
    }
    window.Castle.Audio.playSfx("pop"); window.Castle.App.save(); window.Castle.App.render();
  }

  function buyItem(id) {
    const st = window.Castle.State, it = window.Castle.DataEN.PET_ITEMS.find(x => x.id === id);
    if (!it) return;
    if (st.stars < it.cost) { window.Castle.Audio.playSfx("wrong"); window.Castle.App.toast(`还差 ${it.cost - st.stars} 颗魔法星哦！`); return; }
    st.stars -= it.cost;
    if (it.type === "food") { st.pet.mood = Math.min(100, st.pet.mood + it.mood); st.pet.exp += 12; }
    else { st.pet.owned.push(it.id); st.pet.wearing.push(it.id); st.pet.exp += 15; }
    window.Castle.Audio.playSfx("win"); window.Castle.Audio.fireConfetti();
    window.Castle.App.save(); window.Castle.App.render();
    setTimeout(() => { window.Castle.Audio.speak(it.say); }, 150);
  }

  function toggleWear(id) {
    const st = window.Castle.State, idx = st.pet.wearing.indexOf(id);
    if (idx >= 0) st.pet.wearing.splice(idx, 1); else st.pet.wearing.push(id);
    window.Castle.Audio.playSfx("pop"); window.Castle.App.save(); window.Castle.App.render();
  }

  function openChest() {
    const st = window.Castle.State;
    if (st.daily.chestOpened) { window.Castle.App.toast("今日宝箱已领过啦！"); return; }
    if (st.daily.words < 5 || st.daily.games < 2 || st.daily.stories < 1) { window.Castle.App.toast("还差一点就完成今日任务啦，加油！"); return; }
    st.daily.chestOpened = true; st.pet.exp += 20;
    window.Castle.App.addStars(10, "开启今日魔法宝箱，奖励 10 颗魔法星！", true);
    window.Castle.App.render();
  }

  return { render, patPet, pullGacha, toggleGacha, buyItem, toggleWear, openChest };
})();
