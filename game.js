const state = {
  pathogen: null,
  availableExams: [],
  usedExams: [],
  discoveries: [],
  points: 100,
  totalPoints: 0,
  caseCount: 0,
  diagnosisCorrect: false,
  treatmentCorrect: false,
};

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  window.scrollTo(0, 0);
}

function updateHeader() {
  document.getElementById('case-count').textContent = state.caseCount;
  document.getElementById('current-score').textContent = state.points;
  document.getElementById('total-score').textContent = state.totalPoints;
}

function updateDiscoveries() {
  const bar = document.getElementById('discoveries-bar');
  const container = document.getElementById('discoveries-tags');
  if (state.discoveries.length === 0) {
    bar.classList.add('hidden');
    return;
  }
  bar.classList.remove('hidden');
  container.innerHTML = state.discoveries
    .map(d => `<span class="tag">${d}</span>`)
    .join('');
}

function setPanel(html) {
  document.getElementById('action-panel').innerHTML = html;
}

// ── Início ──────────────────────────────────────────────

function startGame() {
  state.pathogen = PATOGENOS[Math.floor(Math.random() * PATOGENOS.length)];
  state.availableExams = [...EXAMES_PADRAO];
  state.usedExams = [];
  state.discoveries = [];
  state.points = 100;
  state.caseCount++;
  state.diagnosisCorrect = false;
  state.treatmentCorrect = false;

  document.getElementById('presentation').textContent = state.pathogen.apresentacao;
  document.getElementById('symptoms').innerHTML = state.pathogen.sintomas
    .map(s => `<li>${s}</li>`).join('');

  updateHeader();
  updateDiscoveries();
  renderInvestigation();
  showScreen('screen-game');
}

// ── Investigação ─────────────────────────────────────────

function renderInvestigation() {
  const examBtns = EXAMES_PADRAO.map(ex => {
    const used = state.usedExams.includes(ex);
    return `<button class="btn-exam" data-exam="${ex}" ${used ? 'disabled' : ''}>${ex}</button>`;
  }).join('');

  setPanel(`
    <div class="card">
      <div class="card-label">SOLICITAR EXAME — cada exame custa 10 pts</div>
      <div class="exam-grid">${examBtns}</div>
      <button class="btn btn-primary btn-full" id="btn-diagnose">
        Fazer diagnóstico →
      </button>
    </div>
  `);

  document.getElementById('action-panel').addEventListener('click', onInvestigationClick);
}

function onInvestigationClick(e) {
  const examBtn = e.target.closest('[data-exam]');
  if (examBtn && !examBtn.disabled) {
    requestExam(examBtn.dataset.exam);
    return;
  }
  if (e.target.id === 'btn-diagnose') {
    renderDiagnosis();
  }
}

function requestExam(examName) {
  state.usedExams.push(examName);
  state.discoveries.push(state.pathogen.achados[examName]);
  state.points -= 10;
  updateHeader();
  updateDiscoveries();

  setPanel(`
    <div class="card exam-result-card">
      <div class="card-label">RESULTADO — ${examName}</div>
      <p class="exam-result-text">${state.pathogen.exames[examName]}</p>
      <div class="exam-result-actions">
        <button class="btn btn-outline" id="btn-back-exam">← Solicitar outro exame</button>
        <button class="btn btn-primary" id="btn-go-diagnose">Fazer diagnóstico →</button>
      </div>
    </div>
  `);

  document.getElementById('btn-back-exam').addEventListener('click', () => {
    state.availableExams = EXAMES_PADRAO.filter(e => !state.usedExams.includes(e));
    renderInvestigation();
  });
  document.getElementById('btn-go-diagnose').addEventListener('click', renderDiagnosis);
}

// ── Diagnóstico ──────────────────────────────────────────

function renderDiagnosis() {
  const options = shuffle(PATOGENOS.map(p => p.nome));
  const grid = options.map(nome =>
    `<button class="btn-choice" data-nome="${nome}">${nome}</button>`
  ).join('');

  setPanel(`
    <div class="card">
      <div class="card-label">DIAGNÓSTICO — Qual é o agente etiológico?</div>
      <div class="choice-grid">${grid}</div>
    </div>
  `);

  document.getElementById('action-panel').addEventListener('click', e => {
    const btn = e.target.closest('[data-nome]');
    if (btn) chooseDiagnosis(btn.dataset.nome);
  }, { once: true });
}

