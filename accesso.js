/* Progetto Docente — accesso con Google e sincronizzazione tra dispositivi.
   Si carica prima di app.js: usa ls, S, render, esc, CORNERS di app.js solo quando viene chiamato.

   Accesso: una volta per installazione si entra con l'account Google (Firebase Auth, piano gratuito). Il backend
   Apps Script verifica il token di Google, accetta solo l'account del docente e restituisce una chiave di sessione
   del dispositivo, che sostituisce il codice di accesso e non scade. L'accesso si richiede di nuovo solo se il
   dispositivo viene scollegato o se ACCESSO_V cambia (modifiche strutturali dell'app).

   Sincronizzazione: le preferenze e gli appunti che prima restavano sul dispositivo (note, segnalazioni, bozze delle
   firme, credito, …) vanno anche nel backend. Ogni voce ha l'ora dell'ultima modifica: vince la più recente.
   Al primo allineamento di un dispositivo i dati locali e quelli online si uniscono, senza perdere nulla. */
'use strict';

// Alzare SOLO dopo modifiche strutturali che richiedono di reinstallare l'app: ogni dispositivo chiederà di nuovo l'accesso.
const ACCESSO_V = 1;
// Configurazione pubblica di Firebase (progetto gratuito già usato dall'app Gruppo di Servizio, dominio
// profbrami.github.io autorizzato). Non è segreta: chi accede viene controllato dal backend, che accetta solo
// l'account Google del docente.
const FIREBASE = {
  apiKey: 'AIzaSyBpRukPWHtAfWtXR27QPQjZDJN899YK5q8',
  authDomain: 'gruppo-servizio.firebaseapp.com',
  projectId: 'gruppo-servizio',
  appId: '1:135005251616:web:989c305fe2b37cd5b1f445'
};
// Indirizzo della web app Apps Script per i dispositivi nuovi. Vuoto: si incolla una volta al primo accesso.
const ENDPOINT_PREDEFINITO = '';
const RE_ENDPOINT = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/;
const KA = { accesso: 'pd_accesso', meta: 'pd_sync_meta', backend: 'pd_backend_accesso', redirect: 'pd_redirect' };

/* ---------- trasporto verso il backend ---------- */
const endpointSalvato = () => localStorage.getItem('pd_endpoint') || '';
const credenziale = () => localStorage.getItem('pd_token') || '';
async function postaBackend(corpo, opz) {
  const r = await fetch(endpointSalvato(), { method: 'POST', body: JSON.stringify({ ...corpo, token: credenziale() }),
    headers: { 'Content-Type': 'text/plain;charset=utf-8' }, credentials: 'omit', redirect: 'follow', ...(opz || {}) });
  return r.json();
}
async function leggiBackend(param) {
  const ep = endpointSalvato();
  const r = await fetch(ep + (ep.includes('?') ? '&' : '?') + 'token=' + encodeURIComponent(credenziale()) + '&' + param + '&_=' + Date.now(), { cache: 'no-store', credentials: 'omit', redirect: 'follow' });
  return r.json();
}

