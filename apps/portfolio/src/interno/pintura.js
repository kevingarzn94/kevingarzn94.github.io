// La gota: al pasar del diseño original (Inicio, Brief, Color) a lo que se construye con la paleta elegida, una gota de
// pintura cae donde se tocó, se abre en capas de color y la página nueva aparece por debajo. Una parte pasa en la página
// que se va y la otra en la que llega; entre las dos la pantalla queda cubierta del mismo color, así no se nota el corte.
// Sin WebGL, un círculo de color; con movimiento reducido, nada. No depende de los datos.
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ORIGEN = new Set(['index', 'brief', 'color']);
const slugDe = url => (new URL(url, location.href).pathname.split('/').pop() || 'index.html').replace(/\.html$/, '') || 'index';
export const temaDe = slug => ORIGEN.has(slug) ? 'origen' : 'pincel';
const LLAVE = 'interno.gota', rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const C = { rojo: '#e0503a', sol: '#f7cb3d', rosa: '#f29bb5', azul: '#3c64c8', menta: '#8ccfb0', tinta: '#0d0d0d' };

const VERT = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FRAG = `#version 300 es
precision highp float;out vec4 sale;
uniform vec2 R,O;uniform float T,V,M,S,G;uniform vec4 B,C[6];uniform float D[6];uniform int N;uniform vec3 GC;uniform float E;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*ns(p);p=p*2.03+17.;a*=.5;}return v;}
float un(float a,float b,float k){float h=clamp(.5+.5*(a-b)/k,0.,1.);return mix(b,a,h)+k*h*(1.-h);}
float campo(vec2 p,float r,float k){
 if(r<.006)return -1.;
 vec2 q=p-O;float d=length(q);vec2 u=q/max(d,1e-4);
 float borde=fb(u*1.9+k*5.7+S)*.62+fb(q*2.6+k*3.1+S+T*.1)*.3;
 float f=r*(.6+borde*.75)-d;
 for(int i=0;i<7;i++){float x=float(i)+k*7.+S,a=h1(vec2(x,1.3))*6.283,l=h1(vec2(x,7.1)),z=(.018+.05*l*l)*min(1.,r*3.);
  vec2 c=O+vec2(cos(a),sin(a))*r*(1.02+.42*h1(vec2(x,3.7)));f=un(f,z-length(p-c),.045*min(1.,r*5.));}
 return f;}
vec3 mojado(vec3 c,float f,vec2 q){
 float g=smoothstep(0.,.055,f);vec2 e=vec2(dFdx(g),dFdy(g))*R.y*.05;vec3 n=normalize(vec3(-e,1.));
 float luz=pow(max(dot(n,normalize(vec3(-.45,.62,.64))),0.),26.);
 float a=atan(q.y,q.x),veta=fb(vec2(a*9.,length(q)*2.2));
 return c*(.94+.12*veta)*(1.-.13*max(0.,dot(n.xy,vec2(.5,-.7))))+luz*.42*(1.-g*.75);}
void main(){
 vec2 p=gl_FragCoord.xy/R.y,q=p-O;vec4 c=B;
 for(int k=0;k<N;k++){
  float x=pow(clamp((T-D[k])/V,0.,1.),E),r=M*(1.-pow(1.-x,2.4)),f=campo(p,r,float(k));
  float m=smoothstep(-.0012,.0018,f),fuera=(1.-m)*step(.006,r);
  c.rgb*=1.-.28*fuera*exp(min(f,0.)*34.)*c.a;
  if(C[k].a>.5)c=mix(c,vec4(mojado(C[k].rgb,f,q),1.),m);
  else{c.rgb+=.3*fuera*smoothstep(-.022,-.004,f)*(1.-smoothstep(-.004,0.,f));c=mix(c,vec4(0.,0.,0.,.26*exp(-max(f,0.)*26.)),m);}
 }
 if(G>=0.){float y=mix(1.12,O.y,G*G);vec2 w=p-vec2(O.x,y);w.y-=.0;float est=1.+G*.9;
  float a=.026-length(vec2(w.x,w.y>0.?w.y/est:w.y));float cola=.012*(1.-clamp(w.y/(.13*est),0.,1.))-abs(w.x);if(w.y<0.)cola=-1.;
  float f=un(a,cola,.02),m=smoothstep(-.001,.0015,f);c=mix(c,vec4(mojado(GC,f*1.6,w*5.),1.),m);}
 sale=vec4(c.rgb*c.a,c.a);}`;

