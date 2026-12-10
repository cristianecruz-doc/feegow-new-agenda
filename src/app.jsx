/* ============================================================================
   Feegow — New Agenda · App (state machine + wiring)
   ============================================================================ */

// Watson customer theme has one accent (teal). Old prototype accents now resolve to it.
const _TEAL = { accent: '#006a59', accentFill: '#007c68', accentFillHover: '#006a59', accentSoft: '#dff9f2', borderAccent: '#00a085', calSelBg: '#007c68', calToday: '#00a085', calTodayFg: '#006a59' };
const ACCENTS = { teal: _TEAL, blue: _TEAL, violet: _TEAL };
function applyAccent(key) { Object.assign(WT, ACCENTS[key] || ACCENTS.teal); }

// Fixed product config (previously prototype tweaks; flow/permissions now live in
// the clinic's own settings, out of scope for the agenda surface).
const ACCENT = 'teal';
const TIME_RANGE = '07-20';
const BOOKING_FLOW = 'two-tier';
const CLINIC_CONFIG = 'padrao';
const PERMS = { editFicha: true, verConta: true };

const uid = () => 'n' + Math.random().toString(36).slice(2, 9);

// Tweaks (demo). Idioma é uma camada só para demonstração a clientes.
const TWEAK_DEFAULTS = /*EDITMODE*/{
  lang: 'pt',
  edition: 'final',
  userAdmin: false,
  agestafin: true,
}/*EDITMODE-END*/;

