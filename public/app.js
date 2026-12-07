import { answerMatches, assessments, assessmentQuestions, courses, dailyDate, dailyQuestions, fixedOperation } from './curriculum.js';

const main = document.querySelector('main');
const storageKey = 'matematika-progress-v1';
const catalog = courses.flatMap(course => course.topics.flatMap(topic => topic.skills.map(skill => ({ course, topic, skill }))));
const dailyKeys = new Set(courses.map(course => `diario/${course.id}`));
const scoreLimits = new Map([
  ...catalog.map(({ course, skill }) => [skill.id, skill.build ? 3 : course.rounds]),
  ...assessments.map(assessment => [`prueba/${assessment.id}`, assessment.topics.length * assessment.perTopic]),
  ...[...dailyKeys].map(key => [key, 3]),
]);
let selectedCourse = courses[0];
let progress = loadProgress();
let round;

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey)) ?? {};
    return Object.fromEntries([...scoreLimits].flatMap(([key, limit]) => {
      const entry = saved[key];
      if (!entry || !Number.isInteger(entry.best) || entry.best < 0 || entry.best > limit ||
        !Number.isSafeInteger(entry.rounds) || entry.rounds < 0) return [];
      const recent = Array.isArray(entry.recent) ? entry.recent.filter(value => typeof value === 'boolean').slice(-8) : [];
      const day = dailyKeys.has(key) && /^\d{4}-\d{2}-\d{2}$/.test(entry.day) ? entry.day : undefined;
      return [[key, { best: entry.best, rounds: entry.rounds, recent, day }]];
    }));
  } catch {
    return {};
  }
}

function stars() {
  return catalog.reduce((total, { skill }) => total + (progress[skill.id]?.best ?? 0), 0);
}

function courseSkills(course) {
  return catalog.filter(entry => entry.course === course);
}

function courseTests(course) {
  return assessments.filter(entry => (entry.courseId ?? courses[0].id) === course.id);
}

function courseLink(course = selectedCourse) {
  return course === courses[0] ? '#' : `#curso/${course.id}`;
}

function sectionLink(section, course = selectedCourse) {
  return `#${section}/${course.id}`;
}

function practiceStatus(skill) {
  const entry = progress[skill.id];
  if (!entry?.recent?.length) {
    if (!entry?.rounds) return '';
    return entry.best >= Math.ceil(scoreLimits.get(skill.id) * .8) ? 'Con soltura' : 'Para repasar';
  }
  const last = entry.recent.slice(-3);
  if (last.length === 3 && last.every(Boolean)) return 'Con soltura';
  return last.every(Boolean) ? 'En práctica' : 'Para repasar';
}

function recommendedSkills(course) {
  return courseSkills(course).filter(({ skill }) => !skill.build && practiceStatus(skill) === 'Para repasar')
    .sort((left, right) => progress[right.skill.id].recent.filter(value => !value).length -
      progress[left.skill.id].recent.filter(value => !value).length);
}

function saveRound() {
  progress = { ...progress, ...loadProgress() };
  round.questions.forEach(({ skill }, index) => {
    if (!skill) return;
    const previous = progress[skill.id] ?? { best: 0, rounds: 0, recent: [] };
    progress[skill.id] = { ...previous, recent: [...previous.recent, round.outcomes[index]].slice(-8) };
  });
  const key = {
    practice: round.activity.id,
    test: `prueba/${round.activity.id}`,
    daily: `diario/${selectedCourse.id}`,
  }[round.mode];
  if (key) {
    const stored = progress[key];
    const previous = stored && (round.mode !== 'daily' || stored.day === round.day) ?
      stored : { best: 0, rounds: 0, recent: [] };
    const best = Math.max(previous.best, round.score);
    round.gained = best - previous.best;
    progress[key] = { ...previous, best, rounds: previous.rounds + 1, day: round.day };
  }
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress));
  } catch {
    round.storageUnavailable = true;
  }
}

function coursePicker(section) {
  return `<nav class="course-picker" aria-label="Cursos">
    ${courses.map(course => `<a href="${section ? sectionLink(section, course) : courseLink(course)}"${course === selectedCourse ? ' aria-current="page"' : ''}>${course.name}</a>`).join('')}
  </nav>`;
}

function topicArt(topic) {
  return `<span class="topic-art art-${topic.image}" aria-hidden="true"></span>`;
}

function home() {
  const course = selectedCourse;
  const first = course.topics[0].skills[0];
  const daily = progress[`diario/${course.id}`]?.day === dailyDate();
  return `
    <section class="hero" aria-labelledby="welcome">
      <div class="hero-copy">
        ${coursePicker()}
        <h1 id="welcome">Pequeños pasos,<br><em>grandes números.</em></h1>
        <p>Aprende matemáticas a tu ritmo, juega con los números y gana estrellas con cada reto.</p>
        <div class="hero-actions">
          <a class="button primary" href="#jugar/${first.id}">Empezar a jugar <span aria-hidden="true">→</span></a>
          <a class="button secondary" href="${sectionLink('diario')}">${daily ? 'Reto de hoy completado' : 'Reto diario'}</a>
        </div>
      </div>
      <div class="hero-art" aria-hidden="true"></div>
    </section>
    <section class="topics" aria-labelledby="topics-title">
      <div class="section-header">
        <div><h2 id="topics-title">¿A qué jugamos hoy?</h2><p>Elige lo que quieras practicar.</p></div>
        <a class="button secondary" href="#temas">Explorar por tema <span aria-hidden="true">→</span></a>
      </div>
      <div class="topic-grid">
        ${course.topics.map(topic => {
          const practiced = topic.skills.filter(skill => practiceStatus(skill)).length;
          return `<a class="topic-card" href="#tema/${topic.id}">
            ${topicArt(topic)}
            <div class="topic-copy">
              <h3>${topic.name}</h3>
              <p>${topic.description}</p>
              <div class="topic-meta"><span>${practiced ? `${practiced}/${topic.skills.length} practicados` : `${topic.skills.length} juegos`}</span><span class="card-arrow" aria-hidden="true">→</span></div>
            </div>
          </a>`;
        }).join('')}
      </div>
    </section>
    <section class="home-assessments">
      <div><h2>¿Probamos lo que sabes?</h2><p>Elige una prueba por temas o combina los del curso en un repaso.</p></div>
      <a class="button secondary" href="${sectionLink('pruebas')}">Elegir una prueba <span aria-hidden="true">→</span></a>
    </section>`;
}

