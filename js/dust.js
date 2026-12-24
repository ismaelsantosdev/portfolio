// "PORTFÓLIO" gigante, atrás do Ismael, que se desfaz em poeira conforme a página rola.
// Parado no topo, ela é texto de verdade (nítido). Ao rolar, um canvas
// assume: a palavra é desenhada igual e cortada em pedacinhos, que se soltam da
// esquerda para a direita e são levados pelo vento, alguns em branco.
// Sem canvas ou com "reduzir movimento", a palavra só fica parada.

const NAME_WIDTH = 1; // fração da largura do container que o nome ocupa

export function fitName(name) {
  // ajusta o tamanho da fonte para o nome ocupar a largura do container
  const wrap = name.parentElement;
  const cs = getComputedStyle(wrap);
  const avail = wrap.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  name.style.setProperty('--name-size', '100px');
  const range = document.createRange();
  range.selectNodeContents(name);
  const w = range.getBoundingClientRect().width;
  if (w > 0) name.style.setProperty('--name-size', `${(100 * avail / w) * NAME_WIDTH}px`);
}

export function createNameDust(hero, { still = false } = {}) {
  const name = hero.querySelector('.hero-name');
  const canvas = hero.querySelector('.name-dust');
  if (!name || !canvas) return;

  fitName(name);
  if (still) {
    addEventListener('resize', () => fitName(name));
    return;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let dpr = 1, ox = 0, oy = 0, bw = 0, bh = 0, cell = 4;
  let ink = null, claro = null, bits = [];
  let progress = 0, drawn = -1, queued = false;

  function build() {
    fitName(name);
    dpr = Math.min(devicePixelRatio, 2);
    const hr = hero.getBoundingClientRect();
    const nr = name.getBoundingClientRect();
    canvas.width = Math.round(hr.width * dpr);
    canvas.height = Math.round(hr.height * dpr);

    // desenha o nome do mesmo jeito que o CSS, num canvas fora da tela
    const cs = getComputedStyle(name);
    const size = parseFloat(cs.fontSize);
    const lineH = parseFloat(cs.lineHeight) || size * 0.9;
    const pad = Math.ceil(size * 0.32);
    // em pixels inteiros: assim o recorte de cada pedaço não deixa fiapos
    ox = Math.round((nr.left - hr.left - pad) * dpr);
    oy = Math.round((nr.top - hr.top - pad) * dpr);
    bw = Math.ceil((nr.width + pad * 2) * dpr);
    bh = Math.ceil((nr.height + pad * 2) * dpr);

    const paint = color => {
      const c = document.createElement('canvas');
      c.width = bw; c.height = bh;
      const g = c.getContext('2d');
      g.scale(dpr, dpr);
      g.font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`;
      if ('letterSpacing' in g) g.letterSpacing = cs.letterSpacing;
      g.fillStyle = color;
      const m = g.measureText(name.textContent);
      const asc = m.fontBoundingBoxAscent ?? size * 0.8;
      const desc = m.fontBoundingBoxDescent ?? size * 0.2;
      const baseline = pad + parseFloat(cs.paddingTop) + (lineH - (asc + desc)) / 2 + asc;
      g.fillText(name.textContent, pad + parseFloat(cs.paddingLeft), baseline);
      return c;
    };
    ink = paint(cs.color);
    claro = paint(getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#f5f5f0');

    // corta em pedacinhos e guarda só os que têm tinta
    cell = Math.max(3, Math.round(Math.max(3, size / 38) * dpr));
    const data = ink.getContext('2d').getImageData(0, 0, bw, bh).data;
    const k = size / 160; // escala do vento conforme o tamanho do nome
    bits = [];
    for (let y = 0; y < bh; y += cell) {
      for (let x = 0; x < bw; x += cell) {
        let a = 0;
        for (let yy = y; yy < Math.min(y + cell, bh); yy++)
          for (let xx = x; xx < Math.min(x + cell, bw); xx++) a += data[(yy * bw + xx) * 4 + 3];
        if (a === 0) continue; // qualquer tinta conta, senão sobram pontinhos no lugar do nome
        const r = Math.random();
        bits.push({
          x, y,
          delay: (x / bw) * 0.55 + Math.random() * 0.25,
          vx: (60 + Math.random() * 260) * k * dpr,
          vy: -(90 + Math.random() * 320) * k * dpr,
          wob: (8 + Math.random() * 22) * k * dpr,
          seed: Math.random() * 6.28,
          src: r < 0.12 ? claro : ink,
          shrink: 0.35 + Math.random() * 0.5
        });
      }
    }
    drawn = -1;
    draw();
  }

  function measure() {
    // Se o nome já aparece na primeira tela (desktop), desfaz desde o topo.
    // Se está mais abaixo (celular), só começa quando ele chega no meio da
    // tela, para ser visto inteiro antes de virar poeira.
    const vh = innerHeight;
    const top = name.getBoundingClientRect().top + scrollY;
    const h = name.offsetHeight;
    const visibleAtLoad = top + h <= vh;
    const start = visibleAtLoad ? 0 : top + h / 2 - vh * 0.55;
    const dist = visibleAtLoad ? Math.max(340, top * 0.8) : Math.max(240, vh * 0.45);
    progress = Math.min(1, Math.max(0, (scrollY - start) / dist));
  }

  function draw() {
    queued = false;
    if (Math.abs(progress - drawn) < 0.0005) return;
    drawn = progress;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (progress <= 0) { name.classList.remove('is-dust'); return; }
    name.classList.add('is-dust');

    ctx.globalAlpha = 1;
    ctx.drawImage(ink, ox, oy);
    const tOf = b => Math.min(1, Math.max(0, (progress * 1.25 - b.delay) / 0.45));
    // 1º apaga do nome os pedaços que já saíram; 2º desenha os que estão voando
    for (const b of bits) if (tOf(b) > 0) ctx.clearRect(ox + b.x, oy + b.y, cell, cell);
    for (const b of bits) {
      const t = tOf(b);
      if (t <= 0 || t >= 1) continue;
      const e = t * t;
      const s = cell * (1 - e * b.shrink);
      const x = ox + b.x + b.vx * e + Math.sin(t * 7 + b.seed) * b.wob * t;
      const y = oy + b.y + b.vy * e;
      ctx.globalAlpha = Math.pow(1 - t, 1.3);
      ctx.drawImage(b.src, b.x, b.y, cell, cell, x, y, s, s);
    }
    ctx.globalAlpha = 1;
  }

  const request = () => {
    measure();
    if (!queued) { queued = true; requestAnimationFrame(draw); }
  };

  let resizeTimer;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { build(); request(); }, 150);
  };

  build();
  request();
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', onResize);
  new ResizeObserver(onResize).observe(hero);
}
