/* Asistente de regalos visual: 7 pasos con imágenes, recomienda solo piezas reales del catálogo.
   El presupuesto NO filtra (la tienda no publica precios): se informa en el mensaje de WhatsApp. */
import { $, $$, catalog, cardHTML, esc, icon, openDialog, openWa, productLine, url, cardImage } from './nucleo.js';

const CUT = s => url(`assets/img/oficial-recortado/${s}-480.webp`);
const STEPS = [
  { k: 'ocasion', t: '¿Para qué ocasión es?', s: 'Nos ayuda a sugerir el estilo adecuado.', multi: false, pic: true,
    o: [['cumpleanos', 'Cumpleaños', CUT('pulsera-7')], ['aniversario', 'Aniversario o pareja', CUT('aros-24')], ['compromiso', 'Compromiso', CUT('anillo-38')], ['bautizo', 'Bautizo o primera comunión', CUT('colgante-67')], ['nacimiento', 'Nacimiento o niñez', CUT('anillo-31')], ['graduacion', 'Graduación', CUT('pulsera-8')], ['agradecer', 'Agradecer a alguien', CUT('colgante-61')], ['otro', 'Otra ocasión', 'i:sparkle']] },
  { k: 'para', t: '¿Para quién es?', s: 'Ajusta las sugerencias de estilo; no excluye piezas.', multi: false, pic: true,
    o: [['pareja', 'Mi pareja', 'i:heart'], ['madre', 'Mamá o abuela', 'i:sparkle'], ['padre', 'Papá o abuelo', 'i:clock'], ['nino', 'Un niño o niña', 'i:gift'], ['joven', 'Alguien joven', 'i:chat'], ['amistad', 'Una amistad', 'i:share'], ['yo', 'Para mí', 'i:ring']] },
  { k: 'tipo', t: '¿Qué tipo de joya imaginas?', s: 'Puedes elegir varias.', multi: true, pic: true, cats: true,
    o: [['Anillos', 'Anillo'], ['Aros', 'Aros'], ['Colgantes', 'Colgante'], ['Cadenas', 'Cadena'], ['Pulseras', 'Pulsera'], ['Conjuntos', 'Conjunto'], ['Piochas', 'Piocha'], ['Relojes', 'Reloj']] },
  { k: 'metal', t: '¿Oro o plata?', s: 'Según lo publicado en cada ficha.', multi: false, pic: true,
    o: [['oro', 'Oro', 'sw:oro'], ['plata', 'Plata', 'sw:plata'], ['-', 'Me da lo mismo', 'sw:mix']] },
  { k: 'estilo', t: '¿Qué estilo le gusta?', s: 'Puedes elegir varios.', multi: true,
    o: [['clásico', 'Clásico'], ['romántico', 'Romántico'], ['religioso', 'Religioso'], ['símbolos', 'Simbólico'], ['animales', 'Animales'], ['juvenil', 'Juvenil'], ['infantil', 'Infantil'], ['personalizable', 'Personalizable'], ['tradición chilena', 'Tradición chilena']] },
  { k: 'piedra', t: '¿Alguna preferencia en piedras?', s: 'Opcional.', multi: false, pic: true,
    o: [['con', 'Con piedras o perlas', CUT('aros-24')], ['sin', 'Sin piedras', CUT('pulsera-16')], ['-', 'Sin preferencia', 'i:sparkle']] },
  { k: 'presupuesto', t: '¿Cuál es tu presupuesto aproximado?', s: 'La tienda no publica precios en línea, así que no filtramos por monto: solo lo incluimos en tu consulta para que la joyería te oriente.', multi: false,
    o: [['hasta 30.000', 'Hasta $30.000'], ['30.000 a 80.000', '$30.000 a $80.000'], ['80.000 a 150.000', '$80.000 a $150.000'], ['más de 150.000', 'Más de $150.000'], ['-', 'Prefiero no decir']] }
];
const OCC_STYLE = { aniversario: ['romántico'], compromiso: ['romántico', 'clásico'], bautizo: ['religioso', 'infantil'], nacimiento: ['infantil', 'personalizable'], graduacion: ['clásico', 'juvenil'], cumpleanos: [], agradecer: ['clásico'], otro: [] };
const FOR_STYLE = { pareja: ['romántico'], madre: ['clásico', 'religioso'], padre: ['clásico'], nino: ['infantil'], joven: ['juvenil', 'símbolos'], amistad: ['símbolos'], yo: [] };
const label = (k, v) => STEPS.find(s => s.k === k).o.find(o => o[0] === v)?.[1] || '';
const empty = () => ({ ocasion: '', para: '', presupuesto: '', tipo: [], metal: '', estilo: [], piedra: '' });

