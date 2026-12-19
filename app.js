/* Dashboard Docente — PWA statica, nessuna build.
   Riproduce riferimento/Dashboard Docente.dc.html, ma i dati arrivano dal JSON dell'endpoint
   Apps Script (schema in dashboard.schema.json). Regola: mai dati di esempio nell'interfaccia;
   se una fonte non risponde, la sezione mostra lo stato vuoto. */
'use strict';

/* ---------- costanti di interfaccia (non dati) ---------- */
const ORE_SCUOLA = [{n:1,s:'08:10',e:'09:10'},{n:2,s:'09:10',e:'10:05'},{n:3,s:'10:15',e:'11:10'},{n:4,s:'11:10',e:'12:05'},{n:5,s:'12:15',e:'13:05'},{n:6,s:'13:05',e:'13:55'}];
const GG = ['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato'];
const G3 = ['dom','lun','mar','mer','gio','ven','sab'];
const MESI = ['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
const CMD = {
  orario: 'Mostrami l\'orario dei prossimi giorni con classe e laboratorio per ogni ora (skill orario-docente-promemoria).',
  firme: 'Scrivi le firme di oggi per Classeviva (skill firme-registro-classeviva): controlla prima Classroom in tempo reale.',
  report: 'Prepara le lezioni del prossimo giorno di scuola e aggiorna il Report lezioni (skill prepara-lezioni).',
  circolari: 'Controlla le nuove circolari in posta/ClasseViva e gestiscile con la skill gestione-circolari-ciusa.'
};
const FASI = [
  {id:'mattina',nome:'Mattina',range:'06:00 – 13:55',desc:'Orario e lezioni'},
  {id:'pomeriggio',nome:'Pomeriggio',range:'14:00 – 19:54',desc:'Firme registro'},
  {id:'sera',nome:'Sera',range:'dalle 19:55',desc:'Report lezioni di domani'}
];
const ORDINI = {
  mattina:['orario','firme','circolari','scadenze','classi','report','ricond','orient','ut','note'],
  pomeriggio:['firme','circolari','scadenze','orario','report','classi','ricond','orient','ut','note'],
  sera:['report','orario','circolari','scadenze','firme','classi','ricond','orient','ut','note']
};
const NUM = {orario:'01',firme:'02',report:'03',circolari:'04',scadenze:'05',classi:'06',ricond:'07',orient:'08',ut:'09',note:'10'};
const FONTI = [['gmail','Gmail'],['posta_scuola','Posta scuola'],['classroom','Classroom'],['calendar','Calendar'],['classeviva','ClasseViva']];
const STATI = ['Aperta','In corso','Chiusa'];
const LABS = ['Arrakis','Matrix','Lab. 21','Neo Tokio','Skynet','Altro'];
const MOCK_NOME = new URLSearchParams(location.search).get('mock') || '';
const MOCK_URL = './dev/' + (/^[a-z_][\w-]*$/i.test(MOCK_NOME) ? MOCK_NOME : 'esempio-21-10-2026') + '.json';
const LOCALE = ['localhost','127.0.0.1'].includes(location.hostname);
// "Apri in Claude" apre l'app, non il browser: sul Mac lo schema claude:// dell'app desktop,
// su iPhone/iPad claude.ai/new, che è un link universale dell'app Claude per iOS.
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const MAC = !IOS && /Macintosh/.test(navigator.userAgent);
// Le circolari di ClasseViva e Segreteria Digitale non si aprono nella mail di notifica: su iPhone/iPad
// nell'app ClasseViva Docenti, tramite il Comando rapido "Apri ClasseViva" (l'app non ha link diretti);
// sul Mac nella bacheca web di ClasseViva.
const CLASSEVIVA_BACHECA = 'https://web.spaggiari.eu/sif/app/default/bacheca_personale.php';
const CLASSEVIVA_COMANDO = 'shortcuts://run-shortcut?name=' + encodeURIComponent('Apri ClasseViva');
const daClasseviva = i => i.fonte === 'ClasseViva' || i.fonte === 'Segreteria Digitale';
const claudeLink = t => `href="${(MAC ? 'claude://claude.ai/new?q=' : 'https://claude.ai/new?q=') + encodeURIComponent(t)}"${MAC ? '' : ' target="_blank" rel="noopener"'}`;
const K = {endpoint:'pd_endpoint',token:'pd_token',last:'pd_last',ut:'pd_ut',note:'pd_note',done:'pd_firme_done',variante:'pd_variante',tema:'pd_tema',mod:'pd_firme_mod',coda:'pd_firme_coda',nascoste:'pd_circ_nascoste',lette:'pd_circ_lette',credito:'pd_credito',verifiche:'pd_verifiche',elenchi:'pd_elenchi',eleSel:'pd_elenchi_sel',docChiuse:'pd_doc_chiuse',pmFatti:'pd_pm_fatti',lab:'pd_laboratori',cred:'pd_credenziali'};

const CORNERS = '<i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i>';
const ICON_ALERT = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"></path><path d="M12 9v4"></path><path d="M12 17h.01"></path></svg>';
const ICON_LUCCHETTO = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10.5" width="16" height="10.5" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/></svg>';
const ICON_REFRESH = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"></path><path d="M16 16h5v5"></path></svg>';

/* ---------- utilità ---------- */
const tm = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const pad = n => String(n).padStart(2, '0');
const dmy = d => pad(d.getDate()) + '/' + pad(d.getMonth() + 1);
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const hm = d => pad(d.getHours()) + ':' + pad(d.getMinutes());
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); x.setHours(12, 0, 0, 0); return x; };
const hhmm = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
const PRONTA = 5; // la bozza della firma compare 5 minuti dopo la fine dell'ora (o del blocco di ore consecutive)
const durata = m => m >= 60 ? Math.floor(m / 60) + ' h ' + pad(m % 60) + ' min' : m + ' min';
const oreLabel = b => b.first === b.last ? b.first + 'ª ora' : b.first + 'ª–' + b.last + 'ª ora';
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl = u => /^https:\/\//i.test(String(u || '')) ? esc(u) : '';
const ls = {
  get(k, def) { try { const v = localStorage.getItem(k); return v === null ? def : v; } catch (e) { return def; } },
  json(k, def) { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch (e) { return def; } },
  set(k, v) { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};

/* Ora simulata per i test: ?ora=11:06 e/o ?data=2026-10-20 */
const Q = new URLSearchParams(location.search);
const SIM = { ora: /^\d{2}:\d{2}$/.test(Q.get('ora') || '') ? Q.get('ora') : null, data: /^\d{4}-\d{2}-\d{2}$/.test(Q.get('data') || '') ? Q.get('data') : null };
function adesso() {
  const n = new Date();
  if (SIM.data) { const [y, m, d] = SIM.data.split('-').map(Number); n.setFullYear(y, m - 1, d); }
  if (SIM.ora) { const [h, mi] = SIM.ora.split(':').map(Number); n.setHours(h, mi, 0, 0); }
  return n;
}

/* ---------- stato ---------- */
const S = {
  data: null, loading: false, refreshing: false, error: null, lastFetch: 0, offline: false, cachedAt: null,
  mock: LOCALE && (Q.has('mock') || ls.get(K.endpoint) === 'mock'),
  setup: false, setupErr: '', pin: null, copied: null,
  done: ls.json(K.done, {}), mod: ls.json(K.mod, {}), coda: ls.json(K.coda, []), nascoste: ls.json(K.nascoste, []), lette: ls.json(K.lette, []), docChiuse: ls.json(K.docChiuse, []), docEsiti: {}, pmFatti: ls.json(K.pmFatti, []), pmChiesto: false, ultimaFirmata: 0, invio: null, invioErr: '', trascina: false, tickets: ls.json(K.ut, []), note: ls.get(K.note, ''),
  utLab: LABS[0], utText: '',
  variante: ls.get(K.variante, 'A'), tema: ls.get(K.tema, 'auto'),
  pagina: '', menu: false, storicoAperte: new Set(), credito: ls.json(K.credito, null), crUsd: '', crData: '',
  ver: { dati: ls.json(K.verifiche, null), carico: false, err: '', at: 0 }, verSel: '', verClasse: '', verCorr: {},
  ele: { dati: ls.json(K.elenchi, null), carico: false, err: '', classe: '', sel: ls.json(K.eleSel, {}), titolo: '' },
  lab: { dati: ls.json(K.lab, null), carico: false, err: '', sel: '', pc: '', bozza: null, datiLab: false, bozzaLab: null, nuovo: null, mostraPw: false, pdfPw: true, fatto: '' },
  // credenziali: in memoria solo finché la sezione è sbloccata (chiave non estraibile); sul dispositivo resta solo il blocco cifrato
  cred: { blob: ls.json(K.cred, null), letto: !!ls.json(K.cred, null), carico: false, err: '', key: null, sale: null, iter: 0, voci: null, fase: '', tmp: null, msg: '', errPat: '', errori: 0, attesaFino: 0, lavoro: '', apri: '', bozza: null, cerca: '', fatto: '', tocco: 0, sfondo: 0 }
};
// Navigazione: «Oggi» è la schermata iniziale, ogni sezione ha la sua pagina (#firme, #verifiche, …).
// Sul computer menu laterale, su iPhone/iPad barra in basso con le voci principali e «Menu» per le altre.
const I = d => `<svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONE = {
  '': I('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>'),
  orario: I('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  firme: I('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>'),
  report: I('<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>'),
  circolari: I('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
  scadenze: I('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>'),
  classi: I('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>'),
  verifiche: I('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 13l2 2 4-4"/>'),
  elenchi: I('<path d="M10 6h10M10 12h10M10 18h10"/><path d="m3 6 1.5 1.5L7 5M3 12l1.5 1.5L7 11"/><rect x="3" y="16.5" width="3.5" height="3.5" rx=".5"/>'),
  credenziali: I('<rect x="4" y="10.5" width="16" height="10.5" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/><circle cx="12" cy="15.5" r="1.3"/>'),
  laboratori: I('<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/><path d="M7 8h4M7 11h2"/>'),
  incarichi: I('<path d="M14.5 6.5a4 4 0 0 0-5.3 5.3L3 18l3 3 6.2-6.2a4 4 0 0 0 5.3-5.3l-2.5 2.5-2.5-2.5z"/>'),
  note: I('<path d="M5 3h14v12l-6 6H5z"/><path d="M13 21v-6h6"/>'),
  spesa: I('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  impostazioni: I('<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>'),
  menu: I('<path d="M4 6h16M4 12h16M4 18h16"/>')
};
const PAGINE = [
  ['Giornata', [['', 'Oggi'], ['orario', 'Orario'], ['firme', 'Firme'], ['report', 'Report lezioni']]],
  ['Scuola', [['circolari', 'Circolari'], ['scadenze', 'Scadenze'], ['classi', 'Classi'], ['verifiche', 'Verifiche'], ['elenchi', 'Elenchi alunni'], ['credenziali', 'Credenziali']]],
  ['Incarichi', [['incarichi', 'Ufficio tecnico e incarichi'], ['laboratori', 'Laboratori'], ['note', 'Note rapide']]],
  ['Sistema', [['spesa', 'Spesa Claude'], ['impostazioni', 'Impostazioni']]]
];
const VOCI = PAGINE.flatMap(([, v]) => v), NOME_PAGINA = Object.fromEntries(VOCI);
const GRUPPO = Object.fromEntries(PAGINE.flatMap(([g, v]) => v.map(([id]) => [id, g])));
const TAB = ['', 'firme', 'report', 'verifiche']; // barra in basso (più «Menu»)
const paginaDaHash = () => { const h = location.hash.slice(1); return h && h in NOME_PAGINA ? h : ''; };
S.pagina = paginaDaHash();
const collegato = () => S.mock || (ls.get(K.endpoint) && ls.get(K.token));

/* ---------- dati ---------- */
function urlDati(refresh) {
  if (S.mock) return MOCK_URL;
  const ep = ls.get(K.endpoint, '');
  return ep + (ep.includes('?') ? '&' : '?') + 'token=' + encodeURIComponent(ls.get(K.token, '')) + (refresh ? '&refresh=1' : '') + '&_=' + Date.now();
}
function valido(j) { return j && typeof j === 'object' && j.meta && Array.isArray(j.circolari) && Array.isArray(j.scadenze); }

async function scarica(url) {
  const r = await fetch(url, { cache: 'no-store', credentials: 'omit', redirect: 'follow' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  if (j && j.errore) { const e = new Error(j.errore); e.auth = /autorizzat/i.test(j.errore); throw e; }
  if (!valido(j)) throw new Error('risposta non valida');
  return { j, daCache: r.headers.get('X-Dashboard-Cache') === '1' };
}

async function carica(refresh) {
  if (!collegato() || S.loading) return;
  S.loading = true; S.refreshing = !!refresh; S.error = null; render();
  try {
    const { j, daCache } = await scarica(urlDati(refresh));
    S.data = j; S.offline = daCache; S.cachedAt = daCache ? (j.meta.aggiornato || null) : null;
    if (!daCache && !S.mock) { ls.set(K.last, j); svuotaCoda(); }
    // lo stato "firmata" confermato dal backend sostituisce quello locale (vale per tutti i dispositivi)
    Object.keys(S.done).forEach(k => { const [y, m, g, o] = k.split('-'), r = firmaRec(((j.firme || {})[y + '-' + m + '-' + g] || {})[o]); if (!!r.firmata === !!S.done[k] && !S.coda.some(q => q.azione === 'firmata')) delete S.done[k]; });
    ls.set(K.done, S.done);
  } catch (err) {
    S.error = err.auth ? 'Codice di accesso non valido: controlla il collegamento.' : 'Endpoint non raggiungibile (' + (err.message || err) + ').';
    if (!err.auth) {
      const last = S.data || (!S.mock && ls.json(K.last, null));
      if (valido(last)) { S.data = last; S.offline = true; S.cachedAt = last.meta.aggiornato || null; }
    }
  } finally {
    S.loading = false; S.refreshing = false; S.lastFetch = Date.now(); render();
  }
}

/* ---------- orario: dal JSON (orario.json su Drive), mai cablato ---------- */
function modello(data) {
  const o = data && data.orario;
  const sett = o && o.settimana && typeof o.settimana === 'object' && Object.keys(o.settimana).length ? o.settimana : null;
  const ore = o && Array.isArray(o.ore) && o.ore.length ? o.ore : ORE_SCUOLA;
  const lab = (o && o.lab) || {}, labOra = (o && o.lab_ora) || {}; // lab_ora: eccezioni di una singola ora (giorno → ora → laboratorio)
  // calendario scolastico dal backend: motivo del giorno senza lezioni (festività, vacanze, sospensioni), altrimenti null
  const cal = data && data.calendario;
  const festa = d => {
    if (!cal) return null;
    const g = iso(d);
    if ((cal.inizio && g < cal.inizio) || (cal.fine && g > cal.fine)) return 'fuori dall\'anno scolastico';
    const s = (cal.sospensioni || []).find(x => g >= x.da && g <= x.a);
    return s ? s.motivo : null;
  };
  const settimanali = d => { if (!sett) return []; const x = sett[d.getDay()] || {}; return ore.filter(h => x[h.n]).map(h => ({ ...h, cls: x[h.n], lab: (labOra[d.getDay()] || {})[h.n] || lab[x[h.n]] || '' })); };
  const lessons = d => festa(d) ? [] : settimanali(d);
  const blocks = d => { const out = []; lessons(d).forEach(l => { const b = out[out.length - 1]; if (b && b.cls === l.cls && b.last === l.n - 1) { b.last = l.n; b.e = l.e; b.num++; } else out.push({ cls: l.cls, lab: l.lab, first: l.n, last: l.n, s: l.s, e: l.e, num: 1 }); }); return out; };
  const nextSchool = d => {
    for (let i = 1; i < 21; i++) { const x = addDays(d, i); if (sett ? lessons(x).length : x.getDay() !== 0 && !festa(x)) return x; }
    return addDays(d, 1);
  };
  return { has: !!sett, ore, lessons, settimanali, festa, blocks, nextSchool, vigore: o && o.vigore };
}

/* ---------- componenti ---------- */
const empty = (titolo, sugg) => `<p class="empty"><b>${esc(titolo)}</b>${sugg ? `<span>${esc(sugg)}</span>` : ''}</p>`;
const alertBox = html => `<div class="alert" role="status">${ICON_ALERT}<span>${html}</span></div>`;
function fonte(nome) { const f = S.data && S.data.meta && S.data.meta.fonti && S.data.meta.fonti[nome]; return f || { ok: false, errore: 'stato sconosciuto', letti: 0 }; }
function cmdFooter(id, primary, auto) {
  const t = CMD[id], lab = S.copied === 'cmd-' + id ? 'Copiato' : 'Copia comando', link = claudeLink(t);
  const btn = primary
    ? `<button class="btn btn-primary blueprint" data-act="copy" data-key="cmd-${id}">${CORNERS}${lab}</button><a class="btn btn-secondary" ${link}>Apri in Claude</a>`
    : `<button class="btn btn-secondary" data-act="copy" data-key="cmd-${id}">${lab}</button><a class="btn btn-ghost" ${link}>Apri in Claude</a>`;
  return `<footer class="cmdf${auto ? ' auto' : ''}"><code class="cmd">${esc(t)}</code><div class="row">${btn}</div></footer>`;
}
function head(id, c, titolo, tag) {
  return `<header class="sec-h"><div><span class="kicker">${esc(c.k[id])}</span><h3>${titolo}</h3></div>${tag || ''}</header>`;
}
const sec = (id, c, inner, gap = 14) => `<section class="blueprint sec" id="s-${id}" style="order:${c.o[id]};grid-column:${c.g[id]};border-color:${c.fb[id]};gap:${gap}px">${CORNERS}${inner}</section>`;

/* testi da copiare, indicizzati per chiave (evita di metterli negli attributi) */
let COPIE = {};

/* ---------- render ---------- */
function render() {
  if (S.trascinoFile || PAT.attivo) return; // non ridisegnare mentre si trascina un file o si disegna la sequenza // durante il trascinamento di un file del report la scheda di origine deve restare nel DOM
  if (S.pagina !== 'credenziali') bloccaCredenziali(); // uscendo dalla pagina la sezione si richiude
  const root = document.getElementById('app');
  document.documentElement.dataset.theme = S.tema;
  const act = document.activeElement, focusId = act && act.id, sel = act && 'selectionStart' in act ? [act.selectionStart, act.selectionEnd] : null, top = act ? act.scrollTop : 0;

  if (!collegato() || S.setup) root.innerHTML = renderSetup();
  else if (!S.data) root.innerHTML = renderAttesa();
  else root.innerHTML = renderApp();

  if (focusId) { const el = document.getElementById(focusId); if (el) { el.focus({ preventScroll: true }); if (sel && el.setSelectionRange) try { el.setSelectionRange(sel[0], sel[1]); } catch (e) {} el.scrollTop = top; } }
}

function renderSetup() {
  const ep = ls.get(K.endpoint, ''), annulla = collegato() && S.setup;
  return `<div class="setup-wrap"><div class="blueprint setup">${CORNERS}
    <span class="kicker">Progetto Docente · primo avvio</span>
    <h2 class="hd">Collega i tuoi dati</h2>
    <p class="m70">Incolla l'indirizzo della web app Apps Script e il codice di accesso (la Script Property <code>TOKEN</code>). Restano solo su questo dispositivo.</p>
    <form id="setup-form" autocomplete="off" novalidate>
      <div class="field"><label for="f-ep">Indirizzo endpoint</label>
        <input class="input" id="f-ep" name="ep" type="url" inputmode="url" autocapitalize="off" spellcheck="false" placeholder="https://script.google.com/macros/s/…/exec" value="${esc(ep === 'mock' ? '' : ep)}"></div>
      <div class="field"><label for="f-tk">Codice di accesso</label>
        <input class="input" id="f-tk" name="tk" type="password" autocapitalize="off" spellcheck="false" autocomplete="off"></div>
      ${S.setupErr ? `<div class="err" role="alert">${esc(S.setupErr)}</div>` : ''}
      <div class="row">
        <button class="btn btn-primary blueprint" type="submit" ${S.loading ? 'disabled' : ''}>${CORNERS}${S.loading ? 'Verifico…' : 'Collega'}</button>
        ${annulla ? '<button class="btn btn-ghost" type="button" data-act="setup-annulla">Annulla</button>' : ''}
      </div>
      ${LOCALE ? '<p class="small m60">Sviluppo: scrivi <code>mock</code> come endpoint per usare dev/esempio-21-10-2026.json.</p>' : ''}
    </form></div></div>`;
}

function renderAttesa() {
  const inner = S.loading
    ? `<h3>Carico i dati…</h3><p class="m62" style="margin:0">Leggo lo snapshot dall'endpoint. Se è il primo accesso può servire qualche secondo.</p>`
    : `<h3>Dati non disponibili</h3><p class="m62" style="margin:0">${esc(S.error || 'Nessuna risposta dall\'endpoint.')}</p>
       <div class="row"><button class="btn btn-primary" data-act="refresh">Riprova</button><button class="btn btn-ghost" data-act="setup">Modifica collegamento</button></div>`;
  return `<div class="wrap">${renderTop(adesso())}<div class="blueprint state">${CORNERS}${inner}</div></div>`;
}

function renderTop(now) {
  const meta = (S.data && S.data.meta) || {};
  const agg = meta.aggiornato ? new Date(meta.aggiornato) : null;
  const tags = [];
  if (S.mock) tags.push('<span class="tag tag-neutral">Mock di sviluppo</span>');
  if (SIM.ora || SIM.data) tags.push('<span class="tag tag-outline">Ora simulata</span>');
  if (S.data && agg && !isNaN(agg)) {
    tags.push(S.offline
      ? `<span class="tag tag-outline" title="${esc(S.error || '')}">Dati del ${dmy(agg)} ${hm(agg)} — offline</span>`
      : `<span class="tag tag-neutral">Aggiornato alle ${hm(agg)}${iso(agg) !== iso(now) ? ' del ' + dmy(agg) : ''}</span>`);
  }
  if (S.data) FONTI.forEach(([id, nome]) => {
    const f = fonte(id);
    tags.push(f.ok
      ? `<span class="tag tag-accent" title="${esc(nome)}: ${esc(f.letti)} elementi letti">${esc(nome)}</span>`
      : `<span class="tag tag-outline" title="${esc(f.errore || '')}">${esc(nome)} non raggiungibile</span>`);
  });
  return `<header class="top">
    <div class="top-l">
      <span class="school">IIS “F. Ciusa” · Nuoro · B016 Lab. Informatica</span>
      <h1>Progetto Docente</h1>
      <span class="prof m65">Prof. Diego Caprini</span>
    </div>
    <div class="top-r">
      <div class="top-meta">
        <div class="tags">${tags.join('')}</div>
        <span class="date-long">${GG[now.getDay()]} ${now.getDate()} ${MESI[now.getMonth()]} ${now.getFullYear()}</span>
      </div>
      <div class="row" style="align-items:flex-end;gap:10px">
        <button class="btn btn-secondary refresh${S.loading ? ' spin' : ''}" data-act="refresh" aria-label="Aggiorna i dati" title="Aggiorna (ricostruisce lo snapshot)" ${S.loading ? 'disabled' : ''}>${ICON_REFRESH}</button>
        <span class="clock">${hm(now)}</span>
      </div>
    </div>
  </header>`;
}

// Dati della giornata condivisi da tutte le pagine.
function contesto() {
  const d = S.data, now = adesso(), M = modello(d);
  const mins = now.getHours() * 60 + now.getMinutes();
  const today = new Date(now); today.setHours(12, 0, 0, 0);
  const todayL = M.lessons(today), todayB = M.blocks(today);
  const autoFase = mins >= 360 && mins < 840 ? 'mattina' : mins >= 840 && mins < 1195 ? 'pomeriggio' : 'sera';
  const nextDay = M.nextSchool(today), ndL = M.lessons(nextDay), ndLabel = GG[nextDay.getDay()] + ' ' + dmy(nextDay);
  const crOk = fonte('classroom').ok;
  const agg = d.meta.aggiornato ? new Date(d.meta.aggiornato) : null;
  const aggTxt = agg && !isNaN(agg) ? dmy(agg) + ' ' + hm(agg) : 'data sconosciuta';
  const firmeOggi = (d.firme && d.firme[iso(today)]) || {};
  const fatta = b => { const k = iso(today) + '-' + b.first; return k in S.done ? !!S.done[k] : !!firmaRec(firmeOggi[String(b.first)]).firmata; };
  const rep = reportStato(d, M, today, mins);
  return { d, now, M, mins, today, todayL, todayB, autoFase, fase: autoFase, nextDay, ndL, ndLabel, crOk, agg, aggTxt, fatta, firmeOggi, rep };
}
// c delle sezioni (ordine, colonna, bordo, occhiello) per una pagina con una o più sezioni.
function cPagina(kicker) {
  const c = { o: {}, g: {}, fb: {}, k: {} };
  Object.keys(NUM).forEach(id => { c.o[id] = 0; c.g[id] = 'auto'; c.fb[id] = 'var(--color-divider)'; c.k[id] = kicker; });
  return c;
}
// Contatori per menu e riquadri della schermata Oggi.
function contatori(x) {
  const oggi = iso(x.now), ver = (S.ver.dati && S.ver.dati.verifiche) || [];
  return {
    firme: x.todayB.filter(b => !x.fatta(b)).length,
    circolari: circolariVisibili(x.d).filter(i => i.nuova).length,
    scadenze: scadenzeOrdinate(x.d, x.today).filter(s => s.n >= 0 && s.n <= 7).length,
    verifiche: ver.filter(v => v.data <= oggi && !verCorretta(v)).length
  };
}