function skillCard(skill) {
  const status = practiceStatus(skill);
  const mark = progress[skill.id];
  return `<a class="skill-card" href="#jugar/${skill.id}">
    <div><h3>${skill.name}</h3><p>${skill.description}</p>${status ? `<span class="skill-status">${status}</span>` : ''}</div>
    <div class="skill-end">${mark?.rounds ? `<span class="skill-stars">★ ${mark.best}/${scoreLimits.get(skill.id)}</span>` : ''}
      <span class="card-arrow" aria-hidden="true">→</span></div>
  </a>`;
}

function topicPage(topic) {
  const course = selectedCourse;
  return `<div class="inner-page">
    <a class="back" href="${courseLink()}">← Todos los temas de ${course.name}</a>
    <section class="topic-banner">
      ${topicArt(topic)}
      <div><span class="course-chip">${course.name}</span><h1>${topic.name}</h1><p>${topic.description}</p></div>
    </section>
    ${topic.id === 'operaciones' ? `<section class="training-callout">
      <div><h2>Practica un número</h2><p>Elige qué número quieres sumar o restar.</p></div>
      <a class="button secondary" href="#entrenar">Elegir número →</a>
    </section>` : ''}
    ${['Empieza', 'Practica', 'Desafío'].map((name, level) => {
      const skills = topic.skills.filter((skill, index) => (skill.level ?? Math.min(2, Math.floor(index / 2))) === level);
      return skills.length ? `<h2 class="inner-heading">${name}</h2><div class="skill-list">${skills.map(skillCard).join('')}</div>` : '';
    }).join('')}
  </div>`;
}

function themesPage() {
  return `<div class="inner-page">
    <a class="back" href="${courseLink()}">← Volver a explorar</a>
    <section class="progress-banner">
      <h1>Explorar por tema</h1>
      <p>Busca lo que quieres practicar en cualquiera de los cursos.</p>
      <label class="theme-label" for="themes-search">Buscar tema o habilidad</label>
      <input id="themes-search" class="theme-search" type="search" placeholder="Por ejemplo, reloj o sumas">
    </section>
    ${courses.map(course => `<section data-theme-course>
      <h2 class="inner-heading">${course.name}</h2>
      <div class="skill-list">${course.topics.map(topic => `<details class="review-card" data-theme-item>
        <summary><span>${topic.name}</span><span class="assessment-length">${topic.skills.length} juegos</span></summary>
        <div class="review-body"><div class="skill-list">${topic.skills.map(skillCard).join('')}</div>
          <a class="back theme-topic-link" href="#tema/${topic.id}">Ver recorrido de ${topic.name} →</a></div>
      </details>`).join('')}</div>
    </section>`).join('')}
    <p id="no-themes" class="inner-heading" hidden>No hay juegos con esa búsqueda.</p>
  </div>`;
}

function progressPage() {
  const course = selectedCourse;
  const skills = courseSkills(course).map(({ skill }) => skill);
  const tests = courseTests(course);
  const recommendations = recommendedSkills(course).slice(0, 3);
  const fluent = skills.filter(skill => practiceStatus(skill) === 'Con soltura');
  return `<div class="inner-page">
    <a class="back" href="${courseLink()}">← Volver a explorar</a>
    <section class="progress-banner">
      ${coursePicker('progreso')}
      <h1>Mi progreso</h1>
      <p>Las estrellas registran tu mejor ronda. El estado de cada habilidad refleja cómo te ha ido últimamente.</p>
      <div class="progress-numbers">
        <div><strong>★ ${skills.reduce((total, skill) => total + (progress[skill.id]?.best ?? 0), 0)}</strong><span>estrellas del curso</span></div>
        <div><strong>${skills.filter(skill => practiceStatus(skill)).length}/${skills.length}</strong><span>juegos practicados</span></div>
      </div>
      <p class="progress-tests"><a href="${sectionLink('pruebas')}">${tests.filter(assessment => progress[`prueba/${assessment.id}`]).length}/${tests.length} pruebas completadas →</a></p>
    </section>
    <h2 class="inner-heading">Qué practicar ahora</h2>
    ${recommendations.length ? `<div class="skill-list">${recommendations.map(({ skill }) => skillCard(skill)).join('')}</div>
      <a class="button primary progress-action" href="${sectionLink('repaso')}">Hacer mi repaso →</a>` :
      `<p>Completa un juego o una prueba para recibir sugerencias.</p><a class="button secondary progress-action" href="${sectionLink('diario')}">Hacer el reto diario →</a>`}
    ${fluent.length ? `<h2 class="inner-heading">Ya haces con soltura</h2><div class="skill-list">${fluent.slice(0, 5).map(skillCard).join('')}</div>` : ''}
    <h2 class="inner-heading">Tus mundos</h2>
    <div class="skill-list">${course.topics.map(topic => {
      const earned = topic.skills.reduce((total, skill) => total + (progress[skill.id]?.best ?? 0), 0);
      const possible = topic.skills.reduce((total, skill) => total + scoreLimits.get(skill.id), 0);
      return `<a class="skill-card" href="#tema/${topic.id}">
        <h3>${topic.name}</h3>
        <div class="skill-end"><span class="skill-stars">★ ${earned}/${possible}</span><span class="card-arrow" aria-hidden="true">→</span></div>
      </a>`;
    }).join('')}</div>
  </div>`;
}

