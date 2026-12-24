// Núcleo do site: sem dependências externas, então menu, cabeçalho e busca
// funcionam mesmo se alguma CDN falhar. As bibliotecas (Lenis, GSAP, React)
// entram depois, por import dinâmico, como melhoria.

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HEADER_OFFSET = -64;

/* Cabeçalho: linha inferior aparece ao rolar */
const header = document.querySelector('.site-header');
const onScroll = () => header.classList.toggle('scrolled', scrollY > 8);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* Menu mobile */
const menuBtn = document.querySelector('.menu-btn');
const menu = document.getElementById('menu');
const setMenu = open => {
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  menu.classList.toggle('open', open);
};
menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
});
matchMedia('(min-width: 761px)').addEventListener('change', e => { if (e.matches) setMenu(false); });

/* Celular: menos texto de uma vez.
   Os serviços viram acordeão (só o primeiro aberto).
   No desktop tudo fica aberto. Sem JavaScript, tudo aparece aberto. */
const mobile = matchMedia('(max-width: 760px)');
const services = [...document.querySelectorAll('.service')];
let refreshScroll = () => {};

function setService(item, open) {
  const btn = item.querySelector('.service-toggle');
  const body = item.querySelector('.service-body');
  item.classList.toggle('collapsed', !open);
  btn.setAttribute('aria-expanded', open);
  body.inert = !open;
}

function applyLayout() {
  const m = mobile.matches;
  services.forEach((item, i) => {
    item.querySelector('.service-toggle').disabled = !m;
    setService(item, !m || i === 0);
  });
  refreshScroll();
}

services.forEach(item => {
  item.querySelector('.service-toggle').addEventListener('click', () => {
    if (!mobile.matches) return;
    setService(item, item.classList.contains('collapsed'));
    setTimeout(refreshScroll, 500);
  });
});
mobile.addEventListener('change', applyLayout);
applyLayout();

/* Demonstração da busca no Google: digita a frase e revela os resultados */
function initSearchDemo() {
  if (still || !('IntersectionObserver' in window)) return;
  const q = document.getElementById('query');
  const results = [...document.querySelectorAll('.result')];
  const text = q.textContent;
  let timers = [];
  let running = false;
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  const at = (fn, ms) => timers.push(setTimeout(fn, ms));
  const cycle = () => {
    clear();
    results.forEach(r => r.classList.remove('on'));
    q.textContent = '';
    [...text].forEach((_, i) => at(() => { q.textContent = text.slice(0, i + 1); }, 400 + i * 55));
    const typed = 400 + text.length * 55;
    results.forEach((r, i) => at(() => r.classList.add('on'), typed + 300 + i * 180));
    at(cycle, typed + 7000);
  };
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !running) { running = true; cycle(); }
    else if (!entry.isIntersecting && running) {
      running = false;
      clear();
      q.textContent = text;
      results.forEach(r => r.classList.add('on'));
    }
  }, { threshold: 0.35 }).observe(document.querySelector('.search'));
}
initSearchDemo();

/* Links internos: usa o Lenis quando ativo, senão a rolagem nativa */
let lenis = null;
document.addEventListener('click', e => {
  const link = e.target.closest('a[href^="#"]');
  if (!link) return;
  const hash = link.getAttribute('href');
  if (hash.length < 2) return;
  const target = hash === '#topo' ? document.body : document.querySelector(hash);
  if (!target) return;
  e.preventDefault();
  if (lenis) lenis.scrollTo(hash === '#topo' ? 0 : target, { offset: HEADER_OFFSET });
  else if (hash === '#topo') scrollTo({ top: 0 });
  else target.scrollIntoView();
  history.replaceState(null, '', hash);
  if (hash !== '#topo') {
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  }
});

/* Rolagem suave (Lenis) + animações de entrada (GSAP ScrollTrigger) */
async function initMotion() {
  const [{ default: Lenis }, { gsap }, { ScrollTrigger }] = await Promise.all([
    import('lenis'), import('gsap'), import('gsap/ScrollTrigger')
  ]);
  gsap.registerPlugin(ScrollTrigger);
  refreshScroll = () => ScrollTrigger.refresh();

  if (still) return { gsap, ScrollTrigger };

  lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(time => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  // Entrada da apresentação: o único momento coreografado da página
  gsap.from('.hero-name, .hero-base', { y: 28, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.07 });
  // "aparecer." entra em foco por último: a palavra faz o que diz
  gsap.from('.hero .accent', { opacity: 0, filter: 'blur(18px)', duration: 1, ease: 'expo.out', delay: 0.4, clearProps: 'opacity,filter' });

  revealOnScroll(gsap, '.about-photo, .about-text, .section-head, .demo, .service, .steps li, .contact .container > *');
  return { gsap, ScrollTrigger };
}

function revealOnScroll(gsap, selector) {
  // IntersectionObserver acompanha o layout real (acordeão, carrossel, filtro),
  // então nenhum item fica preso invisível. O que já está na tela não é escondido.
  if (still || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      io.unobserve(entry.target);
      gsap.to(entry.target, { opacity: 1, y: 0, duration: 1, ease: 'expo.out', clearProps: 'opacity,transform' });
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  gsap.utils.toArray(selector).forEach(el => {
    if (el.getBoundingClientRect().top < innerHeight) return;
    gsap.set(el, { opacity: 0, y: 32 });
    io.observe(el);
  });
}

/* Galeria de projetos com filtro (React) */
async function initGallery(motion) {
  const { mountGallery } = await import('./projects.js');
  const host = document.getElementById('gallery');
  await mountGallery(host, {
    onFilter(grid) {
      if (!motion || still) return;
      motion.gsap.fromTo(grid.children, { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out', stagger: 0.05, clearProps: 'all' });
      motion.ScrollTrigger.refresh();
    }
  });
  if (motion) {
    // no celular os projetos são um carrossel: revela o carrossel inteiro, não cada card
    revealOnScroll(motion.gsap, mobile.matches ? '.filters, .work' : '.filters, .project, .next');
    motion.ScrollTrigger.refresh();
  }
}

/* Palavra gigante que vira poeira com a rolagem (espera a fonte Geist para medir certo) */
function initNameDust() {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  (document.fonts?.ready ?? Promise.resolve())
    .then(() => import('./dust.js'))
    .then(({ createNameDust }) => createNameDust(hero, { still }))
    .catch(err => console.warn('[portfolio] efeito do nome indisponível', err));
}
initNameDust();

/* O Ismael sendo desenhado no hero */
function initDesenho() {
  const palco = document.querySelector('.palco.vai-desenhar');
  if (!palco) return;
  import('./desenho.js')
    .then(({ desenhar }) => desenhar(palco))
    .catch(err => { palco.classList.remove('vai-desenhar'); console.warn('[portfolio] desenho indisponível', err); });
}
initDesenho();

(async () => {
  let motion = null;
  try { motion = await initMotion(); }
  catch (err) { console.warn('[portfolio] animações indisponíveis', err); }
  try { await initGallery(motion); }
  catch (err) { console.warn('[portfolio] galeria React indisponível, mantendo lista estática', err); }
})();