/* ---------- sincronizzazione ---------- */
// Chiavi del localStorage che valgono per tutti i dispositivi, come si uniscono la prima volta e come si rileggono nello stato.
// Restano solo locali: collegamento, tema, vista, copie dei dati del backend (che hanno già il loro archivio).
const SINCRO = {
  pd_note: { tipo: 'testo', applica: v => { S.note = v || ''; } },
  pd_ut: { tipo: 'schede', applica: v => { S.tickets = Array.isArray(v) ? v : []; } },
  pd_firme_mod: { tipo: 'oggetto', applica: v => { S.mod = v || {}; } },
  pd_credito: { tipo: 'credito', applica: v => { S.credito = v || null; } },
  pd_elenchi_sel: { tipo: 'oggetto', applica: v => { S.ele.sel = v || {}; } },
  pd_circ_lette: { tipo: 'insieme', applica: v => { S.lette = v || []; } },
  pd_circ_nascoste: { tipo: 'insieme', applica: v => { S.nascoste = v || []; } },
  pd_doc_chiuse: { tipo: 'insieme', applica: v => { S.docChiuse = v || []; } },
  pd_pm_fatti: { tipo: 'insieme', applica: v => { S.pmFatti = v || []; } }
};
const vuoto = v => v == null || v === '' || (Array.isArray(v) ? !v.length : typeof v === 'object' && !Object.keys(v).length);
const uguale = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function leggiVoce(k) {
  const raw = localStorage.getItem(k);
  if (SINCRO[k].tipo === 'testo') return raw || '';
  try { return raw == null ? null : JSON.parse(raw); } catch (e) { return null; }
}
// Primo allineamento di un dispositivo: unisce dati locali e online senza perdere nulla.
function unisci(tipo, loc, rem) {
  if (vuoto(loc)) return rem;
  if (vuoto(rem)) return loc;
  if (uguale(loc, rem)) return rem;
  if (tipo === 'testo') return rem.includes(loc) ? rem : loc.includes(rem) ? loc : rem + '\n\n' + loc;
  if (tipo === 'insieme') return [...loc, ...rem.filter(x => !loc.includes(x))].slice(0, 300);
  if (tipo === 'schede') { const ids = new Set(loc.map(t => String(t.id))); return [...loc, ...rem.filter(t => !ids.has(String(t.id)))]; }
  if (tipo === 'oggetto') return { ...rem, ...loc };
  if (tipo === 'credito') return String(loc.data || '') >= String(rem.data || '') ? loc : rem;
  return loc;
}
const leggiMeta = () => { try { const m = JSON.parse(localStorage.getItem(KA.meta)); if (m && m.t && m.s) return m; } catch (e) {} return { t: {}, s: {} }; };
const salvaMeta = m => { try { localStorage.setItem(KA.meta, JSON.stringify(m)); } catch (e) {} };

const Sync = {
  attivo: localStorage.getItem(KA.backend) === '1', inviando: false, timer: null, ultimo: 0, letto: 0, errore: '', applico: false,
  // chiamata da ls.set di app.js a ogni salvataggio
  segna(k) {
    if (Sync.applico || !(k in SINCRO)) return;
    const m = leggiMeta(); m.t[k] = Date.now(); salvaMeta(m);
    Sync.pianifica();
  },
  pianifica(ms) { if (!Sync.attivo || (typeof S !== 'undefined' && S.mock)) return; clearTimeout(Sync.timer); Sync.timer = setTimeout(() => Sync.invia(), ms ?? 1500); },
  // voci modificate qui e non ancora inviate (solo quelle già allineate almeno una volta: la prima volta si unisce)
  sporche() { const m = leggiMeta(); return Object.keys(SINCRO).filter(k => k in m.s && (m.t[k] || 0) > m.s[k]); },
  async invia(keepalive) {
    if (!Sync.attivo || Sync.inviando || !endpointSalvato() || !credenziale()) return;
    const ks = Sync.sporche(); if (!ks.length) return;
    const m = leggiMeta(), voci = {};
    ks.forEach(k => { voci[k] = { v: leggiVoce(k), t: m.t[k] }; });
    Sync.inviando = true;
    try {
      const j = await postaBackend({ azione: 'stato_salva', voci }, keepalive ? { keepalive: true } : null);
      if (j.errore) throw new Error(j.errore);
      const m2 = leggiMeta(); ks.forEach(k => { if ((m2.s[k] || 0) < voci[k].t) m2.s[k] = voci[k].t; }); salvaMeta(m2);
      Sync.ultimo = Date.now(); Sync.errore = '';
      Sync.inviando = false;
      Sync.ricevi(j.stato);
    } catch (e) {
      Sync.inviando = false;
      Sync.errore = String(e.message || e);
      if (/azione sconosciuta/.test(Sync.errore)) { Sync.disattiva(); return; }
      Sync.pianifica(30e3); // riprova tra poco (offline o backend occupato)
      return;
    }
    if (Sync.sporche().length) Sync.pianifica(800); // modifiche arrivate durante l'invio
  },
  // stato del backend: { chiave: { v, t } }
  ricevi(stato) {
    if (!stato || typeof stato !== 'object' || Array.isArray(stato)) return;
    if (!Sync.attivo) { Sync.attivo = true; localStorage.setItem(KA.backend, '1'); }
    const m = leggiMeta(); let cambiato = false, daInviare = false;
    const scrivi = (k, v) => { Sync.applico = true; try { ls.set(k, v); SINCRO[k].applica(v); } finally { Sync.applico = false; } cambiato = true; };
    Object.keys(SINCRO).forEach(k => {
      const r = stato[k] && typeof stato[k] === 'object' && 't' in stato[k] ? stato[k] : null, loc = leggiVoce(k);
      if (!(k in m.s)) { // primo incontro di questo dispositivo con la voce
        if (!r) { m.s[k] = 0; if (!vuoto(loc)) { m.t[k] = Date.now(); daInviare = true; } return; }
        const u = unisci(SINCRO[k].tipo, loc, r.v);
        if (!uguale(u, loc)) scrivi(k, u);
        m.s[k] = r.t;
        if (uguale(u, r.v)) m.t[k] = r.t; else { m.t[k] = Date.now(); daInviare = true; }
        return;
      }
      if (r && r.t > (m.t[k] || 0)) { if (!uguale(r.v, loc)) scrivi(k, r.v); m.t[k] = r.t; m.s[k] = r.t; }
      else if (r && r.t > m.s[k]) m.s[k] = r.t;
      if ((m.t[k] || 0) > m.s[k]) daInviare = true;
    });
    salvaMeta(m); Sync.letto = Date.now();
    if (cambiato && typeof render === 'function') render();
    if (daInviare) Sync.pianifica(300);
  },
  async aggiorna() {
    if (!Sync.attivo || !endpointSalvato() || !credenziale() || (typeof S !== 'undefined' && S.mock)) return;
    try {
      const j = await leggiBackend('stato=1');
      if (j && j.stato) Sync.ricevi(j.stato); else if (j && j.meta) Sync.disattiva(); // backend vecchio: risponde con lo snapshot
    } catch (e) {}
  },
  disattiva() { Sync.attivo = false; localStorage.removeItem(KA.backend); clearTimeout(Sync.timer); }
};

