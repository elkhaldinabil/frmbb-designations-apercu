(async () => {
  const q = new URLSearchParams(location.search);
  const t = ['convocation', 'autorisation', 'recus'].includes(q.get('t')) ? q.get('t') : 'convocation';
  const D = await fetch('docs.json').then(r => r.json());
  const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let ids = [];
  if (q.get('d')) ids = [q.get('d')];
  else if (q.get('m')) ids = Object.keys(D.d).filter(k => String(D.d[k][0]) === q.get('m') && D.d[k][10] !== 'refusee').sort((a, b) => D.d[a][11] - D.d[b][11]);
  const head = (m, lib) => `<img class="wm" src="images/wm.png" alt=""><img class="lh" src="images/ent.jpg" alt="">
<div class="band"><div class="c">Commission d’Arbitrage<span>Fédération Royale Marocaine de Basketball</span></div><div class="r">${lib}<b>${e(m[12])}</b></div></div>`;
  const foot = `<div class="foot"><div>Complexe Sportif Ibn Rochd, Res Assabah – Rabat,<br>B.P 3016 Agence Rabat Al Massira – Rabat</div><div>Site web : www.frmbb.ma<br>E-mail : contact@frmbb.ma – Tél : (+212) 07.02.07.77.42</div></div>`;
  const sign = extra => `<div class="sign">${extra || ''}${e(D.p.sig)}<br><img src="images/cfa.png" alt=""></div>`;
  const pages = ids.map(id => {
    const d = D.d[id]; if (!d) return '';
    const m = D.m[d[0]];
    const [oNom, oVille, poste, km, nuit, frais, pA, pB, fait] = d.slice(1, 10);
    if (t === 'convocation') return `<div class="page">${head(m, 'Réf. convocation')}<div class="content"><div class="sub">${e(m[0])}</div><h1>Convocation</h1>
<div class="to">À l’attention de <b class="n">${e(oNom)}</b><br>Vous êtes désigné(e) en qualité de <b>${e(poste)}</b> pour la rencontre suivante :</div>
<table class="grid"><tr><th>Division</th><th>Rencontre</th><th>Ville</th><th>Salle / Terrain</th><th>Date</th><th>Heure</th></tr>
<tr><td>${e(m[1])}</td><td class="m">${e(m[2])} – ${e(m[4])}</td><td>${e(m[6])}</td><td>${e(m[7] || '—')}</td><td>${e(m[8])}</td><td><b>${e(m[10])}</b></td></tr></table>
<div class="money"><div class="l">Vos frais s’élèvent à<span>Kilométrage : ${e(km)} km${nuit ? ' · nuitée : ' + e(nuit) + ' DH' : ''}</span></div><div class="a">${e(frais)} <span>DH</span></div></div>
<div class="note"><b class="t">Important</b><ul><li>Le résultat du match doit être communiqué immédiatement.</li><li>Assurez-vous que le matériel des statistiques est fonctionnel avant le début de la rencontre.</li>
<li>La feuille de match, la copie électronique des statistiques et le rapport du match doivent être envoyés le plus tôt possible à : <b>${e(D.p.mail)}</b>, ou par courrier au Complexe Sportif Ibn Rochd C.Y.M – Rabat, B.P 3016 – Rabat.</li></ul></div></div>${sign()}${foot}</div>`;
    if (t === 'autorisation') return `<div class="page">${head(m, 'Réf.')}<div class="content"><div class="sub">${e(m[0])}</div><h1>Autorisation de déplacement exceptionnelle</h1>
<div class="to">La Commission d’Arbitrage de la Fédération Royale Marocaine de Basketball autorise :</div>
<table class="kv"><tr><td class="k">Mr / Mme</td><td class="v">${e(oNom)}</td></tr><tr><td class="k">Habitant à</td><td class="v">${e(oVille || '—')}</td></tr>
<tr><td class="k">À se déplacer vers</td><td class="v">${e(m[6])}</td></tr><tr><td class="k">En tant que</td><td class="v">${e(poste)}</td></tr>
<tr><td class="k">À l’occasion de la rencontre</td><td class="v">${e(m[3])} (${e(m[2])}) – ${e(m[5])} (${e(m[4])})</td></tr><tr><td class="k">Date de la rencontre</td><td class="v">${e(m[8])}</td></tr></table>
<div class="note" style="margin-top:8mm">Cette autorisation est délivrée pour servir et valoir ce que de droit.</div></div>${sign('Fait à Rabat, le<b>' + e(fait) + '</b>')}${foot}</div>`;
    const bloc = (code, nom, montant) => `<div class="rc"><div class="top"><div><div class="club">Exemplaire ${e(code)}</div><div class="rt">Reçu</div></div>
<div style="font-size:8pt;color:#6B766F">${m[11] ? 'Match N° ' + e(m[11]) + ' · ' : ''}${e(m[9])}</div></div>
<p><b>${e(oNom)}</b> atteste avoir reçu du club <b>${e(nom)}</b> (${e(code)}) la somme de <span class="amt">${e(montant)} DH</span> au titre du match <b>${e(m[2])} – ${e(m[4])}</b> du <b>${e(m[9])}</b>, en qualité de ${e(poste.toLowerCase())}.</p>
<div class="bot"><img src="images/round.png" alt=""><div style="text-align:right">Signé le : ____ / ____ / ________<br><br>Signature : ______________________</div></div></div>`;
    return `<div class="page">${head(m, 'Reçus du match')}<div class="content" style="top:76mm">${bloc(m[2], m[3], pA)}<div class="cut">✂ - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -</div>${bloc(m[4], m[5], pB)}</div>${foot}</div>`;
  });
  document.getElementById('docs').innerHTML = pages.join('') || '<p style="padding:80px 20px;text-align:center;font:16px Arial">Aucun document pour ce match.</p>';
  document.title = (t === 'recus' ? 'Reçus' : t === 'autorisation' ? 'Autorisations' : 'Convocations') + ' · FRMBB';
})();
document.getElementById('b-print').addEventListener('click', () => window.print());