function score(p, a) {
  let s = 0; const why = [];
  if (a.tipo.length) { if (!a.tipo.includes(p.categoria)) return null; s += 4; }
  if (a.metal) { if (p.metal !== a.metal) return null; s += 3; why.push(a.metal === 'oro' ? 'oro' : 'plata'); }
  const st = new Set([...a.estilo, ...(OCC_STYLE[a.ocasion] || []), ...(FOR_STYLE[a.para] || [])]);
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

/* imagen de cada opción: recorte, ícono, muestra de metal o foto real de la categoría */
function media(v, data, S) {
  if (S.cats) {
    const p = data.list.find(q => q.categoria === v && q._cut) || data.list.find(q => q.categoria === v && q.destacado) || data.list.find(q => q.categoria === v);
    if (!p) return `<span class="ph">${icon('sparkle')}</span>`;
    const im = cardImage(p);
    return `<span class="ph"><img src="${esc(im.src)}" alt="" loading="lazy" referrerpolicy="no-referrer"${im.cut ? '' : ' class="photo"'}></span>`;
  }
  if (!v) return '';
  if (v.startsWith('i:')) return `<span class="ph">${icon(v.slice(2))}</span>`;
  if (v.startsWith('sw:')) return `<span class="ph sw-${v.slice(3)}" aria-hidden="true"></span>`;
  return `<span class="ph"><img src="${esc(v)}" alt="" loading="lazy"></span>`;
}

export async function openGift({ ocasion = '' } = {}) {
  const data = await catalog();
  const a = empty();
  let step = 0, results = [], dir = 1; const picked = {};
  if (ocasion && STEPS[0].o.some(o => o[0] === ocasion)) { a.ocasion = ocasion; picked.ocasion = ocasion; step = 1 }
  const d = openDialog({ title: 'Asistente de regalos', wide: true, html: '<div id="giftBody"></div>' });
  d.classList.add('gift-modal');
  const body = $('#giftBody', d);

  const top = () => `<div class="gift-top"><div class="gift-progress" aria-hidden="true">${STEPS.map((_, i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}<i class="${step >= STEPS.length ? 'on' : ''}"></i></div><span class="gift-count">${step < STEPS.length ? `${step + 1} / ${STEPS.length}` : 'Sugerencias'}</span></div>`;
  const chips = () => [label('ocasion', a.ocasion), label('para', a.para), a.tipo.map(t => label('tipo', t)).join(', '), label('metal', a.metal), a.estilo.map(e => label('estilo', e)).join(', ')].filter(Boolean);

  function render() {
    if (step >= STEPS.length) return renderResults();
    const S = STEPS[step]; const val = a[S.k];
    const opts = S.o.map(([v, l, m]) => {
      const checked = S.multi ? val.includes(v) : picked[S.k] === v;
      return `<label class="choice${S.pic ? ' pic' : ''}"><input type="${S.multi ? 'checkbox' : 'radio'}" name="g" value="${esc(v)}" ${checked ? 'checked' : ''}><span>${S.pic ? media(S.cats ? v : m, data, S) : ''}${esc(l)}</span></label>`;
    }).join('');
    const c = chips();
    body.innerHTML = `${top()}<div class="gift-step${dir < 0 ? ' back' : ''}">${c.length && step ? `<div class="gift-summary" aria-label="Tus respuestas">${c.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}<p class="eyebrow">Paso ${step + 1} de ${STEPS.length}</p><h3 id="gq">${esc(S.t)}</h3><p class="muted">${esc(S.s)}</p>
      <fieldset class="field" aria-labelledby="gq" style="margin-top:16px"><div class="${S.pic ? `tiles-grid${S.o.length <= 3 ? ' wide' : ''}` : 'choice-grid'}">${opts}</div></fieldset>
      <div class="gift-nav"><button class="btn outline sm" type="button" data-back ${step ? '' : 'disabled'}>← Atrás</button><button class="btn sm" type="button" data-next>${step === STEPS.length - 1 ? 'Ver sugerencias' : (S.multi || S.k === 'piedra' ? 'Siguiente' : 'Omitir')} →</button></div></div>`;
    $('input', body)?.focus({ preventScroll: true });
  }

  function renderResults() {
    const scored = data.list.map(p => [score(p, a), p]).filter(x => x[0]).sort((x, y) => y[0].s - x[0].s);
    results = scored.slice(0, 9);
    const relaxed = !results.length;
    if (relaxed) {
      const b = { ...a, estilo: [], piedra: '' };
      results = data.list.map(p => [score(p, b), p]).filter(x => x[0]).sort((x, y) => y[0].s - x[0].s).slice(0, 6);
    }
    const c = chips();
    body.innerHTML = `${top()}<div class="gift-step"><p class="eyebrow">Sugerencias del catálogo real</p><h3>${results.length ? `Encontramos ${results.length === 1 ? 'una joya' : results.length + ' joyas'} para ti` : 'No encontramos coincidencias'}</h3>
      ${c.length ? `<div class="gift-summary">${c.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : '<p class="muted">Sin filtros</p>'}${relaxed && results.length ? '<p class="muted">No hubo coincidencias exactas, así que mostramos alternativas cercanas.</p>' : ''}
      <p class="notice">${a.presupuesto ? `Tu presupuesto (${esc(label('presupuesto', a.presupuesto))}) se incluirá en la consulta. ` : ''}Como la tienda no publica precios, no podemos asegurar que estas piezas se ajusten a un monto: la joyería te lo confirmará por WhatsApp.</p>
      <div class="gift-results">${results.map(([r, p], i) => cardHTML(p, i, { compare: false }).replace('</h3>', `</h3>${r.why.length ? `<p class="why">Coincide en: ${esc(r.why.slice(0, 3).join(' · '))}</p>` : ''}`)).join('')}</div>
      <div class="gift-nav"><button class="btn outline sm" type="button" data-restart>Empezar de nuevo</button>${results.length ? `<button class="btn wa sm" type="button" data-send>${icon('chat')} Enviar sugerencias por WhatsApp</button>` : `<button class="btn wa sm" type="button" data-send-open>${icon('chat')} Pedir asesoría por WhatsApp</button>`}</div></div>`;
  }

  function message(list) {
    const lines = ['Hola, estoy buscando un regalo y usé el asistente del sitio.'];
    if (a.ocasion) lines.push(`Ocasión: ${label('ocasion', a.ocasion)}`);
    if (a.para) lines.push(`Para: ${label('para', a.para)}`);
    if (a.presupuesto) lines.push(`Presupuesto aproximado: ${label('presupuesto', a.presupuesto)}`);
    if (a.tipo.length) lines.push(`Tipo: ${a.tipo.map(t => label('tipo', t)).join(', ')}`);
    if (a.metal) lines.push(`Metal: ${label('metal', a.metal)}`);
    if (a.estilo.length) lines.push(`Estilo: ${a.estilo.map(e => label('estilo', e)).join(', ')}`);
    if (list.length) lines.push('', 'Me interesan estas opciones, ¿me pueden indicar precio y disponibilidad?', ...list.map(([, p]) => productLine(p)));
    else lines.push('', '¿Me pueden recomendar alguna pieza?');
    return lines.join('\n');
  }

  const go = n => { dir = n > step ? 1 : -1; step = n; render() };
  body.addEventListener('click', e => {
    if (step < STEPS.length) {
      if (e.target.closest('[data-back]')) { go(step - 1); return; }
      if (e.target.closest('[data-next]')) { go(step + 1); return; }
      return;
    }
    if (e.target.closest('[data-restart]')) { Object.assign(a, empty()); for (const k in picked) delete picked[k]; go(0); }
    if (e.target.closest('[data-send]')) openWa(message(results));
    if (e.target.closest('[data-send-open]')) openWa(message([]));
  });
  // una sola opción avanza sola solo si se eligió con puntero o Enter/Espacio
  let pointer = false;
  body.addEventListener('pointerdown', () => { pointer = true; });
  body.addEventListener('keydown', e => { pointer = e.key === ' ' || e.key === 'Enter'; if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); go(step + 1); } });
  body.addEventListener('change', e => {
    const S = STEPS[step]; if (!S || !e.target.matches('input')) return;
    if (S.multi) a[S.k] = $$('input:checked', body).map(i => i.value);
    else { picked[S.k] = e.target.value; a[S.k] = e.target.value === '-' ? '' : e.target.value; if (pointer) setTimeout(() => { if (STEPS[step] === S) go(step + 1); }, 320); }
    pointer = false;
  });
  render();
}
