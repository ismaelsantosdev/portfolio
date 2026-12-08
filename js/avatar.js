// Retrato 3D do Ismael no palco da apresentação (WebGL puro, sem bibliotecas).
// - Profundidade: um mapa de profundidade desloca o retrato conforme o cursor,
//   então o rosto parece virar de leve na direção dele (efeito "foto 3D").
// - Olhar: as íris são uma camada separada que corre dentro do contorno dos
//   olhos, seguindo o cursor em qualquer lugar da página.
// - Liquid cursor reveal: o cursor deixa um rastro líquido que abre o retrato
//   e mostra o verde-lima da marca por baixo, curvando a imagem na borda como
//   uma gota. No celular, tocar ou arrastar faz o mesmo.
// Camadas geradas a partir de img/avatar.webp:
//   avatar-base.webp (sem íris) · avatar-iris.webp (íris) ·
//   avatar-maps.png (R = profundidade, G = contorno dos olhos)
// Pausa fora da tela. Com "reduzir movimento" não há olhar ocioso; o retrato
// só responde ao cursor.

// Centro entre os olhos no retrato (fração da largura e da altura): o olhar mira a partir daqui
const AVATAR_EYES = { x: 611 / 1122, y: 475 / 1402 };
const IRIS_SHIFT = { x: 7 / 1122, y: 2.2 / 1402 }; // quanto a íris anda (uv)
const PARALLAX = 0.014;

const VERT = `
attribute vec2 p;
varying vec2 vUv;
void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
uniform sampler2D tBase, tIris, tMaps, tMask;
uniform vec2 uLook;      // -1..1, para onde o rosto e os olhos apontam
uniform vec2 uIris;      // deslocamento da íris (uv)
uniform float uTime;
uniform vec2 uTexel;
varying vec2 vUv;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }

void main(){
  // rastro líquido: máscara do cursor + ruído animado na borda
  float m = texture2D(tMask, vUv).r;
  float n = fbm(vUv * 4.0 + vec2(uTime * 0.12, -uTime * 0.09));
  float field = m + (n - 0.5) * 0.34;
  float reveal = smoothstep(0.30, 0.36, field);
  float mx = texture2D(tMask, vUv + vec2(uTexel.x * 2.0, 0.0)).r - texture2D(tMask, vUv - vec2(uTexel.x * 2.0, 0.0)).r;
  float my = texture2D(tMask, vUv + vec2(0.0, uTexel.y * 2.0)).r - texture2D(tMask, vUv - vec2(0.0, uTexel.y * 2.0)).r;
  vec2 lens = vec2(mx, my) * 0.05; // perto da borda o retrato se curva, como através de uma gota

  // profundidade: o que está mais perto (nariz) anda mais que o fundo
  float d = texture2D(tMaps, vUv).r;
  vec2 uv = vUv - uLook * (d - 0.32) * ${PARALLAX.toFixed(4)};
  d = texture2D(tMaps, uv).r;
  uv = vUv - uLook * (d - 0.32) * ${PARALLAX.toFixed(4)} + lens;

  vec3 col = texture2D(tBase, uv).rgb;
  float eye = texture2D(tMaps, uv).g;
  vec4 iris = texture2D(tIris, uv - uIris);
  col = mix(col, iris.rgb, iris.a * eye);

  // por baixo: um véu translúcido do verde-lima da marca (#b9ff36) sobre o retrato
  vec3 lime = vec3(0.725, 1.0, 0.212);
  float g = distance(vUv, vec2(0.5, 0.62));
  vec3 tint = mix(lime, lime * 0.82, smoothstep(0.0, 0.75, g));
  vec3 under = mix(col, tint, 0.34);

  float rim = smoothstep(0.30, 0.34, field) - smoothstep(0.34, 0.46, field);
  gl_FragColor = vec4(mix(col, under, reveal) + rim * 0.08, 1.0);
}`;

const loadImage = src => new Promise((ok, fail) => {
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => ok(img);
  img.onerror = () => fail(new Error(`não carregou ${src}`));
  img.src = src;
});

