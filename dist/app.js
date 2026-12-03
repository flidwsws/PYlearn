import {modules,tasks} from './data.js';
import {emptyProgress,normalizeProgress,nextTaskId,isUnlocked} from './progress.js';

const $ = (s,root=document) => root.querySelector(s);
const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths = {
  path:'<path d="M6 19V5m0 14h12M6 14l5-5 4 3 4-7"/><path d="M15 5h4v4"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  book:'<path d="M12 5v15M12 6C8 3 4 4 2 5v14c4-2 7-1 10 1 3-2 6-3 10-1V5c-2-1-6-2-10 1Z"/>',
  chart:'<path d="M4 20V10m8 10V4m8 16v-6"/>',
  arrow:'<path d="M4 12h15m-5-5 5 5-5 5"/>',
  back:'<path d="M20 12H5m5-5-5 5 5 5"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  checkcircle:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 6-7"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
  terminal:'<rect x="2" y="3" width="20" height="18" rx="3"/><path d="m6 8 4 4-4 4m7 0h5"/>',
  calculator:'<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M8 6h8M8 11h1m6 0h1m-8 4h1m6 0h1m-8 4h1m6 0h1"/>',
  branch:'<circle cx="6" cy="4" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="6" cy="20" r="2"/><path d="M6 6v12m0-4c7 0 12-2 12-6"/>',
  repeat:'<path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4m14-3v4a3 3 0 0 1-3 3H3"/>',
  layers:'<path d="m12 3 10 6-10 6L2 9l10-6Zm-10 11 10 6 10-6M2 18l10 6 10-6" transform="translate(0 -1) scale(1 .92)"/>',
  code:'<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18"/>',
  flame:'<path d="M12 2c0 6-6 7-6 13a6 6 0 0 0 12 0c0-3-1-5-3-7 0 4-3 4-3 1V2Z"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bolt:'<path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z"/>',
  flag:'<path d="M5 22V3m0 0c5-4 9 4 14 0v10c-5 4-9-4-14 0"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2m0 3h.01"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 2v6m10-6v6M3 11h18"/>',
  bulb:'<path d="M8 16c0-3-3-3-3-7a7 7 0 0 1 14 0c0 4-3 4-3 7M8 16h8m-7 4h6m-5 3h4"/>',
  shield:'<path d="M12 2 3 6v6c0 6 9 10 9 10s9-4 9-10V6l-9-4Z"/><path d="m8 12 3 3 5-6"/>',
  play:'<path d="m8 4 12 8-12 8V4Z"/>',
  reset:'<path d="M3 10a9 9 0 1 1 1 8M3 3v7h7"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  download:'<path d="M12 2v14m-5-5 5 5 5-5M4 17v4h16v-4"/>',
  upload:'<path d="M12 16V2m-5 5 5-5 5 5M4 17v4h16v-4"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  coffee:'<path d="M3 8h14v7a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6V8Zm14 1h2a3 3 0 0 1 0 6h-2M6 2v2m4-2v2m4-2v2"/>'
};
const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.code}</svg>`;
function decorate(root=document){root.querySelectorAll('[data-icon]').forEach(n=>{n.innerHTML=icon(n.dataset.icon);n.removeAttribute('data-icon');});}

const STORAGE='pylearn-progress-v1';
let state=emptyProgress();
let storageWarning=false;
try{const raw=JSON.parse(localStorage.getItem(STORAGE)||'null');if(raw && typeof raw === 'object') state=normalizeProgress(raw);}catch{storageWarning=true;}
const validateState=normalizeProgress;
function save(){try{localStorage.setItem(STORAGE,JSON.stringify(state));}catch{if(!storageWarning){storageWarning=true;toast('Браузер не сохраняет данные. Экспортируй прогресс на странице «Мой прогресс».');}}}
function dateKey(d=new Date()){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
function streak(){let d=new Date(),count=0;if(!state.days.includes(dateKey(d)))d.setDate(d.getDate()-1);while(state.days.includes(dateKey(d))){count++;d.setDate(d.getDate()-1);}return count;}
const totalXP=()=>state.completed.reduce((a,id)=>a+tasks[id].xp,0);
const nextId=()=>nextTaskId(state);
const unlocked=id=>isUnlocked(state,id);
const moduleTasks=id=>tasks.filter(t=>t.module===id);
const completedModules=()=>modules.filter(m=>moduleTasks(m.id).every(t=>state.completed.includes(t.id))).length;
let route='path',currentTask=null,practiceTab='task',hintOpen=false,solutionOpen=false,filter='all',query='',busy=false;
let advanceRoute = null;
let worker=null,readyPromise=null,readyReject=null,engineReady=false,engineError=false,requestID=0,pending=null,timeout=null,initTimeout=null,runEpoch=0;
let toastTimer;
function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),4500);}
function updateHeader(){
  const items=[['path','path','Мой путь'],['tasks','grid','Все задачи'],['cheats','book','Шпаргалка'],['progress','chart','Мой прогресс']];
  $('#nav').innerHTML=items.map(([id,ic,label],i)=>`${i===3?'<div class="nav-separator"></div>':''}<button data-route="${id}" class="${route===id||(route==='practice'&&id==='tasks')?'active':''}" ${route===id?'aria-current="page"':''}>${icon(ic)}${label}</button>`).join('');
  $('#page-label').textContent=route==='practice'?'Практика':items.find(i=>i[0]===route)?.[2]||'Мой путь';
  $('#streak').innerHTML=`${icon('flame')}${streak()} ${plural(streak(),'день','дня','дней')}`;
}
function plural(n,a,b,c){return n%10===1&&n%100!==11?a:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?b:c;}
function navigate(target,replace=false){const hash='#'+target;if(location.hash===hash){renderFromHash();}else if(replace){history.replaceState(null,'',hash);renderFromHash();}else location.hash=target;}
function setMenuOpen(open, returnFocus = false) {
  const toggle = $('.mobile-menu');
  $('.sidebar').classList.toggle('mobile-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  $('.app-shell').inert = open;
  $('.focus-player').inert = open;
  if (open) $('#nav .active')?.focus({preventScroll: true});
  else if (returnFocus) toggle.focus({preventScroll: true});
}

function renderFromHash(event) {
  if (busy) stopRun(false);
  const hash = location.hash.slice(1) || 'path';
  const match = hash.match(/^practice\/(\d+)$/);
  if (match) {
    const id = Number(match[1]);
    if (!tasks[id] || !unlocked(id)) {
      toast('Сначала реши предыдущую задачу — так знания будут крепче.');
      navigate('path', true);
      return;
    }
    route = 'practice';
    currentTask = id;
    practiceTab = 'task';
    hintOpen = solutionOpen = false;
    renderPractice();
    ensureEngine();
  } else {
    const views = {path: renderDashboard, tasks: renderTasks, cheats: renderCheats, progress: renderProgress};
    route = Object.hasOwn(views, hash) ? hash : 'path';
    currentTask = null;
    views[route]();
  }
  setMenuOpen(false);
  updateHeader();
  decorate();
  if (event?.type === 'hashchange') $('#main').focus({preventScroll: true});
}

function intro(title, sub = '', right = '') {
  return `<header class="page-intro">
    <div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${right}
  </header>`;
}

function paneSwitcher(label, choices) {
  return `<div class="pane-switch" role="group" aria-label="${label}">
    ${choices.map(([id, title], i) => `<button type="button" data-show-pane="${id}" aria-controls="${id}" aria-pressed="${i === 0}">${title}</button>`).join('')}
  </div>`;
}

function showPane(id) {
  $('#main').dataset.pane = id;
  for (const button of document.querySelectorAll('.pane-switch button')) {
    button.setAttribute('aria-pressed', String(button.dataset.showPane === id));
  }
}

function moduleCard(m) {
  const group = moduleTasks(m.id);
  const solved = group.filter(t => state.completed.includes(t.id)).length;
  const available = unlocked(group[0].id);
  const next = group.find(t => !state.completed.includes(t.id) && unlocked(t.id));
  const buttonLabel = next ? (solved ? 'Продолжить' : 'Начать') : 'Повторить';
  return `<article class="module-card ${available ? 'available' : 'locked'}">
    <span class="module-icon ${m.color}">${icon(m.icon)}</span>
    <div class="module-copy"><h3>${m.title}</h3><p>${m.tags.map(esc).join(' · ')}</p></div>
    <div class="module-entry"><span>${solved} / ${group.length}</span>
      ${available
        ? `<button class="module-open" data-task="${next?.id ?? group[0].id}">${buttonLabel}</button>`
        : `<button class="module-open" data-locked="${m.id}">${icon('lock')}После темы ${m.id}</button>`}
    </div>
  </article>`;
}
function heroArt(){return `<div class="hero-visual" aria-hidden="true"><div class="grid-pattern"></div><div class="floating-code"><div class="code-dots"><i></i><i></i><i></i></div><code><span class="pink">print</span>(<span class="green">"Привет, мир!"</span>)<br><span style="color:#b5bfa7"># всё начинается здесь</span></code></div><div class="float-success">${icon('checkcircle')}Первая победа!</div><svg class="path-art" viewBox="0 0 230 140"><path d="M12 139v-22h43V90h43V63h43V36h43V9h45v131" fill="#d9e8c1"/><path d="M12 117h43V90h43V63h43V36h43V9h45" fill="none" stroke="#b9cf9e" stroke-width="1"/><path d="M14 111c65 0 62-40 107-51 31-7 43-21 62-39" fill="none" stroke="#9cba7c" stroke-width="1.5" stroke-dasharray="3 4"/><circle cx="55" cy="89" r="11" fill="#f6f9ef" stroke="#c0d5a7"/><path d="m51 89 3 3 6-7" fill="none" stroke="#84a663" stroke-width="1.5"/><circle cx="140" cy="36" r="12" fill="#17684e"/><path d="m136 36 3 3 6-7" fill="none" stroke="#d8eaae" stroke-width="1.5"/><path d="M185 9v-23m0 0 17 5-17 5" fill="#729a51" stroke="#729a51" transform="translate(0 17)"/></svg></div>`;}
function renderDashboard() {
  const complete = state.completed.length;
  const current = tasks[nextId()];
  const finished = complete === tasks.length;
  const today = state.solvedDays.includes(dateKey());
  const date = new Intl.DateTimeFormat('ru', {day: 'numeric', month: 'long'}).format(new Date());
  const action = finished ? 'Повторить проект' : complete ? 'Продолжить обучение' : 'Начать учиться';
  const main = $('#main');
  main.dataset.pane = 'overview';
  main.innerHTML = intro('Основы Python', `${modules.length} модулей · ${tasks.length} практических задач`, `<span class="date-label">${icon('calendar')}${date}</span>`)
    + paneSwitcher('Раздел курса', [['overview', 'Обзор'], ['course', 'Темы курса']])
    + `<div class="dashboard-panes">
      <section class="overview-pane scroll-pane" id="overview" tabindex="0" aria-label="Обзор курса">
        <section class="hero">
          <div class="hero-copy"><div class="eyebrow">${finished ? 'Маршрут пройден' : 'Следующая задача'}</div>
            <h2>${esc(current.title)}</h2>
            <p>${esc(current.brief)}</p>
            <button class="primary" data-task="${current.id}">${action}</button>
            <span class="hero-meta">${current.minutes} ${plural(current.minutes, 'минута', 'минуты', 'минут')}</span>
          </div>${heroArt()}
        </section>
        <section class="stats-row" aria-label="Твой прогресс">
          <div class="stat"><strong>${complete}<span>/ ${tasks.length}</span></strong><p>задач решено</p></div>
          <div class="stat"><strong>${totalXP()}<span>XP</span></strong><p>очков опыта</p></div>
          <div class="stat"><strong>${completedModules()}<span>/ ${modules.length}</span></strong><p>модулей пройдено</p></div>
        </section>
        <section class="plan-card"><div class="plan-heading"><h3>План на сегодня</h3><span>${today ? 'Выполнен' : '15 минут'}</span></div>
          <ul class="daily-plan">${['Прочитай условие и пример', 'Напиши своё решение', 'Запусти проверку'].map(step =>
            `<li><span class="plan-check ${today ? 'checked' : ''}" aria-hidden="true">${today ? icon('check') : ''}</span>${step}</li>`).join('')}
          </ul>
        </section>
      </section>
      <section class="course-panel" id="course" aria-labelledby="course-title">
        <header class="panel-heading"><h2 id="course-title">Темы курса</h2><button class="text-link" data-route="tasks">Все ${tasks.length} задач</button></header>
        <div class="module-list scroll-pane" tabindex="0" role="region" aria-label="Список тем курса">
          ${modules.map(moduleCard).join('')}
          <p class="route-note">${icon('lock')}Пройди задачи темы, чтобы открыть следующую.</p>
        </div>
      </section>
    </div>`;
}
function taskRow(t){const solved=state.completed.includes(t.id),open=unlocked(t.id);return `<button class="task-row" ${open?`data-task="${t.id}"`:`data-locked-task="${t.id}"`}><span class="task-status ${solved?'done':open?'':'locked'}">${solved?icon('check'):open?String(t.id+1).padStart(2,'0'):icon('lock')}</span><span class="task-info"><span class="task-module">${modules[t.module].title}</span><strong>${t.title}</strong><p>${t.brief}</p></span><span class="task-meta">${t.minutes} мин · ${t.xp} XP</span>${icon(open?'arrow':'lock')}</button>`;}
function matchingTasks() {
  return tasks.filter(t => (filter === 'all' || filter === 'available' && unlocked(t.id) ||
    filter === 'solved' && state.completed.includes(t.id) || String(t.module) === filter) &&
    `${t.title} ${t.brief} ${modules[t.module].title}`.toLowerCase().includes(query.toLowerCase()));
}