function renderApp() {
  COPIE = {}; FILE_REP = {};
  const x = contesto(), n = contatori(x), p = S.pagina;
  const badge = { firme: n.firme, circolari: n.circolari, verifiche: n.verifiche };
  const voce = ([id, nome]) => `<button class="nav-i${id === p ? ' on' : ''}" data-act="pagina" data-id="${id}"${id === p ? ' aria-current="page"' : ''}>${ICONE[id]}<span>${esc(nome)}</span>${badge[id] ? `<b class="nav-b">${badge[id]}</b>` : ''}</button>`;
  const nav = `<nav class="nav${S.menu ? ' open' : ''}" aria-label="Sezioni">
    <div class="nav-brand"><span class="nav-logo">PD</span><span class="col"><b>Progetto Docente</b><span class="small m60">Prof. Diego Caprini</span></span></div>
    ${PAGINE.map(([g, v]) => `<div class="nav-g"><span class="nav-gt">${esc(g)}</span>${v.map(voce).join('')}</div>`).join('')}
  </nav>${S.menu ? '<div class="nav-velo" data-act="menu"></div>' : ''}`;
  const tab = `<nav class="tabbar" aria-label="Sezioni principali">${TAB.map(id => `<button class="tab-i${id === p && !S.menu ? ' on' : ''}" data-act="pagina" data-id="${id}">${ICONE[id]}<span>${esc(id ? NOME_PAGINA[id].split(' ')[0] : 'Oggi')}</span>${badge[id] ? `<b class="nav-b">${badge[id]}</b>` : ''}</button>`).join('')}
    <button class="tab-i${S.menu ? ' on' : ''}" data-act="menu" aria-expanded="${S.menu}">${ICONE.menu}<span>Menu</span></button></nav>`;

  const fonti = FONTI.map(([id]) => fonte(id)), ko = fonti.filter(f => !f.ok).length;
  const agg = x.agg && !isNaN(x.agg) ? (S.offline ? 'Offline · dati del ' + dmy(x.agg) + ' ' + hm(x.agg) : 'Aggiornato alle ' + hm(x.agg) + (iso(x.agg) !== iso(x.now) ? ' del ' + dmy(x.agg) : '')) : '';
  const bar = `<header class="bar">
    <div class="bar-l"><span class="kicker">${p ? esc(GRUPPO[p]) : 'IIS “F. Ciusa” · Nuoro · B016'}</span><h1>${p ? esc(NOME_PAGINA[p]) : saluto(x.now)}</h1>
      <span class="small m62">${GG[x.now.getDay()]} ${x.now.getDate()} ${MESI[x.now.getMonth()]} ${x.now.getFullYear()}${agg ? ' · ' + esc(agg) : ''}</span></div>
    <div class="bar-r">
      ${S.mock ? '<span class="tag tag-neutral">Mock</span>' : ''}${SIM.ora || SIM.data ? '<span class="tag tag-outline">Ora simulata</span>' : ''}
      <button class="chip${ko ? ' ko' : ''}" data-act="pagina" data-id="impostazioni" title="${esc(FONTI.map(([id, nome], i) => nome + ': ' + (fonti[i].ok ? 'ok' : fonti[i].errore || 'non raggiungibile')).join('\n'))}"><i></i>${ko ? ko + (ko === 1 ? ' fonte non raggiungibile' : ' fonti non raggiungibili') : 'Fonti collegate'}</button>
      <button class="btn btn-secondary refresh${S.loading ? ' spin' : ''}" data-act="refresh" aria-label="Aggiorna i dati" title="Aggiorna (ricostruisce lo snapshot)" ${S.loading ? 'disabled' : ''}>${ICON_REFRESH}</button>
      <span class="clock">${hm(x.now)}</span>
    </div></header>`;

  const avvisi = [];
  if (S.offline) avvisi.push(alertBox(`<strong>Offline.</strong> Mostro gli ultimi dati salvati (${esc(S.cachedAt ? dmy(new Date(S.cachedAt)) + ' ' + hm(new Date(S.cachedAt)) : 'data sconosciuta')}). ${esc(S.error || '')}`));
  else if (S.error) avvisi.push(alertBox(`<strong>Aggiornamento non riuscito.</strong> ${esc(S.error)} <button class="btn btn-ghost" data-act="setup">Modifica collegamento</button>`));
  const domani = addDays(x.today, 1), festaDomani = x.M.festa(domani);
  if (festaDomani && domani.getDay() !== 0 && !/^fuori/.test(festaDomani))
    avvisi.push(alertBox(`<strong>Domani, ${GG[domani.getDay()]} ${dmy(domani)}, niente lezione:</strong> ${esc(festaDomani)}. Prossimo giorno di scuola: ${esc(x.ndLabel)}.`));

  // iPhone/iPad: promemoria che il Mac non ha ritirato nel suo giro giornaliero (Mac spento): si creano da qui
  const pmA = IOS ? promemoriaInAttesa() : [];
  if (pmA.length) avvisi.push(alertBox(S.pmChiesto
    ? `<strong>Li vedi in Promemoria?</strong> <button class="btn btn-primary" data-act="pm-fatto">Sì, fatto</button> <button class="btn btn-ghost" data-act="pm-riprova">No, riprova</button>`
    : `<strong>${pmA.length === 1 ? 'Un promemoria delle circolari non è ancora' : pmA.length + ' promemoria delle circolari non sono ancora'} in Promemoria</strong>: il Mac non è stato acceso. <a class="btn btn-primary" data-act="pm-apple" href="${esc(linkPromemoria(pmA))}">Aggiungi a Promemoria</a> <span class="small">La prima volta installa il Comando rapido <a href="./strumenti/Promemoria%20circolari.shortcut">Promemoria circolari</a>.</span>`));

  const c = cPagina(p ? GRUPPO[p] : '');
  const pagina = !p ? renderOggi(x, n)
    : p === 'orario' ? secOrario(x, c) : p === 'firme' ? secFirme(x, c) : p === 'report' ? secReport(x, c)
    : p === 'circolari' ? secCircolari(x, c) : p === 'scadenze' ? secScadenze(x, c) : p === 'classi' ? secClassi(x, c)
    : p === 'note' ? secNote(x, c) : p === 'incarichi' ? `<div class="pg-g">${secUT(x, c)}${secRicond(x, c)}${secOrient(x, c)}</div>`
    : p === 'verifiche' ? renderVerifiche() : p === 'elenchi' ? renderElenchi() : p === 'laboratori' ? renderLaboratori() : p === 'credenziali' ? renderCredenziali() : p === 'spesa' ? renderSpesa() : renderImpostazioni();
  return `<div class="app">${nav}<div class="main">${bar}${avvisi.join('')}<main class="pg pg-${p || 'oggi'}">${pagina}</main></div>${tab}</div>
    <div class="ptr tag tag-accent" id="ptr" aria-hidden="true">Rilascia per aggiornare</div>`;
}
const saluto = d => (d.getHours() < 13 ? 'Buongiorno' : d.getHours() < 18 ? 'Buon pomeriggio' : 'Buonasera') + ', prof.';

// Schermata Oggi: cosa succede adesso, riquadri con i numeri della giornata, giornata e sezione utile in questo momento.
function renderOggi(x, n) {
  const { M, mins, todayL, todayB, ndL, ndLabel, rep, fatta, autoFase } = x;
  let A = { k: 'Adesso', t: '', s: '', on: false };
  const cur = todayL.find(l => mins >= tm(l.s) && mins < tm(l.e)), nxt = todayL.find(l => tm(l.s) > mins);
  if (!M.has) A = { ...A, t: 'Orario non disponibile', s: 'Nessun dato da orario.json: lo produce la skill orario-docente-promemoria nella cartella Drive “Dashboard Docente/dati”.' };
  else if (cur) {
    const left = tm(cur.e) - mins, after = todayL.find(l => l.n === cur.n + 1);
    A = left <= 5 ? { k: 'Firma ora', t: 'Fine ' + cur.n + 'ª ora tra ' + left + ' min: firma ' + cur.cls, s: after ? 'Poi ' + after.n + 'ª ora · ' + after.cls + (after.lab ? ' · ' + after.lab : '') : 'Ultima ora della giornata', on: true }
      : { k: 'In corso', t: cur.n + 'ª ora · ' + cur.cls + (cur.lab ? ' · ' + cur.lab : ''), s: 'Termina alle ' + cur.e + ' · ' + (after ? 'poi ' + after.cls + (after.lab ? ' in ' + after.lab : '') : 'ultima ora'), on: true };
  } else if (nxt) A = { ...A, k: 'Prossima ora', t: nxt.n + 'ª ora alle ' + nxt.s + ' · ' + nxt.cls + (nxt.lab ? ' · ' + nxt.lab : ''), s: mins < tm(todayL[0].s) ? 'Prima ora della giornata' : 'Intervallo in corso' };
  else if (!todayL.length) A = { ...A, k: 'Giorno libero', t: M.festa(x.today) ? 'Niente lezione oggi: ' + M.festa(x.today) : 'Nessuna lezione oggi', s: 'Prossime lezioni: ' + ndLabel + (ndL.length ? ' · ' + [...new Set(ndL.map(l => l.cls))].join(', ') : '') };
  else if (mins < 1195) { const left = todayB.filter(b => !fatta(b)).length; A = { ...A, k: 'Lezioni concluse', t: left ? left + (left === 1 ? ' firma da apporre' : ' firme da apporre') + ' sul registro' : 'Tutte le firme di oggi sono apposte', s: 'Report di ' + rep.label + ': ' + rep.breve }; }
  else A = { ...A, k: 'Sera', t: 'Report lezioni di ' + rep.label + ': ' + rep.breve, s: ndL.map(l => l.n + 'ª ' + l.cls).join(' · ') };

  const hero = `<section class="hero ${A.on ? 'on' : autoFase}"><span class="hero-k">${esc(A.k)}</span><span class="hero-t">${esc(A.t)}</span><span class="hero-s">${esc(A.s)}</span></section>`;
  const prossima = scadenzeOrdinate(x.d, x.today).find(s => s.n >= 0 && s.n < 99);
  const tile = (id, num, lab, sub) => `<button class="tile" data-act="pagina" data-id="${id}"><span class="tile-i">${ICONE[id]}</span><span class="tile-n">${num}</span><span class="tile-l">${esc(lab)}</span><span class="tile-s">${esc(sub)}</span></button>`;
  const tiles = `<div class="tiles">
    ${tile('firme', todayB.length ? todayB.length - n.firme + '/' + todayB.length : '—', 'Firme di oggi', todayB.length ? (n.firme ? n.firme + ' da apporre' : 'tutte apposte') : 'nessuna lezione')}
    ${tile('report', rep.pronto ? '✓' : '…', 'Report lezioni', rep.label + ' · ' + rep.breve)}
    ${tile('circolari', n.circolari, n.circolari === 1 ? 'Circolare nuova' : 'Circolari nuove', n.circolari ? 'da leggere' : 'nessuna da leggere')}
    ${tile('scadenze', n.scadenze, 'Scadenze in 7 giorni', prossima ? 'prossima: ' + prossima.dd + ' · ' + prossima.t : 'nessuna in vista')}
    ${tile('verifiche', n.verifiche, 'Verifiche da correggere', n.verifiche ? 'apri per correggere' : 'tutte corrette')}
  </div>`;
  // sezione utile adesso: mattina l'orario, pomeriggio le firme, sera il report
  const c = cPagina('In evidenza adesso'), evid = autoFase === 'mattina' ? secOrario(x, c) : autoFase === 'pomeriggio' ? secFirme(x, c) : secReport(x, c);
  return `${hero}${tiles}<div class="oggi-g">${renderTimeline(x)}<div class="col" style="gap:20px;min-width:0">${evid}</div></div>`;
}

function renderImpostazioni() {
  return `<div class="pg-g">${renderFoot()}</div>`;
}

function renderTimeline(x) {
  const { mins, todayL, todayB, ndLabel, ndL, M, today } = x;
  const tl = todayL.map(l => { const st = mins >= tm(l.e) ? 'done' : mins >= tm(l.s) ? 'now' : 'next'; return { time: l.s, label: l.n + 'ª ora · ' + l.cls, sub: (l.lab ? l.lab + ' · ' : '') + 'firma alle ' + l.e + ' · bozza alle ' + hhmm(tm(l.e) + PRONTA), st }; });
  tl.push({ time: '14:00', label: 'Firme registro', sub: !M.has ? 'Orario non disponibile' : todayB.length ? todayB.filter(b => !x.fatta(b)).length + ' firme da apporre · bozze 5 min dopo ogni ora' : 'Nessuna lezione oggi', st: mins >= 1195 ? 'done' : mins >= 840 ? 'now' : 'next', pick: 'pomeriggio' });
  tl.push({ time: x.rep.pronto ? hm(new Date(x.rep.pronto.generato)) : '15:00', label: 'Report lezioni', sub: 'Per ' + x.rep.label + ' · ' + x.rep.breve, st: x.rep.pronto ? 'now' : 'next', pick: 'sera' });
  const li = tl.map(t => {
    const dot = t.st === 'now' ? 'var(--color-accent)' : t.st === 'done' ? 'color-mix(in srgb,var(--color-accent) 35%,transparent)' : 'transparent';
    const attrs = t.pick ? ` class="click" data-act="pagina" data-id="${t.pick === 'pomeriggio' ? 'firme' : 'report'}" role="button" tabindex="0"` : '';
    return `<li${attrs} style="opacity:${t.st === 'done' ? 0.5 : 1}"><span class="tl-time">${t.time}</span><span class="tl-dot" style="background:${dot}"></span><span class="col" style="min-width:0"><span class="tl-l">${esc(t.label)}</span><span class="small m62">${esc(t.sub)}</span></span></li>`;
  }).join('');
  return `<section class="blueprint sec giornata">${CORNERS}
    <div class="col" style="gap:2px"><span class="kicker">La tua giornata</span><h3>${GG[today.getDay()]} ${dmy(today)}</h3></div>
    ${M.has ? '' : empty('Nessun dato da orario.json', 'Le ore di lezione compariranno quando l\'orario è su Drive.')}
    <ol class="plain tl">${li}</ol>
    <div class="side-next"><span class="kicker">Prossimo giorno di scuola</span><span class="hd" style="font-size:18px">${esc(ndLabel)}</span><span style="font-size:13px">${esc(ndL.map(l => l.n + 'ª ' + l.cls + (l.lab ? ' · ' + l.lab : '')).join('  ·  '))}</span></div>
  </section>`;
}

function secOrario(x, c) {
  const { M, mins, today, todayL, ndLabel, d: dati } = x;
  const supp = ((dati.supplenze && dati.supplenze.ore) || []).filter(o => o && o.data && o.ora);
  // mie verifiche dall'agenda ClasseViva (agenda.json): ore = mie ore della classe toccate dalla verifica
  const ver = ((dati.agenda && dati.agenda.eventi) || []).filter(e => e && e.verifica && Array.isArray(e.ore));
  let suppInVista = false, verInVista = false;
  if (!M.has) return sec('orario', c, head('orario', c, 'Orario · prossimi giorni') + empty('Nessun dato da orario.json', 'Esegui la skill orario-docente-promemoria: salva orario.json nella cartella Drive “Dashboard Docente/dati”.') + cmdFooter('orario', false));
  const cols = `grid-template-columns:72px repeat(${M.ore.length},minmax(52px,1fr))`;
  let html = `<div class="og" style="${cols}"><span></span>${M.ore.map(h => `<span class="og-h"><b>${h.n}ª</b><span class="m60">${h.s}–${h.e}</span></span>`).join('')}</div>`;
  let rows = 0;
  for (let i = 0; rows < 6 && i < 8; i++) {
    const d = addDays(today, i); if (d.getDay() === 0) continue; rows++;
    const ls_ = M.lessons(d), byN = {}; ls_.forEach(l => { byN[l.n] = l; });
    const suppGiorno = supp.filter(o => o.data === iso(d)), verGiorno = ver.filter(e => e.data === iso(d));
    const label = i === 0 ? 'Oggi' : i === 1 ? 'Domani' : G3[d.getDay()] + ' ' + d.getDate();
    const fg_ = M.festa(d);
    const cells = !ls_.length && !suppGiorno.length ? `<span class="og-free m60">${fg_ ? '<b>Niente lezione</b> · ' + esc(fg_) : 'Giorno libero'}</span>` : M.ore.map(h => {
      const su = suppGiorno.find(o => Number(o.ora) === h.n);
      if (su) { // supplenza a mio carico: bordo tratteggiato accento, al posto della cella normale
        suppInVista = true;
        const past = i === 0 && mins >= tm(h.e);
        return `<span class="og-c og-sup" style="opacity:${past ? 0.45 : 1}" title="${esc('Supplenza ' + (su.classe || '') + (su.aula ? ' · ' + su.aula : '') + (su.sostituisce ? ' · al posto di ' + su.sostituisce : ''))}"><b>${esc(su.classe || 'Suppl.')}</b><span>Supplenza${su.aula ? ' · ' + esc(su.aula) : ''}</span></span>`;
      }
      const l = byN[h.n], isNow = i === 0 && l && mins >= tm(h.s) && mins < tm(h.e), past = i === 0 && mins >= tm(h.e);
      const vs = l ? verGiorno.filter(e => e.classe === l.cls && e.ore.includes(h.n)) : [];
      if (vs.length) verInVista = true;
      const bd = l ? (isNow || vs.length ? 'var(--color-accent)' : 'var(--color-divider)') : 'transparent';
      const bg = isNow ? 'var(--color-accent)' : l ? 'transparent' : 'color-mix(in srgb,var(--color-text) 3%,transparent)';
      const fg = isNow ? 'var(--color-bg)' : l ? 'var(--color-text)' : 'color-mix(in srgb,var(--color-text) 35%,transparent)';
      const tit = vs.length ? ` title="${esc(vs.map(e => e.testo).join('\n'))}"` : '';
      const ver = vs.length ? `<span${!isNow ? ' style="font-weight:600;color:var(--color-accent-700)"' : ''}>Verifica</span>` : '';
      return `<span class="og-c${vs.length ? ' og-ver' : ''}"${tit} style="border-color:${bd};background:${bg};color:${fg};opacity:${past ? 0.45 : 1}"><b>${esc(l ? l.cls : '·')}</b><span>${esc(l ? l.lab : '')}</span>${ver}</span>`;
    }).join('');
    html += `<div class="og" style="${cols}"><span class="og-d"><b style="color:${i === 0 ? 'var(--color-accent-700)' : 'var(--color-text)'}">${label}</b><span class="m60">${G3[d.getDay()]} ${dmy(d)}</span></span>${cells}</div>`;
  }
  const pend = todayL.filter(l => tm(l.e) > mins);
  const prom = pend.length ? pend.map(l => l.e + ' firma ' + l.cls).join(' · ') + '  (avviso 5 min prima della fine dell\'ora)'
    : todayL.length ? 'Lezioni di oggi concluse: le firme sono nella sezione 02.' : 'Oggi nessuna ora da firmare. Prossimo giorno: ' + ndLabel + '.';
  const tag = M.vigore ? `<span class="tag tag-accent">In vigore dal ${esc(M.vigore)}</span>` : '';
  const leg = [suppInVista && 'Bordo tratteggiato: supplenza a tuo carico.', verInVista && 'Bordo spesso: tua verifica in agenda ClasseViva.'].filter(Boolean);
  if (leg.length) html += `<span class="small m62" style="display:block;margin-top:6px">${leg.join(' ')}</span>`;
  return sec('orario', c, head('orario', c, 'Orario · prossimi giorni', tag) + `<div class="ox">${html}</div>
    <div class="col" style="gap:6px;font-size:13px"><span class="kicker">Promemoria firma a fine ora</span><span style="white-space:pre-wrap">${esc(prom)}</span></div>` + cmdFooter('orario', false));
}

function secFirme(x, c) {
  const { M, mins, today, todayB, crOk, d } = x;
  const titolo = 'Firme registro · ' + GG[today.getDay()] + ' ' + dmy(today);
  if (!M.has) return sec('firme', c, head('firme', c, esc(titolo)) + empty('Nessun dato da orario.json', 'Senza orario non so quali ore firmare oggi.') + cmdFooter('firme', true));
  const pronta = b => tm(b.e) + PRONTA;
  const testi = (d.firme && d.firme[iso(today)]) || {};
  let nDone = 0;
  const items = todayB.map(b => {
    const key = iso(today) + '-' + b.first, done = x.fatta(b); if (done) nDone++;
    const rec = firmaRec(testi[String(b.first)]), avail = mins >= pronta(b);
    const inCoda = S.coda.find(q => (q.azione || 'firma') === 'firma' && q.data === iso(today) && q.ora === b.first);
    const valore = S.mod[key] ?? (inCoda ? inCoda.testo : rec.testo) ?? '';
    const tags = [];
    if (rec.stato === 'generata') tags.push(['tag-accent', 'Bozza generata' + (rec.generata ? ' alle ' + hm(new Date(rec.generata)) : '')]);
    if (rec.stato === 'generata' && rec.novita === 0) tags.push(['tag-outline', 'Nessuna novità su Classroom: da verificare']);
    if (rec.stato === 'modificata') tags.push(['tag-neutral', 'Modificata da te']);
    if (rec.stato === 'confermata') tags.push(['tag-neutral', 'Bozza confermata']);
    if (rec.copiata) tags.push(['tag-neutral', 'Copiata alle ' + hm(new Date(rec.copiata))]);
    if (S.mod[key] !== undefined && S.mod[key] !== rec.testo) tags.push(['tag-outline', 'Modifiche non ancora copiate']);
    if (inCoda) tags.push(['tag-outline', 'Da sincronizzare']);
    let body;
    if (!avail && !valore) body = `<p class="empty" style="display:block">In attesa: la bozza compare alle ${hhmm(pronta(b))}, 5 minuti dopo la fine dell'ora.</p>`;
    else {
      const ph = rec.stato === 'errore' ? 'Bozza non generata: ' + rec.errore + '. Puoi scrivere qui la firma.' : 'Bozza in arrivo: si aggiorna da sola. Intanto puoi scrivere qui la firma.';
      body = (tags.length ? `<div class="row" style="gap:6px">${tags.map(t => `<span class="tag ${t[0]}">${esc(t[1])}</span>`).join('')}</div>` : '')
        + `<textarea class="input firma-ed" id="fx-${key}" rows="${Math.max(4, Math.ceil(valore.length / 55))}" placeholder="${esc(ph)}" aria-label="Firma ${esc(b.cls)} ${oreLabel(b)}">${esc(valore)}</textarea>`;
    }
    const puoCopiare = avail || valore;
    return `<article class="art" style="opacity:${done ? 0.55 : 1}">
      <div class="art-h"><span class="art-t">${esc(b.cls)} <small>· ${oreLabel(b)}</small></span><span class="m65" style="font-size:11px">Num ore ${b.num} · Compresenza</span></div>
      ${body}
      <div class="row">${puoCopiare ? `<button class="btn btn-primary" data-act="copyfirma" data-key="${key}" data-data="${iso(today)}" data-ora="${b.first}" data-cls="${esc(b.cls)}">${S.copied === 'f-' + key ? 'Copiata ✓' : 'Copia firma'}</button>` : ''}
        ${rec.bozza && valore !== rec.bozza ? `<button class="btn btn-ghost" data-act="ripristina" data-key="${key}" data-data="${iso(today)}" data-ora="${b.first}">Ripristina bozza</button>` : ''}
        <button class="btn btn-ghost" data-act="firma" data-key="${key}" data-data="${iso(today)}" data-ora="${b.first}" data-val="${done ? 0 : 1}">${done ? 'Firmata ✓ (annulla)' : 'Segna come firmata'}</button></div>
    </article>`;
  }).join('');
  const prossima = todayB.find(b => mins < pronta(b));
  const status = !todayB.length ? 'Nessuna lezione' : !todayB.some(b => mins >= pronta(b)) ? 'Dalle ' + hhmm(pronta(todayB[0])) : nDone + ' / ' + todayB.length + ' firmate';
  let inner = head('firme', c, esc(titolo), `<span class="tag tag-accent">${status}</span>`);
  if (prossima) inner += alertBox(`<strong>Prossima bozza alle ${hhmm(pronta(prossima))}</strong> (${esc(prossima.cls)} · ${oreLabel(prossima)}): ogni firma compare 5 minuti dopo la fine dell'ora. Mancano ${durata(pronta(prossima) - mins)}.`);
  if (!crOk && todayB.length) inner += alertBox(`<strong>Classroom non raggiungibile.</strong> ${esc(fonte('classroom').errore || '')} Senza Classroom le bozze non vengono generate.`);
  if (todayB.length) inner += '<span class="small m62">Modifica la bozza con quello che hai fatto in classe, poi premi Copia firma e incollala su Classeviva. La versione copiata resta qui e serve per la continuità delle bozze successive.</span>';
  if (!todayB.length) inner += '<p style="margin:0;font-size:14px">Nessuna lezione oggi: niente da firmare.</p>';
  inner += `<div class="cards">${items}</div>`;
  if (S.pagina === 'firme') inner += storicoFirme(x);
  inner += cmdFooter('firme', true);
  return sec('firme', c, inner);
}

// Firme già messe (giorni prima di oggi), divise per classe, la più recente in alto (data, poi ora, decrescenti).
// Fonti: storico per classe del backend (storico_firme) e firme dei giorni scorsi presenti nello snapshot (firme).
function storicoFirme(x) {
  const { d, M, today } = x, oggi = iso(today), tutte = {};
  const metti = (cls, e) => { if (!cls || !e.testo || !e.data || e.data >= oggi) return; (tutte[cls] = tutte[cls] || {})[e.data + '-' + e.ora] = e; };
  Object.entries(d.storico_firme || {}).forEach(([cls, arr]) => (Array.isArray(arr) ? arr : []).forEach(e => metti(cls, { data: e.data, ora: Number(e.ora), num: e.num || 1, testo: String(e.testo || '').trim(), copiata: e.copiata })));
  Object.entries(d.firme || {}).forEach(([g, ore]) => Object.entries(ore || {}).forEach(([o, v]) => {
    const r = firmaRec(v), testo = String(r.testo || '').trim();
    if (!testo || (typeof v === 'object' && !r.copiata && !r.firmata)) return; // bozze mai copiate né firmate: non sono firme messe
    const b = r.classe ? null : M.blocks(new Date(g + 'T12:00:00')).find(z => z.first === Number(o));
    metti(r.classe || (b && b.cls), { data: g, ora: Number(o), num: r.num || (b && b.num) || 1, testo, copiata: r.copiata });
  }));
  const classi = Object.keys(tutte).sort();
  const orario = (ora, num) => { const s = M.ore.find(h => h.n === ora), e = M.ore.find(h => h.n === ora + num - 1); return s && e ? s.s + '–' + e.e : ''; };
  let html = `<div class="fs-h"><span class="kicker">Firme già messe</span><span class="small m62">Per classe, dalla più recente alla più vecchia.</span></div>`;
  if (!classi.length) return html + empty('Ancora nessuna firma nello storico.', 'Compaiono qui le firme dei giorni scorsi copiate con Copia firma.');
  html += classi.map(cls => {
    const el = Object.values(tutte[cls]).sort((p, q) => q.data.localeCompare(p.data) || q.ora - p.ora), ult = el[0];
    const righe = el.map(e => {
      const g = new Date(e.data + 'T12:00:00'), b = { first: e.ora, last: e.ora + e.num - 1 }, h = orario(e.ora, e.num);
      return `<li><span class="fs-d">${GG[g.getDay()].slice(0, 3)} ${dmy(g)}<small>${oreLabel(b)}${h ? ' · ' + h : ''}</small></span><span class="fs-t">${esc(e.testo)}</span></li>`;
    }).join('');
    return `<details class="art fs" data-cls="${esc(cls)}"${S.storicoAperte.has(cls) ? ' open' : ''}><summary class="art-h"><span class="art-t">${esc(cls)} <small>· ${el.length} ${el.length === 1 ? 'firma' : 'firme'}</small></span><span class="m65" style="font-size:11px">Ultima ${dmy(new Date(ult.data + 'T12:00:00'))} · ${oreLabel({ first: ult.ora, last: ult.ora + ult.num - 1 })}</span></summary><ul class="plain fs-l">${righe}</ul></details>`;
  }).join('');
  return html;
}

// Stato del report: quello pronto per il prossimo giorno di lezione, oppure in attesa/in preparazione/con un problema.
// Si genera una volta sola alle 15:00 (o appena lo script della scuola torna attivo); nessun nuovo tentativo automatico.
const REPORT_ORA = 15 * 60;
function reportStato(d, M, today, mins) {
  const todayL = M.lessons(today), fine = todayL.length ? tm(todayL[todayL.length - 1].e) : 0;
  const r = d.report || null, oggiIso = iso(today);
  // fino alla fine delle lezioni di oggi resta utile il report di oggi; poi si guarda al prossimo giorno
  const target = r && r.data === oggiIso && r.generato && mins < fine ? today : M.nextSchool(today);
  const tIso = iso(target), pronto = r && r.data === tIso && r.generato ? r : null;
  const inCorso = !!(r && (r.inCorso === tIso || (r.data === tIso && r.inCorso)));
  const problema = r && r.problema && r.problema.data === tIso ? r.problema : null;
  const errori = pronto ? Object.keys(pronto.classi || {}).filter(k => pronto.classi[k] && pronto.classi[k].errore) : [];
  const rich = pronto && pronto.riprova, attesaRiprova = !!(rich && rich.at > (pronto.riprovato || pronto.generato) && !inCorso);
  const ritardo = !pronto && !inCorso && mins >= REPORT_ORA; // dopo le 15:00 il report doveva essere partito
  const breve = pronto ? (errori.length ? 'non generato per ' + errori.join(', ') : 'pronto') : inCorso ? 'in preparazione'
    : ritardo ? (problema ? 'non partito: c\'è un problema' : 'in ritardo') : 'alle 15:00';
  return { target, label: GG[target.getDay()] + ' ' + dmy(target), pronto, inCorso, problema, errori, attesaRiprova, ritardo, breve, chiaveMancante: !!(r && r.chiaveMancante) };
}
// Cosa fare per un errore di Claude: il credito esaurito si risolve ricaricando, il resto con «Riprova».
const consiglioErrore = e => /credit balance|billing|credit/i.test(e || '') ? 'Credito Anthropic esaurito: ricarica dalla Console di Anthropic, poi premi «Riprova».'
  : /api[_ ]key|authentication|401/i.test(e || '') ? 'Chiave ANTHROPIC_API_KEY non valida: controllala nelle Proprietà script del backend, poi premi «Riprova».'
  : 'Premi «Riprova» per rigenerare solo le classi in errore.';

