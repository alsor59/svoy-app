import { useState, useEffect, useRef } from "react";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function TypingDots() {
  return (
    <div style={{ display: "flex", gap: 5, alignItems: "center", padding: "4px 0" }}>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ width: 7, height: 7, borderRadius: "50%", background: "#C8A96E", animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite` }} />
      ))}
    </div>
  );
}

export default function App() {
  const [started, setStarted] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [showInput, setShowInput] = useState(false);
  const [done, setDone] = useState(false);
  const chatRef = useRef(null);
  const inputRef = useRef(null);
  const answers = useRef({});
  const step = useRef(0);

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages, thinking]);

  const addBot = (text) => setMessages((p) => [...p, { from: "bot", text, id: Date.now() + Math.random() }]);
  const addUser = (text) => setMessages((p) => [...p, { from: "user", text, id: Date.now() + Math.random() }]);

  const askGiga = async (systemPrompt, userMessage) => {
    const key = process.env.REACT_APP_GIGA_KEY;
    const token = btoa(key);
    const authRes = await fetch("https://ngw.devices.sberbank.ru:9443/api/v2/oauth", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", "Authorization": `Basic ${token}`, "RqUID": crypto.randomUUID() },
      body: "scope=GIGACHAT_API_PERS"
    });
    const { access_token } = await authRes.json();
    const res = await fetch("https://gigachat.devices.sberbank.ru/api/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${access_token}` },
      body: JSON.stringify({ model: "GigaChat", messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userMessage }] })
    });
    const data = await res.json();
    return data.choices[0].message.content;
  };

  const start = async () => {
    setStarted(true);
    await sleep(500);
    addBot("Здравствуйте.\n\nРасскажите мне об одном моменте в вашей жизни — когда вы точно знали, что делаете всё правильно.\n\nЭто может быть что угодно. Большое или маленькое.");
    await sleep(800);
    setShowInput(true);
    inputRef.current?.focus();
  };

  const send = async () => {
    if (!input.trim() || thinking) return;
    const answer = input.trim();
    setInput("");
    setShowInput(false);
    addUser(answer);
    answers.current[step.current] = answer;
    setThinking(true);
    await sleep(1500);
    setThinking(false);

    let reply = "";
    try {
      if (step.current === 0) {
        reply = await askGiga(
          "Ты — «Свой», тёплый собеседник для людей 55+. Короткие фразы, без похвал. Дай живой отклик на момент гордости (2-3 предложения) и задай вопрос: чем больше гордился — результатом или собой? Только русский язык. Без markdown.",
          answer
        );
      } else if (step.current === 1) {
        reply = await askGiga(
          "Ты — «Свой», тёплый собеседник для людей 55+. Короткий отклик (1-2 предложения) и спроси: если бы молодой человек пришёл за советом — в чём смог бы помочь больше всего? Только русский язык. Без markdown.",
          `Первый ответ: "${answers.current[0]}". Второй ответ: "${answer}"`
        );
      } else if (step.current === 2) {
        reply = await askGiga(
          "Ты — «Свой», тёплый собеседник для людей 55+. На основе трёх ответов составь личный портрет (4-6 предложений). Назови 1-2 сильные стороны конкретно. В конце — один шаг который стоит исследовать вместе. Тепло, прямо, без общих слов. Только русский язык. Без markdown.",
          `Ответ 1: "${answers.current[0]}". Ответ 2: "${answers.current[1]}". Ответ 3: "${answer}"`
        );
        setDone(true);
        addBot(reply);
        return;
      }
    } catch {
      reply = step.current === 2
        ? "Вот что я увидел за эти несколько минут.\n\nВы человек с реальным прожитым опытом. Это ваш главный актив — он никуда не делся.\n\nДавайте вместе найдём как его применить сегодня."
        : "Понял вас. Расскажите подробнее?";
    }

    step.current += 1;
    addBot(reply);
    await sleep(400);
    setShowInput(true);
    inputRef.current?.focus();
  };

  const reset = () => { setStarted(false); setMessages([]); setInput(""); setShowInput(false); setDone(false); step.current = 0; answers.current = {}; };

  if (!started) return (
    <div style={{ minHeight: "100vh", background: "#0F0D09", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: "Georgia, serif", padding: 20 }}>
      <style>{`@keyframes bounce { 0%,60%,100%{transform:translateY(0);opacity:.4}30%{transform:translateY(-6px);opacity:1} }`}</style>
      <div style={{ fontSize: 13, letterSpacing: 6, color: "#C8A96E", textTransform: "uppercase", marginBottom: 8, opacity: 0.7 }}>прототип</div>
      <div style={{ fontSize: 36, color: "#C8A96E", letterSpacing: 2, marginBottom: 8 }}>Свой</div>
      <div style={{ fontSize: 13, color: "rgba(200,169,110,0.45)", marginBottom: 40 }}>собеседник с памятью</div>
      <div style={{ textAlign: "center", maxWidth: 320, marginBottom: 40 }}>
        <p style={{ color: "#E8DCC8", fontSize: 17, fontStyle: "italic" }}>Здравствуйте.</p>
        <p style={{ color: "rgba(232,220,200,0.7)", fontSize: 15, lineHeight: 1.8 }}>Я не бот и не помощник.<br />Я собеседник — с памятью и без осуждения.<br /><br />Мне интересно кто вы.</p>
      </div>
      <button onClick={start} style={{ padding: "14px 48px", background: "linear-gradient(135deg,#C8A96E,#A07840)", border: "none", borderRadius: 30, color: "#1A1208", fontSize: 16, fontFamily: "Georgia,serif", cursor: "pointer", fontWeight: "bold" }}>Начнём</button>
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: "#0F0D09", display: "flex", flexDirection: "column", alignItems: "center", fontFamily: "Georgia, serif", padding: "20px 16px" }}>
      <style>{`@keyframes bounce { 0%,60%,100%{transform:translateY(0);opacity:.4}30%{transform:translateY(-6px);opacity:1} } ::-webkit-scrollbar{width:4px} ::-webkit-scrollbar-thumb{background:rgba(200,169,110,0.3);border-radius:2px}`}</style>
      <div style={{ width: "100%", maxWidth: 480, display: "flex", flexDirection: "column", minHeight: "90vh" }}>
        <div style={{ textAlign: "center", padding: "16px 0 24px", color: "#C8A96E", fontSize: 22, letterSpacing: 2 }}>Свой</div>
        <div ref={chatRef} style={{ flex: 1, overflowY: "auto", paddingRight: 4, marginBottom: 16 }}>
          {messages.map((m) => (
            <div key={m.id} style={{ display: "flex", justifyContent: m.from === "bot" ? "flex-start" : "flex-end", marginBottom: 16 }}>
              {m.from === "bot" && <div style={{ width: 34, height: 34, borderRadius: "50%", background: "linear-gradient(135deg,#C8A96E,#8B6914)", display: "flex", alignItems: "center", justifyContent: "center", marginRight: 10, flexShrink: 0, fontSize: 14, color: "#fff" }}>С</div>}
              <div style={{ maxWidth: "72%", padding: "12px 16px", borderRadius: m.from === "bot" ? "4px 16px 16px 16px" : "16px 4px 16px 16px", background: m.from === "bot" ? "rgba(255,255,255,0.06)" : "linear-gradient(135deg,#C8A96E,#A07840)", color: m.from === "bot" ? "#E8DCC8" : "#1A1208", fontSize: 15, lineHeight: 1.65, border: m.from === "bot" ? "1px solid rgba(200,169,110,0.2)" : "none", whiteSpace: "pre-line" }}>{m.text}</div>
            </div>
          ))}
          {thinking && (
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <div style={{ width: 34, height: 34, borderRadius: "50%", background: "linear-gradient(135deg,#C8A96E,#8B6914)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, color: "#fff" }}>С</div>
              <div style={{ padding: "12px 16px", background: "rgba(255,255,255,0.06)", borderRadius: "4px 16px 16px 16px", border: "1px solid rgba(200,169,110,0.2)" }}><TypingDots /></div>
            </div>
          )}
        </div>
        {showInput && (
          <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(200,169,110,0.25)", borderRadius: 16, padding: "12px 16px", display: "flex", gap: 10, alignItems: "flex-end" }}>
            <textarea ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} placeholder="Напишите ваш ответ..." rows={2} style={{ flex: 1, background: "transparent", border: "none", color: "#E8DCC8", fontSize: 15, fontFamily: "Georgia,serif", lineHeight: 1.6, resize: "none", outline: "none" }} />
            <button onClick={send} style={{ width: 38, height: 38, borderRadius: "50%", background: input.trim() ? "linear-gradient(135deg,#C8A96E,#A07840)" : "rgba(200,169,110,0.2)", border: "none", cursor: "pointer" }}>→</button>
          </div>
        )}
        {done && (
          <div style={{ textAlign: "center", marginTop: 24 }}>
            <button onClick={reset} style={{ padding: "12px 36px", background: "transparent", border: "1px solid rgba(200,169,110,0.4)", borderRadius: 24, color: "#C8A96E", fontSize: 14, fontFamily: "Georgia,serif", cursor: "pointer" }}>Начать заново</button>
          </div>
        )}
      </div>
    </div>
  );
}

