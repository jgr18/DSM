# DSM

**Versie 0.9.4** — het versienummer staat in de kop. Na een update laadt de browser dankzij `?v=0.9.4` achter de scripts en de opmaak de nieuwe bestanden.

Webtool voor de analyse van projecten en processen met een Design Structure Matrix (DSM). De tool draait volledig in de browser: er is geen server, database of account nodig.

## Mogelijkheden

**Invoer**
- Activiteiten toevoegen door te typen of te plakken uit Excel: één per regel, `naam` of `naam ⇥ verantwoordelijke`.
- Elke activiteit krijgt een unieke, blijvende ID (A001, A002, …). Een verwijderde ID wordt nooit opnieuw uitgegeven.
- Relaties vastleggen in de matrix. Een **rij** is de **ontvanger** (heeft informatie nodig) en een **kolom** is de **leverancier**. A → B betekent: B heeft informatie van A nodig.
- Interventies: logboek van maatregelen bij iteratieblokken en terugkoppelingen.
- Vier soorten relaties: **informatie** (blauw vakje zonder letter, toets I), **H** harde uitvoeringsvoorwaarde, **B** bescherming en **◆** voorwaardelijk (keuze, toets V).
- Per relatie: welke informatie nodig is, en later eventueel zekerheid, frequentie en bron.
- Met het toetsenbord snel invoeren: pijltjes, I/H/B, Delete en Enter.

**Analyse**
- Iteratieblokken bepalen met het algoritme van Tarjan.
- De blokken worden topologisch geordend. Bij een keuze gaat het blok met de laagste ID voor.
- Binnen elk blok wordt de beste volgorde gezocht volgens deze doelvolgorde:
  1. harde voorwaarden respecteren;
  2. het aantal terugkoppelingen minimaliseren;
  3. (instelbaar) minder terugkoppelingen met wisseling van verantwoordelijke;
  4. de totale terugkoppelafstand minimaliseren.
  Op de achtergrond kiest de tool bij gelijke score steeds dezelfde volgorde, zodat de uitkomst reproduceerbaar is.
- Blokken tot en met 8 activiteiten (instelbaar, maximaal 9) worden volledig doorzocht. De uitkomst is dan **bewezen optimaal** voor deze doelvolgorde.
- Grotere blokken krijgen een gulzige start plus lokaal verplaatsen, tot er geen verbetering meer is of de tijdlimiet is bereikt. De tool meldt dan **"beste gevonden — niet bewezen"**, met de reden.
- Een harde tegenspraak, een kring van alleen harde voorwaarden, wordt gemeld.
- Alle activiteiten en relaties blijven behouden; alleen de volgorde verandert. Een iteratieblok is een eerste aanknopingspunt voor nader onderzoek en procesverbetering.

**Vergelijking**
- De oorspronkelijke en de voorgestelde volgorde naast elkaar: het aantal terugkoppelingen (ook met wisseling van verantwoordelijke), de totale en grootste terugkoppelafstand, geschonden harde voorwaarden en de activiteiten per iteratieblok.
- Welke activiteiten en blokken structureel parallel kunnen.
- Wijzigingsimpact: welke activiteiten direct en indirect mogelijk geraakt worden door een wijziging.
- Het zijn structurele maten. Ze worden niet omgerekend naar hersteluren of doorlooptijd, en capaciteit valt buiten de analyse.

**Controleerbaarheid**
- De analyse bewaart de invoerversie en de instellingen waarmee hij is berekend.
- Na een relevante wijziging staat de analyse op **verouderd**.
- Foutmeldingen noemen de bron (bijvoorbeeld het plakveld met regelnummer) en een herstelactie.
- `controle.html` rekent vaste controlevoorbeelden door: ketens, cycli, losse blokken, harde voorwaarden en tegenspraken, gewijzigde regelvolgorde, actualiteit, ID's en een model van 100 activiteiten.

**Nog niet beschikbaar:** het opgemaakte rapport (PDF en Excel met handleiding). Ook afdelingen, beschikbaarheidsdatums, doorlooptijd, capaciteit en simulatie zitten er nog niet in.

## Wijzigingen in versie 0.9.4
- **Afdruk:** elk onderdeel (en dus elke matrix) begint op een nieuw blad; alleen de samenvatting staat direct onder de projectgegevens.

