(() => {
  const STORAGE_KEYS = {
    QUESTIONS: "eng_app_questions_pool_v1",
    REVIEW: "eng_app_review_pool_v1",
    READING_HISTORY: "eng_app_reading_history_v1",
    RECORDS_HISTORY: "eng_app_records_history_v1",
    RECORDS_BOOKMARK: "eng_app_records_bookmark_v1",
    VOCAB: "eng_app_vocab_db_v3",
    SETTINGS: "eng_app_settings_v1"
  };

  // --- 状態管理 ---
  let state = {
    questionsPool: {},
    reviewPool: [],       // { id, category, question, passage, options, answer, explanation, wrongAt, nextReviewAt, correctStreak }
    readingHistory: [],   // 最新30問の { subtheme, questionSnippet }
    recordsHistory: [],   // 過去100問
    recordsBookmark: [],  // 別枠100問（AI解説・質問付き）
    vocabDb: [],
    settings: { reviewDays: 2, apiKey: "" },
    currentQuiz: null,
    currentReviewQuiz: null
  };

  function loadState() {
    const q = localStorage.getItem(STORAGE_KEYS.QUESTIONS);
    const savedQ = q ? JSON.parse(q) : {};
    state.questionsPool = {};
    window.QUESTION_CATEGORIES.forEach(c => {
      const cur = Array.isArray(savedQ[c.id]) ? savedQ[c.id] : [];
      const init = (window.INITIAL_QUESTIONS_POOL && window.INITIAL_QUESTIONS_POOL[c.id]) || [];
      const maxCap = c.id === "reading" ? 20 : 100;
      if (cur.length === 0 && init.length > 0) {
        state.questionsPool[c.id] = JSON.parse(JSON.stringify(init)).slice(0, maxCap);
      } else {
        state.questionsPool[c.id] = cur.slice(0, maxCap);
      }
    });

    state.reviewPool = JSON.parse(localStorage.getItem(STORAGE_KEYS.REVIEW) || "[]");
    state.readingHistory = JSON.parse(localStorage.getItem(STORAGE_KEYS.READING_HISTORY) || "[]");
    state.recordsHistory = JSON.parse(localStorage.getItem(STORAGE_KEYS.RECORDS_HISTORY) || "[]");
    state.recordsBookmark = JSON.parse(localStorage.getItem(STORAGE_KEYS.RECORDS_BOOKMARK) || "[]");

    const v = localStorage.getItem(STORAGE_KEYS.VOCAB);
    const savedVocab = v ? JSON.parse(v) : [];
    const existingIds = new Set(savedVocab.map(x => x.id));
    const mergedVocab = [...savedVocab];
    (window.INITIAL_VOCAB_DB || []).forEach(item => {
      if (!existingIds.has(item.id)) mergedVocab.push(item);
    });
    state.vocabDb = mergedVocab;

    const s = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (s) state.settings = { ...state.settings, ...JSON.parse(s) };
  }

  function saveAll() {
    localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(state.questionsPool));
    localStorage.setItem(STORAGE_KEYS.REVIEW, JSON.stringify(state.reviewPool));
    localStorage.setItem(STORAGE_KEYS.READING_HISTORY, JSON.stringify(state.readingHistory));
    localStorage.setItem(STORAGE_KEYS.RECORDS_HISTORY, JSON.stringify(state.recordsHistory));
    localStorage.setItem(STORAGE_KEYS.RECORDS_BOOKMARK, JSON.stringify(state.recordsBookmark));
    localStorage.setItem(STORAGE_KEYS.VOCAB, JSON.stringify(state.vocabDb));
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(state.settings));
  }

  // --- 音声読み上げ ---
  function speakText(text) {
    if (!("speechSynthesis" in window)) {
      alert("このブラウザは音声読み上げに対応していません。");
      return;
    }
    window.speechSynthesis.cancel();
    const uttr = new SpeechSynthesisUtterance(text);
    uttr.lang = "en-US";
    uttr.rate = 0.95;
    window.speechSynthesis.speak(uttr);
  }

  // --- タブ切り替え ---
  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.tab).classList.add("active");
      renderAll();
    });
  });

  // --- Gemini API 呼び出し（最新公式SDK @google/genai を使用して AQ. 形式に対応） ---
  let genAiSdkPromise = null;
  async function getGenAiClass() {
    if (!genAiSdkPromise) {
      genAiSdkPromise = import("https://esm.sh/@google/genai").then(m => m.GoogleGenAI);
    }
    return genAiSdkPromise;
  }

  function getApiKeys() {
    return (state.settings.apiKey || "")
      .split(/[\n,]+/)
      .map(s => s.trim())
      .filter(Boolean);
  }

  async function callGemini(prompt) {
    const keys = getApiKeys();
    if (keys.length === 0) {
      throw new Error("Gemini APIキーが未設定です。「設定・ファイル」タブから入力してください。");
    }
    const GoogleGenAI = await getGenAiClass();
    const models = ["gemini-3.5-flash-lite"];
    let lastErr = null;

    for (let kIdx = 0; kIdx < keys.length; kIdx++) {
      const ai = new GoogleGenAI({ apiKey: keys[kIdx], apiVersion: "v1beta" });
      for (const model of models) {
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const response = await ai.models.generateContent({ model, contents: prompt });
            return response.text || "";
          } catch (e) {
            lastErr = e;
            const msg = String(e.message || e);
            if (msg.includes("503") && attempt === 0) {
              await new Promise(r => setTimeout(r, 1200));
              continue;
            }
            break; // 429/401/403/503等は次のAPIキーへローテーション
          }
        }
      }
    }
    throw lastErr;
  }

  // --- 画面遷移（ホーム → 選択画面 → テスト実行別画面） ---
  function showQuizView(viewName) {
    ["view-quiz-home", "view-quiz-select", "view-quiz-run"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = "none";
    });
    const target = document.getElementById(`view-quiz-${viewName}`);
    if (target) target.style.display = "block";
  }

  function updateFormatCheckboxes() {
    const cat = document.getElementById("sel-test-category")?.value || "";
    const isWord = cat.startsWith("word_");
    const isGram = cat.startsWith("gram_") || cat.startsWith("unit_");
    document.querySelectorAll(".ct-format").forEach(cb => {
      const val = cb.value;
      let allowed = true;
      if (isWord) allowed = ["en_to_ja", "ja_to_en", "fill_blank"].includes(val);
      else if (isGram) allowed = ["fill_blank", "composition"].includes(val);
      cb.disabled = !allowed;
      if (!allowed) cb.checked = false;
      else if (cb.parentElement) cb.parentElement.style.opacity = "1";
      if (!allowed && cb.parentElement) cb.parentElement.style.opacity = "0.45";
    });
  }

  document.getElementById("sel-test-category")?.addEventListener("change", updateFormatCheckboxes);
  document.getElementById("btn-go-select")?.addEventListener("click", () => {
    updateFormatCheckboxes();
    showQuizView("select");
  });
  document.getElementById("btn-back-home")?.addEventListener("click", () => showQuizView("home"));
  document.getElementById("btn-quit-quiz")?.addEventListener("click", () => showQuizView("select"));

  // --- バックグラウンドAI自動補充（名詞はAI不使用、長文は最大20問・5問以下で優先） ---
  let bgRunning = false;
  async function runBackgroundRefill() {
    if (bgRunning || !state.settings.apiKey.trim()) return;
    const statusEl = document.getElementById("bg-ai-status");

    // 長文は最大20・5問以下で最優先、その他（名詞以外）は10問以下で補充
    const readingCount = (state.questionsPool.reading || []).length;
    let targetId = null;
    let addCount = 0;

    if (readingCount <= 5 && readingCount < 20) {
      targetId = "reading";
      addCount = Math.min(5, 20 - readingCount);
    } else {
      const lowCat = window.QUESTION_CATEGORIES
        .filter(c => c.id !== "noun" && c.id !== "reading") // 名詞はAI不使用
        .map(c => ({ id: c.id, count: (state.questionsPool[c.id] || []).length }))
        .filter(c => c.count <= 10)
        .sort((a, b) => a.count - b.count)[0];
      if (lowCat) {
        targetId = lowCat.id;
        addCount = Math.min(10, 100 - lowCat.count);
      }
    }

    if (!targetId) {
      if (statusEl) statusEl.textContent = "バックグラウンドAI: ストック十分";
      return;
    }

    bgRunning = true;
    if (statusEl) statusEl.textContent = `バックグラウンドAI: ${targetId} を補充中...`;
    try {
      const prompt = `英語学習用の4択問題をJSON配列で${addCount}問作成してください。カテゴリ:${targetId}。形式:[{"question":"問題文","options":["A","B","C","D"],"answer":"正解","explanation":"解説"${targetId==="reading"?',"subtheme":"細分化テーマ","passage":"英文"':""}}]`;
      const raw = await callGemini(prompt);
      const m = raw.match(/\[[\s\S]*\]/);
      if (m) {
        const qs = JSON.parse(m[0]);
        qs.forEach((g, i) => state.questionsPool[targetId].push({ id: `bg_${targetId}_${Date.now()}_${i}`, ...g }));
        saveAll();
      }
      if (statusEl) statusEl.textContent = `バックグラウンドAI: ${targetId} を補充完了`;
    } catch (e) {
      if (statusEl) statusEl.textContent = `バックグラウンドAI: 停止 (${e.message.slice(0, 28)}...)`;
    } finally {
      bgRunning = false;
    }
  }

  function renderCategories() {
    document.getElementById("reading-history-count").textContent =
      `長文重複防止履歴: ${state.readingHistory.length} / 30問`;

    const subHistEl = document.getElementById("subtheme-history-list");
    if (subHistEl) {
      if (state.readingHistory.length === 0) {
        subHistEl.innerHTML = `<span class="muted">まだ長文履歴はありません。</span>`;
      } else {
        subHistEl.innerHTML = state.readingHistory.map((h, i) => `
          <span class="badge" style="margin:2px; display:inline-flex; align-items:center; gap:4px;">
            ${h.subtheme}
            <button style="border:none;background:none;cursor:pointer;padding:0;color:inherit;font-weight:700;" onclick="window.__delReadingHist(${i})">×</button>
          </span>
        `).join("");
      }
    }
    renderStats();
    runBackgroundRefill();
  }

  window.__delReadingHist = (idx) => {
    state.readingHistory.splice(idx, 1);
    saveAll();
    renderCategories();
  };

  function renderStats() {
    const todayStr = new Date().toISOString().slice(0, 10);
    const todayCount = state.recordsHistory.filter(r => (r.createdAt || "").startsWith(todayStr)).length;
    const total = state.recordsHistory.length;
    const correct = state.recordsHistory.filter(r => r.isCorrect).length;
    const acc = total > 0 ? Math.round((correct / total) * 100) : "-";

    // 連続学習日数の算出
    const daysSet = new Set(state.recordsHistory.map(r => (r.createdAt || "").slice(0, 10)).filter(Boolean));
    let streak = 0;
    let d = new Date();
    while (daysSet.has(d.toISOString().slice(0, 10))) {
      streak++;
      d.setDate(d.getDate() - 1);
    }

    const sStreak = document.getElementById("stat-streak");
    const sToday = document.getElementById("stat-today");
    const sAcc = document.getElementById("stat-total-acc");
    if (sStreak) sStreak.textContent = `連続学習: ${streak}日`;
    if (sToday) sToday.textContent = `今日の学習: ${todayCount}問`;
    if (sAcc) sAcc.textContent = `直近100問 正答率: ${acc}%`;

    const barsEl = document.getElementById("stat-category-bars");
    if (barsEl) {
      barsEl.innerHTML = window.QUESTION_CATEGORIES.map(c => {
        const items = state.recordsHistory.filter(r => r.category === c.id);
        if (items.length === 0) return "";
        const cAcc = Math.round((items.filter(r => r.isCorrect).length / items.length) * 100);
        return `
          <div class="progress-row" style="margin:0;">
            <div class="progress-label"><span>${c.label}</span><span>${cAcc}% (${items.length}問)</span></div>
            <div class="progress-track"><div class="progress-fill" style="width:${cAcc}%"></div></div>
          </div>
        `;
      }).join("") || `<span class="muted">問題を解くとカテゴリ別の正答率が表示されます。</span>`;
    }
  }

  function startQuiz(catId) {
    const pool = state.questionsPool[catId] || [];
    if (pool.length === 0) {
      alert("このカテゴリの問題ストックが0問です。「AIで優先補充」を押して問題を作成してください。");
      return;
    }
    // 1問取り出して即座にストックから消去（使った問題は消す仕様）
    const q = pool.shift();

    // 長文の場合は最新30問履歴に記録
    if (catId === "reading") {
      state.readingHistory.unshift({
        subtheme: q.subtheme || "一般",
        snippet: (q.passage || q.question).slice(0, 60)
      });
      if (state.readingHistory.length > 30) state.readingHistory.length = 30;
    }
    saveAll();
    renderCategories();

    state.currentQuiz = { catId, item: q, answered: false };
    const catObj = window.QUESTION_CATEGORIES.find(c => c.id === catId);
    document.getElementById("quiz-cat-badge").textContent =
      catObj.label + (q.subtheme ? `｜${q.subtheme}` : "");

    const passageEl = document.getElementById("quiz-passage");
    if (q.passage) {
      passageEl.style.display = "block";
      passageEl.textContent = q.passage;
    } else {
      passageEl.style.display = "none";
    }

    document.getElementById("quiz-question").textContent = q.question;
    const optsEl = document.getElementById("quiz-options");
    optsEl.innerHTML = "";
    q.options.forEach(opt => {
      const btn = document.createElement("button");
      btn.className = "option-btn";
      btn.textContent = opt;
      btn.addEventListener("click", () => handleQuizAnswer(opt, btn));
      optsEl.appendChild(btn);
    });

    document.getElementById("quiz-feedback").style.display = "none";
    document.getElementById("quiz-next-row").style.display = "none";
    document.getElementById("quiz-area").style.display = "block";
    document.getElementById("quiz-area").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function handleQuizAnswer(selected, btnEl) {
    if (!state.currentQuiz || state.currentQuiz.answered) return;
    state.currentQuiz.answered = true;
    const { catId, item } = state.currentQuiz;
    const isCorrect = selected === item.answer;

    document.querySelectorAll("#quiz-options .option-btn").forEach(b => {
      b.disabled = true;
      if (b.textContent === item.answer) b.classList.add("correct");
      else if (b === btnEl && !isCorrect) b.classList.add("wrong");
    });

    const fb = document.getElementById("quiz-feedback");
    fb.style.display = "block";
    fb.innerHTML = `<strong>${isCorrect ? "正解！" : "不正解…"}</strong><br>${item.explanation || ""}`;
    document.getElementById("quiz-next-row").style.display = "flex";
    sessionResults.push({ question: item.question, answer: item.answer, isCorrect });

    // 過去100問の記録用に追加
    state.recordsHistory.unshift({
      id: "rec_" + Date.now(),
      category: catId,
      passage: item.passage || "",
      question: item.question,
      options: item.options,
      userAnswer: selected,
      answer: item.answer,
      isCorrect,
      explanation: item.explanation || "",
      createdAt: new Date().toISOString()
    });
    if (state.recordsHistory.length > 100) state.recordsHistory.length = 100;

    // 間違えた場合は別枠（復習プール）へ登録
    if (!isCorrect) {
      const waitMs = (Number(state.settings.reviewDays) || 2) * 24 * 60 * 60 * 1000;
      state.reviewPool.push({
        id: "rev_" + Date.now(),
        category: catId,
        passage: item.passage || "",
        question: item.question,
        options: item.options,
        answer: item.answer,
        explanation: item.explanation || "",
        wrongAt: Date.now(),
        nextReviewAt: Date.now() + waitMs,
        correctStreak: 0
      });
    }
    saveAll();
    updateDueBadge();
  }

  document.getElementById("btn-next-question").addEventListener("click", () => {
    if (state.currentQuiz?.isCustom) showCustomQuestion();
    else if (state.currentQuiz) startQuiz(state.currentQuiz.catId);
  });

  document.getElementById("btn-speak-quiz").addEventListener("click", () => {
    if (!state.currentQuiz) return;
    const q = state.currentQuiz.item;
    speakText(q.speakOnStart || ((q.passage ? q.passage + " " : "") + q.question));
  });

  document.getElementById("btn-save-bookmark").addEventListener("click", () => {
    if (!state.currentQuiz) return;
    if (state.recordsBookmark.length >= 100) {
      alert("別枠登録は最大100問までです。記録用タブから不要なものを削除してください。");
      return;
    }
    const { catId, item } = state.currentQuiz;
    state.recordsBookmark.unshift({
      id: "bm_" + Date.now(),
      category: catId,
      passage: item.passage || "",
      question: item.question,
      options: item.options,
      answer: item.answer,
      explanation: item.explanation || "",
      aiDetail: "",
      qaHistory: []
    });
    saveAll();
    alert("別枠100問に保存しました！「記録用・AI解説」タブで確認・質問できます。");
  });

  // --- 複合テスト・種類＆形式カスタム出題 ---
  let customQueue = [];
  let sessionResults = [];

  function showSummaryScreen() {
    document.getElementById("quiz-area").style.display = "none";
    const sumBox = document.getElementById("quiz-summary-box");
    sumBox.style.display = "block";
    const total = sessionResults.length;
    const ok = sessionResults.filter(r => r.isCorrect).length;
    const pct = total > 0 ? Math.round((ok / total) * 100) : 0;
    document.getElementById("quiz-summary-score").textContent = `${total}問中 ${ok}問正解（正答率 ${pct}%）`;
    const wrongs = sessionResults.filter(r => !r.isCorrect);
    document.getElementById("quiz-summary-wrongs").innerHTML = wrongs.length === 0
      ? `<p class="muted">全問正解です！素晴らしい！</p>`
      : `<div style="font-weight:700; margin-bottom:6px;">間違えた問題（自動復習リストへ登録済み）:</div>` +
        wrongs.map(w => `<div class="record-item"><strong>${w.question}</strong><div class="muted mt-2">正解: ${w.answer}</div></div>`).join("");
  }

  document.getElementById("btn-summary-retry")?.addEventListener("click", () => {
    document.getElementById("quiz-summary-box").style.display = "none";
    document.getElementById("quiz-area").style.display = "block";
    showQuizView("select");
  });
  document.getElementById("btn-summary-home")?.addEventListener("click", () => {
    document.getElementById("quiz-summary-box").style.display = "none";
    document.getElementById("quiz-area").style.display = "block";
    showQuizView("home");
  });

  function buildCustomQuestions(types, formats) {
    const list = [];
    const pickRandom = (arr, n) => [...arr].sort(() => Math.random() - 0.5).slice(0, n);

    if (types.includes("noun_col")) {
      const pool = state.vocabDb.filter(v => v.pos === "noun" || v.pos === "collocation");
      const picked = pickRandom(pool, 4);
      picked.forEach((item, i) => {
        const useEnToJa = formats.includes("en_to_ja") && (!formats.includes("ja_to_en") || i % 2 === 0);
        const distractors = pickRandom(pool.filter(x => x.id !== item.id), 3);
        if (useEnToJa) {
          list.push({
            catId: item.pos,
            label: "名詞(連語含む)｜和訳",
            question: `次の英語の意味を選びなさい：\n「${item.word}」`,
            options: pickRandom([item.meaning, ...distractors.map(d => d.meaning)], 4),
            answer: item.meaning,
            explanation: `${item.word} = ${item.meaning}`
          });
        } else {
          list.push({
            catId: item.pos,
            label: "名詞(連語含む)｜英訳",
            question: `次の日本語に合う英語を選びなさい：\n「${item.meaning}」`,
            options: pickRandom([item.word, ...distractors.map(d => d.word)], 4),
            answer: item.word,
            explanation: `${item.meaning} = ${item.word}`
          });
        }
      });
    }

    if (types.includes("grammar")) {
      const gCats = ["grammar_pronoun", "grammar_preposition", "grammar_conjunction", "grammar_auxiliary", "grammar_interjection", "grammar_article", "grammar_combo"];
      const gramFormats = formats.filter(f => f === "fill_blank" || f === "composition");
      const activeGram = gramFormats.length ? gramFormats : ["fill_blank"];
      const allGramSeeds = gCats.flatMap(gc => (state.questionsPool[gc] || []).map(q => ({ catId: gc, ...q })));
      const shuffledGram = pickRandom(allGramSeeds, 10);

      if (activeGram.includes("fill_blank")) {
        shuffledGram.forEach(q => {
          list.push({
            catId: q.catId,
            label: "文法｜穴埋め",
            isInput: true,
            inputPlaceholder: "空欄に入る英語を入力...",
            question: q.question,
            answer: q.answer,
            explanation: q.explanation
          });
        });
      }
      if (activeGram.includes("composition")) {
        const compSeeds = [
          ["環境を守るために、私たちはプラスチックの使用を減らすべきだ。", "We should reduce the use of plastic to protect the environment.", "不定詞の副詞的用法（to protect...）と助動詞 should を使います。"],
          ["彼女は毎日1時間英語を勉強します。", "She studies English for an hour every day.", "三人称単数現在の studies と、母音で始まる hour の前の an に注意します。"],
          ["昨日、雨が降っていたけれども、私たちは公園へ行った。", "Although it was raining yesterday, we went to the park.", "譲歩の接続詞 Although と過去進行形を使います。"],
          ["この本は読む価値がある。", "This book is worth reading.", "be worth -ing で「〜する価値がある」を表します。"]
        ];
        pickRandom(compSeeds, 4).forEach(([ja, en, exp]) => {
          list.push({
            catId: "grammar_combo",
            label: "文法｜英作文（記述）",
            isInput: true,
            inputPlaceholder: "英文を入力...",
            question: `次の日本文を英語に直しなさい（英作文）：\n「${ja}」`,
            answer: en,
            explanation: exp
          });
        });
      }
    }

    if (types.includes("reading")) {
      const rPool = state.questionsPool.reading || [];
      if (rPool.length > 0) {
        list.push({ catId: "reading", label: `長文｜${rPool[0].subtheme || "読解"}`, ...rPool[0] });
      }
    }

    if (types.includes("listening")) {
      const vPool = state.vocabDb;
      const item = vPool[Math.floor(Math.random() * vPool.length)];
      list.push({
        catId: "listening",
        label: "リスニング｜音声聞き取り",
        isInput: true,
        speakOnStart: item.word,
        question: "🔊 再生された英語を聞いて、スペルを入力してください。",
        answer: item.word,
        explanation: `正解: ${item.word}（${item.meaning}）`
      });
    }

    return list.sort(() => Math.random() - 0.5).slice(0, 10);
  }

  function showCustomQuestion() {
    if (customQueue.length === 0) {
      showSummaryScreen();
      return;
    }
    const q = customQueue.shift();
    state.currentQuiz = { catId: q.catId, item: q, answered: false, isCustom: true };
    document.getElementById("quiz-cat-badge").textContent = `${q.label}（残り ${customQueue.length + 1}問）`;

    const passageEl = document.getElementById("quiz-passage");
    if (q.passage) { passageEl.style.display = "block"; passageEl.textContent = q.passage; }
    else { passageEl.style.display = "none"; }

    document.getElementById("quiz-question").textContent = q.question;
    const optsEl = document.getElementById("quiz-options");
    optsEl.innerHTML = "";

    if (q.isInput) {
      if (q.speakOnStart) {
        const replayBtn = document.createElement("button");
        replayBtn.className = "btn btn-latte mb-2";
        replayBtn.style.marginBottom = "10px";
        replayBtn.textContent = "🔊 もう一度聞く（読み直し）";
        replayBtn.addEventListener("click", () => speakText(q.speakOnStart));
        optsEl.appendChild(replayBtn);
      }
      const inp = document.createElement("input");
      inp.type = "text";
      inp.placeholder = q.inputPlaceholder || "解答を入力してください...";
      const btn = document.createElement("button");
      btn.className = "btn btn-primary mt-2";
      btn.textContent = "解答を確認する";
      btn.addEventListener("click", () => {
        if (state.currentQuiz.answered) return;
        state.currentQuiz.answered = true;
        const userVal = inp.value.trim();
        const isOk = userVal.toLowerCase() === q.answer.toLowerCase();
        sessionResults.push({ question: q.question, answer: q.answer, isCorrect: isOk });

        // 過去100問の記録＆間違い復習プールへ保存
        state.recordsHistory.unshift({
          id: "rec_" + Date.now(),
          category: q.catId || "custom",
          passage: q.passage || "",
          question: q.question,
          options: q.options || [],
          userAnswer: userVal || "(未入力)",
          answer: q.answer,
          isCorrect: isOk,
          explanation: q.explanation || "",
          createdAt: new Date().toISOString()
        });
        if (state.recordsHistory.length > 100) state.recordsHistory.length = 100;
        if (!isOk) {
          const waitMs = (Number(state.settings.reviewDays) || 2) * 24 * 60 * 60 * 1000;
          state.reviewPool.push({
            id: "rev_" + Date.now(),
            category: q.catId || "custom",
            passage: q.passage || "",
            question: q.question,
            options: q.options || [],
            answer: q.answer,
            explanation: q.explanation || "",
            wrongAt: Date.now(),
            nextReviewAt: Date.now() + waitMs,
            correctStreak: 0
          });
        }
        saveAll();
        updateDueBadge();

        const fb = document.getElementById("quiz-feedback");
        fb.style.display = "block";
        fb.innerHTML = `<strong>${isOk ? "正解！" : "解答例を確認してください"}</strong><br>正解: <strong>${q.answer}</strong><br>${q.explanation || ""}`;
        document.getElementById("quiz-next-row").style.display = "flex";
      });
      optsEl.appendChild(inp);
      optsEl.appendChild(btn);
      if (q.speakOnStart) speakText(q.speakOnStart);
    } else {
      q.options.forEach(opt => {
        const btn = document.createElement("button");
        btn.className = "option-btn";
        btn.textContent = opt;
        btn.addEventListener("click", () => handleQuizAnswer(opt, btn));
        optsEl.appendChild(btn);
      });
    }

    document.getElementById("quiz-feedback").style.display = "none";
    document.getElementById("quiz-next-row").style.display = "none";
    document.getElementById("quiz-area").style.display = "block";
    document.getElementById("quiz-area").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  document.getElementById("btn-start-selected-test")?.addEventListener("click", () => {
    const cat = document.getElementById("sel-test-category").value;
    const count = Math.max(1, Math.min(50, Number(document.getElementById("sel-question-count").value) || 10));
    const formats = [...document.querySelectorAll(".ct-format:checked")].map(el => el.value);
    if (formats.length === 0) return alert("出題形式を1つ以上選んでください。");

    sessionResults = [];
    document.getElementById("quiz-summary-box").style.display = "none";
    document.getElementById("quiz-area").style.display = "block";

    const posMap = {
      word_noun: ["noun"], word_verb: ["verb"], word_adj: ["adjective"],
      word_adv: ["adverb"], word_prep: ["preposition"], word_col: ["collocation"],
      word_combo: ["noun", "verb", "adjective", "adverb", "preposition", "collocation"]
    };

    customQueue = [];
    const pickRandom = (arr, n) => [...arr].sort(() => Math.random() - 0.5).slice(0, n);

    if (posMap[cat]) {
      const pool = state.vocabDb.filter(v => posMap[cat].includes(v.pos));
      const wordFormats = formats.filter(f => ["en_to_ja", "ja_to_en", "fill_blank"].includes(f));
      const activeFormats = wordFormats.length ? wordFormats : ["en_to_ja"];
      const maskWord = (w) => {
        if (w.length <= 2) return w[0] + "_";
        const chars = w.split("");
        return chars.map((ch, idx) => (idx === 0 || idx === w.length - 1 || ch === " ") ? ch : (idx % 2 === 1 ? "_" : ch)).join("");
      };
      for (let i = 0; i < count && pool.length > 0; i++) {
        const item = pool[Math.floor(Math.random() * pool.length)];
        const fmt = activeFormats[i % activeFormats.length];
        if (fmt === "en_to_ja") {
          customQueue.push({
            catId: item.pos,
            label: `単語｜和訳（記述）`,
            isInput: true,
            inputPlaceholder: "日本語の意味を入力...",
            question: `次の英語を和訳しなさい：\n「${item.word}」`,
            answer: item.meaning,
            explanation: `${item.word} = ${item.meaning}${item.forms ? "（" + item.forms + "）" : ""}`
          });
        } else if (fmt === "ja_to_en") {
          customQueue.push({
            catId: item.pos,
            label: `単語｜英訳（記述）`,
            isInput: true,
            inputPlaceholder: "英単語を入力...",
            question: `次の日本語を英訳しなさい：\n「${item.meaning}」`,
            answer: item.word,
            explanation: `${item.meaning} = ${item.word}${item.forms ? "（" + item.forms + "）" : ""}`
          });
        } else {
          customQueue.push({
            catId: item.pos,
            label: `単語｜穴埋め`,
            isInput: true,
            inputPlaceholder: "完全な英単語を入力...",
            question: `空欄を埋めて英単語を完成させなさい：\n「${item.meaning}」 → ${maskWord(item.word)}`,
            answer: item.word,
            explanation: `正解: ${item.word}（${item.meaning}）`
          });
        }
      }
    } else if (cat === "weakness") {
      const weakPool = [...state.reviewPool, ...state.recordsHistory.filter(r => !r.isCorrect)];
      pickRandom(weakPool, count).forEach(w => customQueue.push({ catId: w.category || "weakness", label: "弱点テスト", ...w }));
    } else {
      const types = cat === "reading" ? ["reading"]
        : cat === "listening" ? ["listening"]
        : (cat.startsWith("gram_") || cat.startsWith("unit_")) ? ["grammar"]
        : ["noun_col", "grammar", "reading", "listening"];
      while (customQueue.length < count) {
        const batch = buildCustomQuestions(types, formats);
        if (batch.length === 0) break;
        customQueue.push(...batch);
      }
      customQueue = customQueue.slice(0, count);
    }

    if (customQueue.length === 0) return alert("条件に合う問題がまだありません（弱点テストの場合は先に問題を解いてください）。");
    showQuizView("run");
    showCustomQuestion();
  });

  document.getElementById("btn-start-custom-test")?.addEventListener("click", () => {
    const types = [...document.querySelectorAll(".ct-type:checked")].map(el => el.value);
    const formats = [...document.querySelectorAll(".ct-format:checked")].map(el => el.value);
    if (types.length === 0) return alert("テストの種類を1つ以上選んでください。");
    if (formats.length === 0 && (types.includes("noun_col") || types.includes("grammar"))) {
      return alert("出題形式を1つ以上選んでください。");
    }
    customQueue = buildCustomQuestions(types, formats);
    if (customQueue.length === 0) return alert("条件に合う問題が見つかりませんでした。");
    showCustomQuestion();
  });

  // --- リスニング＆ディクテーションモード ---
  let currentDictation = null;

  function pickDictationItem() {
    const pool = state.vocabDb;
    currentDictation = pool[Math.floor(Math.random() * pool.length)];
    document.getElementById("dictation-input").value = "";
    document.getElementById("dictation-feedback").style.display = "none";
    document.getElementById("dictation-area").style.display = "block";
    speakText(currentDictation.word);
  }

  document.getElementById("btn-start-dictation")?.addEventListener("click", pickDictationItem);
  document.getElementById("btn-dictation-play")?.addEventListener("click", () => {
    if (currentDictation) speakText(currentDictation.word);
  });
  document.getElementById("btn-dictation-next")?.addEventListener("click", pickDictationItem);
  document.getElementById("btn-dictation-close")?.addEventListener("click", () => {
    document.getElementById("dictation-area").style.display = "none";
  });

  document.getElementById("btn-dictation-check")?.addEventListener("click", () => {
    if (!currentDictation) return;
    const ans = document.getElementById("dictation-input").value.trim().toLowerCase();
    const target = currentDictation.word.toLowerCase();
    const ok = ans === target;
    const fb = document.getElementById("dictation-feedback");
    fb.style.display = "block";
    fb.innerHTML = `<strong>${ok ? "正解！" : "不正解…"}</strong><br>正解: <strong>${currentDictation.word}</strong>（${currentDictation.meaning}）`;
  });

  // --- AI弱点分析＆カスタム克服テスト作成 ---
  document.getElementById("btn-ai-weakness")?.addEventListener("click", async () => {
    const wrongs = state.recordsHistory.filter(r => !r.isCorrect).slice(0, 20);
    const revSample = state.reviewPool.slice(0, 10);
    if (wrongs.length === 0 && revSample.length === 0) {
      alert("まだ間違いデータがありません。問題を解いてから弱点分析を実行してください。");
      return;
    }
    const btn = document.getElementById("btn-ai-weakness");
    btn.disabled = true;
    btn.textContent = "分析＆テスト作成中...";
    try {
      const summary = [...wrongs, ...revSample].map(x => `[${x.category}] ${x.question} (正解:${x.answer})`).join("\n");
      const prompt = `以下の学習者の間違い履歴を分析し、1) 日本語での簡潔な弱点分析レポート、2) 弱点を克服するための4択問題5問のJSON配列、を作成してください。
履歴:\n${summary}\n
出力形式:
【弱点分析】
(ここに分析)
【克服テストJSON】
[{"question":"問題文","options":["選択肢1","選択肢2","選択肢3","選択肢4"],"answer":"正解文字列","explanation":"解説"}]`;

      const raw = await callGemini(prompt);
      const reportBox = document.getElementById("weakness-box");
      const reportEl = document.getElementById("weakness-report");
      reportBox.style.display = "block";

      const jsonMatch = raw.match(/\[[\s\S]*\]/);
      const reportText = jsonMatch ? raw.slice(0, raw.indexOf(jsonMatch[0])).replace("【克服テストJSON】", "").trim() : raw;
      reportEl.textContent = reportText;

      if (jsonMatch) {
        const customQs = JSON.parse(jsonMatch[0]);
        customQs.forEach((q, idx) => {
          if (state.questionsPool.grammar_combo.length < 100) {
            state.questionsPool.grammar_combo.unshift({ id: `weak_${Date.now()}_${idx}`, ...q });
          }
        });
        saveAll();
        renderCategories();
        alert(`弱点分析が完了し、克服テスト${customQs.length}問を「文法組み合わせ総合」の先頭に追加しました！`);
      }
    } catch (e) {
      alert("弱点分析エラー: " + e.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "AI弱点分析＆克服テスト";
    }
  });

  // --- 分野指定で長文テーマ＆問題をAI生成 ---
  document.getElementById("btn-ai-reading-theme")?.addEventListener("click", async () => {
    const domain = document.getElementById("reading-domain-input").value.trim() || "科学・社会";
    const btn = document.getElementById("btn-ai-reading-theme");
    btn.disabled = true;
    btn.textContent = "生成中...";
    try {
      const usedThemes = state.readingHistory.map(h => h.subtheme).join(", ");
      const prompt = `指定分野「${domain}」について、大枠ではなく細分化されたテーマ（例：「${domain} > 具体的なトピック」）で長文読解の4択問題を3問、JSON配列で作成してください。
最近の履歴(${usedThemes})と被らないようにしてください。
形式: [{"subtheme":"${domain} > 細分化テーマ","passage":"英文パッセージ","question":"設問","options":["選択肢1","選択肢2","選択肢3","選択肢4"],"answer":"正解の選択肢文字列","explanation":"日本語解説"}]`;
      const raw = await callGemini(prompt);
      const jsonMatch = raw.match(/\[[\s\S]*\]/);
      if (!jsonMatch) throw new Error("JSON配列を抽出できませんでした。");
      const generated = JSON.parse(jsonMatch[0]);
      generated.forEach((g, idx) => {
        if (state.questionsPool.reading.length < 100) {
          state.questionsPool.reading.push({ id: `ai_r_${Date.now()}_${idx}`, ...g });
        }
      });
      saveAll();
      renderCategories();
      alert(`「${domain}」の細分化長文を ${generated.length} 問追加しました！`);
    } catch (e) {
      alert("生成エラー: " + e.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "AIでテーマ指定生成";
    }
  });

  // --- AI優先補充（10問以下の少ないカテゴリから20問ずつ・最大100問） ---
  document.getElementById("btn-ai-refill")?.addEventListener("click", async () => {
    const candidates = window.QUESTION_CATEGORIES
      .map(c => ({ ...c, count: (state.questionsPool[c.id] || []).length }))
      .filter(c => c.count < 100)
      .sort((a, b) => a.count - b.count); // 少ない順（10問以下が最優先）

    if (candidates.length === 0) {
      alert("すべてのカテゴリが最大（100問）に達しています。");
      return;
    }

    const lowTargets = candidates.filter(c => c.count <= 10);
    const target = lowTargets.length > 0 ? lowTargets[0] : candidates[0];
    const addCount = Math.min(20, 100 - target.count);

    const btn = document.getElementById("btn-ai-refill");
    btn.disabled = true;
    btn.textContent = `「${target.label}」を${addCount}問生成中...`;

    try {
      let extraPrompt = "";
      if (target.id === "reading") {
        const usedThemes = state.readingHistory.map(h => h.subtheme).join(", ");
        extraPrompt = `長文のテーマは「環境問題」などの大枠ではなく、「環境問題 > 海洋プラスチック」「テクノロジー > 生成AIと著作権」のように細分化してください。最近の履歴(${usedThemes})と被らないようにしてください。各要素に "subtheme" と "passage" を含めてください。`;
      }
      const prompt = `英語学習アプリ用の4択問題をJSON配列で${addCount}問作成してください。
カテゴリ: ${target.label} (${target.id})
${extraPrompt}
出力は純粋なJSON配列のみとし、各オブジェクトは次の形式にしてください:
[{"question":"問題文","options":["選択肢1","選択肢2","選択肢3","選択肢4"],"answer":"正解の選択肢文字列","explanation":"日本語の簡潔な解説"${target.id === "reading" ? ',"subtheme":"細分化テーマ","passage":"英文パッセージ"' : ""}}]`;

      const raw = await callGemini(prompt);
      const jsonMatch = raw.match(/\[[\s\S]*\]/);
      if (!jsonMatch) throw new Error("AIの応答からJSON配列を抽出できませんでした。");
      const generated = JSON.parse(jsonMatch[0]);

      generated.forEach((g, idx) => {
        if (state.questionsPool[target.id].length < 100) {
          state.questionsPool[target.id].push({
            id: `ai_${target.id}_${Date.now()}_${idx}`,
            ...g
          });
        }
      });
      saveAll();
      renderCategories();
      alert(`「${target.label}」に ${generated.length} 問を追加しました！`);
    } catch (e) {
      alert("補充エラー: " + e.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "AIで優先補充（20問ずつ）";
    }
  });

  // --- 間違い復習 ---
  function getDueReviews() {
    const now = Date.now();
    return state.reviewPool.filter(r => r.nextReviewAt <= now);
  }

  function updateDueBadge() {
    document.getElementById("due-badge").textContent = getDueReviews().length;
  }

  function renderReviewList() {
    const listEl = document.getElementById("review-list");
    if (state.reviewPool.length === 0) {
      listEl.innerHTML = `<p class="muted">現在、復習待ちの問題はありません。</p>`;
      return;
    }
    const now = Date.now();
    listEl.innerHTML = state.reviewPool.map((r, idx) => {
      const isDue = r.nextReviewAt <= now;
      const dateStr = new Date(r.nextReviewAt).toLocaleString("ja-JP");
      return `
        <div class="record-item">
          <div class="flex-row" style="justify-content:space-between;">
            <span class="badge">${isDue ? "復習可能" : "待機中: " + dateStr}</span>
            <div class="flex-row">
              <span class="muted">連続正解: ${r.correctStreak} / 2回</span>
              <button class="btn btn-outline btn-sm" onclick="window.__delReview(${idx})">削除</button>
            </div>
          </div>
          <div class="mt-2"><strong>${r.question}</strong></div>
        </div>
      `;
    }).join("");
  }

  window.__delReview = (idx) => {
    state.reviewPool.splice(idx, 1);
    saveAll();
    updateDueBadge();
    renderReviewList();
  };

  document.getElementById("btn-start-review").addEventListener("click", () => {
    const due = getDueReviews();
    if (due.length === 0) {
      alert("現在、復習期限が来ている問題はありません。待機中の問題を解く場合は「待機中も今すぐ強制復習」を押してください。");
      return;
    }
    startReviewQuestion(due[0]);
  });

  document.getElementById("btn-force-review")?.addEventListener("click", () => {
    if (state.reviewPool.length === 0) {
      alert("復習プールに問題がありません。");
      return;
    }
    startReviewQuestion(state.reviewPool[0]);
  });

  function startReviewQuestion(revItem) {
    state.currentReviewQuiz = { item: revItem, answered: false };
    document.getElementById("review-progress-badge").textContent =
      `連続正解 ${revItem.correctStreak} / 2回（2回で削除）`;

    const pEl = document.getElementById("review-passage");
    if (revItem.passage) {
      pEl.style.display = "block";
      pEl.textContent = revItem.passage;
    } else {
      pEl.style.display = "none";
    }

    document.getElementById("review-question").textContent = revItem.question;
    const optsEl = document.getElementById("review-options");
    optsEl.innerHTML = "";
    revItem.options.forEach(opt => {
      const btn = document.createElement("button");
      btn.className = "option-btn";
      btn.textContent = opt;
      btn.addEventListener("click", () => handleReviewAnswer(opt, btn));
      optsEl.appendChild(btn);
    });
    document.getElementById("review-feedback").style.display = "none";
    document.getElementById("review-next-row").style.display = "none";
    document.getElementById("review-quiz-area").style.display = "block";
  }

  function handleReviewAnswer(selected, btnEl) {
    if (!state.currentReviewQuiz || state.currentReviewQuiz.answered) return;
    state.currentReviewQuiz.answered = true;
    const item = state.currentReviewQuiz.item;
    const isCorrect = selected === item.answer;

    document.querySelectorAll("#review-options .option-btn").forEach(b => {
      b.disabled = true;
      if (b.textContent === item.answer) b.classList.add("correct");
      else if (b === btnEl && !isCorrect) b.classList.add("wrong");
    });

    const idx = state.reviewPool.findIndex(r => r.id === item.id);
    let msg = "";
    if (isCorrect) {
      state.reviewPool[idx].correctStreak += 1;
      if (state.reviewPool[idx].correctStreak >= 2) {
        state.reviewPool.splice(idx, 1);
        msg = "2回連続正解したため、復習リストから削除されました！";
      } else {
        const baseDays = Number(state.settings.reviewDays) || 2;
        const waitMs = baseDays * 2.5 * 24 * 60 * 60 * 1000; // 忘却曲線: 1回目正解後は2.5倍
        state.reviewPool[idx].nextReviewAt = Date.now() + waitMs;
        msg = `1回目正解！忘却曲線により次回は${(baseDays * 2.5).toFixed(1)}日後に出題されます。あと1回正解で削除されます。`;
      }
    } else {
      state.reviewPool[idx].correctStreak = 0;
      const waitMs = (Number(state.settings.reviewDays) || 2) * 24 * 60 * 60 * 1000;
      state.reviewPool[idx].nextReviewAt = Date.now() + waitMs;
      msg = "不正解のため連続正解数がリセットされました。";
    }

    saveAll();
    updateDueBadge();
    renderReviewList();

    const fb = document.getElementById("review-feedback");
    fb.style.display = "block";
    fb.innerHTML = `<strong>${msg}</strong><br>${item.explanation || ""}`;
    document.getElementById("review-next-row").style.display = "flex";
  }

  document.getElementById("btn-next-review").addEventListener("click", () => {
    const due = getDueReviews();
    if (due.length === 0) {
      document.getElementById("review-quiz-area").style.display = "none";
      alert("期限が来ている復習問題はすべて完了しました！");
    } else {
      startReviewQuestion(due[0]);
    }
  });

  document.getElementById("btn-speak-review").addEventListener("click", () => {
    if (!state.currentReviewQuiz) return;
    const q = state.currentReviewQuiz.item;
    speakText((q.passage ? q.passage + " " : "") + q.question);
  });

  // --- 記録用（過去100問＋別枠100問＋AI詳細解説・質問） ---
  function renderRecords() {
    const hEl = document.getElementById("history-list");
    hEl.innerHTML = state.recordsHistory.length === 0
      ? `<p class="muted">まだ学習履歴がありません。</p>`
      : state.recordsHistory.map(r => `
        <div class="record-item">
          <div class="flex-row" style="justify-content:space-between;">
            <span class="badge">${r.isCorrect ? "正解" : "不正解"}</span>
            <span class="muted">${new Date(r.createdAt).toLocaleString("ja-JP")}</span>
          </div>
          <div class="mt-2"><strong>${r.question}</strong></div>
          <div class="muted mt-2">あなたの回答: ${r.userAnswer} ／ 正解: ${r.answer}</div>
        </div>
      `).join("");

    const bEl = document.getElementById("bookmark-list");
    if (state.recordsBookmark.length === 0) {
      bEl.innerHTML = `<p class="muted">別枠登録された問題はありません。演習画面の「別枠100問に保存」から登録できます。</p>`;
      return;
    }
    bEl.innerHTML = "";
    state.recordsBookmark.forEach((bm, idx) => {
      const div = document.createElement("div");
      div.className = "record-item";
      div.innerHTML = `
        <div class="flex-row" style="justify-content:space-between;">
          <span class="badge">登録 #${idx + 1}</span>
          <button class="btn btn-outline btn-sm btn-del-bm">削除</button>
        </div>
        <div class="mt-2"><strong>${bm.question}</strong></div>
        <div class="muted mt-2">正解: ${bm.answer}</div>
        <div class="flex-row mt-2">
          <button class="btn btn-primary btn-sm btn-ai-explain">AIで詳しい解説を生成</button>
        </div>
        <div class="ai-chat-box" style="${bm.aiDetail || bm.qaHistory.length ? "" : "display:none;"}">
          <div class="ai-detail-text" style="white-space:pre-wrap; font-size:0.88rem;">${bm.aiDetail || ""}</div>
          <div class="qa-list mt-2">${bm.qaHistory.map(qa => `<div class="mt-2"><strong>Q:</strong> ${qa.q}<br><strong>A:</strong> ${qa.a}</div>`).join("")}</div>
          <div class="flex-row mt-2">
            <input type="text" class="qa-input" placeholder="この問題についてAIに質問する..." />
            <button class="btn btn-latte btn-sm btn-send-qa">質問</button>
          </div>
        </div>
      `;

      div.querySelector(".btn-del-bm").addEventListener("click", () => {
        state.recordsBookmark.splice(idx, 1);
        saveAll();
        renderRecords();
      });

      div.querySelector(".btn-ai-explain").addEventListener("click", async (e) => {
        const btn = e.target;
        btn.disabled = true;
        btn.textContent = "解説生成中...";
        try {
          const prompt = `次の英語問題について、文法・語彙・なぜ他の選択肢が不適切かを含めて日本語で詳しく解説してください。\n問題: ${bm.question}\n選択肢: ${bm.options.join(", ")}\n正解: ${bm.answer}`;
          bm.aiDetail = await callGemini(prompt);
          saveAll();
          renderRecords();
        } catch (err) {
          alert(err.message);
          btn.disabled = false;
          btn.textContent = "AIで詳しい解説を生成";
        }
      });

      div.querySelector(".btn-send-qa").addEventListener("click", async () => {
        const input = div.querySelector(".qa-input");
        const qText = input.value.trim();
        if (!qText) return;
        input.disabled = true;
        try {
          const prompt = `英語学習者からの質問に日本語で分かりやすく答えてください。\n対象の問題: ${bm.question}\n正解: ${bm.answer}\n質問: ${qText}`;
          const ans = await callGemini(prompt);
          bm.qaHistory.push({ q: qText, a: ans });
          saveAll();
          renderRecords();
        } catch (err) {
          alert(err.message);
          input.disabled = false;
        }
      });

      bEl.appendChild(div);
    });
  }

  // --- 単語・連語一覧（検索＆目標語数） ---
  function renderVocab() {
    const progEl = document.getElementById("vocab-progress-container");
    progEl.innerHTML = Object.entries(window.VOCAB_TARGETS).map(([pos, info]) => {
      const count = state.vocabDb.filter(v => v.pos === pos).length;
      const pct = Math.min(100, Math.round((count / info.target) * 100));
      return `
        <div class="progress-row">
          <div class="progress-label">
            <span><strong>${info.label}</strong></span>
            <span>${count} / ${info.target}語 (${pct}%)</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>
      `;
    }).join("");

    const kw = document.getElementById("vocab-search-text").value.trim().toLowerCase();
    const posF = document.getElementById("vocab-filter-pos").value;
    const lvlF = document.getElementById("vocab-filter-level").value;

    const filtered = state.vocabDb.filter(v => {
      if (posF !== "all" && v.pos !== posF) return false;
      if (lvlF !== "all" && v.level !== lvlF) return false;
      if (kw) {
        const hay = `${v.word} ${v.meaning} ${v.sub || ""} ${v.forms || ""}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    const tbody = document.getElementById("vocab-table-body");
    tbody.innerHTML = filtered.map(v => `
      <tr>
        <td><span class="badge">${window.VOCAB_TARGETS[v.pos]?.label || v.pos}</span></td>
        <td><strong>${v.word}</strong></td>
        <td>${v.meaning}</td>
        <td class="muted" style="font-size:0.8rem;">${v.forms || "-"}</td>
        <td class="muted">${v.sub || "-"}</td>
        <td>${v.level || "標準"}</td>
        <td><button class="btn btn-outline btn-sm" onclick="window.__speakWord('${v.word.replace(/'/g, "\\'")}')">🔊</button></td>
      </tr>
    `).join("");
  }

  window.__speakWord = speakText;

  ["vocab-search-text", "vocab-filter-pos", "vocab-filter-level"].forEach(id => {
    document.getElementById(id).addEventListener("input", renderVocab);
  });
  document.getElementById("btn-clear-search").addEventListener("click", () => {
    document.getElementById("vocab-search-text").value = "";
    document.getElementById("vocab-filter-pos").value = "all";
    document.getElementById("vocab-filter-level").value = "all";
    renderVocab();
  });

  document.getElementById("btn-toggle-add-vocab").addEventListener("click", () => {
    const f = document.getElementById("add-vocab-form");
    f.style.display = f.style.display === "none" ? "block" : "none";
  });

  document.getElementById("btn-save-vocab").addEventListener("click", () => {
    const pos = document.getElementById("new-pos").value;
    const word = document.getElementById("new-word").value.trim();
    const meaning = document.getElementById("new-meaning").value.trim();
    const sub = document.getElementById("new-sub").value.trim();
    if (!word || !meaning) return alert("単語と意味を入力してください。");
    state.vocabDb.unshift({ id: "v_" + Date.now(), pos, word, meaning, sub, level: "標準" });
    saveAll();
    document.getElementById("new-word").value = "";
    document.getElementById("new-meaning").value = "";
    renderVocab();
  });

  // --- 設定・JSONファイル出力/読込 ---
  document.getElementById("btn-save-settings").addEventListener("click", () => {
    state.settings.reviewDays = Number(document.getElementById("setting-review-days").value) || 2;
    state.settings.apiKey = document.getElementById("setting-api-key").value.trim();
    saveAll();
    alert("設定を保存しました。");
  });

  function downloadJson(filename, dataObj) {
    const blob = new Blob([JSON.stringify(dataObj, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
  }

  document.getElementById("btn-export-questions").addEventListener("click", () => {
    downloadJson("english_questions_file.json", {
      type: "questions_file",
      questionsPool: state.questionsPool,
      reviewPool: state.reviewPool,
      readingHistory: state.readingHistory
    });
  });

  document.getElementById("btn-export-records").addEventListener("click", () => {
    downloadJson("english_records_file.json", {
      type: "records_file",
      recordsHistory: state.recordsHistory,
      recordsBookmark: state.recordsBookmark
    });
  });

  document.getElementById("import-file-input").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (data.type === "questions_file") {
          state.questionsPool = data.questionsPool || state.questionsPool;
          state.reviewPool = data.reviewPool || state.reviewPool;
          state.readingHistory = data.readingHistory || state.readingHistory;
          alert("問題集ファイルを読み込みました！");
        } else if (data.type === "records_file") {
          state.recordsHistory = data.recordsHistory || state.recordsHistory;
          state.recordsBookmark = data.recordsBookmark || state.recordsBookmark;
          alert("記録用ファイルを読み込みました！");
        } else {
          alert("対応していないJSON形式です。");
        }
        saveAll();
        renderAll();
      } catch {
        alert("JSONの解析に失敗しました。");
      }
    };
    reader.readAsText(file);
  });

  function renderAll() {
    renderCategories();
    updateDueBadge();
    renderReviewList();
    renderRecords();
    renderVocab();
    document.getElementById("setting-review-days").value = state.settings.reviewDays;
    document.getElementById("setting-api-key").value = state.settings.apiKey;
  }

  loadState();
  renderAll();
})();
