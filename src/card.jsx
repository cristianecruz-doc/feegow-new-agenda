/* ============================================================================
   Feegow — New Agenda · Appointment cards, blocks, ghost slots, context card
   Card styles: typebar (default) · filled · statusbar  (driven by Tweaks)
   ============================================================================ */

// ---- Overlap lane layout (handles fit-ins / double-booking) -----------------
function laneLayout(items) {
  const evs = items.map(a => ({ a, s: toMin(a.start), e: toMin(a.start) + a.dur }))
    .sort((x, y) => x.s - y.s || x.e - y.e);
  let cluster = [], clusterEnd = -1; const result = [];
  const flush = () => {
    const laneEnds = [];
    cluster.forEach(ev => {
      let lane = laneEnds.findIndex(end => end <= ev.s);
      if (lane === -1) { lane = laneEnds.length; laneEnds.push(ev.e); } else laneEnds[lane] = ev.e;
      ev.lane = lane;
    });
    const lanes = laneEnds.length;
    cluster.forEach(ev => result.push({ ...ev, lanes }));
    cluster = [];
  };
  evs.forEach(ev => {
    if (cluster.length && ev.s >= clusterEnd) { flush(); clusterEnd = -1; }
    cluster.push(ev); clusterEnd = Math.max(clusterEnd, ev.e);
  });
  if (cluster.length) flush();
  return result;
}

const apptType = a => (PROCS[a.proc] || {}).type || 'consulta';
const apptProcName = a => apptProcLabel(a);

// ---- Sinalizadores (1ª vez / encaixe / prioridade) -------------------------
const FLAG_VIOLET = '#7c62a8';
function FlagPill({ icon, label, color, compact }) {
  return (
    <span title={label} style={{
      display: 'inline-flex', alignItems: 'center', gap: 4, flex: 'none',
      height: 15, padding: compact ? '0 4px' : '0 6px', borderRadius: WT.pill,
      background: '#ffffff', color, fontSize: 12, fontWeight: WT.wHead,
      border: `1px solid ${color}`, lineHeight: 1, whiteSpace: 'nowrap',
    }}>
      <WIcon name={icon} size={10} color={color} strokeWidth={2.5} />{!compact && label}
    </span>
  );
}
function apptFlags(a, pt) {
  const prefs = window.__cardFlags || {};
  const out = [];
  if (prefs.newPatient !== false && pt && pt.firstVisit) out.push({ key: 'fv', icon: 'sparkles', label: '1ª vez', color: WT.accent });
  if (a.fitIn) out.push({ key: 'fit', icon: 'git-merge', label: 'Encaixe', color: WT.warning });
  if (a.series) out.push({ key: 'rec', icon: 'repeat', label: `Recorrente · ${rcLabel(a.seriesRule)}`, color: WT.accent });
  if (a.paid) out.push({ key: 'paid', icon: 'banknote', label: 'Pago', color: WT.success });
  if (prefs.priority !== false && pt && pt.priority && PRIORITIES[pt.priority]) {
    const p = PRIORITIES[pt.priority];
    out.push({ key: 'pr', icon: p.icon, label: p.label, color: FLAG_VIOLET });
  }
  return out;
}

// ---- Smart status tag (clicável — troca o status pelo próprio card) --------
function StatusSmartTag({ a, size = 'm', onOpenMenu, mono }) {
  const st = STATUS[a.status] || STATUS.marcado;
  const tagBg = mono ? '#ffffff' : st.bg, tagFg = mono || st.fg;
  const ref = React.useRef(null);
  const [open, setOpen] = React.useState(false);
  const [rect, setRect] = React.useState(null);
  const toggle = e => {
    e.stopPropagation(); e.preventDefault();
    if (ref.current) setRect(ref.current.getBoundingClientRect());
    setOpen(o => !o);
  };
  const choose = (e, key) => { e.stopPropagation(); e.preventDefault(); setOpen(false); if (window.__onSetStatus) window.__onSetStatus(a, key); };
  const h = 20;
  return (
    <span ref={ref} role="button" tabIndex={0} onClick={toggle} title={`Status: ${st.label} · clique para alterar`}
      style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flex: 'none', height: h, padding: '0 4px', borderRadius: WT.pill, background: tagBg, color: tagFg, border: `1px solid ${mono ? WT.border : st.dot}`, lineHeight: 1, whiteSpace: 'nowrap', cursor: 'pointer' }}>
      <WIcon name={st.icon} size={12} color={tagFg} style={{ flex: 'none' }} />
      <WIcon name="chevron-down" size={12} color={tagFg} style={{ flex: 'none' }} />
      {open && ReactDOM.createPortal(
        <div style={{ position: 'fixed', inset: 0, zIndex: 4000 }} onMouseDown={e => { e.stopPropagation(); setOpen(false); }} onClick={e => e.stopPropagation()}>
          <div onMouseDown={e => e.stopPropagation()} style={{ position: 'fixed', top: Math.min((rect ? rect.bottom : 0) + 5, window.innerHeight - 320), left: Math.min(rect ? rect.left : 0, window.innerWidth - 210), width: 196, maxHeight: 316, overflow: 'auto', background: WT.raised, border: `1px solid ${WT.border}`, borderRadius: WT.rM, boxShadow: WT.shPopout, padding: 4, fontFamily: WT.font }}>
            <div style={{ fontSize: 12, fontWeight: WT.wHead, color: WT.muted, textTransform: 'uppercase', letterSpacing: '.04em', padding: '4px 8px 8px' }}>Alterar status</div>
            {STATUS_ORDER.map(key => {
              const s = STATUS[key]; const active = key === a.status; const why = !active && window.ruleStatusWhy ? ruleStatusWhy(a, key) : null;
              return (
                <button key={key} onClick={e => choose(e, key)} title={why || undefined} aria-disabled={!!why}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', textAlign: 'left', padding: '8px 8px', border: 'none', borderRadius: WT.rS, background: active ? WT.hover : 'transparent', cursor: why ? 'not-allowed' : 'pointer', fontFamily: WT.font, opacity: why ? 0.45 : 1 }}
                  onMouseEnter={e => { if (!active) e.currentTarget.style.background = WT.hover; }}
                  onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent'; }}>
                  <WIcon name={s.icon} size={14} color={s.fg} strokeWidth={2.2} style={{ flex: 'none' }} />
                  <span style={{ flex: 1, fontSize: 14, fontWeight: active ? WT.wHead : WT.wBody, color: WT.fg }}>{s.label}</span>
                  {active && <WIcon name="check" size={14} color={WT.accent} style={{ flex: 'none' }} />}
                </button>
              );
            })}
          </div>
        </div>, document.body)}
    </span>
  );
}

