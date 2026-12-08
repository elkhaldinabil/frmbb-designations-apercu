/* Aperçu statique : recherche et filtres calculés dans le navigateur. */
(function () {
  'use strict';
  var P = new URLSearchParams(location.search);
  var page = location.pathname.split('/').pop() || 'index.html';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var norm = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(); };
  var val = function (k) { return (P.get(k) || '').trim(); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function montant(n) {
    var d = Math.round(n * 100) % 100 ? 2 : 0;
    var p = Math.abs(n).toFixed(d).split('.');
    return (n < 0 ? '-' : '') + p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (p[1] ? ',' + p[1] : '');
  }
  function charger(nom) {
    return fetch('donnees-' + nom + '.json').then(function (r) { return r.json(); });
  }

  /* La recherche de l’en-tête mène à la liste de tous les matchs. */
  $$('form.search').forEach(function (f) {
    f.setAttribute('action', 'matchs-tous-1.html');
    var q = $('input[name=q]', f);
    if (q && /^matchs-/.test(page) && val('q')) q.value = val('q');
  });

  /* Les filtres renvoient vers la même page avec les paramètres. */
  var outils = $('form.tools');
  if (outils) outils.setAttribute('action', page);
  $$('form[method=get].panel').forEach(function (f) { f.setAttribute('action', page); });

  /* Reporte les valeurs choisies dans les champs. */
  function remplir(f) {
    if (!f) return;
    $$('input[name], select[name]', f).forEach(function (c) {
      if (c.type === 'hidden' || !P.has(c.name)) return;
      c.value = P.get(c.name);
    });
  }

  function corps(rangs, vide, colonnes) {
    return rangs.length ? rangs.join('') : '<tr><td colspan="' + colonnes + '"><div class="empty"><b>' + vide + '</b>Modifiez la recherche ou les filtres.</div></td></tr>';
  }
  function sansPages() { $$('nav.pager').forEach(function (n) { n.style.display = 'none'; }); }
  function compte(n, mot, fem) {
    var t = $('.tw');
    if (!t) return;
    var old = $('#apercu-compte');
    if (old) old.remove();
    var d = document.createElement('div');
    d.id = 'apercu-compte';
    d.className = 'note';
    d.style.margin = '0 0 12px';
    d.innerHTML = '<b>' + n + '</b> ' + mot + (n > 1 ? 's' : '') + ' trouvé' + (fem ? 'e' : '') + (n > 1 ? 's' : '') + '. <a href="' + page + '">Effacer les filtres</a>';
    t.parentNode.insertBefore(d, t);
  }

  /* ---------- Matchs ---------- */
  var mPage = page.match(/^matchs-(avenir|passes|tous|attente|refus|incomplet)/);
  if (mPage) {
    var etatPage = ['attente', 'refus', 'incomplet'].indexOf(mPage[1]) >= 0 ? mPage[1] : '';
    var actif = ['q', 'competition', 'etat', 'du', 'au', 'periode'].some(function (k) { return val(k); }) || etatPage;
    remplir(outils);
    if (etatPage && outils && !P.has('etat')) { var se = $('select[name=etat]', outils); if (se) se.value = etatPage; }
    // Les onglets gardent la recherche en cours.
    if (outils) {
      var reste = new URLSearchParams(P); reste.delete('periode');
      var qs = reste.toString();
      $$('.seg a', outils).forEach(function (a) { if (qs) a.href = a.getAttribute('href').split('?')[0] + '?' + qs; });
    }
    if (actif) charger('matchs').then(function (D) {
      var champ = outils && $('input[name=periode]', outils);
      var periode = val('periode') || (champ ? champ.value : 'avenir') || 'avenir';
      var etat = P.has('etat') ? val('etat') : etatPage;
      var q = norm(val('q')), c = val('competition'), du = val('du'), au = val('au');
      var liste = D.m.filter(function (m) {
        if (periode === 'avenir' && m[1] < D.auj) return false;
        if (periode === 'passes' && m[1] >= D.auj) return false;
        if (c && String(m[4]) !== c) return false;
        if (du && m[1] < du) return false;
        if (au && m[1] > au) return false;
        if (q && norm(m[3]).indexOf(q) < 0) return false;
        if (etat === 'incomplet' && m[5] >= 4) return false;
        if (etat === 'attente' && !m[6]) return false;
        if (etat === 'refus' && !m[7]) return false;
        return true;
      });
      if (periode === 'avenir') liste.reverse();
      var tb = $('.tw tbody');
      if (!tb) {
        var vide = $('.panel .empty');
        var tw = document.createElement('div');
        tw.className = 'tw';
        tw.innerHTML = '<table>' + D.mthead + '<tbody></tbody></table>';
        if (vide) vide.replaceWith(tw); else (outils ? outils.parentNode : $('main .wrap')).appendChild(tw);
        tb = $('tbody', tw);
      }
      tb.innerHTML = corps(liste.map(function (m) { return m[2]; }), 'Aucun match', 8);
      sansPages();
      compte(liste.length, 'match');
      if (q) charger('officiels').then(function (O) {
        var t = O.o.filter(function (o) { return norm(o[2]).indexOf(q) >= 0; }).slice(0, 8);
        var n = $('#apercu-compte');
        if (!t.length || !n) return;
        var d = document.createElement('div');
        d.className = 'note';
        d.style.margin = '0 0 12px';
        d.innerHTML = 'Officiel' + (t.length > 1 ? 's' : '') + ' : ' + t.map(function (o) {
          var nom = (o[1].match(/<b>(.*?)<\/b>/) || [])[1] || '';
          return '<a href="officiel-' + o[0] + '.html">' + nom + '</a>';
        }).join(' · ');
        n.parentNode.insertBefore(d, n.nextSibling);
      });
    });
  }

  /* ---------- Officiels ---------- */
  if (/^officiels-\d+\.html$/.test(page) && ['q', 'type', 'grade', 'etat'].some(function (k) { return val(k); })) {
    remplir(outils);
    charger('officiels').then(function (D) {
      var q = norm(val('q')), t = val('type'), g = val('grade'), e = val('etat');
      var liste = D.o.filter(function (o) {
        if (q && norm(o[2]).indexOf(q) < 0) return false;
        if (t && o[3] !== t) return false;
        if (g && o[4] !== g) return false;
        if (e === 'acces' && !o[5]) return false;
        if (e === 'sans' && o[5]) return false;
        if (e === 'inactif') return false;
        return true;
      });
      $('.tw tbody').innerHTML = corps(liste.map(function (o) { return o[1]; }), 'Aucun officiel', 7);
      sansPages();
      compte(liste.length, 'officiel');
    });
  }

  /* ---------- Équipes ---------- */
  if (/^equipes-\d+\.html$/.test(page) && ['q', 'etat'].some(function (k) { return val(k); })) {
    remplir(outils);
    charger('equipes').then(function (D) {
      var q = norm(val('q'));
      var liste = D.e.filter(function (e) { return !q || norm(e[1]).indexOf(q) >= 0; });
      $('.tw tbody').innerHTML = corps(liste.map(function (e) { return e[0]; }), 'Aucune équipe', 5);
      sansPages();
      compte(liste.length, 'équipe', 1);
    });
  }

  /* ---------- Distances ---------- */
  if (/^distance/.test(page) && ['a', 'b', 'etat'].some(function (k) { return val(k); })) {
    charger('distances').then(function (D) {
      var nom = {};
      Object.keys(D.villes).forEach(function (n) { nom[D.villes[n]] = n; });
      var a = parseInt(val('a'), 10) || 0, b = parseInt(val('b'), 10) || 0, e = val('etat');
      if (outils) {
        $('select[name=a]', outils).value = a ? String(a) : '';
        $('select[name=etat]', outils).value = e;
      }
      var verif = $('form[method=get].panel');
      if (verif) {
        if (a) $('select[name=a]', verif).value = String(a);
        if (b) $('select[name=b]', verif).value = String(b);
      }
      var liste = D.d.filter(function (d) {
        if (a && d[0] !== a && d[1] !== a) return false;
        if (e === 'estimees' && !d[3]) return false;
        return true;
      });
      $('.tw tbody').innerHTML = corps(liste.map(function (d) {
        return '<tr><td>' + esc(nom[d[0]]) + '</td><td>' + esc(nom[d[1]]) + '</td><td><b>' + d[2] + '</b></td><td>' +
          (d[3] ? '<span class="pill w">Estimée</span>' : '<span class="pill ok">Vérifiée</span>') + '</td></tr>';
      }), 'Aucune distance', 4);
      sansPages();
      compte(liste.length, 'distance', 1);
      // Résultat « Vérifier une distance »
      $$('form[method=post].panel').forEach(function (f) { if ($('input[name=ville_a_id]', f)) f.remove(); });
      if (a && b && verif) {
        var r = null;
        if (a === b) r = [0, 0];
        else D.d.forEach(function (d) {
          if ((d[0] === a && d[1] === b) || (d[0] === b && d[1] === a)) { if (!r || (r[1] && !d[3])) r = [d[2], d[3]]; }
        });
        var p = document.createElement('div');
        p.className = 'panel';
        p.innerHTML = '<div class="hd"><h2>' + esc(nom[a]) + ' – ' + esc(nom[b]) + '</h2></div><div class="bd"><div class="note">Distance actuelle : <b>' +
          (r ? r[0] + ' km' : 'inconnue') + '</b>' + (r && r[1] ? ' (estimée)' : '') + (r ? ', soit ' + 2 * r[0] + ' km aller-retour' : '') + '.</div></div>';
        verif.parentNode.insertBefore(p, verif.nextSibling);
      }
    });
  }

  /* ---------- Frais et rapports ---------- */
  var rPage = page === 'rapports.html' || page === 'rapports-clubs.html';
  if (rPage && ['du', 'au', 'competition', 'type'].some(function (k) { return P.has(k); })) {
    remplir(outils);
    charger('rapports').then(function (D) {
      var du = val('du'), au = val('au'), c = val('competition'), t = val('type');
      var ds = D.r.filter(function (r) {
        var m = D.rm[r[1]];
        if (!m || m[6] === 'annule') return false;
        if (du && m[0] < du) return false;
        if (au && m[0] > au) return false;
        if (c && String(m[1]) !== c) return false;
        if ((t === 'Arbitre' || t === 'Commissaire') && D.ro[r[0]][1] !== t) return false;
        return true;
      });
      var tb = $('.tw tbody'), tf = $('.tw tfoot');
      if (page === 'rapports.html') {
        var g = {}, ordre = [];
        ds.forEach(function (r) {
          if (!g[r[0]]) { g[r[0]] = { id: r[0], m: 0, c: 0, km: 0, n: 0, f: 0 }; ordre.push(g[r[0]]); }
          var l = g[r[0]]; l.m++; l.c += r[7]; l.km += r[2]; l.n += r[3]; l.f += r[4];
        });
        ordre.sort(function (x, y) { return y.f - x.f; });
        var tot = { m: 0, c: 0, km: 0, n: 0, f: 0 };
        tb.innerHTML = corps(ordre.map(function (l) {
          tot.m += l.m; tot.c += l.c; tot.km += l.km; tot.n += l.n; tot.f += l.f;
          return '<tr><td><a href="officiel-' + l.id + '.html" style="text-decoration:none;color:inherit">' + D.ro[l.id][0] + '</a></td><td>' + l.m + '</td><td>' + l.c +
            '</td><td>' + montant(l.km) + '</td><td>' + l.n + '</td><td style="text-align:right;white-space:nowrap"><b>' + montant(l.f) + ' DH</b></td></tr>';
        }), 'Aucune désignation', 6);
        if (tf) tf.innerHTML = '<tr><th>Total</th><th>' + tot.m + '</th><th>' + tot.c + '</th><th>' + montant(tot.km) + '</th><th>' + tot.n + '</th><th style="text-align:right">' + montant(tot.f) + ' DH</th></tr>';
        var matchs = {}; ds.forEach(function (r) { matchs[r[1]] = 1; });
        var k = $$('.kpi b');
        if (k.length >= 4) {
          k[0].textContent = Object.keys(matchs).length;
          k[0].nextElementSibling.textContent = ds.length + ' désignations';
          k[1].innerHTML = montant(tot.f) + ' <small style="font-size:14px">DH</small>';
          k[2].textContent = montant(tot.km);
          k[3].textContent = ordre.length;
        }
      } else {
        var cl = {}, liste = [];
        ds.forEach(function (r) {
          var m = D.rm[r[1]];
          [[m[2], m[3], r[5], 'dom'], [m[4], m[5], r[6], 'ext']].forEach(function (x) {
            if (!cl[x[0]]) { cl[x[0]] = { code: x[0], nom: x[1], mt: {}, dom: 0, ext: 0, tot: 0 }; liste.push(cl[x[0]]); }
            var l = cl[x[0]]; l.mt[r[1]] = 1; l[x[3]] += x[2]; l.tot += x[2];
          });
        });
        liste.sort(function (x, y) { return y.tot - x.tot; });
        var s = { dom: 0, ext: 0, tot: 0 };
        tb.innerHTML = corps(liste.map(function (l) {
          s.dom += l.dom; s.ext += l.ext; s.tot += l.tot;
          return '<tr><td><span class="tag">' + esc(l.code) + '</span> ' + esc(l.nom) + '</td><td>' + Object.keys(l.mt).length + '</td><td>' + montant(l.dom) +
            ' DH</td><td>' + montant(l.ext) + ' DH</td><td style="text-align:right;white-space:nowrap"><b>' + montant(l.tot) + ' DH</b></td></tr>';
        }), 'Aucune désignation', 5);
        if (tf) tf.innerHTML = '<tr><th>Total</th><th></th><th>' + montant(s.dom) + ' DH</th><th>' + montant(s.ext) + ' DH</th><th style="text-align:right">' + montant(s.tot) + ' DH</th></tr>';
      }
    });
  }
})();
