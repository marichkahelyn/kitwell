// Анімація стартової сторінки: товари зі складу розлітаються в коробки трьох сімей.
// Порядок польоту визначає спрощене правило розподілу: терміновість = бал × (1 − частка закритих потреб).
import { goodsArt } from './goods.js';

const families = [
  { name: 'З немовлям', score: 84, roof: '#ff8163', shade: '#d9583b',
    needs: [['formula', 1], ['formula', 1], ['diapers', 1], ['diapers', 1], ['grain', 0.7], ['soap', 0.7]] },
  { name: 'Без глютену', score: 61, roof: '#ffd36b', shade: '#dba632',
    needs: [['rice', 1], ['rice', 1], ['can', 1], ['milk', 0.7], ['soap', 0.7]] },
  { name: 'Літня пара', score: 72, roof: '#74c5b4', shade: '#479685',
    needs: [['grain', 1], ['can', 1], ['milk', 0.7], ['oil', 0.7], ['soap', 0.4]] },
];

const DURATION = 6.8; // секунд

// Рахує, хто на якому кроці отримує товар
function planSteps() {
  const received = families.map(() => 0);
  const covered = (index) => {
    const { needs } = families[index];
    const total = needs.reduce((sum, [, weight]) => sum + weight, 0);
    const done = needs.slice(0, received[index]).reduce((sum, [, weight]) => sum + weight, 0);
    return done / total;
  };
  const urgency = (index) => families[index].score * (1 - covered(index));

  const steps = [];
  const total = families.reduce((sum, family) => sum + family.needs.length, 0);
  while (steps.length < total) {
    let best = -1;
    for (let i = 0; i < families.length; i += 1) {
      if (received[i] === families[i].needs.length) continue;
      if (best === -1 || urgency(i) > urgency(best)) best = i;
    }
    const slot = received[best];
    received[best] += 1;
    steps.push({ family: best, slot, item: families[best].needs[slot][0], covered: covered(best) });
  }
  return steps;
}

// Допоміжні функції
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (from, to, t) => from + (to - from) * t;
// Випадкове на вигляд, але завжди однакове число від 0 до 1
const scatter = (i) => {
  const x = Math.sin(i * 12.9898 + 4) * 43758.5453;
  return x - Math.floor(x);
};

function setAttributes(element, attributes) {
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
}

function add(parent, tag, attributes = {}) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  setAttributes(element, attributes);
  parent.append(element);
  return element;
}

function drawHouse(parent, family) {
  const house = add(parent, 'g');
  const shape = (d, fill) => add(house, 'path', { d, fill });
  add(house, 'ellipse', { cx: 100, cy: 160, rx: 98, ry: 7, fill: '#0a2f27' });
  shape('M142 22h18v36h-18z', '#b9754f');
  shape('M28 74h144v86H28z', '#fff3df');
  shape('M132 74h40v86h-40z', '#e9d2b1');
  shape('M100 8 188 78H12z', family.roof);
  shape('M100 8 188 78h-44z', family.shade);
  shape('M84 160v-46q0-14 14-14t14 14v46z', '#1d6a55');

  const windows = (fill) => [42, 136].map((x) => add(house, 'rect', { x, y: 96, width: 30, height: 30, rx: 4, fill }));
  windows('#3d5a66');
  const lights = windows('#ffd36b');
  for (const x of [42, 136]) {
    add(house, 'path', { d: `M${x + 15} 96v30M${x} 111h30`, stroke: '#fff3df', 'stroke-width': 3 });
  }
  return { house, lights };
}