/* ---------- accesso ---------- */
const nomeDispositivo = () => {
  const ua = navigator.userAgent, ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const tipo = ipad ? 'iPad' : /iPhone|iPod/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Computer';
  const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const br = /Edg\//.test(ua) ? 'Edge' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /FxiOS|Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : '';
  return tipo + (app ? ' · app' : br ? ' · ' + br : '');
};
// L'SDK di Firebase (120 kB) si scarica solo quando serve la schermata di accesso, in anticipo: Safari apre il popup
// di Google solo se parte subito dal tocco, senza attese di rete in mezzo.
let fb = null, fbCarico = null;
function firebaseAuth() {
  if (!fbCarico) fbCarico = import('./vendor/firebase-auth.js').then(F => (fb = { F, auth: F.getAuth(F.initializeApp(FIREBASE, 'docente')) }));
  return fbCarico.catch(e => { fbCarico = null; throw e; });
}
const MSG_AUTH = {
  'auth/popup-closed-by-user': '', 'auth/user-cancelled': '',
  'auth/network-request-failed': 'Nessuna connessione: riprova quando sei online.',
  'auth/unauthorized-domain': 'Questo indirizzo non è autorizzato per l\'accesso con Google.',
  'auth/too-many-requests': 'Troppi tentativi: riprova tra qualche minuto.'
};