function trainerPage() {
  return `<div class="inner-page">
    <a class="back" href="#tema/operaciones">← Sumas y restas</a>
    <section class="progress-banner">
      <span class="course-chip">${selectedCourse.name}</span>
      <h1>Practica un número</h1>
      <p>Elige un número del 0 al 10 para entrenarlo en cinco operaciones hasta 20.</p>
      <form class="trainer-form" data-trainer>
        <label>Operación <select name="operation"><option value="sumar">Sumar</option><option value="restar">Restar</option></select></label>
        <label>Número <select name="number">${Array.from({ length: 11 }, (_, number) => `<option value="${number}"${number === 3 ? ' selected' : ''}>${number}</option>`).join('')}</select></label>
        <button class="button primary" type="submit">Empezar →</button>
      </form>
    </section>
  </div>`;
}

function assessmentPage() {
  const course = selectedCourse;
  return `<div class="inner-page">
    <a class="back" href="${courseLink()}">← Volver a explorar</a>
    <section class="progress-banner assessment-banner">
      <span class="course-chip">${course.name}</span>
      <h1>Pruebas de repaso</h1>
      <p>Combina varios juegos. Elige una respuesta por pregunta y revisa tus aciertos al terminar. Puedes ir a tu ritmo.</p>
    </section>
    <h2 class="inner-heading">Elige una prueba</h2>
    <div class="assessment-grid">${courseTests(course).map(assessment => {
      const best = progress[`prueba/${assessment.id}`]?.best;
      const total = assessment.topics.length * assessment.perTopic;
      return `<a class="assessment-card" href="#prueba/${assessment.id}">
        <span class="assessment-length">${total} preguntas</span>
        <h3>${assessment.name}</h3>
        <p>${assessment.description}</p>
        <div class="topic-meta"><span>${best === undefined ? 'Empezar prueba' : `Mejor marca: ${best}/${total}`}</span><span class="card-arrow" aria-hidden="true">→</span></div>
      </a>`;
    }).join('')}</div>
  </div>`;
}

function assessmentResult(summary) {
  const { activity, questions, responses, score, storageUnavailable } = summary;
  return `<div class="game-page">
    <a class="back" href="${sectionLink('pruebas')}">← Todas las pruebas</a>
    <section class="result-panel assessment-banner">
      <span class="course-chip">${activity.name}</span>
      <h1 tabindex="-1">¡Prueba completada!</h1>
      <p>Has acertado <strong>${score} de ${questions.length}</strong> preguntas.</p>
      ${storageUnavailable ? '<p>Este navegador no permite guardar la marca al cerrar la página.</p>' : ''}
      <div class="result-actions">
        <button class="button primary" type="button" data-replay>Repetir la prueba <span aria-hidden="true">↻</span></button>
        ${score < questions.length ? `<a class="button secondary" href="${sectionLink('repaso')}">Repasar lo que me costó</a>` :
          `<a class="button secondary" href="${sectionLink('pruebas')}">Volver a las pruebas</a>`}
      </div>
    </section>
    <h2 class="inner-heading">Revisa tus respuestas</h2>
    <div class="skill-list">${questions.map((question, index) => {
      const selected = responses[index];
      const correct = answerMatches(question, selected);
      return `<details class="review-card">
        <summary><span>${index + 1}. ${question.skill.name}</span><span class="${correct ? 'review-correct' : 'review-incorrect'}">${correct ? 'Correcta' : 'Repasar'}</span></summary>
        <div class="review-body">
          <h3>${question.prompt}</h3>
          <div class="question-visual">${visualMarkup(question.visual, selected)}</div>
          <p>Tu respuesta: <strong>${responseText(question, selected)}</strong></p>
          ${correct || question.input === 'pattern' ? '' : `<p>Respuesta correcta: <strong>${responseText(question, question.correct)}</strong></p>`}
          <p>${question.explanation}</p>
          <a class="back" href="#jugar/${question.skill.id}">Practicar esta habilidad →</a>
        </div>
      </details>`;
    }).join('')}</div>
  </div>`;
}

