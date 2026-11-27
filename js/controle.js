(window.DSMVERSIES = window.DSMVERSIES || {})['controle.js'] = '0.9.3';
/* DSM-werkbank — controlevoorbeelden. Draai via controle.html; elke controle meldt geslaagd of niet. */
(function (root) {
  'use strict';
  const DSM = root.DSM;
  const M = DSM.model, A = DSM.analyse;

  function bouw(namen, relaties) {
    const m = M.leegModel();
    M.plakActiviteiten(m, namen.join('\n'));
    (relaties || []).forEach(r => M.zetRelatie(m, r[0], r[1], r[2] || 'I'));
    return m;
  }
  const blokLeden = res => res.blokken.map(b => b.leden.join(' '));
  const gelijk = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  const controles = [
    {
      naam: 'Keten zonder cycli',
      uitleg: 'A001 → A002 → A003: drie losse blokken, volgorde blijft, geen terugkoppelingen.',
      test() {
        const r = A.analyseer(bouw(['a', 'b', 'c'], [['A001', 'A002'], ['A002', 'A003']]));
        return { ok: gelijk(r.volgorde, ['A001', 'A002', 'A003']) && r.matenVoorgesteld.terugkoppelingen === 0 && r.aantalIteratieblokken === 0, detail: r.volgorde.join(' ') };
      }
    },
    {
      naam: 'Omgekeerd ingevoerde keten',
      uitleg: 'Invoer A001..A003, maar A003 levert aan A002 en A002 aan A001: de voorgestelde volgorde draait om.',
      test() {
        const r = A.analyseer(bouw(['a', 'b', 'c'], [['A003', 'A002'], ['A002', 'A001']]));
        return { ok: gelijk(r.volgorde, ['A003', 'A002', 'A001']) && r.matenOorspronkelijk.terugkoppelingen === 2 && r.matenVoorgesteld.terugkoppelingen === 0, detail: r.volgorde.join(' ') };
      }
    },
    {
      naam: 'Cyclus wordt één iteratieblok',
      uitleg: 'A001 ↔ A002 vormt een blok; A003 staat erna.',
      test() {
        const r = A.analyseer(bouw(['a', 'b', 'c'], [['A001', 'A002'], ['A002', 'A001'], ['A002', 'A003']]));
        return { ok: gelijk(blokLeden(r), ['A001 A002', 'A003']) && r.matenVoorgesteld.terugkoppelingen === 1, detail: blokLeden(r).join(' | ') };
      }
    },
    {
      naam: 'Losse blokken op ID geordend',
      uitleg: 'Zonder relaties blijft elke activiteit een eigen blok, op volgorde van ID.',
      test() {
        const m = bouw(['a', 'b', 'c']); M.verplaatsActiviteit(m, 'A003', -1); M.verplaatsActiviteit(m, 'A003', -1);
        const r = A.analyseer(m);
        return { ok: gelijk(r.volgorde, ['A001', 'A002', 'A003']) && r.blokken.length === 3, detail: 'invoer ' + r.oorspronkelijk.join(' ') + ' → ' + r.volgorde.join(' ') };
      }
    },
    {
      naam: 'Harde voorwaarde gaat vóór minder terugkoppelingen',
      uitleg: 'A001 →H A002, A002 →I A001: A001 moet eerst, ook al geeft dat één terugkoppeling.',
      test() {
        const r = A.analyseer(bouw(['a', 'b'], [['A001', 'A002', 'H'], ['A002', 'A001', 'I']]));
        return { ok: gelijk(r.volgorde, ['A001', 'A002']) && r.matenVoorgesteld.hardeSchendingen === 0, detail: r.volgorde.join(' ') };
      }
    },
    {
      naam: 'Harde tegenspraak gemeld',
      uitleg: 'A001 →H A002 en A002 →H A001 kan niet allebei; de tool meldt de tegenspraak.',
      test() {
        const r = A.analyseer(bouw(['a', 'b'], [['A001', 'A002', 'H'], ['A002', 'A001', 'H']]));
        return { ok: r.tegenspraken.length === 1 && r.matenVoorgesteld.hardeSchendingen === 1, detail: r.tegenspraken.map(t => t.leden.join(' ')).join(', ') };
      }
    },
    {
      naam: 'Gewijzigde regelvolgorde geeft zelfde uitkomst',
      uitleg: 'Dezelfde relaties in andere volgorde ingevoerd leveren dezelfde blokken en volgorde.',
      test() {
        const rel = [['A001', 'A002'], ['A002', 'A003'], ['A003', 'A001'], ['A003', 'A004'], ['A004', 'A005', 'H'], ['A005', 'A004']];
        const r1 = A.analyseer(bouw(['a', 'b', 'c', 'd', 'e'], rel));
        const r2 = A.analyseer(bouw(['a', 'b', 'c', 'd', 'e'], rel.slice().reverse()));
        return { ok: gelijk(r1.volgorde, r2.volgorde) && gelijk(blokLeden(r1), blokLeden(r2)), detail: r1.volgorde.join(' ') };
      }
    },
    {
      naam: 'Alle activiteiten en relaties behouden',
      uitleg: 'De voorgestelde volgorde bevat elke activiteit precies één keer; het aantal relaties verandert niet.',
      test() {
        const m = bouw(['a', 'b', 'c', 'd'], [['A001', 'A002'], ['A002', 'A001'], ['A004', 'A003']]);
        const n = m.relaties.length, r = A.analyseer(m);
        return { ok: r.volgorde.length === 4 && new Set(r.volgorde).size === 4 && m.relaties.length === n, detail: r.volgorde.join(' ') };
      }
    },
    {
      naam: 'Actualiteit: analyse verouderd na wijziging',
      uitleg: 'Na een nieuwe relatie is de analyse verouderd; een naamswijziging maakt hem niet verouderd.',
      test() {
        const m = bouw(['a', 'b']); m.analyse = A.analyseer(m);
        const s1 = M.analyseStatus(m).status;
        M.wijzigActiviteit(m, 'A001', 'naam', 'andere naam');
        const s2 = M.analyseStatus(m).status;
        M.zetRelatie(m, 'A001', 'A002', 'I');
        const s3 = M.analyseStatus(m).status;
        return { ok: s1 === 'actueel' && s2 === 'actueel' && s3 === 'verouderd', detail: [s1, s2, s3].join(' → ') };
      }
    },
    {
      naam: 'ID\'s worden niet hergebruikt',
      uitleg: 'Na verwijderen van A002 krijgt een nieuwe activiteit A003, niet A002.',
      test() {
        const m = bouw(['a', 'b']); M.verwijderActiviteit(m, 'A002');
        const res = M.plakActiviteiten(m, 'c');
        return { ok: gelijk(res.toegevoegd, ['A003']), detail: 'nieuwe ID: ' + res.toegevoegd.join(' ') };
      }
    },
    {
      naam: 'Ongeldig relatiepaar afgewezen',
      uitleg: 'Een relatie van een activiteit naar zichzelf wordt geweigerd met een herstelactie.',
      test() {
        const m = bouw(['a']); const f = M.zetRelatie(m, 'A001', 'A001', 'I');
        return { ok: !!f && m.relaties.length === 0, detail: f ? f.melding : 'geen melding' };
      }
    },
    {
      naam: 'Tear doorbreekt een cyclus; relatie blijft bewaard',
      uitleg: 'A001 ↔ A002 is een blok. Een tear op de relatie A002 → A001 heft het blok op in het scenario; in het basismodel blijft de relatie staan.',
      test() {
        const S = DSM.scenario, m = bouw(['a', 'b'], [['A001', 'A002', 'I'], ['A002', 'A001', 'I']]); S.zorgVoor(m);
        const sc = S.nieuwScenario(m, 'T'); const f = S.zetTear(m, sc.id, { van: 'A002', naar: 'A001', aanname: 'schatting', controleNa: 'A002' });
        const r = S.bereken(m, sc), basis = A.analyseer(m);
        return { ok: !f && r.aantalIteratieblokken === 0 && basis.aantalIteratieblokken === 1 && m.relaties.length === 2 && gelijk(r.volgorde, ['A001', 'A002']), detail: 'scenario: ' + blokLeden(r).join(' | ') + ' · basis: ' + blokLeden(basis).join(' | ') };
      }
    },
    {
      naam: 'Harde voorwaarde kan niet worden getear\'d',
      uitleg: 'Een tear op een H-relatie wordt geweigerd met een melding en herstelactie.',
      test() {
        const S = DSM.scenario, m = bouw(['a', 'b'], [['A001', 'A002', 'H'], ['A002', 'A001', 'I']]); S.zorgVoor(m);
        const sc = S.nieuwScenario(m, 'T'); const f = S.zetTear(m, sc.id, { van: 'A001', naar: 'A002', aanname: 'x' });
        return { ok: !!f && sc.tears.length === 0, detail: f ? f.melding : 'geen melding' };
      }
    },
    {
      naam: 'B-tear zonder afstemming telt mee als open punt',
      uitleg: 'Een B-tear die nog niet is afgestemd doorbreekt de cyclus wel, maar staat als "niet afgestemd" in de samenvatting.',
      test() {
        const S = DSM.scenario, m = bouw(['a', 'b'], [['A001', 'A002', 'I'], ['A002', 'A001', 'B']]); S.zorgVoor(m);
        const sc = S.nieuwScenario(m, 'T'); S.zetTear(m, sc.id, { van: 'A002', naar: 'A001', aanname: 'binnen norm', afgestemd: false }); S.bereken(m, sc);
        const z = S.samenvatting(m, sc);
        return { ok: z.tears === 1 && z.bOpen === 1 && z.blokken === 0, detail: 'tears ' + z.tears + ', B open ' + z.bOpen + ', blokken ' + z.blokken };
      }
    },
    {
      naam: 'Scenario verouderd na wijziging; tear ongeldig zonder relatie',
      uitleg: 'Na het wissen van de getearde relatie in de basis staat het scenario op verouderd en wordt de tear als ongeldig gemeld.',
      test() {
        const S = DSM.scenario, m = bouw(['a', 'b'], [['A001', 'A002', 'I'], ['A002', 'A001', 'I']]); S.zorgVoor(m);
        const sc = S.nieuwScenario(m, 'T'); S.zetTear(m, sc.id, { van: 'A002', naar: 'A001', aanname: 'x' }); S.bereken(m, sc);
        const voor = S.status(m, sc).status; M.wisRelatie(m, 'A002', 'A001');
        const na = S.status(m, sc).status, b = S.beoordeel(m, sc)[0];
        return { ok: voor === 'actueel' && na === 'verouderd' && !b.geldig && b.fouten.length === 1, detail: voor + ' → ' + na + '; ' + (b.fouten[0] ? b.fouten[0].melding : '') };
      }
    },
    {
      naam: 'Keuzepunt: opties en samenkomst afgeleid uit de relaties',
      uitleg: 'A kiest tussen B en C (◆). Na B volgt D; D en C komen samen in E. Verwacht: optie B = B, D; optie C = C; samenkomst E.',
      test() {
        const m = bouw(['A', 'B', 'C', 'D', 'E'], [['A001', 'A002', 'V'], ['A001', 'A003', 'V'], ['A002', 'A004'], ['A004', 'A005'], ['A003', 'A005']]);
        const k = DSM.keuze.keuzepunten(m)[0];
        const o = k ? k.opties.map(x => x.leden.join(' ')) : [];
        return { ok: !!k && k.id === 'A001' && gelijk(o, ['A002 A004', 'A003']) && gelijk(k.samenkomst, ['A005']), detail: k ? 'opties: ' + o.join(' | ') + ' · samenkomst: ' + k.samenkomst.join(' ') : 'geen keuzepunt' };
      }
    },
    {
      naam: 'Keuzepunt met drie opties; voorgangers horen er niet bij',
      uitleg: 'Z levert aan A; A kiest uit B, C en D; B koppelt terug naar Z. Z hoort bij geen enkele optie.',
      test() {
        const m = bouw(['Z', 'A', 'B', 'C', 'D'], [['A001', 'A002'], ['A002', 'A003', 'V'], ['A002', 'A004', 'V'], ['A002', 'A005', 'V'], ['A003', 'A001']]);
        const k = DSM.keuze.keuzepunten(m)[0], o = k.opties.map(x => x.leden.join(' '));
        return { ok: k.opties.length === 3 && gelijk(o, ['A003', 'A004', 'A005']), detail: 'opties: ' + o.join(' | ') };
      }
    },
    {
      naam: 'Keuzepunt met maar één optie wordt gemeld',
      uitleg: 'Eén ◆-relatie vanuit A geeft een melding met herstelactie.',
      test() {
        const m = bouw(['A', 'B'], [['A001', 'A002', 'V']]);
        const k = DSM.keuze.keuzepunten(m)[0];
        return { ok: k.meldingen.length === 1, detail: k.meldingen[0] ? k.meldingen[0].melding : 'geen melding' };
      }
    },
    {
      naam: 'Scenario met gekozen optie laat de andere optie weg',
      uitleg: 'Zelfde model als de eerste keuzecontrole; in het scenario wordt optie C gekozen. Verwacht volgorde A, C, E.',
      test() {
        const S = DSM.scenario, m = bouw(['A', 'B', 'C', 'D', 'E'], [['A001', 'A002', 'V'], ['A001', 'A003', 'V'], ['A002', 'A004'], ['A004', 'A005'], ['A003', 'A005']]); S.zorgVoor(m);
        const sc = S.nieuwScenario(m, 'T'); S.zetKeuze(m, sc.id, 'A001', 'A003');
        const r = S.bereken(m, sc);
        return { ok: gelijk(r.volgorde, ['A001', 'A003', 'A005']) && m.activiteiten.length === 5, detail: 'volgorde: ' + r.volgorde.join(' ') };
      }
    },
    {
      naam: 'Excel-werkbestand: opslaan en weer openen',
      uitleg: 'Het voorbeeldmodel met een keuzepunt, een scenario en een tear wordt als .xlsx opgeslagen en weer ingelezen. Activiteiten, relaties, labels, keuzepunt, scenario, tear, interventie en instellingen moeten gelijk blijven.',
      async test() {
        const S = DSM.scenario, m = M.normaliseer(JSON.parse(JSON.stringify(DSM.voorbeeld)));
        M.zetRelatie(m, 'A005', 'A007', 'V'); M.zetRelatie(m, 'A005', 'A008', 'V'); DSM.keuze.zetVraag(m, 'A005', 'Welk prototype?');
        DSM.keuze.zetOptieNaam(m, 'A005', 'A007', 'Snel prototype'); m.instellingen.maxExact = 7; S.zorgVoor(m);
        const sc = S.nieuwScenario(m, 'Proef'); S.zetKeuze(m, sc.id, 'A005', 'A008');
        S.zetTear(m, sc.id, { van: 'A006', naar: 'A004', aanname: 'Staal S235', controleNa: 'A006', verantwoordelijke: 'Engineering' });
        M.zetLabel(m, 'A001', 'A002', 'D'); M.wijzigLabel(m, 'V', 'naam', 'Voorlopig (concept)'); m.labelLijstNaam = 'Zekerheid';
        M.voegInterventieToe(m, { datum: '2026-11-16', maatregel: 'Tear met aanname', betreft: [{ soort: 'rel', naam: 'A006>A004' }, { soort: 'blok', naam: 'A004 A005 A006' }, { soort: 'scen', naam: 'S1' }], wat: 'Rekenen met staal S235', reden: 'Blok B4 verkleinen', overlegdMet: 'Engineering', status: 'Akkoord' });
        m.analyse = A.analyseer(m);
        const bytes = DSM.xlsx.maak(DSM.excelio.werkbestandBladen(m));
        const res = await DSM.excelio.leesWerkbestand(bytes.buffer, 'proef.xlsx'), n = res.model;
        const sleutel = x => x.relaties.map(r => r.van + r.naar + r.soort + (r.info || '')).sort().join('|');
        const ok = n && !res.fouten.length && gelijk(n.activiteiten.map(a => a.id + a.naam + a.eigenaar), m.activiteiten.map(a => a.id + a.naam + a.eigenaar)) && sleutel(n) === sleutel(m) &&
          n.keuzepunten.A005 && n.keuzepunten.A005.vraag === 'Welk prototype?' && n.keuzepunten.A005.namen.A007 === 'Snel prototype' &&
          n.scenarios.length === 1 && n.scenarios[0].keuzes.A005 === 'A008' && n.scenarios[0].tears.length === 1 && n.scenarios[0].tears[0].aanname === 'Staal S235' &&
          n.instellingen.maxExact === 7 && n.volgendeNummer === m.volgendeNummer &&
          n.labelLijstNaam === 'Zekerheid' && n.labels.map(l => l.letter + l.naam + l.wijzigbaar).join() === m.labels.map(l => l.letter + l.naam + l.wijzigbaar).join() && M.vindRelatie(n, 'A001', 'A002').label === 'D' &&
          n.interventies.length === 1 && n.interventies[0].id === 'I001' && n.interventies[0].status === 'Akkoord' && n.interventies[0].maatregel === 'Tear met aanname' && JSON.stringify(n.interventies[0].betreft) === JSON.stringify(m.interventies[0].betreft);
        return { ok, detail: n ? n.activiteiten.length + ' activiteiten, ' + n.relaties.length + ' relaties, ' + n.scenarios.length + ' scenario, ' + res.fouten.length + ' meldingen · ' + bytes.length + ' bytes' : 'niet gelezen' };
      }
    },
    {
      naam: 'Labels: standaardlijst, één label per relatie en telling',
      uitleg: 'Nieuw model heeft de lijst Zekerheid (I, V, D). A ↔ B: B → A krijgt V (kan wijzigen), A → B krijgt D (ligt vast). In volgorde A, B is B → A de terugkoppeling: 1 op wijzigbare informatie.',
      test() {
        const m = bouw(['a', 'b'], [['A001', 'A002'], ['A002', 'A001']]);
        const std = m.labels.map(l => l.letter + (l.wijzigbaar ? '+' : '-')).join(' ');
        M.zetLabel(m, 'A002', 'A001', 'V'); M.zetLabel(m, 'A001', 'A002', 'D'); M.zetLabel(m, 'A001', 'A002', 'X');
        const t = M.labelTelling(m, ['A001', 'A002']);
        return { ok: std === 'I+ V+ D-' && M.vindRelatie(m, 'A001', 'A002').label === '' && t.wijzigbaarTerug === 1 && t.vastTerug === 0 && t.per.V.terug === 1, detail: 'lijst ' + std + ' · op wijzigbare info ' + t.wijzigbaarTerug + ' · onbekend label X geweigerd' };
      }
    },
    {
      naam: 'Labels: oud bestand en verwijderd label',
      uitleg: 'Een bestand zonder labellijst krijgt de lijst Zekerheid; een relatielabel dat niet in de lijst staat, vervalt. Verwijder je een label, dan vervalt het bij de relaties.',
      test() {
        const oud = { activiteiten: [{ id: 'A001', naam: 'a' }, { id: 'A002', naam: 'b' }], relaties: [{ van: 'A001', naar: 'A002', soort: 'I', label: 'Q' }, { van: 'A002', naar: 'A001', soort: 'H', label: 'D' }] };
        const m = M.normaliseer(oud);
        const ok1 = m.labels.length === 3 && M.vindRelatie(m, 'A001', 'A002').label === '' && M.vindRelatie(m, 'A002', 'A001').label === 'D';
        M.verwijderLabel(m, 'D');
        return { ok: ok1 && M.vindRelatie(m, 'A002', 'A001').label === '' && m.labels.length === 2, detail: 'labels na openen: ' + (ok1 ? 'goed' : 'fout') + ' · na verwijderen D: ' + m.labels.map(l => l.letter).join(' ') };
      }
    },
    {
      naam: 'Projectgegevens: opslaan in Excel en weer openen',
      uitleg: 'Projectnaam, versie, datum, status, eigenaar en omschrijving gaan mee in het werkbestand en komen bij openen ongewijzigd terug.',
      async test() {
        const m = M.normaliseer(JSON.parse(JSON.stringify(DSM.voorbeeld)));
        m.naam = 'Nieuwbouw hal 3';
        ['versie:1.2', 'datum:2026-11-27', 'eigenaar:J. Jansen', 'omschrijving:Ontwerpproces van de nieuwe hal.\nInclusief vergunning.', 'status:Voorlopig'].forEach(x => { const i = x.indexOf(':'); M.zetProject(m, x.slice(0, i), x.slice(i + 1)); });
        const res = await DSM.excelio.leesWerkbestand(DSM.xlsx.maak(DSM.excelio.werkbestandBladen(m)).buffer, 'p.xlsx'), n = res.model, p = n && n.project;
        const ok = !!p && n.naam === 'Nieuwbouw hal 3' && p.versie === '1.2' && p.datum === '2026-11-27' && p.status === 'Voorlopig' && p.eigenaar === 'J. Jansen' && p.omschrijving.indexOf('vergunning') > 0;
        return { ok, detail: p ? M.projectRegel(n) : 'niet gelezen' };
      }
    },
    {
      naam: 'Status Definitief wordt Gewijzigd na een wijziging',
      uitleg: 'Na het vaststellen (Definitief) maakt elke wijziging aan het model de status Gewijzigd; het aanpassen van de projectgegevens zelf niet.',
      test() {
        const m = M.normaliseer(JSON.parse(JSON.stringify(DSM.voorbeeld)));
        M.zetProject(m, 'status', 'Definitief'); M.zetProject(m, 'eigenaar', 'Piet');
        const blijft = !M.controleerDefinitief(m) && m.project.status === 'Definitief';
        M.zetRelatie(m, 'A001', 'A003', 'I'); m.invoerversie++;   // zoals het scherm doet bij elke wijziging
        const wordt = M.controleerDefinitief(m) && m.project.status === 'Gewijzigd';
        return { ok: blijft && wordt, detail: 'na eigenaar: ' + (blijft ? 'Definitief' : 'fout') + ' · na relatie: ' + m.project.status };
      }
    },
    {
      naam: 'Alle bestanden uit dezelfde versie',
      uitleg: 'Elk script en style.css melden hun versie; die moet gelijk zijn aan de versie van deze pagina. Zo niet, dan gebruikt de browser nog een oude kopie.',
      test() {
        const f = M.versiecontrole();
        const v = (document.querySelector('meta[name="dsm-versie"]') || {}).content;
        return { ok: !f.length, detail: f.length ? f.map(x => x.bestand + ': ' + x.versie).join(', ') : 'alle bestanden op versie ' + v };
      }
    },
    {
      naam: '100 activiteiten binnen redelijke tijd',
      uitleg: 'Een model van 100 activiteiten met een keten en enkele terugkoppelingen wordt geanalyseerd.',
      test() {
        const namen = []; for (let i = 1; i <= 100; i++) namen.push('Activiteit ' + i);
        const rel = []; for (let i = 1; i < 100; i++) rel.push([M.maakId(i), M.maakId(i + 1)]);
        for (let i = 10; i <= 100; i += 10) rel.push([M.maakId(i), M.maakId(i - 9)]);
        const m = bouw(namen, rel); m.instellingen.tijdlimietMs = 2000;
        const t = Date.now(), r = A.analyseer(m), ms = Date.now() - t;
        return { ok: r.volgorde.length === 100 && ms < 10000, detail: ms + ' ms, ' + r.aantalIteratieblokken + ' blok(ken), bewezen: ' + (r.bewezen ? 'ja' : 'nee') };
      }
    }
  ];

  async function draaiAlle() {
    const uit = [];
    for (const c of controles) {
      try { const r = await c.test(); uit.push({ naam: c.naam, uitleg: c.uitleg, ok: !!r.ok, detail: r.detail }); }
      catch (e) { uit.push({ naam: c.naam, uitleg: c.uitleg, ok: false, detail: 'Fout: ' + e.message }); }
    }
    return uit;
  }

  DSM.controle = { controles, draaiAlle };
})(typeof window !== 'undefined' ? window : globalThis);