export async function createAvatar(stage, { still = false } = {}) {
  const canvas = stage.querySelector('#avatar');
  if (!canvas) return;
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false });
  if (!gl) return; // sem WebGL: o retrato continua aparecendo como imagem

  const d = stage.dataset;
  const [base, iris, maps] = await Promise.all([d.base, d.iris, d.maps].map(loadImage));

  /* ---------- programa ---------- */
  const shader = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const u = name => gl.getUniformLocation(prog, name);
  const texture = (unit, source, name) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (source) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.uniform1i(u(name), unit);
    return t;
  };
  texture(0, base, 'tBase');
  texture(1, iris, 'tIris');
  texture(2, maps, 'tMaps');

  // máscara do rastro: canvas 2D pequeno, enviado como textura a cada quadro
  const mask = document.createElement('canvas');
  const mctx = mask.getContext('2d');
  const maskTex = texture(3, null, 'tMask');
  const uploadMask = () => {
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, maskTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);
  };

  /* ---------- tamanho ---------- */
  const dpr = Math.min(devicePixelRatio, 2);
  const resize = () => {
    const W = canvas.clientWidth, H = canvas.clientHeight;
    if (!W || !H) return;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    mask.width = 256;
    mask.height = Math.round(256 * H / W);
    mctx.fillStyle = '#000';
    mctx.fillRect(0, 0, mask.width, mask.height);
    uploadMask();
    gl.uniform2f(u('uTexel'), 1 / mask.width, 1 / mask.height);
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  /* ---------- cursor: olhar + rastro líquido ---------- */
  const look = { x: 0, y: 0 };
  const now = { x: 0, y: 0 };
  let lastMove = -Infinity;
  let prev = null;
  let energy = 0;

  const stamp = (x, y, r) => {
    const g = mctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,.9)');
    g.addColorStop(0.55, 'rgba(255,255,255,.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    mctx.globalCompositeOperation = 'lighter';
    mctx.fillStyle = g;
    mctx.beginPath(); mctx.arc(x, y, r, 0, Math.PI * 2); mctx.fill();
    mctx.globalCompositeOperation = 'source-over';
    energy = 1;
  };

  const trail = (px, py, big = false) => {
    const x = px * mask.width, y = py * mask.height;
    const base = mask.width * (big ? 0.3 : 0.2);
    if (!prev || big) { stamp(x, y, base); prev = { x, y }; return; }
    const dist = Math.hypot(x - prev.x, y - prev.y);
    const r = base * Math.min(1.35, 0.85 + dist / 40);
    const steps = Math.max(1, Math.ceil(dist / (r * 0.25)));
    for (let i = 1; i <= steps; i++) stamp(prev.x + (x - prev.x) * i / steps, prev.y + (y - prev.y) * i / steps, r);
    prev = { x, y };
  };

  const toStage = e => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const aim = p => {
    // olhar relativo ao centro dos olhos do retrato; satura longe do palco
    const dx = (p.x - AVATAR_EYES.x) * 2, dy = (AVATAR_EYES.y - p.y) * 2;
    look.x = clamp(dx / (1 + Math.abs(dx) * 0.35), -1, 1);
    look.y = clamp(dy / (1 + Math.abs(dy) * 0.35), -1, 1);
    lastMove = performance.now();
  };

  addEventListener('pointermove', e => {
    const p = toStage(e);
    aim(p);
    const inside = p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1;
    if (inside && (e.pointerType !== 'touch' || e.buttons)) trail(p.x, p.y);
    else prev = null;
  }, { passive: true });
  canvas.addEventListener('pointerdown', e => {
    const p = toStage(e);
    aim(p);
    trail(p.x, p.y, e.pointerType === 'touch');
  });
  canvas.addEventListener('pointerleave', () => { prev = null; });


  /* ---------- loop ---------- */
  let visible = true;
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(canvas);

  let last = performance.now(), t = 0;
  const tick = time => {
    requestAnimationFrame(tick);
    const dt = Math.min((time - last) / 1000, 0.05);
    last = time;
    if (!visible || document.hidden) return;
    t += dt;

    // sem cursor por um tempo (ou no celular): olha em volta devagar
    const idle = !still && performance.now() - lastMove > 3500;
    const gx = idle ? Math.sin(t * 0.45) * 0.55 : look.x;
    const gy = idle ? Math.sin(t * 0.31 + 1) * 0.25 : look.y;
    const k = 1 - Math.exp(-dt * (idle ? 1.5 : 8));
    now.x += (gx - now.x) * k;
    now.y += (gy - now.y) * k;

    if (energy > 0) {
      mctx.fillStyle = `rgba(0,0,0,${1 - Math.pow(1 - 0.045, dt * 60)})`;
      mctx.fillRect(0, 0, mask.width, mask.height);
      energy -= dt / 2.5;
      if (energy <= 0) { mctx.fillStyle = '#000'; mctx.fillRect(0, 0, mask.width, mask.height); }
      uploadMask();
    }

    gl.uniform2f(u('uLook'), now.x, now.y);
    gl.uniform2f(u('uIris'), now.x * IRIS_SHIFT.x, now.y * IRIS_SHIFT.y);
    gl.uniform1f(u('uTime'), t);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  requestAnimationFrame(tick);
  stage.classList.add('is-3d');
}