export function createScene(svg) {
  const steps = planSteps();
  svg.innerHTML = Object.entries(goodsArt)
    .map(([name, art]) => `<symbol id="goods-${name}" viewBox="0 0 100 100">${art}</symbol>`)
    .join('');

  // Порядок шарів: будинки й коробки, потім товари, потім кришки
  const columns = families.map((family) => {
    const group = add(svg, 'g');
    const { house, lights } = drawHouse(group, family);
    const box = add(group, 'rect', { fill: '#6d4320', rx: 10 });
    const outlines = family.needs.map(([item]) => add(group, 'use', { href: `#goods-${item}`, opacity: 0.3 }));
    return { group, house, lights, box, outlines };
  });
  const goods = steps.map((step) => add(svg, 'use', { href: `#goods-${step.item}` }));
  const lids = families.map((family) => {
    const group = add(svg, 'g');
    const lid = add(group, 'rect', { fill: '#e3a868', rx: 10 });
    const tape = add(group, 'rect', { fill: '#f4c790' });
    const heart = add(group, 'path', {
      d: 'M0-4C-5-18-24-13-19 0-16 8-6 12 0 19 6 12 16 8 19 0 24-13 5-18 0-4z', fill: '#ff8163',
    });
    const label = add(group, 'text');
    label.textContent = family.name;
    return { group, lid, tape, heart, label };
  });

  let place = null; // координати всіх предметів для поточного розміру екрана
  let time = 0;
  let startedAt = 0;
  let frame = 0;

  function layout() {
    const width = svg.clientWidth;
    const height = svg.clientHeight;
    if (!width) return;

    const wide = window.innerWidth >= 900;
    const edge = Math.max(16, width * 0.04, (width - 1240) / 2);
    const left = wide ? width * 0.44 : 12;
    const areaWidth = (wide ? width - edge : width - 12) - left;
    const columnWidth = areaWidth / 3;
    const top = wide ? height * 0.1 : height * 0.5;
    const areaHeight = height - top - 16;

    const size = Math.min(columnWidth * 0.25, areaHeight * (wide ? 0.12 : 0.13));
    const gap = size * 0.2;
    const boxWidth = size * 3 + gap * 4;
    const boxHeight = size * 2 + gap * 3;
    const boxTop = top + areaHeight - boxHeight - (wide ? height * 0.08 + 30 : 34);
    const houseWidth = Math.min(columnWidth * 0.92, (boxTop - top) * 1.15);
    const houseTop = boxTop - houseWidth * 0.83 - 4;
    const inBox = (family, slot) => ({
      x: left + columnWidth * (family + 0.5) - boxWidth / 2 + gap + (slot % 3) * (size + gap),
      y: boxTop + gap + Math.floor(slot / 3) * (size + gap),
      size,
    });

    // 1. Розкидані товари
    const wildLeft = wide ? width * 0.42 : 0;
    const wildTop = wide ? 0 : height * 0.48;
    const cellWidth = (width - wildLeft) / 4;
    const cellHeight = (height - wildTop) / 4;
    const wild = goods.map((_, i) => {
      const cell = (i * 7) % 16;
      const itemSize = Math.min(cellWidth, cellHeight) * (0.78 + scatter(i) * 0.3);
      return {
        x: wildLeft + ((cell % 4) + 0.5 + (scatter(i + 30) - 0.5) * 0.35) * cellWidth - itemSize / 2,
        y: wildTop + (Math.floor(cell / 4) + 0.5 + (scatter(i + 60) - 0.5) * 0.35) * cellHeight - itemSize / 2,
        size: itemSize,
        angle: (scatter(i + 90) - 0.5) * 50,
      };
    });

    // 2. Товари зібрані у два ряди над будинками
    const rowsTop = wide ? height * 0.03 : height * 0.36;
    const rowHeight = (houseTop - rowsTop) / 2;
    const rowSize = Math.min(rowHeight * 0.8, areaWidth / 8.6);
    const waiting = goods.map((_, i) => ({
      x: left + ((i % 8) + 0.5) * (areaWidth / 8) - rowSize / 2,
      y: rowsTop + Math.floor(i / 8) * rowHeight + (rowHeight - rowSize) / 2,
      size: rowSize,
      angle: (scatter(i + 90) - 0.5) * 24,
    }));

    // 3. Товари в коробках
    const packed = steps.map((step) => inBox(step.family, step.slot));
    place = { height, boxHeight, wild, waiting, packed };

    columns.forEach((column, i) => {
      const middle = left + columnWidth * (i + 0.5);
      const boxLeft = middle - boxWidth / 2;
      setAttributes(column.house, {
        transform: `translate(${middle - houseWidth / 2} ${houseTop}) scale(${houseWidth / 200})`,
      });
      setAttributes(column.box, { x: boxLeft, y: boxTop, width: boxWidth, height: boxHeight });
      column.outlines.forEach((outline, slot) => {
        const { x, y } = inBox(i, slot);
        setAttributes(outline, { x, y, width: size, height: size });
      });
      const { lid, tape, heart, label } = lids[i];
      setAttributes(lid, { x: boxLeft, y: boxTop, width: boxWidth });
      setAttributes(tape, { x: middle - boxWidth * 0.07, y: boxTop, width: boxWidth * 0.14 });
      setAttributes(heart, { transform: `translate(${middle} ${boxTop + boxHeight / 2}) scale(${boxHeight / 75})` });
      setAttributes(label, { x: middle, y: boxTop + boxHeight + 24 });
    });
  }

  function draw() {
    if (!place) return;
    const covered = families.map(() => 0);

    steps.forEach((step, i) => {
      const gather = smooth(clamp((time - 0.4 - (i % 4) * 0.07) / 0.8));
      const fly = smooth(clamp((time - 1.5 - i * 0.22) / 0.85));
      const wild = place.wild[i];
      const waiting = place.waiting[i];
      const packed = place.packed[i];
      const sway = Math.sin(time * 1.6 + i * 1.7) * (7 - 4 * gather) * (1 - fly);

      const size = mix(mix(wild.size, waiting.size, gather), packed.size, fly);
      const x = mix(mix(wild.x, waiting.x, gather), packed.x, fly);
      const y = mix(mix(wild.y, waiting.y, gather), packed.y, fly) - Math.sin(fly * Math.PI) * 40 + sway;
      const angle = mix(wild.angle, waiting.angle, gather) * (1 - fly);
      setAttributes(goods[i], {
        width: size,
        height: size,
        transform: `translate(${x} ${y}) rotate(${angle} ${size / 2} ${size / 2})`,
      });
      if (fly > 0.97) covered[step.family] = step.covered;
    });

    const rise = smooth(clamp((time - 0.5) / 0.9));
    const close = smooth(clamp((time - 5.9) / 0.5));
    const transform = `translate(0 ${(1 - rise) * place.height * 0.8})`;
    columns.forEach((column, i) => {
      const { group, lid, tape, heart } = lids[i];
      column.group.setAttribute('transform', transform);
      group.setAttribute('transform', transform);
      lid.setAttribute('height', place.boxHeight * close);
      tape.setAttribute('height', place.boxHeight * close);
      heart.setAttribute('opacity', clamp((time - 6.2) / 0.3));
      column.lights.forEach((light) => light.setAttribute('opacity', covered[i]));
    });
  }

  function tick(now) {
    time = Math.min(DURATION, Math.max(0, (now - startedAt) / 1000));
    draw();
    if (time < DURATION) frame = requestAnimationFrame(tick);
  }

  function play() {
    cancelAnimationFrame(frame);
    layout();
    // Якщо в системі вимкнено анімації, одразу показуємо фінальну картинку
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      time = DURATION;
      draw();
      return;
    }
    startedAt = performance.now();
    frame = requestAnimationFrame(tick);
  }

  const observer = new ResizeObserver(() => {
    layout();
    draw();
  });
  observer.observe(svg);

  function destroy() {
    cancelAnimationFrame(frame);
    observer.disconnect();
    svg.innerHTML = '';
  }

  return { play, destroy };
}