const Accesso = {
  fase: '', err: '', dispositivi: null, caricoDisp: false,
  dati() { try { return JSON.parse(localStorage.getItem(KA.accesso)); } catch (e) { return null; } },
  // serve la schermata di accesso? Senza collegamento sempre; con il vecchio codice solo quando il backend sa gestire l'accesso Google
  richiesto() {
    if (S.mock) return false;
    if (!endpointSalvato() || !credenziale()) return true;
    const a = Accesso.dati();
    if (a && a.v === ACCESSO_V) return false;
    return localStorage.getItem(KA.backend) === '1' || !!(a && a.v !== ACCESSO_V);
  },
  endpoint() { return endpointSalvato() || ENDPOINT_PREDEFINITO; },
  async google() {
    const campo = document.getElementById('acc-ep'), ep = (campo ? campo.value.trim() : '') || Accesso.endpoint();
    if (!RE_ENDPOINT.test(ep)) { Accesso.err = 'Incolla l\'indirizzo della web app: https://script.google.com/macros/s/…/exec'; render(); return; }
    Accesso.fase = 'google'; Accesso.err = ''; render();
    try {
      const { F, auth } = fb || await firebaseAuth();
      const p = new F.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
      let cred;
      try { cred = await F.signInWithPopup(auth, p); }
      catch (e) {
        if (!['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/cancelled-popup-request'].includes(e.code)) throw e;
        sessionStorage.setItem(KA.redirect, ep);
        await F.signInWithRedirect(auth, p); return; // la pagina si ricarica e riprende in Accesso.avvia
      }
      await Accesso.scambia(ep, await cred.user.getIdToken());
      F.signOut(auth).catch(() => {}); // da qui vale la chiave di sessione del backend
    } catch (e) {
      Accesso.err = e.code in MSG_AUTH ? MSG_AUTH[e.code] : (e.message || String(e)).replace(/^Firebase: /, '');
    } finally { Accesso.fase = ''; render(); }
  },
  // token di Google → chiave di sessione del dispositivo
  async scambia(ep, idToken) {
    let j;
    try {
      const r = await fetch(ep, { method: 'POST', body: JSON.stringify({ azione: 'accesso', idToken, dispositivo: nomeDispositivo(), versione: ACCESSO_V }), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, credentials: 'omit', redirect: 'follow' });
      j = await r.json();
    } catch (e) { throw new Error('Backend non raggiungibile: controlla l\'indirizzo e la connessione.'); }
    if (j.errore === 'non autorizzato') throw new Error('Il backend non gestisce ancora l\'accesso con Google: incolla il nuovo Code.gs in Apps Script e pubblica una nuova versione. Nel frattempo entra con il codice di accesso qui sotto.');
    if (j.errore || !j.sessione) throw new Error(j.errore || 'risposta non valida dal backend');
    ls.set('pd_endpoint', ep); ls.set('pd_token', j.sessione);
    ls.set(KA.accesso, { v: ACCESSO_V, tipo: 'google', email: j.email || '', quando: new Date().toISOString() });
    localStorage.setItem(KA.backend, '1'); Sync.attivo = true;
    S.setup = false; S.error = null; S.setupErr = ''; Accesso.dispositivi = null;
    carica(); // porta anche lo stato sincronizzato
  },
  // accesso con il codice (riserva, o backend non ancora aggiornato): chiamata dal modulo di app.js
  conCodice() { ls.set(KA.accesso, { v: ACCESSO_V, tipo: 'codice', email: '', quando: new Date().toISOString() }); },
  async esci(motivo) {
    const a = Accesso.dati();
    if (a && a.tipo === 'google' && !motivo) { await Sync.invia(); try { await postaBackend({ azione: 'sessione_revoca', id: 'questo' }); } catch (e) {} }
    ['pd_token', 'pd_last', KA.accesso].forEach(k => localStorage.removeItem(k)); // i dati sincronizzati restano anche online
    if (window.caches) caches.delete('data-v1');
    Accesso.err = motivo || ''; Accesso.dispositivi = null; S.data = null; S.error = null; render();
  },
  async caricaDispositivi() {
    if (Accesso.caricoDisp) return;
    Accesso.caricoDisp = true; render();
    try { const j = await leggiBackend('sessioni=1'); Accesso.dispositivi = Array.isArray(j.sessioni) ? j.sessioni : []; } catch (e) { Accesso.dispositivi = []; }
    Accesso.caricoDisp = false; render();
  },
  async revoca(id) {
    try { const j = await postaBackend({ azione: 'sessione_revoca', id }); if (Array.isArray(j.sessioni)) Accesso.dispositivi = j.sessioni; } catch (e) {}
    render();
  },
  // al caricamento: completa un accesso con redirect (quando il popup non è permesso)
  async avvia() {
    const ep = sessionStorage.getItem(KA.redirect);
    if (!ep) return;
    sessionStorage.removeItem(KA.redirect);
    Accesso.fase = 'google'; render();
    try {
      const { F, auth } = await firebaseAuth();
      const r = await F.getRedirectResult(auth);
      if (r && r.user) { await Accesso.scambia(ep, await r.user.getIdToken()); F.signOut(auth).catch(() => {}); }
      else Accesso.err = 'Accesso con Google non completato. Riprova; se non funziona, entra con il codice di accesso qui sotto.';
    } catch (e) { Accesso.err = e.code in MSG_AUTH ? MSG_AUTH[e.code] : (e.message || String(e)); }
    Accesso.fase = ''; render();
  }
};

