window.Castle = window.Castle || {};

window.Castle.Profile = (function() {
  function render(stage) {
    const st = window.Castle.State;
    stage.innerHTML = `
      <div class="card">
        <div class="section-title" style="margin-bottom:12px">⚙️ 成长档案 & 视觉主题</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px">
          <div class="field" style="margin:0"><label>宝贝昵称</label><input id="pNick" class="text-input" style="width:100%" value="${st.nickname}" /></div>
          <div class="field" style="margin:0"><label>当前年级（3~12年级）</label>
            <select id="pGrade" class="grade-select" style="width:100%;height:40px">
              ${window.Castle.DataEN.GRADES.map(g=>`<option value="${g.id}" ${g.id===st.grade?'selected':''}>${g.name} · ${g.title}</option>`).join("")}
            </select>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px">
          <div class="field" style="margin:0"><label>界面视觉风格</label>
            <select id="pTheme" class="grade-select" style="width:100%;height:40px">
              <option value="castle" ${st.theme!=='academy'?'selected':''}>🏰 童话城堡风（小学推荐）</option>
              <option value="academy" ${st.theme==='academy'?'selected':''}>🎓 星光学院风（初高中护眼）</option>
            </select>
          </div>
          <div class="field" style="margin:0"><label>互动音效</label>
            <select id="pSfx" class="grade-select" style="width:100%;height:40px">
              <option value="on" ${st.sfx!=='off'?'selected':''}>🔔 开启卡通音效</option>
              <option value="off" ${st.sfx==='off'?'selected':''}>🔕 静音</option>
            </select>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="section-title" style="margin-bottom:12px">🎙️ DeepSeek AI & 拟人化语音引擎</div>
        <div class="field"><label>DeepSeek API Key（AI外教 / AI数学老师 / AI造课 / 拟人语音通用）</label>
          <input id="pApiKey" type="password" class="text-input" style="width:100%" value="${st.apiKey||''}" placeholder="sk-xxxxxxxxxxxxxxxx" />
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px">
          <div class="field" style="margin:0"><label>发音引擎</label>
            <select id="pTts" class="grade-select" style="width:100%;height:40px">
              <option value="deepseek" ${st.ttsEngine==='deepseek'?'selected':''}>🤖 DeepSeek 拟人语音（推荐）</option>
              <option value="native" ${st.ttsEngine==='native'?'selected':''}>📱 手机原生高清语音（Pixel推荐）</option>
              <option value="free" ${st.ttsEngine==='free'?'selected':''}>🌐 免费在线高清词典</option>
            </select>
          </div>
          <div class="field" style="margin:0"><label>DeepSeek 拟人音色</label>
            <select id="pDsVoice" class="grade-select" style="width:100%;height:40px">
              <option value="stella" ${st.dsVoice!=='tide'?'selected':''}>👩 Stella（温柔女声）</option>
              <option value="tide" ${st.dsVoice==='tide'?'selected':''}>👨 Tide（清朗男声）</option>
            </select>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn btn-primary" onclick="Castle.Profile.save()">💾 保存全部设置</button>
          <button class="btn btn-mint btn-sm" onclick="Castle.Profile.testVoice()">🔊 试听发音</button>
          <button class="btn btn-soft btn-sm" onclick="Castle.Profile.testAI()">🔌 测试DeepSeek</button>
        </div>
      </div>

      <div class="card">
        <div class="section-title" style="margin-bottom:10px">✨ AI 造课与数据备份</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn btn-danger btn-sm" onclick="Castle.App.openAiCourse('chinese')">✨ AI造语文课</button>
          <button class="btn btn-primary btn-sm" onclick="Castle.App.openAiCourse('english')">✨ AI造英语课</button>
          <button class="btn btn-gold btn-sm" onclick="Castle.App.openAiCourse('math')">✨ AI造数学课</button>
          <button class="btn btn-soft btn-sm" onclick="Castle.Profile.exportData()">📤 导出进度备份</button>
          <button class="btn btn-soft btn-sm" onclick="document.getElementById('impF').click()">📥 恢复进度</button>
          <input id="impF" type="file" accept=".json" style="display:none" onchange="Castle.Profile.importData(event)" />
        </div>
      </div>`;
  }

  function save() {
    const st = window.Castle.State;
    st.nickname = document.getElementById("pNick").value.trim() || "小公主";
    st.grade = Number(document.getElementById("pGrade").value);
    st.theme = document.getElementById("pTheme").value;
    st.sfx = document.getElementById("pSfx").value;
    st.apiKey = document.getElementById("pApiKey").value.trim();
    st.ttsEngine = document.getElementById("pTts").value;
    st.dsVoice = document.getElementById("pDsVoice").value;
    window.Castle.App.applyTheme();
    window.Castle.App.save();
    window.Castle.App.render();
    window.Castle.App.toast("✅ 设置已保存！");
  }

  function testVoice() {
    save();
    window.Castle.Audio.speak("Hello little princess! Welcome to our magic castle!");
  }

  async function testAI() {
    save();
    window.Castle.App.toast("正在测试 DeepSeek 连接...");
    try {
      await window.Castle.AI.chat([{ role:"user", content:"Hi" }]);
      window.Castle.App.toast("✅ DeepSeek 连接成功！");
    } catch(e) { window.Castle.App.toast("❌ 连接失败，请检查 API Key"); }
  }

  function exportData() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(window.Castle.State, null, 2)], { type: "application/json" }));
    a.download = "维予城堡_v5_进度备份.json"; a.click();
  }

  function importData(e) {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        window.Castle.State = Object.assign(window.Castle.State, JSON.parse(r.result));
        window.Castle.App.applyTheme(); window.Castle.App.save(); window.Castle.App.render();
        window.Castle.App.toast("✅ 学习进度已恢复！");
      } catch(err) { window.Castle.App.toast("❌ 备份文件无效"); }
    };
    r.readAsText(f);
  }

  return { render, save, testVoice, testAI, exportData, importData };
})();
