(window.DSMVERSIES = window.DSMVERSIES || {})['model.js'] = '0.9.4';
/* DSM-werkbank — gegevensmodel: activiteiten, relaties, ID's, validatie en opslag. */
(function (root) {
  'use strict';
  const DSM = root.DSM = root.DSM || {};

  const SOORTEN = {
    I: { naam: 'Informatieafhankelijkheid', kort: 'Informatie' },
    H: { naam: 'Harde uitvoeringsvoorwaarde', kort: 'Harde voorwaarde' },
    B: { naam: 'Bescherming', kort: 'Bescherming' },
    V: { naam: 'Voorwaardelijk (keuze)', kort: 'Voorwaardelijk' }
  };
  const OPSLAGSLEUTEL = 'dsm-werkbank:model';

  function leegModel() {
    return {
      formaat: 'dsm-werkbank',
      formaatversie: 1,
      naam: 'Nieuw model',
      invoerversie: 0,
      structuurversie: 0,
      volgendeNummer: 1,
      vervallenIds: [],
      activiteiten: [],
      relaties: [],
      zelfiteraties: [],
      scenarios: [],
      keuzepunten: {},
      project: projectLeeg(),   // projectgegevens (v0.9.3): versie, datum, status, eigenaar, omschrijving; de projectnaam is m.naam
      labelLijstNaam: 'Zekerheid van de informatie',
      labels: LABEL_SJABLOON.map(l => Object.assign({}, l)),   // per model: { letter, naam, kleur, wijzigbaar }; elke relatie hooguit één label (r.label)
      interventies: [],   // { id, datum, maatregel, betreft: [{ soort: act|rel|blok|kp|scen, naam }], wat, reden, overlegdMet, status }
      volgendeScenario: 1,
      instellingen: { wisselingVoorkeur: true, maxExact: 8, tijdlimietMs: 3000 },
      instellingenversie: 1,
      analyse: null
    };
  }

  function maakId(nummer) { return 'A' + String(nummer).padStart(3, '0'); }
  function idNummer(id) { const m = /^A(\d+)$/.exec(id); return m ? parseInt(m[1], 10) : null; }

  function gewijzigd(m, structureel) {
    m.invoerversie++;
    if (structureel) m.structuurversie++;
  }

  function vind(m, id) { return m.activiteiten.find(a => a.id === id) || null; }
  function vindRelatie(m, van, naar) { return m.relaties.find(r => r.van === van && r.naar === naar) || null; }

  /* Regels plakken: "naam", "naam<TAB>verantwoordelijke" of "ID<TAB>naam<TAB>verantwoordelijke".
     Puntkomma werkt ook als scheidingsteken. Geeft toegevoegde ID's en fouten per regel terug. */
  function plakActiviteiten(m, tekst) {
    const regels = tekst.split(/\r?\n/);
    const toegevoegd = [];
    const fouten = [];
    regels.forEach((ruw, i) => {
      const regel = ruw.trim();
      if (!regel) return;
      const delen = regel.split(/\t|;/).map(s => s.trim());
      let id = null, naam, eigenaar = '';
      if (/^A\d+$/i.test(delen[0]) && delen.length >= 2) {
        id = delen[0].toUpperCase(); naam = delen[1]; eigenaar = delen[2] || '';
      } else { naam = delen[0]; eigenaar = delen[1] || ''; }
      const bron = 'Plakveld, regel ' + (i + 1);
      const fout = f => fouten.push(Object.assign(f, { regel: i }));
      if (!naam) { fout({ bron, melding: 'Geen activiteitnaam gevonden.', herstel: 'Zet de naam in de eerste kolom (of in de tweede als de eerste een ID is).' }); return; }
      if (id) {
        const nr = idNummer(id);
        id = maakId(nr);
        const bestaand = vind(m, id);
        if (bestaand) { fout({ bron, melding: 'ID ' + id + ' bestaat al (' + bestaand.naam + ').', herstel: 'Laat de ID weg om een nieuwe activiteit te maken, of wijzig ' + id + ' in de tabel.' }); return; }
        if (m.vervallenIds.includes(id)) { fout({ bron, melding: 'ID ' + id + ' is eerder gebruikt en verwijderd; ID\'s worden niet hergebruikt.', herstel: 'Laat de ID weg; je krijgt automatisch een nieuwe.' }); return; }
        if (nr >= m.volgendeNummer) m.volgendeNummer = nr + 1;
      } else {
        id = maakId(m.volgendeNummer++);
      }
      m.activiteiten.push({ id, naam, eigenaar });
      toegevoegd.push(id);
    });
    if (toegevoegd.length) gewijzigd(m, true);
    return { toegevoegd, fouten };
  }

  function wijzigActiviteit(m, id, veld, waarde) {
    const a = vind(m, id); if (!a) return;
    waarde = (waarde || '').trim();
    if (veld === 'naam' && !waarde) return { bron: 'Activiteiten, ' + id, melding: 'Een activiteit moet een naam hebben.', herstel: 'Vul een naam in of verwijder de activiteit.' };
    if (a[veld] === waarde) return;
    a[veld] = waarde;
    gewijzigd(m, veld === 'eigenaar');
  }

  function relatiesVan(m, id) { return m.relaties.filter(r => r.van === id || r.naar === id); }

  function verwijderActiviteit(m, id) {
    const i = m.activiteiten.findIndex(a => a.id === id); if (i < 0) return;
    m.activiteiten.splice(i, 1);
    m.relaties = m.relaties.filter(r => r.van !== id && r.naar !== id);
    m.zelfiteraties = m.zelfiteraties.filter(z => z !== id);
    if (!m.vervallenIds.includes(id)) m.vervallenIds.push(id);
    gewijzigd(m, true);
  }

  function verplaatsActiviteit(m, id, richting) {
    const i = m.activiteiten.findIndex(a => a.id === id);
    const j = i + richting;
    if (i < 0 || j < 0 || j >= m.activiteiten.length) return;
    const t = m.activiteiten[i]; m.activiteiten[i] = m.activiteiten[j]; m.activiteiten[j] = t;
    gewijzigd(m, true);
  }

  /* Zet activiteit id op plaats doel (0 = bovenaan) in de oorspronkelijke volgorde. */
  function verplaatsNaar(m, id, doel) {
    const i = m.activiteiten.findIndex(a => a.id === id); if (i < 0) return false;
    doel = Math.max(0, Math.min(m.activiteiten.length - 1, doel));
    if (doel === i) return false;
    const [a] = m.activiteiten.splice(i, 1); m.activiteiten.splice(doel, 0, a);
    gewijzigd(m, true); return true;
  }

  function zetRelatie(m, van, naar, soort) {
    if (van === naar) return { bron: 'Relaties, cel ' + naar + '/' + van, melding: 'Een activiteit kan geen informatie van zichzelf ontvangen.', herstel: 'Kies een cel buiten de diagonaal.' };
    if (!vind(m, van) || !vind(m, naar)) return { bron: 'Relaties', melding: 'Onbekende activiteit in relatie ' + van + ' → ' + naar + '.', herstel: 'Kies leverancier en ontvanger uit de bestaande activiteiten.' };
    if (!SOORTEN[soort]) return { bron: 'Relaties', melding: 'Onbekende soort "' + soort + '".', herstel: 'Gebruik I, H, B of V.' };
    const r = vindRelatie(m, van, naar);
    if (r) { if (r.soort === soort) return; r.soort = soort; }
    else m.relaties.push({ van, naar, soort, info: '', zekerheid: '', frequentie: '', bron: '' });
    gewijzigd(m, true);
  }

  function wisRelatie(m, van, naar) {
    const n = m.relaties.length;
    m.relaties = m.relaties.filter(r => !(r.van === van && r.naar === naar));
    if (m.relaties.length !== n) gewijzigd(m, true);
  }

  function wijzigKenmerk(m, van, naar, veld, waarde) {
    const r = vindRelatie(m, van, naar); if (!r || r[veld] === waarde) return;
    r[veld] = waarde;
    gewijzigd(m, false);
  }

  function zetInstelling(m, sleutel, waarde) {
    if (m.instellingen[sleutel] === waarde) return;
    m.instellingen[sleutel] = waarde;
    m.instellingenversie++;
    m.invoerversie++;
  }

  /* Status van de opgeslagen analyse t.o.v. de huidige invoer. */
  function analyseStatus(m) {
    if (!m.analyse) return { status: 'geen', tekst: 'Nog niet geanalyseerd' };
    const redenen = [];
    if (m.analyse.structuurversie !== m.structuurversie) redenen.push('activiteiten of relaties gewijzigd');
    if (m.analyse.instellingenversie !== m.instellingenversie) redenen.push('instellingen gewijzigd');
    if (redenen.length) return { status: 'verouderd', tekst: 'Analyse verouderd — ' + redenen.join(' en ') };
    return { status: 'actueel', tekst: 'Analyse actueel' };
  }

  /* Controle van een geopend modelbestand. Fouten noemen bron, veld/regel en herstel. */
  function valideer(data) {
    const fouten = [];
    const bron = 'Modelbestand';
    if (!data || data.formaat !== 'dsm-werkbank') {
      fouten.push({ bron, melding: 'Dit is geen DSM-werkbank-modelbestand.', herstel: 'Open een .json-bestand dat met "Opslaan" uit deze tool is gemaakt.' });
      return fouten;
    }
    const ids = new Set();
    (data.activiteiten || []).forEach((a, i) => {
      const plek = bron + ', activiteiten[' + (i + 1) + ']';
      if (!a || !/^A\d{3,}$/.test(a.id || '')) fouten.push({ bron: plek, melding: 'Ongeldige ID "' + (a && a.id) + '".', herstel: 'Gebruik ID\'s in de vorm A001.' });
      else if (ids.has(a.id)) fouten.push({ bron: plek, melding: 'ID ' + a.id + ' komt dubbel voor.', herstel: 'Geef elke activiteit een eigen ID.' });
      else ids.add(a.id);
      if (a && !a.naam) fouten.push({ bron: plek, melding: 'Activiteit ' + a.id + ' heeft geen naam.', herstel: 'Vul een naam in.' });
    });
    (data.relaties || []).forEach((r, i) => {
      const plek = bron + ', relaties[' + (i + 1) + ']';
      if (!ids.has(r.van) || !ids.has(r.naar)) fouten.push({ bron: plek, melding: 'Relatie ' + r.van + ' → ' + r.naar + ' verwijst naar een onbekende activiteit.', herstel: 'Verwijder de relatie of voeg de activiteit toe.' });
      if (r.van === r.naar) fouten.push({ bron: plek, melding: 'Relatie ' + r.van + ' → ' + r.naar + ' verwijst naar zichzelf.', herstel: 'Verwijder deze relatie uit het bestand.' });
      if (!SOORTEN[r.soort] && r.soort !== 'A') fouten.push({ bron: plek, melding: 'Onbekende soort "' + r.soort + '".', herstel: 'Gebruik I, H, B of V.' });
    });
    if (data.scenarios !== undefined && !Array.isArray(data.scenarios)) fouten.push({ bron: bron + ', scenarios', melding: 'De scenario\'s staan niet in een lijst.', herstel: 'Verwijder het onderdeel "scenarios" uit het bestand of herstel de opmaak.' });
    (Array.isArray(data.scenarios) ? data.scenarios : []).forEach((sc, i) => {
      if (!sc || !/^S\d+$/.test(sc.id || '')) fouten.push({ bron: bron + ', scenarios[' + (i + 1) + ']', melding: 'Ongeldige scenario-ID "' + (sc && sc.id) + '".', herstel: 'Gebruik ID\'s in de vorm S1.' });
      else if (!Array.isArray(sc.tears)) fouten.push({ bron: bron + ', scenario ' + sc.id, melding: 'De tears staan niet in een lijst.', herstel: 'Herstel het onderdeel "tears" van dit scenario.' });
    });
    return fouten;
  }

  function normaliseer(data) {
    const m = Object.assign(leegModel(), data);
    m.instellingen = Object.assign(leegModel().instellingen, data.instellingen || {});
    // Vanaf v0.5: de vroegere soort A (aanname toegestaan) is samengevoegd met I (informatie).
    // Vanaf v0.6: zelfiteraties bestaan niet meer; oude waarden worden genegeerd.
    m.zelfiteraties = [];
    if (!m.keuzepunten || typeof m.keuzepunten !== 'object' || Array.isArray(m.keuzepunten)) m.keuzepunten = {};
    m.interventies = Array.isArray(m.interventies) ? m.interventies.map(schoonInterventie) : [];
    m.project = schoonProject(m.project);
    // Vanaf v0.9: labels per model (standaard de lijst Zekerheid: I, V, D).
    m.labels = Array.isArray(m.labels) ? schoonLabels(m.labels) : LABEL_SJABLOON.map(l => Object.assign({}, l));
    if (typeof m.labelLijstNaam !== 'string') m.labelLijstNaam = 'Zekerheid van de informatie';
    m.relaties = (m.relaties || []).map(r => Object.assign({ info: '', zekerheid: '', frequentie: '', bron: '', label: '' }, r, r.soort === 'A' ? { soort: 'I' } : {}));
    m.relaties.forEach(r => { r.label = r.label && m.labels.some(l => l.letter === r.label) ? r.label : ''; });
    const max = m.activiteiten.reduce((x, a) => Math.max(x, idNummer(a.id) || 0), 0);
    const maxV = (m.vervallenIds || []).reduce((x, id) => Math.max(x, idNummer(id) || 0), 0);
    m.volgendeNummer = Math.max(m.volgendeNummer || 1, max + 1, maxV + 1);
    return m;
  }

  function bewaarLokaal(m) {
    try { root.localStorage.setItem(OPSLAGSLEUTEL, JSON.stringify(m)); return true; } catch (e) { return false; }
  }
  function laadLokaal() {
    try {
      const t = root.localStorage.getItem(OPSLAGSLEUTEL);
      if (!t) return null;
      const d = JSON.parse(t);
      return valideer(d).length ? null : normaliseer(d);
    } catch (e) { return null; }
  }

  DSM.SOORTEN = SOORTEN;
  /* ---------- projectgegevens (v0.9.3) ---------- */
  const PROJECTSTATUS = ['Concept', 'Voorlopig', 'Definitief', 'Gewijzigd'];
  function vandaagIso() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function projectLeeg() { return { versie: '0.1', datum: vandaagIso(), status: 'Concept', eigenaar: '', omschrijving: '', definitiefOp: 0 }; }
  function schoonProject(p) {
    const q = Object.assign(projectLeeg(), p || {});
    return { versie: String(q.versie || '').trim(), datum: /^\d{4}-\d{2}-\d{2}$/.test(q.datum || '') ? q.datum : '', status: PROJECTSTATUS.includes(q.status) ? q.status : 'Concept',
      eigenaar: String(q.eigenaar || '').trim(), omschrijving: String(q.omschrijving || ''), definitiefOp: Number(q.definitiefOp) || 0 };
  }
  /* Staat het project op Definitief en is er daarna iets gewijzigd, dan wordt de status Gewijzigd. Geeft true als dat gebeurde. */
  function controleerDefinitief(m) {
    if (m.project && m.project.status === 'Definitief' && m.invoerversie > (m.project.definitiefOp || 0)) { m.project.status = 'Gewijzigd'; return true; }
    return false;
  }
  function zetProject(m, veld, waarde) {
    m.project = schoonProject(m.project);
    if (veld === 'status') { m.project.status = PROJECTSTATUS.includes(waarde) ? waarde : m.project.status; m.invoerversie++; if (m.project.status === 'Definitief') m.project.definitiefOp = m.invoerversie; return; }
    m.project[veld] = String(waarde || '').trim(); m.invoerversie++;
    if (m.project.status === 'Definitief') m.project.definitiefOp = m.invoerversie;   // projectgegevens zelf aanpassen maakt een definitief project niet "gewijzigd"
  }
  const datumNl = d => (/^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d.slice(8, 10) + '-' + d.slice(5, 7) + '-' + d.slice(0, 4) : (d || ''));
  function projectRegel(m) {
    const p = m.project || {};
    return 'Project "' + (m.naam || '') + '"' + (p.versie ? ' · versie ' + p.versie : '') + (p.datum ? ' van ' + datumNl(p.datum) : '') + ' · status ' + (p.status || 'Concept') + (p.eigenaar ? ' · eigenaar ' + p.eigenaar : '');
  }

  /* ---------- labels: per model een eigen lijst; elke relatie hooguit één label ---------- */
  const LABEL_SJABLOON = [
    { letter: 'I', naam: 'Indicatief', kleur: '9A3412', wijzigbaar: true },
    { letter: 'V', naam: 'Voorlopig', kleur: '7A5200', wijzigbaar: true },
    { letter: 'D', naam: 'Definitief', kleur: '0F6E56', wijzigbaar: false }
  ];
  const MAX_LABELS = 9;
  function schoonLabels(lijst) {
    const gezien = new Set(), uit = [];
    (Array.isArray(lijst) ? lijst : []).forEach(l => {
      const letter = String((l && l.letter) || '').trim().toUpperCase().slice(0, 1);
      if (!/^[A-Z0-9]$/.test(letter) || gezien.has(letter) || uit.length >= MAX_LABELS) return;
      gezien.add(letter);
      uit.push({ letter, naam: String(l.naam || letter).trim() || letter, kleur: /^[0-9A-F]{6}$/i.test(l.kleur || '') ? l.kleur.toUpperCase() : '1F2328', wijzigbaar: l.wijzigbaar !== false });
    });
    return uit;
  }
  const vindLabel = (m, letter) => (m.labels || []).find(l => l.letter === letter) || null;
  function zetLabel(m, van, naar, letter) {
    const r = vindRelatie(m, van, naar); if (!r) return false;
    const nieuw = letter && vindLabel(m, letter) ? letter : '';
    if ((r.label || '') === nieuw) return false;
    r.label = nieuw; m.invoerversie++; return true;
  }
  function voegLabelToe(m, l) {
    const n = schoonLabels((m.labels || []).concat([l]));
    if (n.length === (m.labels || []).length) return { bron: 'Labels', melding: 'Label niet toegevoegd: de letter is leeg, bestaat al of er zijn al ' + MAX_LABELS + ' labels.', herstel: 'Kies een andere letter (A–Z of 0–9).' };
    m.labels = n; m.invoerversie++; return null;
  }
  function wijzigLabel(m, letter, veld, waarde) {
    const l = vindLabel(m, letter); if (!l) return null;
    if (veld === 'letter') {
      const nl = String(waarde || '').trim().toUpperCase().slice(0, 1);
      if (!/^[A-Z0-9]$/.test(nl)) return { bron: 'Labels', melding: 'Een label is één letter of cijfer.', herstel: 'Kies A–Z of 0–9.' };
      if (nl !== letter && vindLabel(m, nl)) return { bron: 'Labels', melding: 'Letter ' + nl + ' is al in gebruik.', herstel: 'Kies een andere letter.' };
      m.relaties.forEach(r => { if (r.label === letter) r.label = nl; });
      l.letter = nl;
    } else if (veld === 'naam') l.naam = String(waarde || '').trim() || l.letter;
    else if (veld === 'kleur') { if (/^#?[0-9A-F]{6}$/i.test(waarde)) l.kleur = waarde.replace('#', '').toUpperCase(); }
    else if (veld === 'wijzigbaar') l.wijzigbaar = !!waarde;
    m.invoerversie++; return null;
  }
  function verwijderLabel(m, letter) {
    m.labels = (m.labels || []).filter(l => l.letter !== letter);
    m.relaties.forEach(r => { if (r.label === letter) r.label = ''; });
    m.invoerversie++;
  }
  function verplaatsLabel(m, letter, richting) {
    const i = (m.labels || []).findIndex(l => l.letter === letter), j = i + richting;
    if (i < 0 || j < 0 || j >= m.labels.length) return;
    const [l] = m.labels.splice(i, 1); m.labels.splice(j, 0, l); m.invoerversie++;
  }
  /* Terugkoppelingen per label in een volgorde, en hoeveel daarvan op informatie die nog kan wijzigen. */
  function labelTelling(m, volgorde) {
    const pos = {}; volgorde.forEach((id, i) => { pos[id] = i; });
    const per = {}; (m.labels || []).forEach(l => { per[l.letter] = { relaties: 0, terug: 0 }; });
    const geen = { relaties: 0, terug: 0 };
    let wijzigbaarTerug = 0, vastTerug = 0;
    m.relaties.forEach(r => {
      if (pos[r.van] === undefined || pos[r.naar] === undefined) return;
      const terug = pos[r.van] > pos[r.naar], l = r.label && per[r.label] ? r.label : null;
      const doel = l ? per[l] : geen; doel.relaties++; if (terug) doel.terug++;
      if (terug && l) { if (vindLabel(m, l).wijzigbaar) wijzigbaarTerug++; else vastTerug++; }
    });
    return { per, geen, wijzigbaarTerug, vastTerug };
  }

  /* ---------- interventies: logboek van maatregelen om iteratie en rework te beperken ---------- */
  const STATUSSEN = ['Akkoord', 'In afwachting', 'Niet akkoord', 'Vervallen'];
  const MAATREGELEN = ['Volgorde aanpassen', 'Tear met aanname', 'Overlappen', 'Informatie eerder uitwisselen', 'Activiteit splitsen', 'Activiteiten samenvoegen',
    'Activiteit toevoegen of schrappen', 'Samen uitvoeren', 'Relatie aanpassen', 'Anders'];
  const BETREFT = ['act', 'rel', 'blok', 'kp', 'scen'];
  function schoonInterventie(iv) {
    return {
      id: iv.id, datum: String(iv.datum || '').slice(0, 10), status: STATUSSEN.includes(iv.status) ? iv.status : 'In afwachting',
      maatregel: MAATREGELEN.includes(iv.maatregel) ? iv.maatregel : (iv.maatregel ? 'Anders' : ''),
      betreft: (iv.betreft || []).filter(b => b && b.naam && BETREFT.includes(b.soort)).map(b => ({ soort: b.soort, naam: String(b.naam) })),
      wat: String(iv.wat || ''), reden: String(iv.reden || ''), overlegdMet: String(iv.overlegdMet || '')
    };
  }
  function voegInterventieToe(m, iv) {
    m.interventies = m.interventies || [];
    const nr = m.interventies.reduce((x, i) => Math.max(x, parseInt(String(i.id).replace(/\D/g, ''), 10) || 0), 0) + 1;
    const n = schoonInterventie(Object.assign({}, iv, { id: 'I' + String(nr).padStart(3, '0') }));
    m.interventies.push(n); m.invoerversie++; return n;
  }
  function wijzigInterventie(m, id, iv) { const i = (m.interventies || []).findIndex(x => x.id === id); if (i >= 0) { m.interventies[i] = schoonInterventie(Object.assign({}, iv, { id })); m.invoerversie++; } }
  function verwijderInterventie(m, id) { m.interventies = (m.interventies || []).filter(x => x.id !== id); m.invoerversie++; }
  /* Tekst voor Excel en zoeken: "A004 Constructieberekening; relatie A006 → A004; blok A004 A005 A006; keuzepunt A002; scenario S1" — en terug. */
  function betreftTekst(m, lijst) {
    return (lijst || []).map(b => {
      if (b.soort === 'act') { const a = vind(m, b.naam); return b.naam + (a ? ' ' + a.naam : ''); }
      if (b.soort === 'rel') return 'relatie ' + b.naam.replace('>', ' → ');
      if (b.soort === 'blok') return 'blok ' + b.naam;
      if (b.soort === 'kp') return 'keuzepunt ' + b.naam;
      return 'scenario ' + b.naam;
    }).join('; ');
  }
  function leesBetreft(tekst) {
    return String(tekst || '').split(/[;\n]/).map(x => x.trim()).filter(Boolean).map(x => {
      let r;
      if ((r = x.match(/^relatie\s+(A\d+)\s*(?:→|->|>)\s*(A\d+)/i))) return { soort: 'rel', naam: r[1].toUpperCase() + '>' + r[2].toUpperCase() };
      if ((r = x.match(/^blok\s+(.+)$/i))) return { soort: 'blok', naam: r[1].toUpperCase().split(/[\s,]+/).filter(Boolean).join(' ') };
      if ((r = x.match(/^keuzepunt\s+(A\d+)/i))) return { soort: 'kp', naam: r[1].toUpperCase() };
      if ((r = x.match(/^scenario\s+(S\d+)/i))) return { soort: 'scen', naam: r[1].toUpperCase() };
      if ((r = x.match(/^(A\d+)/i))) return { soort: 'act', naam: r[1].toUpperCase() };
      return null;
    }).filter(Boolean);
  }

  /* ---------- versiecontrole (v0.9.3): komen alle geladen bestanden uit dezelfde versie? ---------- */
  function versiecontrole(doc) {
    doc = doc || (typeof document !== 'undefined' ? document : null); if (!doc) return [];
    const meta = doc.querySelector('meta[name="dsm-versie"]'), verwacht = meta ? meta.content : '';
    if (!verwacht) return [];
    const uit = [], gemeld = (typeof window !== 'undefined' && window.DSMVERSIES) || {};
    doc.querySelectorAll('script[src*="js/"]').forEach(sc => {
      const naam = (sc.getAttribute('src').match(/js\/([a-z]+\.js)/i) || [])[1]; if (!naam) return;
      const v = gemeld[naam];
      if (v !== verwacht) uit.push({ bestand: 'js/' + naam, versie: v || 'niet geladen' });
    });
    const css = (getComputedStyle(doc.documentElement).getPropertyValue('--dsm-versie') || '').trim().replace(/["']/g, '');
    if (doc.querySelector('link[href*="style.css"]') && css !== verwacht) uit.push({ bestand: 'css/style.css', versie: css || 'oud (zonder versienummer)' });
    return uit.map(x => Object.assign(x, { verwacht }));
  }

  DSM.model = {
    versiecontrole, PROJECTSTATUS, projectLeeg, schoonProject, zetProject, controleerDefinitief, projectRegel, datumNl,
    LABEL_SJABLOON, MAX_LABELS, schoonLabels, vindLabel, zetLabel, voegLabelToe, wijzigLabel, verwijderLabel, verplaatsLabel, labelTelling,
    STATUSSEN, MAATREGELEN, schoonInterventie, voegInterventieToe, wijzigInterventie, verwijderInterventie, betreftTekst, leesBetreft,
    leegModel, maakId, vind, vindRelatie, plakActiviteiten, wijzigActiviteit, relatiesVan,
    verwijderActiviteit, verplaatsActiviteit, verplaatsNaar, zetRelatie, wisRelatie, wijzigKenmerk,
    zetInstelling, analyseStatus, valideer, normaliseer, bewaarLokaal, laadLokaal
  };
})(typeof window !== 'undefined' ? window : globalThis);