// pequena etiqueta do procedimento — barrinha colorida à esquerda + nome
function ProcTag({ a, compact, mono }) {
  const t = apptColors(a);
  if (mono) return (
    <span title={apptProcName(a)} style={{ minWidth: 0, fontSize: compact ? 10.5 : 11.5, fontWeight: WT.wEmph, color: mono, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{apptProcName(a)}</span>
  );
  return (
    <span title={apptProcName(a)} style={{ display: 'inline-flex', alignItems: 'center', maxWidth: '100%', height: compact ? 16 : 19, background: t.tint, borderLeft: `3px solid ${t.bar}`, borderRadius: '3px 4px 4px 3px', paddingLeft: 6, paddingRight: 7, overflow: 'hidden' }}>
      <span style={{ fontSize: compact ? 10.5 : 11.5, fontWeight: WT.wEmph, color: t.fg, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{apptProcName(a)}</span>
    </span>
  );
}

// ---- Appointment card -------------------------------------------------------
function AppointmentCard({ ev, top, height, leftPct, widthPct, gutter = 0, cardStyle, showPro, conflict, onOpen, onDragStart, onDragEnd, dragging, dimmed, fill }) {
  const { a } = ev;
  const t = apptColors(a); const st = STATUS[a.status];
  const pt = patientById(a.pt) || { name: a.pt };
  const pro = PROS.find(p => p.id === a.pro);
  const proBadge = showPro && pro ? (
    <WProfileAvatar src={pro.photo} size={17} icon="user-round" title={pro.name} />
  ) : null;
  // visões por recurso (Equipamentos, Salas): o card mostra paciente E profissional sempre que couber
  const proName = (max, full) => showPro && pro ? (
    <span title={`Profissional · ${pro.name}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minWidth: 0, flex: '0 1 auto', maxWidth: max }}>
      {proBadge}
      <span style={{ fontSize: 12, fontWeight: WT.wEmph, color: WT.fg2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{full ? pro.name : (pro.short || pro.name)}</span>
    </span>
  ) : null;
  const cancelled = a.status === 'cancelado';
  const flags = apptFlags(a, pt);
  const ref = React.useRef(null);
  const [hover, setHover] = React.useState(false);

  // paleta monocromática derivada da cor do serviço: fundo claro, textos em tons escuros do mesmo tom
  // approved 2026-11-13: clinic/procedure colour = 18% tint over white + full 3px bar; all text Watson gray
  const svc = t.bar;
  const strong = WT.fg;
  const soft = WT.fg2;
  const bg = cardStyle === 'typebar' ? '#ffffff' : `linear-gradient(${t.tint}, ${t.tint}), #ffffff`;
  const nameColor = conflict ? WT.danger : strong;
  const narrow = widthPct != null && widthPct < 99; // dividindo a coluna com agendamentos paralelos

  const tiny = height < 34;                 // uma linha (bem curto)
  const mid = !tiny && height < 66;         // duas linhas — ainda com os 5 campos
  const start = toMin(a.start);
  const timeRange = `${fmtMin(start)} – ${fmtMin(start + a.dur)}`;
  const room = roomShort(effectiveRoom(a));
  const showConv = !!(window.__ed && window.__ed.conv);
  const conv = a.plano ? a.conv : (a.price ? 'Particular' : 'Particular');
  const convTag = showConv ? (
    <span title={`Convênio · ${conv}`} style={{ flex: 'none', maxWidth: '46%', fontSize: 12, fontWeight: WT.wEmph, color: soft, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{conv}</span>
  ) : null;
  const open = () => onOpen(a, ref.current.getBoundingClientRect());

  return (
    <button
      ref={ref}
      draggable={!fill && !cancelled && !(window.ruleNoDrag && ruleNoDrag(a))}
      onDragStart={e => { if (fill) return; e.dataTransfer.effectAllowed = 'move'; onDragStart(a); }}
      onDragEnd={fill ? undefined : onDragEnd}
      onClick={open}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{
        ...(fill
          ? { position: 'relative', width: '100%', height: '100%' }
          : { position: 'absolute', top, height: Math.max(height, 20),
              left: `calc((100% - ${gutter}px) * ${leftPct / 100} + 8px)`, width: `calc((100% - ${gutter}px) * ${widthPct / 100} - 8px)` }),
        textAlign: 'left', padding: tiny ? '0 8px' : '4px 8px', boxSizing: 'border-box',
        background: bg, opacity: dimmed ? 0.4 : (dragging ? 0.6 : 1),
        zIndex: conflict ? 9 : 4,
        border: conflict ? `2px solid ${WT.borderDanger}` : 'none', borderLeft: `3px solid ${conflict ? WT.borderDanger : svc}`,
        borderRadius: WT.rM, cursor: 'grab', overflow: 'hidden',
        boxShadow: hover || dragging ? WT.shPopout : 'none', transition: 'box-shadow .12s, opacity .12s',
        outline: a.fitIn ? `1px dashed ${WT.borderWarning}` : 'none', outlineOffset: -1,
        display: 'flex', flexDirection: 'column', gap: tiny ? 0 : 4, justifyContent: tiny ? 'center' : 'flex-start', fontFamily: WT.font,
      }}>
      {tiny ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, height: '100%', minWidth: 0 }}>
          {conflict ? <WIcon name="warning-triangle" size={12} color={WT.danger} style={{ flex: 'none' }} /> : <StatusSmartTag a={a} size="s"  />}
          <span style={{ fontSize: 12, fontWeight: WT.wEmph, color: nameColor, flex: 'none', fontVariantNumeric: 'tabular-nums' }}>{fmtMin(start)}</span>
          <span style={{ fontSize: 12, fontWeight: WT.wEmph, color: nameColor, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 'none', maxWidth: showPro ? '34%' : '48%', textDecoration: cancelled ? 'line-through' : 'none' }}>{pt.name}</span>
          {proName('30%')}
          <span style={{ fontSize: 12, color: soft, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1, minWidth: 0 }}>· {apptProcName(a)}{showConv ? ` · ${conv}` : ''}</span>
          {flags.map(f => <FlagPill key={f.key} icon={f.icon} label={f.label} color={f.color} compact />)}
        </div>
      ) : mid ? (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0, flex: 'none' }}>
            <StatusSmartTag a={a} size="s"  />
            {conflict && <WIcon name="warning-triangle" size={12} color={WT.danger} style={{ flex: 'none' }} />}
            <span style={{ fontSize: 12, fontWeight: WT.wHead, color: nameColor, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1, minWidth: 0, textDecoration: cancelled ? 'line-through' : 'none' }}>{pt.name}</span>
            {flags.map(f => <FlagPill key={f.key} icon={f.icon} label={f.label} color={f.color} compact />)}
            {showConv && <span style={{ fontSize: 12, fontWeight: WT.wEmph, color: soft, whiteSpace: 'nowrap', flex: 'none', maxWidth: '40%', overflow: 'hidden', textOverflow: 'ellipsis' }}>{conv}</span>}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 'none' }}>
            <span style={{ fontSize: 12, color: soft, fontWeight: WT.wEmph, whiteSpace: 'nowrap', flex: 'none', fontVariantNumeric: 'tabular-nums' }}>{timeRange}</span>
            {proName('46%')}
            <div style={{ minWidth: 0, flex: 1, display: 'flex' }}><ProcTag a={a} compact mono={soft} /></div>
          </div>
        </>
      ) : (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 'none' }}>
            <StatusSmartTag a={a} size={height >= 78 ? 'm' : 's'}  />
            <span style={{ flex: 1 }} />
            {conflict && <WIcon name="warning-triangle" size={13} color={WT.danger} style={{ flex: 'none' }} />}
            {convTag}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0, flex: 'none' }}>
            <span style={{ fontSize: 12, fontWeight: WT.wHead, color: nameColor, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1, minWidth: 0, textDecoration: cancelled ? 'line-through' : 'none' }}>{pt.name}</span>
            {flags.map(f => <FlagPill key={f.key} icon={f.icon} label={f.label} color={f.color} compact={flags.length > 1} />)}
            {a.note && <WIcon name="sticky-note" size={11} color={soft} style={{ flex: 'none' }} />}
          </div>
          {showPro && pro && height >= 92 && <div style={{ display: 'flex', minWidth: 0, flex: 'none' }}>{proName('100%', true)}</div>}
          {narrow ? (
            <>
              <div style={{ fontSize: 12, color: soft, fontWeight: WT.wEmph, whiteSpace: 'nowrap', flex: 'none', fontVariantNumeric: 'tabular-nums', overflow: 'hidden', textOverflow: 'ellipsis' }}>{timeRange}</div>
              <div style={{ display: 'flex', minWidth: 0, flex: 'none' }}><ProcTag a={a} compact mono={soft} /></div>
            </>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 'none' }}>
              <span style={{ fontSize: 12, color: soft, fontWeight: WT.wEmph, whiteSpace: 'nowrap', flex: 'none', fontVariantNumeric: 'tabular-nums' }}>{timeRange}</span>
              {height < 92 && proName('46%')}
              <div style={{ minWidth: 0, flex: 1, display: 'flex' }}><ProcTag a={a} compact mono={soft} /></div>
            </div>
          )}
        </>
      )}
    </button>
  );
}

