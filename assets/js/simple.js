/* Ramce's · versión simple: filtros del catálogo y «ver más». Sin dependencias. */
(function () {
  var PAGE = 30, shown = PAGE, cat = '', metal = '', occ = '', q = '';
  var grid = document.getElementById('sGrid'); if (!grid) return;
  var cards = [].slice.call(grid.children), more = document.getElementById('sMore'),
    count = document.getElementById('sCount'), empty = document.getElementById('sEmpty'), input = document.getElementById('sQ');
  var norm = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(); };
  function apply() {
    var n = 0, words = norm(q).split(/\s+/).filter(Boolean);
    cards.forEach(function (c) {
      var ok = (!cat || c.dataset.cat === cat) && (!metal || c.dataset.metal === metal) && (!occ || c.dataset.occ.split('|').indexOf(occ) > -1) &&
        words.every(function (w) { return c.dataset.q.indexOf(w) > -1; });
      if (ok) n++;
      c.hidden = !ok || n > shown;
    });
    count.textContent = n === 1 ? '1 joya' : n + ' joyas';
    empty.hidden = n > 0;
    more.hidden = n <= shown;
    more.textContent = 'Ver más joyas (' + (n - shown) + ' restantes)';
  }
  function press(group, btn) { group.forEach(function (b) { b.setAttribute('aria-pressed', b === btn); }); }
  var chips = [].slice.call(document.querySelectorAll('.chip[data-cat]')), occs = [].slice.call(document.querySelectorAll('.chip[data-occ]')), metals = [].slice.call(document.querySelectorAll('[data-metal]')).filter(function (b) { return b.tagName === 'BUTTON'; });
  chips.forEach(function (b) { b.addEventListener('click', function () { cat = b.dataset.cat; shown = PAGE; press(chips, b); apply(); }); });
  occs.forEach(function (b) { b.addEventListener('click', function () { occ = b.dataset.occ; shown = PAGE; press(occs, b); apply(); }); });
  metals.forEach(function (b) { b.addEventListener('click', function () { metal = b.dataset.metal; shown = PAGE; press(metals, b); apply(); }); });
  var t; input.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { q = input.value; shown = PAGE; apply(); }, 120); });
  more.addEventListener('click', function () { shown += PAGE; apply(); });
  apply();
})();
