// frontend/script.js - cleaned, syntax-safe, with robust error handling
const API_BASE = 'http://localhost:3000/api';
const FETCH_TIMEOUT = 10000; // 10 seconds timeout
const MAX_RETRIES = 3;

// Utility: retry fetch with exponential backoff
async function fetchWithRetry(url, options = {}, retries = MAX_RETRIES) {
  const abortController = new AbortController();
  const timeoutId = setTimeout(() => abortController.abort(), FETCH_TIMEOUT);
  
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url, {
        ...options,
        signal: abortController.signal
      });
      clearTimeout(timeoutId);
      return response;
    } catch (error) {
      if (error.name === 'AbortError') {
        console.error(`Timeout après ${FETCH_TIMEOUT}ms`);
        throw new Error('Timeout: serveur ne répond pas');
      }
      if (i < retries - 1) {
        // Exponential backoff: 500ms, 1s, 2s
        const delay = Math.pow(2, i) * 500;
        console.warn(`Tentative ${i + 1}/${retries} échouée, retry dans ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      } else {
        clearTimeout(timeoutId);
        throw new Error(`Erreur réseau après ${retries} tentatives: ${error.message}`);
      }
    }
  }
}

function qs(sel){ 
  return document.querySelector(sel); 
}
function qsa(sel){ 
  return Array.from(document.querySelectorAll(sel));
}

const ICON_PLAY = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M5 3v18l15-9L5 3z" fill="currentColor"/></svg>';
const ICON_EDIT = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" fill="currentColor"/></svg>';
const ICON_DELETE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6 19a2 2 0 002 2h8a2 2 0 002-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" fill="currentColor"/></svg>';

function createIconButton(html){ 
  const btn = document.createElement('button'); 
  btn.type = 'button'; btn.className = 'btn-icon'; 
  btn.innerHTML = html; 
  return btn; 
}

function getStoredThemes(){ 
  try{ 
    return JSON.parse(localStorage.getItem('quiz_themes')||'[]') || []; 
  }
  catch(e){ 
    console.error('Erreur lecture localStorage:', e);
    return []; 
  } 
}
function setStoredThemes(arr){ 
  try {
    localStorage.setItem('quiz_themes', JSON.stringify(arr));
  } catch(e) {
    console.error('Erreur écriture localStorage:', e);
  }
}

// Try to sync local themes (stored in localStorage) to backend when available
async function syncLocalThemes(){
  const locals = getStoredThemes();
  if(!locals || !locals.length) return locals;
  const remaining = [];
  for(const name of locals){
    try{
      const res = await fetchWithRetry(`${API_BASE}/themes`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ name }) });
      if(!res.ok){
        console.debug('syncLocalThemes: server rejected', name, res.status);
        remaining.push(name);
      } else {
        console.debug('syncLocalThemes: synced', name);
      }
    }catch(e){
      console.debug('syncLocalThemes: network error', name, e && e.message);
      remaining.push(name);
    }
  }
  setStoredThemes(remaining);
  return remaining;
}

// ---------- INDEX ----------
async function initIndex(){
  const list = qs('#theme-list'); 
  const emptyState = qs('#empty-state');
  if(!list) {
    document.innerHTML='Aucun thème existant'
    return;
  }
  async function loadAndRender(){
    let apiThemes = [];
    try{
      const res = await fetchWithRetry(`${API_BASE}/themes`);
      if(res.ok) apiThemes = await res.json();
      console.debug('initIndex: apiThemes', apiThemes);
    }catch(e){ console.debug('initIndex: fetch themes failed', e && e.message); }

    const normalizedApi = (apiThemes || []).map(t => (typeof t === 'string' ? { id: null, name: t } : { id: t.id || null, name: t.name }));
    const local = getStoredThemes() || [];

    const merged = [];
    const seen = new Set();
    for(const t of normalizedApi.concat(local.map(n=>({ id: null, name: n })) )){
      const key = (t.name||'').trim();
      if(!key || seen.has(key)) continue;
      seen.add(key);
      merged.push(t);
    }

    list.innerHTML = '';
    if(merged.length === 0 && emptyState){
      list.style.display = 'none';
      emptyState.style.display = 'block';
      return;
    }
    if(emptyState) emptyState.style.display = 'none';
    list.style.display = 'grid';

    for(const t of merged){
      // Create modern theme card
      const card = document.createElement('div'); 
      card.className = 'theme-card';
      
      // Get color based on index - Professional palette
      const colors = ['#1e40af', '#0284c7', '#059669', '#d97706', '#dc2626', '#7c3aed', '#0891b2', '#7c2d12'];
      const color = colors[merged.indexOf(t) % colors.length];
      
      // Get first letter for avatar
      const firstLetter = (t.name || '?').charAt(0).toUpperCase();

      card.innerHTML = `
        <div class="theme-card-header">
          <div class="theme-avatar" style="background-color: ${color};">${firstLetter}</div>
          <div class="theme-info" style="flex: 1;">
            <h3>${t.name || 'Thème sans nom'}</h3>
            <p class="theme-description">Quiz Master</p>
          </div>
        </div>
        <div class="theme-stats">
          <div class="stat-item">
            <span class="stat-label">Sections</span>
            <span class="stat-value">0</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">Questions</span>
            <span class="stat-value">0</span>
          </div>
        </div>
        <div class="theme-actions">
          <button class="theme-action-btn play" data-theme="${t.id || t.name}" title="Lancer le quiz">
            <i class="fas fa-play"></i> Jouer
          </button>
          <button class="theme-action-btn edit" data-theme="${t.id || t.name}" title="Renommer">
            <i class="fas fa-edit"></i>
          </button>
          <button class="theme-action-btn delete" data-theme="${t.id || t.name}" title="Supprimer">
            <i class="fas fa-trash"></i>
          </button>
        </div>
      `;

      // Load stats (sections and questions count)
      if(t.id){
        fetchWithRetry(`${API_BASE}/questions/${t.id}`).then(r=> r.ok ? r.json() : [])
          .then(questions=>{
            const sections = new Set(questions.map(q=> q.section || 'Sans section'));
            const statValues = card.querySelectorAll('.stat-value');
            if(statValues[0]) statValues[0].textContent = sections.size;
            if(statValues[1]) statValues[1].textContent = questions.length;
          })
          .catch(()=>{});
      }

      // Play button handler
      const playBtn = card.querySelector('.play');
      playBtn.addEventListener('click', (e)=>{
        e.stopPropagation();
        location.href = `quiz.html?theme=${encodeURIComponent(t.id ? String(t.id) : t.name)}`;
      });

      // Edit button handler
      const editBtn = card.querySelector('.edit');
      editBtn.addEventListener('click', async (e)=>{
        e.stopPropagation();
        const newName = prompt('Nouveau nom pour le thème', t.name);
        if(!newName || newName === t.name) return;
        if(t.id){
          try{
            const r = await fetchWithRetry(`${API_BASE}/themes/${t.id}`,{
              method: 'PUT',
              headers: {'Content-Type':'application/json'},
              body: JSON.stringify({ name: newName })
            });
            if(!r.ok) throw new Error('server');
          }catch(err){
            alert('Erreur serveur: ' + (err.message || 'inconnu'));
            return;
          }
        } else {
          const locals = getStoredThemes();
          const idx = locals.indexOf(t.name);
          if(idx !== -1){
            locals[idx] = newName;
            setStoredThemes(locals);
          }
        }
        loadAndRender();
      });

      // Delete button handler
      const deleteBtn = card.querySelector('.delete');
      deleteBtn.addEventListener('click', async (e)=>{
        e.stopPropagation();
        if(!confirm('Supprimer le thème et toutes ses questions ?')) return;
        if(t.id){
          try{
            const r = await fetchWithRetry(`${API_BASE}/themes/${t.id}`,{ method: 'DELETE' });
            if(!r.ok) throw new Error('server');
          }catch(err){
            alert('Erreur serveur: ' + (err.message || 'inconnu'));
            return;
          }
        } else {
          const locals = getStoredThemes();
          setStoredThemes(locals.filter(x=> x !== t.name));
        }
        loadAndRender();
      });

      list.appendChild(card);
    }
  }

  // try to sync local themes to server then render
  await syncLocalThemes();
  await loadAndRender();
  // try sync local themes to server (if any)
  syncLocalThemes();
}



// Quiz initializer: load questions for theme (id or name) and optional section, render and navigate
async function initQuiz(){
  const params = new URLSearchParams(location.search);
  const themeParam = params.get('theme');
  const sectionParam = params.get('section');
  const qText = qs('#question-text');
  const answersForm = qs('#answers-form');
  const prevBtn = qs('#prev-btn');
  const nextBtn = qs('#next-btn');
  const submitBtn = qs('#submit-btn');
  const sectionSelect = qs('#section-select');
  const actionsBtn = qs('#actions-btn');
  const actionsDropdown = qs('#actions-dropdown');
  const resultsArea = qs('#results-area');
  const resultsContent = qs('#results-content');
  const restartBtn = qs('#restart-btn');
  
  if(!qText || !answersForm) return;
  qText.textContent = 'Chargement...';

  if(!themeParam){ qText.textContent = 'Thème non spécifié'; return; }

  // fetch questions
  let questions = [];
  try{
    const url = `${API_BASE}/questions/${encodeURIComponent(themeParam)}` + (sectionParam ? `?section=${encodeURIComponent(sectionParam)}` : '');
    const res = await fetchWithRetry(url);
    if(!res.ok){ qText.textContent = 'Erreur de chargement'; console.debug('initQuiz: fetch failed', res.status); return; }
    questions = await res.json();
  }catch(err){ qText.textContent = 'Erreur réseau: ' + (err && err.message || 'inconnu'); console.debug('initQuiz fetch error', err && err.message); return; }

  if(!Array.isArray(questions) || !questions.length){ qText.textContent = 'Aucune question trouvée'; return; }

  // populate section select with unique sections from questions
  try{
    const secs = new Set();
    questions.forEach(q=> secs.add(q.section || 'mixte'));
    sectionSelect.innerHTML = '';
    const optMix = document.createElement('option'); optMix.value = 'mixte'; optMix.textContent = 'Mixte'; sectionSelect.appendChild(optMix);
    for(const s of secs){ if(s === 'mixte') continue; const o = document.createElement('option'); o.value = s; o.textContent = s; sectionSelect.appendChild(o); }
    if(sectionParam) sectionSelect.value = sectionParam;
    // When section changes, reload with new filter
    sectionSelect.addEventListener('change', ()=>{
      const newSec = sectionSelect.value;
      if(newSec === 'mixte') location.href = `quiz.html?theme=${encodeURIComponent(themeParam)}`;
      else location.href = `quiz.html?theme=${encodeURIComponent(themeParam)}&section=${encodeURIComponent(newSec)}`;
    });
  }catch(e){ /* ignore */ }

  // Track user answers
  const userAnswers = {}; // questionId -> answerIndex
  let idx = 0;
  let isResultsMode = false;

  const quizModeContainer = qs('#quiz-mode-container');
  const resultsModeContainer = qs('#results-mode-container');

  function updateProgress(){
    const progressPercent = Math.round(((idx + 1) / questions.length) * 100);
    const progressFill = qs('#progress-fill');
    if(progressFill) progressFill.style.width = progressPercent + '%';
    const progressText = qs('#progress-text');
    if(progressText) progressText.textContent = `Progression: ${progressPercent}%`;
    const counter = qs('#question-counter');
    if(counter) counter.textContent = `${idx + 1} / ${questions.length}`;
  }

  function showResults(){
    isResultsMode = true;
    if(quizModeContainer) quizModeContainer.classList.add('hidden');
    if(resultsModeContainer) resultsModeContainer.classList.remove('hidden');
    
    // Calculate score
    let correct = 0;
    const totalQuestions = questions.length;
    const resultItems = [];

    for(let i = 0; i < questions.length; i++){
      const q = questions[i];
      const userAnswerIdx = userAnswers[q.id];
      const correctAnswerIdx = q.reponses.findIndex(r => r.est_correcte);
      const isCorrect = userAnswerIdx !== undefined && userAnswerIdx === correctAnswerIdx;
      
      if(isCorrect) correct++;

      const item = {
        question: q.question,
        userAnswer: userAnswerIdx !== undefined ? (q.reponses[userAnswerIdx]?.reponse || 'Non répondu') : 'Non répondu',
        correctAnswer: q.reponses[correctAnswerIdx]?.reponse || 'N/A',
        isCorrect: isCorrect,
        allAnswers: q.reponses
      };
      resultItems.push(item);
    }

    const percentage = Math.round((correct / totalQuestions) * 100);
    let scoreClass = 'poor';
    if(percentage >= 80) scoreClass = 'excellent';
    else if(percentage >= 60) scoreClass = 'good';
    else if(percentage >= 40) scoreClass = 'average';

    // Build results HTML
    let html = `<div class="score-summary ${scoreClass}">
      <div style="font-size: 2.5rem; margin-bottom: 8px;">
        ${percentage >= 80 ? '🎉' : percentage >= 60 ? '👍' : percentage >= 40 ? '📚' : '💪'}
      </div>
      Score: ${correct}/${totalQuestions} (${percentage}%)
    </div>`;
    
    for(const item of resultItems){
      const itemClass = item.isCorrect ? 'correct' : 'incorrect';
      const status = item.isCorrect ? '✅ Correct' : '❌ Incorrect';
      html += `
        <div class="result-item ${itemClass}">
          <div class="result-item-question">${item.question}</div>
          <div class="result-item-answer user">Votre réponse: <strong>${item.userAnswer}</strong></div>
          <div class="result-item-answer ${item.isCorrect ? 'correct-answer' : 'wrong-answer'}">Réponse correcte: <strong>${item.correctAnswer}</strong></div>
          <div class="result-item-answer">${status}</div>
        </div>
      `;
    }

    resultsContent.innerHTML = html;
  }

  function render(i){
    if(isResultsMode) return;
    
    const q = questions[i];
    qText.textContent = q.question;
    answersForm.innerHTML = '';
    const selectedAnswer = userAnswers[q.id];
    
    if(Array.isArray(q.reponses)){
      q.reponses.forEach((r, ri)=>{
        const id = `ans-${i}-${ri}`;
        const wrap = document.createElement('div'); wrap.className = 'answer-item';
        const input = document.createElement('input'); input.type = 'radio'; input.name = 'answer'; input.id = id; input.value = ri;
        if(selectedAnswer === ri) input.checked = true;
        input.addEventListener('change', ()=>{ userAnswers[q.id] = ri; });
        const label = document.createElement('label'); label.htmlFor = id; label.textContent = r.reponse;
        wrap.appendChild(input); wrap.appendChild(label);
        answersForm.appendChild(wrap);
      });
    }
    
    // update buttons
    prevBtn.disabled = (i === 0);
    nextBtn.disabled = (i >= questions.length - 1);
    submitBtn.style.display = (i === questions.length - 1) ? 'inline-flex' : 'none';
    answersForm.style.display = 'flex';
    
    // update progress
    updateProgress();
  }

  // Actions menu toggle
  if(actionsBtn){
    actionsBtn.addEventListener('click', (e)=>{
      e.stopPropagation();
      actionsDropdown.classList.toggle('hidden');
    });
    document.addEventListener('click', ()=>{
      actionsDropdown.classList.add('hidden');
    });
  }

  // Edit action
  const editActionBtn = qs('#edit-btn');
  if(editActionBtn){
    editActionBtn.addEventListener('click', async (e)=>{
      e.stopPropagation();
      const q = questions[idx];
      location.href = `edit-question.html?id=${encodeURIComponent(q.id)}`;
    });
  }

  // Delete action
  const deleteActionBtn = qs('#delete-btn');
  if(deleteActionBtn){
    deleteActionBtn.addEventListener('click', async (e)=>{
      e.stopPropagation();
      const q = questions[idx];
      if(!confirm('Supprimer cette question ?')) return;
      try{
        const res = await fetchWithRetry(`${API_BASE}/questions/${q.id}`, { method: 'DELETE' });
        if(res.ok){
          alert('Question supprimée');
          location.href = `quiz.html?theme=${encodeURIComponent(themeParam)}`;
        }else{
          alert('Erreur lors de la suppression');
        }
      }catch(err){ alert('Erreur réseau: ' + (err && err.message || 'inconnu')); }
    });
  }

  prevBtn.onclick = ()=>{ if(idx > 0){ idx--; render(idx); } };
  nextBtn.onclick = ()=>{ if(idx < questions.length - 1){ idx++; render(idx); } };
  submitBtn.onclick = ()=>{ showResults(); };
  restartBtn.onclick = ()=>{ location.href = `quiz.html?theme=${encodeURIComponent(themeParam)}`; };

  // initial render
  render(0);
}

async function initAddQuestion(){
  const themeSelect = qs('#theme');
  const sectionInput = qs('#section');
  const form = qs('#add-form');
  if(!themeSelect || !form) return;
  // try sync local themes when opening add-question
  syncLocalThemes();

  // try to sync local themes to server then load themes from API and localStorage and merge
  await syncLocalThemes();
  let apiThemes = [];
  try{
    const res = await fetchWithRetry(`${API_BASE}/themes`);
    if(res.ok) apiThemes = await res.json();
    console.debug('initAddQuestion: apiThemes', apiThemes);
  }catch(e){ console.debug('Erreur fetch themes:', e.message); }
  const local = getStoredThemes() || [];

  const merged = [];
  const seen = new Set();
  for(const t of (apiThemes || []).map(x => ({ id: x.id||null, name: x.name }))){
    const key = (t.name||'').trim(); if(!key||seen.has(key)) continue; seen.add(key); merged.push(t);
  }
  for(const name of local){ if(!name || seen.has(name)) continue; seen.add(name); merged.push({ id: null, name }); }
  console.debug('initAddQuestion: local themes', local, 'merged', merged);

  // populate select
  themeSelect.innerHTML = '';
  const placeholder = document.createElement('option'); placeholder.value = ''; placeholder.textContent = '-- Choisir un thème --'; themeSelect.appendChild(placeholder);
  for(const t of merged){
    const opt = document.createElement('option');
    // use numeric id when available, otherwise use the name string
    opt.value = t.id ? String(t.id) : t.name;
    opt.textContent = t.name;
    themeSelect.appendChild(opt);
  }

  // when theme changes, load sections for that theme (if numeric id)
  const sectionDatalistId = 'section-list';
  let sectionsMap = new Map(); // name -> id
  themeSelect.addEventListener('change', async ()=>{
    const val = themeSelect.value;
    const secInput = qs('#section');
    if(!secInput) return;
    secInput.value = '';
    sectionsMap.clear();
    // ensure datalist exists
    let datalist = qs(`#${sectionDatalistId}`);
    if(!datalist){ 
      datalist = document.createElement('datalist');
      datalist.id = sectionDatalistId; document.body.appendChild(datalist);
    }
    datalist.innerHTML = '';
    secInput.removeAttribute('list');
    if(/^[0-9]+$/.test(val)){
      try{
        const res = await fetchWithRetry(`${API_BASE}/sections?theme_id=${val}`);
        if(res.ok){
          const secs = await res.json();
          if(Array.isArray(secs) && secs.length){
            for(const s of secs){
              const opt = document.createElement('option'); 
              opt.value = s.name; 
              datalist.appendChild(opt);
              if(s.name) sectionsMap.set((s.name||'').trim(), s.id);
            }
            secInput.setAttribute('list', sectionDatalistId);
          }
        }
      }catch(e){ console.debug('Erreur fetch sections:', e.message); }
    }
  });

  // submit handler
  form.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const val = themeSelect.value;
    const questionTxt = qs('#question').value.trim();
    const sectionTxt = sectionInput.value.trim();
    const answersEls = qsa('.answer');
    const radios = qsa('input[name="correct"]');
    const answers = [];
    for(let i=0;i<answersEls.length;i++){
      const text = answersEls[i].value.trim();
      if(!text) continue;
      const radio = radios.find(r=> r.value === String(i));
      const est = radio ? radio.checked : false;
      answers.push({ reponse: text, est_correcte: !!est });
    }
    if(!questionTxt || answers.length < 1){ qs('#result').textContent = 'Question ou réponses invalides'; return; }
    const payload = { question: questionTxt, answers };
    if(/^[0-9]+$/.test(val)) payload.theme_id = Number(val); else payload.theme = val;
    if(sectionTxt){
      const key = sectionTxt.trim();
      if(sectionsMap.has(key)) payload.section_id = sectionsMap.get(key);
      else payload.section = sectionTxt;
    }

    try{
      const res = await fetchWithRetry(`${API_BASE}/questions`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(payload) });
      if(res.ok){ qs('#result').textContent = 'Question ajoutée'; form.reset(); return; }
      const body = await res.json(); qs('#result').textContent = body && body.error ? body.error : 'Erreur serveur';
    }catch(err){ qs('#result').textContent = 'Erreur réseau: ' + (err && err.message || 'inconnu'); }
  });
}

