export const roundLength = 5;

let draw = () => Math.random();

function random(min, max) {
  return Math.floor(draw() * (max - min + 1)) + min;
}

function shuffled(values) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index--) {
    const other = random(0, index);
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

function choose(values) {
  return values[random(0, values.length - 1)];
}

function question(prompt, visual, correct, alternatives, hint, explanation) {
  return { prompt, visual, correct, options: shuffled([correct, ...alternatives]), hint, explanation };
}

function numberQuestion(prompt, visual, correct, hint, explanation, min = 0, max = Infinity) {
  const nearby = [correct - 3, correct - 2, correct - 1, correct + 1, correct + 2, correct + 3];
  return question(prompt, visual, correct, shuffled(nearby.filter(number => number >= min && number <= max)).slice(0, 3), hint, explanation);
}

function text(value) {
  return { type: 'text', value };
}

function sequenceVisual(items) {
  return { type: 'sequence', items };
}

function count() {
  const total = random(2, 10);
  return numberQuestion('¿Cuántas manzanas hay?', { type: 'objects', items: Array(total).fill('🍎') }, total,
    'Señala cada manzana mientras cuentas en voz alta.', `Hay ${total} manzanas.`, 0, 10);
}

function sequence() {
  const start = random(1, 17);
  return numberQuestion('¿Qué número falta?', { type: 'sequence', items: [start, start + 1, '?', start + 3] }, start + 2,
    `Empieza en ${start} y avanza de uno en uno.`, `Después de ${start + 1} viene el ${start + 2}.`, 1, 20);
}

function addition(limit = 10) {
  const first = random(limit === 10 ? 1 : 8, limit - 1);
  const second = random(limit === 10 ? 1 : Math.max(1, 11 - first), limit - first);
  return numberQuestion('¿Cuánto suman?', { type: 'text', value: `${first} + ${second} = ?` }, first + second,
    `Empieza en ${first} y cuenta ${second} más.`, `${first} más ${second} son ${first + second}.`, 0, limit);
}

function subtraction(limit = 10) {
  const first = random(limit === 10 ? 3 : 11, limit);
  const second = random(1, first);
  return numberQuestion('¿Cuántos quedan?', { type: 'text', value: `${first} − ${second} = ?` }, first - second,
    `Imagina ${first} fichas y aparta ${second}.`, `${first} menos ${second} son ${first - second}.`, 0, limit);
}

const shapes = [
  { id: 'circle', name: 'Círculo', clue: 'Tiene un borde curvo y ningún pico.' },
  { id: 'square', name: 'Cuadrado', clue: 'Tiene cuatro lados iguales.' },
  { id: 'triangle', name: 'Triángulo', clue: 'Tiene tres lados y tres picos.' },
  { id: 'rectangle', name: 'Rectángulo', clue: 'En este dibujo tiene dos lados largos y dos cortos.' },
];

function identifyShape() {
  const shape = choose(shapes);
  return question('¿Cómo se llama esta figura?', { type: 'shape', shape: shape.id }, shape.name,
    shapes.filter(other => other !== shape).map(other => other.name), shape.clue, `Es un ${shape.name.toLowerCase()}.`);
}

function sides() {
  const shape = choose(shapes.slice(1));
  const total = shape.id === 'triangle' ? 3 : 4;
  return question('¿Cuántos lados rectos tiene esta figura?', { type: 'shape', shape: shape.id }, total,
    [2, 3, 4, 5].filter(number => number !== total), 'Recorre el borde y cuenta cada tramo recto.', `Tiene ${total} lados rectos.`);
}

function clock(half = false) {
  const hour = random(1, 12);
  const timePrefix = hour === 1 ? 'Es la' : 'Son las';
  if (half) {
    const next = hour % 12 + 1;
    return question('¿Qué hora marca el reloj?', { type: 'clock', hour, minute: 30 }, `${hour}:30`,
      [`${hour}:00`, `${next}:00`, `${next}:30`],
      'La aguja larga apunta al 6. La corta ya ha pasado la hora que debes leer.', `${timePrefix} ${hour} y media, o ${hour}:30.`);
  }
  return question('¿Qué hora marca el reloj?', { type: 'clock', hour }, `${hour}:00`,
    shuffled(Array.from({ length: 12 }, (_, index) => index + 1).filter(value => value !== hour)).slice(0, 3).map(value => `${value}:00`),
    'La aguja larga apunta al 12. Lee el número que señala la corta.', `${timePrefix} ${hour}:00.`);
}

function length() {
  const lengths = shuffled([2, 3, 4, 5]);
  const colors = ['Verde', 'Azul', 'Rosa', 'Naranja'];
  const longest = choose([true, false]);
  const size = longest ? Math.max(...lengths) : Math.min(...lengths);
  const correct = colors[lengths.indexOf(size)];
  return question(`¿Qué cinta es la más ${longest ? 'larga' : 'corta'}?`,
    { type: 'length', rows: colors.map((label, index) => ({ label, value: lengths[index] })) },
    correct, colors.filter(color => color !== correct), 'Las cintas empiezan en el mismo sitio. Mira dónde termina cada una.',
    `La cinta ${correct.toLowerCase()} es la más ${longest ? 'larga' : 'corta'}.`);
}

const patternItems = ['🟢', '🟣', '🔶', '🟦'];

function pattern(repeatingPair) {
  const [first, second, third] = shuffled(patternItems);
  const rule = repeatingPair ? [first, first, second] : [first, second, third];
  const index = random(rule.length * 2, rule.length * 2 + rule.length - 1);
  const correct = rule[index % rule.length];
  const items = Array.from({ length: index }, (_, position) => rule[position % rule.length]);
  return question('¿Qué figura viene después?', { type: 'sequence', items: [...items, '?'] },
    correct, patternItems.filter(item => item !== correct), 'Busca el primer grupo que se repite y síguelo de izquierda a derecha.',
    `El grupo que se repite es ${rule.join(' ')}.`);
}

const fruit = ['Manzana', 'Pera', 'Plátano', 'Fresa'];

function graph(compare) {
  const values = shuffled([2, 3, 5, 6]);
  const rows = fruit.map((label, index) => ({ label, value: values[index] }));
  const target = choose(rows);
  const visual = { type: 'graph', rows };
  if (compare) {
    const most = choose([true, false]);
    const extreme = most ? Math.max(...values) : Math.min(...values);
    const correct = rows.find(row => row.value === extreme).label;
    return question(`¿Qué fruta recibió ${most ? 'más' : 'menos'} votos?`, visual, correct, fruit.filter(label => label !== correct),
      `Busca la barra más ${most ? 'larga' : 'corta'}.`, `${correct} recibió ${extreme} votos.`);
  }
  return numberQuestion(`¿Cuántos votos recibió la opción «${target.label}»?`, visual, target.value,
    `Cuenta solo los bloques de la fila «${target.label}». Cada bloque es un voto.`, `La opción «${target.label}» recibió ${target.value} votos.`);
}

function numberOrder() {
  const [first, second, third, fourth] = shuffled(Array.from({ length: 20 }, (_, index) => index + 1)).slice(0, 4);
  const larger = choose([true, false]);
  const numbers = [first, second, third, fourth];
  const answer = larger ? Math.max(...numbers) : Math.min(...numbers);
  return question(`¿Cuál es el número ${larger ? 'mayor' : 'menor'}?`, sequenceVisual(numbers), answer,
    numbers.filter(number => number !== answer), 'Imagina los números colocados en una recta del 1 al 20.',
    `${answer} es el número ${larger ? 'mayor' : 'menor'} del grupo.`);
}

function neighbor() {
  const number = random(3, 18);
  const before = choose([true, false]);
  const answer = before ? number - 1 : number + 1;
  return numberQuestion(`¿Qué número va justo ${before ? 'antes' : 'después'}?`,
    sequenceVisual(before ? ['?', number] : [number, '?']), answer,
    `Desde ${number}, da un paso hacia ${before ? 'atrás' : 'delante'} al contar.`,
    `${answer} va justo ${before ? 'antes' : 'después'} de ${number}.`, 1, 20);
}

function placeValue() {
  const tens = random(1, 9);
  const ones = random(0, 9);
  const number = tens * 10 + ones;
  const askTens = choose([true, false]);
  const part = askTens ? 'decenas' : 'unidades';
  return numberQuestion(`¿Cuántas ${part} tiene este número?`, text(number), askTens ? tens : ones,
    `Fíjate en la cifra de la ${askTens ? 'izquierda' : 'derecha'}.`,
    `${number} tiene ${tens} ${tens === 1 ? 'decena' : 'decenas'} y ${ones} ${ones === 1 ? 'unidad' : 'unidades'}.`, 0, 9);
}

function ordinals() {
  const animals = shuffled(['🐱', '🐭', '🐰', '🐶', '🦊']);
  const positions = ['Primero', 'Segundo', 'Tercero', 'Cuarto', 'Quinto'];
  const index = random(0, animals.length - 1);
  return question(`¿En qué puesto está este animal? ${animals[index]}`, sequenceVisual(animals),
    positions[index], shuffled(positions.filter((_, position) => position !== index)).slice(0, 3),
    'Empieza por la izquierda: primero, segundo, tercero…', `Está en el puesto número ${index + 1}, el ${positions[index].toLowerCase()}.`);
}

function missingAddend() {
  const missing = random(1, 9);
  const known = random(1, 10 - missing);
  const total = known + missing;
  return numberQuestion('¿Qué número falta en la suma?', text(`${known} + ? = ${total}`), missing,
    `Cuenta cuántos pasos necesitas para ir de ${known} a ${total}.`,
    `${known} más ${missing} son ${total}.`, 0, 10);
}

function story() {
  const start = random(3, 12);
  const subtract = choose([true, false]);
  const change = random(1, subtract ? start : 20 - start);
  const total = subtract ? start - change : start + change;
  return numberQuestion('¿Cuántos lápices tiene ahora?',
    { type: 'story', value: `Leo tiene ${start} lápices. ${subtract ? 'Presta' : 'Le regalan'} ${change} ${change === 1 ? 'lápiz' : 'lápices'}.` },
    total, subtract ? 'Si presta lápices, le quedan menos. Usa una resta.' : 'Si recibe lápices, ahora tiene más. Usa una suma.',
    `${start} ${subtract ? 'menos' : 'más'} ${change} son ${total}.`, 0, 20);
}

function corners() {
  const shape = choose(shapes);
  const total = { circle: 0, triangle: 3, square: 4, rectangle: 4 }[shape.id];
  return question('¿Cuántas esquinas ves?', { type: 'shape', shape: shape.id }, total,
    [0, 2, 3, 4].filter(number => number !== total), 'Busca cada punto donde se juntan dos lados rectos.',
    total ? `Esta figura tiene ${total} esquinas.` : 'El círculo tiene un borde curvo y cero esquinas.');
}

function everydayShape() {
  const examples = [
    { item: 'una moneda vista de frente', shape: 'Círculo' },
    { item: 'una baldosa con cuatro lados iguales y cuatro esquinas rectas', shape: 'Cuadrado' },
    { item: 'una porción de bocadillo cortada con tres lados rectos', shape: 'Triángulo' },
    { item: 'una puerta con dos lados largos y dos cortos', shape: 'Rectángulo' },
    { item: 'el borde de un plato redondo', shape: 'Círculo' },
    { item: 'una hoja con cuatro esquinas rectas que es más alta que ancha', shape: 'Rectángulo' },
  ];
  const example = choose(examples);
  const shape = shapes.find(entry => entry.name === example.shape);
  return question('¿Qué figura tiene este objeto?', { type: 'story', value: example.item }, shape.name,
    shapes.filter(other => other !== shape).map(other => other.name), shape.clue,
    `Si miras su contorno, verás un ${shape.name.toLowerCase()}.`);
}

function directions() {
  const directions = ['Arriba', 'Abajo', 'Izquierda', 'Derecha'];
  const arrows = ['↑', '↓', '←', '→'];
  const index = random(0, arrows.length - 1);
  return question('¿Hacia dónde apunta la flecha?', { type: 'arrow', value: arrows[index], direction: directions[index] }, directions[index],
    directions.filter((_, position) => position !== index), 'Mira la punta de la flecha.',
    `La flecha apunta hacia ${index < 2 ? '' : 'la '}${directions[index].toLowerCase()}.`);
}

function symmetry() {
  const pairs = [
    ['🔷', '🟢'], ['🟪', '🔶'], ['🟦', '🟣'], ['🟢', '🟨'], ['🟡', '🟩'],
  ];
  const [outer, inner] = choose(pairs);
  const missingOuter = choose([true, false]);
  const filled = [outer, inner, '│', inner, outer];
  filled[missingOuter ? 4 : 3] = '?';
  const correct = missingOuter ? outer : inner;
  const options = [outer, inner, '🔺', '⬛'];
  return question('¿Qué figura completa el espejo?', sequenceVisual(filled), correct, options.filter(item => item !== correct),
    'Busca la figura que está a la misma distancia de la línea, en el otro lado.',
    `A los dos lados de la línea, el orden desde el centro es ${inner}, ${outer}.`);
}

function euros() {
  const oneEuro = random(1, 3);
  const twoEuro = random(1, 3);
  const values = shuffled([...Array(oneEuro).fill(1), ...Array(twoEuro).fill(2)]);
  const total = oneEuro + twoEuro * 2;
  return numberQuestion('¿Cuántos euros hay en total?', { type: 'coins', values }, total,
    'Suma los números que aparecen en las monedas.', `Las monedas de 1 € suman ${oneEuro} €. Las de 2 € suman ${twoEuro * 2} €. En total hay ${total} €.`);
}

function calendar() {
  const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  const day = random(0, 6);
  const before = choose([true, false]);
  const answer = days[(day + (before ? 6 : 1)) % 7];
  return question(`¿Qué día va justo ${before ? 'antes' : 'después'}?`, { type: 'story', value: days[day] }, answer,
    shuffled(days.filter(other => other !== answer && other !== days[day])).slice(0, 3),
    'Recita los días en orden desde el lunes.', `${answer} va justo ${before ? 'antes' : 'después'} de ${days[day].toLowerCase()}.`);
}

function measureUnits() {
  const total = random(3, 8);
  return numberQuestion('¿Cuántos cubos mide la cinta?', { type: 'measure', value: total }, total,
    'Cada cubo tiene el mismo tamaño. Cuenta los cubos que están debajo de la cinta.',
    `La cinta ocupa la misma longitud que ${total} cubos.`);
}

function stepPattern(step) {
  const start = step === 1 ? random(2, 20) : random(0, step === 10 ? 7 : 10) * step;
  const result = start + step * 3;
  const description = step === 1 ? 'retrocede de uno en uno' : `suma ${step} cada vez`;
  if (step === 1) {
    return numberQuestion('¿Qué número sigue al contar hacia atrás?', sequenceVisual([start + 3, start + 2, start + 1, '?']),
      start, 'Resta uno cada vez.', `Después de ${start + 1}, si ${description}, viene ${start}.`);
  }
  return numberQuestion(`¿Qué número sigue al contar de ${step} en ${step}?`, sequenceVisual([start, start + step, start + step * 2, '?']),
    result, `Da saltos de ${step}, no de 1.`, `Si ${description}, después de ${start + step * 2} viene ${result}.`);
}

function alternating() {
  const [first, second] = shuffled(patternItems);
  const index = random(4, 7);
  const items = Array.from({ length: index }, (_, position) => position % 2 ? second : first);
  const correct = index % 2 ? second : first;
  return question('¿Qué figura viene después?', sequenceVisual([...items, '?']), correct,
    patternItems.filter(item => item !== correct), 'Las dos primeras figuras se turnan.',
    `El patrón alterna ${first} y ${second}.`);
}

function tallyRows() {
  return shuffled([1, 2, 3, 4]).map((value, index) => ({ label: fruit[index], value }));
}

function tally() {
  const rows = tallyRows();
  const target = choose(rows);
  return numberQuestion(`¿Cuántas marcas tiene la opción «${target.label}»?`, { type: 'tally', rows }, target.value,
    'Una raya cuenta como un voto.', `La fila «${target.label}» tiene ${target.value} ${target.value === 1 ? 'raya' : 'rayas'}.`);
}

function combineVotes() {
  const rows = tallyRows();
  const [first, second] = shuffled(rows);
  const total = first.value + second.value;
  return numberQuestion(`¿Cuántos votos tienen «${first.label}» y «${second.label}» juntos?`, { type: 'graph', rows }, total,
    'Cuenta los bloques de esas dos filas y suma sus cantidades.', `${first.value} más ${second.value} son ${total} votos.`);
}

function voteDifference() {
  const rows = tallyRows();
  const [first, second] = shuffled(rows).slice(0, 2).sort((a, b) => b.value - a.value);
  const difference = first.value - second.value;
  return numberQuestion(`¿Cuántos votos más tiene «${first.label}» que «${second.label}»?`, { type: 'graph', rows },
    difference, 'Resta el número de bloques de la barra corta al de la larga.',
    `${first.value} menos ${second.value} son ${difference} ${difference === 1 ? 'voto' : 'votos'}.`);
}

function pictogram() {
  const rows = tallyRows();
  const target = choose(rows);
  return numberQuestion(`¿Cuántos votos tiene la opción «${target.label}»?`, { type: 'pictogram', rows }, target.value,
    'Cada estrella de esa fila es un voto.', `Hay ${target.value} ${target.value === 1 ? 'estrella' : 'estrellas'} en la fila «${target.label}».`);
}

function countObjects(max) {
  const count = random(1, max);
  return numberQuestion('¿Cuántas manzanas hay?', { type: 'objects', items: Array(count).fill('🍎') }, count,
    'Toca cada manzana una vez mientras cuentas.', `Hay ${count} ${count === 1 ? 'manzana' : 'manzanas'}.`, 0, max === 3 ? 3 : max);
}

function tenFrame(target = random(11, 19), capacity = 20) {
  return {
    input: 'frame', prompt: `Coloca ${target} fichas`, visual: { type: 'frame', capacity }, correct: target,
    hint: 'Llena las casillas de izquierda a derecha. Diez fichas llenan un tablero.',
    explanation: target < 10 ? `Has colocado ${target} fichas.` : `${target} son una decena y ${target - 10} unidades sueltas.`,
  };
}

function blocksQuestion(value = random(11, 99)) {
  const tens = Math.floor(value / 10);
  const ones = value % 10;
  return { input: 'number', prompt: 'Escribe el número de los bloques', visual: { type: 'blocks', tens, ones }, correct: value,
    hint: 'Cada barra vale 10. Cada cubito suelto vale 1.',
    explanation: `${tens * 10} más ${ones} son ${value}.` };
}

function numberLine(target = random(2, 98), start = Math.max(0, target - random(1, 4))) {
  return {
    input: 'line', prompt: `¿Dónde está el ${target}?`, visual: { type: 'line', start, end: start + 5 },
    correct: target, hint: `Cuenta un punto por cada número después del ${start}.`,
    explanation: `El ${target} está a ${target - start} ${target - start === 1 ? 'paso' : 'pasos'} del ${start}.`,
  };
}

export function buildFourteen() {
  const frame = tenFrame(14);
  const blocks = blocksQuestion(14);
  return [frame, blocks, numberLine(14, 11)];
}

function hundreds() {
  const start = random(0, 9) * 10 + 1;
  const target = random(0, 9);
  return { input: 'number', prompt: 'Escribe el número que falta en la fila', visual: sequenceVisual(
    Array.from({ length: 10 }, (_, index) => index === target ? '?' : start + index)),
    correct: start + target, hint: 'Cada casilla de la fila aumenta en uno.',
    explanation: `Esta fila va del ${start} al ${start + 9}. El número que falta es ${start + target}.` };
}

function compareHundreds() {
  const first = random(10, 98);
  const second = random(first + 1, 99);
  const [left, right] = shuffled([first, second]);
  const larger = choose([true, false]);
  const correct = larger ? second : first;
  return {
    input: 'line', prompt: `Selecciona el número ${larger ? 'mayor' : 'menor'}`, visual: { type: 'values', values: [left, right] },
    correct, hint: 'Compara primero las decenas. Si son iguales, compara las unidades.',
    explanation: `${correct} es el número ${larger ? 'mayor' : 'menor'} de los dos.`,
  };
}

function parity() {
  const value = random(2, 19);
  const correct = value % 2 ? 'Impar' : 'Par';
  return { prompt: '¿Es un número par o impar?', visual: text(value), correct, options: shuffled(['Par', 'Impar']),
    hint: 'Imagina que haces parejas. Si te sobra uno, el número es impar.', explanation: `${value} es ${correct.toLowerCase()}.` };
}

function pictureOperation(subtract = false, max = 10) {
  const total = random(3, max);
  const group = random(1, total - 1);
  const remaining = total - group;
  const correct = subtract ? remaining : total;
  return {
    input: 'number', prompt: subtract ? '¿Cuántas manzanas quedan?' : '¿Cuántas manzanas hay en total?',
    visual: { type: 'apple-groups', groups: [remaining, group], subtract }, correct,
    hint: subtract ? 'Cuenta solo las manzanas que se quedan en la cesta.' : 'Cuenta las manzanas de las dos cestas.',
    explanation: subtract ? `Quitamos ${group} de ${total}. Quedan ${remaining}.` : `${remaining} más ${group} son ${total}.`,
  };
}

function makeTen() {
  const first = random(1, 9);
  const second = 10 - first;
  return { input: 'frame', prompt: `Completa el tablero. Ya hay ${first} fichas`,
    visual: { type: 'frame', capacity: 10, fixed: first }, correct: second, hint: 'Toca las casillas vacías hasta llenar el tablero.',
    explanation: `${first} más ${second} son 10.` };
}

function doubles() {
  const first = random(2, 10);
  return { input: 'number', prompt: '¿Cuánto es el doble?', visual: text(`${first} + ${first} = ?`),
    correct: first * 2, hint: 'Para calcular el doble, suma dos veces la misma cantidad.',
    explanation: `El doble de ${first} es ${first * 2}.` };
}

function missingSubtraction() {
  const first = random(4, 10);
  const take = random(1, first);
  return { input: 'number', prompt: '¿Qué número falta en la resta?', visual: text(`${first} − ? = ${first - take}`),
    correct: take, hint: `Empieza con ${first} fichas. ¿Cuántas tienes que quitar para que queden ${first - take}?`,
    explanation: `${first} menos ${take} son ${first - take}.` };
}

function operationFamily() {
  const [first, second] = shuffled([random(1, 4), random(5, 9)]);
  const total = first + second;
  const addition = choose([true, false]);
  return { input: 'number', prompt: 'Completa la operación de la misma familia',
    visual: { type: 'equation-pair', items: [`${first} + ${second} = ${total}`, addition ? `${second} + ? = ${total}` : `${total} − ${first} = ?`] },
    correct: addition ? first : second, hint: 'Las dos operaciones usan los mismos tres números.',
    explanation: `${first} y ${second} forman ${total}. Al quitar ${first} de ${total}, queda ${second}.` };
}

export function fixedOperation(operation, number, partner) {
  const subtract = operation === 'restar';
  const base = partner ?? random(subtract ? number : 0, subtract ? 20 : 20 - number);
  const correct = subtract ? base - number : base + number;
  return { input: 'number', prompt: subtract ? '¿Cuántos quedan?' : '¿Cuánto suman?',
    visual: text(`${base} ${subtract ? '−' : '+'} ${number} = ?`), correct,
    hint: subtract ? `Cuenta ${number} pasos hacia atrás desde ${base}.` : `Cuenta ${number} pasos hacia delante desde ${base}.`,
    explanation: `${base} ${subtract ? 'menos' : 'más'} ${number} son ${correct}.` };
}

function mixedOperations() {
  return fixedOperation(choose(['sumar', 'restar']), random(1, 10));
}

function simpleFractions() {
  const parts = choose([2, 3, 4]);
  const correct = { 2: 'Mitad', 3: 'Tercio', 4: 'Cuarto' }[parts];
  const choices = ['Mitad', 'Tercio', 'Cuarto', 'Entero'];
  return question('¿Cómo se llama la parte coloreada?', { type: 'fraction', parts, colored: 1 }, correct,
    choices.filter(option => option !== correct), 'Cuenta en cuántas partes iguales se ha dividido la barra.',
    `Una de ${parts} partes iguales recibe el nombre de «${correct.toLowerCase()}».`);
}

function shareFairly() {
  const parts = choose([2, 4]);
  const portion = random(1, 5);
  const total = parts * portion;
  return { input: 'number', prompt: 'Reparte las galletas en partes iguales', visual: { type: 'story',
    value: `Tenemos ${total} galletas y ${parts} platos. ¿Cuántas galletas van en cada plato?` },
    correct: portion, hint: 'Imagina que pones una galleta en cada plato y repites hasta acabar.',
    explanation: `Con ${portion} en cada uno de los ${parts} platos, repartimos las ${total} galletas.` };
}

function solids() {
  const options = ['Cubo', 'Esfera', 'Cilindro', 'Cono'];
  const clue = choose([
    { item: 'un dado', answer: 'Cubo' }, { item: 'una canica', answer: 'Esfera' },
    { item: 'una lata con dos tapas circulares', answer: 'Cilindro' }, { item: 'un cucurucho con punta', answer: 'Cono' },
    { item: 'un balón redondo', answer: 'Esfera' }, { item: 'un bloque con seis caras cuadradas', answer: 'Cubo' },
  ]);
  return question('¿Qué cuerpo geométrico se parece a este objeto?', { type: 'story', value: clue.item }, clue.answer,
    options.filter(option => option !== clue.answer), 'Imagina la forma que tiene el objeto por todos lados.',
    `El cuerpo geométrico es «${clue.answer.toLowerCase()}».`);
}

function ruler() {
  const start = random(0, 3);
  const length = random(2, 8 - start);
  return { input: 'number', prompt: '¿Cuántos centímetros mide la cinta?',
    visual: { type: 'ruler', start, end: start + length }, correct: length,
    hint: 'Resta lo que marca la regla al empezar la cinta de lo que marca al terminar.',
    explanation: `${start + length} menos ${start} son ${length} centímetros.` };
}

function temperature() {
  const degrees = choose([5, 10, 15, 20, 25, 30, 35]);
  return { input: 'number', prompt: '¿Cuántos grados marca el termómetro?', visual: { type: 'thermometer', degrees },
    correct: degrees, hint: 'Cada marca pequeña está a cinco grados de la siguiente.',
    explanation: `El nivel llega a ${degrees} grados Celsius.` };
}

function probability() {
  const red = random(1, 5);
  const blue = random(1, 5);
  const correct = red === blue ? 'Igual de probable' : red > blue ? 'Roja' : 'Azul';
  const options = ['Roja', 'Azul', 'Igual de probable'];
  return { prompt: 'Sin mirar, ¿qué bola es más probable sacar?', visual: { type: 'bag', red, blue }, correct,
    options: shuffled(options), hint: 'Cuenta las bolas de cada color. Si hay las mismas, los dos colores tienen la misma oportunidad.',
    explanation: `Hay ${red} de color rojo y ${blue} de color azul. ${red === blue ? 'Los dos colores son igual de probables.' : `Es más probable sacar una bola ${correct.toLowerCase()}.`}` };
}

const patternNames = ['Círculo verde', 'Círculo morado', 'Rombo naranja', 'Cuadrado azul'];

function createPattern(size = choose([2, 3])) {
  return { input: 'pattern', prompt: `Crea un grupo de ${size} figuras y repítelo`,
    visual: { type: 'pattern-builder', size, palette: patternItems, names: patternNames },
    hint: 'Usa al menos dos figuras distintas en el primer grupo. Colócalas en el mismo orden en el segundo.',
    explanation: 'En un patrón válido, los dos grupos usan las mismas figuras en el mismo orden.' };
}

function classify() {
  const target = random(0, 3);
  const figures = shuffled([...patternItems, patternItems[target], choose(patternItems)]);
  const correct = figures.flatMap((figure, index) => figure === patternItems[target] ? [index] : []);
  return {
    input: 'pick', prompt: `Toca todas las figuras de este tipo: ${patternNames[target].toLowerCase()}`,
    visual: { type: 'pick-objects', items: figures, names: figures.map(figure => patternNames[patternItems.indexOf(figure)]) },
    correct, hint: 'Busca las figuras que tengan a la vez la misma forma y el mismo color.',
    explanation: `Había ${correct.length} figuras de ese tipo.`,
  };
}

function touchApples() {
  const count = random(1, 5);
  const items = Array.from({ length: random(5, 7) }, () => '🍎');
  const label = count === 1 ? 'manzana' : 'manzanas';
  return {
    input: 'pick', prompt: `Toca ${count} ${label}`, targetCount: count,
    visual: { type: 'pick-objects', variant: 'apples', items, names: items.map((_, index) => `Manzana ${index + 1}`) },
    correct: Array.from({ length: count }, (_, index) => index),
    hint: 'Cuenta en voz alta al tocar cada manzana. Si te pasas, vuelve a tocar una para soltarla.',
    explanation: `Cualquier grupo de ${count} ${label} vale.`,
  };
}

function feedAnimals() {
  const animals = shuffled([
    ['🐱', 'gato'], ['🐰', 'conejo'], ['🦊', 'zorro'], ['🐻', 'oso'], ['🐭', 'ratón'],
  ]).slice(0, random(2, 5));
  return {
    input: 'pick', prompt: 'Dale una manzana a cada animal',
    visual: { type: 'pick-objects', variant: 'snacks', items: animals.map(([icon]) => icon),
      names: animals.map(([, name]) => `Dar una manzana al ${name}`) },
    correct: animals.map((_, index) => index),
    hint: 'Toca cada animal que todavía no tenga manzana.',
    explanation: `Hay ${animals.length} animales. Cada uno tiene su manzana.`,
  };
}

function sortColors() {
  const colors = [['verde', '🟢', '🟩'], ['morado', '🟣', '🟪'], ['naranja', '🟠', '🔶']];
  const [target] = choose(colors);
  const figures = shuffled(colors.flatMap(([color, ...items]) => items.map(icon => ({ icon, color }))));
  return {
    input: 'pick', prompt: `Toca todo lo que sea de color ${target}`,
    visual: { type: 'pick-objects', variant: 'colors', items: figures.map(({ icon }) => icon),
      names: figures.map(({ color }) => `Figura de color ${color}`) },
    correct: figures.flatMap(({ color }, index) => color === target ? [index] : []),
    hint: 'El círculo y el cuadrado o rombo pueden ser del mismo color.',
    explanation: `Hay dos figuras de color ${target}.`,
  };
}

export function answerMatches(exercise, response) {
  if (exercise.input === 'pattern') {
    const { size, palette } = exercise.visual;
    return Array.isArray(response) && response.length === size * 2 && response.every(figure => palette.includes(figure)) &&
      new Set(response.slice(0, size)).size >= 2 && response.slice(0, size).every((figure, index) => figure === response[index + size]);
  }
  if (exercise.input === 'pick') {
    if (exercise.targetCount !== undefined) {
      return Array.isArray(response) && response.length === exercise.targetCount && new Set(response).size === response.length &&
        response.every(index => Number.isInteger(index) && index >= 0 && index < exercise.visual.items.length);
    }
    return Array.isArray(response) && response.length === exercise.correct.length &&
      response.every((index, position) => index === exercise.correct[position]);
  }
  return response === exercise.correct;
}

export const courses = [{
  id: 'primaria-1',
  name: '1.º de Primaria',
  rounds: roundLength,
  topics: [
    { id: 'numeros', image: 0, name: 'Números', description: 'Cuenta, compara y descubre las decenas y unidades.',
      skills: [
        { id: 'contar', name: 'Contar hasta 10', description: 'Cuenta manzanas de una en una.', generate: count },
        { id: 'serie', name: 'Completar la serie', description: 'Encuentra el número que falta hasta el 20.', generate: sequence },
        { id: 'vecinos', name: 'Antes y después', description: 'Encuentra el número anterior o el siguiente.', generate: neighbor },
        { id: 'orden', name: 'Comparar números hasta el 20', description: 'Busca el mayor o el menor de cuatro números.', generate: numberOrder },
        { id: 'decenas', name: 'Decenas y unidades', description: 'Lee las cifras de los números hasta el 99.', generate: placeValue },
        { id: 'puestos', name: 'Primero, segundo, tercero…', description: 'Identifica posiciones del primero al quinto.', generate: ordinals },
        { id: 'tablero', name: 'Construir un número con fichas', description: 'Llena tableros de diez y añade unidades.', generate: tenFrame, level: 1 },
        { id: 'bloques', name: 'Leer bloques de decenas', description: 'Cuenta las barras de diez y los cubos sueltos.', generate: blocksQuestion, level: 1 },
        { id: 'recta', name: 'Colocar números en la recta', description: 'Elige el punto que corresponde a un número.', generate: numberLine, level: 1 },
        { id: 'centenas', name: 'Completar una fila hasta 100', description: 'Encuentra la casilla que falta en una fila del tablero.', generate: hundreds, level: 2 },
        { id: 'comparar-100', name: 'Comparar números hasta el 99', description: 'Usa las decenas para decidir cuál es mayor o menor.', generate: compareHundreds, level: 2 },
        { id: 'pares', name: 'Pares e impares', description: 'Piensa si puedes hacer parejas sin que sobre ninguno.', generate: parity, level: 2 },
        { id: 'construye-14', name: 'Construye el 14', description: 'Forma el 14 con fichas, léelo en bloques y colócalo en la recta.', generate: tenFrame, level: 1, build: buildFourteen },
      ] },
    { id: 'operaciones', image: 1, name: 'Sumas y restas', description: 'Calcula hasta el 20 y resuelve problemas.',
      skills: [
        { id: 'sumar', name: 'Sumar hasta 10', description: 'Junta dos cantidades.', generate: addition },
        { id: 'restar', name: 'Restar hasta 10', description: 'Quita una cantidad y averigua cuánto queda.', generate: subtraction },
        { id: 'sumar-20', name: 'Sumar hasta 20', description: 'Suma cantidades cuyo total pasa de 10.', generate: () => addition(20) },
        { id: 'restar-20', name: 'Restar hasta 20', description: 'Resuelve restas que empiezan entre 11 y 20.', generate: () => subtraction(20) },
        { id: 'sumando', name: 'Completar una suma', description: 'Descubre qué cantidad falta para llegar al total.', generate: missingAddend },
        { id: 'problemas', name: 'Problemas con lápices', description: 'Decide si debes sumar o restar al leer una historia.', generate: story },
        { id: 'juntar-dibujos', name: 'Sumar con dibujos', description: 'Junta dos cestas de manzanas.', generate: pictureOperation, level: 0 },
        { id: 'quitar-dibujos', name: 'Restar con dibujos', description: 'Cuenta las manzanas que quedan al quitar una cesta.', generate: () => pictureOperation(true), level: 0 },
        { id: 'hacer-10', name: 'Llenar el tablero hasta 10', description: 'Descubre cuántas fichas faltan para hacer diez.', generate: makeTen, level: 1 },
        { id: 'dobles', name: 'Sumar dobles', description: 'Suma dos veces el mismo número.', generate: doubles, level: 1 },
        { id: 'resta-incompleta', name: 'Completar una resta', description: 'Encuentra cuántas fichas se han quitado.', generate: missingSubtraction, level: 2 },
        { id: 'familias', name: 'Familias de operaciones', description: 'Relaciona dos operaciones que usan los mismos números.', generate: operationFamily, level: 2 },
        { id: 'mixtas', name: 'Mezclar sumas y restas', description: 'Mira el signo para saber si toca juntar o quitar.', generate: mixedOperations, level: 2 },
      ] },
    { id: 'formas', image: 2, name: 'Figuras y fracciones', description: 'Explora figuras planas, cuerpos, simetrías y partes iguales.',
      skills: [
        { id: 'reconocer', name: 'Reconocer figuras', description: 'Distingue círculos, cuadrados, triángulos y rectángulos.', generate: identifyShape },
        { id: 'lados', name: 'Contar lados', description: 'Recorre el borde de cada figura.', generate: sides },
        { id: 'esquinas', name: 'Contar esquinas', description: 'Encuentra los puntos donde se juntan dos lados.', generate: corners },
        { id: 'objetos', name: 'Figuras a tu alrededor', description: 'Reconoce el contorno de objetos cotidianos.', generate: everydayShape },
        { id: 'direcciones', name: 'Izquierda, derecha, arriba y abajo', description: 'Sigue la dirección que indica la flecha.', generate: directions },
        { id: 'simetria', name: 'Completar el espejo', description: 'Coloca figuras a la misma distancia a cada lado.', generate: symmetry },
        { id: 'solidos', name: 'Cuerpos geométricos', description: 'Busca cubos, esferas, cilindros y conos en objetos cotidianos.', generate: solids, level: 2 },
        { id: 'fracciones', name: 'Mitades, tercios y cuartos', description: 'Nombra una parte de una figura dividida en partes iguales.', generate: simpleFractions, level: 1 },
        { id: 'repartos', name: 'Repartir en partes iguales', description: 'Distribuye una merienda en platos con la misma cantidad.', generate: shareFairly, level: 2 },
      ] },
    { id: 'medidas', image: 3, name: 'Medidas y tiempo', description: 'Practica con cintas, relojes, días y monedas.',
      skills: [
        { id: 'longitudes', name: 'Comparar longitudes', description: 'Averigua qué cinta es más larga o más corta.', generate: length },
        { id: 'horas', name: 'Leer horas en punto', description: 'Mira las agujas del reloj para saber la hora.', generate: clock },
        { id: 'medias', name: 'Leer horas y media', description: 'Lee el reloj cuando la aguja larga apunta al 6.', generate: () => clock(true) },
        { id: 'calendario', name: 'Días de la semana', description: 'Averigua qué día va antes o después.', generate: calendar },
        { id: 'cubos', name: 'Medir con cubos', description: 'Mide una cinta con unidades iguales.', generate: measureUnits },
        { id: 'monedas', name: 'Contar euros', description: 'Suma monedas de 1 € y 2 €.', generate: euros },
        { id: 'regla', name: 'Medir con una regla', description: 'Lee centímetros aunque la cinta no empiece en cero.', generate: ruler, level: 2 },
        { id: 'termometro', name: 'Leer un termómetro', description: 'Lee grados Celsius de cinco en cinco.', generate: temperature, level: 2 },
      ] },
    { id: 'patrones', image: 4, name: 'Patrones', description: 'Continúa secuencias de figuras y números.',
      skills: [
        { id: 'grupos', name: 'Seguir un patrón de tres figuras', description: 'Continúa una serie con tres figuras diferentes.', generate: () => pattern(false) },
        { id: 'repetir', name: 'Reconocer figuras repetidas', description: 'Encuentra la regla cuando una figura aparece dos veces seguidas.', generate: () => pattern(true) },
        { id: 'alternar', name: 'Alternar dos figuras', description: 'Descubre qué figura toca en una serie que se turna.', generate: alternating },
        { id: 'saltos-dos', name: 'Contar de 2 en 2', description: 'Continúa una serie con saltos de dos números.', generate: () => stepPattern(2) },
        { id: 'saltos-cinco', name: 'Contar de 5 en 5', description: 'Continúa una serie con saltos de cinco números.', generate: () => stepPattern(5) },
        { id: 'atras', name: 'Contar hacia atrás', description: 'Resta uno para encontrar el número siguiente.', generate: () => stepPattern(1) },
        { id: 'crear-patron', name: 'Inventar un patrón', description: 'Elige tus figuras y repite el mismo grupo.', generate: createPattern, level: 1 },
        { id: 'saltos-diez', name: 'Contar de 10 en 10', description: 'Continúa una serie con saltos de diez números.', generate: () => stepPattern(10), level: 2 },
      ] },
    { id: 'datos', image: 5, name: 'Datos y gráficos', description: 'Interpreta gráficos y explora qué puede pasar al azar.',
      skills: [
        { id: 'leer', name: 'Leer un gráfico', description: 'Cuenta cuántos votos recibió cada fruta.', generate: () => graph(false) },
        { id: 'comparar', name: 'Comparar los votos', description: 'Busca qué fruta tuvo más o menos votos.', generate: () => graph(true) },
        { id: 'marcas', name: 'Contar marcas de una tabla', description: 'Lee los votos anotados con rayas.', generate: tally },
        { id: 'pictogramas', name: 'Leer un pictograma', description: 'Cuenta estrellas para leer los votos.', generate: pictogram },
        { id: 'votos-juntos', name: 'Sumar votos', description: 'Encuentra el total de dos barras.', generate: combineVotes },
        { id: 'diferencia-votos', name: 'Calcular cuántos votos más', description: 'Resta para comparar los votos de dos frutas.', generate: voteDifference },
        { id: 'probabilidad', name: '¿Qué es más probable?', description: 'Compara colores al sacar una bola al azar.', generate: probability, level: 2 },
      ] },
  ],
}, {
  id: 'infantil',
  name: 'Infantil',
  rounds: 3,
  topics: [
    { id: 'infantil-numeros', image: 0, name: 'Mis primeros números', description: 'Cuenta manzanas y coloca fichas.',
      skills: [
        { id: 'infantil-tocar-manzanas', name: 'Toca tantas manzanas', description: 'Elige una cantidad del 1 al 5 tocando las manzanas.', generate: touchApples, level: 0 },
        { id: 'infantil-contar-3', name: 'Contar hasta 3', description: 'Cuenta manzanas de una en una.', generate: () => countObjects(3), level: 0 },
        { id: 'infantil-contar-5', name: 'Contar hasta 5', description: 'Señala cada manzana para saber cuántas hay.', generate: () => countObjects(5), level: 0 },
        { id: 'infantil-contar-10', name: 'Contar hasta 10', description: 'Cuenta grupos de hasta diez manzanas.', generate: () => countObjects(10), level: 1 },
        { id: 'infantil-fichas', name: 'Poner fichas hasta 5', description: 'Toca las casillas para formar una cantidad.', generate: () => tenFrame(random(1, 5), 10), level: 1 },
        { id: 'infantil-mas-menos', name: 'Más y menos', description: 'Compara dos grupos de números pequeños.', generate: () => {
          const values = shuffled([1, 2, 3, 4, 5]).slice(0, 2);
          const more = choose([true, false]);
          const correct = more ? Math.max(...values) : Math.min(...values);
          return { input: 'line', prompt: more ? '¿Dónde hay más manzanas?' : '¿Dónde hay menos manzanas?',
            visual: { type: 'baskets', values }, correct, hint: 'Cuenta las manzanas de cada cesta.',
            explanation: `En esta cesta hay ${correct} ${correct === 1 ? 'manzana' : 'manzanas'}.` };
        }, level: 2 },
      ] },
    { id: 'infantil-operaciones', image: 1, name: 'Juntar y quitar', description: 'Resuelve pequeñas operaciones con dibujos.',
      skills: [
        { id: 'infantil-merienda', name: 'Una merienda para cada animal', description: 'Reparte una manzana a cada animal.', generate: feedAnimals, level: 0 },
        { id: 'infantil-juntar', name: 'Juntar hasta 5', description: 'Cuenta las manzanas de las dos cestas.', generate: () => pictureOperation(false, 5), level: 0 },
        { id: 'infantil-quitar', name: 'Quitar hasta 5', description: 'Mira qué manzanas quedan.', generate: () => pictureOperation(true, 5), level: 1 },
        { id: 'infantil-juntar-10', name: 'Juntar hasta 10', description: 'Suma dos cestas de manzanas.', generate: pictureOperation, level: 2 },
      ] },
    { id: 'infantil-formas', image: 2, name: 'Formas y colores', description: 'Reconoce, encuentra y agrupa figuras.',
      skills: [
        { id: 'infantil-colores', name: 'Agrupar por color', description: 'Toca las figuras de un color aunque tengan formas distintas.', generate: sortColors, level: 0 },
        { id: 'infantil-figuras', name: 'Reconocer figuras', description: 'Busca círculos, cuadrados y otras figuras.', generate: identifyShape, level: 0 },
        { id: 'infantil-clasificar', name: 'Encontrar las figuras iguales', description: 'Toca todas las figuras de la forma y el color pedidos.', generate: classify, level: 1 },
        { id: 'infantil-direcciones', name: 'Seguir flechas', description: 'Mira hacia dónde apunta cada flecha.', generate: directions, level: 1 },
        { id: 'infantil-longitudes', name: 'Largo y corto', description: 'Encuentra la cinta más larga o la más corta.', generate: length, level: 2 },
      ] },
    { id: 'infantil-patrones', image: 4, name: 'Series de colores', description: 'Continúa e inventa secuencias de figuras.',
      skills: [
        { id: 'infantil-alternar', name: '¿Qué figura toca?', description: 'Sigue una serie que alterna dos figuras.', generate: alternating, level: 0 },
        { id: 'infantil-inventar', name: 'Crear una serie', description: 'Elige dos figuras y repite el mismo orden.', generate: () => createPattern(2), level: 1 },
        { id: 'infantil-tres', name: 'Seguir una serie de tres', description: 'Busca qué figura sigue en una serie de tres.', generate: () => pattern(false), level: 2 },
      ] },
  ],
}];

export const assessments = [
  { id: 'numeros-y-calculo', name: 'Números y cálculo', description: 'Números, sumas, restas y problemas.', topics: ['numeros', 'operaciones'], perTopic: 5 },
  { id: 'formas-y-medidas', name: 'Formas y medidas', description: 'Figuras, relojes, longitudes y monedas.', topics: ['formas', 'medidas'], perTopic: 5 },
  { id: 'series-y-datos', name: 'Series y datos', description: 'Patrones, tablas, pictogramas y gráficos.', topics: ['patrones', 'datos'], perTopic: 5 },
  { id: 'repaso-general', name: 'Repaso general', description: 'Dos preguntas de cada uno de los seis temas.', topics: courses[0].topics.map(topic => topic.id), perTopic: 2 },
  { id: 'estrategias-de-calculo', name: 'Estrategias de cálculo', description: 'Tableros, dibujos, dobles y familias de operaciones.',
    topics: ['operaciones'], perTopic: 6, skills: ['juntar-dibujos', 'quitar-dibujos', 'hacer-10', 'dobles', 'resta-incompleta', 'familias'] },
  { id: 'numeros-visuales', name: 'Números con fichas y rectas', description: 'Pasa de fichas a bloques, rectas y tablas.', topics: ['numeros'],
    perTopic: 5, skills: ['tablero', 'bloques', 'recta', 'centenas', 'comparar-100'] },
  { id: 'infantil-numeros-prueba', name: 'Contar y juntar', description: 'Cuenta objetos y resuelve sumas con dibujos.',
    courseId: 'infantil', topics: ['infantil-numeros', 'infantil-operaciones'], perTopic: 2 },
  { id: 'infantil-general', name: 'Mis primeros retos', description: 'Cuenta, junta, mira formas y sigue una serie.',
    courseId: 'infantil', topics: courses[1].topics.map(topic => topic.id), perTopic: 1 },
];

export function assessmentQuestions(assessment) {
  const course = courses.find(entry => entry.id === (assessment.courseId ?? courses[0].id));
  const topics = course.topics.filter(topic => assessment.topics.includes(topic.id));
  return shuffled(topics.flatMap(topic => {
    const eligible = topic.skills.filter(skill => !skill.build && (!assessment.skills || assessment.skills.includes(skill.id)));
    return shuffled(eligible).slice(0, assessment.perTopic).map(skill => ({ ...skill.generate(), skill, topic }));
  }));
}

export function dailyDate(now = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

export function dailyQuestions(course, date) {
  let seed = 5381;
  for (const char of date + course.id) seed = (Math.imul(seed, 33) + char.charCodeAt(0)) >>> 0;
  const previous = draw;
  draw = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  try {
    const first = course.topics[0];
    const variety = choose(course.topics.slice(2));
    const story = course.topics[1];
    return [
      [first, choose(first.skills.slice(0, 3))],
      [variety, choose(variety.skills)],
      [story, choose(story.skills.filter(skill => course.id === 'infantil' || ['problemas', 'juntar-dibujos', 'quitar-dibujos'].includes(skill.id)))],
    ].map(([topic, skill]) => ({ ...skill.generate(), topic, skill }));
  } finally {
    draw = previous;
  }
}
