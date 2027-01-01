/* global VOCAB */
(() => {
  const VOCAB = window.VOCAB;
  if (window.TOPIK_VOCAB) {
    for (const book of window.TOPIK_VOCAB.books) {
      if (!VOCAB.books.some((item) => item.id === book.id)) VOCAB.books.push(book);
    }
    for (const word of window.TOPIK_VOCAB.words) {
      if (!VOCAB.words.some((item) => item.id === word.id)) VOCAB.words.push(word);
    }
  }
  if (window.ENGLISH_VOCAB) {
    for (const book of window.ENGLISH_VOCAB.books) {
      if (!VOCAB.books.some((item) => item.id === book.id)) VOCAB.books.push(book);
    }
    for (const word of window.ENGLISH_VOCAB.words) {
      if (!VOCAB.words.some((item) => item.id === word.id)) VOCAB.words.push(word);
    }
  }
  const CHO = [..."ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"];
  const JUNG = [..."ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ"];
  const JONG = ["", ..."ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"];
  const VOWEL_COMBOS = { ㅗㅏ: "ㅘ", ㅗㅐ: "ㅙ", ㅗㅣ: "ㅚ", ㅜㅓ: "ㅝ", ㅜㅔ: "ㅞ", ㅜㅣ: "ㅟ", ㅡㅣ: "ㅢ" };
  const JONG_COMBOS = { ㄱㅅ: "ㄳ", ㄴㅈ: "ㄵ", ㄴㅎ: "ㄶ", ㄹㄱ: "ㄺ", ㄹㅁ: "ㄻ", ㄹㅂ: "ㄼ", ㄹㅅ: "ㄽ", ㄹㅌ: "ㄾ", ㄹㅍ: "ㄿ", ㄹㅎ: "ㅀ", ㅂㅅ: "ㅄ" };
  const JONG_SPLIT = Object.fromEntries(Object.entries(JONG_COMBOS).map(([k, v]) => [v, [k[0], k[1]]]));
  const VOWEL_SPLIT = Object.fromEntries(Object.entries(VOWEL_COMBOS).map(([k, v]) => [v, k[0]]));

  const MODES = [
    { id: "flash", group: "Yodlash", title: "Flashkard", desc: "So'zni ko'ring, vaqt tugasa ma'nosi ochiladi. O'zingiz baholaysiz." },
    { id: "auto", group: "Yodlash", title: "Avto-yodlash", desc: "So'zlar navbat bilan ko'rsatiladi va ma'nosi avtomatik ochiladi." },
    { id: "write-learn", group: "Yodlash", title: "Yozib yodlash", desc: "Ma'noni ko'rib koreyscha yozasiz. Javob darhol ko'rsatiladi." },
    { id: "match", group: "Yodlash", title: "Juftlikni topish", desc: "Koreyscha so'z va o'zbekcha ma'noni juftlang." },
    { id: "list", group: "Yodlash", title: "Ro'yxat", desc: "Bo'limdagi hamma so'z. Yashirish va ochish." },
    { id: "quiz", group: "Tekshirish", title: "4 ta variant", desc: "To'g'ri tarjimani tanlang." },
    { id: "scramble", group: "Tekshirish", title: "Bo'g'inlardan tuzish", desc: "Aralash bo'g'inlardan koreyscha so'zni yig'ing." },
    { id: "type", group: "Tekshirish", title: "Yozma javob", desc: "Javobni o'zingiz yozasiz." },
    { id: "tf", group: "Tekshirish", title: "To'g'ri yoki xato", desc: "Juftlik to'g'rimi — shuni ayting." },
    { id: "speed", group: "Tekshirish", title: "Tezlik testi", desc: "Qisqa vaqt ichida 4 ta variantdan toping." },
  ];

  const app = document.getElementById("app");
  const storeKey = "korean-flash-v1";

  const state = {
    screen: "home",
    theme: "dark",
    previewIdx: 0,
    previewFlipped: false,
    bookId: "1A",
    books: [],
    mixBooks: false,
    lessons: [],
    mix: false,
    mode: "flash",
    dir: "ko-uz",
    timer: 10,
    limit: 0,
    queue: [],
    index: 0,
    flipped: false,
    autoPaused: false,
    options: [],
    scrambleTiles: [],
    scramblePicked: [],
    scrambleTarget: "",
    tfOk: true,
    tfUz: "",
    picked: null,
    typed: "",
    feedback: null,
    locked: false,
    correct: 0,
    wrongs: [],
    cardToken: 0,
    matchPool: [],
    matchBatch: 0,
    matchTotalBatches: 1,
    matchDoneTotal: 0,
    matchMistakes: 0,
    matchLeft: [],
    matchRight: [],
    matchSel: null,
    matchLeftDone: {},
    matchRightDone: {},
    listQuery: "",
    revealed: {},
    pool: null,
    poolLabel: "",
  };

  function loadStore() {
    try { return JSON.parse(localStorage.getItem(storeKey)) || {}; }
    catch { return {}; }
  }
  function saveStore(data) { localStorage.setItem(storeKey, JSON.stringify(data)); }
  function store() {
    const s = loadStore();
    s.words ||= {};
    s.themeV2 ||= "dark";
    s.sessions ||= [];
    s.today ||= { day: today(), n: 0 };
    if (s.today.day !== today()) s.today = { day: today(), n: 0 };
    return s;
  }
  const PREVIEW_WORDS = [
    { lang: "Koreyscha", word: "사과", sub: "[sagwa]", uz: "olma" },
    { lang: "Koreyscha", word: "친구", sub: "[chingu]", uz: "do'st" },
    { lang: "Koreyscha", word: "학교", sub: "[hakgyo]", uz: "maktab" },
    { lang: "Koreyscha", word: "감사하다", sub: "[gamsahada]", uz: "rahmat, minnatdor" },
    { lang: "Inglizcha", word: "afraid", sub: "[əˈfreɪd]", uz: "qo'rqqan, cho'chigan" },
  ];
  function today() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  function wordsOf(bookId, lessons) {
    return VOCAB.words.filter((w) => w.book === bookId && (!lessons || lessons.length === 0 || lessons.includes(w.lesson)));
  }
  function activeBookIds() {
    return state.books.length ? state.books : [state.bookId];
  }
  function scopeWords() {
    if (state.pool) return state.pool;
    if (state.books.length > 1) {
      const set = new Set(state.books);
      return VOCAB.words.filter((w) => set.has(w.book));
    }
    return wordsOf(state.bookId, state.lessons.length ? state.lessons : null);
  }
  function bookMeta(id) { return VOCAB.books.find((b) => b.id === id); }
  function isEnglishBook(id = state.bookId) { return String(id || "").startsWith("E"); }
  function isAllEnglish() { return activeBookIds().every((id) => isEnglishBook(id)); }
  function hasEnglishBook() { return activeBookIds().some((id) => isEnglishBook(id)); }
  function lessonTitle(n, bookId = state.bookId) {
    const meta = bookMeta(bookId);
    if (meta?.lessonTitles && meta.lessonTitles[String(n)]) return meta.lessonTitles[String(n)];
    return n === 0 ? "Kirish so'zlari" : `${n}-dars`;
  }
  function lessonsIn(bookId) {
    const set = new Set(wordsOf(bookId).map((w) => w.lesson));
    return [...set].sort((a, b) => a - b);
  }
  function halfSplitIndex(bookId) {
    const ls = lessonsIn(bookId);
    if (ls.length <= 1) return ls.length;
    const all = wordsOf(bookId);
    const target = all.length / 2;
    const counts = ls.map((n) => all.filter((w) => w.lesson === n).length);
    let cum = 0;
    let bestIdx = 1;
    let bestDiff = Infinity;
    for (let i = 0; i < ls.length - 1; i++) {
      cum += counts[i];
      const diff = Math.abs(cum - target);
      if (diff <= bestDiff) {
        bestDiff = diff;
        bestIdx = i + 1;
      }
    }
    return bestIdx;
  }
  function halfLessons(bookId, part) {
    const ls = lessonsIn(bookId);
    if (ls.length <= 1) return ls;
    const split = halfSplitIndex(bookId);
    return part === 1 ? ls.slice(0, split) : ls.slice(split);
  }
  function halfLabel(bookId, part) {
    const ls = halfLessons(bookId, part);
    const meta = bookMeta(bookId);
    if (!ls.length) return `${part}-yarmi`;
    if (meta?.lessonTitles) return `${part}-yarmi (${ls.length} mavzu)`;
    return `${part}-yarmi (${ls[0]}–${ls[ls.length - 1]}-dars)`;
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function norm(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/[‘’ʻʼ`´]/g, "'")
      .replace(/[^a-z0-9가-힣'\s]/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
  function fold(s) {
    return norm(s).replace(/'/g, "");
  }
  function normKo(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/\s+/g, "")
      .replace(/[?.!,'"\-–—]/g, "");
  }
  function primaryKo(ko) {
    const clean = String(ko || "").replace(/\([^)]*\)/g, " ").replace(/Ot-/gi, "").trim();
    const first = clean.split("/")[0].trim();
    return first || String(ko || "").trim();
  }
  function koAlts(ko) {
    const alts = new Set();
    const raw = String(ko || "").trim();
    const add = (v) => {
      const n = normKo(v);
      if (n) alts.add(n);
    };
    add(raw);
    const noParen = raw.replace(/\([^)]*\)/g, " ");
    add(noParen);
    add(raw.replace(/[()]/g, ""));
    noParen.split("/").forEach((part) => {
      add(part);
      add(part.replace(/^Ot-/i, ""));
    });
    if (raw.includes("Ot-")) add(raw.replace(/Ot-/gi, ""));
    return [...alts];
  }
  function stripInf(s) {
    return fold(s).replace(/\b(bolmoq|qilmoq|bormoq|kelmoq)\b/g, " ").replace(/\s+/g, " ").trim();
  }
  function uzAlts(uz) {
    const chunks = String(uz).split(/\s*\/\s*/);
    const alts = new Set();
    const add = (value) => {
      const folded = fold(value);
      if (folded) alts.add(folded);
    };
    chunks.forEach((chunk) => {
      add(chunk);
      add(chunk.replace(/\([^)]*\)/g, " "));
      const parens = [...chunk.matchAll(/\(([^)]*)\)/g)].map((m) => m[1]);
      parens.forEach((p) => {
        if (!/[가-힣]/.test(p)) add(p);
      });
      chunk.split(",").forEach((piece) => {
        const clean = piece.replace(/\([^)]*\)/g, " ");
        if (fold(clean).length >= 3) add(clean);
      });
    });
    [...alts].forEach((a) => {
      const stemmed = stripInf(a);
      if (stemmed.length >= 2) alts.add(stemmed);
    });
    return [...alts].filter(Boolean);
  }
  function answersMatch(user, expected, kind) {
    if (kind === "ko") {
      const u = normKo(user);
      if (!u) return false;
      return koAlts(expected).some((a) => a === u);
    }
    const u = fold(user);
    const stemmed = stripInf(user);
    if (!u) return false;
    return uzAlts(expected).some((a) => a === u || a === stemmed);
  }

  function wordStat(id) {
    const s = store();
    return s.words[id] || { correct: 0, wrong: 0, known: false };
  }
  function bump(word, ok, knownFlag) {
    const s = store();
    const cur = s.words[word.id] || { correct: 0, wrong: 0, known: false };
    if (ok === true) cur.correct += 1;
    if (ok === false) cur.wrong += 1;
    if (knownFlag === true) cur.known = true;
    if (knownFlag === false) cur.known = false;
    s.words[word.id] = cur;
    s.today.n += 1;
    saveStore(s);
  }

  let timerHandle = null;
  let autoSubTimeout = null;
  function stopTimer() {
    if (timerHandle) cancelAnimationFrame(timerHandle);
    timerHandle = null;
    if (autoSubTimeout) clearTimeout(autoSubTimeout);
    autoSubTimeout = null;
  }
  function startTimer(seconds, onEnd) {
    stopTimer();
    const token = state.cardToken;
    const bar = () => document.querySelector("[data-timer]");
    const badge = () => document.querySelector("[data-timer-sec]");
    if (!seconds) {
      const el = bar();
      if (el) el.style.transform = "scaleX(0)";
      const b = badge();
      if (b) b.textContent = "∞";
      return;
    }
    const end = performance.now() + seconds * 1000;
    const tick = (now) => {
      if (token !== state.cardToken) return;
      const left = Math.max(0, end - now);
      const el = bar();
      if (el) el.style.transform = `scaleX(${left / (seconds * 1000)})`;
      const b = badge();
      if (b) b.textContent = `${Math.ceil(left / 1000)}s`;
      if (left <= 0) onEnd();
      else timerHandle = requestAnimationFrame(tick);
    };
    timerHandle = requestAnimationFrame(tick);
  }

  class IME {
    constructor() { this.out = ""; this.cur = null; }
    text() { return this.out + this.curStr(); }
    curStr() {
      const c = this.cur;
      if (!c) return "";
      if (c.cho && c.jung && CHO.includes(c.cho) && JUNG.includes(c.jung)) {
        const ti = JONG.indexOf(c.jong || "");
        if (ti >= 0) {
          return String.fromCharCode(0xac00 + CHO.indexOf(c.cho) * 588 + JUNG.indexOf(c.jung) * 28 + ti);
        }
      }
      return `${c.cho || ""}${c.jung || ""}${c.jong || ""}`;
    }
    commit() {
      if (this.cur) { this.out += this.curStr(); this.cur = null; }
    }
    push(ch) {
      if (ch === " ") { this.commit(); this.out += " "; return; }
      const vowel = JUNG.includes(ch);
      if (!this.cur) {
        this.cur = vowel ? { cho: "", jung: ch, jong: "" } : { cho: ch, jung: "", jong: "" };
        return;
      }
      const c = this.cur;
      if (vowel) {
        if (c.cho && !c.jung) { c.jung = ch; return; }
        if (c.jung && !c.jong && VOWEL_COMBOS[c.jung + ch]) { c.jung = VOWEL_COMBOS[c.jung + ch]; return; }
        if (c.jong) {
          let move = c.jong;
          let stay = "";
          if (JONG_SPLIT[c.jong]) { stay = JONG_SPLIT[c.jong][0]; move = JONG_SPLIT[c.jong][1]; }
          c.jong = stay;
          this.out += this.curStr();
          this.cur = { cho: move, jung: ch, jong: "" };
          return;
        }
        this.commit();
        this.cur = { cho: "", jung: ch, jong: "" };
        return;
      }
      if (c.cho && !c.jung) { this.commit(); this.cur = { cho: ch, jung: "", jong: "" }; return; }
      if (c.jung && !c.jong && JONG.includes(ch)) { c.jong = ch; return; }
      if (c.jong && JONG_COMBOS[c.jong + ch]) { c.jong = JONG_COMBOS[c.jong + ch]; return; }
      this.commit();
      this.cur = { cho: ch, jung: "", jong: "" };
    }
    back() {
      const c = this.cur;
      if (c) {
        if (c.jong) { c.jong = JONG_SPLIT[c.jong] ? JONG_SPLIT[c.jong][0] : ""; return; }
        if (c.jung) { c.jung = VOWEL_SPLIT[c.jung] || ""; if (!c.jung && !c.cho) this.cur = null; return; }
        this.cur = null;
        return;
      }
      if (!this.out) return;
      const chars = [...this.out];
      const last = chars.pop();
      this.out = chars.join("");
      const code = last.codePointAt(0);
      if (code >= 0xac00 && code <= 0xd7a3) {
        const s = code - 0xac00;
        this.cur = { cho: CHO[Math.floor(s / 588)], jung: JUNG[Math.floor((s % 588) / 28)], jong: JONG[s % 28] };
        this.back();
      }
    }
  }
  const ime = new IME();

  function currentWord() { return state.queue[state.index]; }
  function cardDir(word) {
    if (state.mode === "auto") return "ko-uz";
    if (state.mode === "write-learn" || state.mode === "scramble") return "uz-ko";
    if (state.dir === "mix") return word._dir || "ko-uz";
    return state.dir;
  }
  function promptOf(word) {
    const d = cardDir(word);
    return d === "ko-uz" ? word.ko : word.uz;
  }
  function answerOf(word) {
    const d = cardDir(word);
    return d === "ko-uz" ? word.uz : word.ko;
  }
  function answerKind(word) { return cardDir(word) === "ko-uz" ? "uz" : "ko"; }

  function distractorPool(word) {
    const seen = new Set([word.id]);
    const out = [];
    const wordBook = word.book || state.bookId;
    const sameLangBooks = VOCAB.words.filter((w) => isEnglishBook(w.book) === isEnglishBook(wordBook));
    for (const src of [state.queue, wordsOf(wordBook), sameLangBooks, VOCAB.words]) {
      for (const w of shuffle(src)) {
        if (!seen.has(w.id)) {
          seen.add(w.id);
          out.push(w);
        }
      }
    }
    return out;
  }

  function makeOptions(word) {
    const kind = answerKind(word);
    const correct = answerOf(word);
    const distractors = [];
    for (const w of distractorPool(word)) {
      const val = kind === "uz" ? w.uz : w.ko;
      if (norm(val) === norm(correct) || normKo(val) === normKo(correct)) continue;
      if (distractors.some((d) => norm(d) === norm(val))) continue;
      distractors.push(val);
      if (distractors.length === 3) break;
    }
    return shuffle([correct, ...distractors]);
  }

  function makeScramble(word) {
    const target = primaryKo(word.ko).replace(/\s+/g, "");
    const chars = [...target];
    state.scrambleTarget = target;
    state.scramblePicked = [];
    const extras = [];
    const extraCount = chars.length <= 2 ? 2 : chars.length <= 4 ? 1 : 0;
    if (extraCount > 0) {
      const poolChars = [];
      for (const w of distractorPool(word).slice(0, 12)) {
        for (const ch of primaryKo(w.ko).replace(/\s+/g, "")) {
          if (/[가-힣]/.test(ch) && !chars.includes(ch)) poolChars.push(ch);
        }
      }
      for (const ch of shuffle(poolChars)) {
        if (!extras.includes(ch)) extras.push(ch);
        if (extras.length >= extraCount) break;
      }
    }
    const combined = shuffle([...chars, ...extras]).map((ch, idx) => ({ id: idx, ch }));
    state.scrambleTiles = combined;
  }

  function prepareCard() {
    const word = currentWord();
    if (!word) return;
    state.flipped = false;
    state.picked = null;
    state.typed = "";
    state.feedback = null;
    state.locked = false;
    state.cardToken += 1;
    ime.out = "";
    ime.cur = null;
    if (state.dir === "mix") word._dir = Math.random() < 0.5 ? "ko-uz" : "uz-ko";
    if (state.mode === "tf") {
      const useWrong = Math.random() < 0.5;
      if (useWrong) {
        const other = distractorPool(word).find((w) => norm(w.uz) !== norm(word.uz));
        state.tfOk = !other;
        state.tfUz = other ? other.uz : word.uz;
      } else {
        state.tfOk = true;
        state.tfUz = word.uz;
      }
    }
    if (state.mode === "quiz" || state.mode === "speed") {
      state.options = makeOptions(word);
    }
    if (state.mode === "scramble") {
      makeScramble(word);
    }
  }

  function loadMatchBatch(batchIdx) {
    const start = batchIdx * 6;
    const slice = state.matchPool.slice(start, start + 6);
    state.matchBatch = batchIdx;
    state.queue = slice;
    state.matchLeft = shuffle(slice.map((w) => w.id));
    state.matchRight = shuffle(slice.map((w) => w.id));
    state.matchSel = null;
    state.matchLeftDone = {};
    state.matchRightDone = {};
  }

  function begin(queue) {
    stopTimer();
    let list = shuffle(queue);
    const cap = state.limit === "half" ? Math.ceil(list.length / 2) : state.limit;
    if (state.mode !== "list" && cap > 0 && list.length > cap) {
      list = list.slice(0, cap);
    }
    state.queue = list;
    state.index = 0;
    state.correct = 0;
    state.wrongs = [];
    state.autoPaused = false;
    state.screen = "play";
    if (state.mode === "match") {
      state.matchPool = list;
      state.matchTotalBatches = Math.max(1, Math.ceil(list.length / 6));
      state.matchDoneTotal = 0;
      state.matchMistakes = 0;
      loadMatchBatch(0);
      render();
      return;
    }
    if (state.mode === "list") {
      const bookOrder = Object.fromEntries(VOCAB.books.map((b, i) => [b.id, i]));
      state.queue = queue.slice().sort((a, b) => (bookOrder[a.book] ?? 99) - (bookOrder[b.book] ?? 99) || a.lesson - b.lesson || a.num - b.num);
      state.revealed = {};
      state.listQuery = "";
      render();
      return;
    }
    prepareCard();
    render();
    armTimer();
  }

  function armTimer() {
    if (state.mode === "auto") {
      if (state.autoPaused) return;
      const totalSec = state.timer || 10;
      const revealSec = Math.max(2, Math.round(totalSec * 0.55));
      const token = state.cardToken;
      if (!state.flipped) {
        startTimer(revealSec, () => {
          if (token !== state.cardToken || state.autoPaused) return;
          state.flipped = true;
          render();
          armTimer();
        });
      } else {
        const restSec = Math.max(2, totalSec - revealSec);
        startTimer(restSec, () => {
          if (token !== state.cardToken || state.autoPaused) return;
          const w = currentWord();
          if (w) bump(w, true, true);
          state.correct += 1;
          goNext();
        });
      }
      return;
    }
    const seconds = state.mode === "speed" ? (state.timer || 10) : state.timer;
    const timed = ["flash", "quiz", "type", "tf", "speed", "write-learn", "scramble"].includes(state.mode);
    if (!timed) return;
    startTimer(seconds, () => {
      if (state.locked) return;
      if (state.mode === "flash") {
        state.flipped = true;
        render();
        return;
      }
      if (state.mode === "write-learn") {
        const word = currentWord();
        if (!word) return;
        state.locked = true;
        state.feedback = { ok: false, given: state.typed || "", expected: word.ko };
        state.wrongs.push({ id: word.id, ko: word.ko, uz: word.uz, given: state.typed || "" });
        bump(word, false);
        render();
        return;
      }
      grade(false, state.typed || "");
    });
  }

  function grade(ok, given) {
    if (state.locked) return;
    const word = currentWord();
    if (!word) return;
    state.locked = true;
    stopTimer();
    if (ok) state.correct += 1;
    else state.wrongs.push({ id: word.id, ko: word.ko, uz: word.uz, given });
    bump(word, ok);
    state.feedback = { ok, given, expected: answerOf(word) };
    render();
    const wait = ok ? 700 : 1400;
    const token = state.cardToken;
    setTimeout(() => {
      if (token !== state.cardToken) return;
      goNext();
    }, wait);
  }

  function goNext() {
    if (state.index + 1 >= state.queue.length) {
      finish();
      return;
    }
    state.index += 1;
    prepareCard();
    render();
    armTimer();
  }

  function activeBooksLabel() {
    if (state.books.length > 1) return state.books.map((id) => bookMeta(id)?.title || id).join(" + ");
    return bookMeta(state.bookId)?.title || state.bookId;
  }

  function finish() {
    stopTimer();
    if (state.mode !== "list" && state.mode !== "auto") {
      const s = store();
      s.sessions.unshift({
        at: Date.now(),
        book: activeBooksLabel(),
        label: scopeLabel(),
        mode: state.mode,
        correct: state.correct,
        total: countedTotal(),
      });
      s.sessions = s.sessions.slice(0, 8);
      saveStore(s);
    }
    state.screen = "result";
    render();
  }

  function countedTotal() {
    if (state.mode === "match") return state.matchPool.length;
    return state.queue.length;
  }

  function scopeLabel() {
    if (state.pool && state.poolLabel) return state.poolLabel;
    if (state.books.length > 1) return `${state.books.length} ta kitob aralash`;
    if (state.poolLabel) return state.poolLabel;
    if (!state.lessons.length) return "To'liq hammasi";
    if (state.lessons.length === 1) return lessonTitle(state.lessons[0]);
    if (state.lessons.length <= 3) return state.lessons.map((n) => lessonTitle(n)).join(" + ");
    return `${state.lessons.length} ta mavzu (${lessonTitle(state.lessons[0])} … ${lessonTitle(state.lessons[state.lessons.length - 1])})`;
  }

  function knownCount(list) {
    return list.filter((w) => wordStat(w.id).known).length;
  }

  function render() {
    document.documentElement.dataset.theme = state.theme;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", state.theme === "dark" ? "#0B0A10" : "#F5F3FF");
    const views = { home: viewHome, book: viewBook, setup: viewSetup, play: viewPlay, result: viewResult };
    app.innerHTML = views[state.screen]();
    const input = app.querySelector("[data-type]");
    if (input) {
      input.focus();
      const v = input.value;
      input.setSelectionRange(v.length, v.length);
    }
  }

  function shell(body, title, backAct) {
    const isHome = state.screen === "home";
    const sub = isAllEnglish()
      ? "Inglizcha lug'at"
      : (hasEnglishBook() ? "Koreyscha va inglizcha" : "Koreyscha so'zlar");
    const nav = isHome ? `
      <nav class="topnav">
        <a class="nav-link hide-sm" href="#how-it-works">Qanday ishlaydi</a>
        <a class="nav-link hide-sm" href="#collections">To'plamlar</a>
        <a class="tg-pill hide-sm" href="https://t.me/ElevenHolmes" target="_blank" rel="noopener noreferrer">Admin: @ElevenHolmes</a>
        <button class="icon-btn" data-act="theme">${state.theme === "dark" ? "Kun" : "Tun"}</button>
        <a class="primary" href="#collections">Boshlash</a>
      </nav>` : `
      <div class="topnav">
        <button class="icon-btn" data-act="theme">${state.theme === "dark" ? "Kun" : "Tun"}</button>
      </div>`;
    return `
      <div class="shell">
        <header class="topbar">
          ${backAct ? `<button class="back-btn" data-act="${backAct}">← Orqaga</button>` : ""}
          <button class="brand-logo" data-act="home" aria-label="THvocab bosh sahifa">
            <span class="th-badge ${state.theme === "light" ? "invert" : ""}">TH</span>
            <span class="brand-text">TH<span>vocab</span></span>
          </button>
          ${!isHome ? `<div class="brand"><b>${esc(title)}</b><span>${sub}</span></div>` : ""}
          <div class="spacer"></div>
          ${nav}
        </header>
        ${body}
        <footer class="footer">
          <span>THvocab: koreys va ingliz so'zlarini yodlash</span>
          <div class="footer-admin">
            <span>Admin bilan bog'lanish:</span>
            <a class="tg-pill" href="https://t.me/ElevenHolmes" target="_blank" rel="noopener noreferrer">Telegram · @ElevenHolmes</a>
          </div>
        </footer>
      </div>`;
  }

  function viewHome() {
    const s = store();
    const known = VOCAB.words.filter((w) => s.words[w.id]?.known).length;
    const hardCount = Object.values(s.words).filter((w) => w.wrong > w.correct).length;
    const pv = PREVIEW_WORDS[state.previewIdx % PREVIEW_WORDS.length];
    const books = VOCAB.books.map((b, idx) => {
      const list = wordsOf(b.id);
      const k = knownCount(list);
      const lessonsCount = lessonsIn(b.id).length;
      const cls = idx % 2 === 1 ? "b2" : "";
      const sel = state.mixBooks && state.books.includes(b.id);
      const langTag = isEnglishBook(b.id) ? "Ingliz tili" : "Koreys tili";
      if (state.mixBooks) {
        return `
          <button class="book ${cls} ${b.empty ? "disabled" : ""} ${sel ? "selected" : ""}" data-act="toggle-book" data-id="${b.id}" ${b.empty ? "disabled" : ""}>
            <div class="book-top">
              <div class="mark">${esc(b.title)}</div>
              <span class="check">${sel ? "✓" : ""}</span>
            </div>
            <strong>${esc(b.title)} kitob</strong>
            <em>${b.empty ? "PDF hali yo'q" : `${list.length} so'z · ${lessonsCount} bo'lim`}</em>
            <span class="muted">${b.empty ? esc(b.subtitle) : `${langTag} · ${k} yodlangan · ${esc(b.subtitle)}`}</span>
          </button>`;
      }
      return `
        <button class="book ${cls} ${b.empty ? "disabled" : ""}" data-act="open-book" data-id="${b.id}">
          <div class="mark">${esc(b.title)}</div>
          <strong>${esc(b.title)} kitob</strong>
          <em>${b.empty ? "PDF hali yo'q" : `${list.length} so'z · ${lessonsCount} bo'lim`}</em>
          <span class="muted">${b.empty ? esc(b.subtitle) : `${langTag} · ${k} yodlangan · ${esc(b.subtitle)}`}</span>
        </button>`;
    }).join("");
    const selBookWords = state.books.length ? VOCAB.words.filter((w) => state.books.includes(w.book)).length : 0;
    const last = (s.sessions || []).slice(0, 4).map((ses) => {
      const mode = MODES.find((m) => m.id === ses.mode);
      const pct = ses.total ? Math.round((ses.correct / ses.total) * 100) : 0;
      return `<div class="miss"><b>${esc(ses.book)} · ${esc(ses.label)}</b><div class="muted">${esc(mode ? mode.title : ses.mode)} · ${ses.correct}/${ses.total} · ${pct}%</div></div>`;
    }).join("") || `<p class="muted">Hali mashq yo'q. Quyidan to'plamni tanlang.</p>`;
    return shell(`
      <section class="hero">
        <div class="hero-copy">
          <h1>Koreys va ingliz so'zlarini <span class="accent">oson yodlang</span></h1>
          <p class="lead">Kartochkani oching, ma'nosini eslang va o'zingizni sinab ko'ring. Har kuni bir nechta so'zdan boshlang.</p>
          <div class="hero-cta">
            <a class="primary" href="#collections">So'z yodlashni boshlash</a>
            <a class="ghost" href="#how-it-works">Qanday ishlaydi?</a>
          </div>
          <div class="stats-strip">
            <div class="stat-mini"><b>${known}</b><span>yodlangan</span></div>
            <div class="stat-mini"><b>${VOCAB.words.length}</b><span>jami so'z</span></div>
            <div class="stat-mini"><b>${s.today.n}</b><span>bugun ko'rilgan</span></div>
            <div class="stat-mini"><b>${hardCount}</b><span>qiyin so'z</span></div>
          </div>
        </div>
        <div class="preview-wrap">
          <button class="preview-card ${state.previewFlipped ? "flipped" : ""}" data-act="preview-flip">
            <span class="tag">${esc(pv.lang)}</span>
            <span class="word ${pv.lang === "Koreyscha" ? "ko" : ""}">${esc(pv.word)}</span>
            <span class="sub">${esc(state.previewFlipped ? pv.uz : pv.sub)}</span>
            <span class="tip">${state.previewFlipped ? "Yopish uchun bosing" : "Ag'darish uchun bosing"}</span>
          </button>
          <div class="preview-nav">
            <button class="ghost" data-act="preview-prev">Oldingi</button>
            <button class="primary" data-act="preview-next">Keyingi so'z</button>
          </div>
        </div>
      </section>

      <div id="how-it-works" class="section-title"><h2>Uch qadamda yodlang</h2></div>
      <div class="grid-steps">
        <div class="step-card">
          <span class="num">1</span>
          <strong>Ko'ring</strong>
          <p>Yangi so'zni va tarjimasini kartochkada ko'ring.</p>
        </div>
        <div class="step-card">
          <span class="num">2</span>
          <strong>Sinang</strong>
          <p>Qisqa testda, yozma mashqda yoki juftlik o'yinida to'g'ri javobni toping.</p>
        </div>
        <div class="step-card highlight">
          <span class="num">3</span>
          <strong>Takrorlang</strong>
          <p>Qiyin so'zlarga qayta qayting, shunda ular esda qoladi.</p>
        </div>
      </div>

      <div id="collections" class="section-title">
        <h2>So'z to'plamlari</h2>
        <button class="chip ${state.mixBooks ? "on" : ""}" data-act="mix-books-mode">${state.mixBooks ? "Bekor qilish" : "Kitoblarni birlashtirish"}</button>
      </div>
      <div class="grid-books">${books}</div>
      ${state.mixBooks ? `<div class="sticky-actions"><button class="primary" data-act="mix-books-go" ${state.books.length >= 2 ? "" : "disabled"}>${state.books.length >= 2 ? `${state.books.length} ta kitobni ishlash · ${selBookWords} so'z` : `Kamida 2 ta kitob tanlang (hozir: ${state.books.length})`}</button></div>` : ""}

      <div class="section-title"><h2>So'nggi natijalar</h2><button class="ghost" data-act="reset">Natijalarni tozalash</button></div>
      <div class="panel">${last}</div>
    `, "THvocab");
  }

  function viewBook() {
    const meta = bookMeta(state.bookId);
    if (meta.empty) {
      return shell(`<div class="panel empty"><h2>${esc(meta.title)} lug'ati hali kiritilmagan</h2><p>PDF ni yuborganingizda shu yerga darslar qo'shiladi.</p></div>`, meta.title, "home");
    }
    const all = wordsOf(state.bookId);
    const ls = lessonsIn(state.bookId);
    const h1Count = wordsOf(state.bookId, halfLessons(state.bookId, 1)).length;
    const h2Count = wordsOf(state.bookId, halfLessons(state.bookId, 2)).length;
    const cards = ls.map((n) => {
      const list = all.filter((w) => w.lesson === n);
      const k = knownCount(list);
      const pct = Math.round((k / list.length) * 100);
      const sel = state.lessons.includes(n);
      if (state.mix) {
        return `
          <button class="lesson ${sel ? "selected" : ""}" data-act="toggle-lesson" data-n="${n}">
            <div class="row"><strong>${esc(lessonTitle(n))}</strong><span class="check">${sel ? "✓" : ""}</span></div>
            <span class="muted">${list.length} so'z · ${k} yodlangan</span>
            <div class="bar"><i style="width:${pct}%"></i></div>
          </button>`;
      }
      return `
        <button class="lesson" data-act="open-lesson" data-n="${n}">
          <div class="row"><strong>${esc(lessonTitle(n))}</strong><span class="muted">${pct}%</span></div>
          <span class="muted">${list.length} ta so'z · ${k} tasi yodlangan</span>
          <div class="bar"><i style="width:${pct}%"></i></div>
        </button>`;
    }).join("");
    const weak = all.filter((w) => { const st = wordStat(w.id); return st.wrong > 0 && !st.known; }).length;
    const selWords = state.lessons.length ? wordsOf(state.bookId, state.lessons).length : 0;
    const mixQuick = state.mix ? `
      <div class="actions quick-picks">
        <button class="chip" data-act="mix-pick" data-k="2">Dastlabki 2 ta</button>
        <button class="chip" data-act="mix-pick" data-k="3">Dastlabki 3 ta</button>
        <button class="chip" data-act="mix-pick" data-k="h1">1-yarmi</button>
        <button class="chip" data-act="mix-pick" data-k="h2">2-yarmi</button>
        <button class="chip" data-act="mix-pick" data-k="all">Hammasi</button>
        <button class="chip" data-act="mix-pick" data-k="clear">Tozalash</button>
      </div>` : "";
    return shell(`
      <div class="panel">
        <strong>${esc(meta.title)} · ${all.length} so'z · ${ls.length} bo'lim</strong>
        <p class="muted" style="margin:6px 0 0">${esc(meta.subtitle)}. Bitta mavzuni bosing, 2, 3 yoki ko'proq mavzuni birlashtiring, kitobning yarmini yoki to'liq hammasini ishlang.</p>
      </div>
      <div class="actions">
        <button class="chip ${state.mix ? "on" : ""}" data-act="mix-mode">${state.mix ? "Tanlash yoqilgan" : "2, 3+ mavzuni birlashtirish"}</button>
        ${ls.length > 1 ? `<button class="chip" data-act="half-1">1-yarmi (${h1Count})</button><button class="chip" data-act="half-2">2-yarmi (${h2Count})</button>` : ""}
        <button class="chip" data-act="whole">To'liq hammasi (${all.length})</button>
        <button class="chip" data-act="weak" ${weak ? "" : "disabled"}>Qiyin so'zlar (${weak})</button>
      </div>
      ${mixQuick}
      <div class="grid-lessons">${cards}</div>
      ${state.mix ? `<div class="sticky-actions"><button class="primary" data-act="mix-go" ${state.lessons.length >= 2 ? "" : "disabled"}>${state.lessons.length >= 2 ? `${state.lessons.length} ta mavzuni ishlash · ${selWords} so'z` : `2, 3 yoki ko'proq mavzu tanlang (${state.lessons.length})`}</button></div>` : ""}
    `, `${meta.title} mavzulari`, "home");
  }

  function viewSetup() {
    const list = scopeWords();
    const allEn = isAllEnglish();
    const hasEn = hasEnglishBook();
    const writtenMode = state.mode === "type" || state.mode === "write-learn";
    const timerChoices = writtenMode ? [10, 12, 15, 20, 25] : [3, 4, 5, 6, 7, 8, 9, 10, 0];
    const currentTimer = writtenMode && state.timer < 10 ? 10 : (writtenMode && state.timer > 25 ? 25 : state.timer);
    if (currentTimer !== state.timer) state.timer = currentTimer;
    const availableModes = hasEn ? MODES.filter((m) => m.id !== "scramble") : MODES;
    const modes = availableModes.map((m, i) => {
      const head = i === 0 || MODES[i - 1].group !== m.group ? `<div class="group-label">${m.group}</div>` : "";
      return `${head}<button class="mode ${state.mode === m.id ? "on" : ""}" data-act="mode" data-id="${m.id}"><b>${esc(m.title)}</b><small>${esc(m.desc)}</small></button>`;
    }).join("");
    const showDir = !["auto", "write-learn", "scramble", "match", "list"].includes(state.mode);
    const showTimer = state.mode !== "list" && state.mode !== "match";
    const showLimit = state.mode !== "list" && list.length > 15;
    const limitChoices = [15, 30, 50, "half", 0].filter((n) => n === 0 || (n === "half" ? list.length >= 16 : n < list.length));
    const activeCount = showLimit
      ? (state.limit === "half" ? Math.ceil(list.length / 2) : (state.limit > 0 ? Math.min(state.limit, list.length) : list.length))
      : list.length;
    const dirOptions = allEn
      ? [["ko-uz", "Inglizcha → o'zbekcha"], ["uz-ko", "O'zbekcha → inglizcha"], ["mix", "Aralash"]]
      : (hasEn
        ? [["ko-uz", "Asl so'z → o'zbekcha"], ["uz-ko", "O'zbekcha → asl so'z"], ["mix", "Aralash"]]
        : [["ko-uz", "Koreyscha → o'zbekcha"], ["uz-ko", "O'zbekcha → koreyscha"], ["mix", "Aralash"]]);
    const backTarget = state.books.length > 1 ? "home" : "book";
    return shell(`
      <div class="panel">
        <strong>${esc(activeBooksLabel())} · ${esc(scopeLabel())}</strong>
        <p class="muted" style="margin:6px 0 0">${list.length} ta so'z mavjud.</p>
      </div>
      <div class="section-title"><h2>Usul (10 xil metod)</h2></div>
      <div class="grid-modes">${modes}</div>
      ${showDir ? `
        <div class="section-title"><h2>Yo'nalish</h2></div>
        <div class="seg">
          ${dirOptions.map(([id, label]) => `<button class="choice ${state.dir === id ? "on" : ""}" data-act="dir" data-id="${id}">${label}</button>`).join("")}
        </div>` : ""}
      ${showTimer ? `
        <div class="section-title"><h2>Vaqt (${writtenMode ? "10–25" : "3–10"} soniya)</h2></div>
        <div class="seg">
          ${timerChoices.map((n) => `<button class="choice ${state.timer === n ? "on" : ""}" data-act="timer" data-n="${n}">${n === 0 ? "Vaqtsiz" : `${n}s`}</button>`).join("")}
        </div>
        ${writtenMode ? `
          <div class="timer-range">
            <input type="range" min="10" max="25" step="1" value="${state.timer}" data-timer-range aria-label="Yozma mashq vaqti" />
            <output data-timer-output>${state.timer}s</output>
          </div>` : ""}
        <p class="muted" style="margin-top:8px">${state.mode === "auto" ? "Avto-yodlashda so'z ko'rsatiladi va belgilangan vaqtda tarjimasi ochiladi." : "Flashkartada vaqt tugasa javob ochiladi. Testda vaqt tugasa javob xato hisoblanadi."}</p>` : ""}
      ${showLimit ? `
        <div class="section-title"><h2>Savollar soni</h2></div>
        <div class="seg">
          ${limitChoices.map((n) => {
            const label = n === 0 ? `Hammasi (${list.length})` : (n === "half" ? `Yarmi (${Math.ceil(list.length / 2)} ta)` : `${n} ta`);
            return `<button class="choice ${state.limit === n ? "on" : ""}" data-act="limit" data-n="${n}">${label}</button>`;
          }).join("")}
        </div>` : ""}
      <div class="sticky-actions">
        <button class="primary" data-act="start">Boshlash · ${activeCount} so'z</button>
      </div>
    `, "Mashq sozlash", backTarget);
  }

  function viewPlay() {
    if (state.mode === "list") return viewList();
    if (state.mode === "match") return viewMatch();
    const word = currentWord();
    if (!word) return shell(`<p>So'z topilmadi.</p>`, "Mashq", "setup");
    const dir = cardDir(word);
    const prompt = promptOf(word);
    const promptClass = isEnglishBook(word.book)
      ? "prompt en"
      : (dir === "ko-uz" ? "prompt ko" : "prompt uz");
    const answer = answerOf(word);
    const revealed = state.flipped || state.feedback;
    const selfGrade = state.mode === "flash" && state.flipped && !state.feedback;

    const choices = (state.mode === "quiz" || state.mode === "speed") ? `
      <div class="options">
        ${state.options.map((opt, i) => {
          let cls = "option";
          if (state.feedback) {
            const good = answerKind(word) === "ko" ? normKo(opt) === normKo(answer) : norm(opt) === norm(answer);
            if (good) cls += " good";
            else if (state.picked === i) cls += " bad";
          }
          return `<button class="${cls}" data-act="option" data-i="${i}" ${state.locked ? "disabled" : ""}><span class="opt-num">${i + 1}</span><span>${esc(opt)}</span></button>`;
        }).join("")}
      </div>` : "";

    const typing = (state.mode === "type" || state.mode === "write-learn") ? writerBlock(word) : "";

    const scrambleBlock = state.mode === "scramble" ? `
      <div class="scramble-wrap">
        <div class="scramble-answer">
          ${state.scramblePicked.length
            ? state.scramblePicked.map((t, idx) => `<button type="button" class="tile picked ko" data-act="scramble-unpick" data-idx="${idx}" ${state.locked ? "disabled" : ""}>${esc(t.ch)}</button>`).join("")
            : `<span class="muted">Pastdagi bo'g'inlarni tartib bilan bosing</span>`}
        </div>
        <div class="scramble-pool">
          ${state.scrambleTiles.map((t) => {
            const used = state.scramblePicked.some((p) => p.id === t.id);
            return `<button type="button" class="tile ko ${used ? "used" : ""}" data-act="scramble-pick" data-id="${t.id}" ${used || state.locked ? "disabled" : ""}>${esc(t.ch)}</button>`;
          }).join("")}
        </div>
        <div class="scramble-actions">
          <button type="button" class="ghost" data-act="scramble-clear" ${state.locked || !state.scramblePicked.length ? "disabled" : ""}>Tozalash</button>
          <button type="button" class="primary" data-act="scramble-check" ${state.locked || !state.scramblePicked.length ? "disabled" : ""}>Tekshirish</button>
        </div>
      </div>` : "";

    const tfCard = state.mode === "tf" ? `
      <p class="prompt ko">${esc(word.ko)}</p>
      <p class="answer">${esc(state.tfUz)}</p>` : "";

    const tfButtons = state.mode === "tf" ? `
      <div class="grade">
        <button class="ok" data-act="tf" data-v="1" ${state.locked ? "disabled" : ""}>To'g'ri</button>
        <button class="bad" data-act="tf" data-v="0" ${state.locked ? "disabled" : ""}>Xato</button>
      </div>` : "";

    const autoControls = state.mode === "auto" ? `
      <div class="auto-controls">
        <button class="ghost" data-act="auto-prev" ${state.index === 0 ? "disabled" : ""}>← Oldingi</button>
        <button class="primary" data-act="auto-toggle">${state.autoPaused ? "Davom etish" : "Pauza"}</button>
        <button class="ghost" data-act="auto-next">Keyingi →</button>
      </div>` : "";

    const selfGradeBlock = selfGrade ? `<div class="grade"><button class="ok" data-act="know">Bilaman</button><button class="bad" data-act="dont">Bilmayman</button></div>` : "";

    const cardBody = (state.mode === "flash" || state.mode === "auto") ? `
      <div class="${promptClass}">${esc(prompt)}</div>
      ${revealed
        ? `<div class="answer ${dir === "uz-ko" ? "ko" : ""}">${esc(state.mode === "auto" ? word.uz : answer)}</div>`
        : `<p class="hint">${state.mode === "auto" ? "Tarjimasi tez orada ochiladi..." : (state.timer ? "Vaqt tugasa javob ochiladi. Kartani bosib ham ochish mumkin." : "Kartani bosing — javob ochiladi.")}</p>`}
    ` : `
      ${state.mode === "tf" ? tfCard : `<div class="${promptClass}">${esc(prompt)}</div>`}
      ${state.mode === "write-learn" ? `<p class="hint">${isEnglishBook(word.book) ? "Inglizcha yozing" : "Koreyscha yozing"}</p>` : ""}
    `;

    const playHeadline = {
      quiz: "To'g'ri tarjimani tanlang",
      speed: "Tezda to'g'ri tarjimani tanlang",
      tf: "Juftlik to'g'rimi?",
      "write-learn": isEnglishBook(word.book) ? "Inglizcha yozing" : "Koreyscha yozing",
      type: "Javobni yozing",
      scramble: "Bo'g'inlardan so'z tuzing",
      flash: "So'zni eslang",
      auto: "Avto-yodlash",
    }[state.mode] || modeTitle();

    const fb = state.feedback && state.mode !== "flash" && state.mode !== "auto" ? `
      <div class="feedback ${state.feedback.ok ? "good" : "bad"}">
        ${state.feedback.ok ? "To'g'ri!" : `Xato. To'g'ri javob: <b class="${answerKind(word) === "ko" ? "ko" : ""}">${esc(state.feedback.expected)}</b>`}
        ${state.mode === "write-learn" ? `<div style="margin-top:10px"><button class="primary" data-act="learn-next">Keyingisi</button></div>` : ""}
      </div>` : "";

    const timerSec = state.mode === "speed" ? (state.timer || 10) : (state.mode === "auto" ? (state.timer || 10) : state.timer);
    return shell(`
      <div class="play-stage">
        <div class="play-head">
          <span class="progress-num">${state.index + 1} / ${state.queue.length}</span>
          <span class="muted">${esc(activeBooksLabel())} · ${esc(scopeLabel())} · to'g'ri ${state.correct}</span>
          <span class="timer-pill" data-timer-sec>${timerSec ? `${timerSec}s` : "∞"}</span>
        </div>
        <h2 class="play-title">${esc(playHeadline)}</h2>
        <div class="card" data-act="${state.mode === "flash" && !state.flipped ? "flip" : ""}">
          <div class="timer" data-timer></div>
          ${cardBody}
        </div>
        <div class="play-below">
          ${selfGradeBlock}${autoControls}${tfButtons}${choices}${typing}${scrambleBlock}${fb}
        </div>
      </div>
    `, modeTitle(), "setup");
  }

  function writerBlock(word) {
    const korean = answerKind(word) === "ko" || state.mode === "write-learn";
    const english = isEnglishBook(word.book);
    return `
      <div class="writer">
        <input data-type="1" value="${esc(state.typed)}" placeholder="${korean ? (english ? "Inglizcha yozing" : "Koreyscha yozing") : "O'zbekcha yozing"}" autocomplete="off" autocapitalize="off" spellcheck="false" ${state.locked ? "disabled" : ""} />
        <button class="primary" data-act="check-type" ${state.locked ? "disabled" : ""}>Tekshirish</button>
        ${korean && !english ? hangulKeys() : ""}
      </div>`;
  }

  function hangulKeys() {
    const row1 = "ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ";
    const row2 = "ㅁㄴㅇㄹㅎㅗㅓㅏㅣ";
    const row3 = "ㅋㅌㅊㅍㅠㅜㅡ";
    const extra = ["ㄲ", "ㄸ", "ㅃ", "ㅆ", "ㅉ", "ㅒ", "ㅖ", "ㅘ", "ㅙ", "ㅚ", "ㅝ", "ㅞ", "ㅟ", "ㅢ"];
    const row = (chars, cls = "") => `<div class="row ${cls}">${[...chars].map((ch) => `<button type="button" class="key" data-act="jamo" data-ch="${ch}">${ch}</button>`).join("")}</div>`;
    return `
      <div class="keys">
        ${row(row1, "keys-10")}
        ${row(row2, "keys-9")}
        ${row(row3, "keys-7")}
        <div class="row keys-extra">${extra.map((ch) => `<button type="button" class="key" data-act="jamo" data-ch="${ch}">${ch}</button>`).join("")}</div>
        <div class="row">
          <button type="button" class="key wide" data-act="ime-back">O'chirish</button>
          <button type="button" class="key wide" data-act="ime-space">Bo'sh joy</button>
        </div>
      </div>`;
  }

  function viewMatch() {
    const byId = Object.fromEntries(state.queue.map((w) => [w.id, w]));
    const col = (ids, done, side) => ids.map((id) => `
      <button class="${done[id] ? "done" : ""} ${state.matchSel === id && side === "L" ? "on" : ""}" data-act="match" data-side="${side}" data-id="${id}" ${done[id] ? "disabled" : ""}>
        <span class="${side === "L" ? "ko" : ""}">${esc(side === "L" ? byId[id].ko : byId[id].uz)}</span>
      </button>`).join("");
    const doneInBatch = Object.keys(state.matchLeftDone).length;
    const totalDone = state.matchDoneTotal + doneInBatch;
    return shell(`
      <div class="play-head">
        <span class="progress-num">${totalDone} / ${state.matchPool.length}</span>
        <span class="muted">Bosqich ${state.matchBatch + 1} / ${state.matchTotalBatches} · Avval koreyscha, keyin ma'nosi</span>
      </div>
      <div class="match">
        <div class="match-col">${col(state.matchLeft, state.matchLeftDone, "L")}</div>
        <div class="match-col">${col(state.matchRight, state.matchRightDone, "R")}</div>
      </div>
    `, "Juftlik", "setup");
  }

  function viewList() {
    const q = state.listQuery.trim().toLowerCase();
    const allOpen = state.queue.length > 0 && state.queue.every((w) => state.revealed[w.id]);
    const multiBooks = state.books.length > 1;
    const rows = state.queue.filter((w) => !q || `${w.ko} ${w.uz}`.toLowerCase().includes(q)).map((w) => {
      const open = state.revealed[w.id];
      const tag = multiBooks
        ? `${bookMeta(w.book)?.title || w.book} · ${lessonTitle(w.lesson, w.book)}`
        : lessonTitle(w.lesson, w.book);
      return `
        <div class="word-row">
          <button class="word-btn" data-act="reveal" data-id="${w.id}">
            <b class="${isEnglishBook(w.book) ? "" : "ko"}">${esc(w.ko)}</b>
            <div class="${open ? "" : "hidden-mean"}">${esc(w.uz)}</div>
          </button>
          <span class="muted">${esc(tag)}</span>
        </div>`;
    }).join("");
    return shell(`
      <div class="list-tools">
        <input data-search value="${esc(state.listQuery)}" placeholder="So'z qidirish (koreyscha / o'zbekcha)" />
        <button class="ghost" data-act="reveal-all">${allOpen ? "Hammasini yashirish" : "Hammasini ochish"}</button>
      </div>
      <div class="panel" style="padding:6px 12px">${rows || `<p class="empty">So'z topilmadi</p>`}</div>
    `, `Ro'yxat · ${state.queue.length}`, "setup");
  }

  function viewResult() {
    const total = countedTotal() || 1;
    const isMatch = state.mode === "match";
    const isPassive = state.mode === "list" || state.mode === "auto";
    const pct = isMatch
      ? Math.max(0, Math.round(((total - state.matchMistakes) / total) * 100))
      : isPassive
        ? 100
        : Math.round((state.correct / total) * 100);
    const misses = state.wrongs.map((w) => `
      <div class="miss">
        <b class="ko">${esc(w.ko)}</b> — ${esc(w.uz)}
        ${w.given ? `<div class="muted">Sizning javob: ${esc(w.given)}</div>` : ""}
      </div>`).join("");
    const title = isPassive ? "Mashq yakunlandi" : "Natija";
    const backTarget = state.books.length > 1 ? "home" : "book";
    return shell(`
      <div class="panel" style="text-align:center">
        ${isPassive ? `<h2>${total} ta so'z ko'rib chiqildi</h2><p class="muted">${esc(activeBooksLabel())} · ${esc(scopeLabel())}</p>` : `
          <div class="score-ring" style="--p:${pct}"><span>${pct}%</span></div>
          <h2 style="margin:0">${isMatch ? `${total} ta juftlik topildi (${state.matchMistakes} xato)` : `${state.correct} / ${total} to'g'ri`}</h2>
          <p class="muted">${esc(activeBooksLabel())} · ${esc(scopeLabel())}</p>`}
      </div>
      ${misses ? `<div class="section-title"><h2>Xatolar (${state.wrongs.length})</h2></div><div class="panel">${misses}</div>` : ""}
      <div class="actions" style="margin-top:14px">
        ${state.wrongs.length ? `<button class="primary" data-act="retry-wrong">Xatolarni qayta ishlash</button>` : ""}
        <button class="ghost" data-act="again">Qaytadan</button>
        <button class="ghost" data-act="setup">Usulni o'zgartirish</button>
        <button class="ghost" data-act="${backTarget}">${state.books.length > 1 ? "Kitoblarga" : "Darslarga"}</button>
      </div>
    `, title, backTarget);
  }

  function modeTitle() {
    return (MODES.find((m) => m.id === state.mode) || {}).title || "Mashq";
  }

  function syncType(value, fromIme) {
    state.typed = value;
    const input = app.querySelector("[data-type]");
    if (input && input.value !== value) input.value = value;
    if (!fromIme) { ime.out = value; ime.cur = null; }
  }

  app.addEventListener("click", (e) => {
    const t = e.target.closest("[data-act]");
    if (!t) return;
    const act = t.dataset.act;
    if (act === "theme") {
      state.theme = state.theme === "dark" ? "light" : "dark";
      const s = store(); s.themeV2 = state.theme; saveStore(s); render(); return;
    }
    if (act === "preview-flip") {
      state.previewFlipped = !state.previewFlipped;
      render();
      return;
    }
    if (act === "preview-prev") {
      state.previewIdx = (state.previewIdx - 1 + PREVIEW_WORDS.length) % PREVIEW_WORDS.length;
      state.previewFlipped = false;
      render();
      return;
    }
    if (act === "preview-next") {
      state.previewIdx = (state.previewIdx + 1) % PREVIEW_WORDS.length;
      state.previewFlipped = false;
      render();
      return;
    }
    if (act === "home") { state.screen = "home"; state.mix = false; state.mixBooks = false; state.books = []; state.pool = null; state.poolLabel = ""; stopTimer(); render(); return; }
    if (act === "book") { state.screen = "book"; state.mix = false; state.books = []; state.lessons = []; state.pool = null; state.poolLabel = ""; stopTimer(); render(); return; }
    if (act === "setup") { state.screen = "setup"; stopTimer(); render(); return; }
    if (act === "mix-books-mode") {
      state.mixBooks = !state.mixBooks;
      state.books = [];
      render();
      return;
    }
    if (act === "toggle-book") {
      const id = t.dataset.id;
      if (state.books.includes(id)) state.books = state.books.filter((x) => x !== id);
      else state.books = [...state.books, id];
      render();
      return;
    }
    if (act === "mix-books-go") {
      if (state.books.length < 2) return;
      state.bookId = state.books[0];
      if (hasEnglishBook() && state.mode === "scramble") state.mode = "flash";
      state.mixBooks = false;
      state.lessons = [];
      state.pool = null;
      state.poolLabel = "";
      state.limit = 0;
      state.screen = "setup";
      render();
      return;
    }
    if (act === "open-book") {
      state.bookId = t.dataset.id;
      state.books = [];
      state.mixBooks = false;
      if (isEnglishBook() && state.mode === "scramble") state.mode = "flash";
      state.lessons = [];
      state.mix = false;
      state.pool = null;
      state.poolLabel = "";
      state.limit = 0;
      state.screen = "book";
      render();
      return;
    }
    if (act === "open-lesson") {
      state.lessons = [Number(t.dataset.n)];
      state.pool = null;
      state.poolLabel = "";
      state.limit = 0;
      state.screen = "setup";
      render();
      return;
    }
    if (act === "mix-mode") {
      state.mix = !state.mix;
      state.lessons = [];
      render();
      return;
    }
    if (act === "toggle-lesson") {
      const n = Number(t.dataset.n);
      if (state.lessons.includes(n)) state.lessons = state.lessons.filter((x) => x !== n);
      else state.lessons = [...state.lessons, n].sort((a, b) => a - b);
      render();
      return;
    }
    if (act === "mix-pick") {
      const ls = lessonsIn(state.bookId);
      const k = t.dataset.k;
      if (k === "2") state.lessons = ls.slice(0, 2);
      else if (k === "3") state.lessons = ls.slice(0, 3);
      else if (k === "h1") state.lessons = halfLessons(state.bookId, 1);
      else if (k === "h2") state.lessons = halfLessons(state.bookId, 2);
      else if (k === "all") state.lessons = [...ls];
      else if (k === "clear") state.lessons = [];
      render();
      return;
    }
    if (act === "mix-go") {
      if (state.lessons.length < 2) return;
      state.pool = null;
      state.poolLabel = "";
      state.limit = 0;
      state.screen = "setup";
      render();
      return;
    }
    if (act === "half-1" || act === "half-2") {
      const part = act === "half-1" ? 1 : 2;
      state.lessons = halfLessons(state.bookId, part);
      state.mix = false;
      state.pool = null;
      state.poolLabel = halfLabel(state.bookId, part);
      state.limit = 0;
      state.screen = "setup";
      render();
      return;
    }
    if (act === "whole") {
      state.lessons = [];
      state.mix = false;
      state.pool = null;
      state.poolLabel = "To'liq hammasi";
      state.limit = 0;
      state.screen = "setup";
      render();
      return;
    }
    if (act === "weak") {
      const weak = wordsOf(state.bookId).filter((w) => { const st = wordStat(w.id); return st.wrong > 0 && !st.known; });
      if (!weak.length) return;
      state.lessons = [];
      state.pool = weak;
      state.poolLabel = "Qiyin so'zlar";
      state.limit = 0;
      state.screen = "setup";
      render();
      return;
    }
    if (act === "mode") {
      state.mode = t.dataset.id;
      if ((state.mode === "type" || state.mode === "write-learn") && (state.timer < 10 || state.timer > 25)) state.timer = 10;
      if (state.mode !== "type" && state.mode !== "write-learn" && state.timer > 10) state.timer = 10;
      if (state.mode === "speed" && state.timer === 0) state.timer = 10;
      render();
      return;
    }
    if (act === "dir") { state.dir = t.dataset.id; render(); return; }
    if (act === "timer") { state.timer = Number(t.dataset.n); render(); return; }
    if (act === "limit") { state.limit = t.dataset.n === "half" ? "half" : Number(t.dataset.n); render(); return; }
    if (act === "start") {
      begin(scopeWords());
      return;
    }
    if (act === "flip") { state.flipped = true; stopTimer(); render(); return; }
    if (act === "know" || act === "dont") {
      const word = currentWord();
      const ok = act === "know";
      if (ok) state.correct += 1;
      else state.wrongs.push({ id: word.id, ko: word.ko, uz: word.uz, given: "" });
      bump(word, ok, ok);
      goNext();
      return;
    }
    if (act === "auto-toggle") {
      state.autoPaused = !state.autoPaused;
      if (state.autoPaused) stopTimer();
      else armTimer();
      render();
      return;
    }
    if (act === "auto-next") {
      goNext();
      return;
    }
    if (act === "auto-prev") {
      if (state.index > 0) {
        state.index -= 1;
        prepareCard();
        render();
        armTimer();
      }
      return;
    }
    if (act === "option") {
      if (state.locked) return;
      const word = currentWord();
      const i = Number(t.dataset.i);
      state.picked = i;
      const opt = state.options[i];
      const ok = answerKind(word) === "ko" ? normKo(opt) === normKo(answerOf(word)) : norm(opt) === norm(answerOf(word));
      grade(ok, opt);
      return;
    }
    if (act === "tf") {
      if (state.locked) return;
      const said = t.dataset.v === "1";
      grade(said === state.tfOk, said ? "To'g'ri" : "Xato");
      return;
    }
    if (act === "scramble-pick") {
      if (state.locked) return;
      const id = Number(t.dataset.id);
      const tile = state.scrambleTiles.find((x) => x.id === id);
      if (!tile || state.scramblePicked.some((p) => p.id === id)) return;
      state.scramblePicked.push(tile);
      render();
      return;
    }
    if (act === "scramble-unpick") {
      if (state.locked) return;
      const idx = Number(t.dataset.idx);
      state.scramblePicked.splice(idx, 1);
      render();
      return;
    }
    if (act === "scramble-clear") {
      if (state.locked) return;
      state.scramblePicked = [];
      render();
      return;
    }
    if (act === "scramble-check") {
      if (state.locked) return;
      const built = state.scramblePicked.map((p) => p.ch).join("");
      const ok = normKo(built) === normKo(state.scrambleTarget);
      grade(ok, built);
      return;
    }
    if (act === "learn-next") { goNext(); return; }
    if (act === "check-type") {
      if (state.locked) return;
      const word = currentWord();
      const expected = state.mode === "write-learn" ? word.ko : answerOf(word);
      const kind = state.mode === "write-learn" ? "ko" : answerKind(word);
      const ok = answersMatch(state.typed, expected, kind);
      if (state.mode === "write-learn") {
        state.locked = true;
        stopTimer();
        state.feedback = { ok, given: state.typed, expected: word.ko };
        if (ok) state.correct += 1;
        else state.wrongs.push({ id: word.id, ko: word.ko, uz: word.uz, given: state.typed });
        bump(word, ok);
        render();
        return;
      }
      grade(ok, state.typed);
      return;
    }
    if (act === "jamo") {
      if (state.locked) return;
      ime.push(t.dataset.ch);
      syncType(ime.text(), true);
      return;
    }
    if (act === "ime-back") { ime.back(); syncType(ime.text(), true); return; }
    if (act === "ime-space") { ime.push(" "); syncType(ime.text(), true); return; }
    if (act === "match") {
      const id = t.dataset.id;
      const side = t.dataset.side;
      if (side === "L") { state.matchSel = id; render(); return; }
      if (!state.matchSel) return;
      const word = state.queue.find((w) => w.id === state.matchSel);
      if (state.matchSel === id) {
        state.matchLeftDone[id] = true;
        state.matchRightDone[id] = true;
        state.correct += 1;
        bump(word, true, true);
        state.matchSel = null;
        render();
        if (Object.keys(state.matchLeftDone).length === state.queue.length) {
          state.matchDoneTotal += state.queue.length;
          if (state.matchBatch + 1 < state.matchTotalBatches) {
            const nextIdx = state.matchBatch + 1;
            setTimeout(() => {
              loadMatchBatch(nextIdx);
              render();
            }, 380);
          } else {
            finish();
          }
        }
      } else {
        state.matchMistakes += 1;
        if (word) {
          bump(word, false);
          if (!state.wrongs.some((x) => x.id === word.id)) {
            state.wrongs.push({ id: word.id, ko: word.ko, uz: word.uz, given: "" });
          }
        }
        state.matchSel = null;
        t.classList.add("bad");
        setTimeout(() => render(), 280);
      }
      return;
    }
    if (act === "reveal") {
      state.revealed[t.dataset.id] = !state.revealed[t.dataset.id];
      render();
      return;
    }
    if (act === "reveal-all") {
      const allOpen = state.queue.length > 0 && state.queue.every((w) => state.revealed[w.id]);
      state.queue.forEach((w) => { state.revealed[w.id] = !allOpen; });
      render();
      return;
    }
    if (act === "retry-wrong") {
      const ids = new Set(state.wrongs.map((w) => w.id));
      const list = VOCAB.words.filter((w) => ids.has(w.id));
      state.mode = state.mode === "list" || state.mode === "match" || state.mode === "auto" ? "flash" : state.mode;
      state.pool = list;
      state.poolLabel = "Xatolarni tuzatish";
      begin(list);
      return;
    }
    if (act === "again") {
      begin(scopeWords());
      return;
    }
    if (act === "reset") {
      if (confirm("Yodlangan so'zlar va natijalar o'chirilsinmi?")) {
        const theme = state.theme;
        localStorage.removeItem(storeKey);
        state.theme = theme;
        render();
      }
    }
  });

  app.addEventListener("input", (e) => {
    if (e.target.matches("[data-timer-range]")) {
      state.timer = Number(e.target.value);
      const output = app.querySelector("[data-timer-output]");
      if (output) output.textContent = `${state.timer}s`;
      app.querySelectorAll('[data-act="timer"]').forEach((button) => {
        button.classList.toggle("on", Number(button.dataset.n) === state.timer);
      });
    }
    if (e.target.matches("[data-type]")) {
      ime.out = e.target.value;
      ime.cur = null;
      state.typed = e.target.value;
    }
    if (e.target.matches("[data-search]")) {
      state.listQuery = e.target.value;
      const q = state.listQuery.trim().toLowerCase();
      app.querySelectorAll(".word-row").forEach((row) => {
        const text = row.innerText.toLowerCase();
        row.style.display = !q || text.includes(q) ? "" : "none";
      });
    }
  });

  app.addEventListener("keydown", (e) => {
    if (e.target.matches("[data-type]") && e.key === "Enter") {
      e.preventDefault();
      app.querySelector("[data-act='check-type']")?.click();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (state.screen !== "play") return;
    if (e.target.matches("input")) return;
    if (state.mode === "flash" && e.key === " ") {
      e.preventDefault();
      if (!state.flipped) { state.flipped = true; stopTimer(); render(); }
    }
    if (state.mode === "auto" && e.key === " ") {
      e.preventDefault();
      app.querySelector("[data-act='auto-toggle']")?.click();
    }
    if (e.key === "1" && state.flipped && state.mode === "flash") {
      app.querySelector("[data-act='know']")?.click();
    }
    if (e.key === "2" && state.flipped && state.mode === "flash") {
      app.querySelector("[data-act='dont']")?.click();
    }
    if (["1", "2", "3", "4"].includes(e.key) && ["quiz", "speed"].includes(state.mode) && !state.locked) {
      app.querySelector(`[data-act='option'][data-i='${Number(e.key) - 1}']`)?.click();
    }
  });

  const saved = store();
  state.theme = saved.themeV2 || "dark";
  render();
})();