function renderTaskRows() {
  const matches = matchingTasks();
  const list = $('#task-list');
  list.innerHTML = matches.length ? matches.map(taskRow).join('') :
    '<div class="empty-state"><h3>Задач не найдено</h3><p>Измени запрос или фильтр.</p></div>';
  list.scrollTop = 0;
  $('#task-count').textContent = `${matches.length} ${plural(matches.length, 'задача', 'задачи', 'задач')}`;
}

function renderTasks() {
  $('#main').innerHTML = intro('Все задачи') + `<div class="task-tools">
    <label class="task-query">${icon('search')}<input id="task-search" type="search" value="${esc(query)}" placeholder="Поиск по задачам" aria-label="Поиск по задачам"></label>
    <label class="task-filter"><select id="task-filter" aria-label="Фильтр задач">
      <option value="all">Все задачи</option><option value="available">Доступные</option><option value="solved">Решённые</option>
      <optgroup label="Темы курса">${modules.map(m => `<option value="${m.id}">${m.title}</option>`).join('')}</optgroup>
    </select></label>
    <span id="task-count" role="status"></span>
  </div>
  <div class="task-list panel-scroll scroll-pane" id="task-list" tabindex="0" role="region" aria-label="Список задач"></div>`;
  $('#task-filter').value = filter;
  renderTaskRows();
}

