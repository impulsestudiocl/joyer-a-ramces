/* Guías: medidor de talla interactivo con calibración por tarjeta (85,6 mm). */
import { $, $$, openWa, toast } from './nucleo.js';

const CARD_MM = 85.6;
const KEY = 'ramces:pxmm';
const fmt = (n, d = 1) => n.toLocaleString('es-CL', { minimumFractionDigits: d, maximumFractionDigits: d });

export function start() {
  const tool = $('#ringTool'); if (!tool) return;
  const circle = $('#ringCircle'), card = $('#cardCalib'), range = $('#ringRange'), calRange = $('#calibRange');
  const outD = $('#outDiam'), outC = $('#outCirc'), outN = $('#outNum'), circIn = $('#circInput');
  const modeBtns = $$('[data-ring-mode]', tool);
  // valor por defecto: 96 dpi CSS ≈ 3,78 px/mm (pantallas reales varían: por eso se calibra)
  let pxmm = +localStorage.getItem(KEY) || 3.78;
  let diam = 17; // mm
  let mode = 'anillo';

  const numRef = d => Math.round(d * Math.PI - 40);
  function paint() {
    const c = diam * Math.PI;
    outD.textContent = fmt(diam) + ' mm'; outC.textContent = fmt(c) + ' mm';
    outN.textContent = 'N° ' + numRef(diam);
    const box = $('.ring-visual', tool).clientWidth - 24;
    const px = Math.min(diam * pxmm, box);
    circle.style.width = circle.style.height = px + 'px';
    range.value = diam; range.setAttribute('aria-valuetext', `${fmt(diam)} milímetros de diámetro`);
    card.style.width = Math.min(CARD_MM * pxmm, box) + 'px'; card.style.aspectRatio = '85.6 / 53.98';
    $('#calibInfo').textContent = localStorage.getItem(KEY) ? 'Pantalla calibrada' : 'Sin calibrar (medida aproximada)';
  }
  function setMode(m) {
    mode = m;
    modeBtns.forEach(b => b.setAttribute('aria-pressed', b.dataset.ringMode === m));
    $$('[data-ring-panel]', tool).forEach(p => p.hidden = p.dataset.ringPanel !== m);
    circle.hidden = m === 'calibrar'; card.hidden = m !== 'calibrar';
    paint();
  }
  modeBtns.forEach(b => b.addEventListener('click', () => setMode(b.dataset.ringMode)));
  range.addEventListener('input', () => { diam = +range.value; paint(); });
  calRange.value = pxmm;
  calRange.addEventListener('input', () => { pxmm = +calRange.value; paint(); });
  $('#calibSave').addEventListener('click', () => { localStorage.setItem(KEY, pxmm); toast('Calibración guardada en este dispositivo'); setMode('anillo'); });
  $('#calibReset').addEventListener('click', () => { localStorage.removeItem(KEY); pxmm = 3.78; calRange.value = pxmm; paint(); });
  circIn.addEventListener('input', () => { const c = parseFloat(circIn.value.replace(',', '.')); if (c >= 38 && c <= 80) { diam = c / Math.PI; paint(); } });
  $$('[data-step]', tool).forEach(b => b.addEventListener('click', () => { diam = Math.max(12, Math.min(25, +(diam + +b.dataset.step).toFixed(1))); paint(); }));
  $('#ringSend').addEventListener('click', () => openWa(`Hola, medí mi talla con la guía del sitio:\nDiámetro interior: ${fmt(diam)} mm\nContorno: ${fmt(diam * Math.PI)} mm\nReferencia aproximada: N° ${numRef(diam)}\n¿Me pueden confirmar la talla correcta?`));
  addEventListener('resize', paint);
  setMode('anillo');
}
