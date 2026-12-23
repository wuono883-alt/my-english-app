<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AI English Reader</title>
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
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--text); line-height: 1.6; }
    header { background: var(--card); border-bottom: 1px solid var(--border); padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; position: sticky; top: 0; z-index: 10; }
    header h1 { font-size: 1.1rem; margin: 0; color: var(--primary); }
    .btn { border: 1px solid var(--border); background: var(--card); color: var(--text); padding: 6px 12px; border-radius: 8px; font-size: 0.9rem; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; text-decoration: none; }
    .btn-primary { background: var(--primary); color: #fff; border-color: var(--primary); }
    .btn-sm { padding: 4px 8px; font-size: 0.8rem; }
    .container { max-width: 1100px; margin: 16px auto; padding: 0 12px; display: grid; grid-template-columns: 1fr; gap: 16px; }
    @media (min-width: 820px) { .container { grid-template-columns: 1.2fr 0.8fr; } }
    .card { background: var(--card); border-radius: 12px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); border: 1px solid var(--border); }
    .tabs { display: flex; gap: 8px; margin-bottom: 12px; border-bottom: 1px solid var(--border); padding-bottom: 8px; flex-wrap: wrap; }
    .tab.active { background: var(--primary-light); color: var(--primary); border-color: var(--primary); font-weight: 600; }
    .controls { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; background: var(--primary-light); padding: 10px; border-radius: 8px; margin-bottom: 14px; }
    .sentence { margin-bottom: 12px; padding: 6px 8px; border-radius: 6px; transition: background 0.2s; }
    .sentence:hover { background: #f9fafb; }
    .sentence-play { cursor: pointer; color: var(--primary); margin-right: 6px; font-size: 0.9rem; user-select: none; }
    .word { cursor: pointer; padding: 1px 2px; border-radius: 4px; }
    .word:hover { background: #fde68a; }
    .word.highlight { background: #fef08a; font-weight: 600; }
    .word-bar { position: sticky; bottom: 12px; background: #1f2937; color: #fff; padding: 10px 14px; border-radius: 10px; display: none; justify-content: space-between; align-items: center; gap: 8px; margin-top: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); }
    .vocab-item, .grammar-item { border-bottom: 1px solid var(--border); padding: 10px 0; }
    .vocab-item:last-child, .grammar-item:last-child { border-bottom: none; }
    .vocab-header { display: flex; justify-content: space-between; align-items: center; gap: 6px; flex-wrap: wrap; }
    .vocab-word { font-weight: 700; font-size: 1.05rem; color: var(--primary); }
    .tag { background: #f3f4f6; color: var(--muted); font-size: 0.75rem; padding: 2px 6px; border-radius: 4px; }
    input, textarea, select { width: 100%; padding: 8px 10px; border: 1px solid var(--border); border-radius: 8px; font-size: 0.95rem; margin-top: 4px; margin-bottom: 10px; font-family: inherit; }
    .modal { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.45); align-items: center; justify-content: center; padding: 16px; z-index: 50; }
    .modal-content { background: #fff; border-radius: 12px; padding: 20px; max-width: 460px; width: 100%; }
    .translation-box { margin-top: 14px; padding-top: 12px; border-top: 1px dashed var(--border); color: #4b5563; font-size: 0.95rem; }
  </style>
</head>
<body>
  <header>
    <h1 id="appTitle">AI English Reader</h1>
    <div style="display:flex; gap:6px;">
      <button class="btn btn-sm" id="btnOpenAi" onclick="openModal('aiModal')">AI Generate</button>
      <button class="btn btn-sm" id="btnOpenSet" onclick="openModal('settingsModal')">Settings</button>
    </div>
  </header>

  <div class="container">
    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
        <select id="articleSelect" onchange="loadArticle(this.value)" style="margin:0; flex:1;"></select>
        <button class="btn btn-sm" onclick="deleteCurrentArticle()">Del</button>
      </div>

      <div class="controls">
        <button class="btn btn-primary btn-sm" id="btnReadAll" onclick="speakFullArticle()">Read All</button>
        <button class="btn btn-sm" id="btnPause" onclick="togglePause()">Pause</button>
        <button class="btn btn-sm" id="btnStop" onclick="stopSpeech()">Stop</button>
        <label style="font-size:0.85rem; margin-left:auto;">
          Speed:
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
          <span id="usBadge" style="font-size:0.8rem; color:#d1d5db; margin-left:6px;">US</span>
        </div>
        <div style="display:flex; gap:6px;">
          <button class="btn btn-sm" id="btnReplayWord" onclick="speakText(currentSelectedWord)">Listen</button>
          <a id="cambridgeLink" href="#" target="_blank" rel="noopener" class="btn btn-primary btn-sm">Cambridge</a>
          <button class="btn btn-sm" id="btnSaveWord" onclick="saveClickedWord()">Save</button>
        </div>
      </div>

      <div class="translation-box">
        <button class="btn btn-sm" id="btnToggleTrans" onclick="toggleTranslation()">Translation</button>
        <p id="articleTranslation" style="display:none; margin-top:8px;"></p>
      </div>
    </div>

    <div class="card">
      <div class="tabs">
        <button class="btn btn-sm tab active" id="tabVocab" onclick="switchTab('vocab')">Vocab</button>
        <button class="btn btn-sm tab" id="tabGrammar" onclick="switchTab('grammar')">Grammar</button>
        <button class="btn btn-sm tab" id="tabSaved" onclick="switchTab('saved')">Saved</button>
      </div>
      <div id="panelVocab"></div>
      <div id="panelGrammar" style="display:none;"></div>
      <div id="panelSaved" style="display:none;"></div>
    </div>
  </div>

  <div id="aiModal" class="modal">
    <div class="modal-content">
      <h3 id="aiModalTitle" style="margin-top:0;">Gemini AI</h3>
      <select id="aiMode" onchange="toggleAiMode()">
        <option value="generate" id="optGen">Generate by Words</option>
        <option value="analyze" id="optAna">Analyze Article</option>
      </select>
      <div id="generateInputs">
        <input id="targetWords" placeholder="resilient, perspective, adapt" />
        <input id="articleTopic" placeholder="Daily life, psychology story" />
      </div>
      <div id="analyzeInputs" style="display:none;">
        <textarea id="rawArticle" rows="5" placeholder="Paste English text here..."></textarea>
      </div>
      <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:8px;">
        <button class="btn" id="btnCancelAi" onclick="closeModal('aiModal')">Cancel</button>
        <button class="btn btn-primary" id="aiSubmitBtn" onclick="runGemini()">Start</button>
      </div>
    </div>
  </div>

  <div id="settingsModal" class="modal">
    <div class="modal-content">
      <h3 id="setModalTitle" style="margin-top:0;">Settings</h3>
      <input type="password" id="apiKeyInput" placeholder="AIzaSy..." />
      <button class="btn btn-primary" id="btnSaveKey" onclick="saveApiKey()" style="width:100%; justify-content:center; margin-bottom:14px;">Save Key</button>
      <hr style="border:none; border-top:1px solid var(--border); margin:12px 0;" />
      <div style="display:flex; gap:8px;">
        <button class="btn" id="btnExport" style="flex:1; justify-content:center;" onclick="exportData()">Export</button>
        <label class="btn" style="flex:1; justify-content:center; margin:0; cursor:pointer;">
          <span id="lblImport">Import</span>
          <input type="file" accept=".json" onchange="importData(event)" style="display:none;" />
        </label>
      </div>
      <div style="text-align:right; margin-top:14px;">
        <button class="btn" id="btnCloseSet" onclick="closeModal('settingsModal')">Close</button>
      </div>
    </div>
  </div>

  <script>
    const UI = {
      title: "\uD83D\uDCD6 AI \u82F1\u6587\u95B1\u8B80\u8207\u55AE\u5B57\u6587\u6CD5",
      aiBtn: "\u2728 AI \u751F\u6210/\u89E3\u6790",
      setBtn: "\u2699\uFE0F \u8A2D\u5B9A",
      readAll: "\uD83D\uDD0A \u6717\u8B80\u5168\u6587",
      pause: "\u23EF\uFE0F \u66AB\u505C/\u7E7C\u7E8C",
      stop: "\u23F9\uFE0F \u505C\u6B62",
      usBadge: "\u5DF2\u7F8E\u5F0F\u767C\u97F3",
      replay: "\uD83D\uDD0A \u91CD\u807D",
      cambridge: "\uD83D\uDCD8 \u528D\u6A4B\u5B57\u5178",
      saveWord: "\u2795 \u6536\u9304",
      transBtn: "\uD83D\uDC41\uFE0F \u986F\u793A / \u96B1\u85CF\u5168\u7BC7\u4E2D\u6587\u7FFB\u8B6F",
      tabVocab: "\uD83D\uDCCC \u672C\u7BC7\u91CD\u9EDE\u55AE\u5B57",
      tabGrammar: "\uD83E\uDDE9 \u6587\u6CD5\u7D50\u69CB\u89E3\u6790",
      tabSaved: "\u2B50 \u6211\u7684\u751F\u5B57\u672C",
      aiModalTitle: "\u2728 Gemini AI \u751F\u6210\u6216\u89E3\u6790\u6587\u7AE0",
      optGen: "\u8F38\u5165\u76EE\u6A19\u55AE\u5B57\uFF0C\u81EA\u52D5\u751F\u6210\u77ED\u6587\u8207\u89E3\u6790",
