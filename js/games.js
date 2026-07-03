/**
 * CamuRenew — Simple educational games
 */
const Games = (() => {
  const VOCAB = [
    { word: 'Ephemeral', def: 'Lasting for a very short time' },
    { word: 'Benevolent', def: 'Well-meaning and kindly' },
    { word: 'Catalyst', def: 'Something that speeds up a reaction or change' },
    { word: 'Diligent', def: 'Showing care and effort in work' },
    { word: 'Empirical', def: 'Based on observation or experience' },
    { word: 'Hypothesis', def: 'A proposed explanation to be tested' },
    { word: 'Ambiguous', def: 'Open to more than one interpretation' },
    { word: 'Pragmatic', def: 'Dealing with things practically' },
    { word: 'Resilient', def: 'Able to recover quickly from difficulty' },
    { word: 'Synthesis', def: 'Combining parts into a whole' }
  ];

  const MEMORY_SYMBOLS = ['📚', '✏️', '🔬', '🎓', '💡', '📝', '🧪', '📐'];

  let activeGame = null;

  function updateBestScores(scores) {
    const mathEl = document.getElementById('best-math');
    const vocabEl = document.getElementById('best-vocab');
    const memEl = document.getElementById('best-memory');
    if (mathEl) mathEl.textContent = scores.math > 0 ? `Best: ${scores.math} pts` : 'Best: —';
    if (vocabEl) vocabEl.textContent = scores.vocab > 0 ? `Best: ${scores.vocab}/${VOCAB.length}` : 'Best: —';
    if (memEl) memEl.textContent = scores.memory < 999 ? `Best: ${scores.memory} moves` : 'Best: — moves';
  }

  function showHub() {
    document.getElementById('games-hub').classList.remove('hidden');
    document.getElementById('game-area').classList.add('hidden');
    document.getElementById('game-area').innerHTML = '';
    activeGame = null;
  }

  function showGameArea(title, html) {
    document.getElementById('games-hub').classList.add('hidden');
    const area = document.getElementById('game-area');
    area.classList.remove('hidden');
    area.innerHTML = `
      <div class="game-header">
        <h3>${title}</h3>
        <div style="display:flex;gap:8px;align-items:center">
          <span class="game-score" id="game-live-score"></span>
          <button class="btn btn-sm btn-ghost" id="game-back-btn">← Back</button>
        </div>
      </div>
      ${html}`;
    document.getElementById('game-back-btn').onclick = showHub;
  }

  // ── Math Quiz ──
  function startMath(data, persist, showToast) {
    activeGame = 'math';
    let score = 0;
    let streak = 0;
    let question = null;

    showGameArea('Math Quiz', `
      <p style="text-align:center;color:var(--text-muted);font-size:0.9rem">Answer as many as you can in 60 seconds!</p>
      <div class="game-question" id="math-q">Ready?</div>
      <div class="game-options" id="math-options"></div>
      <div class="game-feedback" id="math-feedback"></div>
      <button class="btn btn-primary btn-block" id="math-start" style="margin-top:16px">Start Quiz</button>`);

    const qEl = document.getElementById('math-q');
    const optsEl = document.getElementById('math-options');
    const fbEl = document.getElementById('math-feedback');
    const scoreEl = document.getElementById('game-live-score');
    const startBtn = document.getElementById('math-start');

    function genQuestion() {
      const ops = ['+', '-', '×'];
      const op = ops[Math.floor(Math.random() * ops.length)];
      let a, b, answer;
      if (op === '+') { a = rand(5, 50); b = rand(5, 50); answer = a + b; }
      else if (op === '-') { a = rand(10, 60); b = rand(1, a); answer = a - b; }
      else { a = rand(2, 12); b = rand(2, 12); answer = a * b; }
      const wrong = new Set();
      while (wrong.size < 3) {
        const w = answer + rand(-8, 8);
        if (w !== answer && w >= 0) wrong.add(w);
      }
      const options = shuffle([answer, ...wrong]);
      return { text: `${a} ${op} ${b} = ?`, answer, options };
    }

    function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

    function shuffle(arr) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    }

    function renderQuestion() {
      question = genQuestion();
      qEl.textContent = question.text;
      fbEl.textContent = '';
      optsEl.innerHTML = question.options.map((o) =>
        `<button class="game-option" data-val="${o}">${o}</button>`).join('');
      optsEl.querySelectorAll('.game-option').forEach((btn) => {
        btn.onclick = () => {
          if (btn.classList.contains('correct') || btn.classList.contains('wrong')) return;
          const val = parseInt(btn.dataset.val);
          const correct = val === question.answer;
          btn.classList.add(correct ? 'correct' : 'wrong');
          optsEl.querySelectorAll('.game-option').forEach((b) => {
            if (parseInt(b.dataset.val) === question.answer) b.classList.add('correct');
            b.disabled = true;
          });
          if (correct) {
            streak++;
            score += 10 + streak * 2;
            fbEl.textContent = streak > 2 ? `🔥 ${streak} streak!` : '✓ Correct!';
            fbEl.style.color = 'var(--success)';
          } else {
            streak = 0;
            fbEl.textContent = `✗ Answer was ${question.answer}`;
            fbEl.style.color = 'var(--danger)';
          }
          scoreEl.textContent = `${score} pts`;
          setTimeout(renderQuestion, 700);
        };
      });
    }

    startBtn.onclick = () => {
      score = 0; streak = 0;
      scoreEl.textContent = '0 pts';
      startBtn.remove();
      renderQuestion();
      let timeLeft = 60;
      const timer = setInterval(() => {
        timeLeft--;
        fbEl.textContent = `⏱ ${timeLeft}s remaining`;
        fbEl.style.color = 'var(--text-muted)';
        if (timeLeft <= 0) {
          clearInterval(timer);
          optsEl.innerHTML = '';
          qEl.textContent = 'Time\'s up!';
          if (score > (data.gameScores.math || 0)) {
            data.gameScores.math = score;
            persist();
            updateBestScores(data.gameScores);
          }
          fbEl.innerHTML = `<div class="game-result"><h4>Score: ${score}</h4><p>${score > (data.gameScores.math || 0) ? '🏆 New best!' : 'Good effort!'}</p>
            <button class="btn btn-primary" id="math-retry" style="margin-top:12px">Play Again</button></div>`;
          document.getElementById('math-retry').onclick = () => startMath(data, persist, showToast);
        }
      }, 1000);
    };
  }

  // ── Vocab Flashcards ──
  function startVocab(data, persist, showToast) {
    activeGame = 'vocab';
    let index = 0;
    let known = 0;
    const cards = shuffle([...VOCAB]);

    showGameArea('Vocab Flashcards', `
      <p class="flashcard-hint">Click the card to flip · Mark whether you knew it</p>
      <div class="flashcard" id="flashcard">
        <div class="flashcard-inner">
          <div class="flashcard-front" id="fc-front"></div>
          <div class="flashcard-back" id="fc-back"></div>
        </div>
      </div>
      <div class="flashcard-nav">
        <button class="btn btn-ghost" id="fc-prev">← Prev</button>
        <span id="fc-progress" style="line-height:36px;font-weight:600"></span>
        <button class="btn btn-ghost" id="fc-next">Next →</button>
      </div>
      <div style="display:flex;gap:8px;justify-content:center;margin-top:12px">
        <button class="btn btn-sm btn-danger" id="fc-didnt">Didn't know</button>
        <button class="btn btn-sm btn-primary" id="fc-knew">Got it!</button>
      </div>
      <div class="game-feedback" id="vocab-feedback"></div>`);

    const fc = document.getElementById('flashcard');
    const front = document.getElementById('fc-front');
    const back = document.getElementById('fc-back');
    const progress = document.getElementById('fc-progress');
    const scoreEl = document.getElementById('game-live-score');
    scoreEl.textContent = `0 / ${cards.length}`;

    function render() {
      fc.classList.remove('flipped');
      front.textContent = cards[index].word;
      back.textContent = cards[index].def;
      progress.textContent = `${index + 1} / ${cards.length}`;
    }

    fc.onclick = () => fc.classList.toggle('flipped');
    document.getElementById('fc-prev').onclick = () => { index = (index - 1 + cards.length) % cards.length; render(); };
    document.getElementById('fc-next').onclick = () => { index = (index + 1) % cards.length; render(); };
    document.getElementById('fc-knew').onclick = () => { known++; advance(true); };
    document.getElementById('fc-didnt').onclick = () => advance(false);

    function advance(knew) {
      if (knew) {
        document.getElementById('vocab-feedback').textContent = '✓ Nice!';
        document.getElementById('vocab-feedback').style.color = 'var(--success)';
      } else {
        document.getElementById('vocab-feedback').textContent = 'Keep practising!';
        document.getElementById('vocab-feedback').style.color = 'var(--warning)';
      }
      scoreEl.textContent = `${known} / ${cards.length}`;
      if (index < cards.length - 1) { index++; render(); }
      else finishVocab();
    }

    function finishVocab() {
      if (known > (data.gameScores.vocab || 0)) {
        data.gameScores.vocab = known;
        persist();
        updateBestScores(data.gameScores);
      }
      document.getElementById('vocab-feedback').innerHTML = `
        <div class="game-result"><h4>You knew ${known} / ${cards.length} words!</h4>
        <button class="btn btn-primary" id="vocab-retry" style="margin-top:12px">Play Again</button></div>`;
      document.getElementById('vocab-retry').onclick = () => startVocab(data, persist, showToast);
    }

    function shuffle(arr) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    }

    render();
  }

  // ── Memory Match ──
  function startMemory(data, persist, showToast) {
    activeGame = 'memory';
    let moves = 0;
    let flipped = [];
    let matched = 0;
    const pairs = shuffle([...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS]);

    showGameArea('Memory Match', `
      <p style="text-align:center;color:var(--text-muted);font-size:0.9rem">Find all matching pairs!</p>
      <div class="memory-grid" id="memory-grid"></div>
      <div class="game-feedback" id="mem-feedback">Moves: 0</div>`);

    const grid = document.getElementById('memory-grid');
    const fb = document.getElementById('mem-feedback');
    const scoreEl = document.getElementById('game-live-score');
    scoreEl.textContent = '0 moves';

    grid.innerHTML = pairs.map((sym, i) =>
      `<div class="memory-card" data-idx="${i}" data-sym="${sym}">?</div>`).join('');

    grid.querySelectorAll('.memory-card').forEach((card) => {
      card.onclick = () => {
        if (card.classList.contains('flipped') || card.classList.contains('matched') || flipped.length >= 2) return;
        card.classList.add('flipped');
        card.textContent = card.dataset.sym;
        flipped.push(card);

        if (flipped.length === 2) {
          moves++;
          scoreEl.textContent = `${moves} moves`;
          fb.textContent = `Moves: ${moves}`;

          const [a, b] = flipped;
          if (a.dataset.sym === b.dataset.sym) {
            a.classList.add('matched');
            b.classList.add('matched');
            flipped = [];
            matched += 2;
            if (matched === pairs.length) finishMemory();
          } else {
            setTimeout(() => {
              a.classList.remove('flipped');
              b.classList.remove('flipped');
              a.textContent = '?';
              b.textContent = '?';
              flipped = [];
            }, 800);
          }
        }
      };
    });

    function finishMemory() {
      if (moves < (data.gameScores.memory || 999)) {
        data.gameScores.memory = moves;
        persist();
        updateBestScores(data.gameScores);
      }
      fb.innerHTML = `<div class="game-result"><h4>Completed in ${moves} moves!</h4>
        <p>${moves < (data.gameScores.memory || 999) ? '🏆 New best!' : 'Well done!'}</p>
        <button class="btn btn-primary" id="mem-retry" style="margin-top:12px">Play Again</button></div>`;
      document.getElementById('mem-retry').onclick = () => startMemory(data, persist, showToast);
    }

    function shuffle(arr) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    }
  }

  function init(data, persist, showToast) {
    updateBestScores(data.gameScores || {});

    document.querySelectorAll('.game-card').forEach((card) => {
      card.onclick = () => {
        const game = card.dataset.game;
        if (game === 'math') startMath(data, persist, showToast);
        else if (game === 'vocab') startVocab(data, persist, showToast);
        else if (game === 'memory') startMemory(data, persist, showToast);
      };
    });
  }

  return { init, showHub, updateBestScores };
})();