function App() {
  applyAccent(ACCENT);
  const [tw, setTweak] = useTweaks(TWEAK_DEFAULTS);
  React.useLayoutEffect(() => { if (window.I18N) window.I18N.set(tw.lang); });
  const edition = tw.edition || 'final';
  const mvp = edition !== 'final'; // MVP e Expansion escondem o que é exclusivo da Final
  // #mvp / #expansion / #final na URL (vindo do protótipo de transição) define a edição na abertura
  React.useEffect(() => {
    const h = (window.location.hash || '').replace('#', '');
    if (['mvp', 'expansion', 'final'].includes(h) && h !== tw.edition) setTweak('edition', h);
  }, []);
  window.__mvp = mvp;
  window.__user = { admin: !!tw.userAdmin, agestafin: tw.agestafin !== false };
  // Permissões do usuário (simulador na barra superior) — Admin sempre tem as 5
  const [perms, setPermsState] = React.useState(permsLoad);
  const setPerms = p => { permsSave(p); setPermsState(p); };
  const perm = tw.userAdmin ? PERM_ALL : perms;
  window.__perm = perm;
  // capacidades por edição — Expansion = MVP + convênio + salas + equipamentos
  window.__ed = { id: edition, conv: edition !== 'mvp', rooms: edition !== 'mvp', equip: edition !== 'mvp', final: edition === 'final' };
  // Configurações da Agenda (11 chaves legadas) — persistidas em localStorage
  const [cfg, setCfgState] = React.useState(cfgLoad);
  window.__cfg = cfg;
  const setCfg = patch => setCfgState(c => { const n = { ...c, ...patch }; cfgSave(n); return n; });
  const resetSection = keys => setCfgState(c => { const n = { ...c }; keys.forEach(k => { n[k] = CFG_DEFAULTS[k]; if (k === 'AlterarStatusAgendamento') n.AlterarStatusAgendamentoPara = CFG_DEFAULTS.AlterarStatusAgendamentoPara; }); cfgSave(n); flash('Seção restaurada para o padrão'); return n; });
  // fora da Final: visões indisponíveis caem para Dia; filtros de convênio/sala limpam quando a edição não os tem
  React.useEffect(() => {
    const ed = window.__ed;
    setApp(s => {
      const patch = {};
      const blocked = ['mes', 'programacao'].concat(ed.equip ? [] : ['equip'], ed.rooms ? [] : ['sala']);
      if (!ed.final && blocked.includes(s.view)) patch.view = 'dia';
      if (!ed.conv && (s.filters.conv || []).length) patch.filters = { ...s.filters, conv: [] };
      if (!ed.rooms && (s.filters.room || []).length) patch.filters = { ...(patch.filters || s.filters), room: [] };
      return Object.keys(patch).length ? { ...s, ...patch } : s;
    });
  }, [edition]);


  const [appts, setAppts] = React.useState(() => ALL_APPTS.map(a => ({ ...a })));
  window.__appts = appts;   // regras de retorno (retorno.jsx) leem os agendamentos atuais
  const [blocks, setBlocks] = React.useState(() => SEED_BLOCKS.map(b => ({ ...b })));
  // review links: ?view=semana&pros=all&free=1 opens a given state (used for the Watson report screenshots)
  const __q = new URLSearchParams(location.search);
  const [app, setApp] = React.useState({
    view: __q.get('view') || 'dia', date: TODAY, dayPro: 'p1', extraResources: [],
    filters: { pros: __q.get('pros') === 'all' ? null : ['p1'], spec: [], conv: [], unit: [], room: [], proc: [] }, freeOnly: __q.get('free') === '1',
    sidebarCollapsed: false,
    // Seletor de agendas fixo na barra lateral (abaixo do status)
    agendasPlacement: 'sidebar',
    // Configurações de visualização do usuário
    cardStyle: 'filled', density: 'compact', zoom: 1,
    // Sinalizadores exibidos nos cards
    showPriorityFlags: false, showNewPatientFlag: false,
    // Cancelados na grade (desligado: ficam só no pill "Cancelados" da barra)
    showCancelled: false,
    // Página ativa do módulo ('agenda' | 'agenda-options')
    page: 'agenda',
  });
  const set = patch => setApp(s => ({ ...s, ...(typeof patch === 'function' ? patch(s) : patch) }));

  const [ctxCard, setCtxCard] = React.useState(null);  // {a, rect}
  const [quick, setQuick] = React.useState(null);       // {ctx, rect}
  const [booking, setBooking] = React.useState(null);   // {init}
  const [cancel, setCancel] = React.useState(null);     // {a}
  const [blockM, setBlockM] = React.useState(null);     // {ctx}
  const [blockPick, setBlockPick] = React.useState(null); // [blocks] — chooser na semanal
  const [draft, setDraft] = React.useState(null); // {colId, time, dur} — placeholder do agendamento em criação
  const [reschedule, setReschedule] = React.useState(null);   // { a, prevFreeOnly } — modo remarcação (fluxo aberto)
  // ---- lista de espera (pré-agendamento) ----
  const [wl, setWl] = React.useState(WL_SEED);
  const [wlOpen, setWlOpen] = React.useState(false);
  const [wlFit, setWlFit] = React.useState(null);   // { e, prevFreeOnly } — modo "marcar da lista" (igual remarcação)
  const [wlEdit, setWlEdit] = React.useState(null); // entrada em edição ou {} para nova
  const [toast, setToast] = React.useState(null);
  const [width, setWidth] = React.useState(window.innerWidth);
  React.useEffect(() => { const r = () => setWidth(window.innerWidth); window.addEventListener('resize', r); return () => window.removeEventListener('resize', r); }, []);
  const compact = width < 860;

  const config = CLINIC_CONFIGS[CLINIC_CONFIG] || CLINIC_CONFIGS.padrao;  // regra → bloqueia (modal), pede confirmação do Admin, ou executa
  const [adminConfirm, setAdminConfirm] = React.useState(null);
  const guard = (r, then) => { if (r.block) { setRuleBlock({ title: r.title, text: r.block }); return; } if (r.confirm) { setAdminConfirm({ title: r.title, text: r.confirm, then }); return; } then(); };
  const flash = (msg, opts = {}) => { setToast({ msg, ...opts }); clearTimeout(window.__tt); window.__tt = setTimeout(() => setToast(null), opts.dur || 3200); };

  const timeStart = TIME_RANGE === '08-18' ? '08:00' : '07:00';
  const timeEnd = TIME_RANGE === '08-18' ? '18:00' : '20:00';
  const state = { ...app, timeStart, timeEnd };
  // Prefs de sinalizadores lidas pelos cards (apptFlags)
  window.__cardFlags = { priority: app.showPriorityFlags !== false, newPatient: app.showNewPatientFlag !== false };
  // condição da remarcação em andamento: só destaca horários livres onde o médico atende o convênio + procedimentos
  window.__rxCond = reschedule ? { conv: reschedule.a.conv || 'Particular', procIds: (reschedule.a.procs && reschedule.a.procs.length ? reschedule.a.procs : (reschedule.a.proc ? [reschedule.a.proc] : [])) }
    : wlFit ? { conv: wlFit.e.conv || 'Particular', procIds: [wlFit.e.proc] } : null;
  // filtro de grade ativo (procedimento / convênio): esconde blocos de horário onde não é permitido
  window.__gradeFilter = ((app.filters.proc || []).length || (app.filters.conv || []).length) ? { proc: app.filters.proc || [], conv: app.filters.conv || [] } : null;
  // status alterável direto pelo card (smart tag)
  window.__onSetStatus = (a, status) => {
    if (status === a.status) return;
    guard(ruleStatus(a, status), () => setStatusNow(a, status));
  };
  const setStatusNow = (a, status) => {
    if (status === 'cancelado') { setCtxCard(null); setCancel({ a }); return; }
    const prev = a.status;
    setAppts(s => s.map(x => x.id === a.id ? { ...x, status } : x));
    const st = STATUS[status] || {};
    flash(`Status: ${st.label || status}`, { action: { label: 'Desfazer', onClick: () => { setAppts(s => s.map(x => x.id === a.id ? { ...x, status: prev } : x)); setToast(null); } } });
  };
  // cancelados vivem no pill "Cancelados" da barra (abre a lista + agendamento completo);
  // só entram na grade com "Exibir cancelados na agenda" ligado nas configurações de visualização
  const filtered = filterAppts(appts, app.filters).filter(a => !cfgHiddenStatuses().includes(a.status) && (app.showCancelled || a.status !== 'cancelado'));
  const cancelledDay = React.useMemo(() => {
    const inWeek = app.view === 'semana' ? new Set(dateUtil.weekDaysOf(app.date, app.weekHideWeekend ? 5 : 6)) : null;
    return filterAppts(appts, app.filters).filter(a => a.status === 'cancelado' && !a.deleted && (inWeek ? inWeek.has(a.date) : a.date === app.date)).sort((x, y) => (x.date + x.start).localeCompare(y.date + y.start));
  }, [appts, app.filters, app.date, app.view, app.weekHideWeekend]);

  // ---- slot resolution -----------------------------------------------------
  function resolveSlot(colId) {
    if (state.view === 'semana') return { proId: app.dayPro, date: colId.slice(1) };
    if (state.view === 'equip') return { equip: colId, proId: PROS[0].id, date: state.date };
    if (typeof colId === 'string' && colId.includes(':')) {
      const [kind, id] = colId.split(':');
      if (kind === 'pro') return { proId: id, date: state.date };
      if (kind === 'equip') return { equip: id, proId: PROS[0].id, date: state.date };
      if (kind === 'room') { const r = ROOMS.find(x => x.id === id); return { room: r ? r.name : null, proId: app.dayPro, date: state.date }; }
    }
    return { proId: colId, date: state.date };
  }

  // ---- create / update -----------------------------------------------------
  // valor do formulário (aceita vírgula); sem número válido, cai na soma dos procedimentos
  const formPrice = (form, fallback) => { const n = Number(String(form.valor == null ? '' : form.valor).replace(',', '.')); return form.valor !== '' && isFinite(n) ? n : fallback; };
  function commitNew({ patient, procId, procIds, time, proId, date, equip, room, form, fitIn, payPlano, payConv, tabela, series, seriesRule, seriesSeq, dur }) {
    const ids = (procIds && procIds.length) ? procIds : (procId ? [procId] : []);
    const proc = PROCS[ids[0]];
    const sumDur = ids.reduce((s, id) => s + ((PROCS[id] || {}).dur || 0), 0);
    const manDur = (form && form.dur) || dur || null; // duração digitada no agendamento
    const pt = patient && patient.patientId ? patient.patientId : (patient ? patient.patientName : 'novo');
    const isPlano = form ? !!form.plano : (payPlano != null ? payPlano : false);
    // tabela particular: só em agendamento particular; o valor segue a tabela
    const tab = isPlano ? null : ((form ? form.tabela : tabela) || null);
    const sumPrice = form && !isPlano ? formPrice(form, procsPrice(ids, tab, proId)) : procsPrice(ids, tab, proId);
    const na = {
      id: uid(), pro: proId || PROS[0].id, pt, proc: ids[0], procs: ids, start: time, status: form && form._checkin ? 'aguardando' : 'marcado',
      conv: form ? (form.plano ? form.convenio : 'Particular') : (payConv != null ? payConv : ((patientById(pt) || {}).conv || 'Particular')),
      plano: isPlano, tabela: tab, date: date || state.date, dur: manDur || sumDur || gradeSlotAt(proId || PROS[0].id, date || state.date, time), durManual: !!manDur,
      price: sumPrice, fitIn: !!fitIn, note: form && form.notas ? form.notas : null, equip: equip || null,
      channel: form ? form.canal : 'Balcão', room: room || (form ? form.local : null),
      _patientName: patient && patient.patientName, isNewPt: patient && patient.isNew, linkedFrom: (form && form._linkedFrom) || null,
      retornoDe: (form && ids.some(isRetProc) && form.retornoDe) || null, retMotivo: (form && ids.some(isRetProc) && !form.retornoDe && form.retMotivo) || null,
      series: series || null, seriesRule: seriesRule || null, seriesSeq: seriesSeq || null,
    };
    setAppts(s => [...s, na]);
    return na;
  }
  // ---- série recorrente: valida cada ocorrência e pede confirmação quando há conflitos ----
  const [rcPending, setRcPending] = React.useState(null); // { payload, ok[], skipped[], after }
  function planSeries(payload) {
    const rule = payload.recur; const proId = payload.proId || PROS[0].id; const time = payload.time;
    const ids = (payload.procIds && payload.procIds.length) ? payload.procIds : (payload.procId ? [payload.procId] : []);
    const dur = (payload.form && payload.form.dur) || payload.dur || ids.reduce((s, id) => s + ((PROCS[id] || {}).dur || 0), 0) || gradeSlotAt(proId, payload.date || state.date, time);
    const m = toMin(time);
    const ok = [], skipped = [];
    rcDates(payload.date || state.date, rule).forEach(d => {
      const g = gradeAt(proId, d, time);
      if (!g) { skipped.push({ date: d, why: 'sem grade do profissional neste horário' }); return; }
      if (ids[0] && g.procs && !g.procs.includes(ids[0])) { skipped.push({ date: d, why: 'grade não atende o procedimento' }); return; }
      const blk = blocks.some(b => blockOnDate(b, d) && blockCoversPro(b, proId) && m < toMin(b.end) && m + dur > toMin(b.start));
      if (blk) { skipped.push({ date: d, why: 'bloqueio de agenda' }); return; }
      const busy = appts.some(a => a.pro === proId && a.date === d && a.status !== 'cancelado' && !a.deleted && m < toMin(a.start) + (a.dur || 0) && m + dur > toMin(a.start));
      if (busy && !payload.fitIn) { skipped.push({ date: d, why: 'horário já ocupado' }); return; }
      ok.push(d);
    });
    return { ok, skipped };
  }
  function commitSeries(payload, ok) {
    const sid = uid(); let first = null;
    ok.forEach((d, i) => { const na = commitNew({ ...payload, date: d, series: sid, seriesRule: payload.recur, seriesSeq: { i: i + 1, n: ok.length } }); if (!first) first = na; });
    return first;
  }
  // cria 1 ou N (recorrente); devolve o primeiro agendamento ou null se aguardando confirmação
  function createFromPayload(payload, after) {
    if (!payload.recur) { const na = commitNew(payload); after && after(na, 1); return na; }
    const { ok, skipped } = planSeries(payload);
    if (!skipped.length) { const na = commitSeries(payload, ok); after && after(na, ok.length); return na; }
    setRcPending({ payload, ok, skipped, after });
    return null;
  }

  const openBooking = init => { setQuick(null); setCtxCard(null); setBooking({ init }); };
  const blockApi = {
    onConfirm: info => {
      if (info.id) { setBlocks(s => s.map(b => b.id === info.id ? { ...b, ...info } : b)); flash('Bloqueio atualizado'); }
      else { setBlocks(s => [...s, { ...info, id: uid() }]); flash('Horário bloqueado'); }
      setBooking(null); setDraft(null); setBlockM(null);
    },
    onDelete: b => { setBlocks(s => s.filter(x => x.id !== b.id)); setBooking(null); setBlockM(null); flash('Bloqueio excluído · horários liberados', { tone: 'danger' }); },
  };

  function onCreate(kind) {
    const pr = rulePerm({ agendamento: 'book', encaixe: 'fitin', bloqueio: 'block' }[kind] || 'book');
    if (pr.block) { setRuleBlock({ title: pr.title, text: pr.block }); return; }
    const base = { date: state.date, time: '08:00', proId: app.dayPro };
    if (kind === 'bloqueio') { openBooking({ ...base, time: '12:00', kind: 'bloqueio' }); return; }
    if (kind === 'encaixe') { openBooking({ ...base, fitIn: true }); return; }
    openBooking(base);
  }

  // escolhe o profissional com horário vago no slot clicado (preferência p/ quem tem grade e sem conflito)
  function pickFreePro(date, time, candidateIds) {
    const cands = (candidateIds && candidateIds.length) ? candidateIds : PROS.map(p => p.id);
    const m = toMin(time);
    const hasGrade = id => !!gradeAt(id, date, time);
    const busy = id => appts.some(a => a.pro === id && a.date === date && a.status !== 'cancelado' && !a.deleted && m >= toMin(a.start) && m < toMin(a.start) + (a.dur || 0));
    return cands.find(id => hasGrade(id) && !busy(id))   // grade + livre
      || cands.find(id => hasGrade(id))                   // tem grade (mesmo ocupado)
      || cands[0];
  }

  function onSlotClick(colId, min, rect) {
    if (wlFit) { applyWlFit(colId, min); return; }
    if (reschedule) { applyReschedule(colId, min); return; }
    const slot = resolveSlot(colId);
    const pr = rulePast([slot.date], 'criar');
    if (pr.block) { setRuleBlock({ title: pr.title, text: pr.block }); return; }
    const ctx = { ...slot, time: fmtMin(min) };
    // sem "Agendar": só quem tem Encaixe ainda cria pelo clique no horário (abre como encaixe)
    if (!perm.book) {
      if (perm.fitin) { setDraft({ colId, time: ctx.time, dur: gradeSlotAt(ctx.proId, slot.date, ctx.time) || 30 }); openBooking({ ...ctx, fitIn: true }); }
      return; // sem Agendar nem Encaixe: horário livre não tem hover nem reage ao clique
    }
    if (state.view === 'semana') {
      const candidates = (agendaSelection(state, set).selected || []).filter(r => r.kind === 'pro').map(r => r.id);
      ctx.proOptions = candidates.length ? candidates : PROS.map(p => p.id);
      ctx.proId = pickFreePro(slot.date, ctx.time, ctx.proOptions);
      ctx.pickPro = true;
      // semana só com UMA agenda de equipamento: o agendamento nasce nesse equipamento
      const eqs = (agendaSelection(state, set).selected || []).filter(r => r.kind === 'equip');
      if (!candidates.length && eqs.length === 1) { slot.equip = eqs[0].id; ctx.equip = eqs[0].id; }
    }
    // coluna de equipamento: o equipamento já vem definido e a recepção escolhe o profissional
    if (slot.equip) { ctx.proId = ''; ctx.pickPro = true; ctx.proOptions = PROS.map(p => p.id); ctx.fromEquip = true; }
    setDraft({ colId, time: ctx.time, dur: gradeSlotAt(ctx.proId, slot.date, ctx.time) || 30 });
    if (BOOKING_FLOW === 'two-tier') setQuick({ ctx, rect });
    else openBooking(ctx);
  }
  const onDraft = patch => setDraft(d => d ? { ...d, ...patch } : d);

  function onQuickSave(payload) {
    guard(rulePast([payload.date || state.date], 'criar'), () => quickSaveNow(payload));
  }
  // teleconsulta com link da Feegow: o aviso de "salvo" traz o botão para copiar o link
  const teleToast = na => { const ti = teleInfo(na); return ti && ti.url ? { dur: 8000, action: { label: 'Copiar link da telemedicina', onClick: () => { copyText(ti.url).then(ok => flash(ok ? 'Link copiado para a área de transferência.' : 'Não foi possível copiar. Abra o agendamento para copiar o link.', ok ? {} : { tone: 'danger' })); } } } : {}; };
  function quickSaveNow(payload) {
    setQuick(null); setDraft(null);
    createFromPayload(payload, (na, n) => {
      if (payload.wlId) setWl(s => s.filter(x => x.id !== payload.wlId));
      const pt = patientById(na.pt) || { name: na._patientName || 'Paciente' };
      flash(n > 1 ? `${n} agendamentos recorrentes criados · ${pt.name} ${na.start}` : `Agendamento criado · ${pt.name} ${na.start}${payload.wlId ? ' · saída da lista de espera' : ''}`, n > 1 ? {} : teleToast(na));
    });
  }

  function onBookingSave(arg) {
    const init = (booking && booking.init) || {};
    const r = init.editing && init.appt ? ruleEdit(init.appt, arg.form.date) : rulePast([arg.form.date], 'criar');
    guard(r, () => bookingSaveNow(arg));
  }
  function bookingSaveNow({ form, checkin }) {
    const patient = form.patient;
    const init = (booking && booking.init) || {};
    // edição: aplica no escopo (esta / esta e seguintes / todas) mantendo a data de cada ocorrência
    if (init.editing && init.appt) {
      const ids = new Set(seriesTargets(init.appt, init.scope || 'one'));
      const sumDur = form.procIds.reduce((s, id) => s + ((PROCS[id] || {}).dur || 0), 0);
      const tabF = init.appt.plano ? null : (form.tabela || null);
      const sumPrice = init.appt.plano ? procsPrice(form.procIds, null) : formPrice(form, procsPrice(form.procIds, tabF, form.proId));
      const isRetF = form.procIds.some(isRetProc);
      setAppts(s => s.map(x => ids.has(x.id) ? { ...x, pro: form.proId, start: form.time, proc: form.procIds[0], procs: form.procIds, dur: form.dur || sumDur || x.dur, durManual: !!form.dur, price: sumPrice, tabela: tabF, room: form.local, note: form.notas || x.note, retornoDe: isRetF ? (form.retornoDe || null) : null, retMotivo: isRetF && !form.retornoDe ? (form.retMotivo || null) : null, date: x.id === init.appt.id ? form.date : x.date, ...(x.id === init.appt.id && (init.scope || 'one') === 'one' && x.series ? { series: null, seriesRule: null, seriesSeq: null } : {}) } : x));
      setBooking(null); setDraft(null);
      const pt = patientById(init.appt.pt) || { name: 'Paciente' };
      flash(ids.size > 1 ? `${ids.size} agendamentos da série atualizados` : `Agendamento atualizado · ${pt.name}`);
      return;
    }
    setBooking(null); setDraft(null);
    createFromPayload({ patient, procIds: form.procIds, time: form.time, proId: form.proId, date: form.date, equip: form.equip || null, room: form.local, form: { ...form, _checkin: checkin, _linkedFrom: init.linkedFrom }, fitIn: init.fitIn, recur: form.recur }, (na, n) => {
      const pt = patientById(na.pt) || { name: na._patientName || 'Paciente' };
      flash(n > 1 ? `${n} agendamentos recorrentes criados · ${pt.name}` : checkin ? `Agendado e check-in feito · ${pt.name}` : `Agendamento salvo · ${pt.name} ${na.start}`, n > 1 ? {} : teleToast(na));
    });
  }

  // ---- context-card actions ------------------------------------------------
  function doCheckin(a) { guard(ruleStatus(a, 'aguardando'), () => doCheckinNow(a)); }
  function doCheckinNow(a) {
    setAppts(s => s.map(x => x.id === a.id ? { ...x, status: 'aguardando' } : x));
    setCtxCard(null);
    const pt = patientById(a.pt) || {}; flash(`Check-in realizado · ${pt.name || 'paciente'}`);
  }
  function doCancel(a) { guard(ruleStatus(a, 'cancelado'), () => doCancelNow(a)); }
  function doCancelNow(a) { setCtxCard(null); if (a.series) { setRcScope({ verb: 'Cancelar', a, danger: true, then: scope => setCancel({ a, scope }) }); return; } setCancel({ a }); }
  const [rcScope, setRcScope] = React.useState(null); // { verb, a, then(scope) }
  function seriesTargets(a, scope) {
    if (!a.series || scope === 'one') return [a.id];
    return appts.filter(x => x.series === a.series && (scope === 'all' || x.date > a.date || (x.date === a.date && x.id === a.id))).map(x => x.id);
  }
  function confirmCancel(info) {
    const a = cancel.a;
    const ids = new Set(seriesTargets(a, cancel.scope || 'one'));
    setAppts(s => s.map(x => ids.has(x.id) && x.status !== 'cancelado' ? { ...x, status: 'cancelado', reason: info.label } : x));
    setCancel(null);
    if (ids.size > 1) { flash(`${ids.size} agendamentos da série cancelados`, { tone: 'danger' }); wlOfferFreed(a); return; }
    if (a.paid && cfgGet('ContasAPagarCancelamento')) {
      flash(`Agendamento cancelado · conta a pagar de ${brl(a.price || 0)} criada no financeiro`, { tone: 'danger', dur: 4200 });
    } else flash('Agendamento cancelado · horário liberado', { tone: 'danger' });
    if (!mvp) wlOfferFreed(a);
  }
  // exclusão (CON-1854): some da agenda e dos relatórios; não é cancelamento, não avisa o paciente
  function confirmDelete(info) {
    const a = cancel.a;
    const ids = new Set(seriesTargets(a, cancel.scope || 'one'));
    const del = new Set(appts.filter(x => ids.has(x.id) && !x.deleted && !deleteBlockedWhy(x)).map(x => x.id));
    const n = del.size;
    setAppts(s => s.map(x => del.has(x.id) ? { ...x, deleted: true, deletedReason: info.reason, deletedAt: new Date().toISOString(), deletedBy: 'Você' } : x));
    setCancel(null);
    flash(n > 1 ? `${n} agendamentos da série excluídos · horários liberados` : 'Agendamento excluído · horário liberado', { tone: 'danger' });
  }
  // horário liberado (cancelamento/falta): oferece quem está esperando por essa agenda
  function wlOfferFreed(a) {
    const cands = wlForPro(wl, a.pro, a.date);
    const best = cands.slice().sort((x, y) => ['urgente', 'alta', 'normal'].indexOf(x.urg) - ['urgente', 'alta', 'normal'].indexOf(y.urg))[0];
    if (!best) return;
    const pt = wlPatient(best);
    setTimeout(() => flash(`Horário de ${a.start} livre · ${cands.length} na lista de espera para esta agenda`, {
      tone: 'info', dur: 8000,
      action: { label: `Marcar ${pt.name.split(' ')[0]}`, onClick: () => { startWlFit(best); setToast(null); } },
    }), 900);
  }
  function doReschedule(a) {
    const r0 = ruleEdit(a, a.date, 'remarcar');
    if (r0.block) { setCtxCard(null); setRuleBlock({ title: r0.title, text: r0.block }); return; }
    setCtxCard(null); setReschedule({ a, prevFreeOnly: app.freeOnly }); set({ freeOnly: true });
  }
  function cancelReschedule() { if (reschedule) set({ freeOnly: reschedule.prevFreeOnly }); setReschedule(null); }
  function applyReschedule(colId, min) {
    const a = reschedule.a;
    const slot = resolveSlot(colId);
    const date = slot.date || a.date;
    const newPro = state.view === 'semana' ? a.pro : (slot.proId || a.pro);
    // Configuração: remarcar em dia sem agenda aberta
    if (!cfgGet('PermitirRemarcarSemGrade') && newPro && !gradesFor(newPro, date).length) {
      const p = PROS.find(x => x.id === newPro) || {};
      setRuleBlock({ title: 'Dia sem agenda aberta', text: `${p.name || 'O profissional'} não tem grade de atendimento em ${fmtShortDate(date)}. Escolha um dia com agenda aberta ou ative “Permitir remarcar em dia sem agenda aberta” nas configurações.` });
      return;
    }
    // retorno: a nova data precisa estar dentro do período da consulta de origem
    const rb = retDateBlock(a, date); if (rb) { setRuleBlock(rb); return; }
    // validação: profissional de destino atende convênio/serviço?
    if (newPro && newPro !== a.pro) {
      const conv = a.conv || 'Particular';
      if (conv !== 'Particular' && !dayAcceptsCond(newPro, date, { conv })) { setDropError({ pro: PROS.find(p => p.id === newPro), kind: 'conv', value: conv }); return; }
      const procIds = (a.procs && a.procs.length) ? a.procs : (a.proc ? [a.proc] : []);
      const badProc = procIds.find(pid => pid && !dayAcceptsCond(newPro, date, { procId: pid }));
      if (badProc) { setDropError({ pro: PROS.find(p => p.id === newPro), kind: 'proc', value: (PROCS[badProc] || {}).name || 'esse serviço' }); return; }
    }
    guard(ruleEdit(a, date, 'remarcar'), () => {
      // original fica como Remarcado (status final); o novo horário é um novo agendamento vinculado
      const prev = { ...a };
      const nid = uid(), start = fmtMin(min);
      const na = { ...a, id: nid, pro: newPro, date, equip: slot.equip || a.equip, room: slot.room || a.room, start, status: 'marcado', reason: `Remarcado · era ${prev.start}${prev.date !== date ? ' de ' + dateUtil.fmtShortDate(prev.date) : ''}`, rescheduledFrom: a.id, prevPro: prev.pro, prevStart: prev.start, prevDate: prev.date };
      setAppts(s => [...s.map(x => x.id === a.id ? { ...x, status: 'remarcado', movedTo: { id: nid, pro: newPro, date, start } } : x), na]);
      set({ freeOnly: reschedule.prevFreeOnly });
      setReschedule(null);
      flash(`Remarcado para ${start}`, { action: { label: 'Desfazer', onClick: () => { setAppts(s => s.filter(x => x.id !== nid).map(x => x.id === a.id ? prev : x)); setToast(null); } } });
    });
  }
  function openEdit(a, scope) {
    setCtxCard(null);
    const r = ruleEdit(a, a.date);
    if (r.block) {
      const locked = !!apptLockedWhy(a);
      const ptx = patientById(a.pt) || {};
      openBooking({ editing: true, readOnly: r.block, appt: a, date: a.date, time: a.start, proId: a.pro, procIds: (a.procs && a.procs.length ? a.procs : [a.proc]), patient: { patientId: a.pt, patientName: ptx.name, isNew: false },
        onLinkedNew: locked && perm.book ? () => openBooking({ date: a.date >= TODAY ? a.date : TODAY, time: a.start, proId: a.pro, procIds: (a.procs && a.procs.length ? a.procs : [a.proc]), linkedFrom: { id: a.id, date: a.date, start: a.start }, patient: { patientId: a.pt, patientName: ptx.name || a._patientName, isNew: false } }) : null });
      return;
    }
    if (a.series && !scope) { setRcScope({ verb: 'Editar', a, then: sc => openEdit(a, sc) }); return; }
    openBooking({ editing: true, scope: scope || 'one', appt: a, date: a.date, time: a.start, proId: a.pro, procIds: (a.procs && a.procs.length ? a.procs : [a.proc]), patient: { patientId: a.pt, patientName: (patientById(a.pt) || {}).name, isNew: false } });
  }

  // ---- drag reschedule -----------------------------------------------------
  const [drag, setDrag] = React.useState({ appt: null, colId: null, min: null });
  const [dropError, setDropError] = React.useState(null); // { pro, kind:'conv'|'proc', value }
  const [ruleBlock, setRuleBlock] = React.useState(null);  // { title, text } — regra das Configurações da Agenda

  // Configuração: durante a remarcação, dias sem grade ficam desabilitados no mini-calendário
  window.__dayBlocked = (reschedule && !cfgGet('PermitirRemarcarSemGrade'))
    ? iso => gradesFor(reschedule.a.pro, iso).length ? null : 'Profissional sem agenda aberta neste dia'
    : null;

  // Configuração: "Atualizar status automaticamente no fim do dia" — simulação
  function simulateDayEnd(target) {
    const st = STATUS[target] || STATUS.faltou;
    let n = 0;
    setAppts(s => s.map(x => {
      if (x.date === TODAY && ['marcado', 'confirmado'].includes(x.status)) { n++; return { ...x, status: target, reason: `Status atualizado automaticamente no fim do dia` }; }
      return x;
    }));
    setTimeout(() => flash(n ? `${n} agendamento${n > 1 ? 's' : ''} atualizado${n > 1 ? 's' : ''} para ${st.label}` : 'Nenhum agendamento pendente hoje'), 0);
  }

  // retorno: abre o agendamento já ligado à consulta de origem, com o mesmo profissional,
  // o procedimento de retorno da origem e o primeiro horário livre dentro do período
  function doRetorno(a) {
    setCtxCard(null);
    if (!perm.book) { setRuleBlock({ title: 'Sem permissão', text: PERM_MSG.book }); return; }
    const pt = patientById(a.pt) || {};
    const info = retOriginInfo(a, TODAY, appts);
    const procId = info ? info.retProc : 'retorno';
    const slot = info ? retNextSlots(a.pro, TODAY, info.until, procId, appts, 1)[0] : null;
    openBooking({ date: slot ? slot.date : TODAY, time: slot ? slot.time : a.start, proId: a.pro, procIds: [procId], retornoDe: a.id, patient: { patientId: a.pt, patientName: pt.name || a._patientName, isNew: false } });
  }
  // retorno remarcado/arrastado para depois do fim do período da origem → bloqueia (legado: Remarcar.asp)
  function retDateBlock(a, date) {
    if (!a.retornoDe || !apptIsRet(a)) return null;
    const o = appts.find(x => x.id === a.retornoDe); if (!o) return null;
    const w = retWindow(o); const until = retAddDays(o.date, w.dias);
    if (date <= until && date >= o.date) return null;
    return { title: 'Fora do período de retorno', text: `Este retorno é da consulta de ${retFmt(o.date)} e vale até ${retFmt(until)} (${w.dias} dias, ${w.fonte}). Escolha uma data até ${retFmt(until)} ou agende uma consulta normal.` };
  }

  // Coluna de destino é de um profissional? (validação de convênio/serviço só vale p/ médico)
  function targetProOf(colId) {
    if (state.view === 'semana') return app.dayPro;
    if (typeof colId === 'string' && colId.startsWith('pro:')) return colId.split(':')[1];
    if (typeof colId === 'string' && !colId.includes(':') && PROS.some(p => p.id === colId)) return colId;
    return null; // equipamento / sala → sem validação de médico
  }
  function applyDrop(colId, min) {
    const a = drag.appt; if (!a) return;
    const slot = resolveSlot(colId);
    const rr = ruleEdit(a, slot.date || a.date, 'remarcar');
    if (!rr.ok) { setDrag({ appt: null }); guard(rr, () => applyDropNow(a, colId, min, slot)); return; }
    applyDropNow(a, colId, min, slot);
  }
  function applyDropNow(a, colId, min, slot) {
    const rb = retDateBlock(a, slot.date || a.date); if (rb) { setRuleBlock(rb); setDrag({ appt: null }); return; }
    // ---- validação: o médico de destino atende o convênio e realiza o serviço? ----
    const tPro = targetProOf(colId);
    if (tPro && tPro !== a.pro) {
      const pro = PROS.find(p => p.id === tPro);
      const date = slot.date || a.date;
      const conv = a.conv || 'Particular';
      if (conv !== 'Particular' && !dayAcceptsCond(tPro, date, { conv })) {
        setDropError({ pro, kind: 'conv', value: conv }); setDrag({ appt: null }); return;
      }
      const procIds = (a.procs && a.procs.length) ? a.procs : (a.proc ? [a.proc] : []);
      const badProc = procIds.find(pid => pid && !dayAcceptsCond(tPro, date, { procId: pid }));
      if (badProc) {
        setDropError({ pro, kind: 'proc', value: (PROCS[badProc] || {}).name || 'esse serviço' }); setDrag({ appt: null }); return;
      }
    }
    const prev = { ...a };
    setAppts(s => s.map(x => x.id === a.id ? { ...x, pro: slot.proId || x.pro, date: slot.date || x.date, equip: slot.equip || x.equip, room: slot.room || x.room, start: fmtMin(min) } : x));
    setDrag({ appt: null });
    flash(`Remarcado para ${fmtMin(min)}`, { action: { label: 'Desfazer', onClick: () => { setAppts(s => s.map(x => x.id === a.id ? prev : x)); setToast(null); } } });
  }
  const dragApi = {
    appt: drag.appt, colId: drag.colId, min: drag.min,
    start: a => setDrag({ appt: a, colId: null, min: null }),
    setMin: (colId, min) => setDrag(d => (d.colId === colId && d.min === min ? d : { ...d, colId, min })),
    onDrop: applyDrop, end: () => setDrag({ appt: null }),
  };

  // (waiting-list / Sala de espera feature lives in a separate project — not part of the agenda)

  // sinalização da lista de espera na grade (marca no horário livre + pill no cabeçalho da coluna)
  // duração do agendamento em remarcação / marcação da lista → o cue "Livre" limita a escolha do horário para caber
  window.__freeDur = reschedule ? (reschedule.a.dur || 0) : wlFit ? ((PROCS[wlFit.e.proc] || {}).dur || 0) : 0;
  window.__waitHints = {
    entries: mvp ? [] : wl, show: !mvp && app.showWaitHints !== false && !reschedule,
    onOpenPro: () => setWlOpen(true),
    onAddFromBooking: seed => { setDraft(null); setWlEdit({ ...seed, pt: seed.pt || '', proc: seed.proc || 'derm', anyPro: true }); },
  };
  // "Marcar" a partir da lista: mesmo comportamento do remarcar — navega na agenda e escolhe um horário livre
  function startWlFit(e) {
    if (!perm.book) { setRuleBlock({ title: 'Sem permissão', text: PERM_MSG.book }); return; }
    setWlOpen(false); setCtxCard(null); setQuick(null); setDraft(null);
    setWlFit({ e, prevFreeOnly: app.freeOnly });
    set({ freeOnly: true });
  }
  function cancelWlFit() { if (wlFit) set({ freeOnly: wlFit.prevFreeOnly }); setWlFit(null); }
  function applyWlFit(colId, min) {
    const e = wlFit.e;
    const slot = resolveSlot(colId);
    const date = slot.date || state.date;
    const proId = slot.proId || e.pro || PROS[0].id;
    const g = gradeAt(proId, date, fmtMin(min));
    if (g && g.procs && !g.procs.includes(e.proc)) { flash(`${(PROCS[e.proc] || {}).name} não é atendido nesta grade`, { tone: 'danger' }); return; }
    commitNew({ patient: { patientId: e.pt }, procIds: [e.proc], time: fmtMin(min), proId, date, room: g && g.room, payConv: e.conv, payPlano: e.conv !== 'Particular' });
    setWl(s => s.filter(x => x.id !== e.id));
    set({ freeOnly: wlFit.prevFreeOnly });
    setWlFit(null);
    const pt = wlPatient(e), pro = PROS.find(p => p.id === proId) || {};
    flash(`${pt.name} agendado · ${dateUtil.fmtShortDate(date)} às ${fmtMin(min)}${pro.short ? ' · ' + pro.short : ''}`, { dur: 5000 });
  }

  const viewProps = { state, set, appts: filtered, blocks, drag: dragApi, onSlotClick, onCardOpen: (a, rect) => setCtxCard({ a, rect }), onBlockOpen: b => openBooking({ block: b, kind: 'bloqueio', date: b.date, time: b.start, proId: b.pro }), onBlockPick: bs => setBlockPick(bs), draft };

  // Seletor de agendas na barra lateral: Dia/Semana (profissionais + equipamentos) e Equipamentos (só equipamentos)
  const agendasInSidebar = app.agendasPlacement === 'sidebar';
  const sidebarAgendaSel = !agendasInSidebar ? null
    : (state.view === 'dia' || state.view === 'semana') ? agendaSelection(state, set)
    : state.view === 'equip' ? equipSelection(state, set)
    // Programação: mesma lista de profissionais (filters.pros), sem equipamentos/salas
    : state.view === 'programacao' ? (sel => ({ ...sel, selected: sel.selected.filter(r => r.kind === 'pro'), only: ['pro'] }))(agendaSelection(state, set))
    : null;

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: WT.bg }}>
      <TopNavbar unit="Unidade Centro" onUnit={() => {}} compact={compact} onToggleSidebar={() => set(s => ({ sidebarCollapsed: !s.sidebarCollapsed }))} edition={tw.edition} onEdition={v => setTweak('edition', v)}
        perms={perms} setPerms={setPerms} admin={!!tw.userAdmin} setAdmin={v => setTweak('userAdmin', v)} lang={tw.lang} onLang={v => setTweak('lang', v)} page={app.page} onNavigate={id => set({ page: id })} />
      <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
        {!compact && perm.view && <Sidebar collapsed={app.sidebarCollapsed} onToggle={() => set(s => ({ sidebarCollapsed: !s.sidebarCollapsed }))} date={app.date} onSelectDate={iso => set({ date: iso })} onCreate={onCreate} agendaSel={sidebarAgendaSel} />}
        <main style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          {!perm.view && app.page === 'agenda' ? <NoAgendaAccess /> : app.page === 'agenda-config'
            ? <AgendaConfigPage cfg={cfg} onBack={() => set({ page: 'agenda' })} resetSection={resetSection} onSimulateDayEnd={simulateDayEnd}
                setCfg={patch => { setCfg(patch); flash('Configuração salva'); }} />
            : <>
          <Toolbar state={state} set={set} compact={compact} cancelled={cancelledDay} onOpenAppt={ap => openEdit(ap)}
            onNew={() => openBooking({ date: state.date, time: '08:00', proId: app.dayPro })} />
          {reschedule && (() => { const rp = patientById(reschedule.a.pt) || { name: reschedule.a._patientName || 'Paciente' }; return (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 16px', background: WT.accentSoft, borderBottom: `1px solid ${WT.borderAccent}`, flex: 'none' }}>
              <WIcon name="calendar-clock" size={17} color={WT.accent} style={{ flex: 'none' }} />
              <div style={{ flex: 1, minWidth: 0, fontSize: 14, color: WT.fg }}>
                <strong style={{ fontWeight: WT.wHead, color: WT.accent }}>Remarcando {rp.name}</strong>
                <span style={{ color: WT.fg2 }}> — escolha o novo horário livre. Você pode trocar de agenda, data e visualização.</span>
              </div>
              <WButton variant="default" size="s" leadingIcon="x" label="Cancelar remarcação" onClick={cancelReschedule} />
            </div>
          ); })()}
          {wlFit && (() => { const wp = wlPatient(wlFit.e), wproc = PROCS[wlFit.e.proc] || {}; const able = wlAblePros(wlFit.e); return (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 16px', background: WT.accentSoft, borderBottom: `1px solid ${WT.borderAccent}`, flex: 'none' }}>
              <WIcon name="clipboard-list" size={17} color={WT.accent} style={{ flex: 'none' }} />
              <div style={{ flex: 1, minWidth: 0, fontSize: 14, color: WT.fg }}>
                <strong style={{ fontWeight: WT.wHead, color: WT.accent }}>Marcando {wp.name} · {wproc.name}</strong>
                <span style={{ color: WT.fg2 }}> — escolha um horário livre. Estão em destaque apenas as grades que atendem esse procedimento ({able.length} médico{able.length > 1 ? 's' : ''} apto{able.length > 1 ? 's' : ''}); você pode trocar de agenda, data e visualização.</span>
              </div>
              <WButton variant="default" size="s" leadingIcon="users" label={`Ver aptos (${able.length})`}
                onClick={() => set({ view: 'dia', filters: { ...state.filters, pros: able.map(p => p.id) } })} />
              <WButton variant="default" size="s" leadingIcon="x" label="Cancelar" onClick={cancelWlFit} />
            </div>
          ); })()}
          <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
              <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  {state.view === 'dia' && <DayView {...viewProps} />}
                  {state.view === 'semana' && <WeekView {...viewProps} />}
                  {state.view === 'mes' && <MonthView state={state} set={set} appts={filtered} blocks={blocks} />}
                  {state.view === 'equip' && <EquipmentView {...viewProps} />}
                  {state.view === 'sala' && <RoomView {...viewProps} />}
                  {state.view === 'programacao' && <ProgramacaoView {...viewProps} canBook={!!(perm.book || perm.fitin)} onOpenAppt={a => openEdit(a)} onFreeSlot={(proId, date, time) => {
                    const pr = rulePast([date], 'criar');
                    if (pr.block) { setRuleBlock({ title: pr.title, text: pr.block }); return; }
                    // Programação não tem grade: o [+ Novo] abre direto a drawer de agendamento
                    openBooking({ proId, date, time, ...(perm.book ? {} : { fitIn: true }) });
                  }} />}
                </div>
              </div>
              {state.view !== 'mes' && !mvp && (
                <WaitlistDrawer entries={wl} appts={appts} blocks={blocks} date={state.date} open={wlOpen} setOpen={setWlOpen}
                  onFit={startWlFit} onAdd={() => setWlEdit({})} onEdit={e => setWlEdit(e)}
                  onRemove={e => { const pt = wlPatient(e); setWl(s => s.filter(x => x.id !== e.id)); flash(`${pt.name} removido da lista de espera`, { tone: 'danger', action: { label: 'Desfazer', onClick: () => { setWl(s => [...s, e]); setToast(null); } } }); }} />
              )}
            </div>
            {/* painel de criação — empurra a agenda em vez de cobrir (desktop) */}
            {booking && !compact && <BookingHost push init={booking.init} config={config} flow="drawer" compact={false} perms={PERMS} appts={appts} flash={flash}
              onCancel={() => { setBooking(null); setDraft(null); }} onSave={onBookingSave} onDraft={onDraft} blockApi={blockApi} />}
          </div>
            </>}
        </main>
      </div>

      {/* overlays */}
      {rcScope && <RecurrenceScopeModal verb={rcScope.verb} a={rcScope.a} danger={rcScope.danger} total={appts.filter(x => x.series === rcScope.a.series && x.status !== 'cancelado' && !x.deleted).length}
        onClose={() => setRcScope(null)} onConfirm={sc => { const t = rcScope.then; setRcScope(null); t(sc); }} />}
      {rcPending && <RecurrenceConflictsModal ok={rcPending.ok} skipped={rcPending.skipped} onClose={() => setRcPending(null)}
        onConfirm={() => { const p = rcPending; setRcPending(null); const na = commitSeries(p.payload, p.ok); p.after && na && p.after(na, p.ok.length); }} />}
      {wlEdit && <WaitlistEntryModal e={wlEdit} onClose={() => setWlEdit(null)}
        onSave={en => { setWl(s => s.some(x => x.id === en.id) ? s.map(x => x.id === en.id ? en : x) : [...s, en]); setWlEdit(null); setWlOpen(true); flash(wlEdit.id ? 'Entrada atualizada' : `${wlPatient(en).name} entrou na lista de espera`); }} />}
      {ctxCard && <ContextCard a={appts.find(x => x.id === ctxCard.a.id) || ctxCard.a} anchorRect={ctxCard.rect || { left: width / 2, right: width / 2, top: 120, bottom: 120 }} onClose={() => setCtxCard(null)}
        onReschedule={doReschedule} onCancel={doCancel} onOpen={openEdit} onRetorno={doRetorno} />}
      {quick && <QuickCreatePopover ctx={quick.ctx} anchorRect={quick.rect} onClose={() => { setQuick(null); setDraft(null); }} onMore={ctx => openBooking(ctx)} onSave={onQuickSave} onDraft={onDraft} />}
      {booking && compact && <BookingHost init={booking.init} config={config} flow={BOOKING_FLOW === 'two-tier' ? 'drawer' : BOOKING_FLOW} compact={compact} perms={PERMS} appts={appts} flash={flash} onCancel={() => { setBooking(null); setDraft(null); }} onSave={onBookingSave} onDraft={onDraft} blockApi={blockApi} />}
      {cancel && <CancelModal a={cancel.a} onClose={() => setCancel(null)} onConfirm={confirmCancel} onDelete={confirmDelete} />}
      {blockPick && <BlockChooser blocks={blockPick} onClose={() => setBlockPick(null)} onPick={b => { setBlockPick(null); openBooking({ block: b, kind: 'bloqueio', date: b.date, time: b.start, proId: b.pro }); }} />}
      {dropError && <CenterModal
        title={dropError.kind === 'conv' ? 'Convênio não atendido' : 'Serviço não oferecido'}
        icon="alert-triangle" iconTone="danger" width={430} onClose={() => setDropError(null)}
        footer={<><span style={{ flex: 1 }} /><WButton variant="primary" label="Entendi" onClick={() => setDropError(null)} /></>}>
        <div style={{ fontSize: 14, color: WT.fg2, lineHeight: 1.55 }}>
          {dropError.kind === 'conv'
            ? <><strong style={{ color: WT.fg, fontWeight: WT.wEmph }}>{dropError.pro.name}</strong> não atende o convênio <strong style={{ color: WT.fg, fontWeight: WT.wEmph }}>{dropError.value}</strong>. Escolha outro profissional ou ajuste o convênio do agendamento.</>
            : <><strong style={{ color: WT.fg, fontWeight: WT.wEmph }}>{dropError.pro.name}</strong> não realiza <strong style={{ color: WT.fg, fontWeight: WT.wEmph }}>{dropError.value}</strong>. Escolha um profissional que ofereça esse serviço.</>}
        </div>
      </CenterModal>}
      {ruleBlock && <CenterModal title={ruleBlock.title} icon="lock" iconTone="danger" width={430} onClose={() => setRuleBlock(null)}
        footer={<><span style={{ flex: 1 }} /><WButton variant="primary" label="Entendi" onClick={() => setRuleBlock(null)} /></>}>
        <div style={{ fontSize: 14, color: WT.fg2, lineHeight: 1.55 }}>{ruleBlock.text}</div>
      </CenterModal>}
      {adminConfirm && <CenterModal title={adminConfirm.title} icon="shield-alert" iconTone="warning" width={430} onClose={() => setAdminConfirm(null)}
        footer={<><span style={{ flex: 1 }} /><WButton variant="default" label="Voltar" onClick={() => setAdminConfirm(null)} /><WButton variant="primary" label="Confirmar e salvar" onClick={() => { const t = adminConfirm.then; setAdminConfirm(null); t(); }} /></>}>
        <div style={{ fontSize: 14, color: WT.fg2, lineHeight: 1.55 }}>{adminConfirm.text}</div>
      </CenterModal>}
      <WToast toast={toast} />

      <TweaksPanel title="Tweaks">
        <TweakSection label="Versão" />
        <TweakRadio label="Edição do produto" value={tw.edition}
          options={[{ value: 'final', label: 'Final' }, { value: 'mvp', label: 'MVP' }]}
          onChange={v => setTweak('edition', v)} />
        <TweakSection label="Usuário" />
        <TweakRadio label="Perfil" value={tw.userAdmin ? 'admin' : 'recep'}
          options={[{ value: 'recep', label: 'Recepção' }, { value: 'admin', label: 'Admin' }]}
          onChange={v => setTweak('userAdmin', v === 'admin')} />
        <TweakToggle label="Permissão agestafin" value={tw.agestafin !== false} onChange={v => setTweak('agestafin', v)} />
        <TweakSection label="Demonstração" />
        <TweakRadio label="Idioma / Language" value={tw.lang}
          options={[{ value: 'pt', label: 'PT' }, { value: 'en', label: 'EN' }, { value: 'es', label: 'ES' }, { value: 'it', label: 'IT' }]}
          onChange={v => setTweak('lang', v)} />
      </TweaksPanel>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