function lienzo() {
  const n = document.createElement('canvas');
  n.className = 'gota-l'; n.setAttribute('aria-hidden', 'true');
  return n;
}
// Capas: [{ c:'#hex' | null (deja ver la página), d: segundos }]
// `cubre`: avisa apenas la última capa tapa la pantalla (la pintura sigue moviéndose mientras llega la otra página).
// `suave`: para salir; arranca despacio y lo que queda de pintura se disuelve en vez de cortarse.
function derramar({ x, y, base, capas, gota = 0, v = 1.25, cubre = false, suave = false }) {
  const n = lienzo(), W = innerWidth, H = innerHeight, dura = gota + capas.at(-1).d + v, abre = gota + capas.at(-1).d, avisa = abre + v * (cubre ? 0.4 : 0.6);
  const disuelve = t => { if (!suave) return; const p = Math.max(0, Math.min(1, (t - abre - v * 0.34) / (v * 0.62))); n.style.opacity = String(1 - p * p * (3 - 2 * p)); };
  let acaba; const cola = new Promise(ok => { acaba = ok; });
  const gl = n.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  const lista = ok => ({ n, fin: ok, cola });
  const plano = () => lista(circulo(n, { x, y, base, capas, gota, v, avisa, dura, disuelve, acaba }));
  if (!gl) return plano();
  const tope = W < 800 ? 520000 : 1300000, escala = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(tope / (W * H)));
  n.width = Math.round(W * escala); n.height = Math.round(H * escala);
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return plano();
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = k => gl.getUniformLocation(pr, k), ox = x / H, oy = 1 - y / H, lejos = Math.max(...[[0, 0], [W / H, 0], [0, 1], [W / H, 1]].map(([a, b]) => Math.hypot(a - ox, b - oy)));
  gl.viewport(0, 0, n.width, n.height); gl.uniform2f(u('R'), n.width, n.height); gl.uniform2f(u('O'), ox, oy);
  gl.uniform1f(u('V'), v); gl.uniform1f(u('E'), suave ? 1.4 : 1); gl.uniform1f(u('M'), lejos * 2.05); gl.uniform1f(u('S'), Math.random() * 40); gl.uniform1i(u('N'), capas.length);
  gl.uniform4fv(u('B'), base ? [...rgb(base), 1] : [0, 0, 0, 0]);
  gl.uniform4fv(u('C[0]'), capas.flatMap(k => k.c ? [...rgb(k.c), 1] : [0, 0, 0, 0])); gl.uniform1fv(u('D[0]'), capas.map(k => gota + k.d)); gl.uniform3fv(u('GC'), rgb(capas.find(k => k.c)?.c || C.rojo));
  const pinta = t => { gl.uniform1f(u('T'), t); gl.uniform1f(u('G'), gota && t < gota ? t / gota : -1); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  pinta(0);
  return lista(new Promise(ok => {
    let t0 = 0, antes = 0, t = 0;
    const paso = ahora => { if (!t0) { t0 = antes = ahora; } t += Math.min(0.05, (ahora - antes) / 1000); antes = ahora; pinta(t); disuelve(t); if (t >= avisa) ok(); if (t < dura) requestAnimationFrame(paso); else acaba(); };
    requestAnimationFrame(paso);
    setTimeout(() => { ok(); acaba(); }, dura * 2600 + 600); // equipo muy lento: no dejar a nadie esperando
  }));
}
function circulo(n, { x, y, base, capas, gota, v, avisa, dura, disuelve, acaba }) {
  const g = n.getContext('2d') || lienzo().getContext('2d'); n.width = innerWidth; n.height = innerHeight;
  const M = Math.hypot(innerWidth, innerHeight);
  return new Promise(ok => { const t0 = performance.now(); const paso = a => { const t = (a - t0) / 1000; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, n.width, n.height); if (base) { g.fillStyle = base; g.fillRect(0, 0, n.width, n.height); }
    for (const k of capas) { const p = Math.max(0, Math.min(1, (t - gota - k.d) / v)); g.globalCompositeOperation = k.c ? 'source-over' : 'destination-out'; g.fillStyle = k.c || '#000'; g.beginPath(); g.arc(x, y, M * 1.5 * (1 - (1 - p) ** 2.4), 0, 7); g.fill(); }
    disuelve(t); if (t >= avisa) ok(); if (t < dura) requestAnimationFrame(paso); else acaba(); }; requestAnimationFrame(paso); });
}

