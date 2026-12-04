(() => {
  const host = document.getElementById('app');
  const key = 'startup-short50-wrong-v1';
  let data = [], questions = [], position = 0, drafts = {}, grades = {}, opened = {}, active = false;
  const escape = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let wrong = [];
  try { const saved = JSON.parse(localStorage.getItem(key)); if (Array.isArray(saved)) wrong = saved; } catch {}
  const persist = () => { try { localStorage.setItem(key, JSON.stringify(wrong)); } catch {} };
  function addMenu() {
    if (!host.querySelector('[data-mode="exam"]') || host.querySelector('#shortMenu')) return;
    const menu = document.createElement('section');
    menu.id = 'shortMenu'; menu.className = 'card'; menu.style.marginTop = '20px';
    menu.innerHTML = '<h2>서술형 · 단답형 50문항</h2><p class="muted small">답을 직접 쓰고 정답과 비교하며 암기하세요.</p><button id="openShort" class="primary full">단답형 풀어보기</button>';
    host.appendChild(menu);
    menu.querySelector('#openShort').onclick = setup;
  }
  async function setup() {
    active = false;
    host.innerHTML = '<section class="card">단답형 문제를 불러오는 중입니다.</section>';
    try {
      if (!data.length) {
        const response = await fetch('short-questions.json');
        if (!response.ok) throw Error('단답형 문제 파일을 불러오지 못했습니다.');
        data = await response.json();
        if (!Array.isArray(data) || data.length !== 50 || data.some(q => !q.id || !q.question || !q.answer)) throw Error('단답형 문제 데이터를 확인해 주세요.');
        wrong = wrong.filter(id => data.some(q => q.id === id));
      }
      host.innerHTML = `<section class="intro"><h1>서술형 · 단답형 연습</h1><p class="muted">핵심 용어 50문항 · 정답을 보고 직접 채점합니다.</p></section><section class="card"><label class="field" for="shortScope">출제 범위</label><select id="shortScope"><option value="all">전체 50문항</option><option value="wrong">단답형 오답노트 · ${wrong.length}문항</option>${[0,1,2,3,4].map(i=>`<option value="${i}">${i*10+1}~${i*10+10}번</option>`).join('')}</select><label class="field"><input type="checkbox" id="shortRandom" checked> 무작위 순서</label><p class="notice">표현이 다르더라도 정답과 의미가 같으면 ‘맞았어요’를 선택하세요. 자동 의미 채점은 하지 않습니다.</p><div class="actions"><button id="shortBack">객관식 메뉴로</button><button id="shortStart" class="primary">시작하기</button></div><p class="small"><a href="short-questions.pdf" target="_blank" rel="noopener">문제 PDF</a> · <a href="short-answers.pdf" target="_blank" rel="noopener">정답 PDF</a></p></section>`;
      document.getElementById('shortBack').onclick = () => showHome();
      document.getElementById('shortStart').onclick = () => {
        const scope = document.getElementById('shortScope').value;
        questions = data.filter(q => scope === 'all' || (scope === 'wrong' ? wrong.includes(q.id) : Math.floor((q.number-1)/10) === Number(scope)));
        if (!questions.length) return alert('단답형 오답이 없습니다.');
        if (document.getElementById('shortRandom').checked) questions = shuffle(questions);
        position = 0; drafts = {}; grades = {}; opened = {}; active = true; render();
      };
    } catch (error) {
      host.innerHTML = `<section class="card"><p role="alert">${escape(error.message)}</p><button id="shortRetry">다시 시도</button><button id="shortBack">처음으로</button></section>`;
      document.getElementById('shortRetry').onclick = setup;
      document.getElementById('shortBack').onclick = () => showHome();
    }
  }
  function render() {
    const q = questions[position], visible = opened[q.id], marked = Object.hasOwn(grades, q.id);
    host.innerHTML = `<section class="intro"><h1>정현이 파이팅</h1><p class="muted">단답형 ${position+1} / ${questions.length} · 채점 ${Object.keys(grades).length}문항</p></section><div class="layout"><section class="card"><span class="tag">원본 ${q.number}번 · ${q.week}주차</span><h2 class="question">${escape(q.question)}</h2><form id="shortForm"><label class="field" for="shortInput">내 답안</label><textarea id="shortInput" rows="3" placeholder="용어를 입력하세요" ${visible?'readonly':''} style="width:100%;padding:14px;border:1px solid #cfd9d0;border-radius:8px;font:inherit;resize:vertical">${escape(drafts[q.id] || '')}</textarea>${visible?'':'<button class="primary full" type="submit">정답 확인</button>'}</form>${visible?`<div class="explanation"><strong>정답: ${escape(q.answer)}</strong><p>내 답안: ${escape(drafts[q.id] || '(미입력)')}</p><p class="small muted">의미를 비교해 직접 판단해 주세요.</p><div class="actions"><button id="shortCorrect" class="primary">맞았어요</button><button id="shortWrong">다시 외울래요</button></div>${marked?`<p>${grades[q.id]?'✓ 맞은 문제':'다시 외울 문제'}로 기록했습니다.</p>`:''}</div>`:''}<div class="actions"><button id="shortPrev" ${position===0?'disabled':''}>이전</button><button id="shortNext">${position===questions.length-1?'결과 / 미채점 확인':'다음'}</button></div></section><aside class="card"><h2>문제 이동</h2><div class="numbers">${questions.map((x,i)=>`<button data-short-index="${i}" class="${Object.hasOwn(grades,x.id)?'answered':''} ${i===position?'current':''}">${i+1}</button>`).join('')}</div><button id="shortEnd" class="full">학습 종료</button></aside></div>`;
    const input = document.getElementById('shortInput');
    input.oninput = () => { drafts[q.id] = input.value; };
    document.getElementById('shortForm').onsubmit = event => { event.preventDefault(); drafts[q.id] = input.value; opened[q.id] = true; render(); };
    if (visible) {
      document.getElementById('shortCorrect').onclick = () => mark(true);
      document.getElementById('shortWrong').onclick = () => mark(false);
    }
    document.getElementById('shortPrev').onclick = () => { if (position>0) { position--; render(); } };
    document.getElementById('shortNext').onclick = next;
    document.querySelectorAll('[data-short-index]').forEach(button => { button.onclick = () => { position = Number(button.dataset.shortIndex); render(); }; });
    document.getElementById('shortEnd').onclick = () => { if (confirm('학습을 종료하고 결과를 볼까요? 채점한 내용은 저장됩니다.')) result(); };
  }
  function mark(correct) {
    const q = questions[position]; grades[q.id] = correct;
    wrong = wrong.filter(id => id !== q.id);
    if (!correct) wrong.push(q.id);
    persist(); next();
  }
  function next() {
    if (position < questions.length-1) { position++; render(); }
    else {
      const missing = questions.findIndex(q => !Object.hasOwn(grades,q.id));
      if (missing !== -1) { alert('아직 직접 채점하지 않은 문제로 이동합니다.'); position = missing; render(); }
      else result();
    }
    window.scrollTo(0,0);
  }
  function result() {
    active = false;
    const correct = questions.filter(q=>grades[q.id]===true).length;
    const incorrect = questions.filter(q=>grades[q.id]===false).length;
    const pending = questions.length-correct-incorrect;
    host.innerHTML = `<section class="card result"><h1>단답형 학습 완료</h1><p>전체 ${questions.length}문항</p><p>맞았어요 <strong>${correct}</strong> · 다시 외울 문제 <strong>${incorrect}</strong> · 미채점 ${pending}</p><p class="muted small">직접 채점한 결과입니다. 미채점 문제는 오답으로 처리하지 않습니다.</p><div class="result-actions"><button id="shortReview" class="primary">문제 다시 보기</button><button id="shortAgain">단답형 메뉴</button><button id="shortHome">객관식 메뉴</button></div></section>`;
    document.getElementById('shortReview').onclick = () => { position=0; active=true; render(); };
    document.getElementById('shortAgain').onclick = setup;
    document.getElementById('shortHome').onclick = () => showHome();
  }
  window.addEventListener('beforeunload', event => { if (active) { event.preventDefault(); event.returnValue=''; } });
  new MutationObserver(addMenu).observe(host,{childList:true});
  addMenu();
})();