function renderCheats() {
  $('#main').innerHTML = intro('Шпаргалка', 'Синтаксис и примеры по темам курса.') + `
    <section class="cheat-grid panel-scroll scroll-pane" tabindex="0" aria-label="Материалы шпаргалки">
      ${modules.map(m => `<article class="cheat-content" id="cheat-${m.id}">
        <div class="cheat-title"><div class="module-icon ${m.color}">${icon(m.icon)}</div><h2>${m.title}</h2></div>
        ${m.theory}</article>`).join('')}
    </section>`;
}

function renderProgress() {
  const count = state.completed.length;
  const percent = Math.round(count / tasks.length * 100);
  const awards = [
    ['🌱', 'Первая строка', 'Реши первую задачу', count >= 1],
    ['🧭', 'Разведчик', 'Пройди первый модуль', moduleTasks(0).every(t => state.completed.includes(t.id))],
    ['🏆', 'Основы освоены', `Реши все ${tasks.length} задач`, count === tasks.length]
  ];
  $('#main').innerHTML = intro('Мой прогресс') + `
    <section class="progress-pane panel-scroll scroll-pane" tabindex="0" aria-label="Статистика и сохранение прогресса">
      <section class="progress-overview"><div class="progress-ring" style="--value:${percent}%"><div class="progress-ring-inner">
        <strong>${percent}%</strong><span>${count} из ${tasks.length} задач</span></div></div>
        <div><span class="badge">${icon('bolt')}${totalXP()} XP</span>
          <h2>${count === tasks.length ? 'Курс пройден' : 'Пройдено модулей ' + completedModules() + ' из ' + modules.length}</h2>
          <button class="primary" data-task="${nextId()}">${count === tasks.length ? 'Повторить проект' : count ? 'Продолжить практику' : 'Решить первую задачу'}</button>
        </div>
      </section>
      <h2>Достижения</h2>
      <div class="achievements">${awards.map(([symbol, title, text, earned]) => `<article class="achievement ${earned ? 'earned' : ''}">
        <span aria-hidden="true">${symbol}</span><strong>${title}</strong><p>${text}</p></article>`).join('')}</div>
      <section aria-label="Решено по темам">${modules.map(m => {
        const group = moduleTasks(m.id);
        const solved = group.filter(t => state.completed.includes(t.id)).length;
        return `<div class="progress-module"><div class="module-icon ${m.color}">${icon(m.icon)}</div>
          <div class="progress-module-info"><strong>${m.title}</strong><div class="progress-track"><span style="width:${solved / group.length * 100}%"></span></div></div>
          <span>${solved} / ${group.length}</span></div>`;
      }).join('')}</section>
      <p class="storage-note">${icon('shield')}Прогресс и черновики хранятся в этом браузере. Скачай файл, чтобы перенести их на другое устройство.</p>
      ${storageWarning ? '<p class="error-note">Сохранение в браузере недоступно. Скачай прогресс перед закрытием страницы.</p>' : ''}
      <div class="progress-actions"><button class="secondary" data-action="export">${icon('download')}Скачать прогресс</button>
        <button class="secondary" data-action="import">${icon('upload')}Загрузить прогресс</button>
        <button class="text-link" data-action="reset-progress">Сбросить прогресс</button><input id="import-file" type="file" accept="application/json,.json" hidden>
      </div>
    </section>`;
}
function renderPractice() {
  advanceRoute = null;
  const t = tasks[currentTask];
  const m = modules[t.module];
  const group = moduleTasks(m.id);
  const sample = t.tests[0];
  const main = $('#main');
  main.dataset.pane = 'problem';
  main.innerHTML = `
    <header class="practice-head">
      <button class="back-link" data-route="tasks">${icon('back')}К списку задач</button>
      <div class="practice-top"><div><h1>${esc(t.title)}</h1><p>${m.title} · Задача ${t.number} из ${group.length}</p></div>
        <span class="badge">${icon('clock')}${t.minutes} ${plural(t.minutes, 'минута', 'минуты', 'минут')} · ${t.xp} XP</span>
      </div>
    </header>
    ${paneSwitcher('Рабочая область задачи', [['problem', 'Условие'], ['workbench', 'Редактор']])}
    <div class="practice-layout">
      <section id="problem" class="problem-card" aria-label="Условие и теория">
        <div class="tabs"><button data-practice-tab="task" class="active" aria-pressed="true">Задача</button><button data-practice-tab="theory" aria-pressed="false">Коротко о теме</button></div>
        <div class="problem-content scroll-pane" id="problem-content" tabindex="0" role="region" aria-label="Текст задачи и подсказки"></div>
        <div class="module-mini-nav"><span>Задача ${t.number} из ${group.length}</span><span>${state.completed.includes(t.id) ? 'Решено ✓' : `Шаг ${t.id + 1} из ${tasks.length}`}</span></div>
      </section>
      <section id="workbench" class="workbench" aria-label="Код и результаты">
        <div class="code-and-output" tabindex="0" role="region" aria-label="Редактор и консоль">
        <section class="editor-card">
          <div class="editor-toolbar"><span class="file-tab">${icon('code')}main.py</span>
            <div class="editor-toolbar-tools"><span>Python 3</span>
              <button data-action="reset-code" title="Вернуть начальный код" aria-label="Вернуть начальный код">${icon('reset')}</button>
              <button data-action="download-code" title="Скачать код" aria-label="Скачать код">${icon('download')}</button>
            </div>
          </div>
          <div class="editor-fields">
            <div class="editor-wrap"><div class="line-numbers" id="line-numbers" aria-hidden="true"></div>
              <textarea id="code-editor" class="code-editor" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Редактор кода Python" wrap="off">${esc(state.drafts[t.id] ?? t.starter)}</textarea>
            </div>
            <details class="editor-input"><summary>${sample.expr ? 'Пример вызова функции' : 'Входные данные'}</summary>
              ${sample.expr ? `<small>Добавь вызов в конце кода, например <code>print(${esc(sample.expr)})</code>. При проверке функция вызывается автоматически.</small>` :
                `<textarea id="stdin" rows="2" aria-label="Входные данные программы" spellcheck="false">${esc(sample.input)}</textarea><small>По одному значению на строку. У проверочных тестов свои данные.</small>`}
            </details>
          </div>
        </section>
        <section class="output-card" aria-label="Консоль и проверка">
          <div class="output-heading"><strong>Консоль и проверка</strong><span id="runtime-status" class="runtime-status"></span></div>
          <div class="console-scroll scroll-pane" tabindex="0" role="region" aria-label="Результаты выполнения">
            <div class="output-body output-placeholder" id="output" role="status" aria-live="polite">Здесь появится результат твоего кода.</div>
            <div id="test-results"></div><div id="success-area"></div>
          </div>
        </section>
        </div>
        <div class="editor-actions">
          <button class="run-button" data-action="run" id="run-button">${icon('play')}Запустить</button>
          <button class="check-button" data-action="submit-practice" id="check-button">Проверить решение</button>
        </div>
      </section>
    </div>`;
  renderProblem();
  syncLines();
  setRuntimeStatus();
}
function renderProblem(){const t=tasks[currentTask];if(practiceTab==='theory'){$('#problem-content').innerHTML=modules[t.module].theory;return;}const test=t.tests[0];$('#problem-content').innerHTML=`<span class="badge">${state.completed.includes(t.id)?'Решено ✓':t.module<2?'Первые шаги':t.module<4?'Чуть сложнее':'Собираем навыки'}</span><h3>${t.brief}</h3><p>${t.body}</p>${test.expr?`<div style="margin-top:20px"><div class="example-label">Пример вызова</div><pre>${esc(test.expr)}\n# → ${esc(formatExpected(test.expected))}</pre></div>`:`<div class="io-example"><div><div class="example-label">Ввод</div><pre>${test.input?esc(test.input):'Нет ввода'}</pre></div><div><div class="example-label">Вывод</div><pre>${esc(test.expected)}</pre></div></div>`}<div class="hint-actions"><button class="secondary" data-action="hint">${icon('bulb')}${hintOpen?'Скрыть подсказку':'Нужна подсказка'}</button><button class="text-link" data-action="solution">${solutionOpen?'Скрыть решение':'Посмотреть решение'}</button></div>${hintOpen?`<div class="hint-box"><strong>Маленькая подсказка</strong>${esc(t.hint)}</div>`:''}${solutionOpen?`<div class="solution-block"><div class="example-label">Один из вариантов решения</div><pre>${esc(t.solution)}</pre><p class="small muted">Попробуй объяснить каждую строку, а затем написать код самостоятельно.</p></div>`:''}`;}
function formatExpected(v){if(typeof v==='string')return v;if(v===true)return 'True';if(v===false)return 'False';return JSON.stringify(v);}
function syncLines(){const ta=$('#code-editor'),ln=$('#line-numbers');if(ta&&ln){ln.textContent=ta.value.split('\n').map((_,i)=>i+1).join('\n');ln.scrollTop=ta.scrollTop;}}
function setRuntimeStatus(){const el=$('#runtime-status');if(!el)return;el.className='runtime-status '+(engineReady?'ready':'');el.innerHTML=`<i></i>${engineReady?'Python готов':engineError?'Нужен интернет · повтори запуск':worker?'Подключаем Python…':'Готов к запуску'}`;}
function ensureEngine(){
  if(readyPromise)return readyPromise;
  engineError=false;engineReady=false;
  readyPromise=new Promise((resolve,reject)=>{
    readyReject=reject;
    worker=new Worker(new URL('./python-worker.js',import.meta.url));
    initTimeout=setTimeout(()=>failEngine('Не удалось загрузить Python. Проверь интернет и нажми «Запустить» ещё раз.'),60000);
    function failEngine(message){clearTimeout(initTimeout);engineError=true;engineReady=false;worker?.terminate();worker=null;readyPromise=null;readyReject=null;setRuntimeStatus();reject(new Error(message));if(pending){clearTimeout(timeout);pending.reject(new Error(message));pending=null;}}
    worker.onerror=()=>failEngine('Не удалось подключить Python. Проверь интернет и повтори запуск.');
    worker.onmessage=({data})=>{
      if(data.type==='ready'){clearTimeout(initTimeout);engineReady=true;readyReject=null;setRuntimeStatus();resolve();}
      if(data.type==='init-error')failEngine('Не удалось загрузить Python. Проверь интернет и повтори запуск.');
      if((data.type==='result'||data.type==='error')&&pending&&pending.id===data.id){clearTimeout(timeout);const p=pending;pending=null;data.type==='result'?p.resolve(data):p.reject(new Error(data.error));}
    };
  });
  readyPromise.catch(()=>{});setRuntimeStatus();return readyPromise;
}
function stopRun(show=true){
  runEpoch++;
  if(readyReject){readyReject(new Error('Выполнение остановлено.'));readyReject=null;}
  worker?.terminate();worker=null;engineReady=false;readyPromise=null;engineError=false;clearTimeout(timeout);clearTimeout(initTimeout);
  const p=pending;pending=null;if(p)p.reject(new Error('Выполнение остановлено.'));busy=false;
  if(show&&$('#output')){$('#output').className='output-body';$('#output').textContent='Выполнение остановлено. Проверь условие завершения цикла.';setBusyUI(false);setRuntimeStatus();}
}
function updatePracticeAction(mode) {
  const check = $('#check-button');
  check.setAttribute('aria-disabled', String(busy));
  check.classList.toggle('advance-ready', Boolean(advanceRoute));
  if (busy && mode === 'check') {
    check.innerHTML = '<span class="spinner" aria-hidden="true"></span> Проверяем…';
  } else {
    check.textContent = advanceRoute === 'progress' ? 'Мой результат' :
      advanceRoute ? 'Следующая задача' : 'Проверить решение';
  }
}

function setBusyUI(value, mode) {
  const run = $('#run-button');
  run.innerHTML = value ? `${icon('close')}Остановить` : `${icon('play')}Запустить`;
  run.dataset.action = value ? 'stop' : 'run';
  updatePracticeAction(mode);
  $('#code-editor').readOnly = value;
  document.querySelectorAll('[data-action="reset-code"],[data-action="download-code"]')
    .forEach(el => el.disabled = value);
}

function submitPractice() {
  if (busy) return;
  if (advanceRoute) navigate(advanceRoute);
  else execute('check');
}

function saveDraft() {
  state.drafts[currentTask] = $('#code-editor').value;
  if (advanceRoute) {
    advanceRoute = null;
    updatePracticeAction();
  }
  save();
  syncLines();
}

async function execute(mode){
  if(busy)return;const epoch=++runEpoch,id=currentTask,t=tasks[id],code=$('#code-editor').value;if(!code.trim()){toast('Напиши немного кода, и можно запускать.');return;}
  busy=true;setBusyUI(true, mode);const out=$('#output');out.className='output-body output-placeholder';out.innerHTML=`<span class="loading-text"><span class="spinner"></span>${engineReady?'Выполняем код…':'Загружаем Python. Первый запуск может занять немного времени…'}</span>`;$('#test-results').innerHTML='';$('#success-area').innerHTML='';
  out.closest('.console-scroll').scrollTop = 0;
  const payload={code,mode,input:$('#stdin')?.value??'',tests:t.tests,required:t.required,syntax:t.syntax};
  try{
    const currentReady=ensureEngine();await currentReady;
    if(epoch!==runEpoch||!busy||currentTask!==id||route!=='practice')return;
    const result=await new Promise((resolve,reject)=>{const rid=++requestID;pending={id:rid,resolve,reject};timeout=setTimeout(()=>{worker?.terminate();worker=null;engineReady=false;readyPromise=null;pending=null;setRuntimeStatus();reject(new Error('Лимит 5 секунд. Возможно, цикл не заканчивается. Проверь его условие и попробуй снова.'));},5000);worker.postMessage({type:'execute',id:rid,payload});});
    if(epoch!==runEpoch||currentTask!==id||route!=='practice')return;
    state.attempts++;if(!state.days.includes(dateKey()))state.days.push(dateKey());save();updateHeader();
    out.className='output-body';
    if(mode==='run'){const r=result.results[0];out.textContent=r.error?`${r.output? r.output+'\n':''}${r.error}`:r.output||'Код выполнен. В этой программе нет вывода.';if(r.error)out.classList.add('error');}
    else{
      const passed=result.results.filter(r=>r.passed).length;
      out.textContent=result.passed?`Всё получилось! Пройдено ${passed} из ${result.results.length} тестов.`:`Пройдено ${passed} из ${result.results.length} тестов. Попробуй ещё — ты справишься.`;
      if(!result.passed)out.classList.add('error');
      $('#test-results').className='test-results';$('#test-results').innerHTML=result.results.map((r,i)=>`<div class="test-result ${r.passed?'':'failed'}">${icon(r.passed?'checkcircle':'close')}<details ${!r.passed?'open':''}><summary>Тест ${i+1}${r.label?` · ${esc(r.label)}`:''} · ${r.passed?'пройден':'проверь результат'}</summary><pre>${r.error?esc(r.error):`${r.input?'Ввод: '+esc(r.input)+'\n':''}Ожидается: ${esc(formatExpected(r.expected))}\nПолучено: ${esc(r.actual??'нет результата')}`}</pre></details></div>`).join('');
      if(result.passed){
        const first=!state.completed.includes(id);
        if(first&&unlocked(id)){state.completed.push(id);state.completed.sort((a,b)=>a-b);}
        if(!state.solvedDays.includes(dateKey()))state.solvedDays.push(dateKey());
        save();renderProblem();
        const miniNav=$('.module-mini-nav');if(miniNav)miniNav.lastElementChild.textContent='Решено ✓';
        const finished=state.completed.length===tasks.length;
        const moduleDone=moduleTasks(t.module).every(x=>state.completed.includes(x.id));
        advanceRoute = finished ? 'progress' : `practice/${nextId()}`;
        $('#success-area').innerHTML=`<div class="success-banner">${icon('checkcircle')}<div><strong>${finished?'Весь маршрут пройден!':moduleDone?'Модуль пройден!':'Отличная работа!'}</strong><p>${first?`+${t.xp} XP · `:''}${finished?'Ты освоил основы Python.':moduleDone?'Следующая тема уже открыта.':'Задача решена.'}</p></div></div>`;
      }
    }
  }catch(error){if(epoch===runEpoch&&currentTask===id&&route==='practice'){out.className='output-body error';out.textContent=error.message;}}
  finally{if(epoch===runEpoch&&currentTask===id&&route==='practice'){busy=false;setBusyUI(false);setRuntimeStatus();}}
}
function openDialog(content){const d=$('#dialog');d.innerHTML=content;d.showModal();}
function dialogHeader(title){return `<div class="dialog-heading"><h2>${title}</h2><button class="icon-button" data-action="close-dialog" aria-label="Закрыть">${icon('close')}</button></div>`;}
function searchDialog(){openDialog(dialogHeader('Найдём твою следующую задачу')+'<input class="search-input" type="search" id="global-search" placeholder="Например, циклы или сумма" aria-label="Поиск задачи"><div class="search-results" id="search-results"></div>');renderSearch('');$('#global-search').focus();}
function renderSearch(q){const list=tasks.filter(t=>`${t.title} ${t.brief} ${modules[t.module].title} ${modules[t.module].tags.join(' ')}`.toLowerCase().includes(q.toLowerCase()));$('#search-results').innerHTML=list.length?list.map(taskRow).join(''):'<div class="empty-state">Ничего не найдено. Попробуй другое слово.</div>';}
function download(name,content,type='text/plain;charset=utf-8'){const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function confirmDialog(title,body,action,label='Подтвердить'){openDialog(dialogHeader(title)+`<p>${body}</p><div class="confirm-actions"><button class="secondary" data-action="close-dialog">Отмена</button><button class="primary" data-action="${action}">${label}</button></div>`);}

document.addEventListener('click',event=>{
  if(event.target.closest('.skip-link')){event.preventDefault();$('#main').focus();return;}
  const el=event.target.closest('button,[data-route]');if(!el)return;
  if (el.dataset.route) {
    if (el.tagName === 'A' && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
    event.preventDefault();
    $('#dialog').close();
    navigate(el.dataset.route);
    return;
  }
  if(el.dataset.task!==undefined){$('#dialog').close();navigate('practice/'+el.dataset.task);return;}
  if(el.dataset.locked!==undefined){toast(`Сначала пройди модуль «${modules[+el.dataset.locked-1].title}».`);return;}
  if(el.dataset.lockedTask!==undefined){toast(`Следующая доступная задача — «${tasks[nextId()].title}». Решай по порядку, чтобы двигаться дальше.`);return;}
  if (el.dataset.showPane) {
    showPane(el.dataset.showPane);
    return;
  }
  if (el.dataset.practiceTab) {
    practiceTab = el.dataset.practiceTab;
    for (const button of document.querySelectorAll('[data-practice-tab]')) {
      const selected = button.dataset.practiceTab === practiceTab;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    }
    renderProblem();
    $('#problem-content').scrollTop = 0;
    return;
  }
  const action=el.dataset.action;
  if (action === 'menu') setMenuOpen(true);
  if (action === 'close-menu') setMenuOpen(false, true);
  if(action==='help')openDialog(dialogHeader('Шаг за шагом — к своему коду')+'<p>PYlearn — спокойное место для первой практики Python. Здесь можно пробовать и ошибаться.</p><ol><li><strong>Открой задачу.</strong> Вкладка «Коротко о теме» объяснит новый материал.</li><li><strong>Напиши код.</strong> Кнопка «Запустить» покажет вывод с твоими входными данными.</li><li><strong>Проверь решение.</strong> Несколько тестов проверят разные случаи. Если не получилось, открой подсказку.</li><li><strong>Двигайся дальше.</strong> После правильного решения открывается следующая задача. После каждого модуля — новая тема.</li></ol><p>Черновики и прогресс сохраняются в браузере. На странице «Мой прогресс» можно скачать резервную копию. Для первого запуска Python нужен интернет.</p><button class="primary" data-action="close-dialog">Всё понятно '+icon('check')+'</button>');
  if(action==='search')searchDialog();
  if(action==='close-dialog')$('#dialog').close();
  if(action==='hint'){hintOpen=!hintOpen;renderProblem();}
  if(action==='solution'){if(solutionOpen){solutionOpen=false;renderProblem();}else if(state.completed.includes(currentTask)||state.solutions.includes(currentTask)){solutionOpen=true;renderProblem();}else confirmDialog('Подсмотреть решение?','Сначала попробуй подсказку: так больше шансов разобраться самому. Если застрял, можно изучить готовый пример.','show-solution','Показать решение');}
  if(action==='show-solution'){state.solutions.push(currentTask);save();solutionOpen=true;$('#dialog').close();renderProblem();}
  if(action==='run')execute('run');
  if(action==='submit-practice')submitPractice();
  if(action==='stop')stopRun();
  if(action==='reset-code')confirmDialog('Начать код заново?','Текущий черновик этой задачи заменится начальным кодом. Пройденная задача останется в прогрессе.','confirm-reset-code','Начать заново');
  if(action==='confirm-reset-code'){$('#code-editor').value=tasks[currentTask].starter;saveDraft();$('#dialog').close();toast('Можно попробовать другой подход.');}
  if(action==='download-code')download(`pylearn-task-${currentTask+1}.py`,$('#code-editor').value);
  if(action==='export')download('pylearn-progress.json',JSON.stringify({format:'pylearn-v2',savedAt:new Date().toISOString(),...state},null,2),'application/json');
  if(action==='import')$('#import-file').click();
  if(action==='reset-progress')confirmDialog('Начать весь путь сначала?','Все решённые задачи, черновики и очки опыта будут удалены из этого браузера. Перед сбросом можно скачать прогресс.','confirm-reset-progress','Сбросить прогресс');
  if(action==='confirm-reset-progress'){state=emptyProgress();save();$('#dialog').close();renderProgress();updateHeader();toast('Новый старт. У тебя всё получится.');}
  if(action==='confirm-import'){state=validateState(importedState);save();$('#dialog').close();renderProgress();updateHeader();toast('Прогресс загружен. Можно продолжать!');importedState=null;}
});
let importedState=null;
document.addEventListener('change', event => {
  if (event.target.id === 'task-filter') {
    filter = event.target.value;
    renderTaskRows();
  }
});
document.addEventListener('input',event=>{const el=event.target;if(el.id==='code-editor')saveDraft();if(el.id==='task-search'){query=el.value;renderTaskRows();}if(el.id==='global-search')renderSearch(el.value);});
document.addEventListener('change',async event=>{if(event.target.id!=='import-file')return;const file=event.target.files?.[0];if(!file)return;try{if(file.size>2000000)throw Error('Файл слишком большой.');const raw=JSON.parse(await file.text());if(!['pylearn-v1','pylearn-v2'].includes(raw.format)||!Array.isArray(raw.completed))throw Error('Это не файл прогресса PYlearn.');importedState=validateState(raw);confirmDialog('Загрузить сохранённый прогресс?',`В файле ${importedState.completed.length} решённых задач. Текущий прогресс и черновики в этом браузере будут заменены.`,'confirm-import','Загрузить');}catch(error){toast(error.message||'Не удалось прочитать файл.');}event.target.value='';});
document.addEventListener('keydown',event=>{
  if(event.target.id==='code-editor'&&!event.target.readOnly&&event.key==='Tab'&&!event.shiftKey){event.preventDefault();const ta=event.target,start=ta.selectionStart,end=ta.selectionEnd;ta.setRangeText('    ',start,end,'end');saveDraft();}
  if(event.target.id==='code-editor'&&!event.target.readOnly&&event.key==='Enter'&&!event.ctrlKey&&!event.metaKey){event.preventDefault();const ta=event.target,before=ta.value.slice(0,ta.selectionStart),line=before.split('\n').pop(),indent=line.match(/^ */)[0]+(line.trimEnd().endsWith(':')?'    ':'');ta.setRangeText('\n'+indent,ta.selectionStart,ta.selectionEnd,'end');saveDraft();}
  if((event.ctrlKey||event.metaKey)&&event.key==='Enter'&&route==='practice'&&!document.querySelector('dialog[open]')){
    event.preventDefault();
    if (!event.repeat) submitPractice();
  }
  if(event.key==='/'&&!['INPUT','TEXTAREA'].includes(event.target.tagName)&&!document.querySelector('dialog[open]')){event.preventDefault();searchDialog();}
  if(event.key==='Escape' && !document.querySelector('dialog[open]') && $('.sidebar').classList.contains('mobile-open')) setMenuOpen(false, true);
});
document.addEventListener('scroll',event=>{if(event.target.id==='code-editor')syncLines();},true);
$('#dialog').addEventListener('click',event=>{const r=event.currentTarget.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)event.currentTarget.close();});
window.matchMedia('(max-width: 59.99rem)').addEventListener('change', () => setMenuOpen(false));
window.addEventListener('hashchange',renderFromHash);
decorate();renderFromHash();
