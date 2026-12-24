const defaultArticle = {
  id: "demo-1",
  title: "The Power of Micro-Habits",
  sentences: [
    { en: "Many people believe that transforming their lives requires massive effort.", zh: "許多人認為改變生活需要付出巨大的努力。" },
    { en: "However, building small, consistent habits often leads to remarkable progress over time.", zh: "然而，建立微小且持續的習慣，隨著時間推移往往能帶來顯著的進步。" },
    { en: "When you focus on improving by just one percent each day, the compound effect works in your favor.", zh: "當你專注於每天只進步百分之一時，複利效應就會對你產生有利的影響。" }
  ],
  vocab: [
    { word: "transform", pos: "v.", phonetic: "/trænsˈfɔːrm/", meaning: "徹底改變、轉變" },
    { word: "consistent", pos: "adj.", phonetic: "/kənˈsɪs.tənt/", meaning: "持續的、一致的" },
    { word: "remarkable", pos: "adj.", phonetic: "/rɪˈmɑːr.kə.bəl/", meaning: "非凡的、顯著的" },
    { word: "compound", pos: "adj./n.", phonetic: "/ˈkɑːm.paʊnd/", meaning: "複合的；複利" }
  ],
  grammar: [
    { sentence: "Many people believe that transforming their lives requires massive effort.", explanation: "【動名詞當主詞】transforming their lives 是動名詞片語當作主詞，視為單數，因此後面的動詞 requires 必須加上 s。" },
    { sentence: "When you focus on improving by just one percent each day, the compound effect works in your favor.", explanation: "【介系詞後接 V-ing】focus on 後接動作需用動名詞 improving；in one's favor 意思是「對某人有利」。" }
  ]
};

let articles = JSON.parse(localStorage.getItem("en_articles")) || [defaultArticle];
articles = articles.map(a => (a.id === "demo-1" && !Array.isArray(a.sentences)) ? defaultArticle : a);
let savedWords = JSON.parse(localStorage.getItem("en_saved_words")) || [];
let currentIndex = 0;
let currentSelectedWord = "";
let showTranslation = true;