// Impaginazione come l'artefatto "Report lezioni": barra di stato, premessa, una scheda per classe
// (argomento, ultima cosa, prossimo passo, avviso, testo da pubblicare) e i file trascinabili.
function secReport(x, c) {
  const { M, rep, today } = x;
  const tg = rep.target, dataLunga = GG[tg.getDay()] + ' ' + tg.getDate() + ' ' + MESI[tg.getMonth()] + ' ' + tg.getFullYear();
  const titolo = 'Report lezioni · ' + dataLunga;
  if (!M.has) return sec('report', c, head('report', c, esc(titolo)) + empty('Nessun dato da orario.json', 'Il report parte dalle classi e dai laboratori dell\'orario.') + cmdFooter('report', true));
  const p = rep.pronto, blocchi = M.blocks(tg), ore = M.lessons(tg);
  const gen = p && new Date(p.generato), quando = d0 => GG[d0.getDay()] + ' ' + dmy(d0) + '/' + d0.getFullYear() + ' ore ' + hm(d0);
  const stato = p ? [rep.errori.length ? 'INCOMPLETO' : 'COMPLETO',
      'Giorno-obiettivo: ' + dataLunga, 'generato ' + quando(gen), 'dati di Classroom aggiornati ' + (iso(gen) === iso(today) ? 'ad oggi' : 'al ' + dmy(gen)) + ' (sola lettura)'].join(' · ')
    : (rep.inCorso ? 'IN PREPARAZIONE' : 'IN ATTESA') + ' · Giorno-obiettivo: ' + dataLunga;
  let inner = head('report', c, esc(titolo));
  inner += `<div class="rep-st${p && !rep.errori.length ? ' ok' : ''}" role="status">${esc(stato)}</div>`;
  const crF = fonte('classroom'), dataCorta = GG[tg.getDay()] + ' ' + dmy(tg);
  if (rep.chiaveMancante) inner += alertBox('<strong>Manca la chiave di Claude.</strong> Inserisci <code>ANTHROPIC_API_KEY</code> nelle Proprietà script del backend: senza, il report non può partire.');
  if (!p) inner += alertBox(rep.inCorso ? '<strong>Report in preparazione.</strong> Passa dalla Batch API di Claude (metà prezzo): compare qui di solito entro un\'ora.'
    : rep.problema ? `<strong>Il report non è partito.</strong> ${esc(rep.problema.errore)} (alle ${esc(hm(new Date(rep.problema.at)))}). Lo script della scuola riprova da solo ogni 5 minuti: la lettura di Classroom non consuma credito, Claude parte solo quando la richiesta va a buon fine.`
    : rep.ritardo && !crF.ok ? `<strong>Collega lo script della scuola.</strong> ${esc(crF.errore || 'non raggiungibile')}. Apri il progetto Apps Script della scuola (account ciusa.edu.it) ed esegui <code>verifica()</code> per riautorizzarlo: il report parte da solo appena torna attivo.`
    : rep.ritardo ? '<strong>Il report doveva partire alle 15:00.</strong> Attendo lo script della scuola, che controlla ogni 5 minuti: parte al prossimo passaggio.'
    : `<strong>Il report per ${esc(dataCorta)} si prepara alle 15:00</strong>, una volta sola. Sotto: classi e laboratori dall'orario.`);
  else if (rep.errori.length) inner += alertBox(rep.attesaRiprova ? `<strong>Riprova richiesto alle ${esc(hm(new Date(p.riprova.at)))}.</strong> Lo script della scuola lo esegue entro 5 minuti, poi il report arriva dalla Batch API.`
    : `<strong>Report non generato per ${esc(rep.errori.join(', '))}.</strong> ${esc(consiglioErrore(rep.errori.map(k => p.classi[k].errore).join(' ')))} Nessun nuovo tentativo automatico.
       <button class="btn btn-primary" data-act="rep-riprova" data-data="${esc(p.data)}" ${S.riprovaInvio ? 'disabled' : ''}>${S.riprovaInvio ? 'Invio…' : 'Riprova'}</button>${S.riprovaErr ? ` <span class="err">${esc(S.riprovaErr)}</span>` : ''}`);
  // premessa: orario, campanelle e ore libere del giorno, poi come usare i file
  const libere = M.ore.filter(h => !ore.some(l => l.n === h.n)).map(h => h.n + 'ª');
  const premessa = [`Ore e laboratori dall'orario${M.vigore ? ' (dal ' + M.vigore + ')' : ''}; campanelle ${M.ore.map(h => h.n + 'ª ' + h.s.replace(/^0/, '')).join(' · ')}.`,
    `Il ${GG[tg.getDay()]} hai ${ore.length} ${ore.length === 1 ? 'ora' : 'ore'}${libere.length && ore.length ? (libere.length === 1 ? '; la ' + libere[0] + ' è libera' : '; libere: ' + libere.join(', ')) : ''}.`,
    p ? 'Solo contenuti pubblicati da te su Classroom. Trascina i file nella cartella o nel post di Classroom, oppure usa Scarica / Copia.' : ''].filter(Boolean).join(' ');
  inner += `<p class="rep-pre m70">${esc(premessa)}</p>`;
  // tue verifiche del giorno dall'agenda ClasseViva (agenda.json del sabato): avviso in cima e nella scheda della classe
  const verG = ((x.d.agenda && x.d.agenda.eventi) || []).filter(e => e && e.verifica && e.data === iso(tg));
  const oreVer = e => e.giornata ? 'tutto il giorno' : e.ore && e.ore.length ? e.ore.map(n => n + 'ª').join(', ') + ' ora' : (e.inizio || '');
  if (verG.length) inner += alertBox(`<strong>${verG.length === 1 ? 'Verifica' : verG.length + ' verifiche'} in agenda ClasseViva ${esc(dataCorta)}:</strong> ${verG.map(e => esc(e.classe + ' (' + oreVer(e) + ')')).join(', ')}. Prepara il testo e i materiali.`);
  else if (fonte('classeviva').ok === false) inner += `<span class="small m62">Verifiche in agenda: ${esc(fonte('classeviva').errore || 'agenda ClasseViva non disponibile')}.</span>`;
  const con = (x.d.orario && x.d.orario.compresenza) || {};
  const cards = blocchi.map(b => {
    const k = p && p.classi && p.classi[b.cls], compr = (k && k.con) || con[b.cls];
    const quando = `${oreLabel(b)} (${b.s.replace(/^0/, '')}–${b.e.replace(/^0/, '')})${b.lab ? ' · ' + b.lab : ''}${compr ? ' · con ' + compr : ''}`;
    let body;
    const verC = verG.filter(e => e.classe === b.cls && !(k && Array.isArray(k.verifica)));
    const verH = verC.map(e => `<div class="rep-warn"><b>Verifica in agenda ClasseViva</b> (${esc(oreVer(e))}): ${esc(String(e.testo || '').replace(/\s+/g, ' ').trim())}</div>`).join('');
    if (k && Array.isArray(k.verifica)) { // giorno di verifica: solo l'avviso e gli argomenti dell'anno, nessun materiale prodotto
      body = k.verifica.map(e => `<div class="rep-warn"><b>Verifica</b> (${esc(e.giornata ? 'tutto il giorno' : (e.ore || []).length ? e.ore.map(n => n + 'ª').join(', ') + ' ora' : 'dall\'agenda')}): ${esc(e.testo)}</div>`).join('')
        + '<span class="small m62">Giorno di verifica: il report non prepara esercizi né soluzioni.</span>';
      const arg = k.argomenti || [];
      body += `<h4 class="rep-h">Argomenti affrontati dall'inizio dell'anno (da Classroom)</h4>` + (arg.length
        ? `<ol class="rep-arg" style="margin:0;padding-left:20px;font-size:14px;display:grid;gap:6px">${arg.map(a => `<li><b>${esc(a.a)}</b> <span class="small m62">${esc(a.dal === a.al ? a.dal : a.dal + '–' + a.al)} · ${esc(a.n)} ${a.n === 1 ? 'contenuto' : 'contenuti'}</span>${a.voci ? `<br><span style="font-size:13px">${esc(a.voci)}</span>` : ''}</li>`).join('')}</ol>`
        : '<span class="m62" style="font-size:13px">Nessun contenuto pubblicato su Classroom dall\'inizio dell\'anno.</span>');
    } else if (k && !k.errore) {
      const rows = [['Argomento', [k.lang, k.arg].filter(Boolean).join(' – ')], ['Ultima cosa', k.ultimo], ['Prossimo passo', k.prossimo], ['Perché', k.motivo]].filter(r => r[1]);
      body = rows.length ? `<dl class="rep-dl">${rows.map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>` : '';
      if (k.avviso) body += `<div class="rep-warn">${/^avvis/i.test(k.avviso) ? '' : 'Avviso: '}${esc(k.avviso)}</div>`;
      if (k.testo) { const key = 't-' + b.cls + b.first; COPIE[key] = k.testo; body += `<h4 class="rep-h">Testo da pubblicare (solo la comanda)</h4><div class="rep-txt">${esc(k.testo)}</div><div class="row"><button class="btn btn-secondary" data-act="copy" data-key="${key}">${S.copied === key ? 'Copiato ✓' : 'Copia testo'}</button></div>`; }
      if (Array.isArray(k.files)) body += k.files.map((f, i) => repFile(f, b.cls + '-' + b.first + '-' + i)).join('');
    } else if (k && k.errore) body = `<span class="m62" style="font-size:13px">Report non generato per la ${esc(b.cls)}: ${esc(k.errore)}</span>`;
    else body = `<span class="m62" style="font-size:13px">${p ? 'Classe non presente nel report.' : 'Argomento, prossimo passo, testo da pubblicare e file compariranno con il report.'}</span>`;
    return `<article class="rep-card"><div class="rep-when"><span class="rep-cls">${esc(b.cls)}</span><span>${esc(quando)}</span></div>${verH}${body}</article>`;
  });
  inner += cards.length ? `<div class="rep-list">${cards.join('')}</div>` : '<p style="margin:0;font-size:14px">Nessuna lezione in programma.</p>';
  if (p && p.fonti) inner += `<p class="small m62" style="margin:0">Fonti: ${esc(p.fonti)}</p>`;
  return sec('report', c, inner + cmdFooter('report', true));
}

/* file del report: anteprima, Copia / Scarica e trascinamento (verso Finder, Drive o il post di Classroom) */
let FILE_REP = {};
const nomeFile = n => String(n || 'file').replace(/[\\/:*?"<>|]+/g, '_');
const mimeDi = (n, m) => /^(text\/plain|image\/(svg\+xml|png|jpeg|gif))$/.test(m || '') ? m : (/\.svg$/i.test(n) ? 'image/svg+xml' : /\.(png|jpe?g|gif)$/i.test(n) ? 'image/' + n.split('.').pop().toLowerCase().replace('jpg', 'jpeg') : 'text/plain');
const b64utf8 = t => { const by = new TextEncoder().encode(t); let s = ''; for (let i = 0; i < by.length; i += 0x8000) s += String.fromCharCode.apply(null, by.subarray(i, i + 0x8000)); return btoa(s); };
function repFile(f, key) {
  if (!f || !f.n) return '';
  const nome = nomeFile(f.n), mime = mimeDi(nome, f.mime), u = safeUrl(f.url);
  const testo = typeof f.contenuto === 'string' && f.contenuto ? f.contenuto : '';
  const b64 = f.b64 && /^[A-Za-z0-9+/=]+$/.test(f.b64) ? f.b64 : testo ? b64utf8(testo) : '';
  const img = /^image\//.test(mime) && b64;
  const presente = /presente/i.test(f.o || ''), daFare = !b64 && !u;
  if (b64 || u) FILE_REP[key] = { nome, mime, b64, url: u ? f.url : '' };
  const tag = `<span class="tag ${presente ? 'rep-tg' : daFare ? 'tag-outline' : 'rep-tp'}">${esc(f.o || (b64 ? 'prodotta da Claude' : ''))}</span>`;
  let h = `<div class="rep-file${daFare ? ' off' : ''}"${daFare ? '' : ` draggable="true" data-file="${esc(key)}" title="Trascina il file nella cartella o nel post di Classroom"`}>`
    + `<div class="rep-fh"><b class="mono">${daFare ? '' : '⠿ '}${esc(nome)}</b>${tag}</div>`;
  if (f.desc) h += `<div class="small m62">${esc(f.desc)}</div>`;
  if (img) h += `<img class="rep-img" src="data:${esc(mime)};base64,${b64}" alt="${esc(nome)}" draggable="false">`;
  else if (testo) { COPIE['fc-' + key] = testo; h += `<pre class="rep-code">${esc(testo)}</pre>`; }
  const btn = [];
  if (testo && !img) btn.push(`<button class="btn btn-secondary" data-act="copy" data-key="fc-${esc(key)}">${S.copied === 'fc-' + key ? 'Copiato ✓' : 'Copia codice'}</button>`);
  if (b64) btn.push(`<button class="btn btn-ghost" data-act="scaricafile" data-file="${esc(key)}">Scarica</button>`);
  if (u) btn.push(`<a class="btn btn-ghost" href="${u}" target="_blank" rel="noopener">Apri</a>`);
  if (daFare) btn.push('<span class="small m62">Da preparare: il file non è ancora disponibile.</span>');
  return h + (btn.length ? `<div class="row">${btn.join('')}</div>` : '') + '</div>';
}
const blobFile = r => { const s = atob(r.b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], { type: r.mime }); };
// Trascinando una scheda: Chrome salva il file dove lo si rilascia (DownloadURL); altrove arriva il link o il nome.
document.addEventListener('dragstart', e => {
  const el = e.target.closest && e.target.closest('.rep-file[data-file]'), r = el && FILE_REP[el.dataset.file]; if (!r) return;
  S.trascinoFile = true;
  e.dataTransfer.effectAllowed = 'copy';
  if (r.b64) e.dataTransfer.setData('DownloadURL', r.mime + ':' + r.nome + ':data:' + r.mime + ';base64,' + r.b64);
  if (r.url) e.dataTransfer.setData('text/uri-list', r.url);
  e.dataTransfer.setData('text/plain', r.url || r.nome);
});
// apertura delle classi nello storico firme: la ricorda tra un render e l'altro
document.addEventListener('toggle', e => { const t = e.target; if (t.classList && t.classList.contains('fs')) S.storicoAperte[t.open ? 'add' : 'delete'](t.dataset.cls); }, true);
document.addEventListener('dragend', () => { if (S.trascinoFile) { S.trascinoFile = false; render(); } });

function circolariVisibili(d) {
  const jobs = Array.isArray(d.documenti) ? d.documenti : [];
  // la notifica in posta di una circolare trascinata nell'app non si ripete (anche dopo che la si è chiusa: d.gestite)
  const analizzate = new Set(jobs.flatMap(j => ((j.analisi && j.analisi.circolari) || []).map(z => String(Number((String(z.numero || '').match(/\d+/) || [])[0]) || ''))).concat(Array.isArray(d.gestite) ? d.gestite.map(String) : []).filter(Boolean));
  const numero = t => (String(t).match(/circ(?:olare)?\.?\s*(?:n\.?\s*)?0*(\d+)/i) || [])[1];
  // "Segna come letta": vale subito sul dispositivo, poi il backend la segna come letta anche in Gmail
  return (Array.isArray(d.circolari) ? d.circolari : []).filter(i => !(i.id && S.nascoste.includes(i.id)) && !analizzate.has(numero(i.titolo)))
    .filter(i => !(i.id && daClasseviva(i) && S.lette.includes(i.id))) // notifica ClasseViva letta = cestinata: esce dall'elenco
    .map(i => i.nuova && i.id && S.lette.includes(i.id) ? { ...i, nuova: false } : i);
}
function secCircolari(x, c) {
  const { d, aggTxt } = x, g = fonte('gmail');
  const jobs = Array.isArray(d.documenti) ? d.documenti : [];
  const items = circolariVisibili(d), tras = jobs.flatMap(vociJob);
  const nNew = items.filter(i => i.nuova).length, tot = items.length + tras.length;
  const tagCls = r => (r === 'Informativa' || r === 'Completato' || r === 'Non di competenza') ? 'tag-neutral' : (r === 'Adempimento' || r === 'Da aprire') ? 'tag-outline' : 'tag-accent';
  let inner = head('circolari', c, 'Circolari', `<span class="tag tag-accent">${tot ? (nNew ? nNew + ' nuove' : 'Nessuna nuova') : '—'}</span>`);
  // zona di trascinamento: circolari, variazioni d'orario e moduli scaricati dalla bacheca
  inner += `<div class="drop${S.trascina ? ' on' : ''}" id="drop">
    <span><b>Trascina qui circolari, variazioni d'orario e moduli</b> (PDF, Word, Excel, immagini). Parte tutto da solo: la circolare entra nell'elenco, gli appuntamenti vanno nel calendario, le scadenze e i promemoria in Scadenze, le supplenze nell'orario. I moduli richiesti vengono compilati e ti chiedo conferma sull'anteprima.</span>
    <div class="row" style="align-items:center"><button class="btn btn-secondary" data-act="scegli">Scegli file</button>
      <input class="input" id="doc-nota" style="flex:1 1 180px;width:auto" placeholder="Nota per Claude (facoltativa)" aria-label="Nota per Claude"></div>
    <input type="file" id="doc-file" multiple accept=".pdf,.doc,.docx,.odt,.xls,.xlsx,.ods,.txt,image/*" hidden>
    ${S.invio ? `<span class="small">${esc(S.invio)}</span>` : ''}${S.invioErr ? `<span class="small" style="color:var(--color-accent-800)">${esc(S.invioErr)}</span>` : ''}
  </div>`;
  inner += `<span class="small m62">Circolari trascinate e notifiche in posta (Gmail, ClasseViva) · aggiornato ${esc(aggTxt)}</span>`;
  if (!tot) inner += g.ok ? empty('Nessuna circolare da gestire', 'Le circolari trascinate e le notifiche di ClasseViva, SIF2127, FEA, Cineca e Segreteria compariranno qui.') : empty('Nessun dato da Gmail', g.errore || 'Controlla il backend Apps Script.');
  else inner += `<ul class="plain">${tras.join('')}${items.map(i => {
    const cv = daClasseviva(i), u = cv ? (IOS ? CLASSEVIVA_COMANDO : CLASSEVIVA_BACHECA) : safeUrl(i.url), t = esc(i.titolo);
    return `<li class="li circ"><div class="circ-h">${u ? `<a class="circ-t" href="${esc(u)}"${cv && IOS ? '' : ' target="_blank" rel="noopener"'}${cv ? ' title="Apri in ClasseViva"' : ''}>${i.nuova ? '<span class="dot-new" title="Non letta"></span>' : ''}${t}</a>` : `<span class="circ-t">${i.nuova ? '<span class="dot-new" title="Non letta"></span>' : ''}${t}</span>`}<span class="tag ${tagCls(i.rig)}">${esc(i.rig)}</span></div><span class="circ-n m70">${esc(i.nota)}</span>${i.nuova && i.id ? `<button class="btn btn-ghost" style="align-self:flex-start" data-act="letta" data-id="${esc(i.id)}"${daClasseviva(i) ? ' title="Segna come letta e sposta la mail di notifica nel Cestino di Gmail"' : ''}>Segna come letta</button>` : ''}${i.id && (i.fonte === 'SIF2127' || i.fonte === 'FEA' || i.rig === 'Adempimento') ? `<button class="btn btn-ghost" style="align-self:flex-start" data-act="nascondi" data-id="${esc(i.id)}">Già fatto · nascondi</button>` : ''}</li>`;
  }).join('')}</ul>`;
  return sec('circolari', c, inner + cmdFooter('circolari', true, true), 12);
}

// Un invio di documenti trascinati diventa una voce dell'elenco per ogni circolare ancora aperta, con «Segna come letta»
// e «Già fatto · elimina». Supplenze, moduli compilati e avvisi dell'invio stanno nella prima voce; un invio senza
// circolari (variazioni d'orario, moduli, errori) ha una voce sua.
const docChiusa = (j, i) => (j.chiuse && j.chiuse[i]) || S.docChiuse.includes(j.id + ':' + i) || S.docChiuse.includes(j.id + ':-1');
function vociJob(j) {
  if (S.docChiuse.includes(j.id + ':-1')) return [];
  const a = j.analisi || {}, circ = a.circolari || [], aperte = circ.map((z, i) => i).filter(i => !docChiusa(j, i));
  if (circ.length && !aperte.length) return [];
  const quando = j.creato ? dmy(new Date(j.creato)) + ' ' + hm(new Date(j.creato)) : '', inCorso = j.stato === 'in_coda' || j.stato === 'produzione';
  const stato = { in_coda: 'In analisi…', produzione: 'Compilo i moduli richiesti…', completato: 'Analizzato', errore: 'Errore' }[j.stato] || j.stato;
  const oggi = iso(new Date()), giorno = s2 => s2 ? dmy(new Date(s2 + 'T12:00:00')) : '';
  const inAttesa = (S.data && Array.isArray(S.data.promemoria_apple) ? S.data.promemoria_apple : []).filter(p => !S.pmFatti.includes(p.id)).map(p => p.id);
  // parti comuni all'invio
  let extra = '';
  if (j.errore) extra += `<span class="avviso">Errore: ${esc(j.errore)}</span>`;
  if (j.stato === 'produzione') extra += '<span class="circ-n m70">Sto compilando i moduli richiesti: compariranno qui con l\'anteprima.</span>';
  if (a.variazioni_esaminate) extra += `<span class="circ-n">${(a.supplenze || []).length ? '<b>Supplenze a tuo carico:</b> ' + a.supplenze.map(s2 => esc(s2.classe + ' ' + s2.ora + 'ª ora ' + giorno(s2.data) + (s2.aula ? ' · ' + s2.aula : ''))).join('; ') + ' (inserite nell\'orario)' : 'Variazioni d\'orario esaminate: nessuna supplenza a tuo nome.'}</span>`;
  (a.domande || []).forEach(q => { extra += `<span class="avviso">Dubbio: ${esc(q)}</span>`; });
  if (j.calErr) extra += `<span class="avviso">Appuntamenti non ancora nel calendario (${esc(j.calErr)}). Riprovo da solo a ogni aggiornamento: se resta così, il backend va autorizzato a scrivere nel calendario.</span>`;
  (j.documenti || []).forEach(dc => {
    const esito = S.docEsiti[dc.file_id] || dc.esito, f = esc(dc.file_id);
    if (esito === 'scartato') extra += `<span class="circ-n m62">${esc(dc.nome)} · scartato</span>`;
    else if (esito === 'ok') extra += `<div class="row" style="gap:6px;align-items:center"><button class="btn btn-primary" data-act="scarica" data-file="${f}">${S.copied === 'dl-' + dc.file_id ? 'Scaricato ✓' : 'Scarica ' + esc(dc.nome)}</button><span class="small m62">confermato</span></div>`;
    else extra += `<div class="modulo"><span class="circ-n"><b>Modulo compilato:</b> ${esc(dc.nome)} · guarda l'anteprima e conferma</span><div class="row" style="gap:6px"><button class="btn btn-secondary" data-act="doc-anteprima" data-job="${esc(j.id)}" data-file="${f}">Anteprima</button><button class="btn btn-primary" data-act="doc-conferma" data-file="${f}">Conferma e scarica</button><button class="btn btn-ghost" data-act="doc-scarta" data-file="${f}">Scarta</button></div></div>`;
  });
  if (j.noteProduzione) extra += `<span class="circ-n m70" style="white-space:pre-wrap">${esc(j.noteProduzione)}</span>`;
  const origine = `<span class="small m62">Trascinata il ${esc(quando)} · ${esc((j.files || []).join(', '))}${inCorso ? ' · ' + esc(stato) : ''}</span>`;
  const chiudi = (i, modo, testo, titolo) => `<button class="btn btn-ghost" data-act="doc-chiudi" data-job="${esc(j.id)}" data-c="${i}" data-modo="${modo}" title="${esc(titolo)}">${testo}</button>`;
  if (!circ.length) {
    return [`<li class="li circ"><div class="circ-h"><span class="circ-t">${esc((j.files || []).join(', ') || 'Documenti trascinati')}</span><span class="tag ${j.stato === 'completato' ? 'tag-neutral' : 'tag-outline'}">${esc(stato)}</span></div><span class="small m62">Trascinati il ${esc(quando)}</span>${extra}${inCorso ? '' : `<div class="row" style="gap:6px">${chiudi(-1, 'fatta', 'Già fatto · elimina', 'Toglie questa voce dall\'elenco')}</div>`}</li>`];
  }
  return aperte.map((i, n) => {
    const z = circ[i], tit = (z.numero ? 'Circ. ' + z.numero + ' – ' : '') + z.titolo + (z.data ? ' (' + z.data + ')' : '');
    let h = `<li class="li circ"><div class="circ-h"><span class="circ-t">${esc(tit)}</span><span class="tag ${z.pertinenza === 'Ti riguarda' || z.pertinenza === 'Le tue classi' ? 'tag-accent' : 'tag-neutral'}">${esc(z.pertinenza)}</span></div>${origine}`;
    if (z.obiettivo) h += `<span class="circ-n">${esc(z.obiettivo)}</span>`;
    if (z.sintesi) h += `<span class="circ-n m70">${esc(z.sintesi)}</span>`;
    (z.adempimenti || []).forEach((ad, k) => { h += `<span class="circ-n"><b>Adempimento:</b> ${esc(ad.cosa)}${ad.scadenza ? ' · entro ' + esc(giorno(ad.scadenza)) : ''}${ad.documenti ? ' · ' + esc(ad.documenti) : ''}${ad.riferimenti ? ' · ' + esc(ad.riferimenti) : ''} <span class="m62">(in Scadenze${inAttesa.includes('doc-' + j.id + '-' + i + '-' + k) ? ' · in arrivo in Promemoria di Apple' : ''})</span></span>`; });
    (z.promemoria || []).forEach((pm, k) => {
      // l'evento lo mette il backend nel calendario; il file .ics resta solo come riserva finché non c'è
      const cal = pm.superato ? 'sostituito da una circolare successiva' : pm.evento === 'creato' ? 'nel calendario ✓' : pm.evento === 'aggiornato' ? 'calendario aggiornato ✓' : pm.evento === 'annullato' ? 'segnato come annullato nel calendario' : '';
      const riserva = !cal && pm.data && pm.data >= oggi && pm.azione !== 'annulla' && !inCorso;
      h += `<div class="row" style="align-items:center;gap:8px"><span class="circ-n"><b>${pm.azione === 'annulla' ? 'Appuntamento annullato' : pm.azione === 'modifica' ? 'Appuntamento spostato' : 'Appuntamento'}:</b> ${esc(pm.titolo)} · ${esc(giorno(pm.data))}${pm.inizio ? ' ' + esc(pm.inizio) + (pm.fine ? '–' + esc(pm.fine) : '') : ''}${pm.luogo ? ' · ' + esc(pm.luogo) : ''}${cal ? ` <span class="m62">· ${cal}</span>` : ''}</span>${riserva ? `<button class="btn btn-ghost" data-act="ics" data-job="${esc(j.id)}" data-c="${i}" data-p="${k}">Aggiungi al calendario</button>` : ''}</div>`;
    });
    if (n === 0) h += extra;
    return h + `<div class="row" style="gap:6px">${chiudi(i, 'letta', 'Segna come letta', 'Esce dall\'elenco: scadenze e promemoria restano')}${chiudi(i, 'fatta', 'Già fatto · elimina', 'Esce dall\'elenco insieme ai suoi adempimenti in Scadenze')}</div></li>`;
  });
}

function scadenzeOrdinate(d, today) {
  const t0 = new Date(iso(today) + 'T12:00:00');
  return (Array.isArray(d.scadenze) ? d.scadenze : []).filter(s => !(s.id && S.nascoste.includes(s.id))).map(s => {
    if (!s.d) return { ...s, n: 99, dd: '—', count: 'senza data', col: 'var(--color-accent-700)', w: 500 };
    const dt = new Date(s.d + 'T12:00:00'); if (isNaN(dt)) return null;
    const n = Math.round((dt - t0) / 864e5);
    return { ...s, n, dd: dmy(dt), count: n < 0 ? 'scaduta' : n === 0 ? 'oggi' : n === 1 ? 'domani' : 'tra ' + n + ' gg', col: n <= 1 ? 'var(--color-accent-700)' : 'color-mix(in srgb,var(--color-text) 60%,transparent)', w: n <= 2 ? 700 : 400 };
  }).filter(s => s && s.n >= -1).sort((a, b) => a.n - b.n);
}
function secScadenze(x, c) {
  const { d, today } = x, list = scadenzeOrdinate(d, today);
  let inner = `<header class="sec-h"><div><span class="kicker">${esc(c.k.scadenze)}</span><h3>Scadenze e adempimenti</h3></div></header>`;
  const gm = fonte('gmail'), ca = fonte('calendar'), ps = fonte('posta_scuola');
  if (!list.length) inner += (gm.ok || ca.ok || ps.ok) ? empty('Nessuna scadenza in vista', 'Da posta e Calendar non risultano adempimenti nei prossimi giorni.') : empty('Nessun dato da Gmail e Calendar', [gm.errore, ca.errore].filter(Boolean).join(' · '));
  // gli adempimenti dalla posta della scuola hanno il link alla mail e si nascondono con "Già fatto"
  else inner += `<ul class="plain">${list.map(s => { const u = safeUrl(s.url); return `<li class="li sc"><span class="col" style="align-items:flex-start"><span class="sc-dd">${s.dd}</span><span style="font-size:11px;color:${s.col};font-weight:${s.w}">${s.count}</span></span><span class="col" style="gap:2px;min-width:0">${u ? `<a href="${u}" target="_blank" rel="noopener" style="font-weight:500;text-wrap:pretty;color:inherit">${esc(s.t)}</a>` : `<span style="font-weight:500;text-wrap:pretty">${esc(s.t)}</span>`}<span class="small m62">${esc(s.src)}</span>${(s.ps || s.doc) && s.id ? `<button class="btn btn-ghost" style="align-self:flex-start" data-act="nascondi" data-id="${esc(s.id)}">Già fatto · nascondi</button>` : ''}</span></li>`; }).join('')}</ul>`;
  return sec('scadenze', c, inner, 12);
}

function secClassi(x, c) {
  const { d, M, today, agg } = x, cr = fonte('classroom');
  const classi = d.classi && typeof d.classi === 'object' ? d.classi : {};
  const ids = Object.keys(classi).sort();
  let inner = `<header class="sec-h"><div><span class="kicker">${esc(c.k.classi)}</span><h3>Stato classi</h3></div></header>`;
  if (!ids.length) inner += empty(cr.ok ? 'Nessun corso attivo trovato su Classroom' : 'Nessun dato da Classroom', cr.ok ? 'I corsi vengono abbinati alle classi dal nome (es. “4B”).' : (cr.errore || '') + ' · In alternativa la skill prepara-lezioni può salvare classi.json su Drive.');
  else {
    inner += `<div class="cls">${ids.map(id => {
      const k = classi[id] || {};
      let nx = '';
      if (M.has) for (let i = 1; i < 9 && !nx; i++) { const dd = addDays(today, i); const l = M.lessons(dd).find(z => z.cls === id); if (l) nx = G3[dd.getDay()] + ' ' + dmy(dd) + ' · ' + l.n + 'ª'; }
      const link = safeUrl(k.link);
      return `<div><div class="row" style="justify-content:space-between;align-items:baseline;gap:6px;flex-wrap:nowrap">${link ? `<a class="cls-id" href="${link}" target="_blank" rel="noopener">${esc(id)}</a>` : `<span class="cls-id">${esc(id)}</span>`}${k.lang ? `<span class="tag tag-accent">${esc(k.lang)}</span>` : ''}</div>
        <span class="m58" style="font-size:11px;letter-spacing:.08em;text-transform:uppercase">Esercitazione aperta</span>
        <span style="font-weight:500;font-size:13.5px">${esc(k.aperta || '—')}</span>
        ${nx ? `<span class="small m65">Prossima: ${esc(nx)}</span>` : ''}</div>`;
    }).join('')}</div>`;
    inner += `<span class="small m62">Aggiornato al ${agg && !isNaN(agg) ? dmy(agg) + '/' + agg.getFullYear() : '—'} · da riverificare sempre su Classroom</span>`;
  }
  return sec('classi', c, inner, 12);
}

function secRicond(x, c) {
  const r = x.d.ricondizionamento, g = fonte('gmail');
  let inner = `<header class="sec-h"><div><span class="kicker">${esc(c.k.ricond)}</span><h3>Modulo ricondizionamento</h3></div></header>`;
  if (!r) inner += g.ok ? empty('Nessuna comunicazione SIF2127 negli ultimi 30 giorni', 'Le notifiche da noreply.pn2127@istruzione.it compariranno qui.') : empty('Nessun dato da Gmail', g.errore || '');
  else {
    if (r.modulo) inner += `<span class="small m62">Modulo ${esc(r.modulo)} · piattaforma SIF2127</span>`;
    inner += `<div class="col" style="gap:2px"><span class="lbl m58">Ultima attività</span><span class="hd" style="font-size:20px;line-height:1.2">${esc(r.ultima || '—')}</span>${r.nota ? `<span style="font-size:13px">${esc(r.nota)}</span>` : ''}</div>`;
    if (Array.isArray(r.prossimi) && r.prossimi.length) inner += `<ul class="plain">${r.prossimi.map(p => `<li class="li" style="padding:6px 0">${esc(p)}</li>`).join('')}</ul>`;
    inner += `<span class="small m62">${r.progetto ? 'Progetto ' + esc(r.progetto) + ' · ' : ''}prossimi incontri dal calendario SIF2127</span>`;
  }
  return sec('ricond', c, inner, 12);
}

function secOrient(x, c) {
  const list = Array.isArray(x.d.orientamento) ? x.d.orientamento : [], ca = fonte('calendar');
  let inner = `<header class="sec-h"><div><span class="kicker">${esc(c.k.orient)}</span><h3>Orientamento e Scuola Aperta</h3></div></header>`;
  if (!list.length) inner += ca.ok ? empty('Nessun evento nei prossimi 14 giorni', 'Gli eventi di Calendar con “orientamento” o “scuola aperta” nel titolo compariranno qui.') : empty('Nessun dato da Calendar', ca.errore || '');
  else inner += `<ul class="plain">${list.map(e => `<li class="li sc"><span class="or-dd">${esc(e.d)}</span><span class="col" style="gap:2px"><span style="font-weight:500">${esc(e.t)}</span><span class="small m62">${esc(e.s)}</span></span></li>`).join('')}</ul>`;
  return sec('orient', c, inner, 12);
}

function secUT(x, c) {
  const nOpen = S.tickets.filter(t => t.stato !== 'Chiusa').length;
  let inner = head('ut', c, 'Ufficio Tecnico · segnalazioni', `<span class="tag tag-accent">${nOpen} aperte</span>`);
  if (S.tickets.length) inner += `<ul class="plain ut">${S.tickets.map(t => `<li style="opacity:${t.stato === 'Chiusa' ? 0.5 : 1}"><span class="col" style="flex:1;min-width:0"><span style="font-weight:500;text-wrap:pretty">${esc(t.text)}</span><span class="small m62">${esc(t.lab)} · ${esc(t.data)}</span></span><button class="btn btn-secondary" style="min-width:84px" data-act="ut-cycle" data-id="${esc(t.id)}">${esc(t.stato)}</button><button class="btn btn-ghost" aria-label="Elimina" data-act="ut-del" data-id="${esc(t.id)}">×</button></li>`).join('')}</ul>`;
  else inner += '<span class="small m62">Nessuna segnalazione. Salvate su questo dispositivo.</span>';
  inner += `<div class="ut-add"><select class="input" id="ut-lab" style="flex:0 0 120px;width:auto" aria-label="Laboratorio">${LABS.map(l => `<option${l === S.utLab ? ' selected' : ''}>${l}</option>`).join('')}</select>
    <input class="input" id="ut-text" style="flex:1 1 160px;width:auto" placeholder="Nuova segnalazione…" value="${esc(S.utText)}" aria-label="Nuova segnalazione">
    <button class="btn btn-secondary" data-act="ut-add">Aggiungi</button></div>`;
  return sec('ut', c, inner, 12);
}

function secNote(x, c) {
  return sec('note', c, `<header class="sec-h" style="flex-wrap:nowrap"><div><span class="kicker">${esc(c.k.note)}</span><h3>Note rapide</h3></div><span class="m58" style="font-size:11px">Salvate su questo dispositivo</span></header>
    <textarea class="input note" id="note" placeholder="Appunti per domani, cose da dire in classe, materiali da portare…" aria-label="Note rapide">${esc(S.note)}</textarea>`, 12);
}

function renderFoot() {
  const seg = (name, val, opts) => `<div class="seg" role="radiogroup" aria-label="${name}">${opts.map(([v, l]) => `<label class="seg-opt"><input type="radio" name="${name}" value="${v}" data-set="${name}"${v === val ? ' checked' : ''}>${l}</label>`).join('')}</div>`;
  const fonti = S.data && S.data.meta && S.data.meta.fonti ? Object.entries(S.data.meta.fonti) : [];
  return `<section class="blueprint sec foot">${CORNERS}
    <div class="foot-g"><span class="kicker">Tema</span>${seg('tema', S.tema, [['auto', 'Automatico'], ['light', 'Chiaro'], ['dark', 'Scuro']])}</div>
    <div class="foot-g" style="flex:1 1 260px"><span class="kicker">Stato fonti</span><ul class="plain fonti">${fonti.map(([k, f]) => `<li><span class="tag ${f.ok ? 'tag-accent' : 'tag-outline'}">${esc(k)}</span><span class="m65">${f.ok ? esc(f.letti || 0) + ' elementi letti' : esc(f.errore || 'non raggiungibile')}</span></li>`).join('') || '<li class="m65">—</li>'}</ul></div>
    ${MAC && !S.mock ? (COPIE.collegamento = ls.get(K.endpoint, '') + '\n' + ls.get(K.token, ''), `<div class="foot-g" style="flex:1 1 260px"><span class="kicker">Promemoria di Apple</span><span class="small m65">Le cose da fare con scadenza delle circolari trascinate diventano promemoria (elenco «Scuola»): il Mac li crea una volta al giorno, alla prima accensione. Allo script serve il collegamento: copialo qui e incollalo nel file <code>collegamento.txt</code> (una volta sola).</span><div class="row"><button class="btn btn-ghost" data-act="copy" data-key="collegamento">${S.copied === 'collegamento' ? 'Copiato ✓' : 'Copia collegamento per il Mac'}</button></div></div>`) : ''}
    <div class="foot-g"><span class="kicker">Collegamento</span><div class="row"><button class="btn btn-ghost" data-act="setup">Modifica collegamento</button><button class="btn btn-ghost" data-act="scollega">Scollega</button></div></div>
  </section>`;
}

/* ---------- pagina Spesa Claude ---------- */
// Stima dal backend: token di ogni chiamata ai prezzi di listino (spesa.voci del mese, spesa.giorni degli ultimi 62 giorni).
// Il credito caricato si inserisce a mano e resta su questo dispositivo: l'API non espone il saldo.
const VOCI_SPESA = [['firme', 'Firme registro'], ['report', 'Report lezioni'], ['posta', 'Posta della scuola'], ['circolari', 'Circolari e moduli'], ['altro', 'Altro']];
const NOMI_MODELLI = { 'claude-opus-5-5': 'Opus 5.5', 'claude-sonnet-5-5': 'Sonnet 5.5', 'claude-haiku-5-5': 'Haiku 5.5' };
const dollari = v => '$ ' + (v || 0).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: v && v < 1 ? 3 : 2 });
const migliaia = n => n >= 1e6 ? (n / 1e6).toLocaleString('it-IT', { maximumFractionDigits: 1 }) + ' M' : n >= 1e3 ? Math.round(n / 1e3) + ' k' : String(n || 0);
const totVoci = voci => Object.values(voci || {}).reduce((a, v) => a + (typeof v === 'number' ? v : v.usd || 0), 0);
const meseLungo = m => m ? MESI[Number(m.slice(5, 7)) - 1] + ' ' + m.slice(0, 4) : '';
const dmyIso = g => g.slice(8, 10) + '/' + g.slice(5, 7) + '/' + g.slice(0, 4);