function frameMarkup(visual, response = 0, interactive = false) {
  const fixed = visual.fixed ?? 0;
  const total = fixed + (typeof response === 'number' ? response : 0);
  return `<div class="ten-frames"${interactive ? '' : ` role="img" aria-label="${total} fichas en el tablero"`}>
    ${Array.from({ length: visual.capacity / 10 }, (_, frame) => `<div class="ten-frame">
      ${Array.from({ length: 10 }, (_, cell) => {
        const index = frame * 10 + cell;
        if (!interactive || index < fixed) return `<span class="frame-cell ${index < total ? 'frame-filled' : ''}" aria-hidden="true"></span>`;
        return `<button class="frame-cell toggle-piece" data-cell="${index}" type="button" aria-pressed="false" aria-label="Casilla ${index + 1}"></button>`;
      }).join('')}
    </div>`).join('')}
  </div>`;
}

function lineMarkup({ start, end }, interactive = false, picked) {
  return `<div class="number-line" aria-label="Recta desde ${start} hasta ${end}">
    ${Array.from({ length: end - start + 1 }, (_, index) => {
      const value = start + index;
      if (!index || value === end) return `<span class="line-end">${value}</span>`;
      return interactive ? `<button class="answer line-point" data-value="${value}" type="button" aria-label="Punto ${index} después del ${start}">●</button>` :
        `<span class="line-end${picked === value ? ' line-selected' : ''}">${picked === value ? value : '·'}</span>`;
    }).join('')}
  </div>`;
}

function visualMarkup(visual, response) {
  switch (visual.type) {
    case 'objects':
      return `<div class="objects">${visual.items.map(item => `<span role="img" aria-label="Manzana">${item}</span>`).join('')}</div>`;
    case 'sequence':
      return `<div class="sequence">${visual.items.map(item => `<span class="${item === '?' ? 'missing' : ''}">${item}</span>`).join('')}</div>`;
    case 'text':
      return `<div class="equation">${visual.value}</div>`;
    case 'story':
      return `<p class="story">${visual.value}</p>`;
    case 'frame':
      return frameMarkup(visual, response);
    case 'line':
      return lineMarkup(visual, false, response);
    case 'values':
      return visualMarkup({ type: 'sequence', items: visual.values });
    case 'baskets':
      return `<div class="choice-row">${visual.values.map(value => `<span class="apple-basket">${'🍎'.repeat(value)}</span>`).join('')}</div>`;
    case 'pattern-builder':
      return visualMarkup({ type: 'sequence', items: response ?? [] });
    case 'pick-objects':
      return pickMarkup(visual, response ?? []);
    case 'blocks':
      return `<div class="place-blocks">
        <div class="tens-blocks" role="img" aria-label="${visual.tens} barras de diez">${'<i></i>'.repeat(visual.tens)}</div>
        <div class="ones-blocks" role="img" aria-label="${visual.ones} cubitos sueltos">${'<i></i>'.repeat(visual.ones)}</div>
      </div>`;
    case 'apple-groups':
      return `<div class="choice-row apple-groups">${visual.groups.map((value, index) =>
        `<span class="apple-basket${visual.subtract && index === 1 ? ' removed' : ''}" role="img"
          aria-label="Cesta con ${value} manzanas${visual.subtract && index === 1 ? ', retirada' : ''}">${'🍎'.repeat(value)}</span>`
      ).join('')}</div>`;
    case 'equation-pair':
      return `<div class="equation-pair">${visual.items.map(item => `<div class="equation">${item}</div>`).join('')}</div>`;
    case 'fraction':
      return `<div class="fraction-bar" role="img" aria-label="Barra dividida en ${visual.parts} partes iguales con una coloreada">
        ${Array.from({ length: visual.parts }, (_, index) => `<i class="${index < visual.colored ? 'colored' : ''}"></i>`).join('')}</div>`;
    case 'ruler':
      return `<div class="ruler" role="img" aria-label="Cinta que empieza en el centímetro ${visual.start} y termina en el ${visual.end}">
        <div class="ruler-tape" style="--start:${visual.start};--end:${visual.end}"></div>
        <div class="ruler-marks">${Array.from({ length: 9 }, (_, index) => `<span>${index}</span>`).join('')}</div>
      </div>`;
    case 'thermometer':
      return `<div class="thermometer" role="img" aria-label="El nivel del termómetro llega a ${visual.degrees} grados">
        <div class="thermo-tube"><i style="height:${visual.degrees / 40 * 100}%"></i></div>
        <div class="thermo-marks">${Array.from({ length: 9 }, (_, index) => `<span>${(8 - index) * 5} °C</span>`).join('')}</div>
      </div>`;
    case 'bag':
      return `<div class="ball-bag" role="img" aria-label="${visual.red} bolas rojas y ${visual.blue} bolas azules">
        ${'<i class="ball-red"></i>'.repeat(visual.red)}${'<i class="ball-blue"></i>'.repeat(visual.blue)}
      </div>`;
    case 'arrow':
      return `<div class="equation" role="img" aria-label="Flecha hacia ${visual.direction.toLowerCase()}">${visual.value}</div>`;
    case 'coins':
      return `<div class="coins">${visual.values.map(value => `<span class="coin coin-${value}">${value} €</span>`).join('')}</div>`;
    case 'measure':
      return `<div class="measure" role="img" aria-label="Una cinta del largo de ${visual.value} cubos">
        <div class="measure-tape"></div>
        <div class="measure-blocks">${'<i></i>'.repeat(visual.value)}</div>
      </div>`;
    case 'shape': {
      const descriptions = {
        circle: 'Figura de borde curvo sin esquinas',
        square: 'Figura de cuatro lados rectos iguales',
        triangle: 'Figura de tres lados rectos',
        rectangle: 'Figura de dos lados rectos largos y dos cortos',
      };
      return `<div class="shape ${visual.shape}" role="img" aria-label="${descriptions[visual.shape]}"></div>`;
    }
    case 'clock': {
      const minute = visual.minute ?? 0;
      const next = visual.hour % 12 + 1;
      const hourDescription = minute ? `la corta entre el ${visual.hour} y el ${next}` : `la corta en el ${visual.hour}`;
      return `<div class="clock" role="img" aria-label="Reloj con la aguja larga en el ${minute ? 6 : 12} y ${hourDescription}">
        ${Array.from({ length: 12 }, (_, index) => {
          const hour = index + 1;
          const angle = hour * Math.PI / 6;
          return `<span style="left:${50 + 40 * Math.sin(angle)}%;top:${50 - 40 * Math.cos(angle)}%">${hour}</span>`;
        }).join('')}
        <i class="hour-hand" style="--angle:${visual.hour * 30 + minute / 2}deg"></i><i class="minute-hand" style="--angle:${minute * 6}deg"></i><i class="clock-pin"></i>
      </div>`;
    }
    case 'tally':
    case 'pictogram': {
      const mark = visual.type === 'tally' ? '│' : '★';
      return `<div class="bars">${visual.rows.map(({ label, value }) =>
        `<div class="bar-row"><span>${label}</span><span class="chart-marks" role="img" aria-label="${value} votos">${(mark + ' ').repeat(value)}</span></div>`
      ).join('')}</div>`;
    }
    default:
      return `<div class="bars">${visual.rows.map(({ label, value }, index) => `
        <div class="bar-row">
          <span>${label}</span>
          <div class="bar-cells bar-color-${index}" aria-label="${value} bloques" role="img">
            ${Array.from({ length: value }, () => '<i></i>').join('')}
          </div>
        </div>`).join('')}</div>`;
  }
}