// ---- Block (out-of-office — red hatch, prohibit icon) -----------------------
function BlockCard({ block, top, height, onOpen, fill }) {
  const rec = recurLabel(block);
  const tall = height > 30;
  return (
    <button onMouseDown={e => e.stopPropagation()} onPointerDown={e => e.stopPropagation()} onClick={() => onOpen && onOpen(block)} title={`Bloqueio · ${block.titulo || ''} ${block.start}–${block.end}${rec ? ' · ' + rec : ''}`} style={{
      ...(fill ? { position: 'relative', height: '100%', width: '100%' } : { position: 'absolute', top, height: Math.max(height, 16), left: 2, right: 2 }), textAlign: 'center',
      border: `1px solid ${WT.borderSub}`, borderRadius: WT.rS, cursor: 'pointer', overflow: 'hidden', zIndex: 3,
      background: 'repeating-linear-gradient(135deg,#f7f8f8,#f7f8f8 7px,#f3f5f5 7px,#f3f5f5 14px)',
      display: 'flex', flexDirection: tall ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', gap: tall ? 1 : 6, padding: tall ? '4px 8px' : '0 8px', fontFamily: WT.font,
    }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0, maxWidth: '100%' }}>
        <WIcon name="lock" size={11} color={WT.fg2} style={{ flex: 'none' }} />
        <span style={{ fontSize: 12, fontWeight: WT.wEmph, color: WT.fg2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{block.titulo || 'Bloqueio'}</span>
      </span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: WT.muted, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
        {block.allDay ? 'Dia inteiro' : `${block.start}–${block.end}`}
        {rec && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '0 4px', height: 14, borderRadius: WT.pill, background: WT.neutral, color: WT.fg2, fontWeight: WT.wEmph, fontSize: 12 }}><WIcon name="repeat" size={9} color={WT.fg2} />{rec}</span>}
      </span>
    </button>
  );
}

