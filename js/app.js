(window.DSMVERSIES = window.DSMVERSIES || {})['app.js'] = '0.9.4';
/* DSM — schermen en bediening. */
(function () {
  'use strict';
  const M = DSM.model, AN = DSM.analyse, SOORTEN = DSM.SOORTEN;
  const $ = sel => document.querySelector(sel);
  const inhoud = $('#inhoud');

  let m = M.laadLokaal() || M.leegModel();
  const ui = { tab: 'activiteiten', sel: null, kenmerkenOpen: false, weergave: 'voorgesteld', analyseSel: null, impactId: null, scenId: null, tearSel: null };
  const SC = DSM.scenario; SC.zorgVoor(m);

  /* ---------- hulpfuncties ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const act = id => M.vind(m, id);
  const naam = id => (act(id) || { naam: '(verwijderd)' }).naam;
  const relSleutel = (van, naar) => van + '>' + naar;
  function relKaart() { const k = {}; m.relaties.forEach(r => { k[relSleutel(r.van, r.naar)] = r; }); return k; }
  const heeftKenmerk = r => !!(r.zekerheid || r.frequentie || r.bron);

  function bewaar() {
    if (!M.bewaarLokaal(m)) toonFouten([{ bron: 'Browseropslag', melding: 'Het model kon niet in de browser worden bewaard.', herstel: 'Gebruik "Opslaan" om een modelbestand te maken.' }]);
  }
  function na(wijziging) {
    if (M.controleerDefinitief(m)) toonLet('De projectstatus is veranderd van <b>Definitief</b> in <b>Gewijzigd</b>, omdat er na het vaststellen iets is aangepast. Zet de status weer op Definitief als de wijziging is vastgesteld (en verhoog eventueel het versienummer).');
    bewaar(); renderKop(); return wijziging;
  }
  function toonLet(html) {
    const mk = $('#meldingen'); if (!mk) return;
    const d = document.createElement('div'); d.className = 'melding let'; d.setAttribute('role', 'status');
    d.innerHTML = '<div>' + html + '</div><button class="sluit" data-sluit aria-label="Sluiten">×</button>'; mk.appendChild(d);
  }

  /* ---------- meldingen ---------- */
  function toonFouten(fouten, titel) {
    if (!fouten || !fouten.length) return;
    $('#meldingen').innerHTML = '<div class="melding fout" role="alert"><div><strong>' + esc(titel || (fouten.length === 1 ? 'Er ging iets mis' : fouten.length + ' problemen gevonden')) + '</strong><ul>' +
      fouten.map(f => '<li><b>' + esc(f.bron) + ':</b> ' + esc(f.melding) + (f.herstel ? ' <b>Herstel:</b> ' + esc(f.herstel) : '') + '</li>').join('') +
      '</ul></div><button aria-label="Melding sluiten" data-sluit>×</button></div>';
  }
  function toonOk(tekst) {
    $('#meldingen').innerHTML = '<div class="melding ok" role="status"><div>' + esc(tekst) + '</div><button aria-label="Melding sluiten" data-sluit>×</button></div>';
  }
  function wisMeldingen() { $('#meldingen').innerHTML = ''; }
  $('#meldingen').addEventListener('click', e => { if (e.target.hasAttribute('data-sluit')) wisMeldingen(); });

  /* ---------- kop en tabs ---------- */
  function renderKop() {
    $('#modelnaam').value = m.naam;
    const pn = document.querySelector('[data-proj="naam"]'); if (pn && document.activeElement !== pn) pn.value = m.naam;
    const p = m.project || {}, pk = $('#knop-project');
    if (pk) { pk.className = 'projectpil st-' + (p.status || 'Concept').toLowerCase(); pk.innerHTML = (p.versie ? 'versie ' + esc(p.versie) + ' · ' : '') + esc(p.status || 'Concept') + (p.eigenaar ? ' · ' + esc(p.eigenaar) : ''); }
    $('#meta').textContent = 'Invoerversie ' + m.invoerversie + ' · ' + m.activiteiten.length + ' activiteiten · ' + m.relaties.length + ' relaties';
    const s = M.analyseStatus(m), el = $('#status');
    el.className = 'status ' + s.status; el.textContent = s.tekst;
  }
  function renderTabs() {
    document.querySelectorAll('.tabs button').forEach(b => {
      if (b.dataset.tab === ui.tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
  }
  function render() {
    renderKop(); renderTabs();
    ({ activiteiten: renderActiviteiten, relaties: renderRelaties, analyse: renderAnalyse, vergelijking: renderVergelijking, scenarios: renderScenarios, interventies: renderInterventies, rapport: renderRapport })[ui.tab]();
    if (ui.labelFilter && !M.vindLabel(m, ui.labelFilter)) ui.labelFilter = null;
    pasLabelFilterToe();
  }
  function naarTab(tab) { ui.tab = tab; wisMeldingen(); render(); window.scrollTo(0, 0); }

  document.querySelector('.tabbalk').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) naarTab(b.dataset.tab); });
  $('#modelnaam').addEventListener('change', e => { m.naam = e.target.value.trim() || 'Naamloos model'; m.invoerversie++; if (m.project && m.project.status === 'Definitief') m.project.definitiefOp = m.invoerversie; na(); });

  /* ---------- bestand ---------- */
  function heeftInhoud() { return m.activiteiten.length > 0; }
  function laadModel(nieuw, melding) {
    m = nieuw; SC.zorgVoor(m); ui.sel = null; ui.analyseSel = null; ui.impactId = null; ui.scenId = null; ui.tearSel = null;
    M.bewaarLokaal(m); ui.tab = 'activiteiten'; render(); if (melding) toonOk(melding);
  }
  document.querySelector('.bestand').addEventListener('click', e => {
    const b = e.target.closest('[data-actie]'); if (!b) return;
    const a = b.dataset.actie;
    if (a === 'nieuw') {
      if (heeftInhoud() && !confirm('Een nieuw, leeg model beginnen? Sla het huidige model eerst op als je het wilt bewaren.')) return;
      laadModel(M.leegModel(), 'Nieuw leeg model gestart.');
    } else if (a === 'voorbeeld') {
      if (heeftInhoud() && !confirm('Het voorbeeldmodel laden? Het huidige model wordt vervangen; sla het eerst op als je het wilt bewaren.')) return;
      laadModel(M.normaliseer(JSON.parse(JSON.stringify(DSM.voorbeeld))), 'Voorbeeldmodel geladen: 12 activiteiten en 19 relaties.');
    } else if (a === 'openen') {
      $('#bestandkiezer').click();
    } else if (a === 'opslaan') {
      opslaanExcel();
    }
  });
  /* ---------- opslaan en openen ---------- */
  function download(naam, data, type) {
    const blob = new Blob([data], { type }), link = document.createElement('a');
    link.href = URL.createObjectURL(blob); link.download = naam;
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1500);
  }
  /* Bestandsnaam: "DSM <projectnaam> v<projectversie> <datum van die versie>", bijv. DSM Inzetplanning v1.0 2026-11-27.xlsx */
  const bestandsnaam = ext => {
    const p = m.project || {}, schoon = t => String(t || '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '').replace(/\s+/g, ' ').trim();
    const delen = ['DSM', schoon(m.naam) || 'model'];
    if (schoon(p.versie)) delen.push('v' + schoon(p.versie).replace(/^v/i, ''));
    if (p.datum) delen.push(p.datum);
    return delen.join(' ') + ext;
  };
  function opslaanExcel() {
    if (!m.activiteiten.length) { toonFouten([{ bron: 'Opslaan', melding: 'Er zijn nog geen activiteiten om op te slaan.', herstel: 'Voeg eerst activiteiten toe.' }]); return; }
    const naam = bestandsnaam('.xlsx');
    download(naam, DSM.xlsx.maak(DSM.excelio.werkbestandBladen(m)), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    toonOk('Werkbestand opgeslagen als ' + naam + ': invoer en uitvoer van de analyse in één Excel-bestand. Je kunt het later weer openen met "Openen…".');
  }
  function opslaanJson() {
    const naam = bestandsnaam('.json');
    download(naam, JSON.stringify(m, null, 2), 'application/json');
    toonOk('Reservekopie opgeslagen als ' + naam + ' (invoerversie ' + m.invoerversie + ').');
  }
  $('#bestandkiezer').addEventListener('change', e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    if (/\.xlsx$/i.test(f.name)) {
      const lx = new FileReader();
      lx.onload = async () => {
        let res;
        try { res = await DSM.excelio.leesWerkbestand(lx.result, f.name); }
        catch (err) { toonFouten([{ bron: f.name, melding: 'Het Excel-bestand kon niet worden gelezen (' + err.message + ').', herstel: 'Open een werkbestand dat met "Opslaan" uit de DSM is gemaakt.' }]); return; }
        if (!res.model) { toonFouten(res.fouten, 'Werkbestand niet geopend'); return; }
        if (heeftInhoud() && !confirm('Het huidige model vervangen door "' + f.name + '"?')) return;
        laadModel(res.model, 'Werkbestand geopend: ' + f.name + ' (' + res.model.activiteiten.length + ' activiteiten, ' + res.model.relaties.length + ' relaties). Voer de analyse opnieuw uit.');
        if (res.fouten.length) toonFouten(res.fouten, res.fouten.length + ' regel(s) niet overgenomen');
      };
      lx.readAsArrayBuffer(f);
      return;
    }
    const lezer = new FileReader();
    lezer.onload = () => {
      let data;
      try { data = JSON.parse(lezer.result); }
      catch (err) { toonFouten([{ bron: f.name, melding: 'Het bestand is geen geldige JSON (' + err.message + ').', herstel: 'Open een bestand dat met "Opslaan" is gemaakt, of herstel de opmaak.' }]); return; }
      const fouten = M.valideer(data).map(x => Object.assign(x, { bron: x.bron.replace('Modelbestand', f.name) }));
      if (fouten.length) { toonFouten(fouten, 'Model niet geopend'); return; }
      if (heeftInhoud() && !confirm('Het huidige model vervangen door "' + f.name + '"?')) return;
      laadModel(M.normaliseer(data), 'Model geopend: ' + f.name);
    };
    lezer.readAsText(f);
  });

  /* ---------- analyse uitvoeren ---------- */
  $('#knop-analyse').addEventListener('click', voerAnalyseUit);
  function voerAnalyseUit() {
    if (!m.activiteiten.length) { toonFouten([{ bron: 'Activiteiten', melding: 'Er zijn nog geen activiteiten.', herstel: 'Voeg activiteiten toe op het tabblad Activiteiten.' }]); return; }
    const knop = $('#knop-analyse'); knop.disabled = true; knop.textContent = 'Bezig…';
    setTimeout(() => {
      m.analyse = AN.analyseer(m);
      SC.berekenAlle(m);
      knop.disabled = false; knop.textContent = 'Analyse uitvoeren';
      bewaar(); if (ui.tab !== 'scenarios') { ui.tab = 'analyse'; ui.weergave = 'voorgesteld'; ui.analyseSel = null; } render();
      toonOk('Analyse uitgevoerd in ' + m.analyse.rekentijdMs + ' ms op invoerversie ' + m.analyse.invoerversie + '.' + (m.scenarios.length ? ' Ook ' + m.scenarios.length + ' scenario(\'s) opnieuw berekend.' : ''));
    }, 20);
  }

  /* ================= ACTIVITEITEN ================= */
  function renderActiviteiten() {
    const rel = m.relaties;
    const rijen = m.activiteiten.map((a, i) => {
      const inn = rel.filter(r => r.naar === a.id).map(r => r.van).join(' ') || '—';
      const uit = rel.filter(r => r.van === a.id).map(r => r.naar).join(' ') || '—';
      return '<tr data-id="' + a.id + '" data-zoek="' + esc((a.id + ' ' + a.naam + ' ' + a.eigenaar).toLowerCase()) + '">' +
        '<td class="num klein">' + (i + 1) + '</td><td class="mono greep" data-greep="' + a.id + '" tabindex="0" title="Sleep om ' + a.id + ' te verplaatsen. Met het toetsenbord: Alt + pijl omhoog of omlaag." aria-label="' + a.id + ' verplaatsen: sleep, of Alt + pijl omhoog of omlaag"><span class="greep-icoon" aria-hidden="true">⠿</span><b>' + a.id + '</b></td>' +
        '<td><label class="verborgen" for="n-' + a.id + '">Naam ' + a.id + '</label><input id="n-' + a.id + '" data-veld="naam" data-id="' + a.id + '" value="' + esc(a.naam) + '"></td>' +
        '<td><label class="verborgen" for="e-' + a.id + '">Verantwoordelijke ' + a.id + '</label><input id="e-' + a.id + '" data-veld="eigenaar" data-id="' + a.id + '" value="' + esc(a.eigenaar) + '" placeholder="—"></td>' +
        '<td class="mono klein">' + inn + '</td><td class="mono klein">' + uit + '</td>' +
        '<td class="rechts"><button class="knop klein-k gevaar" data-act="weg" data-id="' + a.id + '" aria-label="' + a.id + ' verwijderen" title="' + a.id + ' verwijderen">✕</button></td></tr>';
    }).join('');
    inhoud.innerHTML =
      '<section class="kolom smal">' + projectPaneel() +
        '<div class="paneel"><h2>Snel toevoegen of plakken</h2>' +
        '<p class="uitleg">Eén activiteit per regel: alleen een naam, of <span class="mono">naam ⇥ verantwoordelijke</span>. Plakken uit Excel werkt direct (tab of puntkomma). Nieuwe ID\'s worden automatisch uitgegeven en nooit hergebruikt.</p>' +
        '<label class="veld">Regels<textarea id="plak" rows="8" class="mono" placeholder="Klanteisen vastleggen&#9;Productmanager&#10;Conceptontwerp&#9;Ontwerp"></textarea></label>' +
        '<div class="rij"><button class="knop primair" id="plak-knop">Controleren en toevoegen</button><button class="knop" id="plak-wis">Wissen</button></div></div>' +
        '<div class="paneel"><p class="klein"><b>Volgorde</b> in deze lijst is de oorspronkelijke procesvolgorde; de analyse vergelijkt daarmee. <b>Verplaatsen:</b> pak een activiteit bij de ID (⠿) en sleep hem naar de nieuwe plek, of gebruik Alt + ↑ / ↓ op de ID. <b>Verwijderen</b> toont eerst welke relaties vervallen; de ID blijft gereserveerd.</p>' +
        (m.activiteiten.length ? '' : '<p class="klein">Nog leeg? Kies <b>Voorbeeld</b> rechtsboven om met een voorbeeldmodel te beginnen.</p>') + '</div>' +
      '</section>' +
      '<section class="paneel breed"><div class="rij tussen"><div><h2>Activiteiten</h2><span class="klein">' + m.activiteiten.length + ' activiteiten</span></div>' +
        '<label class="rij klein">Zoeken <input id="zoek" type="search" placeholder="ID, naam of verantwoordelijke"></label></div>' +
        '<div class="tabelkader"><table class="lijst"><thead><tr><th class="num">Volg.</th><th>ID</th><th>Activiteit</th><th>Verantwoordelijke</th><th>Ontvangt van</th><th>Levert aan</th><th class="rechts">Verwijderen</th></tr></thead>' +
        '<tbody id="act-rijen">' + rijen + '</tbody><tfoot><tr><td></td><td class="mono klein">' + M.maakId(m.volgendeNummer) + '</td><td colspan="5"><label class="verborgen" for="snel">Nieuwe activiteit</label><input id="snel" placeholder="Typ een naam en druk Enter"></td></tr></tfoot></table></div>' +
      '</section>';
  }

  /* Projectgegevens: naam, versie, datum, status, eigenaar en omschrijving (v0.9.3). */
  function projectPaneel() {
    const p = m.project || {};
    return '<div class="paneel projectpaneel" id="projectpaneel"><div class="rij tussen"><h2>Project</h2><span class="projectpil st-' + (p.status || 'Concept').toLowerCase() + '">' + esc(p.status || 'Concept') + '</span></div>' +
      '<label class="veld">Projectnaam<input data-proj="naam" value="' + esc(m.naam) + '"></label>' +
      '<div class="raster2"><label class="veld">Versie<input data-proj="versie" value="' + esc(p.versie || '') + '" placeholder="bijv. 1.0"></label><label class="veld">Datum van deze versie<input type="date" data-proj="datum" value="' + esc(p.datum || '') + '"></label></div>' +
      '<div class="raster2"><label class="veld">Status<select data-proj="status">' + M.PROJECTSTATUS.map(x => '<option' + (p.status === x ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></label><label class="veld">Eigenaar van het bestand<input data-proj="eigenaar" value="' + esc(p.eigenaar || '') + '" placeholder="naam"></label></div>' +
      '<label class="veld">Waar gaat dit project over?<textarea rows="3" data-proj="omschrijving" placeholder="Korte omschrijving: doel, afbakening, betrokkenen">' + esc(p.omschrijving || '') + '</textarea></label>' +
      '<p class="klein">Staat de status op <b>Definitief</b> en wijzig je daarna iets aan het model, dan wordt de status automatisch <b>Gewijzigd</b>. Deze gegevens staan in de kop, op elke afdruk en in het werkbestand.</p></div>';
  }
  inhoud.addEventListener('change', e => {
    const el = e.target.closest('[data-proj]'); if (!el) return;
    if (el.dataset.proj === 'naam') m.naam = el.value.trim() || 'Naamloos model';
    else M.zetProject(m, el.dataset.proj, el.value);
    if (el.dataset.proj === 'naam') { m.invoerversie++; if (m.project.status === 'Definitief') m.project.definitiefOp = m.invoerversie; }
    na();
    const pp = $('#projectpaneel'); if (pp && el.dataset.proj === 'status') pp.outerHTML = projectPaneel();
  });
  $('#knop-project').addEventListener('click', () => { naarTab('activiteiten'); const pp = $('#projectpaneel'); if (pp) { pp.scrollIntoView({ block: 'start' }); const i = pp.querySelector('[data-proj="versie"]'); if (i) i.focus(); } });

  /* Slepen aan de ID (muis en touch) en Alt + pijl (toetsenbord). */
  let sleep = null;
  function zichtbareRijen() { return [...document.querySelectorAll('#act-rijen tr')].filter(tr => tr.style.display !== 'none'); }
  function wisDropLijn() { document.querySelectorAll('#act-rijen .drop-boven, #act-rijen .drop-onder').forEach(x => x.classList.remove('drop-boven', 'drop-onder')); }
  inhoud.addEventListener('pointerdown', e => {
    const g = e.target.closest('[data-greep]'); if (!g || ui.tab !== 'activiteiten' || e.button > 0) return;
    e.preventDefault();
    const tr = g.closest('tr');
    sleep = { id: g.dataset.greep, tr, startY: e.clientY, bezig: false, doel: null };
    g.setPointerCapture(e.pointerId);
  });
  inhoud.addEventListener('pointermove', e => {
    if (!sleep) return;
    if (!sleep.bezig && Math.abs(e.clientY - sleep.startY) < 4) return;
    sleep.bezig = true; sleep.tr.classList.add('sleept'); document.body.classList.add('bezig-slepen');
    const rijen = zichtbareRijen(); wisDropLijn();
    let doelTr = null, onder = false;
    for (const tr of rijen) { const r = tr.getBoundingClientRect(); if (e.clientY < r.top + r.height / 2) { doelTr = tr; break; } }
    if (!doelTr) { doelTr = rijen[rijen.length - 1]; onder = true; }
    if (doelTr) doelTr.classList.add(onder ? 'drop-onder' : 'drop-boven');
    sleep.doel = doelTr ? { id: doelTr.dataset.id, onder } : null;
    if (e.clientY < 60) window.scrollBy(0, -12); else if (e.clientY > window.innerHeight - 60) window.scrollBy(0, 12);
  });
  function stopSlepen(uitvoeren) {
    if (!sleep) return;
    const s = sleep; sleep = null; wisDropLijn(); s.tr.classList.remove('sleept'); document.body.classList.remove('bezig-slepen');
    if (!uitvoeren || !s.bezig || !s.doel) return;
    const lijst = m.activiteiten, van = lijst.findIndex(a => a.id === s.id);
    let naar = lijst.findIndex(a => a.id === s.doel.id) + (s.doel.onder ? 1 : 0);
    if (naar > van) naar--;
    if (M.verplaatsNaar(m, s.id, naar)) {
      na(); renderActiviteiten();
      const rij = inhoud.querySelector('#act-rijen tr[data-id="' + s.id + '"]'); if (rij) { rij.classList.add('net-verplaatst'); rij.querySelector('[data-greep]').focus({ preventScroll: true }); }
      toonOk(s.id + ' ' + naam(s.id) + ' verplaatst naar plaats ' + (naar + 1) + '.');
    }
  }
  inhoud.addEventListener('pointerup', () => stopSlepen(true));
  inhoud.addEventListener('pointercancel', () => stopSlepen(false));
  document.addEventListener('keydown', e => { if (sleep && e.key === 'Escape') stopSlepen(false); });
  inhoud.addEventListener('keydown', e => {
    const g = e.target.closest && e.target.closest('[data-greep]'); if (!g || !e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    e.preventDefault();
    const id = g.dataset.greep, i = m.activiteiten.findIndex(a => a.id === id);
    if (M.verplaatsNaar(m, id, i + (e.key === 'ArrowUp' ? -1 : 1))) { na(); renderActiviteiten(); const ng = inhoud.querySelector('[data-greep="' + id + '"]'); if (ng) ng.focus(); }
  });

  function verwerkPlak(tekst) {
    const res = M.plakActiviteiten(m, tekst);
    na();
    renderActiviteiten();
    if (res.fouten.length) toonFouten(res.fouten, res.toegevoegd.length + ' toegevoegd, ' + res.fouten.length + ' regel(s) niet toegevoegd');
    else if (res.toegevoegd.length) toonOk(res.toegevoegd.length + ' activiteit(en) toegevoegd: ' + res.toegevoegd.join(', ') + '.');
    return res;
  }

  inhoud.addEventListener('click', e => {
    if (ui.tab === 'activiteiten') {
      if (e.target.id === 'plak-knop') { const tekst = $('#plak').value; const res = verwerkPlak(tekst); const regels = tekst.split(/\r?\n/); $('#plak').value = res.fouten.map(f => regels[f.regel]).join('\n'); return; }
      if (e.target.id === 'plak-wis') { $('#plak').value = ''; return; }
      const b = e.target.closest('[data-act]'); if (!b) return;
      const id = b.dataset.id;
      if (b.dataset.act === 'weg') {
        const rel = M.relatiesVan(m, id);
        const tekst = 'Activiteit ' + id + ' "' + naam(id) + '" verwijderen?' + (rel.length ? '\n\nDeze ' + rel.length + ' relatie(s) vervallen ook:\n' + rel.map(r => r.van + ' → ' + r.naar).join('\n') : '') + '\n\nDe ID ' + id + ' wordt niet opnieuw uitgegeven.';
        if (!confirm(tekst)) return;
        M.verwijderActiviteit(m, id); if (ui.sel && (ui.sel.van === id || ui.sel.naar === id)) ui.sel = null;
        na(); renderActiviteiten(); toonOk('Activiteit ' + id + ' verwijderd' + (rel.length ? ' met ' + rel.length + ' relatie(s)' : '') + '.');
      }
    }
  });
  inhoud.addEventListener('change', e => {
    const t = e.target;
    if (ui.tab === 'activiteiten' && t.dataset.veld) {
      const fout = M.wijzigActiviteit(m, t.dataset.id, t.dataset.veld, t.value);
      if (fout) { toonFouten([fout]); t.value = act(t.dataset.id).naam; return; }
      na();
    }
  });
  inhoud.addEventListener('keydown', e => {
    if (ui.tab === 'activiteiten' && e.target.id === 'snel' && e.key === 'Enter') {
      e.preventDefault();
      const v = e.target.value.trim(); if (!v) return;
      verwerkPlak(v); const s = $('#snel'); if (s) s.focus();
    }
  });
  inhoud.addEventListener('input', e => {
    if (ui.tab === 'activiteiten' && e.target.id === 'zoek') {
      const q = e.target.value.trim().toLowerCase();
      document.querySelectorAll('#act-rijen tr').forEach(tr => { tr.style.display = !q || tr.dataset.zoek.includes(q) ? '' : 'none'; });
    }
  });

  /* ================= MATRIX (gedeeld) ================= */
  /* Bouwt een DSM-tabel. Rij = ontvanger, kolom = leverancier.
     Rijen en kolommen krijgen een volgnummer (1, 2, 3 …) in de getoonde volgorde. */
  function bouwMatrix(volgorde, opties) {
    const kaart = relKaart(), o = opties || {};
    const blokVan = o.blokVan || {}, grootBlok = o.grootBlok || {};
    const vijf = k => (k % 5 === 4 && k < volgorde.length - 1);
    /* Kader om iteratieblokken die in deze volgorde aaneengesloten staan: als rand van de vakjes zelf,
       zodat het ook bij een paginabreuk in de afdruk op de juiste plek blijft (v0.9.1). */
    const bereik = {};
    volgorde.forEach((id, k) => { const b = blokVan[id]; if (b && grootBlok[b]) { const x = bereik[b] || (bereik[b] = { van: k, tot: k, n: 0 }); x.van = Math.min(x.van, k); x.tot = Math.max(x.tot, k); x.n++; } });
    const kaderKlas = (i, j, b) => {
      const x = b && bereik[b]; if (!x || x.tot - x.van + 1 !== x.n || i < x.van || i > x.tot || j < x.van || j > x.tot) return '';
      return ' bk' + (i === x.van ? ' bk-t' : '') + (i === x.tot ? ' bk-b' : '') + (j === x.van ? ' bk-l' : '') + (j === x.tot ? ' bk-r' : '');
    };
    let h = '<table class="dsm' + (o.blokKolom ? ' met-blok' : '') + '"><thead><tr>' +
      (o.blokKolom ? '<th class="blokkop">Blok</th>' : '') +
      '<th class="hoek">ontvanger ↓ · leverancier →</th>' +
      volgorde.map((id, j) => '<th scope="col" data-j="' + j + '" class="' + (vijf(j) ? 'vijf-k' : '') + '" title="' + esc((j + 1) + ' · ' + id + ' ' + naam(id)) + '">' + (j + 1) + '</th>').join('') + '</tr></thead><tbody>';
    volgorde.forEach((r, i) => {
      const rb = blokVan[r], rGroot = rb && grootBlok[rb];
      h += '<tr' + (vijf(i) ? ' class="vijf-r"' : '') + '>';
      if (o.blokKolom) h += '<th class="blokcel' + (rGroot ? ' blok' : '') + '">' + (rb || '') + '</th>';
      h += '<th scope="row" class="naamcel' + (rGroot ? ' blok' : '') + '" data-i="' + i + '" title="' + esc((i + 1) + ' · ' + r + ' ' + naam(r) + (act(r) && act(r).eigenaar ? ' · ' + act(r).eigenaar : '')) + '"><span class="nr">' + (i + 1) + '</span><span class="id">' + r + '</span>' + esc(naam(r)) + '</th>';
      volgorde.forEach((c, j) => {
        let klas = '', txt = '', titel = '';
        if (r === c) {
          klas = 'diag'; txt = String(i + 1); titel = (i + 1) + ' · ' + r + ' ' + naam(r);
        } else {
          const rel = kaart[relSleutel(c, r)];
          const tearK = o.tears && o.tears[relSleutel(c, r)];
          if (rel && tearK) {
            klas = 'tear t-' + rel.soort + (tearK === 'open' ? ' tear-open' : ''); txt = '✂';
            titel = 'Tear: ' + r + ' begint vóór ' + c + ' klaar is (' + SOORTEN[rel.soort].kort + ')' + (tearK === 'open' ? ' — B-tear niet afgestemd' : '') + '. In dit scenario telt de relatie niet mee.';
          } else if (rel) {
            klas = 's-' + rel.soort + (rel.label ? ' met-label' : ''); txt = celInhoud(rel);
            if (o.markeerTerug && j > i) klas += ' fb';
            if (o.kenmerkStip && heeftKenmerk(rel)) klas += ' kenm';
            titel = r + ' heeft informatie nodig van ' + c + ' (' + SOORTEN[rel.soort].kort + labelTitel(rel) + ')' + (rel.info ? ': ' + rel.info : '');
            if (rel.label) klas += ' lb-' + rel.label;
          } else if (rGroot && blokVan[c] === rb) klas = 'blok';
          else if (o.markeerTerug && j > i) klas = 'boven';
        }
        if (rGroot && blokVan[c] === rb) klas += kaderKlas(i, j, rb);
        if (vijf(j)) klas += ' vijf-k';
        h += '<td data-i="' + i + '" data-j="' + j + '" class="' + klas.trim() + '"' + (titel ? ' title="' + esc(titel) + '"' : '') + '>' + txt + '</td>';
      });
      h += '</tr>';
    });
    return h + '</tbody></table>';
  }

  function celEl(tabel, i, j) { return tabel.querySelector('td[data-i="' + i + '"][data-j="' + j + '"]'); }
  function rijKop(tabel, i) { return tabel.querySelector('tbody th.naamcel[data-i="' + i + '"]'); }
  function kolomKop(tabel, j) { return tabel.querySelector('thead th[data-j="' + j + '"]'); }

  /* Licht de kolomkop, de rij van de ontvanger én de rij van de leverancier op,
     zodat je bij een kolomnummer meteen de naam van de activiteit ziet. */
  function zetKoppen(tabel, i, j, klas) {
    const rol = klas === 'gekozen-kop';
    tabel.querySelectorAll('.' + klas).forEach(x => { x.classList.remove(klas); if (rol) x.classList.remove('lev', 'ontv'); });
    if (i == null) return;
    const kol = kolomKop(tabel, j); if (kol) kol.classList.add(klas);
    const ro = rijKop(tabel, i); if (ro) { ro.classList.add(klas); if (rol && i !== j) ro.classList.add('ontv'); }
    const rl = rijKop(tabel, j); if (rl && i !== j) { rl.classList.add(klas); if (rol) rl.classList.add('lev'); }
  }
  function markeerSelectie(tabel, i, j) {
    if (!tabel) return;
    tabel.querySelectorAll('td.gekozen').forEach(x => x.classList.remove('gekozen'));
    zetKoppen(tabel, i, j, 'gekozen-kop');
    if (i == null) return;
    const td = celEl(tabel, i, j); if (td) { td.classList.add('gekozen'); td.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  }
  function markeerWijzen(tabel, i, j) {
    tabel.querySelectorAll('td.aangewezen').forEach(x => x.classList.remove('aangewezen'));
    zetKoppen(tabel, i, j, 'wijs-kop');
    if (i == null) return;
    const td = celEl(tabel, i, j); if (td && !td.classList.contains('gekozen')) td.classList.add('aangewezen');
  }

  /* Punt 7: celgrootte groeit mee met de beschikbare ruimte (tussen 22 en 40 px). */
  /* Celgrootte (v0.9.1): de matrix gebruikt de beschikbare breedte én hoogte van het venster.
     Vakjes tussen 22 en 40 px; pas als de matrix bij 22 px niet past, verschijnt een scrollbalk. */
  function pasCelAan(kader) {
    const tabel = kader && kader.querySelector('table.dsm'); if (!tabel) return;
    const n = tabel.tHead.rows[0].querySelectorAll('th[data-j]').length; if (!n) return;
    let labels = 0; tabel.tHead.rows[0].querySelectorAll('th:not([data-j])').forEach(th => { labels += th.offsetWidth; });
    const menu = document.querySelector('.vast-menu'), menuH = menu ? menu.offsetHeight : 0;
    const maxH = Math.max(320, window.innerHeight - menuH - 24);
    kader.style.maxHeight = maxH + 'px';
    const kopH = tabel.tHead.rows[0].offsetHeight || 30;
    const opBreedte = Math.floor((kader.clientWidth - labels - 2) / n);
    const opHoogte = Math.floor((maxH - kopH - 16) / n);
    const cel = Math.max(22, Math.min(40, opBreedte, opHoogte));
    tabel.style.setProperty('--cel', cel + 'px');
    tabel.style.setProperty('--celtekst', (cel >= 34 ? 13 : cel >= 28 ? 12 : 11) + 'px');
  }
  /* Punt 1: kader om elk iteratieblok dat in de getoonde volgorde aaneengesloten staat. */
  function tekenBlokkaders(kader, volg, blokken) {
    kader.querySelectorAll('.blokkader').forEach(x => x.remove());
    return; // vanaf v0.9.1 tekent bouwMatrix het kader als rand van de vakjes (klassen bk-*)
    const tabel = kader.querySelector('table.dsm'); if (!tabel || !blokken) return;
    blokken.filter(b => b.leden.length > 1).forEach(b => {
      const pos = b.leden.map(id => volg.indexOf(id)).filter(x => x >= 0).sort((x, y) => x - y);
      if (!pos.length || pos[pos.length - 1] - pos[0] !== pos.length - 1) return; // niet aaneengesloten: alleen tint
      const a = celEl(tabel, pos[0], pos[0]), z = celEl(tabel, pos[pos.length - 1], pos[pos.length - 1]); if (!a || !z) return;
      const d = document.createElement('div'); d.className = 'blokkader'; d.title = b.id + ' · iteratieblok';
      const x0 = tabel.offsetLeft + a.offsetLeft, y0 = tabel.offsetTop + a.offsetTop;
      d.style.left = (x0 - 1) + 'px'; d.style.top = (y0 - 1) + 'px';
      d.style.width = (z.offsetLeft + z.offsetWidth - a.offsetLeft + 2) + 'px';
      d.style.height = (z.offsetTop + z.offsetHeight - a.offsetTop + 2) + 'px';
      kader.appendChild(d);
    });
  }
  let naRender = null;
  function richtMatrixIn(kader, volg, blokken) {
    if (!kader) return;
    pasCelAan(kader); tekenBlokkaders(kader, volg, blokken);
    naRender = () => { pasCelAan(kader); tekenBlokkaders(kader, volg, blokken); };
  }
  let rsz = null;
  window.addEventListener('resize', () => { clearTimeout(rsz); rsz = setTimeout(() => { if (naRender && document.body.contains(document.querySelector('.matrixkader'))) naRender(); }, 80); });

  /* Aanwijzen met de muis (beide matrixen). */
  inhoud.addEventListener('mouseover', e => {
    const td = e.target.closest('.matrixkader td'); if (!td) return;
    markeerWijzen(td.closest('table'), +td.dataset.i, +td.dataset.j);
  });
  inhoud.addEventListener('mouseout', e => {
    const kader = e.target.closest('.matrixkader'); if (!kader) return;
    if (!e.relatedTarget || !kader.contains(e.relatedTarget) || !e.relatedTarget.closest('td')) { const t = kader.querySelector('table'); if (t) markeerWijzen(t, null); }
  });

  /* ================= RELATIES ================= */
  function relVolgorde() { return m.activiteiten.map(a => a.id); }

  function renderRelaties() {
    if (!m.activiteiten.length) { inhoud.innerHTML = '<section class="paneel breed leeg-staat">Voeg eerst activiteiten toe op het tabblad <b>Activiteiten</b>.</section>'; return; }
    const zonderInfo = m.relaties.filter(r => !r.info).length;
    inhoud.innerHTML =
      '<section class="paneel breed"><div class="rij tussen"><div><h2>Relaties vastleggen in de matrix</h2>' +
      '<p class="uitleg">Klik in de rij van de <b>ontvanger</b> op de kolom van de <b>leverancier</b>. Lege cel = geen relatie.</p></div></div>' +
      legenda(false) +
      '<div class="matrixkader" id="mk" tabindex="0" aria-label="Relatiematrix. Pijltjes verplaatsen, I H B A kiest soort, Delete wist, Enter gaat naar de volgende cel.">' + bouwMatrix(relVolgorde(), { kenmerkStip: true }) + '</div>' +
      '<p class="klein">Toetsenbord (klik eerst in de matrix): pijltjes = cel verplaatsen · I / H / B / V = soort · Delete of 0 = geen relatie' + (m.labels.length ? ' · 1–' + m.labels.length + ' = label, − = geen label' : '') + ' · Enter = volgende cel in de rij</p></section>' +
      '<aside class="kolom smal"><div class="paneel" id="relpaneel"></div><div class="paneel keuzepaneel" id="keuzepaneel" hidden></div>' + labelBeheer() + '<div class="paneel uitlegpaneel" id="uitlegpaneel" aria-live="polite">' + uitlegStandaard() + '</div>' +
      '<div class="paneel"><div class="rij tussen"><span>Relaties</span><b id="tel-rel">' + m.relaties.length + '</b></div><div class="rij tussen"><span>Zonder informatie-omschrijving</span><b id="tel-info">' + zonderInfo + '</b></div>' +
      '<p class="klein">De DSM analyse rekent met precies deze gegevens.</p></div></aside>';
    if (ui.sel && (!act(ui.sel.van) || !act(ui.sel.naar))) ui.sel = null;
    if (ui.sel) { const v = relVolgorde(); markeerSelectie($('#mk table'), v.indexOf(ui.sel.naar), v.indexOf(ui.sel.van)); }
    richtMatrixIn($('#mk'), relVolgorde(), null);
    renderRelPaneel();
  }

  /* Chip voor een relatiesoort; Informatie is een blauw vakje zonder letter. */
  const letter = k => (k === 'I' ? '' : k === 'V' ? '◆' : k);
  const K = DSM.keuze;
  /* Inhoud van een relatievakje: soortteken (blauw = geen teken) en (v0.9) het label, altijd klein in de hoek. */
  function celInhoud(rel) {
    const l = rel.label ? M.vindLabel(m, rel.label) : null;
    return letter(rel.soort) + (l ? '<span class="lbl-hoek" style="background:#' + l.kleur + '">' + l.letter + '</span>' : '');
  }
  const labelTitel = rel => { const l = rel.label ? M.vindLabel(m, rel.label) : null; return l ? ' · ' + l.naam + (l.wijzigbaar ? ' (kan nog wijzigen)' : ' (ligt vast)') : ''; };
  const chipSoort = (k, stijl) => '<span class="chip ' + k + '"' + (stijl ? ' style="' + stijl + '"' : '') + ' aria-label="' + (SOORTEN[k] ? SOORTEN[k].kort : k) + '">' + letter(k) + '</span>';

  /* ---------- uitleg bij de relatiesoorten (en de overige legenda-items) ---------- */
  const UITLEG = {
    I: { wat: 'Hier zit een afhankelijkheid: de ontvanger heeft gegevens of een resultaat van de leverancier nodig. In de matrix is dit een blauw vakje zonder letter. Staat het onder de diagonaal, dan is de informatie er op tijd. Staat het boven de diagonaal, dan begint de ontvanger zonder die informatie en is er kans op rework (herstelwerk).',
         analyse: 'Boven de diagonaal is dit een terugkoppeling. De optimalisatie maakt het aantal en de lengte daarvan zo klein mogelijk. Een tear mag; leg de aanname en het controlemoment goed vast.' },
    H: { wat: 'De ontvanger kan pas beginnen als de leverancier klaar is. Er is geen omweg: het is een fysieke, technische of formele voorwaarde. Voorbeeld: een prototype testen kan pas als het gebouwd is.',
         analyse: 'Hoogste prioriteit: de leverancier komt altijd eerst. Een kring van alleen harde voorwaarden kan niet en wordt gemeld als tegenspraak. Een tear is niet toegestaan.' },
    B: { wat: 'De leverancier legt grenzen of eisen vast die het werk van de ontvanger beschermen, bijvoorbeeld veiligheids-, kwaliteits- of normeisen. De ontvanger kan werken, maar moet binnen die grenzen blijven. Verandert de leverancier iets, dan controleert de ontvanger of zijn resultaat nog klopt.',
         analyse: 'Telt in de berekening als een gewone afhankelijkheid, net als Informatie (blauw). Een tear mag pas na afstemming met wie de grenzen stelt.' },
    T: { titel: 'Terugkoppeling', chip: '<span class="chip fbm"></span>',
         wat: 'Een relatie boven de diagonaal: de ontvanger staat vóór de leverancier in de volgorde. De ontvanger moet dus beginnen zonder de informatie, en kan later moeten herstellen.',
         analyse: 'De optimalisatie probeert zo min mogelijk en zo kort mogelijke terugkoppelingen over te houden.' },
    K: { titel: 'Iteratieblok', chip: '<span class="chip blokm"></span>',
         wat: 'Een groep activiteiten die via een kring van relaties van elkaar afhangen. Geen van hen kan helemaal eerst. Het kader in de matrix laat zien waar het blok staat.',
         analyse: 'Gevonden met het algoritme van Tarjan. Binnen het blok wordt de beste volgorde gezocht. Het is geen advies om de activiteiten samen te voegen.' },
    V: { wat: 'Een keuze: de ontvanger wordt alleen uitgevoerd als de leverancier voor deze optie kiest. Alle ◆-relaties vanuit dezelfde activiteit vormen samen één keuzepunt; precies één optie wordt uitgevoerd. Welke activiteiten verder bij een optie horen en waar de opties weer samenkomen, leidt de DSM af uit de relaties.',
         analyse: 'In de basis tellen alle opties mee, als gewone afhankelijkheid. Per optie doorrekenen doe je in Scenario\'s & tears. Bij Parallelle mogelijkheden staan opties als alternatief, niet als parallel.' },
    X: { titel: 'Tear', chip: '<span class="chip tearm">✂</span>',
         wat: 'Een terugkoppeling die in dit scenario bewust is doorbroken: de ontvanger begint met een vastgelegde aanname, die op het controlemoment wordt gecontroleerd. De oorspronkelijke relatie blijft in het basismodel staan. Een oranje ✂ is een B-tear die nog niet is afgestemd.',
         analyse: 'Telt in dit scenario niet mee voor de iteratieblokken en de volgorde. Informatie (blauw): tear mag, met kans op rework. B: eerst afstemmen. H: niet toegestaan.' },
    M: { titel: 'Aanvullende kenmerken', chip: '<span class="chip" style="border:1px solid #C9C9C4;position:relative"><span style="position:absolute;right:1px;top:1px;width:5px;height:5px;border-radius:50%;background:#1F2328"></span></span>',
         wat: 'Bij deze relatie zijn zekerheid, frequentie of bron ingevuld.', analyse: 'Deze kenmerken tellen niet mee in de optimalisatie; ze zijn voor de controleerbaarheid.' }
  };
  const VERGELIJK_KOP = 'Moet de ontvanger beginnen vóór de leverancier klaar is (terugkoppeling)?';
  const VERGELIJK = { I: 'Kan, met kans op rework', H: 'Nee, pas als de leverancier klaar is', B: 'Ja, binnen de grenzen van de leverancier', V: 'Nee: eerst valt het besluit, daarna wordt alleen de gekozen optie uitgevoerd' };
  function vergelijkTabel(actief) {
    return '<table class="vergelijk"><thead><tr><th colspan="2">' + VERGELIJK_KOP + '</th></tr></thead><tbody>' +
      Object.keys(SOORTEN).map(k => '<tr' + (k === actief ? ' class="actief"' : '') + '><td>' + chipSoort(k) + SOORTEN[k].kort + '</td><td>' + VERGELIJK[k] + '</td></tr>').join('') + '</tbody></table>';
  }
  function bouwUitleg(k) {
    if (k && k.indexOf('L:') === 0) {
      const l = M.vindLabel(m, k.slice(2)); if (!l) return '';
      const n = m.relaties.filter(r => r.label === l.letter).length;
      return '<h3 class="uitlegkop"><span class="chip lblchip" style="background:#' + l.kleur + '">' + l.letter + '</span>' + esc(l.naam) + '</h3><p class="uitleg">Label uit de lijst <b>' + esc(m.labelLijstNaam || 'Labels') + '</b>. ' + (l.wijzigbaar ? 'Deze informatie <b>kan nog wijzigen</b>: staat de relatie boven de diagonaal, dan is er kans op rework.' : 'Deze informatie <b>ligt vast</b>: ook boven de diagonaal is de kans op rework klein.') + '</p><p class="klein">' + n + ' relatie(s) met dit label. Klik op het label in de legenda om ze te laten oplichten. Labels veranderen de optimalisatie niet.</p>';
    }
    const u = UITLEG[k]; if (!u) return '';
    const isSoort = !!SOORTEN[k];
    const kop = isSoort ? chipSoort(k) + SOORTEN[k].naam : u.chip + u.titel;
    return '<h3 class="uitlegkop">' + kop + '</h3><p class="uitleg">' + u.wat + '</p>' +
      '<p class="klein"><b>In de analyse:</b> ' + u.analyse + '</p>' + (u.hoe ? '<p class="klein"><b>Vastleggen:</b> ' + u.hoe + '</p>' : '') + (isSoort ? vergelijkTabel(k) : '');
  }
  function uitlegStandaard() {
    const gr = ui.sel && M.vindRelatie(m, ui.sel.van, ui.sel.naar);
    if (gr) return bouwUitleg(gr.soort);
    return '<h2>Uitleg relatiesoorten</h2><p class="klein">Wijs een soort aan in de legenda boven de matrix of bij <b>Geselecteerde cel</b> voor de volledige uitleg.</p>' + vergelijkTabel(null) +
''; 
  }
  function toonUitleg(k, bron) {
    if (ui.tab === 'relaties') {
      const p = $('#uitlegpaneel'); if (!p) return;
      p.innerHTML = k ? bouwUitleg(k) : uitlegStandaard();
      p.classList.toggle('actief', !!k);
    } else if (ui.tab === 'analyse' || ui.tab === 'scenarios') {
      const pop = $('#uitlegpop'); if (!pop) return;
      if (!k) { pop.hidden = true; return; }
      pop.innerHTML = bouwUitleg(k); pop.hidden = false;
      const kader = pop.parentElement, max = kader.clientWidth - pop.offsetWidth;
      pop.style.left = Math.max(0, Math.min(max, bron ? bron.offsetLeft : 0)) + 'px';
    }
  }
  inhoud.addEventListener('mouseover', e => {
    const b = e.target.closest('[data-uitleg], .soorten [data-soort]'); if (!b) return;
    const k = b.dataset.uitleg || b.dataset.soort; if (k) toonUitleg(k, b);
  });
  inhoud.addEventListener('mouseout', e => {
    const b = e.target.closest('[data-uitleg], .soorten [data-soort]'); if (!b) return;
    if (e.relatedTarget && b.contains(e.relatedTarget)) return;
    toonUitleg(null);
  });
  inhoud.addEventListener('focusin', e => { const b = e.target.closest('[data-uitleg], .soorten [data-soort]'); if (b && (b.dataset.uitleg || b.dataset.soort)) toonUitleg(b.dataset.uitleg || b.dataset.soort, b); });
  inhoud.addEventListener('focusout', e => { if (e.target.closest('[data-uitleg], .soorten [data-soort]')) toonUitleg(null); });

  function legenda(analyse) {
    const item = (k, chip, tekst) => '<span data-uitleg="' + k + '" tabindex="0">' + chip + tekst + '</span>';
    return '<div class="legendakader"><div class="legenda" aria-label="Legenda; wijs een item aan voor uitleg">' +
      Object.keys(SOORTEN).map(k => item(k, chipSoort(k), SOORTEN[k].kort)).join('') +
      (analyse ? item('T', UITLEG.T.chip, 'Terugkoppeling (boven diagonaal)') + item('K', UITLEG.K.chip, 'Iteratieblok') + (analyse === 'scenario' ? item('X', UITLEG.X.chip, 'Tear') : '')
               : item('M', UITLEG.M.chip, 'Aanvullende kenmerken ingevuld')) + legendaLabels() +
      '<span class="legenda-hint">ⓘ wijs aan voor uitleg' + (m.relaties.some(r => r.label) ? ' · klik een label om het te laten oplichten' : '') + '</span></div>' +
      (analyse ? '<div id="uitlegpop" class="uitlegpop" role="tooltip" hidden></div>' : '') + '</div>';
  }

  function renderRelPaneel() { renderRelPaneelBasis(); renderKeuzePaneel(); }
  /* Kengetal: terugkoppelingen op informatie die nog kan wijzigen (volgens het label). */
  function labelMaat(volg) {
    if (!m.relaties.some(r => r.label)) return '';
    const t = M.labelTelling(m, volg);
    return '<span class="maat" title="Terugkoppelingen waarvan het label aangeeft dat de informatie nog kan wijzigen: kans op rework.">Op wijzigbare informatie <b>' + t.wijzigbaarTerug + '</b></span>';
  }
  function labelVergelijkTabel(a) {
    if (!m.labels.length) return '';
    const o = M.labelTelling(m, a.oorspronkelijk), v = M.labelTelling(m, a.volgorde);
    const rij = (kop, x, y) => '<tr><td>' + kop + '</td><td class="num">' + x.relaties + '</td><td class="num">' + x.terug + '</td><td class="num"><b>' + y.terug + '</b></td></tr>';
    return '<h3>Terugkoppelingen per label <span class="klein" style="font-weight:400">(' + esc(m.labelLijstNaam || 'labels') + ')</span></h3><table class="lijst"><thead><tr><th>Label</th><th class="num">Relaties</th><th class="num">Terugk. oorspronkelijk</th><th class="num">Terugk. voorgesteld</th></tr></thead><tbody>' +
      m.labels.map(l => rij('<span class="chip lblchip" style="background:#' + l.kleur + '">' + l.letter + '</span> ' + esc(l.naam) + (l.wijzigbaar ? ' <span class="klein">· kan wijzigen</span>' : ' <span class="klein">· ligt vast</span>'), o.per[l.letter], v.per[l.letter])).join('') +
      rij('<span class="chip leeg">∅</span> Geen label', o.geen, v.geen) +
      '</tbody></table><p class="klein">Voorgestelde volgorde: <b>' + v.wijzigbaarTerug + '</b> terugkoppeling(en) op informatie die nog kan wijzigen (kans op rework) en ' + v.vastTerug + ' op informatie die vastligt. Labels veranderen de optimalisatie niet.</p>';
  }

  function kiesLabel(letter) {
    if (!ui.sel || ui.sel.van === ui.sel.naar) return;
    if (!M.vindRelatie(m, ui.sel.van, ui.sel.naar)) { toonFouten([{ bron: 'Label', melding: 'Deze cel heeft geen relatie.', herstel: 'Kies eerst een soort (I, H, B of V), daarna een label.' }]); return; }
    if (M.zetLabel(m, ui.sel.van, ui.sel.naar, letter)) { na(); vernieuwRelCel(); renderRelPaneel(); }
  }
  inhoud.addEventListener('click', e => { const b = e.target.closest('[data-label-kies]'); if (b && ui.tab === 'relaties') kiesLabel(b.dataset.labelKies); });

  /* Beheer van de labellijst van dit model (paneel op Relaties). */
  function labelBeheer() {
    const open = ui.labelsOpen;
    let h = '<div class="paneel" id="labelpaneel"><button class="uitklap" data-labels-open aria-expanded="' + !!open + '"><span><b>Labels</b> <span class="klein">' + esc(m.labelLijstNaam || '') + ' · ' + m.labels.map(l => l.letter).join(' ') + '</span></span><span aria-hidden="true">' + (open ? '▴' : '▾') + '</span></button>';
    if (open) {
      h += '<p class="klein">Per model een eigen lijst; elke relatie krijgt hooguit één label. Labels beschrijven de relatie en tellen mee in de kengetallen, maar veranderen de optimalisatie niet.</p>' +
        '<label class="veld">Naam van de lijst<input data-lbl-lijst value="' + esc(m.labelLijstNaam || '') + '"></label>' +
        '<table class="lijst labeltabel"><thead><tr><th>Letter</th><th>Betekenis</th><th title="Kan de informatie nog wijzigen?">Kan wijzigen</th><th>Kleur</th><th></th></tr></thead><tbody>' +
        m.labels.map((l, n) => '<tr><td><input class="lbl-letter" maxlength="1" data-lbl="' + l.letter + '" data-veld="letter" value="' + l.letter + '" aria-label="Letter"></td><td><input data-lbl="' + l.letter + '" data-veld="naam" value="' + esc(l.naam) + '" aria-label="Betekenis van ' + l.letter + '"></td>' +
          '<td style="text-align:center"><input type="checkbox" data-lbl="' + l.letter + '" data-veld="wijzigbaar"' + (l.wijzigbaar ? ' checked' : '') + ' aria-label="' + l.letter + ' kan nog wijzigen"></td>' +
          '<td><input type="color" data-lbl="' + l.letter + '" data-veld="kleur" value="#' + l.kleur + '" aria-label="Kleur van ' + l.letter + '"></td>' +
          '<td class="rechts" style="white-space:nowrap"><button class="knop klein-k" data-lbl-op="' + l.letter + '" aria-label="' + l.letter + ' omhoog"' + (n ? '' : ' disabled') + '>↑</button><button class="knop klein-k gevaar" data-lbl-weg="' + l.letter + '" aria-label="' + l.letter + ' verwijderen">✕</button></td></tr>').join('') +
        '</tbody></table>' +
        (m.labels.length < M.MAX_LABELS ? '<div class="rij"><input id="lbl-nieuw-letter" class="lbl-letter" maxlength="1" placeholder="X" aria-label="Letter nieuw label"><input id="lbl-nieuw-naam" placeholder="Betekenis" style="flex:1;min-width:0" aria-label="Betekenis nieuw label"><button class="knop klein-k" data-lbl-nieuw>+ Toevoegen</button></div>' : '') +
        '<div class="rij"><button class="knop klein-k" data-lbl-sjabloon>Sjabloon Zekerheid (I, V, D) herstellen</button></div>' +
        '<p class="klein">De volgorde bepaalt de toetsen 1–9. "Kan wijzigen" telt mee in de kengetallen: een terugkoppeling op informatie die nog kan wijzigen is een kans op rework.</p>';
    }
    return h + '</div>';
  }
  inhoud.addEventListener('click', e => {
    if (ui.tab !== 'relaties') return;
    const t = e.target;
    if (t.closest('[data-labels-open]')) { ui.labelsOpen = !ui.labelsOpen; vervangLabelBeheer(); return; }
    const op = t.closest('[data-lbl-op]'); if (op) { M.verplaatsLabel(m, op.dataset.lblOp, -1); na(); renderRelaties(); return; }
    const weg = t.closest('[data-lbl-weg]');
    if (weg) { const l = weg.dataset.lblWeg, n = m.relaties.filter(r => r.label === l).length; if (n && !confirm('Label ' + l + ' verwijderen? Bij ' + n + ' relatie(s) vervalt dit label.')) return; M.verwijderLabel(m, l); na(); renderRelaties(); return; }
    if (t.closest('[data-lbl-nieuw]')) { const f = M.voegLabelToe(m, { letter: $('#lbl-nieuw-letter').value, naam: $('#lbl-nieuw-naam').value, kleur: '1F2328', wijzigbaar: true }); if (f) { toonFouten([f]); return; } na(); renderRelaties(); return; }
    if (t.closest('[data-lbl-sjabloon]')) {
      if (!confirm('De labellijst vervangen door het sjabloon Zekerheid (I Indicatief, V Voorlopig, D Definitief)? Labels die daarin niet voorkomen, vervallen bij de relaties.')) return;
      m.labels = M.LABEL_SJABLOON.map(l => Object.assign({}, l)); m.labelLijstNaam = 'Zekerheid van de informatie';
      m.relaties.forEach(r => { if (r.label && !M.vindLabel(m, r.label)) r.label = ''; }); m.invoerversie++; na(); renderRelaties(); return;
    }
  });
  inhoud.addEventListener('change', e => {
    if (ui.tab !== 'relaties') return;
    const t = e.target;
    if (t.hasAttribute('data-lbl-lijst')) { m.labelLijstNaam = t.value.trim(); m.invoerversie++; na(); renderRelaties(); return; }
    if (t.dataset.lbl) {
      const f = M.wijzigLabel(m, t.dataset.lbl, t.dataset.veld, t.type === 'checkbox' ? t.checked : t.value);
      if (f) { toonFouten([f]); } na(); renderRelaties();
    }
  });
  function vervangLabelBeheer() { const p = $('#labelpaneel'); if (p) p.outerHTML = labelBeheer(); }

  /* Labels in de legenda: aanwijzen = uitleg; klikken = dat label laten oplichten in de matrix. */
  function legendaLabels() {
    if (!m.labels.length || !m.relaties.some(r => r.label)) return '';
    return '<span class="legenda-sep" aria-hidden="true"></span>' + m.labels.map(l => '<span data-uitleg="L:' + l.letter + '" data-labelfilter="' + l.letter + '" tabindex="0" role="button" aria-pressed="' + (ui.labelFilter === l.letter) + '" class="lbl-legenda' + (ui.labelFilter === l.letter ? ' actief' : '') + '"><span class="chip lblchip" style="background:#' + l.kleur + '">' + l.letter + '</span>' + esc(l.naam) + '</span>').join('');
  }
  function pasLabelFilterToe() {
    document.querySelectorAll('table.dsm td').forEach(td => {
      const rel = /\bs-[IHBV]\b/.test(td.className);
      td.classList.toggle('gedimd', !!ui.labelFilter && rel && !td.classList.contains('lb-' + ui.labelFilter));
    });
  }
  document.addEventListener('click', e => {
    const f = e.target.closest('[data-labelfilter]'); if (!f) return;
    ui.labelFilter = ui.labelFilter === f.dataset.labelfilter ? null : f.dataset.labelfilter;
    document.querySelectorAll('[data-labelfilter]').forEach(x => { const a = x.dataset.labelfilter === ui.labelFilter; x.classList.toggle('actief', a); x.setAttribute('aria-pressed', a); });
    pasLabelFilterToe();
  });

  /* Paneel "Keuzepunt": toont de opties van het keuzepunt bij de geselecteerde ◆-relatie of beslisactiviteit. */
  function renderKeuzePaneel() {
    const p = $('#keuzepaneel'); if (!p) return;
    let a = null;
    if (ui.sel) {
      const r = M.vindRelatie(m, ui.sel.van, ui.sel.naar);
      if (r && r.soort === 'V') a = r.van;
      else if (ui.sel.van === ui.sel.naar) a = ui.sel.van;
    }
    const kp = a ? K.keuzepunten(m).find(k => k.id === a) : null;
    if (!kp) { p.hidden = true; p.innerHTML = ''; return; }
    p.hidden = false;
    const ids = l => l.map(x => '<span class="mono"><b>' + x + '</b></span> ' + esc(naam(x))).join(' → ');
    p.innerHTML = '<div class="rij tussen"><h2>Keuzepunt</h2><span class="celkop">besluit in ' + kp.id + '</span></div>' +
      '<p class="klein">' + esc(naam(kp.id)) + ' besluit welke optie wordt uitgevoerd. Precies één optie gaat door.</p>' +
      '<label class="veld">Vraag<input data-kv="vraag" data-kp="' + kp.id + '" value="' + esc(kp.vraag) + '" placeholder="Bijv. Hoe komen we aan het prototype?"></label>' +
      kp.opties.map(o => '<div class="optie"><div class="rij"><span class="optie-nr">◆ Optie ' + o.nr + '</span><label class="verborgen" for="opt-' + o.kop + '">Naam van optie ' + o.nr + '</label><input id="opt-' + o.kop + '" data-kv="optie" data-kp="' + kp.id + '" data-kop="' + o.kop + '" value="' + esc(o.naam) + '"></div>' +
        '<p class="klein">' + (o.leden.length ? ids(o.leden) : '—') + '</p></div>').join('') +
      '<p class="klein samenkomst"><b>Samenkomst:</b> ' + (kp.samenkomst.length ? kp.samenkomst.map(x => '<span class="mono"><b>' + x + '</b></span> ' + esc(naam(x))).join(', ') : 'geen: de opties komen niet meer samen.') + '</p>' +
      kp.meldingen.map(x => '<div class="balk-let">' + esc(x.melding) + ' <b>Herstel:</b> ' + esc(x.herstel) + '</div>').join('') +
      '<p class="klein">Welke activiteiten bij een optie horen, volgt uit de relaties: alles wat alleen via die optie bereikbaar is. Wat via meer opties bereikbaar is, hoort bij de samenkomst en daarna.</p>';
  }
  inhoud.addEventListener('change', e => {
    const el = e.target.closest('[data-kv]'); if (!el) return;
    if (el.dataset.kv === 'vraag') K.zetVraag(m, el.dataset.kp, el.value); else K.zetOptieNaam(m, el.dataset.kp, el.dataset.kop, el.value);
    na(); if (ui.tab === 'relaties') renderKeuzePaneel();
  });

  function renderRelPaneelBasis() {
    const p = $('#relpaneel'); if (!p) return;
    if (!ui.sel) { p.innerHTML = '<h2>Geselecteerde cel</h2><p class="uitleg">Klik een cel in de matrix om een relatie vast te leggen, te wijzigen of weg te halen.</p>'; return; }
    const { van, naar } = ui.sel;
    if (van === naar) {
      p.innerHTML = '<div class="rij tussen"><h2>Diagonaal</h2><span class="celkop">' + van + '</span></div>' +
        '<p class="uitleg"><b>' + van + ' ' + esc(naam(van)) + '</b>. Op de diagonaal staat de activiteit zelf. Een activiteit kan geen informatie van zichzelf ontvangen, dus hier leg je geen relatie vast.</p>';
      return;
    }
    const r = M.vindRelatie(m, van, naar);
    let h = '<div class="rij tussen"><h2>Geselecteerde cel</h2><span class="celkop">' + van + ' → ' + naar + '</span></div>' +
      '<p class="uitleg"><b>' + naar + ' ' + esc(naam(naar)) + '</b> heeft informatie nodig van <b>' + van + ' ' + esc(naam(van)) + '</b>.</p>' +
      '<p class="klein">' + (r ? 'Vastgelegd als <b>' + SOORTEN[r.soort].naam.toLowerCase() + '</b>.' : 'Deze cel is leeg: er is geen relatie. Kies een soort om er een te maken.') + '</p>' +
      '<div class="soorten" role="group" aria-label="Soort relatie">' +
      Object.keys(SOORTEN).map(k => '<button data-soort="' + k + '" aria-pressed="' + (r && r.soort === k) + '">' + chipSoort(k) + SOORTEN[k].kort + '</button>').join('') +
      '<button class="geen" data-soort="" aria-pressed="' + !r + '"><span class="chip leeg">∅</span>Geen relatie</button></div>';
    if (r && m.labels.length) {
      h += '<div class="labelkeuze"><span class="klein"><b>' + esc(m.labelLijstNaam || 'Label') + '</b> <span style="color:#5C5C58">(toets 1–' + m.labels.length + ', − = geen)</span></span><div class="soorten" role="group" aria-label="Label">' +
        m.labels.map((l, n) => '<button data-label-kies="' + l.letter + '" aria-pressed="' + (r.label === l.letter) + '" title="Toets ' + (n + 1) + (l.wijzigbaar ? ' · kan nog wijzigen' : ' · ligt vast') + '"><span class="chip lblchip" style="background:#' + l.kleur + '">' + l.letter + '</span>' + esc(l.naam) + '</button>').join('') +
        '<button class="geen" data-label-kies="" aria-pressed="' + !r.label + '"><span class="chip leeg">∅</span>Geen label</button></div></div>';
    }
    if (r) {
      h += '<label class="veld">Welke informatie is nodig?<textarea rows="2" data-kenm="info" placeholder="Bijv. belastingen en toleranties">' + esc(r.info) + '</textarea></label>' +
        '<div style="border-top:1px solid #E6E6E1;padding-top:8px"><button class="uitklap" data-uitklap aria-expanded="' + ui.kenmerkenOpen + '"><span>Aanvullende kenmerken <span style="font-weight:400;color:#5C5C58">(kan later)</span></span><span aria-hidden="true">' + (ui.kenmerkenOpen ? '▴' : '▾') + '</span></button>';
      if (ui.kenmerkenOpen) {
        const opt = (lijst, w) => lijst.map(x => '<option' + (x === w ? ' selected' : '') + ' value="' + esc(x) + '">' + (x || '—') + '</option>').join('');
        h += '<div class="kolom" style="gap:10px;margin-top:8px"><div class="raster2">' +
          '<label class="veld">Zekerheid<select data-kenm="zekerheid">' + opt(['', 'Hoog', 'Middel', 'Laag'], r.zekerheid) + '</select></label>' +
          '<label class="veld">Frequentie<select data-kenm="frequentie">' + opt(['', 'Eenmalig', 'Per revisie', 'Doorlopend'], r.frequentie) + '</select></label></div>' +
          '<label class="veld">Bron / document<input data-kenm="bron" value="' + esc(r.bron) + '" placeholder="Bijv. rekenrapport, tekening"></label></div>';
      }
      h += '</div><div class="rij"><button class="knop gevaar" data-soort="">Relatie wissen (Del)</button></div>';
    }
    p.innerHTML = h;
  }

  function vernieuwRelCel() {
    const tabel = $('#mk table'); if (!tabel || !ui.sel) return;
    const v = relVolgorde(), i = v.indexOf(ui.sel.naar), j = v.indexOf(ui.sel.van);
    const td = celEl(tabel, i, j); if (!td) return;
    if (i === j) { td.textContent = String(i + 1); }
    else {
      const r = M.vindRelatie(m, ui.sel.van, ui.sel.naar);
      td.className = (r ? 's-' + r.soort + (heeftKenmerk(r) ? ' kenm' : '') + (r.label ? ' met-label lb-' + r.label : '') : '') + ((j % 5 === 4 && j < v.length - 1) ? ' vijf-k' : '') + ' gekozen';
      td.innerHTML = r ? celInhoud(r) : '';
      td.title = r ? ui.sel.naar + ' heeft informatie nodig van ' + ui.sel.van + ' (' + SOORTEN[r.soort].kort + labelTitel(r) + ')' : '';
    }
    const t1 = $('#tel-rel'), t2 = $('#tel-info');
    if (t1) t1.textContent = m.relaties.length;
    if (t2) t2.textContent = m.relaties.filter(r => !r.info).length;
  }

  function kiesCel(i, j) {
    const v = relVolgorde();
    if (i < 0 || j < 0 || i >= v.length || j >= v.length) return;
    ui.sel = { naar: v[i], van: v[j] };
    markeerSelectie($('#mk table'), i, j);
    renderRelPaneel(); toonUitleg(null);
  }
  function zetSoort(soort) {
    if (!ui.sel || ui.sel.van === ui.sel.naar) return;
    if (soort) { const f = M.zetRelatie(m, ui.sel.van, ui.sel.naar, soort); if (f) { toonFouten([f]); return; } }
    else M.wisRelatie(m, ui.sel.van, ui.sel.naar);
    na(); vernieuwRelCel(); renderRelPaneel(); toonUitleg(null);
  }

  inhoud.addEventListener('click', e => {
    if (ui.tab !== 'relaties') return;
    const td = e.target.closest('#mk td');
    if (td) { kiesCel(+td.dataset.i, +td.dataset.j); $('#mk').focus({ preventScroll: true }); return; }
    const sb = e.target.closest('[data-soort]');
    if (sb) { zetSoort(sb.dataset.soort); return; }
    if (e.target.closest('[data-uitklap]')) { ui.kenmerkenOpen = !ui.kenmerkenOpen; renderRelPaneel(); }
  });
  inhoud.addEventListener('change', e => {
    if (ui.tab !== 'relaties' || !e.target.dataset.kenm || !ui.sel) return;
    M.wijzigKenmerk(m, ui.sel.van, ui.sel.naar, e.target.dataset.kenm, e.target.value.trim());
    na(); vernieuwRelCel();
  });
  inhoud.addEventListener('keydown', e => {
    if (ui.tab !== 'relaties' || e.target.id !== 'mk') return;
    const v = relVolgorde();
    let i = ui.sel ? v.indexOf(ui.sel.naar) : 0, j = ui.sel ? v.indexOf(ui.sel.van) : 1;
    if (!ui.sel && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.key)) { e.preventDefault(); kiesCel(0, v.length > 1 ? 1 : 0); return; }
    const k = e.key;
    if (k === 'ArrowUp') { e.preventDefault(); kiesCel(i - 1, j); }
    else if (k === 'ArrowDown') { e.preventDefault(); kiesCel(i + 1, j); }
    else if (k === 'ArrowLeft') { e.preventDefault(); kiesCel(i, j - 1); }
    else if (k === 'ArrowRight') { e.preventDefault(); kiesCel(i, j + 1); }
    else if (k === 'Enter') { e.preventDefault(); let nj = j + 1; if (nj === i) nj++; if (nj >= v.length) { nj = 0; i = Math.min(i + 1, v.length - 1); if (nj === i) nj++; } kiesCel(i, nj); }
    else if (/^[ihbv]$/i.test(k)) { e.preventDefault(); zetSoort(k.toUpperCase()); }
    else if (/^[1-9]$/.test(k) && ui.sel && m.labels[+k - 1]) { e.preventDefault(); kiesLabel(m.labels[+k - 1].letter); }
    else if (k === '-' && ui.sel) { e.preventDefault(); kiesLabel(''); }
    else if (k === 'Delete' || k === 'Backspace' || k === '0') { e.preventDefault(); zetSoort(''); }
  });

  /* ================= DSM ANALYSE ================= */
  /* Volgorde van een scenario: zonder de activiteiten die door een gekozen optie wegvallen. */
  function scenarioVolgorde(sc) {
    const weg = K.uitgesloten(m, sc.keuzes);
    return huidigeVolgorde(sc.analyse.volgorde).filter(id => !weg.has(id));
  }
  function huidigeVolgorde(lijst) {
    const bestaand = new Set(m.activiteiten.map(a => a.id));
    const v = lijst.filter(id => bestaand.has(id));
    m.activiteiten.forEach(a => { if (!v.includes(a.id)) v.push(a.id); });
    return v;
  }
  function blokInfo(a) {
    const blokVan = {}, grootBlok = {};
    a.blokken.forEach(b => { b.leden.forEach(id => { blokVan[id] = b.id; }); if (b.leden.length > 1) grootBlok[b.id] = true; });
    return { blokVan, grootBlok };
  }
  function geenAnalyse() {
    inhoud.innerHTML = '<section class="paneel breed leeg-staat"><p>Er is nog geen analyse.</p><button class="knop primair" data-herbereken>Analyse uitvoeren</button></section>';
  }
  function verouderdBalk() {
    const s = M.analyseStatus(m);
    return s.status === 'verouderd' ? '<div class="balk-let rij tussen"><span><b>' + esc(s.tekst) + '.</b> De getoonde uitkomst hoort bij invoerversie ' + m.analyse.invoerversie + '.</span><button class="knop" data-herbereken>Opnieuw berekenen</button></div>' : '';
  }

  function renderAnalyse() {
    const a = m.analyse; if (!a) return geenAnalyse();
    const volg = huidigeVolgorde(ui.weergave === 'voorgesteld' ? a.volgorde : m.activiteiten.map(x => x.id));
    const mt = AN.maten(m, volg), bi = blokInfo(a);
    const groot = a.blokken.filter(b => b.leden.length > 1);
    const inst = a.instellingen;
    inhoud.innerHTML =
      '<section class="kolom breed">' + verouderdBalk() +
        '<div class="rij tussen"><div class="rij"><span class="klein"><b>Volgorde</b></span>' +
        '<button class="knop" data-weergave="oorspronkelijk" aria-pressed="' + (ui.weergave === 'oorspronkelijk') + '">Oorspronkelijk</button>' +
        '<button class="knop" data-weergave="voorgesteld" aria-pressed="' + (ui.weergave === 'voorgesteld') + '">Voorgesteld</button></div>' +
        '<div class="rij"><span class="maat">Terugkoppelingen <b>' + mt.terugkoppelingen + '</b></span><span class="maat">met wisseling verantw. <b>' + mt.metWissel + '</b></span><span class="maat">Totale afstand <b>' + mt.totaleAfstand + '</b></span><span class="maat">Grootste <b>' + mt.grootsteAfstand + '</b></span>' + labelMaat(volg) + (mt.hardeSchendingen ? '<span class="maat" style="color:#9B2C1C">Harde voorwaarden geschonden <b>' + mt.hardeSchendingen + '</b></span>' : '') + '</div></div>' +
        '<div class="paneel">' + legenda(true) +
        '<div class="matrixkader" id="ak">' + bouwMatrix(volg, { blokKolom: true, blokVan: bi.blokVan, grootBlok: bi.grootBlok, markeerTerug: true }) + '</div>' +
        '<p class="klein">Klik een gekleurde cel voor de relatiegegevens. Alle ' + m.activiteiten.length + ' activiteiten en ' + m.relaties.length + ' relaties blijven behouden; alleen de volgorde verandert.</p></div>' +
        '<div class="paneel"><h2>Blokken (Tarjan) in topologische volgorde</h2><div class="blokken">' +
        a.blokken.map(b => '<span class="' + (b.leden.length > 1 ? 'groot' : '') + '">' + b.id + ' ' + b.leden.join(' ') + (b.leden.length > 1 ? ' · iteratieblok' : '') + '</span>').join('') + '</div>' +
        (a.tegenspraken.length ? '<div class="melding fout" style="margin:0"><div><b>Harde tegenspraak:</b> ' + a.tegenspraken.map(t => t.leden.join(' ↔ ') + ' (in ' + t.blok + ')').join('; ') + '. Deze harde voorwaarden vormen samen een kring en kunnen niet allemaal worden gerespecteerd. <b>Herstel:</b> controleer of al deze relaties echt harde uitvoeringsvoorwaarden zijn.</div></div>' : '') +
        '<p class="klein">Een iteratieblok betekent dat deze activiteiten wederzijds van elkaar afhangen. Het is een eerste aanknopingspunt voor nader onderzoek, bijvoorbeeld of de activiteiten samengevoegd, anders afgebakend of gezamenlijk uitgevoerd kunnen worden.</p></div>' +
      '</section>' +
      '<aside class="kolom smal"><div class="paneel" id="ana-paneel"></div>' +
        '<div class="paneel"><div class="rij tussen"><h2>Optimalisatie</h2>' + (a.bewezen ? '<span class="label-ok">Optimaal — bewezen</span>' : '<span class="label-let">Beste gevonden — niet bewezen</span>') + '</div>' +
        '<ol class="uitleg" style="padding-left:18px;margin:0"><li>Harde voorwaarden respecteren</li><li>Aantal terugkoppelingen minimaliseren</li>' + (inst.wisselingVoorkeur ? '<li>Daarna: minder terugkoppelingen met wisseling van verantwoordelijke</li>' : '') + '<li>Daarna totale terugkoppelafstand</li></ol>' +
        '<dl class="gegevens" style="font-size:12px"><dt>Blokken</dt><dd>Tarjan; blokken topologisch geordend, bij keuze laagste ID eerst</dd>' +
        '<dt>Binnen blok</dt><dd>Volledige enumeratie t/m ' + inst.maxExact + ' activiteiten; groter: gulzige start + lokaal verplaatsen</dd>' +
        '<dt>Stopcriteria</dt><dd>Enumeratie: alle volgordes. Lokaal: geen verbetering meer, of ' + Math.round(inst.tijdlimietMs / 1000) + ' s per blok</dd>' +
        (groot.length <= 4 ? groot : groot.filter(b => !b.bewezen)).map(b => '<dt>' + b.id + ' (' + b.leden.length + ')</dt><dd>' + esc(b.methode) + ' — ' + esc(b.reden) + (b.bewezen ? ' — bewezen' : ' — niet bewezen') + '</dd>').join('') +
        (groot.length > 4 ? '<dt>Iteratieblokken</dt><dd>' + groot.length + ' blokken, waarvan ' + groot.filter(b => b.bewezen).length + ' exact doorzocht (bewezen)</dd>' : '') +
        '<dt>Berekend</dt><dd>' + new Date(a.tijdstip).toLocaleString('nl-NL') + ' · invoerversie ' + a.invoerversie + ' · ' + a.rekentijdMs + ' ms</dd></dl></div>' +
        '<div class="paneel"><h3>Instellingen</h3>' +
        '<label class="vinkje"><input type="checkbox" data-inst="wisselingVoorkeur"' + (m.instellingen.wisselingVoorkeur ? ' checked' : '') + '> Voorkeur: minder terugkoppelingen met wisseling van verantwoordelijke</label>' +
        '<div class="raster2"><label class="veld">Exact t/m (activiteiten per blok)<input type="number" min="2" max="9" data-inst="maxExact" value="' + m.instellingen.maxExact + '"></label>' +
        '<label class="veld">Tijdlimiet per blok (s)<input type="number" min="1" max="60" data-inst="tijdlimietMs" value="' + Math.round(m.instellingen.tijdlimietMs / 1000) + '"></label></div>' +
        '<p class="klein">Wijzigen maakt de analyse verouderd; bereken daarna opnieuw.</p></div>' +
      '</aside>';
    if (ui.analyseSel) { const i = volg.indexOf(ui.analyseSel.naar), j = volg.indexOf(ui.analyseSel.van); if (i >= 0 && j >= 0) markeerSelectie($('#ak table'), i, j); else ui.analyseSel = null; }
    richtMatrixIn($('#ak'), volg, a.blokken);
    renderAnaPaneel(volg, bi);
  }

  function renderAnaPaneel(volg, bi) {
    const p = $('#ana-paneel'); if (!p) return;
    if (!ui.analyseSel) { p.innerHTML = '<h2>Relatiegegevens</h2><p class="uitleg">Klik een gekleurde cel in de matrix.</p>'; return; }
    const { van, naar } = ui.analyseSel, r = M.vindRelatie(m, van, naar);
    let h = '<div class="rij tussen"><h2>Relatiegegevens</h2><span class="celkop">' + van + ' → ' + naar + '</span></div>';
    if (!r) { p.innerHTML = h + '<p class="uitleg">Geen relatie in deze cel.</p>'; return; }
    const d = volg.indexOf(van) - volg.indexOf(naar), av = act(van), aw = act(naar);
    const wissel = (av.eigenaar || '') !== (aw.eigenaar || '');
    const bv = bi.blokVan[van], bw = bi.blokVan[naar];
    h += '<dl class="gegevens"><dt>Leverancier</dt><dd><b>' + van + '</b> ' + esc(av.naam) + (av.eigenaar ? ' · ' + esc(av.eigenaar) : '') + '</dd>' +
      '<dt>Ontvanger</dt><dd><b>' + naar + '</b> ' + esc(aw.naam) + (aw.eigenaar ? ' · ' + esc(aw.eigenaar) : '') + '</dd>' +
      '<dt>Soort</dt><dd>' + SOORTEN[r.soort].naam + '</dd>' +
      '<dt>Informatie</dt><dd>' + (r.info ? esc(r.info) : '<span class="klein">nog niet beschreven</span>') + '</dd>' +
      (r.zekerheid ? '<dt>Zekerheid</dt><dd>' + esc(r.zekerheid) + '</dd>' : '') + (r.frequentie ? '<dt>Frequentie</dt><dd>' + esc(r.frequentie) + '</dd>' : '') + (r.bron ? '<dt>Bron</dt><dd>' + esc(r.bron) + '</dd>' : '') +
      '<dt>Positie</dt><dd>' + (d > 0 ? 'Terugkoppeling · afstand ' + d + (wissel ? ' · wisseling van verantwoordelijke' : '') : 'Vooruitkoppeling') + '</dd>' +
      '<dt>Blok</dt><dd>' + (bv && bv === bw ? 'Binnen ' + bv : (bv || '?') + ' → ' + (bw || '?')) + '</dd></dl>' +
      (d > 0 ? (r.soort === 'H' ? '<p class="klein">Een harde voorwaarde kan niet worden doorbroken met een tear.</p>' : '<button class="knop" data-naar-tear>✂ Tear maken in scenario…</button><p class="klein">Opent het tabblad Scenario\'s &amp; tears met deze relatie.</p>') : '') +
      '<button class="knop" data-naar-iv="rel|' + r.van + '>' + r.naar + '">Interventie vastleggen…</button>';
    p.innerHTML = h;
  }

  inhoud.addEventListener('click', e => {
    if (e.target.closest('[data-herbereken]')) { voerAnalyseUit(); return; }
    if (ui.tab !== 'analyse') return;
    const w = e.target.closest('[data-weergave]');
    if (w) { ui.weergave = w.dataset.weergave; renderAnalyse(); return; }
    if (e.target.closest('[data-naar-tear]') && ui.analyseSel) {
      if (!m.scenarios.length) { SC.bereken(m, SC.nieuwScenario(m, 'Scenario 1')); }
      if (!SC.vindScenario(m, ui.scenId)) ui.scenId = m.scenarios[m.scenarios.length - 1].id;
      ui.tearSel = { van: ui.analyseSel.van, naar: ui.analyseSel.naar }; na(); naarTab('scenarios'); return;
    }
    const td = e.target.closest('#ak td');
    if (td) {
      const a = m.analyse, volg = huidigeVolgorde(ui.weergave === 'voorgesteld' ? a.volgorde : m.activiteiten.map(x => x.id));
      const i = +td.dataset.i, j = +td.dataset.j; if (i === j) return;
      ui.analyseSel = { naar: volg[i], van: volg[j] };
      markeerSelectie($('#ak table'), i, j); renderAnaPaneel(volg, blokInfo(a));
    }
  });
  inhoud.addEventListener('change', e => {
    const k = e.target.dataset.inst; if (!k || ui.tab !== 'analyse') return;
    let v;
    if (k === 'wisselingVoorkeur') v = e.target.checked;
    else if (k === 'maxExact') v = Math.max(2, Math.min(9, parseInt(e.target.value, 10) || 8));
    else if (k === 'tijdlimietMs') v = Math.max(1, Math.min(60, parseInt(e.target.value, 10) || 3)) * 1000;
    M.zetInstelling(m, k, v); na(); renderAnalyse();
  });

  /* ================= VERGELIJKING ================= */
  function renderVergelijking() {
    const a = m.analyse; if (!a) return geenAnalyse();
    const o = a.matenOorspronkelijk, v = a.matenVoorgesteld;
    const rij = (label, x, y, voorkeur) => {
      const d = y - x;
      return '<tr' + (voorkeur ? ' style="background:#F6F9FE"' : '') + '><td>' + label + (voorkeur ? ' <span class="label-info" style="padding:2px 6px">voorkeur</span>' : '') + '</td><td class="num">' + x + '</td><td class="num"><b>' + y + '</b></td><td class="num' + (d < 0 ? ' goed' : '') + '">' + (d > 0 ? '+' + d : d === 0 ? '0' : '−' + Math.abs(d)) + '</td></tr>';
    };
    const groot = a.blokken.filter(b => b.leden.length > 1);
    const blokLeden = {}; a.blokken.forEach(b => { blokLeden[b.id] = b.leden; });
    const alt = K.lidmaatschap(m);
    const altLabel = id => (alt[id] || []).map(x => '<span class="alt-label" title="Alternatief: hoort bij optie ' + x.nr + ' van het keuzepunt bij ' + x.kp + '. Opties sluiten elkaar uit.">◆ ' + x.kp + ' optie ' + x.nr + '</span>').join('');
    if (!ui.impactId || !act(ui.impactId)) ui.impactId = m.activiteiten[0] && m.activiteiten[0].id;
    const imp = ui.impactId ? AN.impact(m, ui.impactId) : { direct: [], indirect: [] };
    inhoud.innerHTML =
      '<section class="kolom breed">' + verouderdBalk() +
      '<div class="paneel"><h2>Oorspronkelijk vs. voorgesteld</h2><div class="tabelkader"><table class="lijst"><thead><tr><th>Kengetal</th><th class="num">Oorspronkelijk</th><th class="num">Voorgesteld</th><th class="num">Verschil</th></tr></thead><tbody>' +
        rij('Aantal terugkoppelingen', o.terugkoppelingen, v.terugkoppelingen) +
        rij('… met wisseling van verantwoordelijke', o.metWissel, v.metWissel, true) +
        rij('Totale terugkoppelafstand', o.totaleAfstand, v.totaleAfstand) +
        rij('Grootste terugkoppelafstand', o.grootsteAfstand, v.grootsteAfstand) +
        rij('Harde voorwaarden geschonden', o.hardeSchendingen, v.hardeSchendingen) +
        rij('Iteratieblokken (≥ 2 activiteiten)', groot.length, groot.length) +
        rij('Activiteiten in grootste blok', a.grootsteBlok, a.grootsteBlok) +
      '</tbody></table></div><p class="klein" style="padding:10px 12px;background:#F4F4F2;border-radius:6px">Dit zijn <b>structurele kengetallen</b>. Ze worden niet omgerekend naar hersteluren of doorlooptijd.</p>' + labelVergelijkTabel(a) + '</div>' +
      '<div class="paneel"><div class="rij tussen"><h2>Structureel parallelle mogelijkheden</h2><span class="klein">Alles in één kolom heeft onderling geen directe of indirecte afhankelijkheid</span></div><div class="niveaus">' +
        a.niveaus.map(n => '<div class="niveau' + (n.blokken.length > 1 ? ' parallel' : '') + '"><span class="kopje">Niveau ' + n.niveau + '</span>' +
          n.blokken.map(b => { const l = blokLeden[b]; return '<span class="item">' + (l.length > 1 ? b + ' · ' + l.join(' ') : l[0] + ' ' + esc(naam(l[0])) + altLabel(l[0])) + '</span>'; }).join('') + '</div>').join('') +
      '</div><p class="klein">Of parallel werken ook kan met de beschikbare mensen en middelen, beoordeel je apart: capaciteit valt buiten deze analyse.' + (Object.keys(alt).length ? ' Activiteiten met ◆ zijn <b>alternatieven</b>: opties van een keuzepunt sluiten elkaar uit en worden dus niet tegelijk uitgevoerd.' : '') + '</p></div>' +
      '<div class="paneel"><div class="rij tussen"><h2>Wijzigingsimpact</h2><label class="rij klein">Wijziging in <select id="impact-keus">' +
        m.activiteiten.map(x => '<option value="' + x.id + '"' + (x.id === ui.impactId ? ' selected' : '') + '>' + x.id + ' ' + esc(x.naam) + '</option>').join('') + '</select></label></div>' +
        '<div class="impact"><div class="direct"><b>Direct mogelijk geraakt (' + imp.direct.length + ')</b>' + (imp.direct.map(id => '<span><b class="mono">' + id + '</b> ' + esc(naam(id)) + '</span>').join('') || '<span class="klein">geen</span>') + '</div>' +
        '<div class="indirect"><b>Indirect mogelijk geraakt (' + imp.indirect.length + ')</b>' + (imp.indirect.map(x => '<span><b class="mono">' + x.id + '</b> ' + esc(naam(x.id)) + ' <span class="klein">via ' + x.via + '</span></span>').join('') || '<span class="klein">geen</span>') + '</div>' +
        '<div class="noot">“Mogelijk geraakt” volgt alleen de relaties in het huidige model. Of er echt herstelwerk nodig is, en hoeveel, beoordeel je per activiteit afzonderlijk.</div></div></div>' +
      '</section>' +
      '<aside class="kolom smal"><div class="paneel"><h2>Activiteiten per iteratieblok</h2><table class="lijst"><thead><tr><th>Blok</th><th>Activiteiten</th><th class="num">Aantal</th></tr></thead><tbody>' +
        (groot.map(b => '<tr style="background:var(--blok)"><td class="mono"><b>' + b.id + '</b></td><td class="mono">' + b.leden.join(' ') + '</td><td class="num">' + b.leden.length + '</td></tr>').join('') +
         '' || '<tr><td colspan="3" class="klein">Geen iteratieblokken.</td></tr>') +
        '<tr><td colspan="3" class="klein">' + a.blokken.filter(b => b.leden.length === 1).length + ' losse activiteiten zonder cyclus</td></tr></tbody></table></div></aside>';
  }
  inhoud.addEventListener('change', e => {
    if (ui.tab === 'vergelijking' && e.target.id === 'impact-keus') { ui.impactId = e.target.value; renderVergelijking(); }
  });

  /* ================= SCENARIO'S EN TEARS ================= */
  const huidigScenario = () => SC.vindScenario(m, ui.scenId) || m.scenarios[0] || null;
  const optie = (w, t, sel) => '<option value="' + esc(w) + '"' + (w === sel ? ' selected' : '') + '>' + esc(t) + '</option>';

  function renderScenarios() {
    const a = m.analyse; if (!a) return geenAnalyse();
    SC.zorgVoor(m);
    if (!m.scenarios.length) {
      inhoud.innerHTML = '<section class="paneel breed" style="max-width:760px"><h2>Scenario\'s &amp; tears</h2>' +
        '<p class="uitleg">Met een <b>tear</b> doorbreek je in een scenario bewust een terugkoppeling: de ontvanger begint met een aanname, en die wordt op een afgesproken moment gecontroleerd. De oorspronkelijke relatie blijft in het basismodel staan; alleen in het scenario telt hij niet mee. Zo zie je wat er met de iteratieblokken en de volgorde gebeurt.</p>' +
        '<ul class="uitleg" style="margin:0;padding-left:18px"><li>' + chipSoort('I', 'vertical-align:-4px') + ' <b>informatie</b> (blauw): tear mag; leg de aanname goed vast, er is kans op rework.</li><li><b>B</b> bescherming: eerst afstemmen met wie de grenzen stelt.</li><li><b>H</b> harde voorwaarde: niet toegestaan.</li></ul>' +
        '<div class="rij"><button class="knop primair" data-sc="nieuw">Eerste scenario maken</button></div></section>';
      return;
    }
    const s = huidigScenario(); ui.scenId = s.id;
    if (!s.analyse) { SC.bereken(m, s); bewaar(); }
    const st = SC.status(m, s), sa = s.analyse;
    const volg = scenarioVolgorde(s), bi = blokInfo(sa);
    const oord = SC.beoordeel(m, s);
    const tearKaart = {}; oord.filter(b => b.geldig).forEach(b => { tearKaart[relSleutel(b.tear.van, b.tear.naar)] = b.letop.some(l => l.code === 'b-open') ? 'open' : 'ok'; });
    const mt = AN.maten(SC.scenarioModel(m, s), volg);
    const sv = SC.samenvatting(m, s);
    const kaarten = m.scenarios.map(x => {
      const z = x.analyse ? SC.samenvatting(m, x) : null;
      return '<button class="scen-kaart" data-sc-kies="' + x.id + '" aria-pressed="' + (x.id === s.id) + '"><b>' + x.id + ' ' + esc(x.naam) + '</b><span>' + (z ? z.tears + ' tear(s) · ' + z.terugkoppelingen + ' terugk.' : 'nog niet berekend') + (z && z.bOpen ? ' · <em>' + z.bOpen + ' B open</em>' : '') + '</span></button>';
    }).join('');
    inhoud.innerHTML =
      '<section class="kolom breed">' + verouderdBalk() +
        (st.status === 'verouderd' ? '<div class="balk-let rij tussen"><span><b>' + esc(st.tekst) + '.</b> De getoonde uitkomst is berekend vóór die wijziging.</span><button class="knop" data-sc="herbereken">Opnieuw berekenen</button></div>' : '') +
        '<div class="paneel"><div class="rij tussen"><div class="rij scen-rij"><span class="klein"><b>Scenario</b></span><span class="kaart-basis"><b>Basis</b><span>0 tears · ' + a.matenVoorgesteld.terugkoppelingen + ' terugk.</span></span>' + kaarten + '</div>' +
        '<div class="rij"><label class="verborgen" for="sc-bron">Nieuw scenario op basis van</label><select id="sc-bron">' + optie('', 'Nieuw: leeg', '') + m.scenarios.map(x => optie(x.id, 'Nieuw: kopie van ' + x.id, '')).join('') + '</select><button class="knop" data-sc="nieuw">+ Nieuw scenario</button></div></div></div>' +
        '<div class="paneel"><div class="rij tussen"><div class="rij"><label class="verborgen" for="sc-naam">Naam van het scenario</label><span class="celkop">' + s.id + '</span><input id="sc-naam" data-sc-naam value="' + esc(s.naam) + '" style="min-width:260px">' +
          '<button class="knop" data-sc="kopie">Kopie maken</button><button class="knop gevaar" data-sc="weg">Verwijderen</button><button class="knop" data-naar-iv="scen|' + s.id + '">Interventie vastleggen…</button></div>' +
          '<div class="rij"><span class="maat">Tears <b>' + sv.tears + '</b></span><span class="maat">Terugkoppelingen <b>' + mt.terugkoppelingen + '</b></span><span class="maat">Totale afstand <b>' + mt.totaleAfstand + '</b></span><span class="maat">Iteratieblokken <b>' + sv.blokken + '</b></span>' + (sv.bOpen ? '<span class="maat open">B-tears niet afgestemd <b>' + sv.bOpen + '</b></span>' : '') + '</div></div>' +
          legenda('scenario') +
          '<div class="matrixkader" id="sk">' + bouwMatrix(volg, { blokKolom: true, blokVan: bi.blokVan, grootBlok: bi.grootBlok, markeerTerug: true, tears: tearKaart }) + '</div>' +
          '<p class="klein">Klik een terugkoppeling (rode rand) om er een tear van te maken, of een ✂-vakje om de tear te bekijken of te wijzigen. De matrix toont de voorgestelde volgorde van dit scenario.</p></div>' +
        vergelijkPaneel(s) +
      '</section>' +
      '<aside class="kolom smal">' + keuzeKiezer(s) + '<div class="paneel" id="tear-paneel"></div>' + tearLijst(s, oord) + '</aside>';
    if (ui.tearSel) { const i = volg.indexOf(ui.tearSel.naar), j = volg.indexOf(ui.tearSel.van); if (i >= 0 && j >= 0) markeerSelectie($('#sk table'), i, j); }
    richtMatrixIn($('#sk'), volg, sa.blokken);
    renderTearPaneel(s, volg);
  }

  function keuzeKiezer(s) {
    const kps = K.keuzepunten(m).filter(k => k.opties.length > 1); if (!kps.length) return '';
    return '<div class="paneel"><h3>Keuzes in dit scenario</h3><p class="klein">Kies per keuzepunt een optie. De activiteiten van de andere opties tellen dan niet mee.</p>' +
      kps.map(k => '<label class="veld">' + esc(k.vraag || ('Keuzepunt bij ' + k.id + ' ' + naam(k.id))) + '<select data-sc-keuze="' + k.id + '">' + optie('', 'Alle opties (zoals de basis)', s.keuzes[k.id] || '') +
        k.opties.map(o => optie(o.kop, 'Optie ' + o.nr + ': ' + o.naam, s.keuzes[k.id] || '')).join('') + '</select></label>').join('') + '</div>';
  }

  function tearLijst(s, oord) {
    const rij = b => {
      const t = b.tear, so = b.soort || '?';
      const labels = b.fouten.map(f => '<span class="label-fout">' + esc(f.melding) + '</span>').join('') +
        b.letop.map(l => '<span class="' + (l.code === 'b-open' ? 'label-let' : 'label-info') + '">' + esc(l.tekst) + '</span>').join('');
      return '<button class="tear-item' + (ui.tearSel && ui.tearSel.van === t.van && ui.tearSel.naar === t.naar ? ' actief' : '') + '" data-tear-kies="' + t.van + '>' + t.naar + '">' +
        '<span class="rij" style="gap:6px">' + (b.soort ? chipSoort(b.soort) : '<span class="chip leeg">?</span>') + '<b class="mono">' + t.van + ' → ' + t.naar + '</b></span>' +
        '<span class="klein">Aanname: ' + esc(t.aanname) + '</span>' +
        '<span class="klein">' + (t.controleNa ? 'Controle na ' + t.controleNa + ' ' + esc(naam(t.controleNa)) : 'Geen controlemoment') + (t.verantwoordelijke ? ' · ' + esc(t.verantwoordelijke) : '') + '</span>' +
        (labels ? '<span class="rij" style="gap:4px">' + labels + '</span>' : '') + '</button>';
    };
    return '<div class="paneel"><h3>Tears in dit scenario (' + oord.length + ')</h3>' + (oord.length ? oord.map(rij).join('') : '<p class="klein">Nog geen tears. Klik een terugkoppeling in de matrix.</p>') + '</div>';
  }

  function renderTearPaneel(s, volg) {
    const p = $('#tear-paneel'); if (!p) return;
    if (!ui.tearSel) {
      p.innerHTML = '<h2>Tear</h2><p class="uitleg">Klik een terugkoppeling in de matrix om een tear te maken. Een tear legt vast dat de ontvanger begint met een aanname, wie daarvoor verantwoordelijk is en wanneer de aanname wordt gecontroleerd.</p>';
      return;
    }
    const { van, naar } = ui.tearSel, r = M.vindRelatie(m, van, naar), t = SC.vindTear(s, van, naar);
    let h = '<div class="rij tussen"><h2>' + (t ? 'Tear bewerken' : 'Tear maken') + '</h2><span class="celkop">' + van + ' → ' + naar + '</span></div>';
    if (!r) { p.innerHTML = h + '<p class="uitleg">Er is geen relatie in deze cel.</p>' + (t ? '<button class="knop gevaar" data-sc="tear-weg">Tear verwijderen</button>' : ''); return; }
    const f = SC.magTearen(m, van, naar);
    if (f) { p.innerHTML = h + '<div class="melding fout" style="margin:0"><div><b>Niet toegestaan.</b> ' + esc(f.melding) + ' <b>Herstel:</b> ' + esc(f.herstel) + '</div></div>' + (t ? '<button class="knop gevaar" data-sc="tear-weg">Tear verwijderen</button>' : ''); return; }
    const d = volg.indexOf(van) - volg.indexOf(naar);
    if (!t && d <= 0) { p.innerHTML = h + '<p class="uitleg">In dit scenario staat ' + van + ' al vóór ' + naar + '. Dit is geen terugkoppeling, dus een tear is niet nodig.</p>'; return; }
    const av = act(van), aw = act(naar);
    const w = t || { aanname: r.soort === 'I' && r.info ? r.info + ': ' : '', verantwoordelijke: aw.eigenaar || '', controleNa: van, gevolgen: '', afgestemdMet: av.eigenaar || '', afgestemd: false };
    const eigenaars = [...new Set(m.activiteiten.map(x => x.eigenaar).filter(Boolean))];
    const soortNoot = {
      I: '<div class="balk-let"><b>Kans op rework.</b> ' + naar + ' begint met een aanname in plaats van de echte informatie. Klopt de aanname niet, dan moet ' + naar + ' (een deel van) het werk opnieuw doen. Leg de aanname en het controlemoment daarom goed vast.</div>',
      B: '<div class="balk-let"><b>Bescherming.</b> ' + van + ' stelt grenzen waarbinnen ' + naar + ' moet blijven. Stem eerst af met wie die grenzen stelt. Zonder afstemming rekent de tear wel mee, maar blijft hij als open punt staan.</div>'
    }[r.soort] || '';
    h += '<p class="uitleg"><b>' + naar + ' ' + esc(aw.naam) + '</b> begint vóór <b>' + van + ' ' + esc(av.naam) + '</b> klaar is.</p>' +
      '<p class="klein">Soort: ' + chipSoort(r.soort, 'vertical-align:middle') + ' ' + SOORTEN[r.soort].kort + (r.info ? ' · ' + esc(r.info) : '') + (d > 0 ? ' · terugkoppeling, afstand ' + d : '') + '</p>' + soortNoot +
      '<label class="veld">Aanname waarmee ' + naar + ' werkt<textarea rows="2" data-tv="aanname" placeholder="Bijv. staal S235, E = 210 GPa">' + esc(w.aanname) + '</textarea></label>' +
      '<label class="veld">Verantwoordelijke voor de aanname<input data-tv="verantwoordelijke" list="eigenaars" value="' + esc(w.verantwoordelijke) + '"></label>' +
      '<datalist id="eigenaars">' + eigenaars.map(x => '<option value="' + esc(x) + '">').join('') + '</datalist>' +
      '<label class="veld">Controlemoment<select data-tv="controleNa">' + optie('', '— geen —', w.controleNa) + m.activiteiten.map(x => optie(x.id, 'Na afronding van ' + x.id + ' ' + x.naam, w.controleNa)).join('') + '</select></label>' +
      '<label class="veld">Gevolgen als de aanname niet klopt<textarea rows="2" data-tv="gevolgen" placeholder="Bijv. ' + naar + ' opnieuw uitvoeren">' + esc(w.gevolgen) + '</textarea></label>' +
      (r.soort === 'B' ? '<div class="raster2"><label class="veld">Afgestemd met<input data-tv="afgestemdMet" list="eigenaars" value="' + esc(w.afgestemdMet) + '"></label>' +
        '<label class="veld">Status<select data-tv="afgestemd">' + optie('nee', 'Nog niet afgestemd', w.afgestemd ? 'ja' : 'nee') + optie('ja', 'Afgestemd', w.afgestemd ? 'ja' : 'nee') + '</select></label></div>' : '') +
      '<p class="klein">De oorspronkelijke relatie blijft in het basismodel bewaard.</p>' +
      '<div class="rij"><button class="knop primair" data-sc="tear-opslaan">Tear opslaan</button>' + (t ? '<button class="knop gevaar" data-sc="tear-weg">Tear verwijderen</button>' : '') + '<button class="knop" data-sc="tear-annuleer">Sluiten</button></div>';
    p.innerHTML = h;
  }

  function vergelijkPaneel(s) {
    const a = m.analyse, bv = a.blokken.filter(b => b.leden.length > 1);
    const kol = m.scenarios.map(x => ({ x, z: x.analyse ? SC.samenvatting(m, x) : null, st: SC.status(m, x) }));
    const kop = '<th>Kengetal</th><th class="num">Basis</th>' + kol.map(k => '<th class="num' + (k.x.id === s.id ? ' huidig' : '') + '">' + k.x.id + (k.st.status === 'verouderd' ? ' <span class="label-let" style="padding:1px 5px">verouderd</span>' : '') + '</th>').join('');
    const rij = (label, basis, f, klein) => '<tr><td>' + label + '</td><td class="num">' + basis + '</td>' + kol.map(k => '<td class="num' + (k.x.id === s.id ? ' huidig' : '') + '">' + (k.z ? f(k.z) : '—') + '</td>').join('') + '</tr>' + (klein ? '<tr class="sub"><td></td><td class="num klein">' + klein[0] + '</td>' + kol.map(k => '<td class="num klein' + (k.x.id === s.id ? ' huidig' : '') + '">' + (k.z ? klein[1](k.z) : '') + '</td>').join('') + '</tr>' : '');
    const bOrd = a.volgorde, sOrd = s.analyse.volgorde;
    const verschoven = sOrd.map((id, i) => ({ id, van: bOrd.indexOf(id) + 1, naar: i + 1 })).filter(x => x.van !== x.naar);
    return '<div class="paneel"><div class="rij tussen"><h2>Vergelijken met de basis</h2><span class="klein">Basis = DSM analyse zonder tears</span></div><div class="tabelkader"><table class="lijst vergelijk-sc"><thead><tr>' + kop + '</tr></thead><tbody>' +
      rij('Tears', 0, z => z.tears + (z.ongeldig ? ' <span class="label-fout" style="padding:1px 5px">' + z.ongeldig + ' ongeldig</span>' : '')) +
      rij('Terugkoppelingen', a.matenVoorgesteld.terugkoppelingen, z => z.terugkoppelingen) +
      rij('… met wisseling van verantwoordelijke', a.matenVoorgesteld.metWissel, z => z.metWissel) +
      rij('Totale terugkoppelafstand', a.matenVoorgesteld.totaleAfstand, z => z.totaleAfstand) +
      rij('Iteratieblokken (≥ 2 activiteiten)', bv.length, z => z.blokken, [bv.map(b => b.leden.join(', ')).join(' · ') || '—', z => z.blokTekst.join(' · ') || '—']) +
      rij('Activiteiten in grootste blok', a.grootsteBlok, z => z.grootsteBlok) +
      rij('Gekozen opties', '—', z => z.keuzes ? z.keuzes + ' (' + z.weggevallen + ' activiteit(en) vervallen)' : '—') +
      rij('B-tears niet afgestemd', '—', z => z.bOpen ? '<b style="color:#8A4B00">' + z.bOpen + '</b>' : 0) +
      rij('Controlemomenten vastgelegd', '—', z => z.controles) +
      '</tbody></table></div>' +
      '<p class="klein"><b>Volgorde van ' + s.id + ' tegenover de basis:</b> ' + (verschoven.length ? verschoven.map(x => '<span class="mono">' + x.id + '</span> ' + x.van + ' → ' + x.naar).join(' · ') : 'zelfde volgorde als de basis.') + '</p>' +
      '<p class="klein">Ook hier gaat het om structurele kengetallen, niet om uren of doorlooptijd.</p></div>';
  }

  function leesTearForm() {
    const g = { van: ui.tearSel.van, naar: ui.tearSel.naar };
    document.querySelectorAll('#tear-paneel [data-tv]').forEach(el => { g[el.dataset.tv] = el.dataset.tv === 'afgestemd' ? el.value === 'ja' : el.value; });
    return g;
  }

  inhoud.addEventListener('click', e => {
    if (ui.tab !== 'scenarios') return;
    const kies = e.target.closest('[data-sc-kies]');
    if (kies) { ui.scenId = kies.dataset.scKies; ui.tearSel = null; renderScenarios(); return; }
    const tk = e.target.closest('[data-tear-kies]');
    if (tk) { const [van, naar] = tk.dataset.tearKies.split('>'); ui.tearSel = { van, naar }; renderScenarios(); return; }
    const td = e.target.closest('#sk td');
    if (td) {
      const s = huidigScenario(), volg = scenarioVolgorde(s), i = +td.dataset.i, j = +td.dataset.j;
      if (i === j || !M.vindRelatie(m, volg[j], volg[i])) return;
      ui.tearSel = { van: volg[j], naar: volg[i] };
      markeerSelectie($('#sk table'), i, j); renderTearPaneel(s, volg); return;
    }
    const b = e.target.closest('[data-sc]'); if (!b) return;
    const actie = b.dataset.sc, s = huidigScenario();
    if (actie === 'nieuw') {
      const bron = $('#sc-bron') ? $('#sc-bron').value : '';
      const n = SC.nieuwScenario(m, bron ? '' : 'Scenario ' + m.volgendeScenario, bron || null);
      SC.bereken(m, n); ui.scenId = n.id; ui.tearSel = null; na(); renderScenarios(); toonOk('Scenario ' + n.id + ' gemaakt' + (bron ? ' als kopie van ' + bron : '') + '.');
    } else if (actie === 'kopie') {
      const n = SC.nieuwScenario(m, '', s.id); SC.bereken(m, n); ui.scenId = n.id; ui.tearSel = null; na(); renderScenarios(); toonOk('Kopie gemaakt: ' + n.id + '.');
    } else if (actie === 'weg') {
      if (!confirm('Scenario ' + s.id + ' "' + s.naam + '" verwijderen, met ' + s.tears.length + ' tear(s)? Het basismodel blijft ongewijzigd.')) return;
      SC.verwijderScenario(m, s.id); ui.scenId = null; ui.tearSel = null; na(); renderScenarios();
    } else if (actie === 'herbereken') {
      SC.berekenAlle(m); na(); renderScenarios(); toonOk('Scenario\'s opnieuw berekend op invoerversie ' + m.invoerversie + '.');
    } else if (actie === 'tear-opslaan') {
      const f = SC.zetTear(m, s.id, leesTearForm());
      if (f) { toonFouten([f]); return; }
      wisMeldingen(); SC.bereken(m, s); na(); renderScenarios(); toonOk('Tear ' + ui.tearSel.van + ' → ' + ui.tearSel.naar + ' opgeslagen; ' + s.id + ' is opnieuw berekend.');
    } else if (actie === 'tear-weg') {
      const { van, naar } = ui.tearSel; SC.wisTear(m, s.id, van, naar); SC.bereken(m, s); ui.tearSel = null; na(); renderScenarios(); toonOk('Tear ' + van + ' → ' + naar + ' verwijderd.');
    } else if (actie === 'tear-annuleer') {
      ui.tearSel = null; renderScenarios();
    }
  });
  inhoud.addEventListener('change', e => {
    if (ui.tab === 'scenarios' && e.target.hasAttribute('data-sc-naam')) { SC.hernoem(m, ui.scenId, e.target.value); na(); renderScenarios(); }
    if (ui.tab === 'scenarios' && e.target.hasAttribute('data-sc-keuze')) {
      const s = huidigScenario(); SC.zetKeuze(m, s.id, e.target.dataset.scKeuze, e.target.value); SC.bereken(m, s); ui.tearSel = null; na(); renderScenarios();
      toonOk(e.target.value ? 'In ' + s.id + ' is gekozen voor ' + e.target.selectedOptions[0].textContent + '; het scenario is opnieuw berekend.' : 'In ' + s.id + ' tellen weer alle opties mee.');
    }
  });

  /* ================= INTERVENTIES ================= */
  /* Logboek van maatregelen om iteratie en rework te beperken (naar het voorbeeld van de assessmentplanner). */
  const STATUSKLASSE = { 'Akkoord': 's-ok', 'In afwachting': 's-wacht', 'Niet akkoord': 's-niet', 'Vervallen': 's-verv' };
  const vandaag = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const datumNl = d => (/^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d.slice(8, 10) + '-' + d.slice(5, 7) + '-' + d.slice(0, 4) : (d || ''));
  const SOORTNAAM = { act: 'Activiteit', rel: 'Relatie', blok: 'Iteratieblok', kp: 'Keuzepunt', scen: 'Scenario' };
  function betreftKeuzes() {
    const k = [];
    m.activiteiten.forEach(a => k.push({ soort: 'act', naam: a.id, tekst: a.id + ' ' + a.naam }));
    const pos = {}; m.activiteiten.forEach((a, i) => { pos[a.id] = i; });
    m.relaties.slice().sort((x, y) => (pos[x.naar] - pos[y.naar]) || (pos[x.van] - pos[y.van])).forEach(r => k.push({ soort: 'rel', naam: r.van + '>' + r.naar, tekst: 'relatie ' + r.van + ' → ' + r.naar + ' (' + naam(r.naar) + ' heeft iets nodig van ' + naam(r.van) + ')' }));
    if (m.analyse) m.analyse.blokken.filter(b => b.leden.length > 1).forEach(b => k.push({ soort: 'blok', naam: b.leden.join(' '), tekst: 'blok ' + b.leden.join(' ') + ' (' + b.id + ')' }));
    K.keuzepunten(m).forEach(x => k.push({ soort: 'kp', naam: x.id, tekst: 'keuzepunt ' + x.id + (x.vraag ? ' (' + x.vraag + ')' : ' ' + naam(x.id)) }));
    m.scenarios.forEach(x => k.push({ soort: 'scen', naam: x.id, tekst: 'scenario ' + x.id + ' ' + x.naam }));
    return k;
  }
  function ivChip(b, weg) {
    const tekst = b.soort === 'act' ? b.naam + ' ' + naam(b.naam) : b.soort === 'rel' ? b.naam.replace('>', ' → ') : b.soort === 'blok' ? 'blok ' + b.naam : b.soort === 'kp' ? '◆ ' + b.naam : b.naam + ((SC.vindScenario(m, b.naam) || {}).naam ? ' ' + SC.vindScenario(m, b.naam).naam : '');
    return '<span class="ivchip c-' + b.soort + '" title="' + SOORTNAAM[b.soort] + '">' + esc(tekst) + (weg !== undefined ? ' <button class="chipweg" data-ivchipweg="' + weg + '" aria-label="' + esc(tekst) + ' weghalen">×</button>' : '') + '</span>';
  }
  /* Effect in de huidige analyse, zodat je ziet of een maatregel iets heeft opgeleverd. */
  function ivEffect(iv) {
    const a = m.analyse, uit = [];
    iv.betreft.forEach(b => {
      if (b.soort === 'rel') {
        const [van, naar] = b.naam.split('>'), r = M.vindRelatie(m, van, naar);
        if (!r) { uit.push(b.naam.replace('>', ' → ') + ': relatie bestaat niet meer'); return; }
        if (a) { const d = a.volgorde.indexOf(van) - a.volgorde.indexOf(naar); uit.push(b.naam.replace('>', ' → ') + (d > 0 ? ': nu terugkoppeling (afstand ' + d + ')' : ': nu onder de diagonaal')); }
        const t = m.scenarios.filter(sc => SC.vindTear(sc, van, naar)).map(sc => sc.id);
        if (t.length) uit.push('tear in ' + t.join(', '));
      } else if (b.soort === 'blok' && a) {
        const leden = b.naam.split(' '), nu = a.blokken.find(x => x.leden.length > 1 && leden.every(l => x.leden.includes(l)));
        uit.push('blok ' + b.naam + (nu ? (nu.leden.length === leden.length ? ': bestaat nog (' + nu.id + ')' : ': nu deel van ' + nu.id + ' (' + nu.leden.length + ' activiteiten)') : ': bestaat niet meer in de basis'));
      } else if (b.soort === 'scen' && a) {
        const sc = SC.vindScenario(m, b.naam); if (!sc) { uit.push(b.naam + ': scenario bestaat niet meer'); return; }
        if (!sc.analyse) SC.bereken(m, sc);
        const z = SC.samenvatting(m, sc);
        uit.push(sc.id + ': ' + z.terugkoppelingen + ' terugkoppeling(en) (basis ' + a.matenVoorgesteld.terugkoppelingen + '), ' + z.blokken + ' blok(ken) (basis ' + a.aantalIteratieblokken + ')');
      } else if (b.soort === 'act') {
        if (!M.vind(m, b.naam)) { uit.push(b.naam + ': activiteit bestaat niet meer'); return; }
        if (a) { const bl = a.blokken.find(x => x.leden.length > 1 && x.leden.includes(b.naam)); if (bl) uit.push(b.naam + ' zit in ' + bl.id); }
      }
    });
    return uit.join(' · ');
  }
  function ivFormLeeg() { return { datum: vandaag(), maatregel: '', betreft: [], wat: '', reden: '', overlegdMet: '', status: 'In afwachting' }; }
  function interventieTabel(lijst, metKnoppen) {
    if (!lijst.length) return '<p class="klein">Nog geen interventies vastgelegd.</p>';
    return '<div class="tabelkader"><table class="lijst ivlijst"><thead><tr><th style="width:95px">Datum</th><th style="width:170px">Maatregel</th><th style="width:240px">Betreft</th><th>Wat is aangepast of voorgesteld</th><th style="width:170px">Overlegd met</th><th style="width:115px">Status</th>' + (metKnoppen ? '<th style="width:50px"></th>' : '') + '</tr></thead><tbody id="iv-rijen">' +
      lijst.map(iv => {
        const zoek = [iv.id, datumNl(iv.datum), iv.maatregel, M.betreftTekst(m, iv.betreft), iv.wat, iv.reden, iv.overlegdMet, iv.status].join(' ').toLowerCase(), eff = ivEffect(iv);
        return '<tr data-zoek="' + esc(zoek) + '"' + (iv.status === 'Vervallen' ? ' class="vervallen"' : '') + '><td>' + esc(datumNl(iv.datum)) + '<div class="klein mono">' + iv.id + '</div></td><td>' + esc(iv.maatregel || '—') + '</td><td>' + iv.betreft.map(b => ivChip(b)).join(' ') + '</td><td>' + esc(iv.wat) +
          (iv.reden ? '<div class="ivreden"><b>Reden:</b> ' + esc(iv.reden) + '</div>' : '') + (eff ? '<div class="ivgevolg">Nu: ' + esc(eff) + '</div>' : '') + '</td><td>' + esc(iv.overlegdMet) + '</td><td><span class="ivstatus ' + STATUSKLASSE[iv.status] + '">' + esc(iv.status) + '</span></td>' +
          (metKnoppen ? '<td><button class="knop klein-k" data-ivbewerk="' + iv.id + '" title="Aanpassen of verwijderen" aria-label="Interventie ' + iv.id + ' aanpassen">✎</button></td>' : '') + '</tr>';
      }).join('') + '</tbody></table></div>';
  }
  const ivGesorteerd = () => (m.interventies || []).slice().sort((a, b) => (b.datum || '').localeCompare(a.datum || '') || b.id.localeCompare(a.id));
  function renderInterventies() {
    if (!ui.ivForm) ui.ivForm = ivFormLeeg();
    const f = ui.ivForm, bew = ui.ivBewerk, lijst = ivGesorteerd();
    const tel = {}; M.STATUSSEN.forEach(x => { tel[x] = lijst.filter(y => y.status === x).length; });
    inhoud.innerHTML =
      '<section class="paneel" style="flex:1 1 100%"><h2>' + (bew ? 'Interventie ' + bew + ' aanpassen' : 'Interventie vastleggen') + '</h2>' +
      '<p class="klein">Leg vast welke maatregel je hebt genomen of voorgesteld om iteratie en rework te beperken, bijvoorbeeld bij een iteratieblok of een lange terugkoppeling. Kies bij <b>Betreft</b> een of meer activiteiten, relaties, iteratieblokken, keuzepunten of scenario\'s: typ om te zoeken en druk op Enter of +, of klik <b>Kiezen…</b> om er meerdere tegelijk aan te vinken. Leg ook vast wat <b>niet akkoord</b> of <b>vervallen</b> is: dan zie je later welke opties al bekeken zijn.' + (m.analyse ? '' : ' Voer eerst de analyse uit om ook iteratieblokken te kunnen kiezen.') + '</p>' +
      '<div class="ivform">' +
      '<label>Datum overleg<input type="date" id="iv-datum" value="' + esc(f.datum) + '"></label>' +
      '<label>Maatregel<select id="iv-maatregel"><option value="">— kies —</option>' + M.MAATREGELEN.map(x => '<option' + (f.maatregel === x ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select></label>' +
      '<div class="ivlabel"><span>Betreft</span><div class="ivchips" id="iv-chips"><span id="iv-chiplijst" class="ivchiplijst">' + f.betreft.map((b, i) => ivChip(b, i)).join('') + '</span><span class="ivkies"><input id="iv-betreft" list="iv-keuzes" placeholder="typ om te zoeken…" autocomplete="off"><button class="knop klein-k" id="iv-betreft-knop" aria-label="Toevoegen" title="Getypte keuze toevoegen">+</button><button class="knop klein-k" id="iv-kiezer-knop" aria-expanded="' + !!ui.ivKiezer + '" title="Meerdere tegelijk aanvinken">Kiezen…</button></span></div>' +
      '<datalist id="iv-keuzes">' + betreftKeuzes().map(x => '<option value="' + esc(x.tekst) + '"></option>').join('') + '</datalist></div>' +
      '<label>Wat is aangepast of voorgesteld<textarea id="iv-wat" rows="2">' + esc(f.wat) + '</textarea></label>' +
      '<label>Reden<textarea id="iv-reden" rows="2" placeholder="waarom nodig, of waarom (niet) akkoord">' + esc(f.reden) + '</textarea></label>' +
      '<label>Overlegd met<input id="iv-overleg" value="' + esc(f.overlegdMet) + '" placeholder="namen of rollen"></label>' +
      '<label>Status<select id="iv-status">' + M.STATUSSEN.map(x => '<option' + (f.status === x ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></label>' +
      '</div>' + (ui.ivKiezer ? ivKiezerHtml() : '') + '<div class="rij" style="margin-top:10px"><button class="knop primair" id="iv-opslaan">' + (bew ? 'Wijziging opslaan' : 'Toevoegen') + '</button>' +
      (bew ? '<button class="knop" id="iv-annuleer">Annuleren</button><button class="knop gevaar" id="iv-verwijder">Verwijderen</button>' : '') +
      '<span class="klein">Wordt bewaard in de browser en in het werkbestand (tabblad Interventies). Uitleg per maatregel staat in de helpfunctie.</span></div></section>' +
      '<section class="paneel" style="flex:1 1 100%"><div class="rij tussen"><div><h2>Interventies</h2><span class="klein">' + lijst.length + ' interventie(s) · nieuwste bovenaan' + (lijst.length ? ' · ' + M.STATUSSEN.filter(x => tel[x]).map(x => tel[x] + ' ' + x.toLowerCase()).join(', ') : '') + '</span></div>' +
      '<label class="rij klein">Filter <input id="iv-zoek" type="search" value="' + esc(ui.ivZoek || '') + '" placeholder="maatregel, ID, activiteit, persoon of status" style="width:280px"></label></div>' +
      interventieTabel(lijst, true) + '<p class="klein">De regel "Nu:" laat zien hoe het betreffende onderdeel er in de huidige analyse voor staat, zodat je kunt zien of een maatregel effect heeft gehad.</p></section>';
    ivFilter(); if (ui.ivKiezer) ivKiezerFilter();
  }
  function ivKiezerHtml() {
    const k = betreftKeuzes(), f = ui.ivForm, aan = (x, n) => f.betreft.some(b => b.soort === x && b.naam === n);
    const groep = (soort, titel) => { const l = k.filter(x => x.soort === soort); if (!l.length) return ''; return '<div class="ivgroep"><div class="rij tussen"><b class="klein">' + titel + '</b><span><button class="linkknop" data-ivgroep="' + soort + '" data-aan="1">zichtbare aan</button> · <button class="linkknop" data-ivgroep="' + soort + '" data-aan="0">uit</button></span></div><div class="ivvinken">' +
      l.map(x => '<label class="vinkje" data-ivzoek="' + esc(x.tekst.toLowerCase()) + '"><input type="checkbox" data-ivkies="' + soort + '|' + esc(x.naam) + '"' + (aan(soort, x.naam) ? ' checked' : '') + '> ' + esc(x.tekst) + '</label>').join('') + '</div></div>'; };
    return '<div class="ivkiezer" id="iv-kiezer"><div class="rij tussen"><label class="rij klein">Zoeken <input id="iv-kiezer-zoek" type="search" value="' + esc(ui.ivKiezerZoek || '') + '" placeholder="ID of naam" style="width:240px"></label><button class="knop klein-k" id="iv-kiezer-dicht">Klaar</button></div>' +
      '<div class="ivgroepen">' + groep('act', 'Activiteiten') + groep('rel', 'Relaties') + groep('blok', 'Iteratieblokken') + groep('kp', 'Keuzepunten') + groep('scen', "Scenario's") + '</div></div>';
  }
  function ivKiezerFilter() { const q = (ui.ivKiezerZoek || '').trim().toLowerCase(); document.querySelectorAll('#iv-kiezer [data-ivzoek]').forEach(l => { l.style.display = !q || l.dataset.ivzoek.includes(q) ? '' : 'none'; }); }
  function ivChipsVernieuw() {
    const c = $('#iv-chiplijst'); if (c) c.innerHTML = ui.ivForm.betreft.map((b, i) => ivChip(b, i)).join('');
    document.querySelectorAll('#iv-kiezer [data-ivkies]').forEach(cb => { const [x, n] = cb.dataset.ivkies.split('|'); cb.checked = ui.ivForm.betreft.some(b => b.soort === x && b.naam === n); });
  }
  function ivZet(soort, nm, aan) { const l = ui.ivForm.betreft, i = l.findIndex(b => b.soort === soort && b.naam === nm); if (aan && i < 0) l.push({ soort, naam: nm }); if (!aan && i >= 0) l.splice(i, 1); }
  function ivFilter() { const q = (ui.ivZoek || '').trim().toLowerCase(); document.querySelectorAll('#iv-rijen tr').forEach(tr => { tr.style.display = !q || tr.dataset.zoek.includes(q) ? '' : 'none'; }); }
  function ivLeesForm() {
    const f = ui.ivForm; if (!f) return;
    const v = id => { const e = document.getElementById(id); return e ? e.value : ''; };
    f.datum = v('iv-datum'); f.maatregel = v('iv-maatregel'); f.wat = v('iv-wat').trim(); f.reden = v('iv-reden').trim(); f.overlegdMet = v('iv-overleg').trim(); f.status = v('iv-status') || f.status;
  }
  const zoekKeuze = t => { t = t.trim().toLowerCase(); const k = betreftKeuzes(); return k.find(x => x.tekst.toLowerCase() === t) || k.find(x => x.naam.toLowerCase() === t) || k.find(x => x.tekst.toLowerCase().startsWith(t)); };
  function ivVoegBetreftToe() {
    const inp = $('#iv-betreft'); if (!inp) return;
    const t = inp.value.trim(); if (!t) return;
    const k = zoekKeuze(t);
    if (!k) { toonFouten([{ bron: 'Interventie, betreft', melding: '"' + t + '" staat niet in het model.', herstel: 'Kies een activiteit, relatie, iteratieblok, keuzepunt of scenario uit de lijst die verschijnt als je typt.' }]); return; }
    ivLeesForm(); ivZet(k.soort, k.naam, true);
    renderInterventies(); const n = $('#iv-betreft'); if (n) n.focus();
  }
  /* Snelknop vanuit DSM analyse of Scenario's: nieuw formulier met "betreft" al ingevuld. */
  inhoud.addEventListener('click', e => {
    const b = e.target.closest('[data-naar-iv]'); if (!b) return;
    const [soort, nm] = b.dataset.naarIv.split('|');
    ui.ivBewerk = null; ui.ivKiezer = false; ui.ivForm = ivFormLeeg(); ui.ivForm.betreft.push({ soort, naam: nm });
    if (soort === 'rel' && m.analyse) { const [van, naar] = nm.split('>'); const bl = m.analyse.blokken.find(x => x.leden.length > 1 && x.leden.includes(van) && x.leden.includes(naar)); if (bl) ui.ivForm.betreft.push({ soort: 'blok', naam: bl.leden.join(' ') }); }
    naarTab('interventies'); window.scrollTo(0, 0);
  });
  inhoud.addEventListener('click', e => {
    if (ui.tab !== 'interventies') return;
    const t = e.target, d = sel => t.closest(sel);
    if (t.id === 'iv-betreft-knop') { ivVoegBetreftToe(); return; }
    const cw = d('[data-ivchipweg]'); if (cw) { e.preventDefault(); ivLeesForm(); ui.ivForm.betreft.splice(+cw.dataset.ivchipweg, 1); ivChipsVernieuw(); return; }
    if (t.id === 'iv-kiezer-knop') { e.preventDefault(); ivLeesForm(); ui.ivKiezer = !ui.ivKiezer; renderInterventies(); return; }
    if (t.id === 'iv-kiezer-dicht') { ivLeesForm(); ui.ivKiezer = false; renderInterventies(); return; }
    const gr = d('[data-ivgroep]');
    if (gr) { e.preventDefault(); document.querySelectorAll('#iv-kiezer [data-ivkies^="' + gr.dataset.ivgroep + '|"]').forEach(cb => { if (cb.closest('label').style.display !== 'none') { const [x, n] = cb.dataset.ivkies.split('|'); ivZet(x, n, gr.dataset.aan === '1'); } }); ivChipsVernieuw(); return; }
    const bw = d('[data-ivbewerk]');
    if (bw) { const iv = (m.interventies || []).find(x => x.id === bw.dataset.ivbewerk); if (iv) { ui.ivBewerk = iv.id; ui.ivForm = JSON.parse(JSON.stringify(iv)); renderInterventies(); window.scrollTo(0, 0); } return; }
    if (t.id === 'iv-annuleer') { ui.ivBewerk = null; ui.ivForm = null; ui.ivKiezer = false; renderInterventies(); return; }
    if (t.id === 'iv-verwijder') { if (confirm('Interventie ' + ui.ivBewerk + ' verwijderen?')) { M.verwijderInterventie(m, ui.ivBewerk); ui.ivBewerk = null; ui.ivForm = null; na(); renderInterventies(); toonOk('Interventie verwijderd.'); } return; }
    if (t.id === 'iv-opslaan') {
      ivLeesForm(); const f = ui.ivForm;
      const rest = $('#iv-betreft') ? $('#iv-betreft').value.trim() : '';
      if (rest) { const kz = zoekKeuze(rest); if (kz) ivZet(kz.soort, kz.naam, true); }
      const fout = [];
      if (!f.datum) fout.push({ bron: 'Interventie', melding: 'Er is geen datum ingevuld.', herstel: 'Vul de datum van het overleg in.' });
      if (!f.wat) fout.push({ bron: 'Interventie', melding: '"Wat is aangepast of voorgesteld" is leeg.', herstel: 'Beschrijf kort de maatregel.' });
      if (fout.length) { toonFouten(fout); return; }
      if (ui.ivBewerk) { M.wijzigInterventie(m, ui.ivBewerk, f); toonOk('Interventie ' + ui.ivBewerk + ' aangepast.'); }
      else { const n = M.voegInterventieToe(m, f); toonOk('Interventie ' + n.id + ' vastgelegd.'); }
      ui.ivBewerk = null; ui.ivForm = null; ui.ivKiezer = false; na(); renderInterventies(); window.scrollTo(0, 0);
    }
  });
  inhoud.addEventListener('change', e => {
    if (ui.tab !== 'interventies') return;
    const cb = e.target.closest('[data-ivkies]'); if (cb) { const [x, n] = cb.dataset.ivkies.split('|'); ivLeesForm(); ivZet(x, n, cb.checked); ivChipsVernieuw(); }
  });
  inhoud.addEventListener('input', e => {
    if (ui.tab !== 'interventies') return;
    if (e.target.id === 'iv-zoek') { ui.ivZoek = e.target.value; ivFilter(); }
    if (e.target.id === 'iv-kiezer-zoek') { ui.ivKiezerZoek = e.target.value; ivKiezerFilter(); }
  });
  inhoud.addEventListener('keydown', e => { if (ui.tab === 'interventies' && e.target.id === 'iv-betreft' && e.key === 'Enter') { e.preventDefault(); ivVoegBetreftToe(); } });

  /* ================= EXPORT & AFDRUKKEN ================= */
  const AFDRUKDELEN = [
    ['samenvatting', 'Samenvatting'], ['activiteiten', 'Activiteitenlijst'], ['relaties', 'Relatielijst'],
    ['oorspronkelijk', 'DSM oorspronkelijke volgorde'], ['voorgesteld', 'DSM voorgestelde volgorde'], ['optimalisatie', 'Optimalisatie per blok'],
    ['vergelijking', 'Vergelijking en parallelle mogelijkheden'], ['keuzepunten', 'Keuzepunten'], ['scenarios', "Scenario's & tears"], ['interventies', 'Interventies'], ['legenda', 'Legenda en leeswijzer']];
  const RESULTAAT = ['samenvatting', 'voorgesteld', 'vergelijking'];
  ui.afdruk = ui.afdruk || { samenvatting: true, activiteiten: false, relaties: false, oorspronkelijk: false, voorgesteld: true, optimalisatie: true, vergelijking: true, keuzepunten: true, scenarios: true, interventies: true, legenda: true };

  function afdrukMatrix(volg, opties, blokbron) {
    const cel = Math.max(11, Math.min(26, Math.floor(720 / Math.max(volg.length, 1))));
    return '<div class="matrixkader afdrukmatrix" data-afdrukvolg="' + volg.join(' ') + '" data-blokbron="' + (blokbron || 'basis') + '" style="--cel:' + cel + 'px">' + bouwMatrix(volg, opties).replace('<table class="dsm', '<table style="--cel:' + cel + 'px;--celtekst:' + (cel >= 20 ? 11 : 9) + 'px" class="dsm') + '</div>';
  }
  const kengetalTabel = (kol, rijen) => '<table class="lijst"><thead><tr><th>Kengetal</th>' + kol.map(k => '<th class="num">' + k + '</th>').join('') + '</tr></thead><tbody>' +
    rijen.map(r => '<tr><td>' + r[0] + '</td>' + r.slice(1).map(v => '<td class="num">' + v + '</td>').join('') + '</tr>').join('') + '</tbody></table>';

  /* De afdrukdatum en -tijd is het moment van afdrukken, niet het moment waarop de voorvertoning werd opgebouwd. */
  function werkAfdruktijdBij() { const t = new Date().toLocaleString('nl-NL'); document.querySelectorAll('.afdruktijd').forEach(e => { e.textContent = t; }); }
  window.addEventListener('beforeprint', werkAfdruktijdBij);

  function renderRapport() {
    const a = m.analyse, datum = new Date().toLocaleString('nl-NL'), k = ui.afdruk;
    const actueel = a && a.structuurversie === m.structuurversie && a.instellingenversie === m.instellingenversie;
    const tijd = '<span class="afdruktijd">' + esc(datum) + '</span>';
    const bronBasis = esc(M.projectRegel(m)) + ' · invoerversie ' + m.invoerversie + (a ? ' · analyse op invoerversie ' + a.invoerversie + (actueel ? '' : ' (verouderd)') : '') + ' · afgedrukt op ' + tijd;
    const p = m.project || {};
    let n = 0, h = '<div class="afdrukprojectkop"><h1>' + esc(m.naam) + '</h1><dl class="afdrukproject">' +
      '<dt>Projectnaam</dt><dd>' + esc(m.naam) + '</dd><dt>Versie</dt><dd>' + esc(p.versie || '—') + (p.datum ? ' van ' + esc(M.datumNl(p.datum)) : '') + '</dd>' +
      '<dt>Status</dt><dd><span class="projectpil st-' + esc((p.status || 'Concept').toLowerCase()) + '">' + esc(p.status || 'Concept') + '</span></dd><dt>Eigenaar</dt><dd>' + esc(p.eigenaar || '—') + '</dd>' +
      (p.omschrijving ? '<dt>Omschrijving</dt><dd class="omschrijving">' + esc(p.omschrijving).replace(/\n/g, '<br>') + '</dd>' : '') +
      '<dt>Afgedrukt op</dt><dd>' + tijd + '</dd></dl></div>';
    /* Elk onderdeel begint op een nieuw blad, ook het eerste na de projectgegevens. Alleen de samenvatting mag direct onder de projectgegevens staan. */
    n = 1;
    const kop = (titel, bron, zelfdeBlad) => '<div' + (n++ && !zelfdeBlad ? ' class="pagina-breuk"' : '') + '><h2>' + titel + '</h2><div class="bron">' + (bron || bronBasis) + '</div></div>';
    const geenA = '<p class="klein">Nog geen analyse. Klik rechtsboven op <b>Analyse uitvoeren</b>.</p>';
    const bi = a ? blokInfo(a) : null;
    const mo = a && a.matenOorspronkelijk, mv = a && a.matenVoorgesteld;
    if (k.samenvatting) {
      h += kop('Samenvatting — ' + esc(m.naam), null, true);
      h += '<p>' + m.activiteiten.length + ' activiteiten · ' + m.relaties.length + ' relaties' + (m.scenarios.length ? ' · ' + m.scenarios.length + ' scenario(\'s)' : '') + '.</p>';
      if (a) {
        h += kengetalTabel(['Oorspronkelijk', 'Voorgesteld'], [['Terugkoppelingen', mo.terugkoppelingen, mv.terugkoppelingen], ['… met wisseling van verantwoordelijke', mo.metWissel, mv.metWissel], ['Totale terugkoppelafstand', mo.totaleAfstand, mv.totaleAfstand], ['Harde voorwaarden geschonden', mo.hardeSchendingen, mv.hardeSchendingen], ['Iteratieblokken (≥ 2 activiteiten)', a.aantalIteratieblokken, a.aantalIteratieblokken], ['Activiteiten in grootste blok', a.grootsteBlok, a.grootsteBlok]]) +
          '<p class="klein">Uitkomst: <b>' + (a.bewezen ? 'Optimaal — bewezen' : 'Beste gevonden — niet bewezen') + '</b> voor de doelvolgorde.' + (actueel ? '' : ' <b>Let op:</b> de analyse is verouderd; voer hem opnieuw uit voor een actuele afdruk.') + '</p>';
        const meld = [];
        a.tegenspraken.forEach(t => meld.push('Harde tegenspraak: ' + t.leden.join(' ↔ ') + '.'));
        K.keuzepunten(m).forEach(x => x.meldingen.forEach(y => meld.push(y.bron + ': ' + y.melding)));
        if (meld.length) h += '<p class="klein"><b>Meldingen:</b></p><ul class="klein">' + meld.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>';
      } else h += geenA;
    }
    if (k.activiteiten) {
      h += kop('Activiteiten', bronBasis + ' · in de oorspronkelijke volgorde');
      h += '<table class="lijst"><thead><tr><th class="num">#</th><th>ID</th><th>Activiteit</th><th>Verantwoordelijke</th></tr></thead><tbody>' +
        m.activiteiten.map((x, i) => '<tr><td class="num">' + (i + 1) + '</td><td class="mono"><b>' + x.id + '</b></td><td>' + esc(x.naam) + '</td><td>' + esc(x.eigenaar || '') + '</td></tr>').join('') + '</tbody></table>';
    }
    if (k.relaties) {
      const p0 = {}; m.activiteiten.forEach((x, i) => { p0[x.id] = i; });
      h += kop('Relaties', bronBasis + ' · ontvanger heeft iets nodig van leverancier');
      h += '<table class="lijst"><thead><tr><th>Ontvanger</th><th>Leverancier</th><th>Soort</th><th>Label</th><th>Welke informatie</th><th>Zekerheid</th><th>Frequentie</th><th>Bron</th></tr></thead><tbody>' +
        m.relaties.slice().sort((x, y) => (p0[x.naar] - p0[y.naar]) || (p0[x.van] - p0[y.van])).map(r => '<tr><td><span class="mono"><b>' + r.naar + '</b></span> ' + esc(naam(r.naar)) + '</td><td><span class="mono"><b>' + r.van + '</b></span> ' + esc(naam(r.van)) + '</td><td>' + chipSoort(r.soort, 'vertical-align:middle') + ' ' + SOORTEN[r.soort].kort + '</td><td>' + (r.label ? (l => '<b style="color:#' + l.kleur + '">' + l.letter + '</b> ' + esc(l.naam))(M.vindLabel(m, r.label)) : '') + '</td><td>' + esc(r.info || '') + '</td><td>' + esc(r.zekerheid || '') + '</td><td>' + esc(r.frequentie || '') + '</td><td>' + esc(r.bron || '') + '</td></tr>').join('') + '</tbody></table>';
    }
    if (k.oorspronkelijk) h += kop('DSM — oorspronkelijke volgorde', bronBasis + ' · in de volgorde van de activiteitenlijst · rij = ontvanger, kolom = leverancier') + (a ? afdrukMatrix(huidigeVolgorde(a.oorspronkelijk), { blokKolom: true, blokVan: bi.blokVan, grootBlok: bi.grootBlok, markeerTerug: true }) : geenA);
    if (k.voorgesteld) h += kop('DSM — voorgestelde volgorde', bronBasis + ' · iteratieblokken (Tarjan) geordend en binnen elk blok geoptimaliseerd · rij = ontvanger, kolom = leverancier') + (a ? afdrukMatrix(huidigeVolgorde(a.volgorde), { blokKolom: true, blokVan: bi.blokVan, grootBlok: bi.grootBlok, markeerTerug: true }) : geenA);
    if (k.optimalisatie) {
      h += kop('Optimalisatie per blok');
      h += a ? (a.aantalIteratieblokken ? '<table class="lijst"><thead><tr><th>Blok</th><th class="num">Aantal</th><th>Volgorde in het blok</th><th>Uitkomst</th><th>Methode</th><th>Toelichting</th></tr></thead><tbody>' +
        a.blokken.filter(b => b.leden.length > 1).map(b => '<tr><td class="mono"><b>' + b.id + '</b></td><td class="num">' + b.leden.length + '</td><td class="mono">' + (b.volgorde || b.leden).join(' → ') + '</td><td>' + (b.bewezen ? '<span class="label-ok">Optimaal — bewezen</span>' : '<span class="label-let">Beste gevonden — niet bewezen</span>') + '</td><td>' + esc(b.methode || '') + '</td><td>' + esc(b.reden || '') + '</td></tr>').join('') + '</tbody></table>' : '<p class="klein">Geen iteratieblokken: de volgorde is zonder terugkoppelingen te maken.</p>') : geenA;
    }
    if (k.vergelijking) {
      h += kop('Vergelijking en parallelle mogelijkheden');
      if (a) {
        const d = (x, y) => { const v = y - x; return v < 0 ? '<b style="color:#0F6E56">' + v + '</b>' : v > 0 ? '<b style="color:#B42318">+' + v + '</b>' : '0'; };
        h += kengetalTabel(['Oorspronkelijk', 'Voorgesteld', 'Verschil'], [['Terugkoppelingen', mo.terugkoppelingen, mv.terugkoppelingen, d(mo.terugkoppelingen, mv.terugkoppelingen)], ['… met wisseling van verantwoordelijke', mo.metWissel, mv.metWissel, d(mo.metWissel, mv.metWissel)], ['Totale terugkoppelafstand', mo.totaleAfstand, mv.totaleAfstand, d(mo.totaleAfstand, mv.totaleAfstand)], ['Grootste terugkoppelafstand', mo.grootsteAfstand, mv.grootsteAfstand, d(mo.grootsteAfstand, mv.grootsteAfstand)]]);
        h += labelVergelijkTabel(a);
        const alt = K.lidmaatschap(m), bl = {}; a.blokken.forEach(b => { bl[b.id] = b.leden; });
        h += '<h3>Parallelle mogelijkheden</h3><p class="klein">Activiteiten of blokken op hetzelfde niveau hangen niet van elkaar af. ◆ = alternatief van een keuzepunt: niet tegelijk.</p><table class="lijst"><thead><tr><th class="num">Niveau</th><th>Activiteiten of blokken</th></tr></thead><tbody>' +
          a.niveaus.map(nv => '<tr><td class="num">' + nv.niveau + '</td><td>' + nv.blokken.map(b => { const l = bl[b]; return l.length > 1 ? '<b>' + b + '</b> (' + l.join(' ') + ')' : '<span class="mono"><b>' + l[0] + '</b></span> ' + esc(naam(l[0])) + (alt[l[0]] ? ' <span class="alt-label">◆ ' + alt[l[0]].map(x => x.kp + ' optie ' + x.nr).join(', ') + '</span>' : ''); }).join(' · ') + '</td></tr>').join('') + '</tbody></table>';
      } else h += geenA;
    }
    if (k.keuzepunten) {
      const kps = K.keuzepunten(m);
      h += kop('Keuzepunten');
      h += kps.length ? kps.map(x => '<div class="afdrukblok"><p><b>' + x.id + ' ' + esc(naam(x.id)) + '</b>' + (x.vraag ? ' — ' + esc(x.vraag) : '') + '</p><table class="lijst"><thead><tr><th>Optie</th><th>Naam</th><th>Activiteiten in de optie</th></tr></thead><tbody>' +
        x.opties.map(o => '<tr><td>◆ ' + o.nr + '</td><td>' + esc(o.naam) + '</td><td class="mono">' + o.leden.join(' → ') + '</td></tr>').join('') + '</tbody></table><p class="klein">Samenkomst: ' + (x.samenkomst.length ? x.samenkomst.map(y => y + ' ' + esc(naam(y))).join(', ') : 'geen') + '</p></div>').join('') : '<p class="klein">Geen keuzepunten in dit model.</p>';
    }
    if (k.scenarios) {
      h += kop("Scenario's & tears");
      if (!m.scenarios.length) h += '<p class="klein">Geen scenario\'s in dit model.</p>';
      else if (!a) h += geenA;
      else {
        const z = m.scenarios.map(s => { if (!s.analyse) SC.bereken(m, s); return { s, z: SC.samenvatting(m, s), st: SC.status(m, s) }; });
        h += kengetalTabel(['Basis'].concat(z.map(x => x.s.id + (x.st.status === 'verouderd' ? ' (verouderd)' : ''))), [
          ['Tears', 0].concat(z.map(x => x.z.tears)), ['Terugkoppelingen', mv.terugkoppelingen].concat(z.map(x => x.z.terugkoppelingen)), ['Totale terugkoppelafstand', mv.totaleAfstand].concat(z.map(x => x.z.totaleAfstand)),
          ['Iteratieblokken', a.aantalIteratieblokken].concat(z.map(x => x.z.blokken)), ['Activiteiten in grootste blok', a.grootsteBlok].concat(z.map(x => x.z.grootsteBlok)),
          ['Gekozen opties', '—'].concat(z.map(x => x.z.keuzes ? x.z.keuzes + ' (' + x.z.weggevallen + ' vervallen)' : '—')), ['B-tears niet afgestemd', '—'].concat(z.map(x => x.z.bOpen))]);
        z.forEach(({ s }) => {
          const oord = SC.beoordeel(m, s), tk = {};
          oord.filter(b => b.geldig).forEach(b => { tk[relSleutel(b.tear.van, b.tear.naar)] = b.letop.some(l => l.code === 'b-open') ? 'open' : 'ok'; });
          const sb = blokInfo(s.analyse), volg = scenarioVolgorde(s);
          const kz = Object.keys(s.keuzes || {});
          h += kop('Scenario ' + s.id + ' — ' + esc(s.naam), bronBasis + ' · voorgestelde volgorde van dit scenario' + (kz.length ? ' · gekozen: ' + kz.map(b => { const kp = K.keuzepunten(m).find(x => x.id === b); const o = kp && kp.opties.find(x => x.kop === s.keuzes[b]); return b + ' → ' + (o ? esc(o.naam) : s.keuzes[b]); }).join(', ') : '')) +
            afdrukMatrix(volg, { blokKolom: true, blokVan: sb.blokVan, grootBlok: sb.grootBlok, markeerTerug: true, tears: tk }, s.id) +
            (oord.length ? '<table class="lijst"><thead><tr><th>Tear</th><th>Soort</th><th>Aanname</th><th>Verantwoordelijke</th><th>Controle na</th><th>Gevolgen</th><th>Status</th></tr></thead><tbody>' +
              oord.map(b => '<tr><td class="mono"><b>' + b.tear.van + ' → ' + b.tear.naar + '</b></td><td>' + (b.soort ? chipSoort(b.soort, 'vertical-align:middle') : '?') + '</td><td>' + esc(b.tear.aanname) + '</td><td>' + esc(b.tear.verantwoordelijke || '') + '</td><td>' + (b.tear.controleNa ? b.tear.controleNa + ' ' + esc(naam(b.tear.controleNa)) : '—') + '</td><td>' + esc(b.tear.gevolgen || '') + '</td><td class="klein">' + esc(b.fouten.map(f => f.melding).concat(b.letop.map(l => l.tekst)).join(' · ') || 'in orde') + '</td></tr>').join('') + '</tbody></table>' : '<p class="klein">Geen tears in dit scenario.</p>');
        });
      }
    }
    if (k.interventies) h += kop('Interventies', bronBasis + ' · maatregelen om iteratie en rework te beperken · nieuwste bovenaan') + interventieTabel(ivGesorteerd(), false);
    if (k.legenda) {
      h += kop('Legenda en leeswijzer');
      h += '<div class="legenda">' + Object.keys(SOORTEN).map(x => '<span>' + chipSoort(x) + SOORTEN[x].kort + '</span>').join('') + '<span><span class="chip fbm"></span>Terugkoppeling (boven de diagonaal)</span><span><span class="chip blokm"></span>Iteratieblok</span><span><span class="chip tearm">✂</span>Tear</span></div>' +
        (m.labels.length ? '<div class="legenda"><span class="klein"><b>' + esc(m.labelLijstNaam || 'Labels') + ':</b></span>' + m.labels.map(l => '<span><span class="chip lblchip" style="background:#' + l.kleur + '">' + l.letter + '</span>' + esc(l.naam) + (l.wijzigbaar ? ' (kan wijzigen)' : ' (ligt vast)') + '</span>').join('') + '</div>' : '') +
        '<ul class="klein"><li>Rij = ontvanger (heeft iets nodig), kolom = leverancier (levert). Het kolomnummer is het volgnummer in de rij.</li><li>Onder de diagonaal: de informatie is er op tijd. Boven de diagonaal (rode rand): terugkoppeling, kans op rework.</li><li>Iteratieblok: activiteiten die via een kring van elkaar afhangen; een eerste aanknopingspunt voor nader onderzoek.</li><li>Kengetallen zijn structureel: ze tellen relaties en plaatsen, geen uren of doorlooptijd.</li><li>Uitgebreide uitleg: de helppagina van de DSM.</li></ul>';
    }
    const keuze = '<div class="afdrukkeuze"><span class="klein"><b>Afdrukken:</b></span>' +
      AFDRUKDELEN.map(([sl, nm]) => '<label class="vinkje"><input type="checkbox" data-afdruk="' + sl + '"' + (k[sl] ? ' checked' : '') + '> ' + nm + '</label>').join('') +
      '<span class="rij"><button class="knop klein-k" data-afdrukset="resultaat">Alleen resultaat</button><button class="knop klein-k" data-afdrukset="alles">Alles</button><button class="knop klein-k" data-afdrukset="niets">Niets</button></span></div>';
    inhoud.innerHTML =
      '<section class="paneel breed geen-afdruk" style="flex:1 1 100%"><div class="rij tussen"><div><h2>Export &amp; afdrukken</h2><p class="klein">Het <b>werkbestand</b> (.xlsx) bevat de invoer (Activiteiten, Relaties, Keuzepunten, Scenario\'s, Tears en Instellingen), zodat je het later weer kunt openen, plus de uitvoer van de analyse. Bij <b>afdrukken</b> kies je hieronder welke onderdelen meegaan; de voorvertoning eronder toont precies wat er wordt afgedrukt (A4 liggend). Via "Opslaan als PDF" in het afdrukvenster maak je er een PDF van.</p></div>' +
      '<div class="rij"><button class="knop primair" id="exp-xlsx">Werkbestand opslaan (.xlsx)</button><button class="knop" id="exp-print"' + (n ? '' : ' disabled') + '>Afdrukken / PDF</button><button class="knop" id="exp-json" title="Reservekopie als .json; ook weer te openen met Openen…">Reservekopie (.json)</button></div></div>' + keuze +
      (a && !actueel ? '<div class="balk-let">De analyse is verouderd. Klik rechtsboven op <b>Analyse uitvoeren</b> voor een actuele afdruk.</div>' : '') + '</section>' +
      '<section class="paneel breed afdruk" style="flex:1 1 100%">' + (h || '<p class="klein">Kies hierboven minstens één onderdeel om af te drukken.</p>') + '</section>';
    inhoud.querySelectorAll('.afdrukmatrix').forEach(kd => {
      const b = kd.dataset.blokbron, sc = b === 'basis' ? null : m.scenarios.find(x => x.id === b);
      tekenBlokkaders(kd, kd.dataset.afdrukvolg.split(' '), sc ? sc.analyse.blokken : a ? a.blokken : null);
    });
  }
  inhoud.addEventListener('click', e => {
    if (ui.tab !== 'rapport') return;
    const t = e.target, ad = t.closest('[data-afdrukset]');
    if (ad) { const set = ad.dataset.afdrukset; Object.keys(ui.afdruk).forEach(x => { ui.afdruk[x] = set === 'alles' || (set === 'resultaat' && RESULTAAT.includes(x)); }); renderRapport(); return; }
    if (t.dataset && t.dataset.afdruk) { ui.afdruk[t.dataset.afdruk] = t.checked; renderRapport(); return; }
    if (t.id === 'exp-xlsx') opslaanExcel();
    else if (t.id === 'exp-json') opslaanJson();
    else if (t.id === 'exp-print') { werkAfdruktijdBij(); window.print(); }
  });

  /* Versiecontrole: waarschuw als de browser een deel van de bestanden uit een oudere versie gebruikt. */
  window.addEventListener('load', () => {
    const fout = M.versiecontrole(); if (!fout.length) return;
    const div = document.createElement('div'); div.className = 'melding fout versiemelding'; div.setAttribute('role', 'alert');
    div.innerHTML = '<div><b>Niet alle bestanden zijn bijgewerkt.</b> De DSM verwacht versie ' + esc(fout[0].verwacht) + ', maar de browser gebruikt: ' +
      fout.map(x => '<span class="mono">' + esc(x.bestand) + '</span> (' + esc(x.versie) + ')').join(', ') +
      '. <b>Herstel:</b> wacht een paar minuten (GitHub Pages werkt bestanden met enige vertraging bij) en ververs met <b>Ctrl + F5</b>. Blijft deze melding staan, controleer dan of deze bestanden in de repository zijn overschreven.</div>';
    const mk = $('#meldingen'); mk.parentNode.insertBefore(div, mk);
  });

  render();
  if (!heeftInhoud()) toonOk('Welkom. Begin met activiteiten toevoegen, of kies "Voorbeeld" rechtsboven om een voorbeeldmodel te laden.');
})();