function chooseDiagnosis(nome) {
  state.diagnosisCorrect = nome === state.pathogen.nome;
  if (state.diagnosisCorrect) state.points += 50;
  updateHeader();
  renderTreatment();
}

// ── Tratamento ───────────────────────────────────────────

function renderTreatment() {
  const corretos = state.pathogen.tratamentos_corretos;
  const distractors = TODOS_MEDICAMENTOS.filter(m => !corretos.includes(m));
  const nDist = Math.max(4, 7 - corretos.length);
  const options = shuffle([...corretos, ...shuffle(distractors).slice(0, nDist)]);

  const feedback = state.diagnosisCorrect
    ? `<div class="feedback correct">✓ Diagnóstico correto: <em>${state.pathogen.nome}</em></div>`
    : `<div class="feedback incorrect">✗ Diagnóstico incorreto — o agente era: <em>${state.pathogen.nome}</em></div>`;

  const grid = options.map(med =>
    `<button class="btn-choice" data-med="${med}">${med}</button>`
  ).join('');

  setPanel(`
    ${feedback}
    <div class="card">
      <div class="card-label">TRATAMENTO — Qual medicamento você prescreve?</div>
      <div class="choice-grid">${grid}</div>
    </div>
  `);

  document.getElementById('action-panel').addEventListener('click', e => {
    const btn = e.target.closest('[data-med]');
    if (btn) chooseTreatment(btn.dataset.med);
  }, { once: true });
}

function chooseTreatment(med) {
  const corretos = state.pathogen.tratamentos_corretos;
  state.treatmentCorrect = corretos.includes(med);
  if (state.treatmentCorrect) state.points += 50;
  state.totalPoints += state.points;
  updateHeader();
  renderResult();
}

// ── Resultado ────────────────────────────────────────────

function renderResult() {
  const p = state.pathogen;
  const avg = Math.round(state.totalPoints / state.caseCount);

  const messages = [
    [180, 'Excelente! Diagnóstico eficiente e tratamento preciso.'],
    [130, 'Bom trabalho! Você pode ser mais eficiente nos exames.'],
    [80,  'Razoável. Revise os critérios diagnósticos.'],
    [0,   'Continue estudando. A prática leva à perfeição!'],
  ];
  const message = messages.find(([min]) => state.points >= min)[1];

  const diagBadge = state.diagnosisCorrect
    ? '<span class="badge-correct">✓ CORRETO</span>'
    : '<span class="badge-incorrect">✗ INCORRETO</span>';

  const tratBadge = state.treatmentCorrect
    ? '<span class="badge-correct">✓ CORRETO</span>'
    : '<span class="badge-incorrect">✗ INCORRETO</span>';

  const tratHint = state.treatmentCorrect ? '' :
    `<div class="correct-hint">Opções corretas: ${p.tratamentos_corretos.join(', ')}</div>`;

  document.getElementById('result-content').innerHTML = `
    <div class="result-rows">
      <div class="result-row">
        <span class="label">Patógeno</span>
        <span class="value">${p.nome}</span>
      </div>
      <div class="result-row">
        <span class="label">Quadro clínico</span>
        <span class="value">${p.contexto}</span>
      </div>
      <div class="result-row">
        <span class="label">Diagnóstico</span>
        <span class="value">${diagBadge}</span>
      </div>
      <div class="result-row">
        <span class="label">Tratamento</span>
        <div class="value">${tratBadge}${tratHint}</div>
      </div>
      <div class="result-row">
        <span class="label">Exames solicitados</span>
        <span class="value">${state.usedExams.length}</span>
      </div>
    </div>
    <div class="score-total">${state.points} <span>/ 200 pts</span></div>
    <p class="result-message">${message}</p>
    <p class="session-info">Casos: ${state.caseCount} &nbsp;·&nbsp; Total: ${state.totalPoints} pts &nbsp;·&nbsp; Média: ${avg} pts</p>
  `;

  showScreen('screen-result');
}

// ── Inicialização ────────────────────────────────────────

document.getElementById('btn-start').addEventListener('click', startGame);
document.getElementById('btn-new-case').addEventListener('click', startGame);
document.getElementById('btn-end').addEventListener('click', () => showScreen('screen-intro'));
