window.Castle = window.Castle || {};

window.Castle.AI = (function() {
  async function chat(messages, temperature = 0.7) {
    const st = window.Castle.State;
    if (!st.apiKey || !st.apiKey.trim()) throw new Error("NO_KEY");
    const res = await fetch(st.baseUrl || "https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${st.apiKey.trim()}` },
      body: JSON.stringify({ model: st.model || "deepseek-chat", messages, temperature })
    });
    if (!res.ok) throw new Error("HTTP_" + res.status);
    const data = await res.json();
    return data.choices?.[0]?.message?.content || "";
  }

  function safeParseJSON(raw) {
    let s = String(raw || "").replace(/```json|```/gi, "").trim();
    const firstBrace = s.indexOf("{");
    const lastBrace = s.lastIndexOf("}");
    if (firstBrace >= 0 && lastBrace > firstBrace) s = s.slice(firstBrace, lastBrace + 1);
    return JSON.parse(s);
  }

  async function chatJSON(prompt, temperature = 0.7) {
    const raw = await chat([{ role: "user", content: prompt }], temperature);
    return safeParseJSON(raw);
  }

  return { chat, chatJSON };
})();