function renderSpesa() {
  const sp = S.data.spesa, now = adesso(), oggi = iso(now);
  const blocco = (titolo, kicker, html, largo) => `<section class="blueprint sec"${largo ? ' style="grid-column:1 / -1"' : ''}>${CORNERS}<header class="sec-h"><div><span class="kicker">${esc(kicker)}</span><h3>${titolo}</h3></div></header>${html}</section>`;
  if (!sp) return `<div class="blueprint state">${CORNERS}<h3>Spesa Claude</h3>${empty('Nessun dato di spesa dal backend', 'Incolla il nuovo Code.gs nell\'editor di Apps Script e pubblica una nuova versione del deployment: il conteggio parte dalla chiamata a Claude successiva.')}</div>`;
  const giorni = sp.giorni || {}, totMese = totVoci(sp.voci), totPrec = totVoci(sp.mesePrec && sp.mesePrec.voci);
  // media giornaliera degli ultimi 14 giorni contati (dal primo giorno di conteggio)
  const ultimi = Array.from({ length: 14 }, (_, i) => iso(addDays(now, -i))).filter(g => !sp.dal || g >= sp.dal);
  const media = ultimi.length ? ultimi.reduce((a, g) => a + totVoci(giorni[g]), 0) / ultimi.length : 0;

  let html = '';
  const mese = `<div class="sp-big">${dollari(totMese)}</div>
    <span class="small m62">${esc(meseLungo(sp.mese))} · ${totPrec ? esc(meseLungo(sp.mesePrec.mese)) + ': ' + dollari(totPrec) + ' · ' : ''}media ${dollari(media)} al giorno${sp.dal ? ' · conteggio dal ' + dmyIso(sp.dal) : ''}</span>
    <span class="small m62">Stima: token di ogni chiamata ai prezzi di listino di Anthropic (il report via Batch API a metà prezzo). Non comprende il tempo di esecuzione del codice per i moduli delle circolari. Il saldo reale è sulla <a href="https://console.anthropic.com/settings/billing" target="_blank" rel="noopener">Console di Anthropic</a>.</span>`;
  html += blocco('Spesa di questo mese', 'Spesa Claude · 01', mese);

  // credito: caricato a mano, residuo = credito − spesa dal giorno della ricarica
  const cr = S.credito, spesoDal = cr ? Object.keys(giorni).filter(g => g >= cr.data).reduce((a, g) => a + totVoci(giorni[g]), 0) : 0;
  const residuo = cr ? cr.usd - spesoDal : 0, durata = cr && media > 0 ? Math.floor(residuo / media) : null;
  let credito = cr
    ? `<div class="sp-big"${residuo < 5 ? ' style="color:var(--color-accent-700)"' : ''}>${dollari(Math.max(residuo, 0))}</div>
       <span class="small m62">Residuo stimato: ${dollari(cr.usd)} caricati il ${dmyIso(cr.data)}, spesi ${dollari(spesoDal)} da allora.</span>
       <span style="font-size:14px">${durata === null ? 'Durata non ancora stimabile: serve qualche giorno di conteggio.' : residuo <= 0 ? '<strong>Credito probabilmente esaurito:</strong> report e circolari si fermano finché non ricarichi.' : `Al ritmo attuale dura circa <strong>${durata} giorni</strong> (fino al ${dmy(addDays(now, durata))}).`}</span>`
      + (residuo < 5 && residuo > 0 ? alertBox('<strong>Credito quasi finito.</strong> Ricarica o attiva la ricarica automatica sulla Console di Anthropic.') : '')
    : '<p class="m62" style="margin:0;font-size:14px">Inserisci il credito che hai caricato e la data della ricarica: l\'app stima quanto resta e quanti giorni dura.</p>';
  credito += `<div class="row" style="align-items:flex-end">
      <div class="field" style="flex:1 1 120px"><label for="cr-usd">Credito caricato ($)</label><input class="input" id="cr-usd" type="number" min="0" step="1" inputmode="decimal" value="${esc(S.crUsd || (cr ? cr.usd : ''))}"></div>
      <div class="field" style="flex:1 1 150px"><label for="cr-data">Data della ricarica</label><input class="input" id="cr-data" type="date" max="${oggi}" value="${esc(S.crData || (cr ? cr.data : oggi))}"></div>
      <button class="btn btn-primary" data-act="credito">Salva</button>
    </div>
    <a class="small" href="https://console.anthropic.com/settings/billing" target="_blank" rel="noopener">Ricarica o attiva la ricarica automatica sulla Console di Anthropic</a>`;
  html += blocco('Credito', 'Spesa Claude · 02', credito);

  // per funzione
  const voci = VOCI_SPESA.filter(([k]) => (sp.voci || {})[k] || (sp.modelli || {})[k]);
  const righe = voci.map(([k, nome]) => {
    const v = (sp.voci || {})[k] || {}, mod = (sp.modelli || {})[k] || v.modello || '';
    const quota = totMese ? Math.round((v.usd || 0) / totMese * 100) : 0;
    return `<tr><th scope="row">${esc(nome)}<span class="small m60">${esc(NOMI_MODELLI[mod] || mod)}${k === 'report' ? ' · Batch API' : ''}</span></th>
      <td>${v.n || 0}</td><td>${migliaia(v.in || 0)} / ${migliaia(v.out || 0)}${v.cr ? '<span class="small m60">cache ' + migliaia(v.cr) + '</span>' : ''}</td><td><b>${dollari(v.usd || 0)}</b><span class="small m60">${quota}%</span></td></tr>`;
  }).join('');
  html += blocco('Per funzione', 'Spesa Claude · 03 · ' + meseLungo(sp.mese), `<div class="ox"><table class="sp-t"><thead><tr><th scope="col">Funzione</th><th scope="col">Chiamate</th><th scope="col">Token in / out</th><th scope="col">Spesa</th></tr></thead><tbody>${righe}</tbody></table></div>`, true);

  // ultimi 14 giorni
  const lista = Array.from({ length: 14 }, (_, i) => iso(addDays(now, -i))).filter(g => giorni[g]).map(g => {
    const d = new Date(g + 'T12:00:00'), parti = VOCI_SPESA.filter(([k]) => giorni[g][k]).map(([k, nome]) => nome.split(' ')[0] + ' ' + dollari(giorni[g][k]));
    return `<li><span class="sp-g">${G3[d.getDay()]} ${dmy(d)}</span><b>${dollari(totVoci(giorni[g]))}</b><span class="small m62">${esc(parti.join(' · '))}</span></li>`;
  }).join('');
  html += blocco('Ultimi 14 giorni', 'Spesa Claude · 04', lista ? `<ul class="plain sp-l">${lista}</ul>` : empty('Nessuna chiamata a Claude negli ultimi 14 giorni.'));

  // come si risparmia
  const m = sp.modelli || {};
  html += blocco('Risparmi attivi', 'Spesa Claude · 05', `<ul class="sp-r">
    <li><b>Report lezioni</b> con ${esc(NOMI_MODELLI[m.report] || m.report || 'Opus')} tramite la Batch API: metà prezzo, arriva entro circa un'ora.</li>
    <li><b>Report una volta sola</b> alle 15:00: nessun nuovo tentativo automatico; le classi in errore si rigenerano solo con «Riprova».</li>
    ${m.firme ? '' : '<li><b>Firme e posta della scuola</b> senza Claude: regole fisse nel backend, nessuna chiave e nessun costo.</li>'}
    <li><b>Circolari e moduli</b> restano su ${esc(NOMI_MODELLI[m.circolari] || m.circolari || 'Opus')}: partono solo quando trascini un documento.</li></ul>`);

  return `<div class="grid">${html}</div>`;
}
function salvaCredito() {
  const usd = Number(String(S.crUsd || (document.getElementById('cr-usd') || {}).value || '').replace(',', '.'));
  const data = S.crData || (document.getElementById('cr-data') || {}).value || iso(adesso());
  if (!(usd > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(data)) { const el = document.getElementById('cr-usd'); if (el) el.focus(); return; }
  S.credito = { usd, data }; ls.set(K.credito, S.credito); S.crUsd = ''; S.crData = ''; render();
}
function vaiPagina(p) {
  if (p) location.hash = p; else history.pushState(null, '', location.pathname + location.search);
  S.pagina = p; S.menu = false; scrollTo(0, 0); render();
  if (p === 'verifiche') caricaVerifiche();
  if (p === 'elenchi') caricaElenchi();
  if (p === 'laboratori') caricaLaboratori();
  if (p === 'credenziali') caricaCredenziali();
}
['hashchange', 'popstate'].forEach(ev => addEventListener(ev, () => { S.pagina = paginaDaHash(); render(); if (S.pagina === 'verifiche') caricaVerifiche(); if (S.pagina === 'elenchi') caricaElenchi(); if (S.pagina === 'laboratori') caricaLaboratori(); if (S.pagina === 'credenziali') caricaCredenziali(); }));

/* ---------- pagina Verifiche ---------- */
// Elenco dal backend (?verifiche=1): compiti di Classroom con "VERIFICA" nel titolo, tutto in maiuscolo. Classroom si rilegge
// solo con «Aggiorna»: la richiesta va al backend, lo script della scuola la vede entro 5 minuti e invia l'elenco nuovo;
// intanto la pagina ricarica l'elenco ogni 20 secondi (per al più 10 minuti).
// A sinistra l'elenco cronologico (filtrabile per classe), a destra il dettaglio della verifica scelta.
async function caricaVerifiche() {
  if (S.ver.carico || !collegato()) return;
  S.ver = { ...S.ver, carico: true, err: '' }; render();
  try {
    const r = await fetch(S.mock ? './dev/verifiche-esempio.json' : urlDati(false) + '&verifiche=1', { cache: 'no-store', credentials: 'omit', redirect: 'follow' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    if (!Array.isArray(j.verifiche)) throw new Error(r.headers.get('X-Dashboard-Cache') === '1' ? 'offline' : j.errore || 'risposta non valida');
    let attesa = S.ver.attesa || null, err = '';
    if (attesa && ((j.aggiornato && j.aggiornato > attesa.da) || (j.erroreAlle && j.erroreAlle > attesa.da))) attesa = null;
    else if (attesa && Date.now() - Date.parse(attesa.da) > 10 * 60e3) { attesa = null; err = 'lo script della scuola non ha risposto: controlla le sue Esecuzioni in Apps Script'; }
    S.ver = { dati: j, carico: false, err, at: Date.now(), attesa };
    if (!S.mock) ls.set(K.verifiche, j);
  } catch (e) { S.ver = { ...S.ver, carico: false, err: e.message || String(e), at: Date.now() }; }
  render();
}
async function aggiornaVerifiche() {
  if (S.ver.attesa) return;
  if (S.mock) { caricaVerifiche(); return; }
  try {
    const r = await fetch(ls.get(K.endpoint, ''), { method: 'POST', body: JSON.stringify({ azione: 'aggiorna_verifiche', token: ls.get(K.token, '') }), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, credentials: 'omit', redirect: 'follow' });
    const j = await r.json(); if (!j.ok) throw new Error(j.errore || 'richiesta rifiutata');
    S.ver = { ...S.ver, attesa: { da: j.richiesta }, err: '' };
  } catch (e) { S.ver = { ...S.ver, err: 'richiesta non inviata (' + (e.message || e) + ')' }; }
  render();
}
const verificheInAttesa = () => S.pagina === 'verifiche' && S.ver.attesa && !S.ver.carico && Date.now() - S.ver.at > 20e3;
// Correzione: le verifiche fino al 1° novembre 2026 sono già corrette; le nuove mostrano «Correggi», che sul Mac esegue
// il Comando rapido «Correggi verifica» (strumenti/Correggi verifica.shortcut): crea e apre nel Finder la cartella in
// Download e apre Claude con la richiesta per la skill valutazione-pratica. «Segna come corretta» vale per tutti i dispositivi.
const VERIFICHE_CORRETTE_FINO = '2026-11-01';
const MESI_CAP = MESI.map(m => m[0].toUpperCase() + m.slice(1));
const verCorretta = v => v.data <= VERIFICHE_CORRETTE_FINO || (v.id in S.verCorr ? S.verCorr[v.id] : !!((S.ver.dati && S.ver.dati.corrette) || {})[v.id]);
function cartellaVerifica(v, tutte) { // come nella skill: Verifica_<Tipo>_<Mese>_<Classe>, col giorno se nel mese ce n'è più d'una
  const tipo = t => /SQL/i.test(t) ? 'SQL' : /PHP/i.test(t) ? 'PHP' : /HTML/i.test(t) ? 'HTML' : 'Pratica';
  const base = x => 'Verifica_' + tipo(x.titolo) + '_' + MESI_CAP[Number(x.data.slice(5, 7)) - 1] + '_' + x.classe;
  return base(v) + (tutte.filter(x => base(x) === base(v)).length > 1 ? '_' + v.data.slice(8, 10) : '');
}
function richiestaCorrezione(v, cartella) {
  return `Correggi la verifica «${v.titolo}» della ${v.classe} del ${dmyIso(v.data)} con la skill valutazione-pratica.`
    + (v.link ? ` Compito su Classroom: ${v.link}` : '')
    + `\nCartella di lavoro: ~/Downloads/${cartella} (esiste già ed è aperta nel Finder): salva lì tutti i file.`
    + `\nSe le soluzioni sono già allegate al compito in Classroom${(v.allegati || []).length ? ' (allegati: ' + v.allegati.map(a => a.titolo).join(', ') + ')' : ''} usa quelle; altrimenti scrivile tu.`
    + `\nConfronta tutti gli elaborati con le soluzioni e, SENZA MODIFICARE IL CODICE DEGLI STUDENTI, aggiungi solo i commenti previsti dalla skill. Nomina gli elaborati con il nome dell'alunno.`;
}
const dataLunga = g => { const d = new Date(g + 'T12:00:00'); return GG[d.getDay()] + ' ' + d.getDate() + ' ' + MESI[d.getMonth()] + ' ' + d.getFullYear(); };
function renderVerifiche() {
  const now = adesso(), oggi = iso(now), j = S.ver.dati, tutte = (j && j.verifiche) || [];
  const classi = [...new Set(tutte.map(v => v.classe))].sort();
  const elenco = tutte.filter(v => !S.verClasse || v.classe === S.verClasse);
  const scelta = elenco.find(v => v.id === S.verSel) || elenco.filter(v => v.data <= oggi).pop() || elenco[elenco.length - 1];
  const agg = j && j.aggiornato ? new Date(j.aggiornato) : null;
  const stato = [agg ? 'Da Classroom, aggiornate alle ' + hm(agg) + (iso(agg) !== oggi ? ' del ' + dmy(agg) : '') : '',
    S.ver.attesa ? 'aggiornamento richiesto alle ' + hm(new Date(S.ver.attesa.da)) + ': lo script della scuola rilegge Classroom entro 5 minuti…' : S.ver.carico ? 'carico…' : '',
    S.ver.err ? (S.ver.err === 'offline' ? 'offline: ultimo elenco salvato' : 'aggiornamento non riuscito: ' + S.ver.err) : '', j && j.errore ? j.errore : ''].filter(Boolean).join(' · ');

  let sx = `<div class="row ver-f" role="radiogroup" aria-label="Classe">${[['', 'Tutte'], ...classi.map(c => [c, c])].map(([c, nome]) => `<button class="btn ${c === S.verClasse ? 'btn-primary' : 'btn-ghost'}" data-act="ver-classe" data-id="${c}" aria-pressed="${c === S.verClasse}">${nome}</button>`).join('')}</div>`;
  if (!elenco.length) sx += empty(j ? 'Nessuna verifica trovata' : S.ver.carico ? 'Carico le verifiche…' : 'Verifiche non disponibili',
    j ? 'Cerco in Classroom i compiti con «VERIFICA» nel titolo scritto tutto in maiuscolo, dal 1° settembre, nelle tue quattro classi.' : 'Premi «Aggiorna»: lo script della scuola rilegge Classroom entro 5 minuti.');
  else {
    let mese = '';
    sx += '<ol class="plain ver-l">' + elenco.map(v => {
      const m = v.data.slice(0, 7), intest = m !== mese ? `<li class="ver-m kicker">${MESI[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}</li>` : '';
      mese = m;
      const d = new Date(v.data + 'T12:00:00'), futura = v.data > oggi, ok = verCorretta(v);
      return intest + `<li><button class="ver-i${v === scelta ? ' on' : ''}" data-act="ver-sel" data-id="${esc(v.id)}" aria-current="${v === scelta}">
        <span class="ver-d">${G3[d.getDay()]} ${dmy(d)}</span><span class="tag ${v === scelta ? 'tag-accent' : 'tag-neutral'}">${esc(v.classe)}</span>
        <span class="ver-t">${esc(v.titolo)}<span class="small ${ok || futura ? 'm60' : 'ver-dc'}">${futura ? 'In programma' : ok ? 'Corretta' : 'Da correggere'}</span></span></button></li>`;
    }).join('') + '</ol>';
  }

  let dx = '';
  if (scelta) {
    const cartella = cartellaVerifica(scelta, tutte), cmd = richiestaCorrezione(scelta, cartella), ok = verCorretta(scelta), futura = scelta.data > oggi;
    COPIE['ver-cmd'] = cmd;
    const manuale = scelta.data > VERIFICHE_CORRETTE_FINO; // corretta segnata dal docente: si può annullare
    const azioni = futura ? '<span class="tag tag-outline">In programma</span>'
      : ok ? `<span class="tag tag-accent ver-ok">Corretta</span>${manuale ? '<button class="btn btn-ghost" data-act="ver-corretta" data-val="0">Segna da correggere</button>' : ''}`
      : (MAC ? `<a class="btn btn-primary" href="${'shortcuts://run-shortcut?name=' + encodeURIComponent('Correggi verifica') + '&input=text&text=' + encodeURIComponent(cartella + '\n' + 'claude://claude.ai/new?q=' + encodeURIComponent(cmd))}">Correggi</a>`
          : '<button class="btn btn-primary" disabled title="La correzione si fa sul Mac: usa la cartella Download e Claude desktop">Correggi dal Mac</button>')
        + `<button class="btn btn-secondary" data-act="copy" data-key="ver-cmd">${S.copied === 'ver-cmd' ? 'Copiato' : 'Copia richiesta'}</button><button class="btn btn-ghost" data-act="ver-corretta" data-val="1">Segna come corretta</button>`;
    const meta = [dataLunga(scelta.data), scelta.pubblicata ? 'pubblicata il ' + dmyIso(scelta.pubblicata.slice(0, 10)) + ' alle ' + scelta.pubblicata.slice(11, 16) : '',
      scelta.scadenza ? 'consegna entro il ' + dmyIso(scelta.scadenza) : '', scelta.punti ? 'punteggio massimo ' + scelta.punti : ''].filter(Boolean).join(' · ');
    dx = `<header class="sec-h"><div><span class="kicker">Verifica · ${esc(scelta.classe)}</span><h3>${esc(scelta.titolo)}</h3></div></header>
      <span class="small m62">${esc(meta)}</span>
      ${scelta.testo ? `<div class="ver-x">${esc(scelta.testo)}</div>` : '<p class="m62" style="margin:0;font-size:14px">Nessuna consegna scritta nel compito: la traccia è negli allegati.</p>'}
      ${(scelta.allegati || []).length ? `<div class="col" style="gap:6px"><span class="kicker">Allegati</span><ul class="plain ver-a">${scelta.allegati.map(a => `<li>${safeUrl(a.url) ? `<a href="${safeUrl(a.url)}" target="_blank" rel="noopener">${esc(a.titolo)}</a>` : esc(a.titolo)}</li>`).join('')}</ul></div>` : ''}
      <div class="row" style="align-items:center">${azioni}</div>
      ${!ok && !futura && MAC ? `<span class="small m62">«Correggi» crea e apre nel Finder la cartella <code>Download/${esc(cartella)}</code> e apre Claude con la richiesta per la skill valutazione-pratica. La prima volta installa il Comando rapido <a href="./strumenti/Correggi%20verifica.shortcut" download>Correggi verifica</a> (doppio clic sul file, poi Aggiungi; in Comandi rapidi › Impostazioni › Avanzate attiva «Consenti l'esecuzione degli script»).</span>` : ''}
      ${safeUrl(scelta.link) ? `<div class="row"><a class="btn btn-ghost" href="${safeUrl(scelta.link)}" target="_blank" rel="noopener">Apri in Classroom</a></div>` : ''}`;
  } else dx = empty('Scegli una verifica dall\'elenco.');

  return `<div class="ver-h"><div><span class="kicker">Verifiche · anno scolastico ${now.getMonth() >= 8 ? now.getFullYear() + '/' + String(now.getFullYear() + 1).slice(2) : now.getFullYear() - 1 + '/' + String(now.getFullYear()).slice(2)}</span>
      <h2 class="hd">${tutte.length} verifiche${S.verClasse ? ' · ' + elenco.length + ' della ' + esc(S.verClasse) : ''}</h2>
      <span class="small m62">${esc(stato)}</span></div>
      <button class="btn btn-secondary" data-act="ver-aggiorna" title="Rilegge le verifiche da Classroom" ${S.ver.attesa ? 'disabled' : ''}>${S.ver.attesa ? 'Aggiornamento in corso…' : 'Aggiorna'}</button></div>
    <div class="ver">
      <section class="blueprint sec ver-sx" aria-label="Elenco delle verifiche">${CORNERS}${sx}</section>
      <section class="blueprint sec ver-dx" id="ver-dettaglio" aria-live="polite">${CORNERS}${dx}</section>
    </div>`;
}

/* ---------- pagina Elenchi alunni ---------- */
// Si spuntano gli alunni, classe per classe, si scrive il titolo (perché sono stati scelti) e «Registra» li salva nello storico.
// Alunni: elenchi.json in "Dashboard Docente/dati" su Drive (i nomi non stanno nel repo pubblico), letto dal backend con ?elenchi=1.
// Storico: nel backend (Script Properties), uguale su tutti i dispositivi; registrazioni ed eliminazioni passano dalla coda (anche offline).
async function caricaElenchi() {
  if (S.ele.carico || !collegato()) return;
  S.ele = { ...S.ele, carico: true, err: '' }; render();
  try {
    const r = await fetch(S.mock ? './dev/elenchi.json' : urlDati(false) + '&elenchi=1', { cache: 'no-store', credentials: 'omit', redirect: 'follow' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    if (r.headers.get('X-Dashboard-Cache') === '1') throw new Error('offline: mostro l\'ultimo elenco salvato');
    if (!Array.isArray(j.storico)) throw new Error(j.meta ? 'il backend non gestisce ancora gli elenchi: incolla il nuovo Code.gs e pubblica una nuova versione del deployment' : j.errore || 'risposta non valida');
    S.ele = { ...S.ele, dati: j, carico: false, err: j.errore || '' };
    if (!S.mock) ls.set(K.elenchi, j);
  } catch (e) { S.ele = { ...S.ele, carico: false, err: e.message || String(e) }; }
  render();
}
// Storico mostrato: quello del backend più le registrazioni ancora in coda, meno le eliminazioni in coda; il più recente in alto.
function storicoElenchi() {
  const srv = (S.ele.dati && S.ele.dati.storico) || [], ids = new Set(srv.map(e => e.id));
  const attesa = new Set(S.coda.filter(q => q.azione === 'elenco_registra').map(q => q.elenco.id));
  const nuovi = S.coda.filter(q => q.azione === 'elenco_registra' && !ids.has(q.elenco.id)).map(q => q.elenco);
  const via = new Set(S.coda.filter(q => q.azione === 'elenco_elimina').map(q => q.id));
  return nuovi.concat(srv).filter(e => !via.has(e.id)).map(e => ({ ...e, inAttesa: attesa.has(e.id) }))
    .sort((a, b) => String(b.data).localeCompare(String(a.data)));
}
const dataOra = s => { const d = new Date(s); return isNaN(d) ? '' : pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() + ' alle ' + hm(d); };
function salvaSelezione() { ls.set(K.eleSel, S.ele.sel); }
function registraElenco() {
  const titolo = S.ele.titolo.trim(), alunni = {};
  Object.entries(S.ele.sel).forEach(([c, l]) => { if (l && l.length) alunni[c] = l.slice(); });
  if (!titolo) { const t = document.getElementById('ele-titolo'); if (t) t.focus(); return; }
  if (!Object.keys(alunni).length) return;
  const elenco = { id: 'el-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), titolo, data: new Date().toISOString(), alunni };
  const j = S.ele.dati = S.ele.dati || { classi: {}, note: {}, storico: [] };
  j.storico = [elenco].concat(j.storico || []);
  if (!S.mock) ls.set(K.elenchi, j);
  S.ele = { ...S.ele, sel: {}, titolo: '', fatto: elenco.id }; salvaSelezione();
  accoda({ azione: 'elenco_registra', elenco }, q => q.azione === 'elenco_registra' && q.elenco.id === elenco.id);
  render();
}
function eliminaElenco(id) {
  const j = S.ele.dati;
  if (j && j.storico) { j.storico = j.storico.filter(e => e.id !== id); if (!S.mock) ls.set(K.elenchi, j); }
  S.coda = S.coda.filter(q => !(q.azione === 'elenco_registra' && q.elenco.id === id)); ls.set(K.coda, S.coda);
  accoda({ azione: 'elenco_elimina', id }, q => q.azione === 'elenco_elimina' && q.id === id);
  render();
}
// «Esporta»: PDF A4 della selezione (titolo, data di registrazione, alunni divisi per classe), creato nel browser senza librerie.
// Testo in Helvetica con codifica WinAnsi (lettere accentate, virgolette tipografiche, puntino mediano).
const WINANSI = { '€': 128, '‚': 130, '„': 132, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '™': 153 };
const pdfTesto = t => '(' + [...String(t)].map(ch => { const c = ch.codePointAt(0), b = c < 256 && !(c >= 128 && c < 160) ? c : WINANSI[ch] || 63; return b === 40 || b === 41 || b === 92 ? '\\' + String.fromCharCode(b) : String.fromCharCode(b); }).join('') + ')';
function pdfElenco(e) {
  const W = 595.28, H = 841.89, M = 56, roster = (S.ele.dati && S.ele.dati.classi) || {}, al = e.alunni || {};
  const classi = Object.keys(al).sort().filter(c => al[c] && al[c].length), tot = classi.reduce((t, c) => t + al[c].length, 0);
  const pagine = []; let ops = [], y = H - M;
  const riga = (t, x, f, sz, col) => ops.push(`BT /${f} ${sz} Tf ${col || '0 0 0'} rg ${x.toFixed(2)} ${y.toFixed(2)} Td ${pdfTesto(t)} Tj ET`);
  const filetto = () => ops.push(`0.8 0.8 0.8 RG 0.6 w ${M} ${y.toFixed(2)} m ${W - M} ${y.toFixed(2)} l S`);
  const nuova = () => { pagine.push(ops); ops = []; y = H - M; riga('Progetto Docente · Prof. Diego Caprini — ' + e.titolo + ' (segue)', M, 'F1', 9, '0.45 0.45 0.45'); y -= 24; };
  const spazio = h => { if (y - h < M + 20) nuova(); };
  riga('IIS “F. Ciusa” · Nuoro · Laboratorio di Informatica · Prof. Diego Caprini', M, 'F1', 9.5, '0.4 0.4 0.4'); y -= 30;
  riga(e.titolo, M, 'F2', 20); y -= 20;
  riga('Registrato il ' + dataOra(e.data) + ' · ' + tot + (tot === 1 ? ' alunno' : ' alunni') + ' in ' + classi.length + (classi.length === 1 ? ' classe' : ' classi'), M, 'F1', 10.5, '0.3 0.3 0.3'); y -= 14;
  filetto(); y -= 26;
  classi.forEach(c => {
    const alto = 25 + al[c].length * 15;
    spazio(alto <= H - 2 * M - 60 ? alto : 46); // la classe intera nella stessa pagina, se ci sta
    riga('Classe ' + c, M, 'F2', 13.5); riga(al[c].length + (roster[c] ? ' su ' + roster[c].length : '') + (al[c].length === 1 ? ' alunno' : ' alunni'), W - M - 90, 'F1', 10.5, '0.35 0.35 0.35'); y -= 8;
    filetto(); y -= 17;
    al[c].forEach((n, i) => { spazio(15); riga(String(i + 1) + '.', M + 8, 'F1', 10.5, '0.45 0.45 0.45'); riga(n, M + 32, 'F1', 11.5); y -= 15; });
    y -= 10;
  });
  pagine.push(ops);
  const esportato = new Date(), piede = (i) => `BT /F1 8.5 Tf 0.5 0.5 0.5 rg ${M} 30 Td ${pdfTesto('Esportato dall\'app Progetto Docente il ' + dataOra(esportato.toISOString()) + ' · pagina ' + (i + 1) + ' di ' + pagine.length)} Tj ET`;
  // oggetti: 1 catalogo, 2 pagine, 3-4 font, poi per ogni pagina: pagina + contenuto
  const obj = [], kids = pagine.map((_, i) => (5 + i * 2) + ' 0 R').join(' ');
  obj[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  obj[2] = `<< /Type /Pages /Kids [${kids}] /Count ${pagine.length} >>`;
  obj[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  obj[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  pagine.forEach((o, i) => {
    const st = o.concat(piede(i)).join('\n');
    obj[5 + i * 2] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`;
    obj[6 + i * 2] = `<< /Length ${st.length} >>\nstream\n${st}\nendstream`;
  });
  let out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'; const off = [];
  for (let i = 1; i < obj.length; i++) { off[i] = out.length; out += `${i} 0 obj\n${obj[i]}\nendobj\n`; }
  const xref = out.length;
  out += `xref\n0 ${obj.length}\n0000000000 65535 f \n` + off.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('');
  out += `trailer\n<< /Size ${obj.length} /Root 1 0 R /Info << /Title ${pdfTesto(e.titolo)} /Author ${pdfTesto('Prof. Diego Caprini')} >> >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([Uint8Array.from(out, ch => ch.charCodeAt(0))], { type: 'application/pdf' });
}
function esportaElenco(e) {
  const nome = (e.titolo.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() || 'Elenco alunni') + '.pdf';
  salvaFile(nome, pdfElenco(e));
}
function renderElenchi() {
  const E = S.ele, j = E.dati || {}, roster = j.classi || {}, storico = storicoElenchi();
  const classi = [...new Set(Object.keys(roster).concat(storico.flatMap(e => Object.keys(e.alunni || {}))))].sort();
  const cl = classi.includes(E.classe) ? E.classe : classi[0] || '';
  const alunni = roster[cl] || [], note = (j.note || {})[cl] || {}, sel = E.sel[cl] || [];
  const nSel = c => (E.sel[c] || []).length, totSel = classi.reduce((a, c) => a + nSel(c), 0);
  const stato = [E.carico ? 'carico…' : '', E.err].filter(Boolean).join(' · ');

  const tabs = `<div class="ele-tabs" role="tablist" aria-label="Classe">${classi.map(c => `<button class="ele-tab${c === cl ? ' on' : ''}" role="tab" aria-selected="${c === cl}" data-act="ele-classe" data-id="${esc(c)}"><b>${esc(c)}</b><span>${roster[c] ? (nSel(c) ? nSel(c) + ' di ' + roster[c].length + ' spuntati' : roster[c].length + ' alunni') : 'solo storico'}</span></button>`).join('')}</div>`;

  let sx = `<header class="sec-h"><div><span class="kicker">Nuovo elenco · ${esc(cl || '—')}</span><h3>Spunta gli alunni</h3></div>${alunni.length ? `<span class="tag tag-accent">${sel.length}/${alunni.length}</span>` : ''}</header>`;
  if (!alunni.length) sx += empty(E.carico ? 'Carico gli elenchi…' : 'Nessun alunno per ' + (cl || 'questa classe'),
    'Gli alunni si leggono da elenchi.json nella cartella Drive “Dashboard Docente/dati” (campo “classi”).');
  else {
    sx += `<ol class="plain ele-l">${alunni.map((n, i) => { const on = sel.includes(n); return `<li><label class="ele-a${on ? ' on' : ''}"><span class="ele-i">${i + 1}</span><input type="checkbox" data-ele="${esc(cl)}" value="${esc(n)}"${on ? ' checked' : ''}><span class="col" style="min-width:0"><span class="ele-nm">${esc(n)}</span>${note[n] ? `<span class="small m60">${esc(note[n])}</span>` : ''}</span></label></li>`; }).join('')}</ol>`;
    sx += `<div class="row"><button class="btn btn-ghost" data-act="ele-tutti">Spunta tutti</button><button class="btn btn-ghost" data-act="ele-nessuno"${sel.length ? '' : ' disabled'}>Togli le spunte di ${esc(cl)}</button></div>`;
  }
  // Un elenco è unico: contiene gli alunni di tutte le classi, divisi per classe (le schede cambiano solo la classe da spuntare).
  const perClasse = (al, conTot) => `<div class="ele-c">${Object.keys(al).sort().filter(c => al[c] && al[c].length).map(c => `<div class="ele-cr">
      <span class="ele-ct"><b>${esc(c)}</b><span>${al[c].length}${conTot && roster[c] ? '/' + roster[c].length : ''}</span></span>
      <div class="ele-n">${al[c].map(n => `<span>${esc(n)}</span>`).join('')}</div></div>`).join('')}</div>`;
  sx += `<div class="ele-reg">
    <span class="kicker">Selezione in corso · tutte le classi</span>
    ${totSel ? perClasse(E.sel, true) + `<div class="row"><span class="small m62">${totSel} ${totSel === 1 ? 'alunno' : 'alunni'} in un unico elenco</span><button class="btn btn-ghost ele-del" data-act="ele-svuota">Togli tutte le spunte</button></div>`
      : '<span class="small m62">Nessun alunno spuntato. Passa da una classe all\'altra: le spunte restano e finiscono tutte nello stesso elenco.</span>'}
    <label class="kicker" for="ele-titolo">Titolo dell'elenco</label>
    <input class="input" id="ele-titolo" maxlength="200" placeholder="Es. Genitori a colloquio, Recupero 1° trimestre, Assenti all'uscita…" value="${esc(E.titolo)}" list="ele-sugg" autocomplete="off">
    <datalist id="ele-sugg">${[...new Set(storico.map(e => e.titolo))].slice(0, 12).map(t => `<option value="${esc(t)}">`).join('')}</datalist>
    <div class="row"><button class="btn btn-primary" data-act="ele-registra"${totSel && E.titolo.trim() ? '' : ' disabled'}>Registra</button>${E.fatto && storico.some(e => e.id === E.fatto) ? '<span class="small m62">Registrato nello storico.</span>' : ''}</div>
  </div>`;

  let dx = `<header class="sec-h"><div><span class="kicker">Storico · tutte le classi</span><h3>Elenchi registrati</h3></div><span class="tag tag-neutral">${storico.length}</span></header>`;
  if (!storico.length) dx += empty('Nessun elenco registrato', 'Gli elenchi che registri compaiono qui, con il titolo, la data e gli alunni divisi per classe.');
  else dx += `<ul class="plain ele-s">${storico.map(e => {
    const al = e.alunni || {}, n = Object.values(al).reduce((t, l) => t + (l || []).length, 0);
    return `<li><div class="ele-sh"><span class="col" style="min-width:0;gap:2px"><b>${esc(e.titolo)}</b>
        <span class="small m62">Registrato il ${esc(dataOra(e.data))}${e.inAttesa ? ' · in invio al backend' : ''}</span></span>
        <span class="tag tag-accent">${n} ${n === 1 ? 'alunno' : 'alunni'}</span></div>
      ${perClasse(al, true)}
      <div class="row"><button class="btn btn-secondary ele-del" data-act="ele-esporta" data-id="${esc(e.id)}">Esporta</button><button class="btn btn-ghost ele-del" data-act="ele-elimina" data-id="${esc(e.id)}">Elimina selezione</button></div></li>`;
  }).join('')}</ul>`;

  return `<div class="ver-h"><div><span class="kicker">Elenchi alunni · colloqui, recuperi, assenze</span>
      <h2 class="hd">${storico.length} ${storico.length === 1 ? 'elenco registrato' : 'elenchi registrati'}</h2>
      ${stato ? `<span class="small m62">${esc(stato)}</span>` : ''}</div>
      <button class="btn btn-secondary" data-act="ele-aggiorna" ${E.carico ? 'disabled' : ''}>Aggiorna</button></div>
    ${tabs}
    <div class="ele">
      <section class="blueprint sec" aria-label="Nuovo elenco">${CORNERS}${sx}</section>
      <section class="blueprint sec" aria-label="Storico">${CORNERS}${dx}</section>
    </div>`;
}

/* ---------- pagina Laboratori ---------- */
// Mappa delle postazioni di ogni laboratorio, con IP e dati di ogni PC. La disposizione dei banchi (file, lato sinistro e
// destro del corridoio, PC per banco) è fissa: si modificano solo i dati dei PC e del laboratorio.
// Dati: laboratori.json in "Dashboard Docente/dati" su Drive, importato dal backend alla prima lettura (?laboratori=1);
// poi nelle Script Properties (LAB_*), uguali su tutti i dispositivi. Le modifiche passano dalla coda (anche offline).
// Mai nel repo pubblico: contengono la password di amministratore delle macchine.
const LAB_CAMPI = [['nome', 'Nome', 'PC1'], ['ip', 'Indirizzo IP', '10.1.1.161'], ['mac', 'MAC address', '00:1A:2B:…'], ['inventario', 'N. inventario / seriale', ''], ['modello', 'Modello', ''], ['note', 'Note', 'Es. monitor da sostituire, manca il mouse…']];
async function caricaLaboratori() {
  if (S.lab.carico || !collegato()) return;
  S.lab = { ...S.lab, carico: true, err: '' }; render();
  try {
    const r = await fetch(S.mock ? './dev/laboratori.json' : urlDati(false) + '&laboratori=1', { cache: 'no-store', credentials: 'omit', redirect: 'follow' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    if (r.headers.get('X-Dashboard-Cache') === '1') throw new Error('offline: mostro gli ultimi dati salvati');
    if (!Array.isArray(j.laboratori)) throw new Error(j.meta ? 'il backend non gestisce ancora i laboratori: incolla il nuovo Code.gs e pubblica una nuova versione del deployment' : j.errore || 'risposta non valida');
    // le modifiche ancora in coda prevalgono su quello che dice il backend
    S.coda.filter(q => q.azione === 'laboratorio_salva').forEach(q => { j.laboratori = j.laboratori.filter(l => l.id !== q.laboratorio.id).concat([q.laboratorio]); });
    S.coda.filter(q => q.azione === 'laboratorio_elimina').forEach(q => { j.laboratori = j.laboratori.filter(l => l.id !== q.id); });
    S.lab = { ...S.lab, dati: j, carico: false, err: j.errore || '' };
    if (!S.mock) ls.set(K.lab, j);
  } catch (e) { S.lab = { ...S.lab, carico: false, err: e.message || String(e) }; }
  render();
}
const laboratori = () => ((S.lab.dati && S.lab.dati.laboratori) || []);
const labCorrente = () => { const l = laboratori(); return l.find(x => x.id === S.lab.sel) || l[0] || null; };
// Due disposizioni: a file con corridoio centrale (Skynet: lab.file + lab.docente) oppure libera (lab.mappa), per i
// laboratori che non hanno file regolari (Arrakis, Discipline progettuali). Nella mappa libera ogni banco ha posizione e
// misura su una griglia (x, y, w, h in celle, da 0), i suoi PC affiancati (dir 'h') o in colonna (dir 'v'); doc: banco docente.
// arredi: porte e altri riferimenti, solo disegnati. La disposizione resta quella del laboratorio: si modificano i dati dei PC.
const postazioni = lab => lab.mappa ? (lab.mappa.banchi || []).flatMap(b => b.pc || []).filter(Boolean)
  : [lab.docente, ...(lab.file || []).flatMap(f => (f.sx || []).concat(f.dx || []))].filter(Boolean);
const pcDocenti = lab => lab.mappa ? (lab.mappa.banchi || []).filter(b => b.doc).flatMap(b => b.pc || []).filter(Boolean) : (lab.docente ? [lab.docente] : []);
const ipDocenti = lab => { const d = pcDocenti(lab); return d.length ? d.map(p => (d.length > 1 ? p.nome + ' ' : '') + (p.ip || '—')).join(' · ') : '—'; };
function salvaLaboratorio(lab) {
  lab.aggiornato = new Date().toISOString();
  const j = S.lab.dati = S.lab.dati || { laboratori: [] };
  const i = j.laboratori.findIndex(l => l.id === lab.id);
  if (i < 0) j.laboratori.push(lab); else j.laboratori[i] = lab;
  if (!S.mock) ls.set(K.lab, j);
  accoda({ azione: 'laboratorio_salva', laboratorio: lab }, q => q.azione === 'laboratorio_salva' && q.laboratorio.id === lab.id);
}
function apriPostazione(id) {
  const lab = labCorrente(), pc = lab && postazioni(lab).find(p => p.id === id); if (!pc) return;
  S.lab = { ...S.lab, pc: id, bozza: { nome: pc.nome || '', ip: pc.ip || '', mac: pc.mac || '', inventario: pc.inventario || '', modello: pc.modello || '', note: pc.note || '', internet: pc.internet !== false }, fatto: '' };
  render();
  if (matchMedia('(max-width:860px)').matches) { const d = document.getElementById('lab-dettaglio'); if (d) d.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
}
function salvaPostazione() {
  const lab = labCorrente(), b = S.lab.bozza; if (!lab || !b) return;
  const pc = postazioni(lab).find(p => p.id === S.lab.pc); if (!pc) return;
  LAB_CAMPI.forEach(([k]) => { pc[k] = String(b[k] || '').trim(); });
  pc.internet = !!b.internet;
  salvaLaboratorio(lab);
  S.lab = { ...S.lab, fatto: pc.id }; render();
}
function apriDatiLab() {
  const lab = labCorrente(); if (!lab) return;
  S.lab = { ...S.lab, pc: '', datiLab: true, bozzaLab: { nome: lab.nome || '', password: lab.password || '', note: lab.note || '' }, fatto: '' }; render();
}
function salvaDatiLab() {
  const lab = labCorrente(), b = S.lab.bozzaLab; if (!lab || !b || !b.nome.trim()) return;
  lab.nome = b.nome.trim(); lab.password = b.password; lab.note = b.note.trim();
  salvaLaboratorio(lab);
  S.lab = { ...S.lab, datiLab: false, fatto: 'lab' }; render();
}
// Nuovo laboratorio: si sceglie la disposizione una volta sola (file, PC per banco a sinistra e a destra del corridoio).
// I PC si numerano fila per fila, da sinistra a destra, come nel laboratorio Skynet.
function creaLaboratorio() {
  const b = S.lab.nuovo || {}, nome = String(b.nome || '').trim(), nf = Math.min(12, Math.max(1, +b.file || 0));
  const sx = Math.min(4, Math.max(0, +b.sx || 0)), dx = Math.min(4, Math.max(0, +b.dx || 0));
  if (!nome || !(sx + dx)) return;
  const m = String(b.ip || '').trim().match(/^(\d+\.\d+\.\d+\.)(\d+)$/), base = m ? m[1] : '', primo = m ? +m[2] : 0;
  const id = 'lab-' + Date.now().toString(36);
  let n = 0;
  const pc = () => { n++; return { id: id + '-pc' + n, nome: 'PC' + n, ip: base ? base + (primo + n - 1) : '', internet: true, mac: '', inventario: '', modello: '', note: '' }; };
  const file = Array.from({ length: nf }, () => ({ sx: Array.from({ length: sx }, pc), dx: Array.from({ length: dx }, pc) }));
  const lab = { id, nome, password: '', note: '', docente: { id: id + '-docente', nome: 'PC docente', ip: '', internet: true, mac: '', inventario: '', modello: '', note: '' }, file };
  salvaLaboratorio(lab);
  S.lab = { ...S.lab, sel: id, nuovo: null, pc: '', datiLab: false }; render();
}
function eliminaLaboratorio(id) {
  const j = S.lab.dati; if (!j) return;
  j.laboratori = j.laboratori.filter(l => l.id !== id); if (!S.mock) ls.set(K.lab, j);
  S.coda = S.coda.filter(q => !(q.azione === 'laboratorio_salva' && q.laboratorio.id === id)); ls.set(K.coda, S.coda);
  accoda({ azione: 'laboratorio_elimina', id }, q => q.azione === 'laboratorio_elimina' && q.id === id);
  S.lab = { ...S.lab, sel: '', pc: '', datiLab: false }; render();
}
const pcBtnLab = p => `<button class="lab-pc${p.id === S.lab.pc ? ' on' : ''}${p.internet === false ? ' noint' : ''}" data-act="lab-pc" data-id="${esc(p.id)}" title="${esc((p.nome || '') + ' · ' + (p.ip || 'IP non indicato') + (p.note ? '\n' + p.note : ''))}">
      <b>${esc(p.nome || '—')}</b><span class="lab-ip">${esc(ottetto(p.ip))}</span>${p.internet === false ? '<span class="lab-tag">no internet</span>' : ''}${p.note ? '<i class="lab-nota" aria-label="ha una nota"></i>' : ''}</button>`;
// Una piantina più larga che alta si mostra ruotata di 90° in senso antiorario (la fila in alto va a sinistra), così la
// mappa sta in verticale e non serve scorrere di lato; i dati restano quelli salvati. Altezza minima di un PC in righe:
// sotto 2 righe le righe si allargano perché nome e IP restino leggibili.
function mappaVista(m) {
  if (!(m.col > m.righe)) return m;
  const ruota = o => ({ ...o, x: o.y, y: m.col - o.x - o.w, w: o.h, h: o.w });
  return { ...m, col: m.righe, righe: m.col, arredi: (m.arredi || []).map(ruota),
    banchi: (m.banchi || []).map(b => ({ ...ruota(b), dir: b.dir === 'v' ? 'h' : 'v', pc: b.dir === 'v' ? b.pc : (b.pc || []).slice().reverse() })) };
}
const altezzaPC = m => Math.min(...(m.banchi || []).filter(b => (b.pc || []).length).map(b => b.dir === 'v' ? b.h / b.pc.length : b.h), 9);
function mappaLibera(lab) {
  const m = mappaVista(lab.mappa), banchi = m.banchi || [];
  // larghezza minima di una cella perché ogni PC resti leggibile (sui telefoni la mappa scorre di lato)
  const cellePC = Math.min(...banchi.filter(b => (b.pc || []).length).map(b => b.dir === 'v' ? b.w : b.w / b.pc.length), 9);
  const pos = o => `grid-column:${o.x + 1}/span ${o.w};grid-row:${o.y + 1}/span ${o.h}`;
  return `<div class="lab-scorri"><div class="lab-mappa lab-libera" style="--c:${m.col};--r:${m.righe};--rh:${altezzaPC(m) < 2 ? 56 : 34}px;min-width:${Math.round(m.col * 50 / Math.max(1, cellePC))}px">
    ${(m.arredi || []).map(a => `<div class="lab-arredo" style="${pos(a)}"><span>${esc(a.nome)}</span></div>`).join('')}
    ${banchi.map(b => `<div class="lab-banco lab-b${b.dir === 'v' ? 'v' : 'h'}${b.doc ? ' lab-doc' : ''}" style="${pos(b)};--n:${(b.pc || []).length}">${(b.pc || []).map(pcBtnLab).join('')}</div>`).join('')}
  </div></div>`;
}
// «Importa»: aggiunge o aggiorna (stesso id) i laboratori di un file .json { laboratori: [...] }, poi li salva come le
// modifiche fatte nell'app. Serve per i laboratori preparati fuori dall'app: i dati non passano dal repo pubblico.
async function importaLaboratori(file) {
  let lista;
  try { const j = JSON.parse(await file.text()); lista = Array.isArray(j) ? j : Array.isArray(j.laboratori) ? j.laboratori : [j]; }
  catch (e) { S.lab = { ...S.lab, info: '', err: 'file non valido: ' + (e.message || e) }; render(); return; }
  const validi = lista.filter(l => l && l.id && String(l.nome || '').trim() && Array.isArray(l.file) && (l.mappa ? Array.isArray(l.mappa.banchi) : true));
  if (!validi.length) { S.lab = { ...S.lab, info: '', err: 'nel file non ci sono laboratori validi' }; render(); return; }
  validi.forEach(l => salvaLaboratorio(l));
  S.lab = { ...S.lab, sel: validi[0].id, pc: '', datiLab: false, nuovo: null, err: '', info: 'Importati: ' + validi.map(l => l.nome).join(', ') + (validi.length < lista.length ? ` (${lista.length - validi.length} scartati)` : '') };
  render();
}
document.addEventListener('change', e => { if (e.target.id === 'lab-file' && e.target.files && e.target.files[0]) importaLaboratori(e.target.files[0]); });
const ottetto = ip => { const m = String(ip || '').match(/\.(\d+)$/); return m ? '.' + m[1] : ip || '—'; };
function mappaLab(lab) {
  if (lab.mappa) return mappaLibera(lab);
  const pcBtn = p => `<button class="lab-pc${p.id === S.lab.pc ? ' on' : ''}${p.internet === false ? ' noint' : ''}" data-act="lab-pc" data-id="${esc(p.id)}" title="${esc((p.nome || '') + ' · ' + (p.ip || 'IP non indicato') + (p.note ? '\n' + p.note : ''))}">
      <b>${esc(p.nome || '—')}</b><span class="lab-ip">${esc(ottetto(p.ip))}</span>${p.internet === false ? '<span class="lab-tag">no internet</span>' : ''}${p.note ? '<i class="lab-nota" aria-label="ha una nota"></i>' : ''}</button>`;
  const banco = l => l && l.length ? `<div class="lab-banco" style="--n:${l.length}">${l.map(pcBtn).join('')}</div>` : '<div class="lab-vuoto"></div>';
  const d = lab.docente;
  return `<div class="lab-mappa">
    <div class="lab-fila lab-testa"><div class="lab-lato">${d ? `<div class="lab-banco lab-doc" style="--n:1">${pcBtn(d)}</div>` : ''}</div><div class="lab-corr"><span>Fronte aula</span></div><div class="lab-lato"></div></div>
    ${(lab.file || []).map((f, i) => `<div class="lab-fila"><div class="lab-lato lab-sx">${banco(f.sx)}</div><div class="lab-corr"><span>${i + 1}</span></div><div class="lab-lato lab-dx">${banco(f.dx)}</div></div>`).join('')}
    <div class="lab-fila lab-piede"><div class="lab-lato"><span class="small m60">Sinistra</span></div><div class="lab-corr"><span>Corridoio</span></div><div class="lab-lato"><span class="small m60">Destra</span></div></div>
  </div>`;
}
function renderLaboratori() {
  const L = S.lab, labs = laboratori(), lab = labCorrente(), stato = [L.carico ? 'carico…' : '', L.err].filter(Boolean).join(' · ');
  const inAttesa = lab && S.coda.some(q => q.azione === 'laboratorio_salva' && q.laboratorio.id === lab.id);
  const tabs = labs.length > 1 || L.nuovo ? `<div class="ele-tabs" role="tablist" aria-label="Laboratorio">${labs.map(l => `<button class="ele-tab${lab && l.id === lab.id && !L.nuovo ? ' on' : ''}" role="tab" data-act="lab-sel" data-id="${esc(l.id)}"><b>${esc(l.nome)}</b><span>${postazioni(l).length} postazioni</span></button>`).join('')}</div>` : '';
  const testa = `<div class="ver-h"><div><span class="kicker">Laboratori · mappa delle postazioni e IP</span>
      <h2 class="hd">${lab && !L.nuovo ? 'Laboratorio ' + esc(lab.nome) : 'Laboratori'}</h2>
      ${L.info ? `<span class="small m62">${esc(L.info)}</span>` : ''}
      ${stato || inAttesa ? `<span class="small m62">${esc([stato, inAttesa ? 'modifiche in invio al backend' : ''].filter(Boolean).join(' · '))}</span>` : ''}</div>
      <div class="lab-azioni">${lab && !L.nuovo ? `<label class="small lab-chk"><input type="checkbox" data-labopt="pdfPw"${L.pdfPw ? ' checked' : ''}> password nel PDF</label><button class="btn btn-primary" data-act="lab-pdf">Esporta PDF</button>` : ''}
      <button class="btn btn-secondary" data-act="lab-nuovo">Nuovo laboratorio</button><button class="btn btn-ghost" data-act="lab-importa" title="Aggiunge o aggiorna i laboratori da un file .json">Importa</button><input type="file" id="lab-file" accept=".json,application/json" hidden><button class="btn btn-ghost" data-act="lab-aggiorna" ${L.carico ? 'disabled' : ''}>Aggiorna</button></div></div>`;

  if (L.nuovo) {
    const b = L.nuovo, campo = (k, lab, tipo, ph, extra) => `<label class="lab-f"><span class="kicker">${lab}</span><input class="input" type="${tipo}" data-labn="${k}" value="${esc(b[k] ?? '')}" placeholder="${esc(ph)}"${extra || ''}></label>`;
    return testa + tabs + `<section class="blueprint sec lab-nuovo" aria-label="Nuovo laboratorio">${CORNERS}
      <header class="sec-h"><div><span class="kicker">Nuovo laboratorio</span><h3>Disposizione dei banchi</h3></div></header>
      <p class="small m62">La disposizione si sceglie ora e poi resta fissa; dopo modifichi nomi, IP e dati di ogni PC dalla mappa. I PC si numerano fila per fila, da sinistra a destra.</p>
      <div class="lab-griglia">${campo('nome', 'Nome', 'text', 'Es. Matrix', ' maxlength="60"')}${campo('file', 'File di banchi', 'number', '6', ' min="1" max="12"')}
      ${campo('sx', 'PC per banco a sinistra', 'number', '2', ' min="0" max="4"')}${campo('dx', 'PC per banco a destra', 'number', '2', ' min="0" max="4"')}
      ${campo('ip', 'IP del PC1 (facoltativo)', 'text', '10.1.1.161', '')}</div>
      <div class="row"><button class="btn btn-primary" data-act="lab-crea">Crea laboratorio</button><button class="btn btn-ghost" data-act="lab-annulla">Annulla</button></div></section>`;
  }
  if (!lab) return testa + `<section class="blueprint sec">${CORNERS}${empty(L.carico ? 'Carico i laboratori…' : 'Nessun laboratorio', 'I laboratori si leggono da laboratori.json nella cartella Drive “Dashboard Docente/dati”, oppure creane uno con «Nuovo laboratorio».')}</section>`;

  const tutti = postazioni(lab), alunni = tutti.length - pcDocenti(lab).length;
  const conta = l => (lab.file || []).reduce((t, f) => t + (f[l] || []).length, 0);
  let dx;
  const pc = L.pc && tutti.find(p => p.id === L.pc);
  if (pc && L.bozza) {
    const b = L.bozza;
    dx = `<header class="sec-h"><div><span class="kicker">${pcDocenti(lab).includes(pc) ? 'Postazione docente' : 'Postazione alunno'}</span><h3>${esc(pc.nome)}</h3></div><button class="btn btn-ghost" data-act="lab-chiudi" aria-label="Chiudi">✕</button></header>
      <div class="lab-form">${LAB_CAMPI.map(([k, nome, ph]) => `<label class="lab-f"><span class="kicker">${nome}</span>${k === 'note'
        ? `<textarea class="input" rows="3" data-labf="${k}" placeholder="${esc(ph)}">${esc(b[k])}</textarea>`
        : `<input class="input" data-labf="${k}" value="${esc(b[k])}" placeholder="${esc(ph)}" autocomplete="off"${k === 'ip' || k === 'mac' ? ' inputmode="text" spellcheck="false"' : ''}>`}</label>`).join('')}
      <label class="lab-chk"><input type="checkbox" data-labf="internet"${b.internet ? ' checked' : ''}> Accesso a internet</label></div>
      <div class="row"><button class="btn btn-primary" data-act="lab-salva-pc">Salva</button><button class="btn btn-ghost" data-act="lab-chiudi">Annulla</button>${L.fatto === pc.id ? '<span class="small m62">Salvato.</span>' : ''}</div>`;
  } else if (L.datiLab && L.bozzaLab) {
    const b = L.bozzaLab;
    dx = `<header class="sec-h"><div><span class="kicker">Dati del laboratorio</span><h3>Modifica</h3></div><button class="btn btn-ghost" data-act="lab-chiudi" aria-label="Chiudi">✕</button></header>
      <div class="lab-form"><label class="lab-f"><span class="kicker">Nome</span><input class="input" data-lablab="nome" value="${esc(b.nome)}" maxlength="60"></label>
      <label class="lab-f"><span class="kicker">Password amministratore</span><input class="input" data-lablab="password" value="${esc(b.password)}" autocomplete="off" spellcheck="false"></label>
      <label class="lab-f"><span class="kicker">Note</span><textarea class="input" rows="3" data-lablab="note" placeholder="Es. rete, stampante, credenziali del dominio…">${esc(b.note)}</textarea></label></div>
      <div class="row"><button class="btn btn-primary" data-act="lab-salva-lab">Salva</button><button class="btn btn-ghost" data-act="lab-chiudi">Annulla</button></div>
      <div class="row lab-pericolo"><button class="btn btn-ghost ele-del" data-act="lab-elimina" data-id="${esc(lab.id)}">Elimina il laboratorio</button></div>`;
  } else {
    const noint = tutti.filter(p => p.internet === false), note = tutti.filter(p => p.note);
    dx = `<header class="sec-h"><div><span class="kicker">Laboratorio</span><h3>${esc(lab.nome)}</h3></div><button class="btn btn-secondary" data-act="lab-dati">Modifica</button></header>
      <dl class="lab-dl">
        <dt>PC docente</dt><dd>${esc(ipDocenti(lab))}</dd>
        <dt>PC alunni</dt><dd>${lab.mappa ? alunni : `${alunni} · ${conta('sx')} a sinistra, ${conta('dx')} a destra, ${(lab.file || []).length} file`}</dd>
        <dt>Password amministratore</dt><dd>${lab.password ? `<span class="lab-pw">${L.mostraPw ? esc(lab.password) : '••••••••'}</span> <button class="btn btn-ghost" data-act="lab-pw">${L.mostraPw ? 'Nascondi' : 'Mostra'}</button> <button class="btn btn-ghost" data-act="lab-pw-copia">${S.copied === 'lab-pw' ? 'Copiata' : 'Copia'}</button>` : '<span class="m60">non indicata</span>'}</dd>
        ${noint.length ? `<dt>Senza internet</dt><dd>${noint.map(p => esc(p.nome)).join(', ')}</dd>` : ''}
        ${lab.note ? `<dt>Note</dt><dd>${esc(lab.note)}</dd>` : ''}
      </dl>
      ${note.length ? `<span class="kicker">Note sulle postazioni</span><ul class="plain lab-note">${note.map(p => `<li><button class="lab-link" data-act="lab-pc" data-id="${esc(p.id)}"><b>${esc(p.nome)}</b></button> ${esc(p.note)}</li>`).join('')}</ul>` : ''}
      <p class="small m62">Tocca una postazione nella mappa per modificarne IP e dati. La disposizione dei banchi resta quella del laboratorio.</p>
      ${lab.aggiornato ? `<p class="small m60">Ultima modifica: ${esc(dataOra(lab.aggiornato))}</p>` : ''}`;
  }
  return testa + tabs + `<div class="lab">
    <section class="blueprint sec" aria-label="Mappa delle postazioni">${CORNERS}<header class="sec-h"><div><span class="kicker">Mappa · ${tutti.length} postazioni</span><h3>Disposizione dei banchi</h3></div></header>${mappaLab(lab)}</section>
    <section class="blueprint sec" id="lab-dettaglio" aria-label="Dettaglio">${CORNERS}${dx}</section></div>`;
}
// «Esporta PDF»: A4 verticale con la mappa come nel laboratorio (fronte in alto, corridoio centrale, file numerate),
// IP di ogni postazione, PC senza internet e note; creato nel browser senza librerie, come gli elenchi.
const HELV = { ' ': .278, '.': .278, ',': .278, ':': .278, '-': .333, '(': .333, ')': .333, '/': .278, 'I': .278, 'i': .222, 'l': .222, 'j': .222, 'f': .278, 't': .278, 'r': .333, 'm': .833, 'w': .722, 'M': .833, 'W': .944 };
const larghezza = (t, sz, bold) => [...String(t)].reduce((s, c) => s + (HELV[c] ?? (/[0-9]/.test(c) ? .556 : /[A-Z]/.test(c) ? .667 : .52)), 0) * sz * (bold ? 1.05 : 1);
function pdfLaboratorio(lab, conPassword) {
  const W = 595.28, H = 841.89, M = 40, ops = [];
  const testo = (t, x, y, f, sz, col, allinea) => { const w = larghezza(t, sz, f === 'F2'); const xx = allinea === 'c' ? x - w / 2 : allinea === 'r' ? x - w : x; ops.push(`BT /${f} ${sz} Tf ${col || '0 0 0'} rg ${xx.toFixed(2)} ${y.toFixed(2)} Td ${pdfTesto(t)} Tj ET`); };
  const rett = (x, y, w, h, bordo, fondo, sp) => ops.push(`${fondo ? fondo + ' rg ' : ''}${bordo || '0 0 0'} RG ${sp || 1} w ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ${fondo ? 'B' : 'S'}`);
  const linea = (x1, y1, x2, y2, col, sp, tratt) => ops.push(`${col} RG ${sp} w ${tratt ? '[3 3] 0 d ' : ''}${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S${tratt ? ' [] 0 d' : ''}`);
  const tagliato = (t, max, sz) => { t = String(t || ''); while (t.length > 1 && larghezza(t, sz) > max) t = t.slice(0, -2) + '…'; return t; };
  let y = H - M;
  testo('IIS “F. Ciusa” · Nuoro · Laboratorio di Informatica', M, y, 'F1', 9.5, '0.4 0.4 0.4'); y -= 26;
  testo('Laboratorio ' + lab.nome, M, y, 'F2', 22); 
  const tutti = postazioni(lab), alunni = tutti.length - pcDocenti(lab).length;
  const riepilogo = alunni + ' PC alunni · ' + (pcDocenti(lab).length > 1 ? 'docenti ' : 'PC docente ') + ipDocenti(lab);
  if (larghezza('Laboratorio ' + lab.nome, 22, true) + larghezza(riepilogo, 10.5) + 16 < W - 2 * M) { testo(riepilogo, W - M, y + 2, 'F1', 10.5, '0.3 0.3 0.3', 'r'); y -= 16; }
  else { y -= 16; testo(riepilogo, M, y, 'F1', 10.5, '0.3 0.3 0.3'); y -= 14; }
  if (conPassword && lab.password) { testo('Password amministratore di tutte le macchine: ', M, y, 'F1', 10.5, '0.25 0.25 0.25'); testo(lab.password, M + larghezza('Password amministratore di tutte le macchine: ', 10.5) + 6, y, 'F2', 10.5); y -= 14; }
  if (lab.note) { testo(tagliato(lab.note, W - 2 * M, 9.5), M, y, 'F1', 9.5, '0.3 0.3 0.3'); y -= 13; }
  linea(M, y, W - M, y, '0.75 0.75 0.75', 0.6); y -= 14;

  const posto = (p, x, yy, w, h) => {
    const noint = p.internet === false;
    if (noint) ops.push(`0.98 0.92 0.9 rg ${(x + 1).toFixed(2)} ${(yy + 1).toFixed(2)} ${(w - 2).toFixed(2)} ${(h - 2).toFixed(2)} re f`);
    testo(tagliato(p.nome || '—', w - 10, 10), x + 6, yy + h - 14, 'F2', 10, '0.2 0.2 0.2');
    const ott = ottetto(p.ip), sz = Math.min(24, h * 0.32, (w - 6) / Math.max(1, larghezza(ott, 1, true)));
    testo(ott, x + w / 2, yy + h / 2 - sz * 0.3, 'F2', sz, '0 0 0', 'c');
    testo(tagliato(p.ip || 'IP non indicato', w - 8, 8), x + w / 2, yy + 8 + (noint ? 10 : 0), 'F1', 8, '0.35 0.35 0.35', 'c');
    if (noint) testo('NO INTERNET', x + w / 2, yy + 6, 'F2', 7, '0.75 0.15 0.1', 'c');
  };
  if (lab.mappa) { // mappa libera: la griglia del laboratorio scalata sulla pagina, come nella piantina
    const m = mappaVista(lab.mappa), cw = (W - 2 * M) / m.col, rh = Math.min(altezzaPC(m) < 2 ? 60 : 30, (y - 150) / m.righe), g = 2.5, y0 = y;
    rett(M - 6, y0 - m.righe * rh - 6, W - 2 * M + 12, m.righe * rh + 12, '0.55 0.55 0.55', null, 0.8);
    (m.arredi || []).forEach(a => {
      const x = M + a.x * cw + g, yy = y0 - (a.y + a.h) * rh + g, w = a.w * cw - 2 * g, h = a.h * rh - 2 * g;
      ops.push(`0.6 0.6 0.6 RG 0.8 w [3 3] 0 d ${x.toFixed(2)} ${yy.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S [] 0 d`);
      const parole = a.nome.toUpperCase().split(/\s+/); // una parola per riga: le porte sono strette
      parole.forEach((t, i) => testo(tagliato(t, w - 4, 7), x + w / 2, yy + h / 2 + (parole.length - 1) * 4.5 - i * 9 - 2.5, 'F2', 7, '0.45 0.45 0.45', 'c'));
    });
    (m.banchi || []).forEach(b => {
      const l = b.pc || [], x = M + b.x * cw + g, yy = y0 - (b.y + b.h) * rh + g, w = b.w * cw - 2 * g, h = b.h * rh - 2 * g;
      rett(x, yy, w, h, b.doc ? '0.1 0.3 0.6' : '0.15 0.15 0.15', b.doc ? '0.93 0.96 1' : null, b.doc ? 1.4 : 1.2);
      l.forEach((p, i) => {
        if (b.dir === 'v') { const ph = h / l.length, py = yy + h - (i + 1) * ph; if (i) linea(x + 4, py + ph, x + w - 4, py + ph, '0.4 0.4 0.4', 0.8); posto(p, x, py, w, ph); }
        else { const pw = w / l.length; if (i) linea(x + i * pw, yy + 4, x + i * pw, yy + h - 4, '0.4 0.4 0.4', 0.8); posto(p, x + i * pw, yy, pw, h); }
      });
    });
    y = y0 - m.righe * rh - 26;
    return pdfChiudi(lab, ops, tutti, y, testo, linea, tagliato, W, H, M);
  }
  // geometria: due lati e il corridoio; altezza delle file adattata a quante ce ne sono
  const file = lab.file || [], nf = file.length, corr = 52, lato = (W - 2 * M - corr) / 2, xs = M, xd = M + lato + corr, xc = M + lato + corr / 2;
  const maxPC = Math.max(1, ...file.map(f => Math.max((f.sx || []).length, (f.dx || []).length)));
  const piede = 120, hTesta = 58, gap = 14, hFila = Math.min(92, (y - piede - hTesta - 20 - gap * nf) / Math.max(1, nf));
  const banco = (l, x, yy, h) => { // i banchi più corti stanno contro il corridoio
    if (!l || !l.length) return;
    const w = lato * l.length / maxPC, xx = x === xd ? x : x + lato - w, pw = w / l.length;
    rett(xx, yy, w, h, '0.15 0.15 0.15', null, 1.2);
    l.forEach((p, i) => { if (i) linea(xx + i * pw, yy + 4, xx + i * pw, yy + h - 4, '0.4 0.4 0.4', 0.8); posto(p, xx + i * pw, yy, pw, h); });
  };
  // testa: postazione docente in alto a sinistra, fronte aula
  testo('FRONTE AULA', xc, y - 10, 'F2', 8, '0.45 0.45 0.45', 'c');
  if (lab.docente) { const w = lato / maxPC * 1.2; rett(xs, y - hTesta + 6, Math.min(lato, w), hTesta - 6, '0.1 0.3 0.6', '0.93 0.96 1', 1.4); posto(lab.docente, xs, y - hTesta + 6, Math.min(lato, w), hTesta - 6); testo('POSTAZIONE DOCENTE', xs + Math.min(lato, w) + 8, y - hTesta / 2, 'F2', 8, '0.1 0.3 0.6'); }
  y -= hTesta + 14;
  const yTop = y;
  file.forEach((f, i) => {
    const yy = y - hFila;
    banco(f.sx, xs, yy, hFila); banco(f.dx, xd, yy, hFila);
    testo('Fila ' + (i + 1), xc, yy + hFila / 2 - 3, 'F1', 8.5, '0.45 0.45 0.45', 'c');
    y = yy - gap;
  });
  linea(xc - corr / 2 + 6, yTop + 4, xc - corr / 2 + 6, y + gap - 2, '0.7 0.7 0.7', 0.6, true);
  linea(xc + corr / 2 - 6, yTop + 4, xc + corr / 2 - 6, y + gap - 2, '0.7 0.7 0.7', 0.6, true);
  testo('CORRIDOIO', xc, y - 2, 'F2', 8, '0.45 0.45 0.45', 'c');
  testo('Sinistra · ' + file.reduce((t, f) => t + (f.sx || []).length, 0) + ' PC', xs, y - 2, 'F1', 8.5, '0.45 0.45 0.45');
  testo('Destra · ' + file.reduce((t, f) => t + (f.dx || []).length, 0) + ' PC', W - M, y - 2, 'F1', 8.5, '0.45 0.45 0.45', 'r');
  y -= 22;
  return pdfChiudi(lab, ops, tutti, y, testo, linea, tagliato, W, H, M);
}
// Note sulle postazioni (quante ne entrano), piè di pagina e file PDF: uguali per le due disposizioni.
function pdfChiudi(lab, ops, tutti, y, testo, linea, tagliato, W, H, M) {
  // note sulle postazioni (quante ne entrano)
  const note = tutti.filter(p => p.note || p.mac || p.inventario || p.modello);
  if (note.length) {
    linea(M, y, W - M, y, '0.75 0.75 0.75', 0.6); y -= 14;
    testo('Note sulle postazioni', M, y, 'F2', 10); y -= 13;
    for (const p of note) {
      if (y < 48) { testo('… altre note nell\'app Progetto Docente', M, y, 'F1', 8.5, '0.45 0.45 0.45'); break; }
      const det = [p.note, p.modello, p.mac && 'MAC ' + p.mac, p.inventario && 'inv. ' + p.inventario].filter(Boolean).join(' · ');
      testo(p.nome + (p.ip ? ' (' + p.ip + ')' : ''), M, y, 'F2', 8.5); testo(tagliato(det, W - 2 * M - 120, 8.5), M + 120, y, 'F1', 8.5, '0.2 0.2 0.2'); y -= 11.5;
    }
  }
  ops.push(`BT /F1 8 Tf 0.5 0.5 0.5 rg ${M} 24 Td ${pdfTesto('Esportato dall\'app Progetto Docente il ' + dataOra(new Date().toISOString()) + (lab.aggiornato ? ' · dati aggiornati al ' + dataOra(lab.aggiornato) : ''))} Tj ET`);
  const obj = [], st = ops.join('\n');
  obj[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  obj[2] = '<< /Type /Pages /Kids [5 0 R] /Count 1 >>';
  obj[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  obj[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  obj[5] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents 6 0 R >>`;
  obj[6] = `<< /Length ${st.length} >>\nstream\n${st}\nendstream`;
  let out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'; const off = [];
  for (let i = 1; i < obj.length; i++) { off[i] = out.length; out += `${i} 0 obj\n${obj[i]}\nendobj\n`; }
  const xref = out.length;
  out += `xref\n0 ${obj.length}\n0000000000 65535 f \n` + off.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('');
  out += `trailer\n<< /Size ${obj.length} /Root 1 0 R /Info << /Title ${pdfTesto('Laboratorio ' + lab.nome)} /Author ${pdfTesto('Prof. Diego Caprini')} >> >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([Uint8Array.from(out, ch => ch.charCodeAt(0))], { type: 'application/pdf' });
}

/* ---------- firme: modifica, copia, invio al backend ---------- */
// Una firma può arrivare come testo (firme.json delle skill) o come oggetto generato dal backend.
const firmaRec = v => typeof v === 'string' ? { testo: v } : (v && typeof v === 'object' ? v : {});
function copiaFirma(el) {
  const key = el.dataset.key, ta = document.getElementById('fx-' + key), testo = (ta ? ta.value : '').trim();
  if (!testo) { if (ta) ta.focus(); return; }
  COPIE['f-' + key] = testo; copia('f-' + key); // la copia negli appunti deve avvenire subito, nel gesto dell'utente
  const req = { data: el.dataset.data, ora: Number(el.dataset.ora), classe: el.dataset.cls, testo };
  const giorni = S.data.firme = S.data.firme || {}, g = giorni[req.data] = giorni[req.data] || {}, prima = firmaRec(g[String(req.ora)]);
  g[String(req.ora)] = { ...prima, classe: req.classe, testo, copiata: new Date().toISOString(),
    stato: prima.bozza ? (prima.bozza.trim() === testo ? 'confermata' : 'modificata') : 'scritta' };
  delete S.mod[key]; ls.set(K.mod, S.mod);
  if (S.mock) return;
  accoda({ azione: 'firma', ...req }, q => (q.azione || 'firma') === 'firma' && q.data === req.data && q.ora === req.ora);
}
// Coda delle operazioni da inviare al backend (copia firma, firmata, circolare nascosta): sopravvive a offline e riavvii.
/* ---------- pagina Credenziali (protetta) ---------- */
// Credenziali utili dell'istituto (posta, piattaforme, router, stampanti…), modificabili e ben leggibili una volta sbloccata.
// Si sblocca con una sequenza da disegnare su 9 punti (3×3, come su Android: almeno 4 punti, un punto saltato a metà
// strada si aggiunge da solo). La sequenza genera una chiave AES-GCM 256 (PBKDF2-SHA-256, 600.000 iterazioni, sale casuale);
// al backend arriva solo il blocco cifrato (Script Properties CRED_*, ?credenziali=1, azione credenziali_salva), uguale su
// tutti i dispositivi. La sequenza non si salva da nessuna parte: se si dimentica, le credenziali non si recuperano.
// Dopo 5 sequenze sbagliate di fila bisogna aspettare 30 secondi.
// Si richiude da sola dopo 5 minuti senza tocchi, quando l'app resta in secondo piano più di 2 minuti o si cambia pagina.
const CRED_ITER = 600000, CRED_BLOCCO_MS = 5 * 60e3, CRED_SFONDO_MS = 2 * 60e3, CRED_MOCK = 'pd_credenziali_mock';
const CRED_CAMPI = [['titolo', 'Servizio / sistema', 'Es. Posta istituzionale, Argo, router Skynet'], ['categoria', 'Categoria', 'Es. Posta, Segreteria, Rete'],
  ['utente', 'Utente / email', ''], ['password', 'Password', ''], ['url', 'Indirizzo (facoltativo)', 'https://…'], ['note', 'Note', 'Es. a chi è intestata, PIN, domanda di sicurezza…']];
const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u)));
const deb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function credChiave(pw, sale, iter) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sale, iterations: iter }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function credCifra(c, voci) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, c.key, new TextEncoder().encode(JSON.stringify({ voci })));
  return { v: 1, kdf: 'PBKDF2-SHA256', iter: c.iter, sale: b64(c.sale), iv: b64(iv), ct: b64(ct), aggiornato: new Date().toISOString() };
}
async function credDecifra(key, blob) {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deb64(blob.iv) }, key, deb64(blob.ct));
  const j = JSON.parse(new TextDecoder().decode(pt));
  return Array.isArray(j.voci) ? j.voci : [];
}
const credInCoda = () => { const q = S.coda.filter(x => x.azione === 'credenziali_salva').pop(); return q ? q.cassaforte : null; };
async function caricaCredenziali() {
  const C = S.cred; if (C.carico || !collegato()) return;
  if (S.mock) { S.cred = { ...C, blob: ls.json(CRED_MOCK, null), letto: true }; render(); return; }
  S.cred = { ...C, carico: true, err: '' }; render();
  try {
    const r = await fetch(urlDati(false) + '&credenziali=1', { cache: 'no-store', credentials: 'omit', redirect: 'follow' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    if (!('cassaforte' in j)) throw new Error(j.meta ? 'il backend non gestisce ancora le credenziali: incolla il nuovo Code.gs e pubblica una nuova versione del deployment' : j.errore || 'risposta non valida');
    const blob = credInCoda() || j.cassaforte; // un salvataggio ancora in coda è più recente di quello del backend
    let { key, voci } = S.cred;
    if (key && blob && (!S.cred.blob || blob.ct !== S.cred.blob.ct)) { // modificate da un altro dispositivo mentre questa era aperta
      try { voci = await credDecifra(key, blob); } catch (e) { key = null; voci = null; S.cred.fase = ''; } // sequenza cambiata altrove: si richiude
    }
    S.cred = { ...S.cred, blob, key, voci, carico: false, letto: true, err: '' };
    if (blob) ls.set(K.cred, blob); else ls.del(K.cred);
  } catch (e) { S.cred = { ...S.cred, carico: false, letto: !!S.cred.blob, err: e.message || String(e) }; }
  render();
}
const PAT_C = n => [50 + (n % 3) * 100, 50 + Math.floor(n / 3) * 100]; // centri dei 9 punti nel viewBox 300×300
const patSegreto = seq => 'sequenza:' + seq.join('-');
const credFase = () => S.cred.fase || (S.cred.key ? '' : S.cred.blob ? 'sblocca' : 'nuova1');
async function provaSequenza(seq) { // true se la sequenza apre il blocco attuale
  try { await credDecifra(await credChiave(patSegreto(seq), deb64(S.cred.blob.sale), S.cred.blob.iter || CRED_ITER), S.cred.blob); return true; } catch (e) { return false; }
}
function sbagliata(msg) {
  const errori = (S.cred.errori || 0) + 1, attesa = errori % 5 === 0 ? Date.now() + 30e3 : 0;
  S.cred = { ...S.cred, errori, attesaFino: attesa || S.cred.attesaFino, errPat: attesa ? 'Troppe sequenze sbagliate: riprova tra 30 secondi.' : msg, lavoro: '' };
  if (attesa) setTimeout(() => { if (S.cred.attesaFino <= Date.now()) { S.cred.errPat = ''; render(); } }, 30e3 + 50);
}
async function nuovaChiave(seq) {
  const sale = crypto.getRandomValues(new Uint8Array(16)), key = await credChiave(patSegreto(seq), sale, CRED_ITER);
  return { key, sale, iter: CRED_ITER };
}
// Chiamata alla fine di ogni disegno, secondo la fase: sblocco, creazione (due volte) o cambio (attuale, nuova, conferma).
async function sequenzaDisegnata(seq) {
  const C = S.cred, fase = credFase(); if (C.lavoro || !fase) return;
  if (C.attesaFino > Date.now()) { render(); return; }
  if (seq.length < 4) { S.cred = { ...C, errPat: 'Unisci almeno 4 punti.' }; render(); return; }
  S.cred = { ...C, errPat: '', msg: '' };
  if (fase === 'sblocca') {
    if (!C.blob) return;
    S.cred.lavoro = 'Sblocco…'; render();
    try {
      const key = await credChiave(patSegreto(seq), deb64(C.blob.sale), C.blob.iter || CRED_ITER), voci = await credDecifra(key, C.blob);
      S.cred = { ...S.cred, key, iter: C.blob.iter || CRED_ITER, sale: deb64(C.blob.sale), voci, fase: '', lavoro: '', errori: 0, tocco: Date.now() };
    } catch (e) { sbagliata('Sequenza sbagliata.'); }
  } else if (fase === 'nuova1' || fase === 'cambio-nuova1') {
    S.cred = { ...S.cred, tmp: seq, fase: fase === 'nuova1' ? 'nuova2' : 'cambio-nuova2', msg: 'Ridisegna la stessa sequenza per confermare.' };
  } else if (fase === 'nuova2' || fase === 'cambio-nuova2') {
    if (seq.join() !== (C.tmp || []).join()) { S.cred = { ...S.cred, tmp: null, fase: fase === 'nuova2' ? 'nuova1' : 'cambio-nuova1', errPat: 'Le due sequenze non coincidono: ricomincia.' }; render(); return; }
    S.cred.lavoro = 'Salvo…'; render();
    S.cred = { ...S.cred, ...(await nuovaChiave(seq)), voci: S.cred.voci || [], tmp: null, fase: '', lavoro: '', fatto: fase === 'nuova2' ? '' : 'pw', tocco: Date.now() };
    await salvaCassaforte(); return;
  } else if (fase === 'cambio-vecchia') {
    S.cred.lavoro = 'Controllo…'; render();
    if (await provaSequenza(seq)) S.cred = { ...S.cred, fase: 'cambio-nuova1', lavoro: '', errori: 0, msg: 'Ora disegna la nuova sequenza.' };
    else sbagliata('Non è la sequenza attuale.');
  }
  render();
}
async function salvaCassaforte() {
  const C = S.cred; if (!C.key) return;
  const blob = await credCifra(C, C.voci || []);
  S.cred = { ...S.cred, blob };
  if (S.mock) ls.set(CRED_MOCK, blob); else ls.set(K.cred, blob);
  accoda({ azione: 'credenziali_salva', cassaforte: blob }, q => q.azione === 'credenziali_salva');
  render();
}
function bloccaCredenziali() {
  if (!S.cred.key && !S.cred.bozza && !String(S.cred.fase || '').startsWith('cambio')) return false;
  S.cred = { ...S.cred, key: null, sale: null, voci: null, bozza: null, apri: '', fase: '', tmp: null, msg: '', errPat: '', cerca: '' };
  return true;
}
// Tastierino a 9 punti: si disegna trascinando (dito, penna o mouse); le linee si aggiornano senza ridisegnare la pagina.
const PAT = { attivo: false, seq: [], el: null };
function padSequenza() {
  const C = S.cred, ferma = C.attesaFino > Date.now() || !!C.lavoro;
  return `<div class="pat${ferma ? ' ferma' : ''}${C.errPat ? ' errore' : ''}" id="pat" role="application" aria-label="Disegna la sequenza unendo i punti">
    <svg viewBox="0 0 300 300"><polyline class="pat-linea" points=""/><line class="pat-coda" x1="0" y1="0" x2="0" y2="0" style="display:none"/>
    ${Array.from({ length: 9 }, (_, n) => { const [x, y] = PAT_C(n); return `<circle class="pat-alone" data-n="${n}" cx="${x}" cy="${y}" r="26"/><circle class="pat-p" data-n="${n}" cx="${x}" cy="${y}" r="9"/>`; }).join('')}</svg></div>`;
}
function patPunto(svg, e) {
  const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) * 300 / r.width, y = (e.clientY - r.top) * 300 / r.height;
  return { x, y, n: [...Array(9).keys()].find(n => { const [cx, cy] = PAT_C(n); return Math.hypot(cx - x, cy - y) < 36; }) };
}
function patAggiungi(n) {
  if (n === undefined || PAT.seq.includes(n)) return;
  const u = PAT.seq[PAT.seq.length - 1];
  if (u !== undefined) { // punto a metà strada (es. 0→2 passa per 1): si aggiunge da solo, come su Android
    const [ax, ay] = PAT_C(u), [bx, by] = PAT_C(n), m = [...Array(9).keys()].find(k => { const [cx, cy] = PAT_C(k); return cx === (ax + bx) / 2 && cy === (ay + by) / 2; });
    if (m !== undefined && !PAT.seq.includes(m)) PAT.seq.push(m);
  }
  PAT.seq.push(n);
  if (navigator.vibrate) navigator.vibrate(8);
}
function patDisegna(p) {
  const svg = PAT.el; if (!svg) return;
  svg.querySelector('.pat-linea').setAttribute('points', PAT.seq.map(n => PAT_C(n).join(',')).join(' '));
  svg.querySelectorAll('[data-n]').forEach(c => c.classList.toggle('on', PAT.seq.includes(+c.dataset.n)));
  const coda = svg.querySelector('.pat-coda'), u = PAT.seq[PAT.seq.length - 1];
  if (p && u !== undefined) { const [x, y] = PAT_C(u); coda.setAttribute('x1', x); coda.setAttribute('y1', y); coda.setAttribute('x2', p.x); coda.setAttribute('y2', p.y); coda.style.display = ''; }
  else coda.style.display = 'none';
}
document.addEventListener('pointerdown', e => {
  const pad = e.target.closest && e.target.closest('#pat'); if (!pad || pad.classList.contains('ferma')) return;
  e.preventDefault();
  const svg = pad.querySelector('svg'); PAT.attivo = true; PAT.seq = []; PAT.el = svg;
  pad.classList.remove('errore'); try { svg.setPointerCapture(e.pointerId); } catch (x) {}
  const p = patPunto(svg, e); patAggiungi(p.n); patDisegna(p);
});
document.addEventListener('pointermove', e => {
  if (!PAT.attivo) return; e.preventDefault();
  const p = patPunto(PAT.el, e); patAggiungi(p.n); patDisegna(p);
}, { passive: false });
['pointerup', 'pointercancel'].forEach(ev => document.addEventListener(ev, () => {
  if (!PAT.attivo) return;
  PAT.attivo = false; patDisegna(null);
  const seq = PAT.seq.slice(); PAT.seq = [];
  if (seq.length) setTimeout(() => sequenzaDisegnata(seq), 120); // un attimo per vedere la sequenza completa
}));
function apriVoceCred(id) {
  const v = id === 'nuova' ? {} : (S.cred.voci || []).find(x => x.id === id); if (!v) return;
  S.cred = { ...S.cred, apri: id, bozza: Object.fromEntries(CRED_CAMPI.map(([k]) => [k, v[k] || ''])), fatto: '', cambio: null };
  render();
  const el = document.getElementById('cred-f-titolo'); if (el) { el.focus(); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
}
function salvaVoceCred() {
  const C = S.cred, b = C.bozza; if (!C.key || !b) return;
  if (!String(b.titolo || '').trim()) { const el = document.getElementById('cred-f-titolo'); if (el) el.focus(); return; }
  const voce = { id: C.apri === 'nuova' ? 'c-' + Date.now().toString(36) : C.apri, aggiornato: new Date().toISOString() };
  CRED_CAMPI.forEach(([k]) => { voce[k] = k === 'password' ? String(b[k] || '') : String(b[k] || '').trim(); });
  const voci = (C.voci || []).filter(v => v.id !== voce.id).concat([voce]);
  S.cred = { ...C, voci, apri: '', bozza: null, fatto: voce.id };
  salvaCassaforte();
}
function eliminaVoceCred(id) {
  S.cred = { ...S.cred, voci: (S.cred.voci || []).filter(v => v.id !== id), apri: '', bozza: null };
  salvaCassaforte();
}
function copiaCred(testo, chiave) {
  navigator.clipboard.writeText(testo).then(() => { S.copied = chiave; render(); setTimeout(() => { if (S.copied === chiave) { S.copied = null; render(); } }, 2000); }).catch(() => {});
}
const urlSicuro = u => /^https?:\/\//i.test(u) ? u : /^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(u) ? 'https://' + u : '';
function renderCredenziali() {
  const C = S.cred, inAttesa = S.coda.some(q => q.azione === 'credenziali_salva');
  const stato = [C.carico ? 'carico…' : '', C.err, inAttesa ? 'modifiche in invio al backend' : ''].filter(Boolean).join(' · ');
  const lucchetto = '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10.5" width="16" height="10.5" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/><circle cx="12" cy="15.5" r="1.3"/></svg>';
  const fase = credFase(), testoFase = f => ({ sblocca: 'Disegna la sequenza', nuova1: 'Crea la sequenza di sblocco', nuova2: 'Conferma la sequenza', 'cambio-vecchia': 'Disegna la sequenza attuale', 'cambio-nuova1': 'Disegna la nuova sequenza', 'cambio-nuova2': 'Conferma la nuova sequenza' }[f] || '');
  const avviso = () => C.attesaFino > Date.now() ? 'Troppe sequenze sbagliate: riprova tra 30 secondi.' : C.errPat;
  const pad = () => `${padSequenza()}<p class="pat-stato${avviso() ? ' errore' : ''}" role="status">${esc(C.lavoro || avviso() || C.msg || (fase === 'nuova1' || fase === 'cambio-nuova1' ? 'Unisci almeno 4 punti senza staccare il dito.' : ''))}</p>`;
  if (!C.key) {
    const nuova = C.letto && !C.blob && !C.err;
    const corpo = !C.letto ? empty(C.carico ? 'Carico la sezione…' : 'Sezione non raggiungibile', C.err || 'Serve la connessione al backend.')
      : (nuova || fase === 'nuova2') ? `<p class="small m70">Prima apertura: scegli la sequenza che proteggerà questa sezione, come lo sblocco di un telefono Android. Le credenziali vengono cifrate su questo dispositivo con la sequenza e al backend arriva solo il blocco cifrato.</p>
        <p class="small cred-avviso"><b>Non è recuperabile:</b> se dimentichi la sequenza, le credenziali salvate non si possono più leggere, né qui né dal backend.</p>${pad()}`
      : `${pad()}<p class="small m60">Si richiude da sola dopo 5 minuti senza attività, quando l'app resta in secondo piano o quando cambi pagina.</p>`;
    return `<div class="ver-h"><div><span class="kicker">Credenziali dell'istituto · sezione protetta</span><h2 class="hd">Credenziali</h2>${stato ? `<span class="small m62">${esc(stato)}</span>` : ''}</div></div>
      <section class="blueprint sec cred-porta" aria-label="Sblocca la sezione">${CORNERS}<div class="cred-lucchetto">${lucchetto}</div>
        <header class="sec-h"><div><span class="kicker">Accesso protetto</span><h3>${esc(C.letto ? testoFase(fase) : 'Credenziali')}</h3></div></header>
        <div class="lab-form">${corpo}</div></section>`;
  }
  const q = (C.cerca || '').trim().toLowerCase(), voci = (C.voci || []).slice().sort((a, b) => (a.categoria || '~').localeCompare(b.categoria || '~', 'it') || a.titolo.localeCompare(b.titolo, 'it'));
  const vis = q ? voci.filter(v => CRED_CAMPI.some(([k]) => k !== 'password' && String(v[k] || '').toLowerCase().includes(q))) : voci;
  const categorie = [...new Set(voci.map(v => v.categoria).filter(Boolean))];
  const form = id => { const b = C.bozza; return `<article class="blueprint sec cred-card cred-edit" aria-label="${id === 'nuova' ? 'Nuova credenziale' : 'Modifica credenziale'}">${CORNERS}
      <header class="sec-h"><div><span class="kicker">${id === 'nuova' ? 'Nuova credenziale' : 'Modifica'}</span><h3>${esc(b.titolo || 'Senza titolo')}</h3></div><button class="btn btn-ghost" data-act="cred-annulla" aria-label="Chiudi">✕</button></header>
      <div class="lab-form">${CRED_CAMPI.map(([k, nome, ph]) => `<label class="lab-f"><span class="kicker">${nome}</span>${k === 'note'
        ? `<textarea class="input" rows="3" id="cred-f-${k}" placeholder="${esc(ph)}">${esc(b[k])}</textarea>`
        : `<input class="input${k === 'password' || k === 'utente' ? ' cred-mono' : ''}" id="cred-f-${k}" value="${esc(b[k])}" placeholder="${esc(ph)}" autocomplete="off" autocapitalize="off" spellcheck="false"${k === 'categoria' ? ' list="cred-cat"' : ''}${k === 'url' ? ' inputmode="url"' : ''}>`}</label>`).join('')}
      <datalist id="cred-cat">${categorie.map(c => `<option value="${esc(c)}">`).join('')}</datalist></div>
      <div class="row"><button class="btn btn-primary" data-act="cred-salva">Salva</button><button class="btn btn-ghost" data-act="cred-annulla">Annulla</button></div>
      ${id !== 'nuova' ? `<div class="row lab-pericolo"><button class="btn btn-ghost ele-del" data-act="cred-elimina" data-id="${esc(id)}">Elimina la credenziale</button></div>` : ''}</article>`; };
  const riga = (v, k, nome) => v[k] ? `<dt>${nome}</dt><dd><span class="cred-val">${esc(v[k])}</span><button class="btn btn-ghost" data-act="cred-copia" data-id="${esc(v.id)}" data-campo="${k}">${S.copied === 'cred-' + k + '-' + v.id ? 'Copiato ✓' : 'Copia'}</button></dd>` : '';
  const scheda = v => C.apri === v.id ? form(v.id) : `<article class="blueprint sec cred-card${C.fatto === v.id ? ' cred-fatto' : ''}">${CORNERS}
      <header class="sec-h"><div>${v.categoria ? `<span class="kicker">${esc(v.categoria)}</span>` : ''}<h3>${esc(v.titolo)}</h3></div><button class="btn btn-secondary" data-act="cred-modifica" data-id="${esc(v.id)}">Modifica</button></header>
      <dl class="cred-dl">${riga(v, 'utente', 'Utente')}${riga(v, 'password', 'Password')}
        ${v.url ? `<dt>Indirizzo</dt><dd>${urlSicuro(v.url) ? `<a href="${esc(urlSicuro(v.url))}" target="_blank" rel="noopener noreferrer">${esc(v.url)}</a>` : esc(v.url)}</dd>` : ''}
        ${v.note ? `<dt>Note</dt><dd class="cred-note">${esc(v.note)}</dd>` : ''}</dl>
      ${v.aggiornato ? `<p class="small m60">Ultima modifica: ${esc(dataOra(v.aggiornato))}</p>` : ''}</article>`;
  const cambio = fase.startsWith('cambio') ? `<section class="blueprint sec cred-cambio cred-porta" aria-label="Cambia sequenza">${CORNERS}
      <header class="sec-h"><div><span class="kicker">Cambia la sequenza</span><h3>${esc(testoFase(fase))}</h3></div><button class="btn btn-ghost" data-act="cred-cambio-annulla" aria-label="Chiudi">✕</button></header>
      ${pad()}</section>` : '';
  return `<div class="ver-h"><div><span class="kicker">Credenziali dell'istituto · sbloccata</span><h2 class="hd">Credenziali</h2>
      <span class="small m62">${esc([voci.length + (voci.length === 1 ? ' credenziale' : ' credenziali'), C.fatto === 'pw' ? 'sequenza cambiata' : '', stato].filter(Boolean).join(' · '))}</span></div>
      <div class="lab-azioni"><button class="btn btn-primary" data-act="cred-nuova">Nuova credenziale</button><button class="btn btn-secondary" data-act="cred-cambio">Cambia sequenza</button><button class="btn btn-ghost" data-act="cred-blocca">${ICON_LUCCHETTO} Blocca</button></div></div>
    ${cambio}
    ${voci.length ? `<div class="cred-cerca"><input class="input" id="cred-cerca" type="search" placeholder="Cerca per servizio, categoria, utente, note…" value="${esc(C.cerca || '')}" autocomplete="off" aria-label="Cerca"></div>` : ''}
    ${C.apri === 'nuova' ? `<div class="cred-grid">${form('nuova')}</div>` : ''}
    ${vis.length ? `<div class="cred-grid">${vis.map(scheda).join('')}</div>`
      : `<section class="blueprint sec">${CORNERS}${empty(voci.length ? 'Nessuna credenziale trovata' : 'Nessuna credenziale salvata', voci.length ? 'Prova con un\'altra parola.' : 'Aggiungi la prima con «Nuova credenziale».')}</section>`}`;
}
function accoda(op, uguale) {
  if (S.mock) return;
  S.coda = S.coda.filter(q => !uguale(q)).concat([op]); ls.set(K.coda, S.coda);
  svuotaCoda();
}
async function svuotaCoda() {
  if (S.mock || !S.coda.length || svuotaCoda._in) return;
  svuotaCoda._in = true;
  const ep = ls.get(K.endpoint, ''), tk = ls.get(K.token, ''), invio = S.coda.slice(), resto = [];
  for (const q of invio) {
    try {
      const r = await fetch(ep, { method: 'POST', body: JSON.stringify({ azione: 'firma', ...q, token: tk }), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, credentials: 'omit', redirect: 'follow' });
      const j = await r.json();
      if (j.errore) resto.push(q);
    } catch (e) { resto.push(q); }
  }
  // durante l'invio possono arrivare nuove operazioni (es. due laboratori importati insieme): restano in coda, e una
  // fallita che nel frattempo è stata sostituita da una più recente non si rimanda
  const nuove = S.coda.filter(q => !invio.includes(q));
  S.coda = resto.filter(q => S.coda.includes(q)).concat(nuove); ls.set(K.coda, S.coda); svuotaCoda._in = false; render();
  if (nuove.length) svuotaCoda();
}
// Dopo l'orario di pronto di ogni bozza ricarica i dati a +1, +3, +6 e +10 minuti finché non arriva.
// Dalle 15:00, finché il report non è pronto (o mentre un «Riprova» è in corso), rilegge lo snapshot ogni 3 minuti:
// è solo una lettura dei dati, non chiama Claude.
function reportInArrivo() {
  if (!S.data || SIM.ora || SIM.data || Date.now() - S.lastFetch < 3 * 60e3) return false;
  const now = new Date(), today = new Date(now); today.setHours(12, 0, 0, 0);
  const r = reportStato(S.data, modello(S.data), today, now.getHours() * 60 + now.getMinutes());
  return r.inCorso || r.attesaRiprova || r.ritardo;
}
async function riprovaReport(data) {
  if (S.riprovaInvio || S.mock) return;
  S.riprovaInvio = true; S.riprovaErr = ''; render();
  try {
    const r = await fetch(ls.get(K.endpoint, ''), { method: 'POST', body: JSON.stringify({ azione: 'riprova_report', data, token: ls.get(K.token, '') }), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, credentials: 'omit', redirect: 'follow' });
    const j = await r.json(); if (!j.ok) throw new Error(j.errore || 'richiesta rifiutata');
    S.riprovaInvio = false; await carica();
  } catch (e) { S.riprovaInvio = false; S.riprovaErr = 'richiesta non inviata (' + (e.message || e) + ')'; render(); }
}
function bozzaInArrivo() {
  if (!S.data || SIM.ora || SIM.data) return false;
  const now = new Date(), today = new Date(now); today.setHours(12, 0, 0, 0);
  const testi = (S.data.firme && S.data.firme[iso(today)]) || {};
  return modello(S.data).blocks(today).some(b => !firmaRec(testi[String(b.first)]).testo && [1, 3, 6, 10].some(dm => {
    const t = new Date(today); t.setHours(0, tm(b.e) + PRONTA + dm, 0, 0);
    return now >= t && S.lastFetch < t.getTime();
  }));
}

/* ---------- documenti trascinati: invio, calendario, download ---------- */
const DOC_MAX_MB = 20;
async function inviaDocumenti(files) {
  if (!files.length) return;
  if (S.mock) { S.invioErr = 'Nel mock di sviluppo l\'invio dei documenti non è disponibile.'; render(); return; }
  const tot = files.reduce((n, f) => n + f.size, 0);
  if (tot > DOC_MAX_MB * 1048576) { S.invioErr = 'File troppo grandi: massimo ' + DOC_MAX_MB + ' MB per invio.'; render(); return; }
  const notaEl = document.getElementById('doc-nota'), nota = notaEl ? notaEl.value.trim() : '';
  S.invio = 'Invio di ' + files.length + ' file…'; S.invioErr = ''; render();
  try {
    const dati = await Promise.all(files.map(f => new Promise((ok, ko) => {
      const r = new FileReader(); r.onload = () => ok({ nome: f.name, tipo: f.type || '', dati: String(r.result).split(',')[1] || '' }); r.onerror = () => ko(r.error); r.readAsDataURL(f);
    })));
    const res = await fetch(ls.get(K.endpoint, ''), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, credentials: 'omit', redirect: 'follow',
      body: JSON.stringify({ azione: 'documenti', token: ls.get(K.token, ''), nota, files: dati }) });
    const j = await res.json();
    if (j.errore) throw new Error(j.errore);
    S.invio = null; S.attesaDocumenti = Date.now();
    await carica();
  } catch (e) { S.invio = null; S.invioErr = 'Invio non riuscito: ' + (e.message || e); render(); }
}
function salvaFile(nome, blob) {
  const u = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = u; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 30000);
}
async function scaricaDocumento(id) {
  try {
    const r = await fetch(ls.get(K.endpoint, '') + '?token=' + encodeURIComponent(ls.get(K.token, '')) + '&file=' + encodeURIComponent(id), { credentials: 'omit', redirect: 'follow' });
    const j = await r.json(); if (j.errore) throw new Error(j.errore);
    const bin = atob(j.dati), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    salvaFile(j.nome, new Blob([buf], { type: j.mime }));
    S.copied = 'dl-' + id; render();
  } catch (e) { S.invioErr = 'Download non riuscito: ' + (e.message || e); render(); }
}
/* ---------- promemoria Apple ---------- */
// Le cose da fare con scadenza delle circolari diventano promemoria di Apple. Di norma li crea il Mac una volta al giorno
// (strumenti/promemoria-mac.sh). Se dopo 26 ore sono ancora in attesa, su iPhone/iPad l'app propone di crearli con il
// Comando rapido «Promemoria circolari», che riceve una riga per promemoria: titolo|aaaa-mm-gg hh:mm (data dell'avviso).
const PM_ATTESA = 26 * 3600e3;
function promemoriaInAttesa() {
  const l = S.data && Array.isArray(S.data.promemoria_apple) ? S.data.promemoria_apple : [];
  return l.filter(p => p.id && !S.pmFatti.includes(p.id) && !S.nascoste.includes(p.id) && Date.now() - new Date(p.dal).getTime() > PM_ATTESA);
}
function linkPromemoria(l) {
  const now = new Date();
  const righe = l.map(p => {
    let q = null; // avviso: la sera prima alle 18, o la mattina stessa alle 8; senza scadenza domani alle 8
    if (/^\d{4}-\d{2}-\d{2}$/.test(p.scadenza || '')) { const g = new Date(p.scadenza + 'T08:00:00'), v = new Date(g); v.setDate(v.getDate() - 1); v.setHours(18, 0, 0, 0); q = v > now ? v : g > now ? g : null; }
    if (!q) { q = addDays(now, 1); q.setHours(8, 0, 0, 0); }
    return (p.titolo + (p.scadenza ? ' (entro ' + dmy(new Date(p.scadenza + 'T12:00:00')) + ')' : '')).replace(/[|\n\r]+/g, ' ') + '|' + iso(q) + ' ' + hm(q);
  });
  return 'shortcuts://run-shortcut?name=' + encodeURIComponent('Promemoria circolari') + '&input=text&text=' + encodeURIComponent(righe.join('\n'));
}
// Anteprima di un modulo compilato, sopra la pagina (fuori da render(), che altrimenti la ricaricherebbe a ogni minuto).
function chiudiAnteprima() { const o = document.getElementById('ant'); if (o) { if (o.dataset.url) URL.revokeObjectURL(o.dataset.url); o.remove(); } }
async function apriAnteprima(jobId, fileId) {
  chiudiAnteprima();
  const j = (S.data.documenti || []).find(x => x.id === jobId), dc = j && (j.documenti || []).find(x => x.file_id === fileId); if (!dc) return;
  const o = document.createElement('div'); o.id = 'ant'; o.className = 'ant';
  o.innerHTML = `<div class="ant-b" role="dialog" aria-label="Anteprima del modulo"><div class="ant-h"><b>Anteprima · ${esc(dc.nome)}</b><span class="row" style="gap:6px"><button class="btn btn-primary" data-act="doc-conferma" data-file="${esc(fileId)}">Conferma e scarica</button><button class="btn btn-ghost" data-act="doc-scarta" data-file="${esc(fileId)}">Scarta</button><button class="btn btn-secondary" data-act="ant-chiudi">Chiudi</button></span></div><div class="ant-c" id="ant-c"><span class="small m62">Carico l'anteprima…</span></div></div>`;
  document.body.appendChild(o);
  const corpo = h => { const c = document.getElementById('ant-c'); if (c && document.getElementById('ant') === o) c.innerHTML = h; };
  const note = j.noteProduzione ? `<pre class="ant-t">${esc(j.noteProduzione)}</pre>` : '';
  const visibile = /pdf|^image\/|^text\//i.test(dc.mime || '') || /\.(pdf|png|jpe?g|txt|csv)$/i.test(dc.nome);
  const id = dc.anteprima || (visibile ? fileId : '');
  if (!id) { corpo(`<span class="avviso">Per questo file non c'è un'anteprima da mostrare qui. Qui sotto il riepilogo di come è stato compilato; con «Scarica per controllare» lo apri senza confermarlo.</span><div class="row"><button class="btn btn-secondary" data-act="scarica" data-file="${esc(fileId)}">Scarica per controllare</button></div>${note}`); return; }
  try {
    const r = await fetch(ls.get(K.endpoint, '') + '?token=' + encodeURIComponent(ls.get(K.token, '')) + '&file=' + encodeURIComponent(id), { credentials: 'omit', redirect: 'follow' });
    const f = await r.json(); if (f.errore) throw new Error(f.errore);
    const bin = atob(f.dati), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    if (/^text\//i.test(f.mime)) corpo(`<pre class="ant-t">${esc(new TextDecoder().decode(buf))}</pre>`);
    else {
      const u = URL.createObjectURL(new Blob([buf], { type: f.mime })); o.dataset.url = u;
      corpo(/^image\//i.test(f.mime) ? `<img src="${u}" alt="Anteprima" style="max-width:100%">` : `<a class="small" href="${u}" target="_blank" rel="noopener">Apri a tutta pagina</a><iframe class="ant-f" src="${u}" title="Anteprima del modulo"></iframe>`);
    }
  } catch (e) { corpo(`<span class="avviso">Anteprima non disponibile: ${esc(e.message || e)}</span><div class="row"><button class="btn btn-secondary" data-act="scarica" data-file="${esc(fileId)}">Scarica per controllare</button></div>${note}`); }
}
function esitoModulo(fileId, esito) {
  S.docEsiti = { ...S.docEsiti, [fileId]: esito };
  accoda({ azione: 'documento_conferma', file: fileId, esito }, q => q.azione === 'documento_conferma' && q.file === fileId);
  chiudiAnteprima();
  if (esito === 'ok') scaricaDocumento(fileId); else render();
}
// Evento .ics con gli avvisi della skill: la sera prima alle 20:00 e un'ora prima (orari flottanti, CRLF).
function scaricaIcs(jobId, ci, pi) {
  const j = (S.data.documenti || []).find(x => x.id === jobId), pm = j && j.analisi.circolari[ci].promemoria[pi]; if (!pm) return;
  const d8 = s2 => s2.replace(/-/g, ''), t6 = s2 => s2.replace(':', '') + '00';
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const escI = s2 => String(s2 || '').replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dashboard Docente//IT', 'BEGIN:VEVENT', 'UID:' + jobId + '-' + ci + '-' + pi + '@dashboard-docente', 'DTSTAMP:' + stamp, 'SUMMARY:' + escI(pm.titolo)];
  const alarm = (trig, testo) => L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + escI(testo), 'TRIGGER:' + trig, 'END:VALARM');
  if (pm.inizio) {
    L.push('DTSTART:' + d8(pm.data) + 'T' + t6(pm.inizio), 'DTEND:' + d8(pm.data_fine || pm.data) + 'T' + t6(pm.fine || pm.inizio));
    const [h, m] = pm.inizio.split(':').map(Number), tot = h * 60 + m + 240;
    if (pm.luogo) L.push('LOCATION:' + escI(pm.luogo)); if (pm.descrizione) L.push('DESCRIPTION:' + escI(pm.descrizione));
    alarm('-PT' + Math.floor(tot / 60) + 'H' + (tot % 60 ? (tot % 60) + 'M' : ''), 'Domani ' + pm.inizio + ': ' + pm.titolo);
    alarm('-PT1H', pm.inizio + ': ' + pm.titolo);
  } else {
    const fine = new Date((pm.data_fine || pm.data) + 'T12:00:00'); fine.setDate(fine.getDate() + 1);
    L.push('DTSTART;VALUE=DATE:' + d8(pm.data), 'DTEND;VALUE=DATE:' + iso(fine).replace(/-/g, ''));
    if (pm.luogo) L.push('LOCATION:' + escI(pm.luogo)); if (pm.descrizione) L.push('DESCRIPTION:' + escI(pm.descrizione));
    alarm('-PT4H', 'Domani: ' + pm.titolo);
  }
  L.push('END:VEVENT', 'END:VCALENDAR');
  salvaFile((pm.titolo || 'evento').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_').slice(0, 40) + '.ics', new Blob([L.join('\r\n') + '\r\n'], { type: 'text/calendar' }));
}
// Trascinamento di file ovunque nella pagina.
['dragenter', 'dragover'].forEach(ev => addEventListener(ev, e => {
  if (!e.dataTransfer || ![...e.dataTransfer.types].includes('Files') || !S.data) return;
  e.preventDefault(); if (!S.trascina) { S.trascina = true; const z = document.getElementById('drop'); if (z) { z.classList.add('on'); z.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
}));
addEventListener('dragleave', e => { if (e.relatedTarget === null) { S.trascina = false; const z = document.getElementById('drop'); if (z) z.classList.remove('on'); } });
addEventListener('drop', e => {
  if (!e.dataTransfer || !e.dataTransfer.files.length) return;
  e.preventDefault(); S.trascina = false; inviaDocumenti([...e.dataTransfer.files]);
});
// Mentre un invio è in analisi o in compilazione, ricarica ogni 30 secondi (per 20 minuti).
function documentiInCorso() {
  const j = S.data && Array.isArray(S.data.documenti) ? S.data.documenti : [];
  return j.some(x => x.stato === 'in_coda' || x.stato === 'produzione') && Date.now() - S.lastFetch > 30e3 && Date.now() - (S.attesaDocumenti || 0) < 20 * 60e3;
}

/* ---------- azioni ---------- */
function copia(key) {
  const text = COPIE[key] || (key.startsWith('cmd-') ? CMD[key.slice(4)] : ''); if (!text) return;
  const ok = () => { S.copied = key; render(); clearTimeout(copia._t); copia._t = setTimeout(() => { S.copied = null; render(); }, 1600); };
  const fb = () => { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); ok(); };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(ok, fb); else fb();
}
function setTickets(t) { S.tickets = t; ls.set(K.ut, t); render(); }
function addTicket() {
  const tx = S.utText.trim(); if (!tx) return;
  S.utText = ''; setTickets([{ id: String(Date.now()), lab: S.utLab, text: tx, data: dmy(new Date()), stato: 'Aperta' }, ...S.tickets]);
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act, id = el.dataset.id;
  if (a === 'copy') copia(el.dataset.key);
  else if (a === 'refresh') carica(true);
  else if (a === 'pagina') vaiPagina(id || '');
  else if (a === 'menu') { S.menu = !S.menu; render(); }
  else if (a === 'credito') salvaCredito();
  else if (a === 'ver-sel') { S.verSel = id; render(); if (matchMedia('(max-width:860px)').matches) { const d = document.getElementById('ver-dettaglio'); if (d) d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }
  else if (a === 'ver-classe') { S.verClasse = id; S.verSel = ''; render(); }
  else if (a === 'ver-aggiorna') aggiornaVerifiche();
  else if (a === 'ele-classe') { S.ele = { ...S.ele, classe: id, fatto: '' }; render(); }
  else if (a === 'ele-aggiorna') caricaElenchi();
  else if (a === 'ele-registra') registraElenco();
  else if (a === 'ele-svuota') { S.ele = { ...S.ele, sel: {}, fatto: '' }; salvaSelezione(); render(); }
  else if (a === 'ele-tutti' || a === 'ele-nessuno') {
    const cl = document.querySelector('.ele-tab.on'), c = cl && cl.dataset.id; if (!c) return;
    S.ele.sel = { ...S.ele.sel, [c]: a === 'ele-tutti' ? ((S.ele.dati && S.ele.dati.classi && S.ele.dati.classi[c]) || []).slice() : [] };
    S.ele.fatto = ''; salvaSelezione(); render();
  }
  else if (a === 'ele-esporta') { const e = storicoElenchi().find(x => x.id === id); if (e) esportaElenco(e); }
  else if (a === 'ele-elimina') {
    if (el.dataset.conferma !== '1') { el.dataset.conferma = '1'; el.textContent = 'Conferma: elimina la selezione'; return; }
    eliminaElenco(id);
  }
  else if (a === 'lab-sel') { S.lab = { ...S.lab, sel: id, pc: '', datiLab: false, nuovo: null, fatto: '' }; render(); }
  else if (a === 'lab-pc') apriPostazione(id);
  else if (a === 'lab-salva-pc') salvaPostazione();
  else if (a === 'lab-chiudi') { S.lab = { ...S.lab, pc: '', datiLab: false, fatto: '' }; render(); }
  else if (a === 'lab-dati') apriDatiLab();
  else if (a === 'lab-salva-lab') salvaDatiLab();
  else if (a === 'lab-pw') { S.lab.mostraPw = !S.lab.mostraPw; render(); }
  else if (a === 'lab-pw-copia') { const l = labCorrente(); if (l && l.password) navigator.clipboard.writeText(l.password).then(() => { S.copied = 'lab-pw'; render(); setTimeout(() => { if (S.copied === 'lab-pw') { S.copied = null; render(); } }, 2000); }).catch(() => {}); }
  else if (a === 'lab-importa') { const f = document.getElementById('lab-file'); if (f) f.click(); }
  else if (a === 'lab-pdf') { const l = labCorrente(); if (l) salvaFile('Laboratorio ' + l.nome.replace(/[\\/:*?"<>|]+/g, ' ').trim() + ' - mappa postazioni.pdf', pdfLaboratorio(l, S.lab.pdfPw)); }
  else if (a === 'lab-aggiorna') caricaLaboratori();
  else if (a === 'lab-nuovo') { S.lab = { ...S.lab, nuovo: { nome: '', file: 6, sx: 2, dx: 2, ip: '' }, pc: '', datiLab: false }; render(); }
  else if (a === 'lab-annulla') { S.lab = { ...S.lab, nuovo: null }; render(); }
  else if (a === 'lab-crea') creaLaboratorio();
  else if (a === 'lab-elimina') {
    if (el.dataset.conferma !== '1') { el.dataset.conferma = '1'; el.textContent = 'Conferma: elimina il laboratorio e i suoi dati'; return; }
    eliminaLaboratorio(id);
  }
  else if (a === 'cred-blocca') { bloccaCredenziali(); render(); }
  else if (a === 'cred-nuova') apriVoceCred('nuova');
  else if (a === 'cred-modifica') apriVoceCred(id);
  else if (a === 'cred-salva') salvaVoceCred();
  else if (a === 'cred-annulla') { S.cred = { ...S.cred, apri: '', bozza: null }; render(); }
  else if (a === 'cred-elimina') {
    if (el.dataset.conferma !== '1') { el.dataset.conferma = '1'; el.textContent = 'Conferma: elimina la credenziale'; return; }
    eliminaVoceCred(id);
  }
  else if (a === 'cred-copia') { const v = (S.cred.voci || []).find(x => x.id === id), k = el.dataset.campo; if (v && v[k]) copiaCred(v[k], 'cred-' + k + '-' + id); }
  else if (a === 'cred-cambio') { S.cred = { ...S.cred, fase: 'cambio-vecchia', tmp: null, msg: '', errPat: '', fatto: '', apri: '', bozza: null }; render(); scrollTo({ top: 0, behavior: 'smooth' }); }
  else if (a === 'cred-cambio-annulla') { S.cred = { ...S.cred, fase: '', tmp: null, msg: '', errPat: '' }; render(); }
  else if (a === 'rep-riprova') riprovaReport(el.dataset.data);
  else if (a === 'ver-corretta') {
    const v = ((S.ver.dati && S.ver.dati.verifiche) || []).find(x => x.id === S.verSel) || null, sel = document.querySelector('.ver-i.on');
    const vid = v ? v.id : sel && sel.dataset.id; if (!vid) return;
    S.verCorr = { ...S.verCorr, [vid]: el.dataset.val === '1' };
    accoda({ azione: 'verifica_corretta', id: vid, valore: el.dataset.val === '1' }, q => q.azione === 'verifica_corretta' && q.id === vid);
    render();
  }
  else if (a === 'copyfirma') copiaFirma(el);
  else if (a === 'scegli') { const f = document.getElementById('doc-file'); if (f) f.click(); }
  else if (a === 'ics') scaricaIcs(el.dataset.job, Number(el.dataset.c), Number(el.dataset.p));
  else if (a === 'scarica') scaricaDocumento(el.dataset.file);
  else if (a === 'doc-anteprima') apriAnteprima(el.dataset.job, el.dataset.file);
  else if (a === 'pm-apple') setTimeout(() => { S.pmChiesto = true; render(); }, 800); // il link apre Comandi rapidi; poi si chiede conferma
  else if (a === 'pm-riprova') { S.pmChiesto = false; render(); }
  else if (a === 'pm-fatto') {
    const ids = promemoriaInAttesa().map(z => z.id);
    S.pmFatti = [...ids, ...S.pmFatti].slice(0, 300); ls.set(K.pmFatti, S.pmFatti); S.pmChiesto = false;
    accoda({ azione: 'promemoria_fatti', ids }, () => false);
    render();
  }
  else if (a === 'ant-chiudi') chiudiAnteprima();
  else if (a === 'doc-conferma') esitoModulo(el.dataset.file, 'ok');
  else if (a === 'doc-scarta') esitoModulo(el.dataset.file, 'scartato');
  else if (a === 'doc-chiudi') {
    const job = el.dataset.job, ci = Number(el.dataset.c), modo = el.dataset.modo, k = job + ':' + ci;
    S.docChiuse = [k, ...S.docChiuse.filter(z => z !== k)].slice(0, 300); ls.set(K.docChiuse, S.docChiuse);
    if (modo === 'fatta') { // via subito anche i suoi adempimenti da Scadenze (i promemoria degli appuntamenti restano)
      const pre = 'doc-' + job + '-' + (ci < 0 ? '' : ci + '-');
      S.nascoste = [...(S.data.scadenze || []).filter(z => z.id && String(z.id).indexOf(pre) === 0).map(z => z.id), ...S.nascoste].filter((z, i, v) => v.indexOf(z) === i).slice(0, 300); ls.set(K.nascoste, S.nascoste);
    }
    accoda({ azione: 'documento_chiudi', job, c: ci, modo }, q => q.azione === 'documento_chiudi' && q.job === job && q.c === ci);
    render();
  }
  else if (a === 'scaricafile') { const r = FILE_REP[el.dataset.file]; if (r) salvaFile(r.nome, blobFile(r)); }
  else if (a === 'ripristina') { const r = firmaRec(((S.data.firme || {})[el.dataset.data] || {})[el.dataset.ora]); S.mod[el.dataset.key] = r.bozza || ''; ls.set(K.mod, S.mod); render(); }
  else if (a === 'fase') { S.pin = id === modelloFase() ? null : id; render(); }
  else if (a === 'pickfase') { S.pin = id === el.dataset.auto ? null : id; render(); }
  else if (a === 'unpin') { S.pin = null; render(); }
  else if (a === 'firma') {
    const v = Number(el.dataset.val); S.done = { ...S.done, [el.dataset.key]: v }; ls.set(K.done, S.done);
    if (v) S.ultimaFirmata = Date.now();
    accoda({ azione: 'firmata', data: el.dataset.data, ora: Number(el.dataset.ora), valore: !!v }, q => q.azione === 'firmata' && q.data === el.dataset.data && q.ora === Number(el.dataset.ora));
    render();
  }
  else if (a === 'letta') {
    const id = el.dataset.id; S.lette = [id, ...S.lette.filter(z => z !== id)].slice(0, 300); ls.set(K.lette, S.lette);
    accoda({ azione: 'letta', id }, q => q.azione === 'letta' && q.id === id);
    render();
  }
  else if (a === 'nascondi') {
    const id = el.dataset.id; S.nascoste = [id, ...S.nascoste.filter(z => z !== id)].slice(0, 300); ls.set(K.nascoste, S.nascoste);
    accoda({ azione: 'nascondi', id }, q => q.azione === 'nascondi' && q.id === id);
    render();
  }
  else if (a === 'ut-cycle') setTickets(S.tickets.map(t => String(t.id) === id ? { ...t, stato: STATI[(STATI.indexOf(t.stato) + 1) % 3] } : t));
  else if (a === 'ut-del') setTickets(S.tickets.filter(t => String(t.id) !== id));
  else if (a === 'ut-add') addTicket();
  else if (a === 'setup') { S.setup = true; S.setupErr = ''; render(); }
  else if (a === 'setup-annulla') { S.setup = false; render(); }
  else if (a === 'scollega') {
    if (el.dataset.conferma !== '1') { el.dataset.conferma = '1'; el.textContent = 'Conferma: scollega e cancella i dati salvati'; return; }
    [K.endpoint, K.token, K.last].forEach(ls.del);
    if (window.caches) caches.delete('data-v1');
    S.data = null; S.mock = false; S.error = null; S.setup = false; render();
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'ut-text') { e.preventDefault(); addTicket(); }
  if (e.key === 'Enter' && e.target.id === 'ele-titolo') { e.preventDefault(); registraElenco(); }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && (e.target.dataset.act === 'pickfase' || (e.target.dataset.act === 'pagina' && e.target.tagName === 'LI'))) { e.preventDefault(); e.target.click(); }
  if (e.key === 'Escape' && document.getElementById('ant')) chiudiAnteprima();
  else if (e.key === 'Escape' && S.menu) { S.menu = false; render(); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'note') { S.note = t.value; ls.set(K.note, t.value); }
  else if (t.id && t.id.startsWith('fx-')) { S.mod[t.id.slice(3)] = t.value; ls.set(K.mod, S.mod); }
  else if (t.id === 'ut-text') S.utText = t.value;
  else if (t.id === 'cr-usd') S.crUsd = t.value;
  else if (t.id === 'cr-data') S.crData = t.value;
  else if (t.dataset && t.dataset.labf && S.lab.bozza && t.type !== 'checkbox') S.lab.bozza[t.dataset.labf] = t.value;
  else if (t.dataset && t.dataset.lablab && S.lab.bozzaLab) S.lab.bozzaLab[t.dataset.lablab] = t.value;
  else if (t.dataset && t.dataset.labn && S.lab.nuovo) S.lab.nuovo[t.dataset.labn] = t.value;
  else if (t.id && t.id.startsWith('cred-f-') && S.cred.bozza) S.cred.bozza[t.id.slice(7)] = t.value;
  else if (t.id === 'cred-cerca') { S.cred.cerca = t.value; render(); }
  else if (t.id === 'ele-titolo') { S.ele.titolo = t.value; const b = document.querySelector('[data-act="ele-registra"]'); if (b) b.disabled = !(t.value.trim() && Object.values(S.ele.sel).some(l => l && l.length)); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'ut-lab') S.utLab = t.value;
  else if (t.dataset && t.dataset.labf === 'internet' && S.lab.bozza) S.lab.bozza.internet = t.checked;
  else if (t.dataset && t.dataset.labopt === 'pdfPw') S.lab.pdfPw = t.checked;
  else if (t.dataset && t.dataset.ele) {
    const c = t.dataset.ele, ordine = (S.ele.dati && S.ele.dati.classi && S.ele.dati.classi[c]) || [];
    const l = new Set(S.ele.sel[c] || []); if (t.checked) l.add(t.value); else l.delete(t.value);
    S.ele.sel = { ...S.ele.sel, [c]: ordine.filter(n => l.has(n)) }; S.ele.fatto = ''; salvaSelezione(); render();
  }
  else if (t.id === 'doc-file') { inviaDocumenti([...t.files]); t.value = ''; }
  else if (t.dataset && t.dataset.set === 'variante') { S.variante = t.value; ls.set(K.variante, t.value); render(); }
  else if (t.dataset && t.dataset.set === 'tema') { S.tema = t.value; ls.set(K.tema, t.value); render(); }
});
document.addEventListener('submit', async e => {
  if (e.target.id !== 'setup-form') return;
  e.preventDefault();
  const ep = e.target.ep.value.trim(), tk = e.target.tk.value.trim();
  if (LOCALE && ep === 'mock') { ls.set(K.endpoint, 'mock'); S.mock = true; S.setup = false; S.setupErr = ''; S.data = null; carica(); return; }
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(ep)) { S.setupErr = 'L\'indirizzo deve essere quello della web app: https://script.google.com/macros/s/…/exec'; render(); return; }
  if (!tk) { S.setupErr = 'Inserisci il codice di accesso.'; render(); return; }
  S.loading = true; S.setupErr = ''; render();
  try {
    const { j } = await scarica(ep + '?token=' + encodeURIComponent(tk) + '&_=' + Date.now());
    ls.set(K.endpoint, ep); ls.set(K.token, tk); ls.set(K.last, j);
    S.mock = false; S.data = j; S.offline = false; S.error = null; S.setup = false; S.lastFetch = Date.now();
  } catch (err) {
    S.setupErr = err.auth ? 'Codice di accesso non valido.' : 'Endpoint non raggiungibile: ' + (err.message || err) + '. Controlla l\'indirizzo e che la web app sia pubblicata con accesso “Chiunque”.';
  } finally { S.loading = false; render(); }
});
function modelloFase() { const n = adesso(), m = n.getHours() * 60 + n.getMinutes(); return m >= 360 && m < 840 ? 'mattina' : m >= 840 && m < 1195 ? 'pomeriggio' : 'sera'; }

/* ---------- ciclo di vita ---------- */
if (S.pagina === 'verifiche' || (collegato() && !S.ver.dati)) caricaVerifiche();
if (S.pagina === 'laboratori') caricaLaboratori();
if (S.pagina === 'credenziali') caricaCredenziali();
if (S.pagina === 'elenchi') caricaElenchi(); // anche per il contatore delle verifiche da correggere
setInterval(() => {
  if (S.setup || !collegato()) return;
  if (document.visibilityState === 'visible' && verificheInAttesa()) caricaVerifiche();
  if (document.visibilityState === 'visible' && (Date.now() - S.lastFetch > 15 * 60e3 || bozzaInArrivo() || reportInArrivo() || documentiInCorso())) carica(); else render();
}, 30e3);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || S.setup || !collegato()) return;
  if (Date.now() - S.lastFetch > 10 * 60e3) carica(); else render();
});

// Credenziali: chiusura automatica dopo 5 minuti senza attività o 2 minuti in secondo piano.
['pointerdown', 'keydown', 'input'].forEach(ev => document.addEventListener(ev, () => { if (S.cred.key) S.cred.tocco = Date.now(); }, true));
setInterval(() => { if (S.cred.key && Date.now() - S.cred.tocco > CRED_BLOCCO_MS) { bloccaCredenziali(); render(); } }, 10e3);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { S.cred.sfondo = Date.now(); return; }
  if (S.cred.key && S.cred.sfondo && Date.now() - S.cred.sfondo > CRED_SFONDO_MS) { bloccaCredenziali(); render(); }
  if (S.pagina === 'credenziali') caricaCredenziali();
});
addEventListener('pagehide', () => bloccaCredenziali());

/* pull-to-refresh (iPhone/iPad in modalità app) */
(() => {
  let y0 = null, armed = false;
  addEventListener('touchstart', e => { y0 = (scrollY <= 0 && !S.setup && collegato()) ? e.touches[0].clientY : null; armed = false; }, { passive: true });
  addEventListener('touchmove', e => {
    if (y0 === null) return;
    armed = e.touches[0].clientY - y0 > 90;
    const p = document.getElementById('ptr'); if (p) p.classList.toggle('show', armed);
  }, { passive: true });
  addEventListener('touchend', () => {
    const p = document.getElementById('ptr'); if (p) p.classList.remove('show');
    if (armed && !S.loading) carica(true);
    y0 = null; armed = false;
  });
})();

if ('serviceWorker' in navigator && !S.mock) {
  // Quando una nuova versione del service worker prende il controllo, ricarica una volta per usare i file nuovi.
  const primoController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (primoController && !sessionStorage.getItem('pd_ricaricata')) { sessionStorage.setItem('pd_ricaricata', '1'); location.reload(); } });
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(reg => {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {});
}

if (!S.mock && collegato()) { const last = ls.json(K.last, null); if (valido(last)) { S.data = last; S.offline = false; } }
render();
carica();