// ---- Grouped blocks (semanal multi-recurso): vários bloqueios sobrepostos → um bloco ----
function BlockGroupCard({ group, top, height, onOpen, fill }) {
  const tall = height > 34;
  const n = group.blocks.length;
  return (
    <button onMouseDown={e => e.stopPropagation()} onPointerDown={e => e.stopPropagation()} onClick={onOpen} title={`${n} bloqueios neste horário — clique para escolher qual editar`} style={{
      ...(fill ? { position: 'relative', height: '100%', width: '100%' } : { position: 'absolute', top, height: Math.max(height, 16), left: 2, right: 2 }), textAlign: 'center',
      border: `1px solid ${WT.borderSub}`, borderRadius: WT.rS, cursor: 'pointer', overflow: 'hidden', zIndex: 3,
      background: 'repeating-linear-gradient(135deg,#f7f8f8,#f7f8f8 7px,#f3f5f5 7px,#f3f5f5 14px)',
      display: 'flex', flexDirection: tall ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', gap: tall ? 2 : 6, padding: tall ? '5px 8px' : '0 8px', fontFamily: WT.font,
    }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0, maxWidth: '100%' }}>
        <WIcon name="layers" size={13} color={WT.fg2} style={{ flex: 'none' }} />
        <span style={{ fontSize: 12, fontWeight: WT.wHead, color: WT.fg2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{n} bloqueios</span>
      </span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: WT.muted, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
        {fmtMin(group.s)}–{fmtMin(group.e)}
      </span>
    </button>
  );
}

// ---- Interval (grade break — mandatory, same concept as block, orange) ------
function IntervalCard({ top, height, label, start, end, fill }) {
  const tall = height > 34;
  return (
    <div title={`${label || 'Intervalo'} (mandatório)${start ? ` · ${start}–${end}` : ''}`} style={{
      ...(fill ? { position: 'relative', height: '100%', width: '100%' } : { position: 'absolute', top, height: Math.max(height, 16), left: 2, right: 2 }),
      border: '1px solid #e2aa00', borderRadius: WT.rM, cursor: 'not-allowed', overflow: 'hidden',
      background: '#fff6ba',
      display: 'flex', flexDirection: tall ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', gap: tall ? 1 : 6, padding: '0 8px', fontFamily: WT.font,
    }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0, maxWidth: '100%' }}>
        <WIcon name="clock" size={12} color="#865200" style={{ flex: 'none' }} />
        {height > 16 && <span style={{ fontSize: 12, fontWeight: WT.wEmph, color: '#865200', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label || 'Intervalo'}</span>}
      </span>
      {tall && start && <span style={{ fontSize: 12, color: '#865200', fontVariantNumeric: 'tabular-nums' }}>{start}–{end}</span>}
    </div>
  );
}

// ---- Free-slot highlight ("somente horários livres") -----------------------
// pxPerMin + dur: o cursor escolhe o horário exato dentro da faixa (snap 5 min, limitado para caber a duração)
function FreeSlot({ top, height, s, e, onClick, pxPerMin, dur = 0, fill }) {
  const [hover, setHover] = React.useState(false);
  const [pick, setPick] = React.useState(null); // minuto sob o cursor
  const ref = React.useRef(null);
  const tall = height >= 40;
  const maxStart = Math.max(s, e - dur);
  const snap = ev => {
    if (!pxPerMin) return s;
    const y = ev.clientY - ref.current.getBoundingClientRect().top;
    const m = s + Math.round((y / pxPerMin) / 5) * 5;
    return Math.min(maxStart, Math.max(s, m));
  };
  const precise = pxPerMin && maxStart > s;
  return (
    <button ref={ref} onMouseDown={ev => ev.stopPropagation()} onPointerDown={ev => ev.stopPropagation()} onClick={ev => onClick(ref.current.getBoundingClientRect(), precise ? snap(ev) : s)}
      onMouseMove={ev => { if (precise) setPick(snap(ev)); }}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => { setHover(false); setPick(null); }}
      style={{
        ...(fill ? { position: 'relative', height: '100%', width: '100%' } : { position: 'absolute', top, height: Math.max(height, 16), left: 3, right: 3 }), zIndex: 3, textAlign: 'left',
        background: hover ? WT.accentSoftHover : WT.accentSoft, border: `1.5px solid ${WT.borderAccent}`,
        borderRadius: WT.rM, cursor: 'pointer', overflow: 'hidden', padding: tall ? '6px 9px' : '0 9px',
        display: 'flex', flexDirection: tall ? 'column' : 'row', alignItems: tall ? 'flex-start' : 'center', gap: tall ? 2 : 6,
        fontFamily: WT.font,
      }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: WT.wHead, color: WT.accent }}>
        <WIcon name="plus" size={13} color={WT.accent} /> Livre
      </span>
      <span style={{ fontSize: 12, color: WT.accent, opacity: 0.85, fontVariantNumeric: 'tabular-nums' }}>{fmtMin(s)}–{fmtMin(e)} · {e - s} min</span>
      {pick != null && (
        <span style={{ position: 'absolute', left: 0, right: 0, top: (pick - s) * pxPerMin, height: dur ? Math.max(dur * pxPerMin, 2) : 2, background: dur ? '#00000014' : WT.accent, borderTop: `2px solid ${WT.accent}`, borderRadius: 4, pointerEvents: 'none' }}>
          <span style={{ position: 'absolute', right: 6, top: -1, transform: 'translateY(-100%)', background: WT.accent, color: '#ffffff', fontSize: 12, fontWeight: WT.wHead, padding: '4px 8px', borderRadius: 4, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{fmtMin(pick)}{dur ? `–${fmtMin(pick + dur)}` : ''}</span>
        </span>
      )}
    </button>
  );
}

// ---- Ghost (empty) slot -----------------------------------------------------
function GhostSlot({ top, height, onClick, dropping, parallel, gutter = 0, s, dur }) {
  const [hover, setHover] = React.useState(false);
  const ref = React.useRef(null);
  const fire = () => onClick(ref.current ? ref.current.getBoundingClientRect() : null);
  const label = s != null ? `${fmtMin(s)}–${fmtMin(s + (dur || 0))}` : null;
  if (parallel) {
    // slot já ocupado — oferece criar em paralelo (mesmo horário) ocupando toda a linha livre.
    // zIndex baixo: os cards existentes (z4) cobrem onde estão; o realce aparece no espaço livre.
    return (
      <div ref={ref} onClick={fire} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
        title="Criar agendamento no mesmo horário (paralelo)"
        style={{
          position: 'absolute', top, height, right: 2, width: Math.max(gutter, 20), borderRadius: WT.rM, cursor: 'pointer', zIndex: 5,
          background: hover ? WT.accentSoftHover : WT.accentSoft, border: `1px dashed ${WT.borderAccent}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background .1s',
        }}>
        <WIcon name="plus" size={14} color={WT.accent} />
      </div>
    );
  }
  const tall = height >= 34;
  return (
    <div ref={ref} onClick={fire} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{
        position: 'absolute', top, height, left: 2, right: gutter + 2, borderRadius: WT.rM, cursor: 'pointer', overflow: 'hidden',
        background: dropping ? WT.accentSoft : (hover ? WT.accentSoft : 'transparent'),
        border: dropping ? `1.5px dashed ${WT.borderAccent}` : (hover ? `1px dashed ${WT.borderAccent}` : '1px solid transparent'),
        display: 'flex', flexDirection: tall ? 'column' : 'row', alignItems: tall ? 'flex-start' : 'center', justifyContent: (hover || dropping) ? 'flex-start' : 'center',
        gap: tall ? 1 : 6, padding: (hover || dropping) ? (tall ? '4px 9px' : '0 9px') : 0, transition: 'background .1s',
      }}>
      {(hover || dropping)
        ? <>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: WT.wHead, color: WT.accent, fontFamily: WT.font, whiteSpace: 'nowrap' }}>
              <WIcon name="plus" size={13} color={WT.accent} />Novo
            </span>
            {label && <span style={{ fontSize: 12, color: WT.accent, opacity: 0.85, fontFamily: WT.font, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{label}{dur ? ` · ${dur} min` : ''}</span>}
          </>
        : null}
    </div>
  );
}

// ---- Status select (cabeçalho do card de contexto) --------------------------
function StatusSelect({ a }) {
  const st = STATUS[a.status] || STATUS.marcado;
  const ref = React.useRef(null);
  const [open, setOpen] = React.useState(false);
  const [rect, setRect] = React.useState(null);
  const toggle = e => { e.stopPropagation(); if (ref.current) setRect(ref.current.getBoundingClientRect()); setOpen(o => !o); };
  const choose = (e, key) => { e.stopPropagation(); setOpen(false); if (window.__onSetStatus) window.__onSetStatus(a, key); };
  return (
    <button ref={ref} onClick={toggle} title="Alterar status"
      style={{ display: 'inline-flex', alignItems: 'center', gap: 8, height: 32, padding: '0 8px 0 8px', borderRadius: WT.rM, border: `1px solid ${WT.border}`, background: '#ffffff', boxShadow: WT.shEmphasis, cursor: 'pointer', fontFamily: WT.font, maxWidth: 190 }}>
      <WIcon name={st.icon} size={14} color={st.fg} strokeWidth={2.2} style={{ flex: 'none' }} />
      <span style={{ fontSize: 14, fontWeight: WT.wEmph, color: WT.fg, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{st.label}</span>
      <WIcon name="chevrons-up-down" size={13} color={WT.muted} style={{ flex: 'none' }} />
      {open && ReactDOM.createPortal(
        <div style={{ position: 'fixed', inset: 0, zIndex: 4000 }} onMouseDown={e => { e.stopPropagation(); setOpen(false); }} onClick={e => e.stopPropagation()}>
          <div onMouseDown={e => e.stopPropagation()} style={{ position: 'fixed', top: Math.min((rect ? rect.bottom : 0) + 5, window.innerHeight - 320), left: Math.min(rect ? rect.left : 0, window.innerWidth - 210), width: 196, maxHeight: 316, overflow: 'auto', background: WT.raised, border: `1px solid ${WT.border}`, borderRadius: WT.rM, boxShadow: WT.shPopout, padding: 4, fontFamily: WT.font }}>
            {STATUS_ORDER.map(key => {
              const s = STATUS[key]; const active = key === a.status; const why = !active && window.ruleStatusWhy ? ruleStatusWhy(a, key) : null;
              return (
                <button key={key} onClick={e => choose(e, key)} title={why || undefined} aria-disabled={!!why}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', textAlign: 'left', padding: '8px 8px', border: 'none', borderRadius: WT.rS, background: active ? WT.hover : 'transparent', cursor: why ? 'not-allowed' : 'pointer', fontFamily: WT.font, opacity: why ? 0.45 : 1 }}
                  onMouseEnter={e => { if (!active) e.currentTarget.style.background = WT.hover; }}
                  onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent'; }}>
                  <WIcon name={s.icon} size={14} color={s.fg} strokeWidth={2.2} style={{ flex: 'none' }} />
                  <span style={{ flex: 1, fontSize: 14, fontWeight: active ? WT.wHead : WT.wBody, color: WT.fg }}>{s.label}</span>
                  {active && <WIcon name="check" size={14} color={WT.accent} style={{ flex: 'none' }} />}
                </button>
              );
            })}
          </div>
        </div>, document.body)}
    </button>
  );
}

// ---- Link da telemedicina ----------------------------------------------------
// Link da Feegow: fica visível com o botão "Copiar link" para a clínica enviar ao paciente.
// Médico com telemedicina da Doctoralia: sem link na agenda; o paciente recebe pela notificação da Doctoralia.
function copyText(text) {
  const legacy = () => {
    const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta); return ok;
  };
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(() => true, legacy);
  return Promise.resolve(legacy());
}
const TELE_DOCTORALIA_TXT = 'Teleconsulta pela Doctoralia. O paciente recebe o link pelas notificações da Doctoralia.';
// aviso para agendamento ainda não salvo (agendamento rápido e drawer em criação)
function TeleNote({ proId, style }) {
  return (
    <div data-tele-note style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, color: WT.fg2, lineHeight: 1.45, ...style }}>
      <WIcon name="video" size={13} color={WT.accent} style={{ flex: 'none', marginTop: 2 }} />
      <span>{teleIntegrated(proId) ? TELE_DOCTORALIA_TXT : 'Teleconsulta. Depois de salvar, você pode copiar o link para enviar ao paciente.'}</span>
    </div>
  );
}
// bare = sem a linha de título (a drawer já tem o título da seção)
function TeleLink({ a, bare }) {
  const info = teleInfo(a);
  const [copied, setCopied] = React.useState(null); // null | 'ok' | 'erro'
  if (!info) return null;
  if (info.integrated) return (
    <div data-tele-integrated style={{ display: 'flex', alignItems: 'flex-start', gap: 12, fontSize: 14, color: WT.fg2, lineHeight: 1.45 }}>
      <WIcon name="video" size={15} color={WT.fg2} style={{ flex: 'none', marginTop: 3 }} />
      <span style={{ flex: 1, minWidth: 0 }}>{TELE_DOCTORALIA_TXT}</span>
    </div>
  );
  const copy = e => { if (e) e.stopPropagation(); copyText(info.url).then(ok => { setCopied(ok ? 'ok' : 'erro'); setTimeout(() => setCopied(null), 2500); }); };
  return (
    <div data-tele-link style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {!bare && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 14, color: WT.fg }}>
          <WIcon name="video" size={15} color={WT.fg2} style={{ flex: 'none' }} />
          <span style={{ flex: 1, minWidth: 0 }}>Link da telemedicina</span>
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingLeft: bare ? 0 : 27 }}>
        <span data-tele-url title={info.url} style={{ flex: 1, minWidth: 0, height: 32, lineHeight: '30px', boxSizing: 'border-box', padding: '0 8px', borderRadius: WT.rM, background: WT.inset, border: `1px solid ${WT.border}`, fontSize: 12, color: WT.fg2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', userSelect: 'all' }}>{info.url.replace('https://', '')}</span>
        <WButton variant="default" leadingIcon={copied === 'ok' ? 'check' : 'copy'} label={copied === 'ok' ? 'Copiado' : 'Copiar link'} onClick={copy} style={{ flex: 'none' }} />
      </div>
      {copied === 'erro' && <span data-tele-erro style={{ fontSize: 12, color: WT.danger, paddingLeft: bare ? 0 : 27 }}>Não foi possível copiar. Selecione o link e copie manualmente.</span>}
    </div>
  );
}

// ---- Context card (M6) ------------------------------------------------------
function ContextCard({ a, onClose, anchorRect, onCheckin, onReschedule, onCancel, onOpen, onRetorno }) {
  const pt = patientById(a.pt) || { name: a.pt };
  const t = apptColors(a); const st = STATUS[a.status];
  const canEdit = permOf('edit');
  // retorno: só na consulta Atendida cujo procedimento oferece retorno e que ainda está no período
  const retInfo = retEnabled() ? retOriginInfo(a, TODAY) : null;
  const showRetorno = !!retInfo && retInfo.state === 'valido' && permOf('book');
  const retLbl = !window.__mvp ? retLabel(a) : null;
  const retStateTxt = retInfo && ({ valido: `Período de retorno até ${retFmt(retInfo.until)}`, usado: retInfo.used ? `Retorno agendado para ${retFmt(retInfo.used.date)}` : 'Retorno agendado', faltou: retInfo.used ? `Faltou ao retorno de ${retFmt(retInfo.used.date)}` : 'Faltou ao retorno', vencido: `Período de retorno encerrado em ${retFmt(retInfo.until)}` })[retInfo.state];
  const pro = PROS.find(p => p.id === a.pro) || EQUIP.find(e => e.id === a.pro) || {};
  const end = fmtMin(toMin(a.start) + a.dur);
  const Row = ({ icon, children }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 14, color: WT.fg }}>
      <WIcon name={icon} size={15} color={WT.muted} style={{ flex: 'none' }} />
      <span style={{ flex: 1, minWidth: 0 }}>{children}</span>
    </div>
  );
  const list = apptProcList(a);
  const Sec = ({ children, first }) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '12px 16px', borderTop: first ? 'none' : `1px solid ${WT.borderSub}` }}>{children}</div>
  );
  const MetaRow = ({ icon, children, right, color }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 14, color: color || WT.fg, minWidth: 0 }}>
      <WIcon name={icon} size={15} color={WT.fg2} style={{ flex: 'none' }} />
      <span style={{ flex: 1, minWidth: 0 }}>{children}</span>
      {right && <span style={{ flex: 'none', fontSize: 14, color: WT.muted, fontVariantNumeric: 'tabular-nums' }}>{right}</span>}
    </div>
  );
  const ns = notifSummary(a);
  return (
    <WPopover anchorRect={anchorRect} onClose={onClose} width={340}>
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'auto' }}>
        {/* cabeçalho: status editável + ações */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 12px 0 16px' }}>
          <StatusSelect a={a} />
          <span style={{ flex: 1 }} />
          {canEdit && <WIconButton name="x-circle" dim={30} onClick={() => onCancel(a)} title="Cancelar ou excluir agendamento" color={WT.dangerFill} />}
          <WIconButton name={canEdit ? 'pencil' : 'eye'} dim={30} onClick={() => onOpen(a)} title={canEdit ? 'Editar agendamento' : 'Ver agendamento (somente leitura)'} />
          <WIconButton name="x" dim={30} onClick={onClose} title="Fechar" />
        </div>

        {/* identidade */}
        <div style={{ padding: '8px 16px 16px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={{ fontSize: 24, fontWeight: WT.wXbold, color: WT.fg, letterSpacing: '-.01em', lineHeight: 1.2 }}>{pt.name}</span>
          {pt.phone && <span style={{ fontSize: 14, color: WT.fg2, fontVariantNumeric: 'tabular-nums' }}>{pt.phone}</span>}
          {(pt.firstVisit || a.fitIn || a.paid || (pt.priority && PRIORITIES[pt.priority])) && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
              {pt.firstVisit && <WBadge type="accent">1ª vez</WBadge>}
              {pt.priority && PRIORITIES[pt.priority] && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, height: 22, padding: '0 8px', borderRadius: WT.pill, background: '#ffffff', border: `1px solid ${FLAG_VIOLET}`, color: FLAG_VIOLET, fontSize: 12, fontWeight: WT.wHead }}>
                  <WIcon name={PRIORITIES[pt.priority].icon} size={13} color={FLAG_VIOLET} strokeWidth={2.5} />{PRIORITIES[pt.priority].label}
                </span>
              )}
              {a.fitIn && <WBadge type="warning" icon="git-merge">Encaixe</WBadge>}
              {a.series && <WBadge type="accent" icon="repeat">Recorrente</WBadge>}
              {a.paid && <WBadge type="success" icon="banknote">Pago</WBadge>}
            </div>
          )}
        </div>

        {/* horário · procedimentos · profissional */}
        <Sec>
          <MetaRow icon="clock" right={`(${a.dur} min)`}>{fmtMin(toMin(a.start))} <span style={{ color: WT.muted }}>→</span> {end}</MetaRow>
          {a.series && <MetaRow icon="repeat" right={a.seriesSeq ? `${a.seriesSeq.i}/${a.seriesSeq.n}` : null}>{rcLabel(a.seriesRule)}</MetaRow>}
          <div style={{ display: 'flex', gap: 12 }}>
            <WIcon name="stethoscope" size={15} color={WT.fg2} style={{ flex: 'none', marginTop: 3 }} />
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(list.length ? list : [{ name: apptProcName(a), dur: a.dur }]).map((p, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: WT.fg, minWidth: 0 }}>
                  <span style={{ width: 11, height: 11, borderRadius: 4, background: (p.color || t.bar), flex: 'none' }} />
                  <span style={{ flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</span>
                  <span style={{ flex: 'none', fontSize: 14, color: WT.muted, fontVariantNumeric: 'tabular-nums' }}>{p.dur} min</span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 14, color: WT.fg }}>
            <WProfileAvatar src={pro.photo} size={20} icon={pro.spec ? 'user-round' : 'activity'} />
            <span style={{ flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{pro.short || pro.name}</span>
          </div>
          {retLbl && <MetaRow icon="rotate-ccw" color={WT.accent}>{retLbl}</MetaRow>}
          {retStateTxt && <MetaRow icon="rotate-ccw" color={retInfo.state === 'valido' ? WT.fg : WT.fg2}>{retStateTxt}</MetaRow>}
          {a.note && <MetaRow icon="sticky-note" color={WT.fg2}>{a.note}</MetaRow>}
          {a.reason && a.status === 'cancelado' && <MetaRow icon="info" color={WT.danger}>{a.reason}</MetaRow>}
          {a.reason && (a.status === 'remarcado' || a.rescheduledFrom) && <MetaRow icon="calendar-clock" color={STATUS.remarcado.fg}>{a.reason}</MetaRow>}
        </Sec>

        {/* telemedicina: link para copiar (Feegow) ou aviso de envio pela Doctoralia */}
        {teleInfo(a) && !['cancelado', 'remarcado'].includes(a.status) && <Sec><TeleLink a={a} /></Sec>}

        {/* convênio · cobrança */}
        <Sec>
          {window.__ed && window.__ed.conv && <MetaRow icon="shield-check">{a.plano ? a.conv : 'Particular'}</MetaRow>}
          {!(window.__ed && window.__ed.conv && a.plano) && <MetaRow icon="banknote">{a.price ? brl(a.price) : 'Sem cobrança'}{!a.plano && a.tabela && tabelaName(a.tabela) ? <span data-card-tabela style={{ color: WT.fg2 }}> · Tabela {tabelaName(a.tabela)}</span> : null}</MetaRow>}
        </Sec>

        {/* notificações */}
        {ns.total > 0 && (() => {
          const ok = ns.received > 0;
          const color = ns.failed && !ok ? WT.danger : WT.fg;
          const icon = ns.failed && !ok ? 'bell-off' : (ok ? 'bell-ring' : 'bell');
          const text = ok
            ? `${ns.received} notificaç${ns.received > 1 ? 'ões recebidas' : 'ão recebida'}`
            : (ns.sent > 0 ? 'Enviada(s), sem confirmação de recebimento' : `${ns.scheduled} notificação${ns.scheduled > 1 ? 's' : ''} agendada${ns.scheduled > 1 ? 's' : ''}`);
          return <Sec><MetaRow icon={icon} color={color} right={ok && ns.scheduled > 0 ? `+${ns.scheduled}` : null}>{text}{ns.confirmed ? ' · presença confirmada' : ''}</MetaRow></Sec>;
        })()}

        {/* ações */}
        {(canEdit || showRetorno) && (
          <div style={{ display: 'grid', gridTemplateColumns: canEdit && showRetorno ? '1fr 1fr' : '1fr', gap: 8, padding: 12, borderTop: `1px solid ${WT.borderSub}` }}>
            {canEdit && <WButton variant="default" leadingIcon="calendar-clock" label="Remarcar" onClick={() => onReschedule(a)} />}
            {showRetorno && <WButton variant="default" leadingIcon="rotate-ccw" label="Agendar retorno" onClick={() => onRetorno && onRetorno(a)} />}
          </div>
        )}
        {!canEdit && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', borderTop: `1px solid ${WT.borderSub}`, fontSize: 12, color: WT.muted }}>
            <WIcon name="lock" size={13} color={WT.muted} style={{ flex: 'none' }} />Somente leitura · sem permissão para editar
          </div>
        )}
      </div>
    </WPopover>
  );
}

Object.assign(window, { laneLayout, apptType, apptProcName, StatusSmartTag, ProcTag, AppointmentCard, BlockCard, BlockGroupCard, IntervalCard, FreeSlot, GhostSlot, ContextCard, StatusSelect, TeleLink, TeleNote, copyText });
