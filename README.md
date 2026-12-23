# my-english-app
AI 互動式英文文章閱讀與單字文法學習網站
<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AI 互動英文閱讀與單字文法學習</title>
  <style>
    :root {
      --bg: #f5f7f6;
      --card: #ffffff;
      --primary: #2e7d6b;
      --primary-light: #e6f2ef;
      --text: #1f2937;
      --muted: #6b7280;
      --border: #e5e7eb;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans TC", sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.6;
    }
    header {
      background: var(--card);
      border-bottom: 1px solid var(--border);
      padding: 12px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      position: sticky;
      top: 0;
      z-index: 10;
    }
    header h1 { font-size: 1.1rem; margin: 0; color: var(--primary); }
    .btn {
      border: 1px solid var(--border);
      background: var(--card);
      color: var(--text);
      padding: 6px 12px;
      border-radius: 8px;
      font-size: 0.9rem;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .btn-primary {
      background: var(--primary);
      color: #fff;
      border-color: var(--primary);
    }
    .btn-sm { padding: 4px 8px; font-size: 0.8rem; }
    .container {
      max-width: 1100px;
      margin: 16px auto;
      padding: 0 12px;
      display: grid;
      grid-template-columns: 1fr;
      gap: 16px;
    }
    @media (min-width: 820px) {
      .container { grid-template-columns: 1.2fr 0.8fr; }
    }
    .card {
      background: var(--card);
      border-radius: 12px;
      padding: 16px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.05);
      border: 1px solid var(--border);
    }
    .tabs {
      display: flex;
      gap: 8px;
      margin-bottom: 12px;
      border-bottom: 1px solid var(--border);
      padding-bottom: 8px;
      flex-wrap: wrap;
    }
    .tab.active {
      background: var(--primary-light);
      color: var(--primary);
      border-color: var(--primary);
      font-weight: 600;
    }
    .controls {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
      background: var(--primary-light);
      padding: 10px;
      border-radius: 8px;
      margin-bottom: 14px;
    }
    .sentence {
      margin-bottom: 12px;
      padding: 6px 8px;
      border-radius: 6px;
      transition: background 0.2s;
    }
    .sentence:hover { background: #f9fafb; }
    .sentence-play {
      cursor: pointer;
      color: var(--primary);
      margin-right: 6px;
      font-size: 0.9rem;
      user-select: none;
    }
    .word {
      cursor: pointer;
      padding: 1px 2px;
      border-radius: 4px;
    }
    .word:hover { background: #fde68a; }
    .word.highlight { background: #fef08a; font-weight: 600; }
    .word-bar {
      position: sticky;
      bottom: 12px;
      background: #1f2937;
      color: #fff;
      padding: 10px 14px;
      border-radius: 10px;
      display: none;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      margin-top: 12px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    }
    .vocab-item, .grammar-item {
      border-bottom: 1px solid var(--border);
      padding: 10px 0;
    }
    .vocab-item:last-child, .grammar-item:last-child { border-bottom: none; }
    .vocab-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .vocab-word { font-weight: 700; font-size: 1.05rem; color: var(--primary); }
    .tag {
      background: #f3f4f6;
      color: var(--muted);
      font-size: 0.75rem;
      padding: 2px 6px;
      border-radius: 4px;
    }
    input, textarea, select {
      width: 100%;
      padding: 8px 10px;
      border: 1px solid var(--border);
      border-radius: 8px;
      font-size: 0.95rem;
      margin-top: 4px;
      margin-bottom: 10px;
      font-family: inherit;
    }
    .modal {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.45);
      align-items: center;
      justify-content: center;
      padding: 16px;
      z-index: 50;
    }
    .modal-content {
      background: #fff;
      border-radius: 12px;
      padding: 20px;
      max-width: 460px;
      width: 100%;
    }
    .translation-box {
      margin-top: 14px;
      padding-top: 12px;
      border-top: 1px dashed var(--border);
      color: #4b5563;
      font-size: 0.95rem;
    }
  </style>
</head>
<body>
  <header>
    <h1>📖 AI 英文閱讀與單字文法</h1>
    <div style="display:flex; gap:6px;">
      <button class="btn btn-sm" onclick="openModal('aiModal')">✨ AI 生成/解析</button>
      <button class="btn btn-sm" onclick="openModal('settingsModal')">⚙️ 設定</button>
    </div>
  </header>

  <div class="container">
    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
        <select id="articleSelect" onchange="loadArticle(this.value)" style="margin:0; flex:1;"></select>
        <button class="btn btn-sm" onclick="deleteCurrentArticle()">🗑️</button>
      </div>

      <div class="controls">
        <button class="btn btn-primary btn-sm" onclick="speakFullArticle()">🔊 朗讀全文</button>
        <button class="btn btn-sm" onclick="togglePause()">⏯️ 暫停/繼續</button>
        <button class="btn btn-sm" onclick="stopSpeech()">⏹️ 停止</button>
        <label style="font-size:0.85rem; margin-left:auto;">
          語速:
          <select id="rateSelect" style="width:auto; margin:0; padding:3px 6px;">
            <option value="0.75">0.75x</option>
            <option value="1" selected>1.0x</option>
            <option value="1.25">1.25x</option>
          </select>
        </label>
      </div>

      <h2 id="articleTitle" style="margin:0 0 12px 0; font-size:1.2rem;"></h2>
      <div id="articleContent"></div>

      <div id="wordBar" class="word-bar">
        <div>
          <strong id="selectedWordText" style="font-size:1.1rem;"></strong>
          <span style="font-size:0.8rem; color:#d1d5db; margin-left:6px;">已美式發音</span>
        </div>
        <div style="display:flex; gap:6px;">
          <button class="btn btn-sm" onclick="speakText(currentSelectedWord)">🔊 重聽</button>
          <a id="cambridgeLink" href="#" target="_blank" rel="noopener" class="btn btn-primary btn-sm" style="text-decoration:none;">📘 劍橋字典</a>
          <button class="btn btn-sm" onclick="saveClickedWord()">➕ 收錄</button>
        </div>
      </div>

      <div class="translation-box">
        <button class="btn btn-sm" onclick="toggleTranslation()">👁️ 顯示 / 隱藏全篇中文翻譯</button>
        <p id="articleTranslation" style="display:none; margin-top:8px;"></p>
      </div>
    </div>

    <div class="card">
      <div class="tabs">
        <button class="btn btn-sm tab active" id="tabVocab" onclick="switchTab('vocab')">📌 本篇重點單字</button>
        <button class="btn btn-sm tab" id="tabGrammar" onclick="switchTab('grammar')">🧩 文法結構解析</button>
        <button class="btn btn-sm tab" id="tabSaved" onclick="switchTab('saved')">⭐ 我的生字本</button>
      </div>

      <div id="panelVocab"></div>
      <div id="panelGrammar" style="display:none;"></div>
      <div id="panelSaved" style="display:none;"></div>
    </div>
  </div>

  <div id="aiModal" class="modal">
    <div class="modal-content">
      <h3 style="margin-top:0;">✨ Gemini AI 生成或解析文章</h3>
      <label>模式選擇</label>
      <select id="aiMode" onchange="toggleAiMode()">
        <option value="generate">輸入目標單字，自動生成短文與解析</option>
        <option value="analyze">貼上現有英文文章，自動抓單字與文法</option>
      </select>

      <div id="generateInputs">
        <label>想背的目標單字（用逗號分隔）</label>
        <input id="targetWords" placeholder="例如：resilient, perspective, adapt" />
        <label>文章主題與難度</label>
        <input id="articleTopic" placeholder="例如：日常生活、心理學小故事（中級難度）" />
      </div>

      <div id="analyzeInputs" style="display:none;">
        <label>貼上英文文章內容</label>
        <textarea id="rawArticle" rows="5" placeholder="請貼上英文段落..."></textarea>
      </div>

      <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:8px;">
        <button class="btn" onclick="closeModal('aiModal')">取消</button>
        <button class="btn btn-primary" id="aiSubmitBtn" onclick="runGemini()">開始生成</button>
      </div>
    </div>
  </div>

  <div id="settingsModal" class="modal">
    <div class="modal-content">
      <h3 style="margin-top:0;">⚙️ 設定與資料備份</h3>
      <label>Google Gemini API Key（僅儲存在你的瀏覽器）</label>
      <input type="password" id="apiKeyInput" placeholder="貼上 AIzaSy 開頭的金鑰" />
      <button class="btn btn-primary" onclick="saveApiKey()" style="width:100%; justify-content:center; margin-bottom:14px;">儲存金鑰</button>

      <hr style="border:none; border-top:1px solid var(--border); margin:12px 0;" />
      <div style="display:flex; gap:8px;">
        <button class="btn" style="flex:1; justify-content:center;" onclick="exportData()">📤 匯出備份</button>
        <label class="btn" style="flex:1; justify-content:center; margin:0; cursor:pointer;">
          📥 匯入備份
          <input type="file" accept=".json" onchange="importData(event)" style="display:none;" />
        </label>
      </div>
      <div style="text-align:right; margin-top:14px;">
        <button class="btn" onclick="closeModal('settingsModal')">關閉</button>
      </div>
    </div>
  </div>

  <script>
    const defaultArticle = {
      id: "demo-1",
      title: "The Power of Micro-Habits",
      content: "Many people believe that transforming their lives requires massive effort. However, building small, consistent habits often leads to remarkable progress over time. When you focus on improving by just one percent each day, the compound effect works in your favor.",

