(() => {
  'use strict';

  /* =========================================================
     1. Audio Synth (Zero external assets, instant tactile SFX)
     ========================================================= */
  class SoundEngine {
    constructor() {
      this.enabled = localStorage.getItem('1brain_sound') !== 'off';
      this.ctx = null;
    }

    ensureContext() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    tone(freq = 520, duration = 0.09, type = 'sine', gainVal = 0.12) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    tap() { this.tone(480, 0.06, 'triangle', 0.09); }
    good() {
      this.tone(587.33, 0.08, 'sine', 0.11);
      setTimeout(() => this.tone(880, 0.11, 'sine', 0.11), 55);
    }
    bad() {
      this.tone(210, 0.14, 'sawtooth', 0.09);
      setTimeout(() => this.tone(155, 0.16, 'sawtooth', 0.08), 80);
    }
    win() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        setTimeout(() => this.tone(f, 0.14, 'triangle', 0.11), i * 75);
      });
    }
    simon(idx) {
      const freqs = [329.63, 440.0, 554.37, 659.25];
      this.tone(freqs[idx % 4], 0.22, 'sine', 0.14);
    }
    toggle() {
      this.enabled = !this.enabled;
      localStorage.setItem('1brain_sound', this.enabled ? 'on' : 'off');
      if (this.enabled) this.good();
      return this.enabled;
    }
  }

  const sfx = new SoundEngine();

  /* =========================================================
     2. Storage & Brain Score Manager
     ========================================================= */
  const GAMES_META = {
    memory:  { title: '패턴 기억',      icon: '🧩', unit: '점' },
    math:    { title: '스피드 암산',    icon: '⚡', unit: '점' },
    odd:     { title: '다른 도형 찾기', icon: '🔍', unit: '점' },
    schulte: { title: '순서 터치',      icon: '🔢', unit: '점' },
    simon:   { title: '리듬 시퀀스',    icon: '🎵', unit: '점' },
    reflex:  { title: '순간 반응',      icon: '🚀', unit: '점' },
  };

  const STORAGE_KEY = '1brain_records_v1';

  function getTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function loadRecords() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          best: { memory: 0, math: 0, odd: 0, schulte: 0, simon: 0, reflex: 0, ...(parsed.best || {}) },
          totalPlays: parsed.totalPlays || 0,
          todayKey: parsed.todayKey || getTodayKey(),
          todayPlays: parsed.todayKey === getTodayKey() ? (parsed.todayPlays || 0) : 0,
        };
      }
    } catch (_) {}
    return {
      best: { memory: 0, math: 0, odd: 0, schulte: 0, simon: 0, reflex: 0 },
      totalPlays: 0,
      todayKey: getTodayKey(),
      todayPlays: 0,
    };
  }

  function saveRecords(rec) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rec));
    } catch (_) {}
  }

  let records = loadRecords();

  function calcBrainScore() {
    return Object.keys(GAMES_META).reduce((sum, key) => sum + Math.round(records.best[key] || 0), 0);
  }

  function calcBrainRank(totalScore) {
    if (totalScore >= 9000) return '초월 브레인';
    if (totalScore >= 6500) return '마스터 브레인';
    if (totalScore >= 4200) return '천재 브레인';
    if (totalScore >= 2400) return '고수 두뇌';
    if (totalScore >= 1200) return '성장 두뇌';
    if (totalScore >= 400)  return '활기 두뇌';
    return '새싹 두뇌';
  }

  function recordGameResult(gameId, score) {
    const today = getTodayKey();
    if (records.todayKey !== today) {
      records.todayKey = today;
      records.todayPlays = 0;
    }
    records.totalPlays += 1;
    records.todayPlays += 1;
    const isNewBest = score > (records.best[gameId] || 0);
    if (isNewBest) records.best[gameId] = score;
    saveRecords(records);
    renderHomeStats();
    return isNewBest;
  }

  /* =========================================================
     3. DOM References & Helpers
     ========================================================= */
  const $ = (id) => document.getElementById(id);

  const ui = {
    viewHome: $('view-home'),
    viewGame: $('view-game'),
    btnBack: $('btn-back'),
    brandBox: $('brand-box'),
    gameHeaderTitle: $('game-header-title'),
    btnInstall: $('btn-install'),
    btnStats: $('btn-stats'),
    btnSound: $('btn-sound'),
    iconSoundOn: $('icon-sound-on'),
    iconSoundOff: $('icon-sound-off'),
    homeBrainScore: $('home-brain-score'),
    homeBrainRank: $('home-brain-rank'),
    homeTodayCount: $('home-today-count'),
    homeInstallBanner: $('home-install-banner'),
    btnBannerInstall: $('btn-banner-install'),
    btnBannerClose: $('btn-banner-close'),

    hudLabel1: $('hud-label-1'),
    hudVal1: $('hud-val-1'),
    hudLabel2: $('hud-label-2'),
    hudVal2: $('hud-val-2'),
    hudLabel3: $('hud-label-3'),
    hudVal3: $('hud-val-3'),
    hudProgress: $('hud-progress-fill'),
    playArea: $('play-area'),

    modalResult: $('modal-result'),
    resultBadge: $('result-badge'),
    resultTitle: $('result-title'),
    resultScore: $('result-score'),
    resultNewBest: $('result-new-best'),
    resultMetrics: $('result-metrics'),
    btnResultHome: $('btn-result-home'),
    btnResultRetry: $('btn-result-retry'),

    modalStats: $('modal-stats'),
    btnStatsClose: $('btn-stats-close'),
    btnStatsOk: $('btn-stats-ok'),
    btnStatsReset: $('btn-stats-reset'),
    statsTotalScore: $('stats-total-score'),
    statsRank: $('stats-rank'),
    statsTotalPlays: $('stats-total-plays'),
    statsList: $('stats-list'),

    modalInstall: $('modal-install'),
    installModalSub: $('install-modal-sub'),
    installStepsBody: $('install-steps-body'),
    btnInstallClose: $('btn-install-close'),
    btnInstallOk: $('btn-install-ok'),
    btnCopyUrl: $('btn-copy-url'),

    toast: $('toast'),
  };

  let toastTimer = null;
  function showToast(msg, ms = 2400) {
    clearTimeout(toastTimer);
    ui.toast.textContent = msg;
    ui.toast.classList.remove('hidden');
    toastTimer = setTimeout(() => ui.toast.classList.add('hidden'), ms);
  }

  function updateSoundUI() {
    ui.iconSoundOn.classList.toggle('hidden', !sfx.enabled);
    ui.iconSoundOff.classList.toggle('hidden', sfx.enabled);
  }

  function renderHomeStats() {
    const score = calcBrainScore();
    ui.homeBrainScore.textContent = score.toLocaleString();
    ui.homeBrainRank.textContent = calcBrainRank(score);
    ui.homeTodayCount.textContent = `${records.todayPlays}회`;

    document.querySelectorAll('[data-best]').forEach((el) => {
      const key = el.getAttribute('data-best');
      el.textContent = `최고 ${(records.best[key] || 0).toLocaleString()}`;
    });
  }

  function setHud(l1, v1, l2, v2, l3, v3, progressPct = 100) {
    ui.hudLabel1.textContent = l1;
    ui.hudVal1.textContent = v1;
    ui.hudLabel2.textContent = l2;
    ui.hudVal2.textContent = v2;
    ui.hudLabel3.textContent = l3;
    ui.hudVal3.textContent = v3;
    ui.hudProgress.style.width = `${Math.max(0, Math.min(100, progressPct))}%`;
  }

  /* =========================================================
     4. PWA Service Worker (Update-Safe) + Easy Install Logic
     ========================================================= */
  let deferredInstallPrompt = null;

  function isStandaloneMode() {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  }

  function isIOSDevice() {
    const ua = navigator.userAgent || '';
    const isIOS = /iPad|iPhone|iPod/.test(ua);
    const isIPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    return isIOS || isIPadOS;
  }

  function isInAppBrowser() {
    const ua = navigator.userAgent || '';
    return /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line/i.test(ua);
  }

  function refreshInstallVisibility() {
    const installed = isStandaloneMode();
    const inGame = Boolean(currentGameId);
    ui.btnInstall.classList.toggle('hidden', installed || inGame);
    const bannerDismissed = sessionStorage.getItem('1brain_banner_closed') === '1';
    ui.homeInstallBanner.classList.toggle('hidden', installed || bannerDismissed);
  }

  function openInstallGuideModal() {
    let steps = [];
    ui.btnCopyUrl.classList.add('hidden');

    if (isInAppBrowser()) {
      ui.installModalSub.textContent = '인앱 브라우저에서는 기본 브라우저로 열어 설치하세요';
      ui.btnCopyUrl.classList.remove('hidden');
      steps = [
        '아래 <strong>주소 복사</strong> 버튼을 누르거나 우측 상단 메뉴(⋮)에서 <strong>외부 브라우저로 열기</strong>를 선택하세요.',
        'Android는 <strong>Chrome / 삼성 인터넷</strong>, iPhone·iPad는 <strong>Safari</strong>에서 주소를 열어주세요.',
        '상단의 <strong>간편설치</strong> 버튼을 누르면 홈 화면에 앱 아이콘이 바로 추가됩니다.',
      ];
    } else if (isIOSDevice()) {
      ui.installModalSub.textContent = 'iPhone · iPad Safari에서 2단계로 간편설치';
      steps = [
        'Safari 화면 하단(또는 iPad 상단 주소창 옆)의 <strong>공유 버튼(⬆️)</strong>을 탭하세요.',
        '메뉴를 살짝 올려 <strong>"홈 화면에 추가"</strong>를 선택한 뒤 오른쪽 위 <strong>"추가"</strong>를 누르세요.',
        '홈 화면에 생성된 <strong>1Brain 아이콘</strong>을 누르면 전체화면 앱으로 실행됩니다!',
      ];
    } else {
      ui.installModalSub.textContent = '브라우저 메뉴에서 홈 화면에 추가할 수 있습니다';
      steps = [
        '브라우저 주소창 우측의 <strong>설치 아이콘(⬇️)</strong> 또는 우측 상단 <strong>메뉴(⋮)</strong>를 탭하세요.',
        '<strong>"앱 설치"</strong> 또는 <strong>"홈 화면에 추가"</strong>를 선택하세요.',
        '설치 후 홈 화면의 <strong>1Brain</strong> 앱으로 언제든 전체화면으로 즐길 수 있습니다.',
      ];
    }

    ui.installStepsBody.innerHTML = steps
      .map(
        (html, i) => `
        <div class="install-step">
          <div class="install-step-num">${i + 1}</div>
          <div>${html}</div>
        </div>`
      )
      .join('');

    ui.modalInstall.classList.remove('hidden');
  }

  async function triggerEasyInstall() {
    if (isStandaloneMode()) {
      showToast('이미 앱 모드로 실행 중입니다!');
      return;
    }

    if (deferredInstallPrompt) {
      try {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
          showToast('1Brain 앱 설치가 시작되었습니다!');
          deferredInstallPrompt = null;
        }
      } catch (_) {
        openInstallGuideModal();
      }
    } else {
      openInstallGuideModal();
    }
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    refreshInstallVisibility();
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    refreshInstallVisibility();
    showToast('🎉 홈 화면에 1Brain 앱이 설치되었습니다!');
  });

  if (window.matchMedia) {
    window.matchMedia('(display-mode: standalone)').addEventListener?.('change', refreshInstallVisibility);
  }

  // Register update-friendly Service Worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      const hadController = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker
        .register('./sw.js', { scope: './', updateViaCache: 'none' })
        .then((reg) => {
          reg.update().catch(() => {});
          document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
              reg.update().catch(() => {});
            }
          });
        })
        .catch(() => {});

      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (hadController && !reloading) {
          reloading = true;
          window.location.reload();
        }
      });
    });
  }

  /* =========================================================
     5. Game Session Lifecycle & Timer Cleanup
     ========================================================= */
  let currentGameId = null;
  let activeCleanups = [];

  function registerTimer(id, isInterval = false) {
    activeCleanups.push(() => (isInterval ? clearInterval(id) : clearTimeout(id)));
    return id;
  }

  function clearGameSession() {
    activeCleanups.forEach((fn) => {
      try { fn(); } catch (_) {}
    });
    activeCleanups = [];
    ui.playArea.innerHTML = '';
  }

  function goHome() {
    clearGameSession();
    currentGameId = null;
    ui.modalResult.classList.add('hidden');
    ui.viewGame.classList.add('hidden');
    ui.viewHome.classList.remove('hidden');
    ui.btnBack.classList.add('hidden');
    ui.brandBox.classList.remove('hidden');
    ui.gameHeaderTitle.classList.add('hidden');
    refreshInstallVisibility();
    renderHomeStats();
  }

  function finishGame(gameId, score, badgeText, metrics) {
    clearGameSession();
    const safeScore = Math.max(0, Math.round(score));
    const isNewBest = recordGameResult(gameId, safeScore);
    sfx.win();

    ui.resultBadge.textContent = badgeText || '훈련 완료!';
    ui.resultTitle.textContent = `${GAMES_META[gameId].icon} ${GAMES_META[gameId].title}`;
    ui.resultScore.textContent = `${safeScore.toLocaleString()}점`;
    ui.resultNewBest.classList.toggle('hidden', !isNewBest || safeScore === 0);

    ui.resultMetrics.innerHTML = (metrics || [])
      .map(
        (m) => `
        <div class="metric-box">
          <span>${m.label}</span>
          <strong>${m.value}</strong>
        </div>`
      )
      .join('');

    ui.modalResult.classList.remove('hidden');
  }

  function startGame(gameId) {
    clearGameSession();
    currentGameId = gameId;
    ui.modalResult.classList.add('hidden');
    ui.viewHome.classList.add('hidden');
    ui.viewGame.classList.remove('hidden');
    ui.btnBack.classList.remove('hidden');
    ui.brandBox.classList.add('hidden');
    ui.gameHeaderTitle.textContent = `${GAMES_META[gameId].icon} ${GAMES_META[gameId].title}`;
    ui.gameHeaderTitle.classList.remove('hidden');
    refreshInstallVisibility();

    sfx.tap();
    GAME_RUNNERS[gameId]();
  }

  /* =========================================================
     6. Six Brain Training Games
     ========================================================= */

  // --- GAME 1: 패턴 기억 (Memory Matrix) ---
  function runMemoryGame() {
    let level = 1;
    let score = 0;
    let lives = 3;
    let maxLevel = 1;
    let accepting = false;
    let targetSet = new Set();
    let foundSet = new Set();

    ui.playArea.innerHTML = `
      <div class="stage-col">
        <div class="stage-prompt" id="mem-prompt">반짝이는 타일을 기억하세요!</div>
        <div class="board-stage">
          <div class="square-board" id="mem-board"></div>
        </div>
      </div>
    `;

    const promptEl = $('mem-prompt');
    const boardEl = $('mem-board');

    function updateHud() {
      const hearts = '❤️'.repeat(lives) + '🖤'.repeat(Math.max(0, 3 - lives));
      const progress = targetSet.size ? (foundSet.size / targetSet.size) * 100 : 100;
      setHud('점수', score.toLocaleString(), '단계', `Lv.${level}`, '생명', hearts, progress);
    }

    function startRound() {
      accepting = false;
      foundSet.clear();
      const gridSize = level <= 2 ? 3 : level <= 6 ? 4 : 5;
      const tileCount = Math.min(gridSize * gridSize - 2, 2 + level);

      targetSet = new Set();
      while (targetSet.size < tileCount) {
        targetSet.add(Math.floor(Math.random() * gridSize * gridSize));
      }

      boardEl.style.gridTemplateColumns = `repeat(${gridSize}, 1fr)`;
      boardEl.style.gridTemplateRows = `repeat(${gridSize}, 1fr)`;
      boardEl.innerHTML = '';

      const tiles = [];
      for (let i = 0; i < gridSize * gridSize; i++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mem-tile';
        btn.setAttribute('aria-label', `타일 ${i + 1}`);
        btn.addEventListener('click', () => handleTileClick(i, btn));
        boardEl.appendChild(btn);
        tiles.push(btn);
      }

      promptEl.textContent = `패턴을 잘 기억하세요! (${tileCount}개)`;
      updateHud();

      registerTimer(setTimeout(() => {
        targetSet.forEach((idx) => tiles[idx].classList.add('preview'));
        sfx.tap();
      }, 320));

      const showDuration = Math.max(850, 1450 - level * 50);
      registerTimer(setTimeout(() => {
        tiles.forEach((t) => t.classList.remove('preview'));
        accepting = true;
        promptEl.textContent = `기억한 타일을 터치하세요 (${foundSet.size}/${targetSet.size})`;
      }, 320 + showDuration));
    }

    function handleTileClick(idx, btn) {
      if (!accepting || foundSet.has(idx) || btn.classList.contains('wrong')) return;

      if (targetSet.has(idx)) {
        foundSet.add(idx);
        btn.classList.add('correct');
        score += 20 + level * 10;
        sfx.good();
        updateHud();

        if (foundSet.size === targetSet.size) {
          accepting = false;
          score += 50 * level;
          level += 1;
          maxLevel = Math.max(maxLevel, level);
          promptEl.textContent = '완벽해요! 다음 단계로 이동합니다';
          updateHud();
          registerTimer(setTimeout(startRound, 700));
        } else {
          promptEl.textContent = `기억한 타일을 터치하세요 (${foundSet.size}/${targetSet.size})`;
        }
      } else {
        btn.classList.add('wrong');
        lives -= 1;
        sfx.bad();
        updateHud();

        if (lives <= 0) {
          accepting = false;
          // Briefly reveal missed targets
          const tiles = boardEl.querySelectorAll('.mem-tile');
          targetSet.forEach((tIdx) => {
            if (!foundSet.has(tIdx)) tiles[tIdx].classList.add('preview');
          });
          registerTimer(setTimeout(() => {
            finishGame('memory', score, '공간 기억 훈련 완료', [
              { label: '도달 단계', value: `Lv.${maxLevel}` },
              { label: '최종 점수', value: `${score.toLocaleString()}점` },
            ]);
          }, 750));
        }
      }
    }

    startRound();
  }

  // --- GAME 2: 스피드 암산 (Speed Math) ---
  function runMathGame() {
    const TOTAL_SEC = 60;
    let timeLeft = TOTAL_SEC;
    let score = 0;
    let solved = 0;
    let streak = 0;
    let bestStreak = 0;
    let answer = 0;
    let locked = false;

    ui.playArea.innerHTML = `
      <div class="quiz-stage">
        <div class="quiz-card" id="math-card">
          <div class="quiz-rule-pill">정답을 빠르게 선택하세요</div>
          <div class="quiz-question" id="math-q">0 + 0</div>
          <div class="quiz-combo" id="math-combo"></div>
        </div>
        <div class="options-grid" id="math-options"></div>
      </div>
    `;

    const cardEl = $('math-card');
    const qEl = $('math-q');
    const comboEl = $('math-combo');
    const optEl = $('math-options');

    function updateHud() {
      setHud('점수', score.toLocaleString(), '남은시간', `${timeLeft}초`, '콤보', `${streak}연속`, (timeLeft / TOTAL_SEC) * 100);
    }

    function nextProblem() {
      locked = false;
      const tier = Math.min(4, Math.floor(solved / 5));
      const ops = tier === 0 ? ['+', '-'] : tier === 1 ? ['+', '-', '×'] : ['+', '-', '×', '÷'];
      const op = ops[Math.floor(Math.random() * ops.length)];

      let a, b;
      if (op === '+') {
        const max = 14 + tier * 12;
        a = 3 + Math.floor(Math.random() * max);
        b = 3 + Math.floor(Math.random() * max);
        answer = a + b;
      } else if (op === '-') {
        const max = 18 + tier * 12;
        a = 8 + Math.floor(Math.random() * max);
        b = 2 + Math.floor(Math.random() * (a - 1));
        answer = a - b;
      } else if (op === '×') {
        a = 2 + Math.floor(Math.random() * (6 + tier * 2));
        b = 2 + Math.floor(Math.random() * 9);
        answer = a * b;
      } else {
        b = 2 + Math.floor(Math.random() * 8);
        answer = 2 + Math.floor(Math.random() * (6 + tier * 2));
        a = b * answer;
      }

      qEl.textContent = `${a} ${op} ${b} = ?`;
      comboEl.textContent = streak >= 2 ? `🔥 ${streak} 콤보! (+${Math.min(50, streak * 5)} 보너스)` : '';

      const choices = new Set([answer]);
      let guard = 0;
      while (choices.size < 4 && guard < 60) {
        guard++;
        const deltaPool = [-10, -5, -3, -2, -1, 1, 2, 3, 5, 10];
        const cand = answer + deltaPool[Math.floor(Math.random() * deltaPool.length)];
        if (cand >= 0 && cand !== answer) choices.add(cand);
      }

      const shuffled = [...choices].sort(() => Math.random() - 0.5);
      optEl.innerHTML = '';
      shuffled.forEach((val) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'option-btn';
        btn.textContent = val;
        btn.addEventListener('click', () => handleChoice(val));
        optEl.appendChild(btn);
      });
    }

    function flash(cls) {
      cardEl.classList.remove('flash-ok', 'flash-bad');
      void cardEl.offsetWidth;
      cardEl.classList.add(cls);
      registerTimer(setTimeout(() => cardEl.classList.remove(cls), 220));
    }

    function handleChoice(val) {
      if (locked) return;
      locked = true;
      if (val === answer) {
        solved += 1;
        streak += 1;
        bestStreak = Math.max(bestStreak, streak);
        score += 50 + Math.min(50, streak * 5);
        sfx.good();
        flash('flash-ok');
      } else {
        streak = 0;
        score = Math.max(0, score - 20);
        sfx.bad();
        flash('flash-bad');
      }
      updateHud();
      registerTimer(setTimeout(nextProblem, 130));
    }

    updateHud();
    nextProblem();

    registerTimer(
      setInterval(() => {
        timeLeft -= 1;
        updateHud();
        if (timeLeft <= 0) {
          finishGame('math', score, '스피드 암산 완료', [
            { label: '정답 수', value: `${solved}문제` },
            { label: '최대 콤보', value: `${bestStreak}연속` },
          ]);
        }
      }, 1000),
      true
    );
  }

  // --- GAME 3: 다른 도형 찾기 (Odd Shape Finder) ---
  function runOddGame() {
    const TOTAL_SEC = 45;
    const PALETTE = ['#38bdf8', '#fb7185', '#34d399', '#fbbf24', '#a78bfa', '#60a5fa'];

    const wrapSvg = (inner) => `<svg viewBox="0 0 64 64" aria-hidden="true">${inner}</svg>`;

    const PUZZLE_BUILDERS = [
      // 1. 화살표 방향 차이
      (color) => {
        const angles = [0, 90, 180, 270];
        const baseDeg = angles[Math.floor(Math.random() * 4)];
        const oddDeg = (baseDeg + (Math.random() < 0.5 ? 90 : 180)) % 360;
        const draw = (deg) =>
          wrapSvg(
            `<g transform="rotate(${deg} 32 32)" stroke="${color}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" fill="none">
              <line x1="32" y1="50" x2="32" y2="16"/>
              <polyline points="18,28 32,14 46,28"/>
            </g>`
          );
        return { normal: draw(baseDeg), odd: draw(oddDeg), hint: '방향이 다른 화살표를 찾으세요!' };
      },
      // 2. 원 vs 둥근 사각형
      (color) => {
        const circleSvg = wrapSvg(`<circle cx="32" cy="32" r="20" fill="none" stroke="${color}" stroke-width="6"/>`);
        const rectSvg = wrapSvg(`<rect x="13" y="13" width="38" height="38" rx="9" fill="none" stroke="${color}" stroke-width="6"/>`);
        const swap = Math.random() < 0.5;
        return {
          normal: swap ? circleSvg : rectSvg,
          odd: swap ? rectSvg : circleSvg,
          hint: '모양이 다른 도형을 찾으세요!',
        };
      },
      // 3. 중앙 점 유무
      (color) => {
        const withDot = wrapSvg(
          `<circle cx="32" cy="32" r="20" fill="none" stroke="${color}" stroke-width="5.5"/>
           <circle cx="32" cy="32" r="6" fill="${color}"/>`
        );
        const hollow = wrapSvg(
          `<circle cx="32" cy="32" r="20" fill="none" stroke="${color}" stroke-width="5.5"/>`
        );
        const swap = Math.random() < 0.5;
        return {
          normal: swap ? withDot : hollow,
          odd: swap ? hollow : withDot,
          hint: '안쪽 모양이 다른 하나를 찾으세요!',
        };
      },
      // 4. 십자(+) vs 엑스(×)
      (color) => {
        const draw = (deg) =>
          wrapSvg(
            `<g transform="rotate(${deg} 32 32)" stroke="${color}" stroke-width="6.5" stroke-linecap="round">
              <line x1="32" y1="14" x2="32" y2="50"/>
              <line x1="14" y1="32" x2="50" y2="32"/>
            </g>`
          );
        const swap = Math.random() < 0.5;
        return {
          normal: draw(swap ? 0 : 45),
          odd: draw(swap ? 45 : 0),
          hint: '각도가 다른 기호를 찾으세요!',
        };
      },
      // 5. 반원(초승달) 회전
      (color) => {
        const angles = [0, 90, 180, 270];
        const baseDeg = angles[Math.floor(Math.random() * 4)];
        const oddDeg = (baseDeg + 180) % 360;
        const draw = (deg) =>
          wrapSvg(
            `<g transform="rotate(${deg} 32 32)">
              <path d="M32 12 A20 20 0 0 1 32 52 Z" fill="${color}"/>
              <circle cx="32" cy="32" r="20" fill="none" stroke="${color}" stroke-width="4.5"/>
            </g>`
          );
        return { normal: draw(baseDeg), odd: draw(oddDeg), hint: '채워진 방향이 다른 하나를 찾으세요!' };
      },
      // 6. 모서리 점 위치 차이
      (color) => {
        const corners = [
          [22, 22],
          [42, 22],
          [42, 42],
          [22, 42],
        ];
        const baseIdx = Math.floor(Math.random() * 4);
        const oddIdx = (baseIdx + 1 + Math.floor(Math.random() * 3)) % 4;
        const draw = ([cx, cy]) =>
          wrapSvg(
            `<rect x="12" y="12" width="40" height="40" rx="8" fill="none" stroke="${color}" stroke-width="4.5"/>
             <circle cx="${cx}" cy="${cy}" r="5.5" fill="${color}"/>`
          );
        return { normal: draw(corners[baseIdx]), odd: draw(corners[oddIdx]), hint: '점의 위치가 다른 하나를 찾으세요!' };
      },
      // 7. 열린 원(C) vs 닫힌 원(O)
      (color) => {
        const deg = [0, 90, 180, 270][Math.floor(Math.random() * 4)];
        const openArc = wrapSvg(
          `<g transform="rotate(${deg} 32 32)">
            <path d="M46 18 A20 20 0 1 0 46 46" fill="none" stroke="${color}" stroke-width="6" stroke-linecap="round"/>
          </g>`
        );
        const closed = wrapSvg(`<circle cx="32" cy="32" r="20" fill="none" stroke="${color}" stroke-width="6"/>`);
        const swap = Math.random() < 0.5;
        return {
          normal: swap ? closed : openArc,
          odd: swap ? openArc : closed,
          hint: '끊어진(또는 닫힌) 원을 찾으세요!',
        };
      },
      // 8. 삼각형 vs 마름모
      (color) => {
        const tri = wrapSvg(`<polygon points="32,12 52,48 12,48" fill="none" stroke="${color}" stroke-width="5.5" stroke-linejoin="round"/>`);
        const dia = wrapSvg(`<polygon points="32,11 53,32 32,53 11,32" fill="none" stroke="${color}" stroke-width="5.5" stroke-linejoin="round"/>`);
        const swap = Math.random() < 0.5;
        return {
          normal: swap ? tri : dia,
          odd: swap ? dia : tri,
          hint: '하나만 다른 도형을 찾으세요!',
        };
      },
    ];

    let timeLeft = TOTAL_SEC;
    let score = 0;
    let found = 0;
    let streak = 0;
    let bestStreak = 0;
    let lastPatternIdx = -1;
    let locked = false;

    ui.playArea.innerHTML = `
      <div class="stage-col">
        <div class="stage-prompt" id="odd-prompt">하나만 다른 도형을 찾으세요!</div>
        <div class="board-stage">
          <div class="square-board" id="odd-board"></div>
        </div>
      </div>
    `;

    const promptEl = $('odd-prompt');
    const boardEl = $('odd-board');

    function updateHud() {
      setHud('점수', score.toLocaleString(), '남은시간', `${timeLeft}초`, '콤보', `${streak}연속`, (timeLeft / TOTAL_SEC) * 100);
    }

    function nextPuzzle() {
      locked = false;
      const gridSize = found < 2 ? 3 : found < 6 ? 4 : found < 11 ? 5 : 6;
      const total = gridSize * gridSize;

      let pIdx = Math.floor(Math.random() * PUZZLE_BUILDERS.length);
      if (pIdx === lastPatternIdx) pIdx = (pIdx + 1) % PUZZLE_BUILDERS.length;
      lastPatternIdx = pIdx;

      const color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
      const puzzle = PUZZLE_BUILDERS[pIdx](color);
      const oddIndex = Math.floor(Math.random() * total);

      promptEl.textContent = streak >= 3 ? `🔥 ${streak}콤보! ${puzzle.hint}` : puzzle.hint;
      boardEl.style.gridTemplateColumns = `repeat(${gridSize}, 1fr)`;
      boardEl.style.gridTemplateRows = `repeat(${gridSize}, 1fr)`;
      boardEl.innerHTML = '';

      for (let i = 0; i < total; i++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'odd-tile';
        btn.setAttribute('aria-label', `도형 ${i + 1}`);
        btn.innerHTML = i === oddIndex ? puzzle.odd : puzzle.normal;
        btn.addEventListener('click', () => {
          if (locked) return;
          if (i === oddIndex) {
            locked = true;
            btn.classList.add('correct');
            found += 1;
            streak += 1;
            bestStreak = Math.max(bestStreak, streak);
            score += 70 + gridSize * 15 + Math.min(80, streak * 8);
            sfx.good();
            updateHud();
            registerTimer(setTimeout(nextPuzzle, 170));
          } else {
            streak = 0;
            score = Math.max(0, score - 20);
            sfx.bad();
            btn.classList.add('wrong');
            updateHud();
            registerTimer(setTimeout(() => btn.classList.remove('wrong'), 240));
          }
        });
        boardEl.appendChild(btn);
      }
    }

    updateHud();
    nextPuzzle();

    registerTimer(
      setInterval(() => {
        timeLeft -= 1;
        updateHud();
        if (timeLeft <= 0) {
          finishGame('odd', score, '시각 관찰력 훈련 완료', [
            { label: '찾은 개수', value: `${found}개` },
            { label: '최대 콤보', value: `${bestStreak}연속` },
          ]);
        }
      }, 1000),
      true
    );
  }

  // --- GAME 4: 순서 터치 (Number Blitz / Schulte Table) ---
  function runSchulteGame() {
    const STAGES = [
      { size: 3, label: '3×3 워밍업' },
      { size: 4, label: '4×4 챌린지' },
      { size: 5, label: '5×5 마스터' },
    ];
    let stageIdx = 0;
    let nextNum = 1;
    let mistakes = 0;
    let totalScore = 0;
    const startMs = performance.now();

    ui.playArea.innerHTML = `
      <div class="stage-col">
        <div class="stage-prompt" id="schulte-prompt">1부터 순서대로 빠르게 터치!</div>
        <div class="board-stage">
          <div class="square-board" id="schulte-board"></div>
        </div>
      </div>
    `;

    const promptEl = $('schulte-prompt');
    const boardEl = $('schulte-board');

    function elapsedSec() {
      return ((performance.now() - startMs) / 1000).toFixed(1);
    }

    function updateHud() {
      const size = STAGES[stageIdx].size;
      const total = size * size;
      const pct = ((nextNum - 1) / total) * 100;
      setHud('찾을 숫자', String(nextNum), '스테이지', `${stageIdx + 1}/3`, '경과시간', `${elapsedSec()}초`, pct);
    }

    function buildStage() {
      const { size, label } = STAGES[stageIdx];
      const total = size * size;
      nextNum = 1;
      promptEl.textContent = `${label} — 1부터 ${total}까지 터치하세요`;

      const nums = Array.from({ length: total }, (_, i) => i + 1).sort(() => Math.random() - 0.5);
      boardEl.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
      boardEl.style.gridTemplateRows = `repeat(${size}, 1fr)`;
      boardEl.innerHTML = '';

      nums.forEach((n) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'schulte-cell';
        btn.textContent = n;
        btn.addEventListener('click', () => {
          if (n === nextNum) {
            btn.classList.add('done');
            sfx.tap();
            nextNum += 1;
            if (nextNum > total) {
              sfx.good();
              stageIdx += 1;
              if (stageIdx >= STAGES.length) {
                const sec = (performance.now() - startMs) / 1000;
                totalScore = Math.max(200, Math.round(2400 - sec * 24 - mistakes * 60));
                finishGame('schulte', totalScore, '시각 탐색 훈련 완료', [
                  { label: '총 소요시간', value: `${sec.toFixed(1)}초` },
                  { label: '실수 횟수', value: `${mistakes}회` },
                ]);
              } else {
                buildStage();
              }
            } else {
              updateHud();
            }
          } else {
            mistakes += 1;
            sfx.bad();
            btn.classList.add('wrong');
            registerTimer(setTimeout(() => btn.classList.remove('wrong'), 240));
          }
        });
        boardEl.appendChild(btn);
      });

      updateHud();
    }

    buildStage();
    registerTimer(setInterval(updateHud, 100), true);
  }

  // --- GAME 5: 리듬 시퀀스 (Simon Pulse) ---
  function runSimonGame() {
    let sequence = [];
    let userIndex = 0;
    let round = 0;
    let score = 0;
    let accepting = false;

    ui.playArea.innerHTML = `
      <div class="stage-col">
        <div class="stage-prompt" id="simon-prompt">빛과 소리의 순서를 기억하세요!</div>
        <div class="board-stage">
          <div class="square-board simon-board" id="simon-board">
            <button type="button" class="simon-pad pad-0" data-pad="0">◆</button>
            <button type="button" class="simon-pad pad-1" data-pad="1">●</button>
            <button type="button" class="simon-pad pad-2" data-pad="2">▲</button>
            <button type="button" class="simon-pad pad-3" data-pad="3">★</button>
          </div>
        </div>
      </div>
    `;

    const promptEl = $('simon-prompt');
    const pads = Array.from(document.querySelectorAll('.simon-pad'));

    function updateHud() {
      const pct = sequence.length ? (userIndex / sequence.length) * 100 : 0;
      setHud('점수', score.toLocaleString(), '라운드', `${round}단계`, '진행', `${userIndex}/${sequence.length}`, pct);
    }

    function flashPad(idx, duration = 360) {
      const pad = pads[idx];
      pad.classList.add('lit');
      sfx.simon(idx);
      registerTimer(setTimeout(() => pad.classList.remove('lit'), duration));
    }

    function nextRound() {
      accepting = false;
      round += 1;
      userIndex = 0;
      sequence.push(Math.floor(Math.random() * 4));
      promptEl.textContent = `순서를 잘 보세요... (${sequence.length}개)`;
      updateHud();

      const stepGap = Math.max(380, 620 - round * 18);
      sequence.forEach((padIdx, i) => {
        registerTimer(setTimeout(() => flashPad(padIdx, Math.min(340, stepGap - 110)), 450 + i * stepGap));
      });

      registerTimer(setTimeout(() => {
        accepting = true;
        promptEl.textContent = '이제 순서대로 터치하세요!';
      }, 450 + sequence.length * stepGap));
    }

    pads.forEach((pad) => {
      pad.addEventListener('click', () => {
        if (!accepting) return;
        const idx = Number(pad.getAttribute('data-pad'));
        flashPad(idx, 180);

        if (idx === sequence[userIndex]) {
          userIndex += 1;
          score += 30 + round * 10;
          updateHud();

          if (userIndex === sequence.length) {
            accepting = false;
            score += round * 40;
            promptEl.textContent = '정답! 다음 순서가 추가됩니다';
            updateHud();
            registerTimer(setTimeout(nextRound, 750));
          }
        } else {
          accepting = false;
          sfx.bad();
          promptEl.textContent = '앗, 순서가 틀렸어요!';
          registerTimer(setTimeout(() => {
            finishGame('simon', score, '작업 기억 훈련 완료', [
              { label: '성공 라운드', value: `${Math.max(0, round - 1)}단계` },
              { label: '기억 길이', value: `${Math.max(0, sequence.length - 1)}개` },
            ]);
          }, 650));
        }
      });
    });

    nextRound();
  }

  // --- GAME 6: 순간 반응 (Reflex Spark) ---
  function runReflexGame() {
    const TOTAL_ROUNDS = 5;
    let round = 0;
    let times = [];
    let state = 'idle'; // idle | wait | go | early | roundDone
    let goStartMs = 0;
    let waitTimerId = null;

    ui.playArea.innerHTML = `
      <button type="button" class="reflex-zone state-idle" id="reflex-zone">
        <div class="reflex-emoji" id="reflex-emoji">🚀</div>
        <div class="reflex-main" id="reflex-main">화면 터치로 시작</div>
        <div class="reflex-sub" id="reflex-sub">초록색으로 바뀌는 순간 바로 터치하세요 (총 5회)</div>
      </button>
    `;

    const zone = $('reflex-zone');
    const emojiEl = $('reflex-emoji');
    const mainEl = $('reflex-main');
    const subEl = $('reflex-sub');

    function avgMs() {
      if (!times.length) return 0;
      return Math.round(times.reduce((a, b) => a + b, 0) / times.length);
    }

    function updateHud() {
      const avg = times.length ? `${avgMs()}ms` : '-';
      const best = times.length ? `${Math.min(...times)}ms` : '-';
      setHud('진행', `${times.length}/${TOTAL_ROUNDS}`, '평균반응', avg, '최고속도', best, (times.length / TOTAL_ROUNDS) * 100);
    }

    function setZone(nextState, emoji, main, sub) {
      state = nextState;
      zone.className = `reflex-zone state-${nextState}`;
      emojiEl.textContent = emoji;
      mainEl.textContent = main;
      subEl.textContent = sub;
    }

    function beginWait() {
      clearTimeout(waitTimerId);
      setZone('wait', '🔴', '기다리세요...', '초록색이 될 때까지 누르지 마세요');
      const delay = 1400 + Math.random() * 2400;
      waitTimerId = registerTimer(
        setTimeout(() => {
          goStartMs = performance.now();
          sfx.tone(880, 0.08, 'sine', 0.12);
          setZone('go', '🟢', '지금 터치!', '최대한 빠르게 누르세요!');
        }, delay)
      );
    }

    zone.addEventListener('pointerdown', (e) => {
      e.preventDefault();

      if (state === 'idle' || state === 'early' || state === 'done') {
        sfx.tap();
        beginWait();
      } else if (state === 'wait') {
        clearTimeout(waitTimerId);
        sfx.bad();
        setZone('early', '⚠️', '너무 빨랐어요!', '초록 신호를 보고 눌러야 합니다. 다시 터치하세요');
      } else if (state === 'go') {
        const ms = Math.max(90, Math.round(performance.now() - goStartMs));
        times.push(ms);
        round += 1;
        sfx.good();
        updateHud();

        if (round >= TOTAL_ROUNDS) {
          const avg = avgMs();
          const best = Math.min(...times);
          const score = Math.max(150, Math.round(2200 - avg * 3.8));
          const grade = avg < 230 ? '번개 반사신경 ⚡' : avg < 290 ? '매우 빠름 🚀' : avg < 360 ? '우수함 👍' : '꾸준히 훈련중 💪';
          finishGame('reflex', score, grade, [
            { label: '평균 반응속도', value: `${avg} ms` },
            { label: '최고 반응속도', value: `${best} ms` },
          ]);
        } else {
          setZone('done', '⚡', `${ms} ms`, `${round}/${TOTAL_ROUNDS} 완료! 터치하여 다음 라운드`);
        }
      }
    });

    updateHud();
  }

  const GAME_RUNNERS = {
    memory: runMemoryGame,
    math: runMathGame,
    odd: runOddGame,
    schulte: runSchulteGame,
    simon: runSimonGame,
    reflex: runReflexGame,
  };

  /* =========================================================
     7. Event Bindings & Init
     ========================================================= */
  document.querySelectorAll('.game-card').forEach((card) => {
    card.addEventListener('click', () => {
      const id = card.getAttribute('data-game');
      if (id && GAME_RUNNERS[id]) startGame(id);
    });
  });

  ui.btnBack.addEventListener('click', () => {
    sfx.tap();
    goHome();
  });

  ui.btnResultHome.addEventListener('click', () => {
    sfx.tap();
    goHome();
  });

  ui.btnResultRetry.addEventListener('click', () => {
    if (currentGameId) startGame(currentGameId);
  });

  ui.btnSound.addEventListener('click', () => {
    sfx.toggle();
    updateSoundUI();
    showToast(sfx.enabled ? '효과음 켜짐' : '효과음 꺼짐', 1400);
  });

  // Stats modal
  function openStatsModal() {
    sfx.tap();
    const total = calcBrainScore();
    ui.statsTotalScore.textContent = total.toLocaleString();
    ui.statsRank.textContent = calcBrainRank(total);
    ui.statsTotalPlays.textContent = `${records.totalPlays}회`;

    ui.statsList.innerHTML = Object.entries(GAMES_META)
      .map(
        ([key, meta]) => `
        <div class="stat-row">
          <div class="stat-row-left"><span>${meta.icon}</span><span>${meta.title}</span></div>
          <div class="stat-row-right">${(records.best[key] || 0).toLocaleString()}${meta.unit}</div>
        </div>`
      )
      .join('');

    ui.modalStats.classList.remove('hidden');
  }

  ui.btnStats.addEventListener('click', openStatsModal);
  ui.btnStatsClose.addEventListener('click', () => ui.modalStats.classList.add('hidden'));
  ui.btnStatsOk.addEventListener('click', () => ui.modalStats.classList.add('hidden'));
  ui.btnStatsReset.addEventListener('click', () => {
    if (!window.confirm('저장된 모든 최고 기록과 두뇌 지수를 초기화할까요?')) return;
    localStorage.removeItem(STORAGE_KEY);
    records = loadRecords();
    renderHomeStats();
    openStatsModal();
    showToast('모든 기록이 초기화되었습니다.');
  });

  // Easy install buttons
  ui.btnInstall.addEventListener('click', triggerEasyInstall);
  ui.btnBannerInstall.addEventListener('click', triggerEasyInstall);
  ui.btnBannerClose.addEventListener('click', () => {
    sessionStorage.setItem('1brain_banner_closed', '1');
    ui.homeInstallBanner.classList.add('hidden');
  });
  ui.btnInstallClose.addEventListener('click', () => ui.modalInstall.classList.add('hidden'));
  ui.btnInstallOk.addEventListener('click', () => ui.modalInstall.classList.add('hidden'));
  ui.btnCopyUrl.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('주소가 복사되었습니다! 브라우저에 붙여넣으세요.');
    } catch (_) {
      showToast('주소창의 링크를 직접 복사해 주세요.');
    }
  });

  // Backdrop click close for non-result modals
  [ui.modalStats, ui.modalInstall].forEach((modal) => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });
  });

  // Init UI
  updateSoundUI();
  renderHomeStats();
  refreshInstallVisibility();
})();