function practiceQuestions(skill, length) {
  if (skill.build) return skill.build().map((question, index) => {
    const related = catalog.find(entry => entry.skill.id === ['tablero', 'bloques', 'recta'][index]);
    return { ...question, ...related };
  });
  const questions = [];
  for (let index = 0; index < length; index++) {
    let candidate = skill.generate();
    for (let retry = 0; retry < 12; retry++) {
      if (!questions.some(previous => previous.prompt === candidate.prompt &&
        JSON.stringify(previous.visual) === JSON.stringify(candidate.visual))) break;
      candidate = skill.generate();
    }
    questions.push({ ...candidate, skill });
  }
  return questions;
}

function startRound(route, activity, mode, topic, params) {
  let questions;
  let day;
  if (mode === 'test') {
    questions = assessmentQuestions(activity);
  } else if (mode === 'daily') {
    day = dailyDate();
    questions = dailyQuestions(selectedCourse, day);
  } else if (mode === 'review') {
    const candidates = recommendedSkills(selectedCourse).slice(0, 5);
    const pool = candidates.length ? candidates : courseSkills(selectedCourse).filter(({ skill }) => !skill.build).slice(0, 5);
    questions = Array.from({ length: selectedCourse.rounds }, (_, index) => {
      const entry = pool[index % pool.length];
      return { ...entry.skill.generate(), ...entry };
    });
  } else if (mode === 'trainer') {
    const { operation, number } = params;
    const available = Array.from({ length: 21 - number }, (_, index) => operation === 'restar' ? index + number : index);
    questions = Array.from({ length: 5 }, () => {
      const index = Math.floor(Math.random() * available.length);
      const [partner] = available.splice(index, 1);
      return fixedOperation(operation, number, partner);
    });
  } else {
    questions = practiceQuestions(activity, selectedCourse.rounds);
  }
  round = { route, activity, mode, topic, params, day, questions, index: 0, score: 0,
    missed: false, answered: false, draft: [], responses: [], outcomes: [] };
}

function backLink() {
  const links = {
    practice: [`#tema/${round.topic?.id}`, round.topic?.name],
    test: [sectionLink('pruebas'), 'Todas las pruebas'],
    daily: [courseLink(), 'Volver a explorar'],
    review: [sectionLink('progreso'), 'Mi progreso'],
    trainer: ['#entrenar', 'Elegir otro número'],
  };
  const [href, label] = links[round.mode];
  return `<a class="back" href="${href}">← ${label}</a>`;
}

function responseText(question, response) {
  if (question.input === 'pattern') return response.join(' ');
  if (question.input === 'pick') {
    if (question.visual.variant === 'apples' || question.visual.variant === 'snacks') return pickCount(question.visual, response.length);
    return response.length ? response.map(index => question.visual.names[index]).join(', ') : 'Ninguna';
  }
  return response;
}

function answerForm(content, help = '', disabled = false) {
  return `<form class="answer-form" data-answer-form>
    ${help ? `<p class="play-instruction">${help}</p>` : ''}
    ${content}
    <button class="button secondary check-answer" type="submit"${disabled ? ' disabled' : ''}>Comprobar</button>
  </form>`;
}

function pickCount(visual, count) {
  if (visual.variant === 'apples') return `${count} ${count === 1 ? 'manzana elegida' : 'manzanas elegidas'}`;
  if (visual.variant === 'snacks') return `${count} de ${visual.items.length} animales con manzana`;
  return `${count} ${count === 1 ? 'figura seleccionada' : 'figuras seleccionadas'}`;
}