async function initEditQuestion(){
  const form = qs('#edit-form');
  const qidEl = qs('#qid');
  if(!form || !qidEl) return;
  
  const id = Number(new URLSearchParams(location.search).get('id')) || Number(qidEl.value);
  if(!id) { qs('#result').textContent = 'ID invalide'; return; }

  // Load themes and populate select
  let apiThemes = [];
  try{
    const res = await fetch(`${API_BASE}/themes`);
    if(res.ok) apiThemes = await res.json();
  }catch(e){ /* ignore */ }
  const local = getStoredThemes() || [];
  const merged = [];
  const seen = new Set();
  for(const t of (apiThemes || []).map(x => ({ id: x.id||null, name: x.name }))){
    const key = (t.name||'').trim(); if(!key||seen.has(key)) continue; seen.add(key); merged.push(t);
  }
  for(const name of local){ if(!name || seen.has(name)) continue; seen.add(name); merged.push({ id: null, name }); }

  const themeSelect = qs('#theme');
  if(themeSelect){
    themeSelect.innerHTML = '';
    const placeholder = document.createElement('option'); placeholder.value = ''; placeholder.textContent = '-- Choisir un thème --'; themeSelect.appendChild(placeholder);
    for(const t of merged){
      const opt = document.createElement('option');
      opt.value = t.id ? String(t.id) : t.name;
      opt.textContent = t.name;
      themeSelect.appendChild(opt);
    }
  }

  // Load question data
  try{
    const res = await fetch(`${API_BASE}/question/${id}`);
    if(!res.ok) { qs('#result').textContent = 'Question non trouvée'; return; }
    const data = await res.json();
    qidEl.value = id;
    qs('#question').value = data.question || '';
    if(themeSelect) themeSelect.value = data.theme_id ? String(data.theme_id) : (data.theme || '');
    qs('#section').value = data.section || '';
    const answers = data.reponses || [];
    const answerInputs = qsa('.answer');
    const radios = qsa('input[name="correct"]');
    for(let i=0;i<answerInputs.length && i<answers.length;i++){
      answerInputs[i].value = answers[i].reponse || '';
      if(radios[i]) radios[i].checked = !!answers[i].est_correcte;
    }
  }catch(e){ qs('#result').textContent = 'Erreur: ' + (e && e.message || 'Chargement échoué'); }

  // Submit handler for PUT
  form.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const questionTxt = qs('#question').value.trim();
    const sectionTxt = qs('#section').value.trim();
    const answersEls = qsa('.answer');
    const radios = qsa('input[name="correct"]');
    const answers = [];
    for(let i=0;i<answersEls.length;i++){
      const text = answersEls[i].value.trim();
      if(!text) continue;
      const radio = radios.find(r=> r.value === String(i));
      const est = radio ? radio.checked : false;
      answers.push({ reponse: text, est_correcte: !!est });
    }
    if(!questionTxt || answers.length < 1){ qs('#result').textContent = 'Question ou réponses invalides'; return; }
    
    const val = themeSelect.value;
    const payload = { question: questionTxt, answers };
    if(/^[0-9]+$/.test(val)) payload.theme_id = Number(val); else payload.theme = val;
    if(sectionTxt){
      if(/^[0-9]+$/.test(sectionTxt)) payload.section_id = Number(sectionTxt);
      else payload.section = sectionTxt;
    }

    try{
      const res = await fetch(`${API_BASE}/questions/${id}`, { method: 'PUT', headers: {'Content-Type':'application/json'}, body: JSON.stringify(payload) });
      if(res.ok){ qs('#result').textContent = 'Question modifiée'; setTimeout(()=>{ location.href = 'quiz.html?theme=' + encodeURIComponent(val); }, 1500); return; }
      const body = await res.json(); qs('#result').textContent = body && body.error ? body.error : 'Erreur serveur';
    }catch(err){ qs('#result').textContent = 'Erreur réseau: ' + (err && err.message || 'inconnu'); }
  });
}

