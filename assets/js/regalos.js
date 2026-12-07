/* Asistente de regalos: 6 pasos, recomienda solo piezas reales del catálogo.
   El presupuesto NO filtra (la tienda no publica precios): se informa en el mensaje de WhatsApp. */
import { $, $$, catalog, cardHTML, esc, icon, openDialog, openWa, productLine } from './nucleo.js';

const STEPS = [
  { k: 'ocasion', t: '¿Para qué ocasión es?', s: 'Nos ayuda a sugerir el estilo adecuado.', multi: false,
    o: [['cumpleanos', 'Cumpleaños'], ['aniversario', 'Aniversario o pareja'], ['compromiso', 'Compromiso'], ['bautizo', 'Bautizo o primera comunión'], ['nacimiento', 'Nacimiento o niñez'], ['graduacion', 'Graduación'], ['agradecer', 'Agradecer a alguien'], ['otro', 'Otra ocasión']] },
  { k: 'presupuesto', t: '¿Cuál es tu presupuesto aproximado?', s: 'La tienda no publica precios en línea, así que no podemos filtrar por monto. Incluiremos tu presupuesto en la consulta para que la joyería te oriente.', multi: false,
    o: [['hasta 30.000', 'Hasta $30.000'], ['30.000 a 80.000', '$30.000 a $80.000'], ['80.000 a 150.000', '$80.000 a $150.000'], ['más de 150.000', 'Más de $150.000'], ['-', 'Prefiero no decir']] },
  { k: 'tipo', t: '¿Qué tipo de joya imaginas?', s: 'Puedes elegir varias.', multi: true,
    o: [['Anillos', 'Anillo'], ['Aros', 'Aros'], ['Colgantes', 'Colgante'], ['Cadenas', 'Cadena'], ['Pulseras', 'Pulsera'], ['Conjuntos', 'Conjunto'], ['Piochas', 'Piocha'], ['Relojes', 'Reloj']] },
  { k: 'metal', t: '¿Oro o plata?', s: 'Según lo publicado en cada ficha.', multi: false,
    o: [['oro', 'Oro'], ['plata', 'Plata'], ['-', 'Me da lo mismo']] },
  { k: 'estilo', t: '¿Qué estilo le gusta?', s: 'Puedes elegir varios.', multi: true,
    o: [['clásico', 'Clásico'], ['romántico', 'Romántico'], ['religioso', 'Religioso'], ['símbolos', 'Simbólico'], ['animales', 'Animales'], ['juvenil', 'Juvenil'], ['infantil', 'Infantil'], ['personalizable', 'Personalizable'], ['tradición chilena', 'Tradición chilena']] },
  { k: 'piedra', t: '¿Alguna preferencia en piedras?', s: 'Opcional.', multi: false,
    o: [['con', 'Con piedras o perlas'], ['sin', 'Sin piedras'], ['-', 'Sin preferencia']] }
];
const OCC_STYLE = { aniversario: ['romántico'], compromiso: ['romántico', 'clásico'], bautizo: ['religioso', 'infantil'], nacimiento: ['infantil', 'personalizable'], graduacion: ['clásico', 'juvenil'], cumpleanos: [], agradecer: ['clásico'], otro: [] };
const label = (k, v) => STEPS.find(s => s.k === k).o.find(o => o[0] === v)?.[1] || '';

function score(p, a) {
  let s = 0; const why = [];
  if (a.tipo.length) { if (!a.tipo.includes(p.categoria)) return null; s += 4; }
  if (a.metal) { if (p.metal !== a.metal) return null; s += 3; why.push(a.metal === 'oro' ? 'oro' : 'plata'); }
  const st = new Set([...a.estilo, ...(OCC_STYLE[a.ocasion] || [])]);
  const hit = (p.estilos || []).filter(x => st.has(x));
  s += hit.length * 2; if (hit.length) why.push('estilo ' + hit.join(' y '));
  if (a.estilo.length && !hit.some(x => a.estilo.includes(x))) s -= 2;
  if (a.ocasion === 'compromiso' && p.categoria === 'Anillos' && (p.piedras || []).length) { s += 2; why.push('anillo con piedra'); }
  const stones = (p.piedras || []).length > 0;
  if (a.piedra === 'con') { if (!stones) return null; s += 1; why.push(p.piedras.join(', ')); }
  if (a.piedra === 'sin' && stones) return null;
  if (p.destacado) s += .5;
  if (p._cut) s += .3;
  return { s, why };
}