function pickMarkup(visual, response = [], interactive = false) {
  return `<div class="choice-row pick-board pick-${visual.variant ?? 'figures'}">
    ${visual.items.map((item, index) => {
      const selected = response.includes(index);
      const marker = visual.variant === 'snacks' ? '🍎' : '✓';
      const contents = `<span aria-hidden="true">${item}</span><span class="pick-marker" aria-hidden="true">${marker}</span>`;
      return interactive ?
        `<button class="answer toggle-piece" type="button" data-cell="${index}" aria-label="${visual.names[index]}" aria-pressed="${selected}">${contents}</button>` :
        `<span class="pick-piece${selected ? ' pick-selected' : ''}" role="img" aria-label="${visual.names[index]}${selected ? ', seleccionado' : ''}">${contents}</span>`;
    }).join('')}
  </div>`;
}

function answerMarkup(question) {
  const visual = question.visual;
  if (question.input === 'number') {
    return answerForm(`<label class="number-entry">Tu respuesta
      <input name="number" inputmode="numeric" pattern="[0-9]{1,3}" maxlength="3" required autocomplete="off">
      </label><div class="keypad" aria-label="Teclado numérico">
        ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(number => `<button type="button" class="answer" data-key="${number}">${number}</button>`).join('')}
        <button type="button" class="answer key-delete" data-key="delete" aria-label="Borrar último dígito">⌫</button>
      </div>`);
  }
  if (question.input === 'frame') {
    const fixed = visual.fixed ?? 0;
    return answerForm(`${frameMarkup(visual, 0, true)}<p data-draft-count aria-live="polite">${fixed} fichas en el tablero</p>`,
      'Toca una casilla para poner o quitar una ficha.');
  }
  if (question.input === 'line') {
    if (visual.type === 'values') return `<div class="choice-row">
      ${visual.values.map(value => `<button class="answer" data-value="${value}" type="button">${value}</button>`).join('')}</div>`;
    if (visual.type === 'baskets') return `<div class="choice-row">
      ${visual.values.map(value => `<button class="answer basket-choice" data-value="${value}" type="button" aria-label="Cesta con ${value} manzanas">${'🍎'.repeat(value)}</button>`).join('')}</div>`;
    return lineMarkup(visual, true);
  }
  if (question.input === 'pattern') {
    return answerForm(`<div class="pattern-slots" aria-label="Tu patrón">
      ${Array.from({ length: visual.size * 2 }, (_, index) => `<span data-slot class="${index === visual.size ? 'second-group' : ''}">·</span>`).join('')}
      </div><div class="choice-row">
        ${visual.palette.map((item, index) => `<button class="answer" type="button" data-figure="${index}" aria-label="Añadir ${visual.names[index].toLowerCase()}">${item}</button>`).join('')}
        <button class="answer" type="button" data-figure="delete" aria-label="Borrar última figura">⌫</button>
      </div><p data-draft-count aria-live="polite">0 de ${visual.size * 2} figuras</p>`, 'Completa ambos grupos antes de comprobar.', true);
  }
  if (question.input === 'pick') {
    const help = visual.variant === 'snacks' ? 'Toca un animal para darle su manzana.' : 'Toca un dibujo para elegirlo. Tócalo otra vez para desmarcarlo.';
    return answerForm(`${pickMarkup(visual, [], true)}
      <p data-draft-count aria-live="polite">${pickCount(visual, 0)}</p>`, help);
  }
  return `<div class="answers ${question.options.length < 4 ? 'answers-short' : ''}">${question.options.map((option, position) => `
    <button class="answer" data-option="${position}" type="button">${option}</button>`).join('')}</div>`;
}

const playedInControl = new Set(['frame', 'line', 'pattern', 'pick']);