function getArticleSentences(art) {
  if (Array.isArray(art.sentences) && art.sentences.length > 0) {
    return art.sentences;
  }
  const raw = art.content || "";
  const enParts = (raw.match(/[^.!?]+[.!?]+["']?|[^.!?]+$/g) || [raw]).map(s => s.trim()).filter(Boolean);
  const zhRaw = art.translation || "";
  const zhParts = zhRaw ? (zhRaw.match(/[^。！？]+[。！？]+|[^。！？]+$/g) || [zhRaw]).map(s => s.trim()).filter(Boolean) : [];
  return enParts.map((en, idx) => ({
    en,
    zh: zhParts[idx] || ""
  }));
}

function getSupabaseConfig() {
  const url = (localStorage.getItem("supabase_url") || "").trim().replace(/\/+$/, "");
  const key = (localStorage.getItem("supabase_key") || "").trim();
  return (url && key) ? { url, key } : null;
}

async function supabaseFetch(path, options = {}) {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;
  const headers = {
    "apikey": cfg.key,
    "Authorization": "Bearer " + cfg.key,
    "Content-Type": "application/json",
    ...(options.headers || {})
  };
  const res = await fetch(`${cfg.url}/rest/v1/${path}`, { ...options, headers });
  if (!res.ok) throw new Error(`Supabase HTTP ${res.status}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

async function syncFromSupabase() {
  if (!getSupabaseConfig()) return;
  try {
    const [remoteArticles, remoteWords] = await Promise.all([
      supabaseFetch("english_articles?select=*&order=created_at.desc"),
      supabaseFetch("english_saved_words?select=*&order=created_at.desc")
    ]);
    if (Array.isArray(remoteArticles) && remoteArticles.length > 0) {
      articles = remoteArticles;
      currentIndex = 0;
    }
    if (Array.isArray(remoteWords)) {
      savedWords = remoteWords;
    }
    saveStorage();
    renderSelect();
    loadArticle(0);
  } catch (err) {
    console.warn("Supabase 同步載入失敗:", err);
  }
}

function saveStorage() {
  localStorage.setItem("en_articles", JSON.stringify(articles));
  localStorage.setItem("en_saved_words", JSON.stringify(savedWords));
}

function getUSVoice() {
  const voices = window.speechSynthesis.getVoices();
  return voices.find(v => v.lang === "en-US" && (v.name.includes("Natural") || v.name.includes("Samantha") || v.name.includes("Google")))
    || voices.find(v => v.lang === "en-US")
    || voices.find(v => v.lang.startsWith("en"));
}

let speechSentences = [];
let speechIndex = 0;
let isSpeechPaused = false;
let isSpeechPlaying = false;

function speakNextSentence() {
  if (!isSpeechPlaying || isSpeechPaused) return;
  if (speechIndex >= speechSentences.length) {
    isSpeechPlaying = false;
    isSpeechPaused = false;
    speechIndex = 0;
    return;
  }
  const utter = new SpeechSynthesisUtterance(speechSentences[speechIndex]);
  utter.lang = "en-US";
  const voice = getUSVoice();
  if (voice) utter.voice = voice;
  utter.rate = parseFloat(document.getElementById("rateSelect").value) || 1.0;
  utter.onend = () => {
    if (isSpeechPlaying && !isSpeechPaused) {
      speechIndex++;
      speakNextSentence();
    }
  };
  utter.onerror = () => {
    isSpeechPlaying = false;
    isSpeechPaused = false;
  };
  window.speechSynthesis.speak(utter);
}

function speakText(text) {
  if (!text) return;
  stopSpeech();
  const matches = text.match(/[^.!?]+[.!?]+["']?|[^.!?]+$/g) || [text];
  speechSentences = matches.map(s => s.trim()).filter(Boolean);
  if (speechSentences.length === 0) return;
  speechIndex = 0;
  isSpeechPlaying = true;
  isSpeechPaused = false;
  speakNextSentence();
}

function speakFullArticle() {
  const text = getArticleSentences(articles[currentIndex]).map(s => s.en).join(" ");
  speakText(text);
}
function togglePause() {
  if (!isSpeechPlaying && !isSpeechPaused) return;
  if (isSpeechPaused) {
    isSpeechPaused = false;
    speakNextSentence();
  } else {
    isSpeechPaused = true;
    window.speechSynthesis.cancel();
  }
}
function stopSpeech() {
  isSpeechPlaying = false;
  isSpeechPaused = false;
  speechIndex = 0;
  speechSentences = [];
  window.speechSynthesis.cancel();
}
function cleanWord(raw) { return raw.replace(/[^a-zA-Z-]/g, "").toLowerCase(); }

function getCambridgeUrl(word) {
  const h = "https://dictionary.cambridge.org/zht/";
  return h + encodeURIComponent("詞典") + "/" + encodeURIComponent("英語-漢語-繁體") + "/" + encodeURIComponent(cleanWord(word));
}

function renderSelect() {
  const sel = document.getElementById("articleSelect");
  sel.innerHTML = articles.map((a, idx) => `<option value="${idx}">${a.title}</option>`).join("");
  sel.value = currentIndex;
}

function loadArticle(idx) {
  currentIndex = Number(idx);
  const art = articles[currentIndex];
  document.getElementById("articleTitle").textContent = art.title;
  const sentences = getArticleSentences(art);
  const hasInlineZh = sentences.some(s => s.zh);
  const transEl = document.getElementById("articleTranslation");
  transEl.textContent = (!hasInlineZh && art.translation) ? art.translation : "";
  transEl.style.display = (showTranslation && transEl.textContent) ? "block" : "none";
  document.getElementById("wordBar").style.display = "none";

  const container = document.getElementById("articleContent");
  container.innerHTML = "";

  sentences.forEach(item => {
    const div = document.createElement("div");
    div.className = "sentence";
    const playBtn = document.createElement("span");
    playBtn.className = "sentence-play";
    playBtn.textContent = "🔊";
    playBtn.onclick = () => speakText(item.en);
    div.appendChild(playBtn);

    item.en.trim().split(/\s+/).forEach(token => {
      const span = document.createElement("span");
      span.className = "word";
      span.textContent = token + " ";
      span.onclick = () => handleWordClick(token, span);
      div.appendChild(span);
    });

    if (item.zh) {
      const zhDiv = document.createElement("div");
      zhDiv.className = "sentence-zh";
      zhDiv.textContent = item.zh;
      zhDiv.style.display = showTranslation ? "block" : "none";
      div.appendChild(zhDiv);
    }
    container.appendChild(div);
  });
  renderPanels();
}

function toggleTranslation() {
  showTranslation = !showTranslation;
  document.querySelectorAll(".sentence-zh").forEach(el => {
    el.style.display = showTranslation ? "block" : "none";
  });
  const transEl = document.getElementById("articleTranslation");
  if (transEl && transEl.textContent) {
    transEl.style.display = showTranslation ? "block" : "none";
  }
}
function handleWordClick(token, el) {
  const clean = cleanWord(token);
  if (!clean) return;
  document.querySelectorAll(".word.highlight").forEach(w => w.classList.remove("highlight"));
  el.classList.add("highlight");
  currentSelectedWord = clean;
  speakText(clean);
  document.getElementById("selectedWordText").textContent = clean;
  document.getElementById("cambridgeLink").href = getCambridgeUrl(clean);
  document.getElementById("wordBar").style.display = "flex";
}

function saveClickedWord() {
  if (!currentSelectedWord) return;
  if (!savedWords.some(w => w.word.toLowerCase() === currentSelectedWord)) {
    const item = { word: currentSelectedWord, pos: "", phonetic: "", meaning: "（點擊劍橋字典查看詳解）" };
    savedWords.unshift(item);
    saveStorage();
    renderPanels();
    supabaseFetch("english_saved_words", {
      method: "POST",
      headers: { "Prefer": "return=minimal" },
      body: JSON.stringify(item)
    }).catch(err => console.warn("Supabase 新增生字失敗:", err));
  }
  alert("已加入生字本：" + currentSelectedWord);
}

function addToSaved(idx) {
  const item = articles[currentIndex].vocab[idx];
  if (!savedWords.some(w => w.word.toLowerCase() === item.word.toLowerCase())) {
    savedWords.unshift(item);
    saveStorage();
    renderPanels();
    supabaseFetch("english_saved_words", {
      method: "POST",
      headers: { "Prefer": "return=minimal" },
      body: JSON.stringify({ word: item.word, pos: item.pos || "", phonetic: item.phonetic || "", meaning: item.meaning || "" })
    }).catch(err => console.warn("Supabase 新增生字失敗:", err));
  }
  alert("已收錄：" + item.word);
}

function removeSaved(idx) {
  const [removed] = savedWords.splice(idx, 1);
  saveStorage();
  renderPanels();
  if (removed && removed.word) {
    supabaseFetch(`english_saved_words?word=eq.${encodeURIComponent(removed.word)}`, {
      method: "DELETE"
    }).catch(err => console.warn("Supabase 刪除生字失敗:", err));
  }
}

function renderPanels() {
  const art = articles[currentIndex];
  document.getElementById("panelVocab").innerHTML = (art.vocab || []).map((v, i) => `
    <div class="vocab-item">
      <div class="vocab-header">
        <div><span class="vocab-word">${v.word}</span> <span class="tag">${v.pos || ""}</span> <span style="color:var(--muted);font-size:0.85rem;">${v.phonetic || ""}</span></div>
        <div style="display:flex;gap:4px;">
          <button class="btn btn-sm" onclick="speakText('${v.word.replace(/'/g, "\\'")}')">🔊</button>
          <a href="${getCambridgeUrl(v.word)}" target="_blank" rel="noopener" class="btn btn-sm">📘 劍橋</a>
          <button class="btn btn-sm" onclick="addToSaved(${i})">⭐</button>
        </div>
      </div>
      <div style="margin-top:4px;font-size:0.95rem;">${v.meaning}</div>
    </div>`).join("") || "<p>尚無重點單字</p>";

  document.getElementById("panelGrammar").innerHTML = (art.grammar || []).map(g => `
    <div class="grammar-item">
      <div style="font-weight:600;color:var(--primary);margin-bottom:4px;">
        <span style="cursor:pointer;" onclick="speakText('${g.sentence.replace(/'/g, "\\'")}')">🔊</span> ${g.sentence}
      </div>
      <div style="font-size:0.92rem;color:#374151;">${g.explanation}</div>
    </div>`).join("") || "<p>尚無文法解析</p>";

  document.getElementById("panelSaved").innerHTML = savedWords.map((v, i) => `
    <div class="vocab-item">
      <div class="vocab-header">
        <div><span class="vocab-word">${v.word}</span> <span class="tag">${v.pos || ""}</span></div>
        <div style="display:flex;gap:4px;">
          <button class="btn btn-sm" onclick="speakText('${v.word.replace(/'/g, "\\'")}')">🔊</button>
          <a href="${getCambridgeUrl(v.word)}" target="_blank" rel="noopener" class="btn btn-sm">📘 劍橋</a>
          <button class="btn btn-sm" onclick="removeSaved(${i})">✖</button>
        </div>
      </div>
      <div style="margin-top:4px;font-size:0.9rem;color:var(--muted);">${v.meaning}</div>
    </div>`).join("") || "<p>尚未收藏生字</p>";
}

function switchTab(tab) {
  ["vocab", "grammar", "saved"].forEach(t => {
    const cap = t.charAt(0).toUpperCase() + t.slice(1);
    document.getElementById("panel" + cap).style.display = (t === tab) ? "block" : "none";
    document.getElementById("tab" + cap).classList.toggle("active", t === tab);
  });
}

function toggleTranslation() {
  const el = document.getElementById("articleTranslation");
  el.style.display = el.style.display === "none" ? "block" : "none";
}

function openModal(id) {
  if (id === "settingsModal") {
    document.getElementById("apiKeyInput").value = localStorage.getItem("gemini_api_key") || "";
    document.getElementById("supabaseUrlInput").value = localStorage.getItem("supabase_url") || "";
    document.getElementById("supabaseKeyInput").value = localStorage.getItem("supabase_key") || "";
  }
  document.getElementById(id).style.display = "flex";
}
function closeModal(id) { document.getElementById(id).style.display = "none"; }

function saveApiKey() {
  localStorage.setItem("gemini_api_key", document.getElementById("apiKeyInput").value.trim());
  localStorage.setItem("supabase_url", document.getElementById("supabaseUrlInput").value.trim());
  localStorage.setItem("supabase_key", document.getElementById("supabaseKeyInput").value.trim());
  alert("設定已儲存！");
  closeModal("settingsModal");
  syncFromSupabase();
}

function toggleAiMode() {
  const mode = document.getElementById("aiMode").value;
  document.getElementById("generateInputs").style.display = mode === "generate" ? "block" : "none";
  document.getElementById("analyzeInputs").style.display = mode === "analyze" ? "block" : "none";
}

async function runGemini() {
  const apiKey = localStorage.getItem("gemini_api_key");
  if (!apiKey) { alert("請先點擊右上角「設定」輸入 Gemini API Key！"); return; }
  const mode = document.getElementById("aiMode").value;
  const btn = document.getElementById("aiSubmitBtn");
  btn.disabled = true; btn.textContent = "處理中...";

  let prompt = "";
  if (mode === "generate") {
    const words = document.getElementById("targetWords").value.trim();
    const topic = document.getElementById("articleTopic").value.trim() || "日常生活";
    prompt = `請用美式英文寫一篇約 150-180 字的短文，主題為「${topic}」，融入目標單字：${words}。嚴格只回傳純 JSON（無 markdown 標記）：{"title":"英文標題","sentences":[{"en":"英文句子","zh":"對應繁體中文翻譯"}],"vocab":[{"word":"單字","pos":"詞性","phonetic":"音標","meaning":"繁體中文解釋"}],"grammar":[{"sentence":"重點句子","explanation":"繁體中文文法白話解析"}]}`;
  } else {
    const raw = document.getElementById("rawArticle").value.trim();
    if (!raw) { alert("請貼上英文文章"); btn.disabled = false; btn.textContent = "開始生成"; return; }
    prompt = `分析以下英文文章，將文章拆分為逐句中英對照 sentences 陣列，並挑出 5-8 個重點單字與 2-3 個核心文法句型。嚴格只回傳純 JSON（無 markdown 標記）：{"title":"英文標題","sentences":[{"en":"英文句子","zh":"對應繁體中文翻譯"}],"vocab":[{"word":"單字","pos":"詞性","phonetic":"音標","meaning":"繁體中文解釋"}],"grammar":[{"sentence":"重點句子","explanation":"繁體中文文法白話解析"}]}。文章內容：${JSON.stringify(raw)}`;
  }

  try {
    const base = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=";
    const res = await fetch(base + encodeURIComponent(apiKey), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error.message);
    let text = data.candidates[0].content.parts[0].text.trim().replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    const parsed = JSON.parse(text);
    parsed.id = "art-" + Date.now();
    articles.unshift(parsed);
    currentIndex = 0;
    saveStorage(); renderSelect(); loadArticle(0); closeModal("aiModal");
    supabaseFetch("english_articles", {
      method: "POST",
      headers: { "Prefer": "return=minimal" },
      body: JSON.stringify({
        id: parsed.id,
        title: parsed.title,
        sentences: parsed.sentences,
        vocab: parsed.vocab || [],
        grammar: parsed.grammar || []
      })
    }).catch(err => console.warn("Supabase 新增文章失敗:", err));
  } catch (err) {
    alert("生成失敗：" + err.message);
  } finally {
    btn.disabled = false; btn.textContent = "開始生成";
  }
}

function deleteCurrentArticle() {
  if (articles.length <= 1) { alert("至少需保留一篇範例文章！"); return; }
  if (!confirm("確定刪除此文章？")) return;
  const [removed] = articles.splice(currentIndex, 1);
  currentIndex = 0;
  saveStorage(); renderSelect(); loadArticle(0);
  if (removed && removed.id) {
    supabaseFetch(`english_articles?id=eq.${encodeURIComponent(removed.id)}`, {
      method: "DELETE"
    }).catch(err => console.warn("Supabase 刪除文章失敗:", err));
  }
}

function exportData() {
  const blob = new Blob([JSON.stringify({ articles, savedWords }, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "english-learning-backup.json";
  a.click();
}

function importData(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const obj = JSON.parse(reader.result);
      if (obj.articles) articles = obj.articles;
      if (obj.savedWords) savedWords = obj.savedWords;
      saveStorage(); renderSelect(); loadArticle(0);
      alert("匯入成功！"); closeModal("settingsModal");
    } catch { alert("檔案格式錯誤"); }
  };
  reader.readAsText(file);
}

window.speechSynthesis.onvoiceschanged = () => getUSVoice();
renderSelect();
loadArticle(0);
syncFromSupabase();