export async function openGift() {
  const data = await catalog();
  const a = { ocasion: '', presupuesto: '', tipo: [], metal: '', estilo: [], piedra: '' };
  let step = 0, results = []; const picked = {};
  const d = openDialog({ title: 'Asistente de regalos', wide: true, html: '<div id="giftBody"></div>' });
  const body = $('#giftBody', d);

  function render() {
    const prog = `<div class="gift-progress" aria-hidden="true">${STEPS.map((_, i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}<i class="${step >= STEPS.length ? 'on' : ''}"></i></div>`;
    if (step >= STEPS.length) return renderResults(prog);
    const S = STEPS[step]; const val = a[S.k];
    body.innerHTML = `${prog}<div class="gift-step"><p class="eyebrow">Paso ${step + 1} de ${STEPS.length}</p><h3 id="gq">${esc(S.t)}</h3><p class="muted">${esc(S.s)}</p>
      <fieldset class="field" aria-labelledby="gq" style="margin-top:16px"><div class="choice-grid">${S.o.map(([v, l]) => `<label class="choice"><input type="${S.multi ? 'checkbox' : 'radio'}" name="g" value="${esc(v)}" ${S.multi ? (val.includes(v) ? 'checked' : '') : (picked[S.k] === v ? 'checked' : '')}><span>${esc(l)}</span></label>`).join('')}</div></fieldset>
      <div class="gift-nav"><button class="btn outline sm" type="button" data-back ${step ? '' : 'disabled'}>← Atrás</button><button class="btn sm" type="button" data-next>${step === STEPS.length - 1 ? 'Ver sugerencias' : (S.multi || S.k === 'piedra' ? 'Siguiente' : 'Omitir')} →</button></div></div>`;
    $('input', body)?.focus({ preventScroll: true });
  }

  function renderResults(prog) {
    const scored = data.list.map(p => [score(p, a), p]).filter(x => x[0]).sort((x, y) => y[0].s - x[0].s);
    results = scored.slice(0, 9);
    const relaxed = !results.length;
    if (relaxed) { // alternativa: relajar estilo y piedras, mantener tipo/metal si es posible
      const b = { ...a, estilo: [], piedra: '' };
      results = data.list.map(p => [score(p, b), p]).filter(x => x[0]).sort((x, y) => y[0].s - x[0].s).slice(0, 6);
    }
    const resumen = [label('ocasion', a.ocasion), a.tipo.map(t => label('tipo', t)).join(', '), label('metal', a.metal), a.estilo.map(e => label('estilo', e)).join(', ')].filter(Boolean).join(' · ');
    body.innerHTML = `${prog}<div class="gift-step"><p class="eyebrow">Sugerencias del catálogo real</p><h3>${results.length ? `Encontramos ${results.length === 1 ? 'una joya' : results.length + ' joyas'} para ti` : 'No encontramos coincidencias'}</h3>
      <p class="muted">${esc(resumen || 'Sin filtros')}${relaxed && results.length ? ' — no hubo coincidencias exactas, así que mostramos alternativas cercanas.' : ''}</p>
      <p class="notice">${a.presupuesto ? `Tu presupuesto (${esc(label('presupuesto', a.presupuesto))}) se incluirá en la consulta. ` : ''}Como la tienda no publica precios, no podemos asegurar que estas piezas se ajusten a un monto: la joyería te lo confirmará por WhatsApp.</p>
      <div class="gift-results">${results.map(([r, p], i) => cardHTML(p, i, { compare: false }).replace('</h3>', `</h3>${r.why.length ? `<p class="why">Coincide en: ${esc(r.why.slice(0, 3).join(' · '))}</p>` : ''}`)).join('')}</div>
      <div class="gift-nav"><button class="btn outline sm" type="button" data-restart>Empezar de nuevo</button>${results.length ? `<button class="btn wa sm" type="button" data-send>${icon('chat')} Enviar sugerencias por WhatsApp</button>` : `<button class="btn wa sm" type="button" data-send-open>${icon('chat')} Pedir asesoría por WhatsApp</button>`}</div></div>`;
  }

  function message(list) {
    const lines = ['Hola, estoy buscando un regalo y usé el asistente del sitio.'];
    if (a.ocasion) lines.push(`Ocasión: ${label('ocasion', a.ocasion)}`);
    if (a.presupuesto) lines.push(`Presupuesto aproximado: ${label('presupuesto', a.presupuesto)}`);
    if (a.tipo.length) lines.push(`Tipo: ${a.tipo.map(t => label('tipo', t)).join(', ')}`);
    if (a.metal) lines.push(`Metal: ${label('metal', a.metal)}`);
    if (a.estilo.length) lines.push(`Estilo: ${a.estilo.map(e => label('estilo', e)).join(', ')}`);
    if (list.length) lines.push('', 'Me interesan estas opciones, ¿me pueden indicar precio y disponibilidad?', ...list.map(([, p]) => productLine(p)));
    else lines.push('', '¿Me pueden recomendar alguna pieza?');
    return lines.join('\n');
  }

  body.addEventListener('click', e => {
    if (step < STEPS.length) {
      const S = STEPS[step];
      if (e.target.closest('[data-back]')) { step--; render(); return; }
      if (e.target.closest('[data-next]')) { step++; render(); return; }
      return;
    }
    if (e.target.closest('[data-restart]')) { Object.assign(a, { ocasion: '', presupuesto: '', tipo: [], metal: '', estilo: [], piedra: '' }); for (const k in picked) delete picked[k]; step = 0; render(); }
    if (e.target.closest('[data-send]')) openWa(message(results));
    if (e.target.closest('[data-send-open]')) openWa(message([]));
  });
  // las respuestas se guardan con "change"; una sola opción avanza sola solo si se eligió con puntero o Enter/Espacio
  let pointer = false;
  body.addEventListener('pointerdown', () => { pointer = true; });
  body.addEventListener('keydown', e => { pointer = e.key === ' ' || e.key === 'Enter'; if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); step++; render(); } });
  body.addEventListener('change', e => {
    const S = STEPS[step]; if (!S || !e.target.matches('input')) return;
    if (S.multi) a[S.k] = $$('input:checked', body).map(i => i.value);
    else { picked[S.k] = e.target.value; a[S.k] = e.target.value === '-' ? '' : e.target.value; if (pointer) setTimeout(() => { if (STEPS[step] === S) { step++; render(); } }, 260); }
    pointer = false;
  });
  render();
}