function canSpeak() {
  return 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

function playPage() {
  const { activity, mode, index, questions } = round;
  const question = questions[index];
  const assessment = mode === 'test';
  return `<div class="game-page">
    ${backLink()}
    <div class="game-heading">
      <div><span class="course-chip">${selectedCourse.name}</span><h1>${activity.name}</h1></div>
      <span class="question-count">${assessment ? 'Pregunta' : 'Reto'} ${index + 1} de ${questions.length}</span>
    </div>
    <progress class="round-progress" aria-label="Preguntas respondidas" max="${questions.length}" value="${index}"></progress>
    <section class="game-panel" aria-labelledby="question">
      <h2 id="question" tabindex="-1">${question.prompt}</h2>
      ${canSpeak() ? '<button class="button speech-button" type="button" data-speak>Escuchar el enunciado</button><span class="sr-only" data-speech-status aria-live="polite"></span>' : ''}
      ${playedInControl.has(question.input) ? '' : `<div class="question-visual">${visualMarkup(question.visual)}</div>`}
      ${answerMarkup(question)}
      <div class="game-actions">
        ${assessment ? '' : '<button class="button hint" type="button" aria-expanded="false" aria-controls="hint-text">Ver pista</button>'}
        <button class="button primary next" type="button" hidden>${index + 1 === questions.length ? 'Ver resultado' : assessment ? 'Siguiente pregunta' : 'Siguiente reto'} <span aria-hidden="true">→</span></button>
      </div>
      ${assessment ? '' : `<p class="hint-text" id="hint-text" hidden>${question.hint}</p>`}
      <p class="feedback" aria-live="polite"></p>
    </section>
  </div>`;
}

function resultPage() {
  if (round.mode === 'test') return assessmentResult(round);
  const { activity, mode, questions, score, gained, storageUnavailable } = round;
  const practice = mode === 'practice';
  const daily = mode === 'daily';
  const title = daily ? '¡Reto diario completado!' : mode === 'review' ? '¡Repaso completado!' : '¡Ronda completada!';
  return `<div class="game-page">
    ${backLink()}
    <section class="result-panel">
      <div class="result-stars" aria-hidden="true">${'★'.repeat(score)}${'☆'.repeat(questions.length - score)}</div>
      <h1 tabindex="-1">${title}</h1>
      <p>Acertaste ${score} de ${questions.length} retos a la primera.</p>
      ${practice ? `<p class="result-gained">${gained > 0 ? `Has ganado ${gained} ${gained === 1 ? 'estrella nueva' : 'estrellas nuevas'}.` : 'Puedes volver a jugar para mejorar tu marca.'}</p>` : ''}
      ${storageUnavailable ? '<p>Este navegador no permite guardar el progreso al cerrar la página.</p>' : ''}
      <div class="result-actions">
        <button class="button primary" type="button" data-replay>${daily ? 'Repetir el reto de hoy' : 'Jugar otra vez'} <span aria-hidden="true">↻</span></button>
        <a class="button secondary" href="${sectionLink('progreso')}">Ver mi progreso</a>
      </div>
      <p class="result-skill">${activity.name}</p>
    </section>
  </div>`;
}

function updateHeader(view) {
  document.querySelector('#star-count').textContent = stars();
  const balance = document.querySelector('.star-balance');
  balance.href = sectionLink('progreso');
  balance.setAttribute('aria-label', `${stars()} estrellas ganadas. Ver progreso.`);
  const navigation = [
    ['explore', courseLink()],
    ['tests', sectionLink('pruebas')],
    ['progress', sectionLink('progreso')],
  ];
  for (const [id, href] of navigation) {
    const link = document.querySelector(`#nav-${id}`);
    link.href = href;
    if (view === id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  document.querySelector('.site-footer span:last-child').textContent = `Matemáticas para ${selectedCourse.name}`;
}

function render(focus = false) {
  if (location.hash === '#contenido') return;
  if (focus && canSpeak()) speechSynthesis.cancel();
  const [view, id, parameter] = location.hash.slice(1).split('/');
  const skillEntry = view === 'jugar' ? catalog.find(entry => entry.skill.id === id) : undefined;
  const test = view === 'prueba' ? assessments.find(entry => entry.id === id) : undefined;
  const topicCourse = view === 'tema' ? courses.find(course => course.topics.some(topic => topic.id === id)) : undefined;
  const trainer = view === 'entrenamiento' && ['sumar', 'restar'].includes(id) && /^(?:[0-9]|10)$/.test(parameter ?? '');
  const explicitCourse = courses.find(course => course.id === id);
  selectedCourse = skillEntry?.course ?? topicCourse ??
    (test ? courses.find(course => course.id === (test.courseId ?? courses[0].id)) : undefined) ??
    ((view === 'entrenar' || trainer || !view) ? courses[0] : explicitCourse ?? selectedCourse);
  const topic = topicCourse?.topics.find(entry => entry.id === id);
  const specialModes = {
    diario: ['daily', { id: 'diario', name: 'Reto diario' }],
    repaso: ['review', { id: 'repaso', name: 'Mi repaso' }],
    entrenamiento: trainer ? ['trainer', { id: 'entrenamiento', name: `${id === 'sumar' ? 'Sumar' : 'Restar'} ${parameter}` }] : undefined,
  };
  const special = Object.hasOwn(specialModes, view) ? specialModes[view] : undefined;
  const route = location.hash;
  if (test || skillEntry || special) {
    if (round?.route !== route) {
      if (test) startRound(route, test, 'test');
      else if (skillEntry) startRound(route, skillEntry.skill, 'practice', skillEntry.topic);
      else startRound(route, special[1], special[0], undefined, trainer ? { operation: id, number: Number(parameter) } : undefined);
    }
    main.innerHTML = round.index === round.questions.length ? resultPage() : playPage();
  } else {
    round = undefined;
    if (view === 'progreso') main.innerHTML = progressPage();
    else if (view === 'pruebas') main.innerHTML = assessmentPage();
    else if (view === 'temas') main.innerHTML = themesPage();
    else if (view === 'entrenar') main.innerHTML = trainerPage();
    else if (topic) main.innerHTML = topicPage(topic);
    else main.innerHTML = home();
  }
  updateHeader(view === 'progreso' || view === 'repaso' ? 'progress' : view === 'pruebas' || test ? 'tests' : 'explore');
  if (focus) {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
}

function answer(response, button) {
  if (round.answered || button?.getAttribute('aria-disabled') === 'true') return;
  const current = round.questions[round.index];
  const feedback = main.querySelector('.feedback');
  const correct = answerMatches(current, response);
  const assessment = round.mode === 'test';
  if (!correct && !assessment) {
    round.missed = true;
    if (button) {
      button.classList.add('incorrect');
      button.setAttribute('aria-disabled', 'true');
    }
    feedback.textContent = 'Prueba otra vez. Puedes abrir la pista si te hace falta.';
    feedback.className = 'feedback try-again';
    return;
  }
  round.answered = true;
  const firstTry = correct && !round.missed;
  if (firstTry) round.score++;
  round.outcomes.push(firstTry);
  round.responses.push(response);
  button?.classList.add(assessment ? 'chosen' : 'correct');
  for (const control of main.querySelectorAll('.answer, .answer-form input, .check-answer, [data-cell]')) control.disabled = true;
  main.querySelector('progress').value = round.index + 1;
  const next = main.querySelector('.next');
  next.hidden = false;
  feedback.textContent = assessment ? 'Respuesta guardada.' : `¡Bien hecho! ${current.explanation}`;
  feedback.className = assessment ? 'feedback recorded' : 'feedback success';
  next.focus({ preventScroll: true });
}

function updateDraft(button, question) {
  if (button.hasAttribute('data-cell')) {
    const key = Number(button.dataset.cell);
    const on = button.getAttribute('aria-pressed') === 'true';
    round.draft = on ? round.draft.filter(value => value !== key) : [...round.draft, key].sort((a, b) => a - b);
    button.setAttribute('aria-pressed', String(!on));
    const total = round.draft.length + (question.visual.fixed ?? 0);
    const count = question.input === 'frame' ? `${total} ${total === 1 ? 'ficha' : 'fichas'} en el tablero` :
      pickCount(question.visual, total);
    main.querySelector('[data-draft-count]').textContent = count;
  } else if (button.hasAttribute('data-figure')) {
    const limit = question.visual.size * 2;
    if (button.dataset.figure === 'delete') round.draft.pop();
    else if (round.draft.length < limit) round.draft.push(question.visual.palette[Number(button.dataset.figure)]);
    main.querySelectorAll('[data-slot]').forEach((slot, index) => { slot.textContent = round.draft[index] ?? '·'; });
    main.querySelector('[data-draft-count]').textContent = `${round.draft.length} de ${limit} figuras`;
    main.querySelector('.check-answer').disabled = round.draft.length !== limit;
  } else {
    const input = main.querySelector('[name="number"]');
    input.value = button.dataset.key === 'delete' ? input.value.slice(0, -1) : (input.value + button.dataset.key).slice(0, 3);
  }
}

function speak(question) {
  speechSynthesis.cancel();
  const visual = question.visual;
  const detail = ['story', 'text'].includes(visual.type) ? ` ${visual.value}` : '';
  const message = new SpeechSynthesisUtterance(question.prompt + detail);
  message.lang = 'es-ES';
  message.rate = .9;
  const status = main.querySelector('[data-speech-status]');
  message.onerror = event => {
    if (event.error !== 'interrupted' && event.error !== 'canceled') {
      status.classList.remove('sr-only');
      status.textContent = 'La lectura en voz alta no está disponible en este dispositivo.';
    }
  };
  speechSynthesis.speak(message);
}

main.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || !round) return;
  const question = round.questions[round.index];
  if (button.matches('[data-option]')) {
    answer(question.options[Number(button.dataset.option)], button);
  } else if (button.matches('[data-value]')) {
    answer(Number(button.dataset.value), button);
  } else if (button.matches('[data-cell], [data-figure], [data-key]') && !round.answered) {
    updateDraft(button, question);
  } else if (button.matches('[data-speak]')) {
    speak(question);
  } else if (button.matches('.hint')) {
    const hint = main.querySelector('#hint-text');
    hint.hidden = !hint.hidden;
    button.setAttribute('aria-expanded', String(!hint.hidden));
    button.textContent = hint.hidden ? 'Ver pista' : 'Ocultar pista';
  } else if (button.matches('.next') && round.answered) {
    if (canSpeak()) speechSynthesis.cancel();
    round.index++;
    if (round.index === round.questions.length) {
      saveRound();
      main.innerHTML = resultPage();
      updateHeader(round.mode === 'test' ? 'tests' : round.mode === 'review' ? 'progress' : 'explore');
      main.querySelector('h1').focus();
    } else {
      round.answered = false;
      round.missed = false;
      round.draft = [];
      main.innerHTML = playPage();
      main.querySelector('#question').focus();
    }
  } else if (button.matches('[data-replay]')) {
    startRound(round.route, round.activity, round.mode, round.topic, round.params);
    main.innerHTML = playPage();
    main.querySelector('#question').focus();
  }
});

main.addEventListener('submit', event => {
  const form = event.target;
  if (form.matches('[data-trainer]')) {
    event.preventDefault();
    const data = new FormData(form);
    location.hash = `entrenamiento/${data.get('operation')}/${data.get('number')}`;
  } else if (form.matches('[data-answer-form]') && round) {
    event.preventDefault();
    const question = round.questions[round.index];
    const response = question.input === 'number' ? Number(new FormData(form).get('number')) :
      question.input === 'frame' ? round.draft.length : [...round.draft];
    answer(response);
  }
});

function normalizeSearch(value) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

main.addEventListener('input', event => {
  if (event.target.id !== 'themes-search') return;
  const query = normalizeSearch(event.target.value);
  let any = false;
  for (const group of main.querySelectorAll('[data-theme-course]')) {
    let visible = false;
    for (const item of group.querySelectorAll('[data-theme-item]')) {
      const topicMatch = normalizeSearch(item.querySelector('summary').textContent).includes(query);
      const cards = [...item.querySelectorAll('.skill-card')];
      cards.forEach(card => { card.hidden = !topicMatch && !normalizeSearch(card.textContent).includes(query); });
      item.hidden = !cards.some(card => !card.hidden);
      item.open = Boolean(query) && !item.hidden;
      visible ||= !item.hidden;
    }
    group.hidden = !visible;
    any ||= visible;
  }
  main.querySelector('#no-themes').hidden = any;
});

document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  main.focus();
});

window.addEventListener('hashchange', () => render(true));
render();