const ICON_GOOGLE = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z"/><path fill="#FBBC05" d="M6.4 14a6 6 0 0 1 0-3.9V7.4H3.1a10 10 0 0 0 0 9.1z"/><path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4l3.3 2.6C7.2 7.8 9.4 6 12 6z"/></svg>';

// Schermata di accesso (al posto del vecchio «Collega i tuoi dati»).
function renderAccesso() {
  const ep = Accesso.endpoint(), haCodice = !!(endpointSalvato() && credenziale()), annulla = S.setup && !Accesso.richiesto();
  const attesa = Accesso.fase === 'google';
  if (!fbCarico && !LOCALE) firebaseAuth().catch(() => {}); // precarica l'SDK per il tocco su «Accedi con Google»
  return `<div class="setup-wrap"><div class="blueprint setup">${CORNERS}
    <span class="kicker">Progetto Docente · accesso</span>
    <h2 class="hd">Accedi con Google</h2>
    <p class="m70">Accedi una volta su questo dispositivo con il tuo account Google. Mac, iPhone e iPad restano allineati: note, segnalazioni, bozze delle firme e tutti i dati dell'app. L'accesso non viene più richiesto, salvo dopo una reinstallazione.</p>
    ${RE_ENDPOINT.test(ep) ? '' : `<div class="field"><label for="acc-ep">Indirizzo della web app (solo la prima volta)</label>
      <input class="input" id="acc-ep" type="url" inputmode="url" autocapitalize="off" spellcheck="false" placeholder="https://script.google.com/macros/s/…/exec"></div>`}
    ${Accesso.err ? `<div class="err" role="alert">${esc(Accesso.err)}</div>` : ''}
    <div class="row">
      <button class="btn btn-primary blueprint acc-google" data-act="acc-google" ${attesa ? 'disabled' : ''}>${CORNERS}${ICON_GOOGLE}<span>${attesa ? 'Accesso in corso…' : 'Accedi con Google'}</span></button>
      ${annulla ? '<button class="btn btn-ghost" type="button" data-act="setup-annulla">Annulla</button>' : ''}
    </div>
    <details class="acc-alt"${S.setupErr ? ' open' : ''}><summary>Entra con il codice di accesso</summary>
      <p class="small m65">Riserva, se l'accesso con Google non è disponibile: indirizzo della web app e Script Property <code>TOKEN</code>.</p>
      ${haCodice && !S.setup ? '<div class="row"><button class="btn btn-secondary" type="button" data-act="acc-codice-salvato">Continua con il codice salvato</button></div>' : ''}
      <form id="setup-form" autocomplete="off" novalidate>
        <div class="field"><label for="f-ep">Indirizzo endpoint</label>
          <input class="input" id="f-ep" name="ep" type="url" inputmode="url" autocapitalize="off" spellcheck="false" placeholder="https://script.google.com/macros/s/…/exec" value="${esc(ep === 'mock' ? '' : ep)}"></div>
        <div class="field"><label for="f-tk">Codice di accesso</label>
          <input class="input" id="f-tk" name="tk" type="password" autocapitalize="off" spellcheck="false" autocomplete="off"></div>
        ${S.setupErr ? `<div class="err" role="alert">${esc(S.setupErr)}</div>` : ''}
        <div class="row"><button class="btn btn-secondary" type="submit" ${S.loading ? 'disabled' : ''}>${S.loading ? 'Verifico…' : 'Entra con il codice'}</button></div>
        ${LOCALE ? '<p class="small m60">Sviluppo: scrivi <code>mock</code> come endpoint per usare dev/esempio-21-10-2026.json.</p>' : ''}
      </form>
    </details>
  </div></div>`;
}