const memoria = { get: () => { try { return JSON.parse(sessionStorage.getItem(LLAVE)); } catch { return null; } }, set: v => { try { sessionStorage.setItem(LLAVE, JSON.stringify(v)); return true; } catch { return false; } }, quita: () => { try { sessionStorage.removeItem(LLAVE); } catch { /* sin memoria */ } } };
let yendo = false;
// Trae la página que sigue con su estilo y sus módulos mientras cae la pintura (o desde que se acerca el cursor).
const traidas = new Set();
async function adelantar(url) {
  const limpia = url.split('#')[0]; if (traidas.has(limpia)) return; traidas.add(limpia);
  try { const html = await (await fetch(limpia)).text(); for (const [, u] of html.matchAll(/(?:href|src)="([\w-]+\.(?:css|js)\?v=\w+)"/g)) fetch(new URL(u, limpia)).catch(() => {}); } catch { traidas.delete(limpia); }
}
async function viajar(url, x, y, aPincel) {
  if (yendo) return; yendo = true;
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  let vez = 0; try { vez = Number(localStorage.getItem('interno.gotas')) || 0; localStorage.setItem('interno.gotas', vez + 1); } catch { /* sin memoria */ }
  // La primera vez se disfruta completa; después es más corta para no estorbar.
  const corta = vez > 0, k = corta ? 0.66 : 1;
  adelantar(url);
  const { n, fin } = derramar(aPincel ? { x, y, cubre: true, gota: corta ? 0.1 : 0.18, v: 0.8 * k, capas: [{ c: C.rojo, d: 0 }, { c: C.sol, d: 0.1 * k }, { c: C.rosa, d: 0.2 * k }, { c: C.azul, d: 0.3 * k }] } : { x, y, cubre: true, v: 0.62, capas: [{ c: C.rosa, d: 0 }, { c: C.tinta, d: 0.1 }] });
  document.body.append(n);
  await fin;
  memoria.set({ x: x / innerWidth, y: y / innerHeight, a: aPincel ? 'pincel' : 'origen', k, cuando: Date.now() });
  location.href = url;
}
export function vigilarPintura() {
  addEventListener('pageshow', e => { if (e.persisted) { yendo = false; memoria.quita(); document.documentElement.classList.remove('gota', 'gota-tinta'); for (const n of document.querySelectorAll('.gota-l')) n.remove(); } });
  if (RM) return;
  document.addEventListener('pointerover', e => { const a = e.target.closest?.('.menu a[href],.ruta a[href],.pasos a[href]'); if (a && a.origin === location.origin && /\.html$/.test(a.pathname) && a.pathname !== location.pathname) adelantar(a.href); }, { passive: true });
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[href]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.origin !== location.origin || !/\.html$|\/$/.test(a.pathname)) return;
    if (a.pathname.split('/').slice(0, -1).join('/') !== location.pathname.split('/').slice(0, -1).join('/')) return;
    const va = temaDe(slugDe(a.href)), aqui = temaDe(document.body.dataset.seccion);
    if (va === aqui) return;
    e.preventDefault();
    const r = a.getBoundingClientRect(), x = e.clientX || r.x + r.width / 2, y = e.clientY || r.y + r.height / 2;
    viajar(a.href, x, y, va === 'pincel');
  });
}
// La otra mitad: la página que llega está cubierta (clase puesta en <head>) y la pintura se abre para mostrarla.
export async function revelar() {
  const html = document.documentElement, g = memoria.get();
  memoria.quita();
  if (!html.classList.contains('gota') || !g) { html.classList.remove('gota', 'gota-tinta'); return; }
  const aPincel = g.a === 'pincel', k = g.k < 1 ? 0.78 : 1;
  const { n, fin, cola } = derramar({ suave: true, x: g.x * innerWidth, y: g.y * innerHeight, base: aPincel ? C.azul : C.tinta, v: 1.5 * k,
    capas: aPincel ? [{ c: C.menta, d: -0.22 }, { c: C.sol, d: 0.02 * k }, { c: C.rosa, d: 0.15 * k }, { c: null, d: 0.29 * k }] : [{ c: C.azul, d: -0.22 }, { c: C.rosa, d: 0.04 * k }, { c: null, d: 0.18 * k }] });
  document.body.append(n);
  requestAnimationFrame(() => { html.classList.remove('gota', 'gota-tinta'); html.classList.add('llega'); });
  cola.then(() => { n.remove(); setTimeout(() => html.classList.remove('llega'), 1200); });
  await fin; // ya se ve la página: el resto se disuelve encima
}