## Wijzigingen in versie 0.9.3: projectgegevens en versiecontrole
- **Projectgegevens:** paneel Project op het tabblad Activiteiten met projectnaam, versie, datum van de versie, status (Concept, Voorlopig, Definitief, Gewijzigd), eigenaar en omschrijving. Versie, status en eigenaar staan ook in de kop.
- Status **Definitief** wordt automatisch **Gewijzigd** zodra er daarna iets aan het model verandert.
- **Afdruk:** projectgegevens bovenaan de eerste pagina en in de bronregel van elk onderdeel, met de datum en tijd van afdrukken.
- **Bestandsnaam** bij opslaan: `DSM <projectnaam> v<versie> <datum van de versie>`, bijv. `DSM Inzetplanning v1.0 2026-11-27.xlsx`.
- **Werkbestand:** projectgegevens op Toelichting en (wijzigbaar, wordt weer gelezen) op Instellingen. Oudere werkbestanden blijven te openen.
- **Versiecontrole:** elk script en de opmaak melden hun versie; wijkt er een af, dan toont de DSM een melding met de betrokken bestanden. Ook als controle op de controlepagina.

## Wijzigingen in versie 0.9.2

- **Schermruimte beter benut:** de pagina gebruikt nu de volle breedte van het venster (eerst maximaal 1600 pixels).
- **Vakjesgrootte:** de vakjes van de matrix worden afgestemd op de beschikbare breedte én hoogte. Ze zijn 22 tot 40 pixels groot en blijven vierkant.
- **Scrollbalk:** verschijnt pas als de matrix bij de kleinste vakjes (22 pixels) niet meer in het venster past.
- **Namen:** lange activiteitnamen krijgen meer ruimte voordat ze worden afgekapt.

## Wijzigingen in versie 0.9.1 (herstel)

- **Afdrukken:** het goudkleurige kader om een iteratieblok stond op de tweede pagina verkeerd als een matrix over meer pagina's werd afgedrukt. Het kader is nu een rand van de vakjes zelf, zodat het altijd op de goede plek staat: op het scherm, in de afdruk en na een paginabreuk. Bij een paginabreuk herhaalt de kopregel met de kolomnummers zich, en een rij wordt niet meer over twee pagina's verdeeld.

## Wijzigingen in versie 0.9: labels

- **Eén label per relatie**, uit een labellijst per model. Een nieuw model begint met **Zekerheid van de informatie**:
  - I Indicatief: kan nog wijzigen;
  - V Voorlopig: kan nog wijzigen;
  - D Definitief: ligt vast.
- **Weergave:** het label staat altijd klein rechtsonder in het vakje, als een gekleurd blokje met de letter, bij elke soort hetzelfde. In Excel staat het achter een punt (·D, H·D). Soorten en labels staan los van elkaar: een label verandert de optimalisatie niet.
- **Kiezen:** met de knoppen rechts, of met de toetsen 1–9; − haalt het label weg.
- **Beheren:** in het paneel Labels op Relaties stel je per label de letter, de betekenis, de kleur en "kan wijzigen" in, en de volgorde. Je kunt labels toevoegen of verwijderen, en het sjabloon herstellen.
- **Kengetallen:**
  - "Op wijzigbare informatie" op DSM analyse: terugkoppelingen op informatie die nog kan wijzigen, dus kans op rework;
  - op Vergelijking een tabel met terugkoppelingen per label.
- **Oplichten:** klik een label in de legenda om de relaties met dat label te laten oplichten.
- **Excel:** een (groen) tabblad Labels en de kolom Label bij Relaties, die weer worden ingelezen. Labels staan ook in de matrix, de vergelijking en de legenda van de afdruk.
- **Voorbeeldmodel:** bevat nu een aantal labels.
- **Controles:** 2 nieuwe controles voor labels, en de Excel-controle neemt de labels mee. 23 in totaal.

## Wijzigingen in versie 0.8: interventies

Naar het voorbeeld van de assessmentplanner.

- **Tabblad Interventies:** een logboek van maatregelen om iteratie en rework te beperken. Per interventie leg je vast:
  - datum en soort maatregel;
  - betreft: activiteiten, relaties, iteratieblokken, keuzepunten of scenario's (zoeken, + of Kiezen…);
  - wat is aangepast of voorgesteld, de reden en met wie overlegd;
  - de status: Akkoord, In afwachting, Niet akkoord of Vervallen.
  
  De lijst staat met de nieuwste bovenaan en heeft een filter.