// Riquadro «Account e sincronizzazione» in Impostazioni.
function renderAccount() {
  if (S.mock) return '';
  const a = Accesso.dati(), quando = t => { const d = new Date(t); return isNaN(d) ? '' : dmy(d) + ' ' + hm(d); };
  const chi = a && a.tipo === 'google' ? `Accesso con Google${a.email ? ' · ' + esc(a.email) : ''}` : 'Accesso con il codice';
  const sync = !Sync.attivo ? 'Sincronizzazione non attiva: il backend va aggiornato (nuovo Code.gs e nuova versione del deployment).'
    : Sync.errore ? 'Sincronizzazione in attesa: ' + esc(Sync.errore)
    : 'Sincronizzazione attiva' + (Sync.letto ? ' · allineato alle ' + hm(new Date(Math.max(Sync.letto, Sync.ultimo))) : '');
  const disp = Accesso.dispositivi;
  const elenco = disp ? (disp.length ? `<ul class="plain fonti">${disp.map(d => `<li><span class="tag ${d.questo ? 'tag-accent' : 'tag-outline'}">${esc(d.dispositivo || 'Dispositivo')}</span><span class="m65">${d.questo ? 'questo dispositivo · ' : ''}dal ${esc(quando(d.creato))}${d.ultimo ? ' · ultimo uso ' + esc(quando(d.ultimo)) : ''}</span>${d.questo ? '' : `<button class="btn btn-ghost" data-act="acc-revoca" data-id="${esc(d.id)}">Scollega</button>`}</li>`).join('')}</ul>`
    : '<span class="small m65">Nessun dispositivo con accesso Google.</span>') : '';
  return `<div class="foot-g" style="flex:1 1 300px"><span class="kicker">Account e sincronizzazione</span>
    <span class="small m65">${chi}. ${sync}</span>${elenco}
    <div class="row">
      ${Sync.attivo ? `<button class="btn btn-ghost" data-act="sync-ora">Sincronizza ora</button>` : ''}
      ${a && a.tipo === 'google' ? `<button class="btn btn-ghost" data-act="acc-dispositivi" ${Accesso.caricoDisp ? 'disabled' : ''}>${Accesso.caricoDisp ? 'Carico…' : 'Dispositivi collegati'}</button>` : `<button class="btn btn-ghost" data-act="acc-passa-google">Accedi con Google</button>`}
      <button class="btn btn-ghost" data-act="acc-esci">Esci da questo dispositivo</button>
    </div></div>`;
}

document.addEventListener('click', e => {
  const el = e.target.closest && e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act;
  if (a === 'acc-google') Accesso.google();
  else if (a === 'acc-codice-salvato') { Accesso.conCodice(); S.setup = false; Accesso.err = ''; render(); carica(); }
  else if (a === 'acc-passa-google') { Accesso.err = ''; S.setup = true; render(); }
  else if (a === 'acc-dispositivi') Accesso.caricaDispositivi();
  else if (a === 'acc-revoca') {
    if (el.dataset.conferma !== '1') { el.dataset.conferma = '1'; el.textContent = 'Conferma'; return; }
    Accesso.revoca(el.dataset.id);
  }
  else if (a === 'acc-esci') {
    if (el.dataset.conferma !== '1') { el.dataset.conferma = '1'; el.textContent = 'Conferma: esci da questo dispositivo'; return; }
    Accesso.esci();
  }
  else if (a === 'sync-ora') { Sync.invia().then(() => Sync.aggiorna()); }
});
// Allineamento: invio subito quando l'app va in secondo piano, lettura al ritorno e ogni 2 minuti mentre è aperta.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { if (Sync.sporche().length) { clearTimeout(Sync.timer); Sync.invia(true); } return; }
  if (Date.now() - Sync.letto > 20e3) Sync.aggiorna();
});
addEventListener('online', () => Sync.pianifica(0));
setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - Sync.letto > 110e3) Sync.aggiorna(); }, 30e3);