async function initAddTheme(){
  const form = qs('#theme-form');
  const resultEl = qs('#result');
  if(!form) return;

  form.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const nameInput = qs('#theme-name');
    const name = nameInput.value.trim();
    
    if(!name){
      resultEl.className = 'result-message error';
      resultEl.textContent = 'Le nom du thème est requis';
      return;
    }

    try{
      // Try server first
      const res = await fetchWithRetry(`${API_BASE}/themes`, {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ name })
      });

      if(res.ok){
        resultEl.className = 'result-message success';
        resultEl.textContent = '✅ Thème créé avec succès!';
        form.reset();
        setTimeout(()=>{ location.href = 'index.html'; }, 1500);
        return;
      }
      const body = await res.json();
      resultEl.className = 'result-message error';
      resultEl.textContent = body && body.error ? body.error : 'Erreur serveur';
    }catch(err){
      // Fallback to localStorage
      const locals = getStoredThemes();
      if(!locals.includes(name)){
        locals.push(name);
        setStoredThemes(locals);
        resultEl.className = 'result-message success';
        resultEl.textContent = '✅ Thème créé localement!';
        form.reset();
        setTimeout(()=>{ location.href = 'index.html'; }, 1500);
      } else {
        resultEl.className = 'result-message error';
        resultEl.textContent = 'Ce thème existe déjà';
      }
    }
  });
}

document.addEventListener('DOMContentLoaded', ()=>{
  const path = location.pathname.split('/').pop();
  if(path === 'index.html' || path === '' ) initIndex();
  if(path === 'quiz.html') initQuiz();
  if(path === 'add-question.html') initAddQuestion();
  if(path === 'edit-question.html') initEditQuestion();
  if(path === 'add-theme.html') initAddTheme();
});