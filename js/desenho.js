// O Ismael sendo desenhado no hero: os traços (img/hero/ismael-tracos.svg) se
// formam em verde-lima e a arte pronta ganha cor por cima, de baixo para cima.
// O PORTFÓLIO atrás dele segue o mesmo tempo: contorno primeiro, depois cor.
// Toca uma vez, quando entra na tela, e termina parado. Sem JavaScript, com
// "reduzir movimento" ou se algo falhar, a arte pronta aparece direto.

const TRECHO = 520; // cada traço longo é dividido em trechos que crescem juntos

export async function desenhar(palco) {
  const arte = palco.querySelector('img');
  const mostrar = () => palco.classList.remove('vai-desenhar');
  try {
    const [svg] = await Promise.all([
      fetch('img/hero/ismael-tracos.svg').then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }),
      arte.decode(),
      document.fonts?.ready
    ]);
    if (!palco.classList.contains('vai-desenhar')) return;
    arte.insertAdjacentHTML('afterend', svg);
  } catch { mostrar(); return; }

  const svg = palco.querySelector('svg');
  const linhas = [...svg.querySelectorAll('path')];
  linhas.forEach(p => { p.style.strokeDasharray = '0 9999'; });

  await new Promise(ok => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); ok(); } }, { threshold: 0.25 });
    io.observe(palco);
  });

  linhas.forEach((p, i) => {
    const total = p.getTotalLength();
    const trecho = total / Math.max(1, Math.round(total / TRECHO));
    p.animate({ strokeDasharray: [`0 ${trecho}`, `${trecho} 0`] },
      { duration: 900, delay: i * 8, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'both' });
  });

  const palavra = document.querySelector('.hero-name');
  const contorno = palavra.cloneNode(true);
  contorno.classList.add('hero-contorno');
  palavra.after(contorno);
  contorno.animate({ clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'] },
    { duration: 900, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'both' });
  contorno.animate({ opacity: [1, 0] }, { duration: 450, delay: 950, easing: 'ease-out', fill: 'both' });

  const [cor, corPalavra] = [arte, palavra].map(el => el.animate(
    { maskPosition: ['0 0', '0 100%'], webkitMaskPosition: ['0 0', '0 100%'], opacity: [1, 1] },
    { duration: 850, delay: 550, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'both' }));
  svg.animate({ opacity: [1, 0] }, { duration: 450, delay: 950, easing: 'ease-out', fill: 'both' });
  palco.classList.add('colorindo');
  await cor.finished;
  mostrar();
  palco.classList.remove('colorindo');
  cor.cancel();
  corPalavra.cancel();
  svg.remove();
  contorno.remove();
}
