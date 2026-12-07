import assert from 'node:assert/strict';
import test from 'node:test';
import { answerMatches, assessments, assessmentQuestions, buildFourteen, courses, dailyDate, dailyQuestions, fixedOperation } from '../public/curriculum.js';

const skills = courses.flatMap(course => course.topics.flatMap(topic => topic.skills));

test('cada juego tiene identificador propio y genera opciones válidas', () => {
  assert.equal(new Set(skills.map(skill => skill.id)).size, skills.length);
  for (const skill of skills) {
    for (let sample = 0; sample < 100; sample++) {
      const exercise = skill.generate();
      if (exercise.options) {
        assert.ok(exercise.options.length >= 2 && exercise.options.length <= 4, skill.id);
        assert.equal(new Set(exercise.options).size, exercise.options.length, skill.id);
        assert.ok(exercise.options.includes(exercise.correct), skill.id);
      }
      const correct = exercise.input === 'pattern'
        ? [...exercise.visual.palette.slice(0, exercise.visual.size), ...exercise.visual.palette.slice(0, exercise.visual.size)]
        : exercise.correct;
      assert.ok(answerMatches(exercise, correct), skill.id);
      assert.ok(!answerMatches(exercise, null), skill.id);
      assert.ok(exercise.prompt && exercise.hint && exercise.explanation && exercise.visual.type, skill.id);
    }
  }
});

test('las pruebas incluyen la cantidad prevista de preguntas de cada tema y no repiten habilidades', () => {
  for (const assessment of assessments) {
    for (let sample = 0; sample < 30; sample++) {
      const questions = assessmentQuestions(assessment);
      assert.equal(questions.length, assessment.topics.length * assessment.perTopic);
      assert.equal(new Set(questions.map(question => question.skill.id)).size, questions.length);
      for (const topic of assessment.topics) {
        assert.equal(questions.filter(question => question.topic.id === topic).length, assessment.perTopic);
      }
    }
  }
});

test('las operaciones presentan una respuesta correcta y cantidades del nivel anunciado', () => {
  const operationSkills = skills.filter(skill => /^(sumar|restar)(-20)?$/.test(skill.id));
  for (const skill of operationSkills) {
    const limit = skill.id.endsWith('-20') ? 20 : 10;
    for (let sample = 0; sample < 100; sample++) {
      const { visual, correct, options } = skill.generate();
      const [, first, operator, second] = visual.value.match(/^(\d+) ([+−]) (\d+) = \?$/);
      assert.equal(correct, operator === '+' ? Number(first) + Number(second) : Number(first) - Number(second));
      assert.ok(Number(first) <= limit && Number(second) <= limit);
      assert.ok(options.every(option => option >= 0 && option <= limit));
    }
  }
});

test('el reto de cada curso es estable durante el día y usa la fecha de Madrid', () => {
  assert.equal(dailyDate(new Date('2026-12-07T23:30:00Z')), '2026-12-08');
  for (const course of courses) {
    const monday = dailyQuestions(course, '2026-12-07');
    const tuesday = dailyQuestions(course, '2026-12-08');
    assert.equal(monday.length, 3);
    assert.deepEqual(monday, dailyQuestions(course, '2026-12-07'));
    assert.notDeepEqual(monday, tuesday);
    assert.ok(monday.every(question => course.topics.includes(question.topic)));
  }
});

test('la construcción del 14 y los patrones libres aceptan las soluciones correctas', () => {
  const journey = buildFourteen();
  assert.deepEqual(journey.map(question => question.input), ['frame', 'number', 'line']);
  assert.ok(journey.every(question => answerMatches(question, 14)));
  const pattern = skills.find(skill => skill.id === 'infantil-inventar').generate();
  const [a, b, c] = pattern.visual.palette;
  assert.ok(answerMatches(pattern, [a, b, a, b]));
  assert.ok(answerMatches(pattern, [c, a, c, a]));
  assert.ok(!answerMatches(pattern, [a, a, a, a]));
  assert.ok(!answerMatches(pattern, [a, b, b, a]));
});

test('entrenar un número lo mantiene fijo y conserva los resultados en el rango', () => {
  for (let number = 0; number <= 10; number++) {
    for (let sample = 0; sample < 30; sample++) {
      for (const operation of ['sumar', 'restar']) {
        const { visual, correct } = fixedOperation(operation, number);
        const [, first, sign, second] = visual.value.match(/^(\d+) ([+−]) (\d+) = \?$/);
        assert.equal(Number(second), number);
        assert.equal(correct, sign === '+' ? Number(first) + number : Number(first) - number);
        assert.ok(correct >= 0 && correct <= 20);
      }
    }
  }
});

test('los juegos táctiles de Infantil validan cantidad, reparto y color', () => {
  const skillById = id => skills.find(skill => skill.id === id);
  for (let sample = 0; sample < 20; sample++) {
    const apples = skillById('infantil-tocar-manzanas').generate();
    const available = apples.visual.items.length;
    const target = apples.targetCount;
    const lastApples = Array.from({ length: target }, (_, index) => available - target + index);
    assert.ok(answerMatches(apples, lastApples));
    assert.ok(!answerMatches(apples, lastApples.slice(1)));
    assert.ok(!answerMatches(apples, [available, ...lastApples.slice(1)]));
    if (target > 1) assert.ok(!answerMatches(apples, Array(target).fill(0)));

    const snack = skillById('infantil-merienda').generate();
    assert.ok(answerMatches(snack, snack.visual.items.map((_, index) => index)));
    assert.ok(!answerMatches(snack, snack.correct.slice(1)));

    const colors = skillById('infantil-colores').generate();
    const wanted = colors.prompt.split(' ').at(-1);
    const expected = colors.visual.names.flatMap((name, index) => name.endsWith(wanted) ? [index] : []);
    assert.equal(expected.length, 2);
    assert.notEqual(colors.visual.items[expected[0]], colors.visual.items[expected[1]]);
    assert.ok(answerMatches(colors, expected));
    assert.ok(!answerMatches(colors, colors.visual.names.flatMap((name, index) => name.endsWith(wanted) ? [] : [index]).slice(0, 2)));
  }
});
