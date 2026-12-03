// Ayudas para dibujar el banco de preguntas de R al compilar.
// El código R se resalta con Prism (mismas clases .token.* que el resto del
// sitio, coloreadas por src/styles/code-theme.css).
import Prism from 'prismjs';
import loadLanguages from 'prismjs/components/index.js';

loadLanguages(['r']);

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Markdown mínimo de los enunciados y explicaciones: `código` y **negrita**
export function inline(s) {
  return esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
}

// Párrafos: una línea en blanco separa párrafos; los saltos simples se unen
export function parrafos(s) {
  return String(s ?? '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${inline(p.replace(/\s*\n\s*/g, ' '))}</p>`)
    .join('');
}

export const codigoR = (s) =>
  `<pre class="language-r"><code class="language-r">${Prism.highlight(String(s), Prism.languages.r, 'r')}</code></pre>`;

export const terminal = (s) => `<samp class="terminal terminal-bg">${esc(s)}</samp>`;

export const FORMAS = {
  C: { corto: 'Código', largo: 'Escribe el código' },
  S: { corto: 'Salida', largo: 'Predice la salida' },
  E: { corto: 'Explica', largo: 'Explica' },
  D: { corto: 'Error', largo: 'Encuentra el error' },
};

export const GRUPOS = {
  tipo: 'Pregunta tipo del profesor',
  lista: 'Lista de comandos',
  ejercicios: 'EJERCICIOS',
  simulador: 'Simulador',
  nueva: 'Nueva',
};

// Una pregunta completa: enunciado arriba y respuesta plegada
export function pregunta(q, contenido) {
  const f = FORMAS[q.forma];
  const enCodigo = q.forma !== 'C' && q.codigo;
  const partes = [];
  partes.push(`<header class="br-qh">
    <span class="br-id">${esc(q.id)}</span>
    <span class="br-forma" data-f="${q.forma}">${f.largo}</span>
    <span class="br-src">${esc(q.fuente)}</span>
  </header>`);
  partes.push(`<div class="br-enun">${parrafos(q.enunciado)}</div>`);
  const notas = [];
  if (q.datos === 'lista') notas.push('Usa los <a href="#datos">datos de la Lista</a> (inventados).');
  if (q.nota) notas.push(inline(q.nota));
  if (notas.length) partes.push(`<p class="br-nota">${notas.join(' ')}</p>`);
  if (q.preparacion) partes.push(`<div class="br-lbl">Datos de partida</div>${codigoR(q.preparacion)}`);
  if (enCodigo) partes.push(codigoR(q.codigo));
  if (q.opciones) {
    partes.push(`<ol class="br-opts" type="a">${q.opciones.map((o) => `<li>${inline(o)}</li>`).join('')}</ol>`);
  }
  const r = [];
  if (q.forma === 'C' && q.codigo) r.push(codigoR(q.codigo));
  if (q.opciones && q.correcta) {
    const n = Number(q.correcta);
    r.push(`<p><b>Alternativa ${'abcdefgh'[n - 1]}:</b> ${inline(q.opciones[n - 1])}</p>`);
  }
  if (q.salida) r.push(`<div class="br-lbl">Salida de R</div>${terminal(q.salida)}`);
  if (q.correccion) {
    r.push(`<div class="br-lbl">Corrección</div>${codigoR(q.correccion)}`);
    if (q.salida_correccion) r.push(terminal(q.salida_correccion));
  }
  if (q.explicacion) r.push(`<div class="br-exp">${parrafos(q.explicacion)}</div>`);
  if (!r.length) r.push('<p class="br-nota">Sin respuesta registrada en la fuente.</p>');
  partes.push(`<details class="br-resp"><summary>Ver respuesta</summary>${r.join('')}</details>`);
  return `<article class="br-q" id="${esc(q.id)}" data-forma="${q.forma}" data-grupo="${q.grupo}" data-c="${esc(contenido)}">${partes.join('')}</article>`;
}