- **Tien soorten maatregel:** Volgorde aanpassen, Tear met aanname, Overlappen, Informatie eerder uitwisselen, Activiteit splitsen, Activiteiten samenvoegen, Activiteit toevoegen of schrappen, Samen uitvoeren, Relatie aanpassen en Anders. Uitleg per soort staat in de helpfunctie.
- **"Nu:" per interventie:** laat zien hoe het onderdeel er in de huidige analyse voor staat, bijvoorbeeld of de relatie nog een terugkoppeling is, of het blok nog bestaat en wat het scenario oplevert.
- **Snelknop "Interventie vastleggen…"** bij een relatie op DSM analyse (vult ook het iteratieblok in) en bij een scenario.
- **Excel:** het tabblad Interventies (groen) wordt weer ingelezen. Het staat ook bij afdrukken.

## Wijzigingen in versie 0.7: Excel en afdrukken

Overgenomen uit de assessmentplanner.

- **Opslaan = Excel-werkbestand** (.xlsx), met tabbladkleuren per soort:
  - grijs: Toelichting en Instellingen;
  - groen: de invoer (Activiteiten, Relaties, Keuzepunten, Scenario's, Tears), die bij Openen weer wordt ingelezen;
  - blauw: de uitvoer (DSM oorspronkelijk, DSM voorgesteld, Blokken, Vergelijking, Parallel, Scenariovergelijking).
- **Openen** leest .xlsx én .json. Een reservekopie als .json kan via Export & afdrukken.
- **Tabblad Export & afdrukken** (was Rapportage):
  - vinkjes per onderdeel en de sneltoetsen Alleen resultaat / Alles / Niets;
  - een voorvertoning die precies laat zien wat er wordt afgedrukt;
  - elk onderdeel op een nieuwe pagina, A4 liggend, met de kleuren behouden; via de printdialoog maak je er een PDF van.
- **Nieuwe bestanden:** `js/xlsx.js` en `js/xlsxlezen.js` (Excel schrijven en lezen, zonder externe bibliotheken; uit de assessmentplanner) en `js/excelio.js` (indeling van het werkbestand).
- **Controles:** er is een controle bij voor opslaan en weer openen in Excel, dus 21 in totaal.

## Wijzigingen in versie 0.6

- **Voorwaardelijke relaties (◆, toets V) en keuzepunten:**
  - Alle ◆-relaties vanuit één activiteit vormen een keuzepunt met twee of meer opties, waarvan er precies één wordt uitgevoerd.
  - Welke activiteiten bij een optie horen en waar de opties samenkomen, leidt de DSM af uit de relaties. Per optie vul je een naam in; bij het keuzepunt een vraag.
  - Bij Parallelle mogelijkheden staan opties als alternatief.
  - In een scenario kies je per keuzepunt een optie en reken je de uitkomst door.
  - Er zijn 4 nieuwe controles, dus 20 in totaal.
- **Kop:** het woord "werkbank" is weg uit de kop van de DSM en van de controlepagina.
- **Zelfiteratie verwijderd:** de functie is helemaal weg. De diagonaal toont alleen nog het volgnummer. Oude bestanden met zelfiteraties gaan gewoon open; de zelfiteraties worden genegeerd.
- **Kengetallen:** "maten" heten nu overal "kengetallen".
- **Doelvolgorde:** de gelijkstandregel ("laagste ID eerst") staat niet meer in de doelvolgorde. Op de achtergrond blijft hij bestaan, zodat dezelfde invoer altijd dezelfde uitkomst geeft.
- **Iteratieblok:** wordt nu uitgelegd als een eerste aanknopingspunt voor nader onderzoek en procesverbetering, en niet meer als "geen advies".
- **Helppagina, figuur:** een eigen Nederlandstalige figuur met de vier basispatronen: sequentieel, parallel, gekoppeld en voorwaardelijk. Elk patroon staat er als stroomschema en als DSM, met uitleg. De figuur is gebaseerd op Eppinger & Browning, figuur 6.2.
- **Ook in deze versie** (al eerder gemaakt, na 0.5):

  - **Informatie en Aanname toegestaan samengevoegd:** de soorten I en A zijn nu één soort. Het verschil voegde voor de analyse niets toe: boven de diagonaal geldt voor beide dat er kans op rework is.
  - **Weergave:** een informatierelatie is een blauw vakje zonder letter. Alleen H en B hebben nog een letter.
  - **Toets A:** vervallen. Oude bestanden met A worden bij het openen automatisch omgezet naar informatie.
  - **Tear op een informatierelatie:** mag, met de waarschuwing "Kans op rework".
  - **Helppagina:** aangepast aan de samenvoeging, en noemt de tool overal "de DSM".

## Wijzigingen in versie 0.5

- **Activiteiten verplaatsen:** pak een activiteit bij de ID (⠿) en sleep hem naar de nieuwe plek. Dat werkt met de muis en op een touchscreen. Een groenblauwe lijn laat zien waar de activiteit terechtkomt, en met <kbd>Esc</kbd> breek je het slepen af.
- **Met het toetsenbord:** <kbd>Alt</kbd> + <kbd>↑</kbd> of <kbd>↓</kbd> op de ID.
- **Knoppen:** de pijltjesknoppen zijn weg; het kruisje om te verwijderen blijft.

## Wijzigingen in versie 0.4: help en uitleg

- **Helppagina** (`help.html`), afdrukbaar, met 10 hoofdstukken:
  - wat een DSM is en hoe je de matrix leest;
  - de werkwijze;
  - de relatiesoorten en de zelfiteratie;
  - de analyse: Tarjan, de doelvolgorde, en "bewezen" tegenover "beste gevonden";
  - de maten;
  - scenario's en tears, met de regels per soort en waarom die zo zijn gekozen;
  - controleerbaarheid;
  - ontwerpkeuzes en verantwoording: wat uit de DSM-methode komt en wat een eigen keuze is;
  - een begrippenlijst.
- **Help-knop** in de kop: opent de helppagina vanaf het begin, in een eigen tabblad.
- **Helpmodus (?):** klik op een onderdeel, bijvoorbeeld een relatievakje, de diagonaal, een maat, een label of een tabblad. De helppagina opent dan precies bij de uitleg daarover, en die alinea wordt gemarkeerd. In helpmodus verandert er niets aan het model. Met <kbd>Esc</kbd> of "Helpmodus stoppen" stop je.
- **Relaties:** selecteer je een vakje met een relatie, dan staat rechts de volledige uitleg van die soort, net als bij de zelfiteratie.
- **Uitleg per soort** noemt nu ook wat voor die soort bij een tear geldt.

## Wijzigingen in versie 0.3: Scenario's & tears

- **Wat een tear is:** met een tear doorbreek je in een scenario bewust een terugkoppeling. De ontvanger begint dan met een vastgelegde aanname. De oorspronkelijke relatie blijft in het basismodel staan; alleen in het scenario telt hij niet mee voor de iteratieblokken en de volgorde.
- **Per tear leg je vast:**
  - de aanname;
  - de verantwoordelijke;
  - het controlemoment, in de vorm "na afronding van activiteit …";
  - de gevolgen als de aanname niet klopt.
- **Regels per soort:**
  - **A:** een tear mag; vastleggen is genoeg.
  - **I:** een tear mag, met een waarschuwing dat er kans op herstelwerk is.
  - **B:** stem eerst af met wie de grenzen stelt. Je legt vast met wie je hebt afgestemd en wat de status is. Een B-tear die nog niet is afgestemd, rekent wel mee in het scenario, maar staat als open punt "B-tear niet afgestemd".
  - **H:** een tear is niet toegestaan.
- **Scenario's beheren:** je maakt een scenario leeg of als kopie van een ander scenario. Je kunt een scenario een naam geven, kopiëren en verwijderen.
- **Tear vanuit DSM analyse:** bij de relatiegegevens van een terugkoppeling staat de knop "Tear maken in scenario…".
- **Vergelijken met de basis:** je ziet de terugkoppelingen, de afstand, de iteratieblokken, de B-tears die nog niet zijn afgestemd, de controlemomenten en de verschoven activiteiten.
- **Verouderd:** wijzig je het basismodel, de instellingen of de tears, dan staat een scenario op "verouderd". Met "Opnieuw berekenen" werk je het bij. Een tear waarvan de relatie is verdwenen of een harde voorwaarde is geworden, wordt gemeld met een herstelactie en telt niet mee.
- **Controles:** de controlepagina heeft 4 nieuwe controles voor tears, dus 17 in totaal.
- **Nieuw bestand:** `js/scenario.js` bevat de scenario- en tearlogica.

## Wijzigingen in versie 0.2

- **Iteratieblokken** krijgen een duidelijk kader in de matrix.
- **De diagonaal** is donkergrijs, met het volgnummer van de activiteit. De relaties hebben lichtere tinten, zodat diagonaal en relaties goed te onderscheiden zijn. Een zelfiteratie (↻) is bijna zwart. Je zet hem aan of uit met de spatiebalk op een vakje van de diagonaal.
- **Rijen en kolommen** hebben een volgnummer (1, 2, 3 …) in de getoonde volgorde.
- **Aanwijzen en selecteren:**
  - wijs je een vakje aan, dan lichten de kolomkop en de rijnamen van de ontvanger en de leverancier licht op;
  - selecteer je een vakje, dan worden ze sterk gekleurd;
  - een streepje links geeft de ontvanger (donker) en de leverancier (groenblauw) aan.
- **Selectiekleur:** selecteren is groenblauw, zodat het niet meer lijkt op de gele tint van een iteratieblok.
- **Vakjes** groeien mee met de beschikbare ruimte: tussen 22 en 40 pixels.
- **Hulplijnen:** na elke 5 rijen en kolommen staat een subtiele, iets dikkere lijn, die dunner is dan het blokkader.
- **Uitleg per relatiesoort:**
  - Relaties: wijs een soort aan in de legenda of bij *Geselecteerde cel*; de uitleg verschijnt rechts;
  - DSM analyse: wijs een item in de legenda aan; de uitleg verschijnt eronder.

## Opslag

- Het model wordt automatisch in de browser bewaard (localStorage). Dat geldt alleen voor die ene browser op die ene computer.
- Met **Opslaan** download je een modelbestand (`.json`) met alle activiteiten, relaties, instellingen en de laatste analyse. Met **Openen** laad je zo'n bestand weer in. Gebruik dit als back-up en om modellen uit te wisselen.
- Met **Voorbeeld** laad je een voorbeeldmodel van 12 activiteiten.

## Installatie

### Online via GitHub Pages
1. Maak op github.com een nieuwe repository aan, bijvoorbeeld `dsm-werkbank`, met zichtbaarheid **Public**.
2. Kies in de lege repository **uploading an existing file** en sleep alle bestanden en mappen uit deze map erin. Klik op **Commit changes**.
3. Ga naar **Settings → Pages**. Kies bij *Source* voor **Deploy from a branch**, met branch **main** en map **/ (root)**, en klik op **Save**.
4. Na een à twee minuten staat de tool op `https://<jouw-gebruikersnaam>.github.io/dsm-werkbank/`.

### Lokaal
Pak de map uit en dubbelklik op `index.html`. De tool werkt in een recente versie van Chrome, Edge, Firefox of Safari, ook zonder internet.

## Bestanden

| Bestand | Inhoud |
|---|---|
| `index.html` | De werkbank |
| `help.html` | Help en verantwoording |
| `controle.html` | Controlevoorbeelden van de rekenkern |
| `css/style.css` | Opmaak |
| `js/model.js` | Gegevensmodel, ID's, validatie en opslag |
| `js/analyse.js` | Tarjan, ordening, optimalisatie, maten en impact |
| `js/keuze.js` | Voorwaardelijke relaties en keuzepunten |
| `js/scenario.js` | Scenario's en tears |
| `js/xlsx.js`, `js/xlsxlezen.js` | Excel schrijven en lezen (uit de assessmentplanner) |
| `js/excelio.js` | Indeling van het Excel-werkbestand |
| `js/helpmodus.js` | Helpmodus: van onderdeel naar uitleg |
| `js/app.js` | Schermen en bediening |
| `js/controle.js` | Definitie van de controlevoorbeelden |
| `js/voorbeeld.js`, `voorbeelden/voorbeeldmodel.json` | Voorbeeldmodel |

## Methodische basis

De begrippen en de werkwijze volgen de DSM-methode zoals beschreven door Eppinger en Browning (*Design Structure Matrix Methods and Applications*), met nadruk op de hoofdstukken over procesarchitectuur. Of de tool volledig overeenkomt met het boek, is nog niet passage voor passage gecontroleerd.
