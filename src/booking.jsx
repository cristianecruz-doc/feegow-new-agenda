/* ============================================================================
   Feegow — New Agenda · Booking (Google-Calendar-style two-tier)
   QuickCreatePopover → BookingForm (config-driven, no-data-wipe) in
   drawer / modal / sheet (Tweak: bookingFlow).  Spec §6.6 + §10.
   ============================================================================ */

const CONTACT_FIELDS = ['Tel1', 'Cel1', 'Email1'];
const SEXO_OPTS = ['Feminino', 'Masculino', 'Outro'];
const ORIGEM_OPTS = ['Indicação', 'Google', 'Instagram', 'Convênio', 'Retorno', 'Passagem'];
// opções do campo Tabela particular: só as tabelas que valem para o profissional
const tabelaOpts = (proId, required) => [...(required ? [] : [{ value: '', label: 'Sem tabela · valor do cadastro' }]), ...tabelasFor(proId).map(t => ({ value: t.id, label: t.name }))];
// preço do procedimento na lista de busca: com tabela, o valor da tabela em destaque (o do cadastro fica na dica)
function ProcPrice({ id, tabela, proId }) {
  const base = (PROCS[id] || {}).price || 0; const v = procPrice(id, tabela, proId);
  if (!v && !base) return null;
  const changed = !!tabela && v !== base;
  return <span data-proc-price={id} title={changed ? `Valor do cadastro: ${brl(base)}` : undefined} style={{ whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', ...(changed ? { color: WT.fg, fontWeight: WT.wEmph } : null) }}> · {brl(v)}</span>;
}

// ---- Duração do agendamento: soma dos procedimentos, com edição manual ------
// auto = soma dos procedimentos (ou intervalo da grade); value = minutos digitados (null = automático)
const DUR_MIN = 5, DUR_MAX = 999;
function DurEdit({ auto, value, onChange }) {
  const [editing, setEditing] = React.useState(false);
  const [txt, setTxt] = React.useState('');
  const skip = React.useRef(false);
  const dur = value || auto;
  const n = /^\d+$/.test(txt) ? parseInt(txt, 10) : NaN;
  const bad = !(n >= DUR_MIN && n <= DUR_MAX);
  const open = () => { skip.current = false; setTxt(String(dur || '')); setEditing(true); };
  const commit = () => { if (skip.current || bad) return; skip.current = true; onChange(n === auto ? null : n); setEditing(false); };
  if (editing) return (
    <span data-dur-editing style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
      <input data-dur-input autoFocus value={txt} inputMode="numeric" aria-label="Duração em minutos" onFocus={e => e.target.select()}
        onChange={e => setTxt(e.target.value.replace(/\D/g, '').slice(0, 3))} onBlur={commit}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); commit(); } if (e.key === 'Escape') { e.stopPropagation(); skip.current = true; setEditing(false); } }}
        style={{ width: 52, height: 28, padding: '0 8px', borderRadius: WT.rM, border: `1px solid ${bad ? WT.borderDanger : WT.accent}`, outline: 'none', font: `${WT.wBody} 14px ${WT.font}`, color: WT.fg, textAlign: 'right', fontVariantNumeric: 'tabular-nums', background: '#ffffff' }} />
      <span>min</span>
      <WIconButton name="check" dim={28} size={14} title="Confirmar duração" color={bad ? WT.muted : WT.accent} onClick={commit} />
      {bad && <span data-dur-error style={{ color: WT.danger }}>De {DUR_MIN} a {DUR_MAX} min</span>}
    </span>
  );
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>
      <span data-dur style={value ? { color: WT.fg, fontWeight: WT.wEmph } : null}>{dur} min</span>
      {value ? <span data-dur-manual style={{ color: WT.muted }}>(editado)</span> : null}
      <WIconButton name="pencil" dim={24} size={13} title="Editar duração" onClick={open} />
      {value ? <WIconButton name="rotate-ccw" dim={24} size={13} title={`Voltar ao tempo dos procedimentos (${auto} min)`} onClick={() => onChange(null)} /> : null}
    </span>
  );
}

// ---- Multi-procedure picker (chips + add dropdown + running total) ----------
// onDur ligado: o resumo aparece desde o 1º procedimento e a duração ganha o botão de editar
function ProcMultiSelect({ value, onChange, options, error, label, required, hint, compact, tabela, proId, prices, dur, autoDur, onDur }) {
  const sel = value || [];
  const avail = options.filter(p => !sel.includes(p.id));
  const totalDur = sel.reduce((s, id) => s + ((PROCS[id] || {}).dur || 0), 0);
  const totalPrice = procsPrice(sel, tabela, proId);
  const [q, setQ] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const matches = (q ? avail.filter(p => p.name.toLowerCase().includes(q.toLowerCase()) || (TYPES[p.type] || {}).label.toLowerCase().includes(q.toLowerCase())) : avail).slice(0, 8);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {!compact && <WLabel required={required}>{label}{hint ? <span style={{ fontWeight: WT.wBody, color: WT.muted }}> · {hint}</span> : null}</WLabel>}
      {sel.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {sel.map(id => { const p = PROCS[id]; if (!p) return null; const tc = TYPES[p.type]; return (
            <span key={id} data-proc-chip={id} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, maxWidth: '100%', padding: '4px 8px 4px 8px', borderRadius: 999, background: tc.bg || WT.inset, border: `1px solid ${WT.border}`, fontSize: 12, color: WT.fg }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: tc.fg, flex: 'none' }} />
              <span style={{ minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={p.name}>{p.name}</span><span style={{ flex: 'none', whiteSpace: 'nowrap', color: WT.muted }}>· {p.dur}min{prices && procPrice(id, tabela, proId) ? <span data-chip-price={id} style={{ color: WT.fg, fontVariantNumeric: 'tabular-nums' }}> · {brl(procPrice(id, tabela, proId))}</span> : null}</span>
              <button onClick={() => onChange(sel.filter(x => x !== id))} style={{ display: 'inline-flex', border: 'none', background: 'transparent', cursor: 'pointer', padding: 4, borderRadius: '50%', color: WT.muted }} onMouseEnter={e => e.currentTarget.style.background = WT.hover} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}><WIcon name="x" size={13} /></button>
            </span>
          ); })}
        </div>
      )}
      {avail.length > 0 && (
        <div style={{ position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, height: compact ? 32 : 44, padding: '0 8px', borderRadius: WT.rM, border: `1px solid ${error ? WT.borderDanger : WT.border}`, background: '#ffffff' }}>
            <WIcon name="search" size={16} />
            <input value={q} placeholder={sel.length ? 'Buscar e adicionar procedimento…' : 'Digite para buscar o procedimento…'}
              onChange={e => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 140)}
              style={{ border: 'none', outline: 'none', font: `${WT.wBody} 14px ${WT.font}`, flex: 1, background: 'transparent', color: WT.fg, minWidth: 0 }} />
            <WIcon name="chevron-down" size={15} />
          </div>
          {error && <span style={{ fontSize: 12, color: WT.danger }}>{error}</span>}
          {open && (
            <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 4, zIndex: 50, background: '#ffffff', border: `1px solid ${WT.border}`, borderRadius: WT.rM, boxShadow: WT.shPopout, overflow: 'hidden', maxHeight: 260, overflowY: 'auto' }}>
              {tabela && matches.length > 0 && <div data-proc-tabela style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 8px', fontSize: 12, color: WT.fg2, background: WT.inset, borderBottom: `1px solid ${WT.borderSub}` }}><WIcon name="table" size={13} color={WT.fg2} />Valores da tabela {tabelaName(tabela)}</div>}
              {matches.length === 0 && <div style={{ padding: 12, fontSize: 14, color: WT.muted }}>Nenhum procedimento encontrado.</div>}
              {matches.map(p => { const tc = TYPES[p.type]; return (
                <button key={p.id} onMouseDown={() => { onChange([...sel, p.id]); setQ(''); }} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', padding: '8px 8px', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left', fontFamily: WT.font }} onMouseEnter={e => e.currentTarget.style.background = WT.hover} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: tc.fg, flex: 'none' }} />
                  <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', fontSize: 14, color: WT.fg, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</span><span style={{ display: 'block', fontSize: 12, color: WT.muted }}>{tc.label} · {p.dur} min<ProcPrice id={p.id} tabela={tabela} proId={proId} /></span></span>
                  <WIcon name="plus" size={15} color={WT.accent} />
                </button>
              ); })}
              {q && avail.length > matches.length && <div style={{ padding: '8px 8px', fontSize: 12, color: WT.muted, borderTop: `1px solid ${WT.borderSub}` }}>Refine a busca para ver mais resultados</div>}
            </div>
          )}
        </div>
      )}
      {(onDur ? sel.length > 0 : sel.length > 1) && (
        <div data-proc-summary style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, fontSize: 12, color: WT.fg2, padding: '4px 4px 0' }}>
          <WIcon name="layers" size={13} color={WT.accent} />
          <strong style={{ fontWeight: WT.wEmph, color: WT.fg }}>{sel.length} {sel.length === 1 ? 'procedimento' : 'procedimentos'}</strong>
          <span>·</span>
          {onDur ? <DurEdit auto={autoDur != null ? autoDur : totalDur} value={dur} onChange={onDur} /> : <span>{totalDur} min</span>}
          {totalPrice ? <span>· {brl(totalPrice)}</span> : null}
        </div>
      )}
    </div>
  );
}

// ---- Patient autocomplete ---------------------------------------------------
function PatientAutocomplete({ value, onSelect, onNew, error, autoFocus, compact, locked }) {
  const H = compact ? 32 : 44;
  const [q, setQ] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const sel = value ? (patientById(value.patientId) || { name: value.patientName }) : null;
  // paciente definido de fora (ex.: escolhido na lista de espera) fecha a busca e mostra o chip
  React.useEffect(() => { if (value) { setOpen(false); setQ(''); } }, [value && (value.patientId || value.patientName)]);
  const matches = q ? PATIENTS.filter(p => p.name.toLowerCase().includes(q.toLowerCase())).slice(0, 6) : [];
  if (sel && !open) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {!compact && <WLabel required>Paciente</WLabel>}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: H, padding: compact ? '3px 6px 3px 8px' : '6px 8px 6px 10px', borderRadius: WT.rM, border: `1px solid ${WT.border}`, background: '#ffffff' }}>
          <WAvatar initials={(sel.name || '?').split(' ').map(w => w[0]).slice(0, 2).join('')} size={28} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 14, fontWeight: WT.wEmph, color: WT.fg }}>{sel.name}</span>
              {value.isNew && <WBadge type="accent">novo</WBadge>}
              {sel.firstVisit && <WBadge type="accent" icon="sparkles">1ª vez</WBadge>}
              {sel.priority && PRIORITIES[sel.priority] && <WBadge type="warning" icon={PRIORITIES[sel.priority].icon}>{PRIORITIES[sel.priority].label}</WBadge>}
            </div>
            {sel.phone && <div style={{ fontSize: 12, color: WT.muted }}>{sel.phone}{cfgGet('CPFBuscaPaciente') && sel.id ? ` · CPF ${cpfOf(sel)}` : ''}</div>}
          </div>
          {!locked && <WIconButton name="x" dim={28} onClick={() => { onSelect(null); setQ(''); setOpen(true); }} />}
        </div>
      </div>
    );
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, position: 'relative' }}>
      {!compact && <WLabel required>Paciente</WLabel>}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, height: H, padding: '0 8px', borderRadius: WT.rM, border: `1px solid ${error ? WT.borderDanger : WT.border}`, background: '#ffffff' }}>
        <WIcon name="search" size={16} />
        <input autoFocus={autoFocus} value={q} placeholder="Buscar paciente…"
          onChange={e => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
          style={{ border: 'none', outline: 'none', font: `${WT.wBody} 14px ${WT.font}`, flex: 1, background: 'transparent', color: WT.fg, minWidth: 0 }} />
      </div>
      {error && <span style={{ fontSize: 12, color: WT.danger }}>{error}</span>}
      {open && q && (
        <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 4, zIndex: 50, background: '#ffffff', border: `1px solid ${WT.border}`, borderRadius: WT.rM, boxShadow: WT.shPopout, overflow: 'hidden' }}>
          {matches.length === 0 && (
            <div style={{ padding: '8px 12px', fontSize: 14, color: WT.muted }}>Nenhum paciente encontrado.</div>
          )}
          {matches.map(p => (
            <button key={p.id} onMouseDown={() => { onSelect({ patientId: p.id, patientName: p.name, isNew: false }); setOpen(false); }} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', padding: '8px 8px', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left', fontFamily: WT.font }} onMouseEnter={e => e.currentTarget.style.background = WT.hover} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
              <WAvatar initials={p.name.split(' ').map(w => w[0]).slice(0, 2).join('')} size={28} />
              <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 14, color: WT.fg }}>{p.name}</div><div style={{ fontSize: 12, color: WT.muted }}>{p.phone} · {p.conv}</div>{cfgGet('CPFBuscaPaciente') && <div style={{ fontSize: 12, color: WT.muted, fontVariantNumeric: 'tabular-nums' }}>CPF {cpfOf(p)}</div>}</div>
              {p.firstVisit && <WBadge type="accent">1ª vez</WBadge>}
            </button>
          ))}
          {q && (
            <button onMouseDown={() => { onNew(q); setOpen(false); }} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', padding: '8px', border: 'none', borderTop: `1px solid ${WT.borderSub}`, background: WT.inset, cursor: 'pointer', textAlign: 'left', fontFamily: WT.font }}>
              <span style={{ width: 32, height: 32, borderRadius: '50%', background: WT.accentSoft, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><WIcon name="user-plus" size={15} color={WT.accent} /></span>
              <span style={{ fontSize: 14, fontWeight: WT.wEmph, color: WT.accent }}>Novo paciente: "{q}"</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ---- Quick-create popover (Tier 1) ------------------------------------------
function QuickCreatePopover({ ctx, anchorRect, onClose, onMore, onSave, onDraft }) {
  const [proId, setProId] = React.useState(ctx.proId);
  const pro = PROS.find(p => p.id === proId) || PROS[0];
  const proOptions = ctx.proOptions && ctx.proOptions.length ? ctx.proOptions : PROS.map(p => p.id);
  const [patient, setPatient] = React.useState(null);
  const [procIds, setProcIds] = React.useState([]);
  const [durMan, setDurMan] = React.useState(null); // duração digitada (null = tempo dos procedimentos)
  const [time, setTime] = React.useState(ctx.time);
  const [pay, setPay] = React.useState('particular'); // 'particular' | 'convenio'
  const [conv, setConv] = React.useState('');
  const [matricula, setMatricula] = React.useState('');
  const [tel, setTel] = React.useState('');
  const [parentesco, setParentesco] = React.useState('Próprio paciente');
  const [prepaid, setPrepaid] = React.useState(false);
  const [err, setErr] = React.useState({});
  const [extra, setExtra] = React.useState({}); // campos adicionais obrigatórios preenchidos aqui
  // equipamento (Expansion): vem da coluna da visão de Equipamentos ou do equipamento padrão do procedimento
  const edEquip = !!(window.__ed && window.__ed.equip);
  const [equip, setEquip] = React.useState(ctx.equip || '');
  const [showEquip, setShowEquip] = React.useState(!!ctx.equip);
  const defEquipId = procIds.map(id => (PROCS[id] || {}).reqEquip).find(Boolean) || null;
  React.useEffect(() => { if (edEquip && defEquipId && !equip) { setEquip(defEquipId); setShowEquip(true); } }, [defEquipId]);
  // regras vindas das Configurações da Agenda
  const ptRec = patient && patient.patientId ? patientById(patient.patientId) : null;
  // campos adicionais: aqui só os obrigatórios que o cadastro do paciente ainda não tem; os opcionais ficam em Mais opções
  const campos = camposCfg();
  const telReq = campos.obrigar.includes('Cel1');
  const reqExtra = patient ? campos.obrigar.filter(f => f !== 'Cel1' && f !== 'Tabela' && PATIENT_FIELDS[f] && !patientKnown(ptRec, f)) : [];
  // tabela particular (só Feegow): vem da ficha do paciente; aqui o campo só aparece quando é obrigatório
  const tabOn = campos.exibir.includes('Tabela');
  const tabReq = campos.obrigar.includes('Tabela');
  const [tabela, setTabela] = React.useState(ctx.tabela || '');
  const tab = tabOn && pay === 'particular' && tabelaValid(tabela, proId) ? tabela : '';
  React.useEffect(() => { const t = tabOn && ptRec ? (ptRec.tabela || '') : ''; setTabela(t && tabelaValid(t, proId) ? t : ''); setErr(s => ({ ...s, tabela: undefined })); }, [patient && patient.patientId]);
  const cardExpired = !!(ptRec && ptRec.cardExp) && pay === 'convenio';
  const requireValidCard = cfgGet('validadeconveniovencido');
  const faltasTh = cfgGet('QuantidadeFaltasPagtoPrevio');
  const noShows = (ptRec && ptRec.noShows) || 0;
  const needPrepay = faltasTh > 0 && noShows >= faltasTh;
  const askParentesco = cfgGet('ExibirParentescoPacienteAgendar');
  const totalDur = procIds.reduce((s, id) => s + ((PROCS[id] || {}).dur || 0), 0);
  const autoDur = totalDur || gradeSlotAt(proId, ctx.date, time) || 30;
  const effDur = durMan || autoDur;
  const totalPrice = procsPrice(procIds, tab, proId);
  const grade = gradeAt(proId, ctx.date, time);
  // procedimentos permitidos pela grade do médico nesse horário
  const allowedProcs = grade && grade.procs ? PROC_LIST.filter(p => grade.procs.includes(p.id)) : PROC_LIST;
  // retorno: aviso ao escolher o paciente; procedimento do tipo Retorno pede a origem no formulário completo
  const qOrigins = retEnabled() && patient && patient.patientId ? retOrigins(patient.patientId, ctx.date) : [];
  const qSelRet = retEnabled() && procIds.some(isRetProc);
  // pre-fill payment from the selected patient's default convênio
  React.useEffect(() => {
    const p = patient && patient.patientId ? patientById(patient.patientId) : null;
    if (p) { if (p.conv && p.conv !== 'Particular') { setPay('convenio'); setConv(p.conv); } else setPay('particular'); setTel(p.phone || ''); }
    else setTel('');
  }, [patient && patient.patientId]);
  // clear incompatible procedures when the grade changes
  React.useEffect(() => { if (grade && grade.procs) setProcIds(ids => ids.filter(id => grade.procs.includes(id))); }, [time]);
  // mantém o placeholder no grid sincronizado com horário + duração em criação
  React.useEffect(() => { onDraft && onDraft({ time, dur: effDur }); }, [time, effDur]);
  const equipInUse = edEquip && equip ? equipBusy(equip, ctx.date, time, effDur) : null;
  const [wlSrc, setWlSrc] = React.useState(null); // entrada da lista de espera escolhida aqui
  const [recur, setRecur] = React.useState(null); // regra de recorrência (null = não se repete)
  const [wlOpen, setWlOpen] = React.useState(false); const wlBtnRef = React.useRef(null);
  const wlCands = React.useMemo(() => {
    const h = window.__waitHints; if (!h || !h.entries) return [];
    const g = gradeAt(ctx.proId, ctx.date, ctx.time);
    return h.entries.filter(e => !g || !g.procs || g.procs.includes(e.proc));
  }, [ctx.proId, ctx.date, ctx.time]);
  const save = () => {
    if (qSelRet && patient) { onMore({ ...ctx, patient, procIds, time, dur: durMan, tabela: pay === 'particular' ? tab : undefined }); return; }
    const e = {};
    if (!patient) e.patient = 'Selecione um paciente';
    if (!proId) e.pro = 'Selecione o profissional';
    if (equipInUse) e.equip = equipBusyText(equipInUse);
    if (telReq && !tel.trim()) e.tel = 'Celular é obrigatório para agendar';
    reqExtra.forEach(f => { if (!(extra[f] || '').toString().trim()) e['pac_' + f] = 'Obrigatório'; });
    if (tabReq && pay === 'particular' && !tab) e.tabela = 'Selecione a tabela particular';
    if (!procIds.length) e.proc = 'Selecione ao menos um procedimento';
    if (pay === 'convenio' && !conv) e.conv = 'Selecione o convênio';
    if (pay === 'convenio' && conv && grade && grade.convenios && !grade.convenios.includes(conv)) e.conv = 'Convênio não atendido nesta grade';
    if (pay === 'convenio' && conv && !matricula.trim()) e.matricula = 'Informe a matrícula da carteirinha';
    if (cardExpired && requireValidCard) e.conv = `Carteirinha vencida em ${ptRec.cardExp} — atualize o cadastro para agendar por convênio`;
    if (needPrepay && !prepaid) e.prepay = 'Confirme o pagamento antecipado para agendar';
    if (Object.keys(e).length) { setErr(e); return; }
    onSave({ ...ctx, proId, patient, procIds, time, equip: edEquip ? (equip || null) : null, payPlano: pay === 'convenio', payConv: pay === 'convenio' ? conv : 'Particular', tabela: tab || null, wlId: wlSrc && wlSrc.id, recur, dur: durMan });
  };
  return (
    <WPopover anchorRect={anchorRect} onClose={onClose} width={340}>
      <div style={{ display: 'flex', alignItems: 'center', padding: '8px 8px 8px 16px', borderBottom: `1px solid ${WT.borderSub}`, flex: 'none' }}>
        <span style={{ flex: 1, fontSize: 16, fontWeight: WT.wHead, color: WT.fg }}>Novo agendamento</span>
        <WIconButton name="x" dim={28} onClick={onClose} />
      </div>
      <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, flex: 1, minHeight: 0, overflow: 'auto' }}>
        {ctx.fromEquip ? (
          <WSelect label="Profissional" required value={proId} onChange={v => { setProId(v); setErr(s => ({ ...s, pro: undefined })); }} size="l" placeholder="Selecione o profissional" error={err.pro}
            options={proOptions.map(id => { const p = PROS.find(x => x.id === id); return { value: id, label: `${p.name} · ${p.spec}` }; })} />
        ) : ctx.pickPro ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ flex: 1 }}>
              <WSelect value={proId} onChange={v => { setProId(v); setErr(s => ({ ...s, pro: undefined })); }} size="l" placeholder="Selecione o profissional" error={err.pro}
                options={proOptions.map(id => { const p = PROS.find(x => x.id === id); const free = !!gradeAt(id, ctx.date, time); return { value: id, label: ctx.fromEquip ? `${p.name} · ${p.spec}` : `${p.name}${free ? '' : ' — sem grade neste horário'}` }; })} />
            </div>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, color: WT.fg2, whiteSpace: 'nowrap' }}><WIcon name="calendar" size={14} /> {fmtShortDate(ctx.date)}</span>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: WT.fg2 }}>
            <WIcon name="user-round" size={14} color={pro.color} /> {pro.name}
            <span style={{ flex: 1 }} />
            <WIcon name="calendar" size={14} /> {fmtShortDate(ctx.date)}
          </div>
        )}
        {grade && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 8px', borderRadius: WT.rM, background: grade.color + '2e', borderLeft: `3px solid ${grade.color}` }}>
            <span style={{ fontSize: 12, fontWeight: WT.wHead, color: grade.color }}>{grade.label || 'Disponível'}</span>
            <span style={{ fontSize: 12, color: WT.fg2 }}>{grade.start}–{grade.end} · intervalo {grade.slotMin} min</span>
          </div>
        )}
        {wlSrc && (() => { const p = patientById(wlSrc.pt) || { name: wlSrc.pt }; return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 8px', borderRadius: WT.rM, background: WT.accentSoft, fontSize: 12, color: WT.accent }}>
            <WIcon name="clipboard-list" size={13} color={WT.accent} />
            <span style={{ flex: 1 }}>{p.name} sai da lista de espera ao salvar.</span>
            <WIconButton name="x" dim={22} title="Desfazer" onClick={() => { setWlSrc(null); setPatient(null); setProcIds([]); }} />
          </div>
        ); })()}
        {/* Paciente + atalho da lista de espera (ícone abre os pacientes que esperam por esta agenda) */}
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <PatientAutocomplete value={patient} onSelect={p => { setPatient(p); setWlSrc(null); }} onNew={name => { setPatient({ patientName: name, isNew: true }); setWlSrc(null); }} error={err.patient} autoFocus />
          </div>
          {wlCands.length > 0 && !wlSrc && (
            <span style={{ position: 'relative', flex: 'none', marginBottom: err.patient ? 22 : 0 }}>
              <button ref={wlBtnRef} onClick={() => setWlOpen(o => !o)} title={`${wlCands.length} na lista de espera para esta agenda`}
                style={{ width: 44, height: 44, borderRadius: WT.rM, border: `1px solid ${wlOpen ? WT.borderAccent : WT.border}`, background: wlOpen ? WT.accentSoft : '#ffffff', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                <WIcon name="clipboard-list" size={18} color={WT.accent} />
              </button>
              <span style={{ position: 'absolute', top: -5, right: -5, minWidth: 17, height: 17, padding: '0 4px', borderRadius: 999, background: WT.accentFill, color: '#ffffff', fontSize: 12, fontWeight: WT.wXbold, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontVariantNumeric: 'tabular-nums' }}>{wlCands.length}</span>
            </span>
          )}
        </div>
        {wlOpen && wlBtnRef.current && (
          <WPopover anchorRect={wlBtnRef.current.getBoundingClientRect()} onClose={() => setWlOpen(false)} width={300} placement="below">
            <div style={{ padding: '8px 12px 8px', fontSize: 14, fontWeight: WT.wHead, color: WT.fg }}>Lista de espera · {pro.short}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 240, overflow: 'auto', padding: '0 8px 8px' }}>
              {wlCands.map(e => {
                const p = patientById(e.pt) || { name: e.pt };
                return (
                  <button key={e.id} onClick={() => { setWlSrc(e); setPatient({ patientId: e.pt, patientName: p.name }); setProcIds([e.proc]); setTel(e.phone || p.phone || ''); setWlOpen(false); }}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 8px', borderRadius: WT.rM, cursor: 'pointer', textAlign: 'left', fontFamily: WT.font, border: '1px solid transparent', background: 'transparent' }}
                    onMouseEnter={ev => ev.currentTarget.style.background = WT.hover} onMouseLeave={ev => ev.currentTarget.style.background = 'transparent'}>
                    <WAvatar initials={(p.name || '?').split(' ').map(w => w[0]).slice(0, 2).join('')} size={28} />
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'block', fontSize: 12, fontWeight: WT.wEmph, color: WT.fg, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</span>
                      <span style={{ display: 'block', fontSize: 12, color: WT.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{(PROCS[e.proc] || {}).name} · {WL_TURNS[e.turn]}</span>
                    </span>
                    {e.urg !== 'normal' && <WBadge type={WL_URG[e.urg].badge}>{WL_URG[e.urg].label}</WBadge>}
                  </button>
                );
              })}
            </div>
          </WPopover>
        )}
        {qOrigins.length > 0 && <RetornoBanner compact origins={qOrigins}
          onPick={i => onMore({ ...ctx, patient, time, proId: i.o.pro, procIds: [i.retProc], retornoDe: i.o.id })}
          onConsult={i => onMore({ ...ctx, patient, time, proId: i.o.pro, procIds: [i.o.proc] })} />}
        <WInput label="Celular" required={telReq} value={tel} onChange={v => { setTel(v); setErr(s => ({ ...s, tel: undefined })); }} placeholder="(11) 90000-0000" suffixIcon="phone" error={err.tel} size="l" />
        {reqExtra.map(f => (
          <PatientField key={f} name={f} size="l" required value={extra[f]} error={err['pac_' + f]}
            onChange={v => { setExtra(s => ({ ...s, [f]: v })); setErr(s => ({ ...s, ['pac_' + f]: undefined })); }} />
        ))}
        {tabReq && pay === 'particular' && (
          <WSelect label="Tabela particular" required value={tab} onChange={v => { setTabela(v); setErr(s => ({ ...s, tabela: undefined })); }} size="l" placeholder="Selecione a tabela"
            options={tabelaOpts(proId, true)} error={err.tabela} />
        )}
        <ProcMultiSelect label="Procedimentos" required value={procIds} onChange={ids => { setProcIds(ids); setDurMan(null); }} dur={durMan} autoDur={autoDur} onDur={setDurMan} error={err.proc} tabela={tab} proId={proId} prices={pay === 'particular'}
          hint={grade && grade.procs ? 'limitado pela grade' : null} options={allowedProcs} />
        {procIds.some(isTeleProc) && <TeleNote proId={proId} />}
        {qSelRet && <span style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, color: WT.fg2 }}><WIcon name="rotate-ccw" size={13} color={WT.accent} style={{ marginTop: 1 }} />Retorno precisa da consulta de origem. Continuar abre o formulário completo.</span>}
        {edEquip && (ctx.fromEquip
          ? <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <WLabel>Equipamento</WLabel>
              <div data-equip-locked style={{ display: 'flex', alignItems: 'center', gap: 8, height: 44, padding: '0 12px', borderRadius: WT.rM, background: WT.inset, border: `1px solid ${equipInUse ? WT.borderDanger : WT.border}`, fontSize: 14, color: WT.fg }}>
                <WIcon name="activity" size={15} color={WT.fg2} /><span style={{ flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{(EQUIP.find(e => e.id === equip) || {}).name}</span>
                <WIcon name="lock" size={13} color={WT.muted} title="Definido pela coluna do equipamento" />
              </div>
              {equipInUse && <span style={{ fontSize: 12, color: WT.danger }}>{equipBusyText(equipInUse)}</span>}
            </div>
          : (showEquip || equip)
            ? <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <WSelect label="Equipamento" value={equip} onChange={v => { setEquip(v); setErr(s => ({ ...s, equip: undefined })); }} size="l" placeholder="Selecione o equipamento"
                      options={[{ value: '', label: 'Nenhum' }, ...EQUIP.map(e => ({ value: e.id, label: e.name }))]} error={equipInUse ? equipBusyText(equipInUse) : undefined} />
                  </div>
                </div>
                {!equipInUse && defEquipId && equip === defEquipId && <span style={{ fontSize: 12, color: WT.muted }}>Equipamento padrão do procedimento. Você pode trocar.</span>}
              </div>
            : <button type="button" onClick={() => setShowEquip(true)} style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 8, height: 32, padding: '0 8px', borderRadius: WT.rM, border: `1px dashed ${WT.borderHover}`, background: 'transparent', cursor: 'pointer', fontFamily: WT.font, fontSize: 14, fontWeight: WT.wEmph, color: WT.accent }}><WIcon name="plus" size={14} color={WT.accent} />Vincular equipamento</button>)}
        {needPrepay && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '8px 12px', borderRadius: WT.rM, background: '#fff6ba', border: `1px solid ${err.prepay ? WT.borderDanger : '#e2aa00'}` }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: WT.wHead, color: '#865200' }}>
              <WIcon name="credit-card" size={14} color="#865200" />Pagamento antecipado obrigatório
            </span>
            <span style={{ fontSize: 12, color: '#865200', lineHeight: 1.45 }}>{noShows} faltas registradas — a clínica exige pagamento antecipado a partir de {faltasTh}.</span>
            <WCheckbox checked={prepaid} onChange={v => { setPrepaid(v); setErr(s => ({ ...s, prepay: undefined })); }} label="Pagamento antecipado recebido" />
            {err.prepay && <span style={{ fontSize: 12, color: WT.danger }}>{err.prepay}</span>}
          </div>
        )}
        {askParentesco && (
          <WSelect label="Parentesco / responsável" value={parentesco} onChange={setParentesco} placeholder="" size="l"
            options={['Próprio paciente', 'Mãe/Pai', 'Responsável legal', 'Outro']} />
        )}
        <div style={{ display: 'flex', gap: 12 }}>
          <WInput label="Horário" value={time} onChange={setTime} suffixIcon="clock" size="l" style={{ width: 110 }} />
          {procIds.length > 0 && <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}><WLabel>Resumo</WLabel><div style={{ height: 44, display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: WT.fg2 }}><WBadge type="neutral"><span data-quick-dur style={{ color: WT.fg2 }}>{effDur} min</span></WBadge>{pay === 'particular' ? <span data-quick-total>{totalPrice ? brl(totalPrice) : 'Sem cobrança'}{tab && !tabReq ? <span style={{ color: WT.muted }}> · Tabela {tabelaName(tab)}</span> : null}</span> : <span style={{ color: WT.muted }}>Coberto pelo convênio</span>}</div></div>}
        </div>
        {!window.__mvp && <RecurrenceSelect date={ctx.date || TODAY} value={recur} onChange={setRecur} />}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, ...((window.__ed && window.__ed.conv) ? null : { display: 'none' }) }}>
          <WLabel required>Pagamento</WLabel>
          <WSegmented options={[{ value: 'particular', label: 'Particular' }, { value: 'convenio', label: 'Convênio' }]} value={pay} onChange={v => { setPay(v); setErr(s => ({ ...s, conv: undefined })); }} />
          {pay === 'convenio' && <WSelect value={conv} onChange={v => { setConv(v); setErr(s => ({ ...s, conv: undefined })); }} options={CONVENIOS.filter(c => c !== 'Particular')} placeholder="Selecione o convênio" error={err.conv} size="l" />}
          {pay === 'convenio' && conv && <WInput label="Matrícula / carteirinha" required value={matricula} onChange={v => { setMatricula(v); setErr(s => ({ ...s, matricula: undefined })); }} placeholder="Número da carteirinha" suffixIcon="id-card" error={err.matricula} size="l" />}
          {cardExpired && !requireValidCard && (
            <span style={{ display: 'inline-flex', alignItems: 'flex-start', gap: 8, fontSize: 12, color: '#865200', background: '#fff6ba', border: '1px solid #e2aa00', borderRadius: WT.pill, padding: '4px 8px', width: 'fit-content' }}>
              <WIcon name="alert-triangle" size={13} color="#865200" />Carteirinha vencida em {ptRec.cardExp} — agendamento permitido
            </span>
          )}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 12, borderTop: `1px solid ${WT.borderSub}`, background: WT.inset, flex: 'none' }}>
        <WButton variant="plain" leadingIcon="settings-2" label="Mais opções" onClick={() => onMore({ ...ctx, patient, procIds, time, dur: durMan, tabela: pay === 'particular' ? tab : undefined })} />
        <span style={{ flex: 1 }} />
        <WButton variant="primary" leadingIcon={qSelRet ? 'arrow-right' : 'check'} label={qSelRet ? 'Continuar' : 'Salvar'} onClick={save} />
      </div>
    </WPopover>
  );
}

// ---- Configurable patient field -------------------------------------------
function PatientField({ name, value, onChange, required, error, size }) {
  const label = PATIENT_FIELDS[name] || name;
  const sel = options => <WSelect label={label} required={required} value={value || ''} onChange={onChange} options={options} error={error} size={size} />;
  if (name === 'Nascimento') return <WInput label={label} required={required} type="date" value={value || ''} onChange={onChange} error={error} size={size} />;
  if (name === 'Sexo') return sel(SEXO_OPTS);
  if (name === 'Origem') return sel(ORIGEM_OPTS);
  if (name === 'Tabela') return sel(TABELAS.map(t => t.name));
  if (name === 'Prioridade') return sel(Object.values(PRIORITIES).map(p => p.label));
  if (name === 'IndicadoPorSelecao') return sel(PROS.map(p => p.name));
  const ph = name === 'Email1' ? 'nome@email.com' : name === 'CPF' ? '000.000.000-00' : (name === 'Cel1' || name === 'Tel1') ? '(11) 90000-0000' : '';
  return <WInput label={label} required={required} value={value || ''} onChange={onChange} error={error} placeholder={ph} size={size} />;
}
// dado que o paciente já tem no cadastro (vem preenchido no agendamento)
function patientKnown(p, f) {
  if (!p) return '';
  if (f === 'Cel1') return p.phone || '';
  if (f === 'Nascimento') return p.birth || '';
  if (f === 'CPF') return cpfOf(p);
  if (f === 'Prioridade') return (p.priority && PRIORITIES[p.priority]) ? PRIORITIES[p.priority].label : '';
  return '';
}

// stable section header (module scope so the form subtree never remounts)
function Section({ icon, title, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: 16, borderBottom: `1px solid ${WT.borderSub}` }}>
      <span style={{ fontSize: 14, fontWeight: WT.wHead, color: WT.fg }}>{title}</span>
      {children}
    </div>
  );
}
// linha "ícone à esquerda + controle" (estilo Rafael): campos sem label, ícone descreve o campo
function IRow({ icon, title, children }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
      <WIcon name={icon} size={16} color={WT.muted} title={title} style={{ flex: 'none' }} />
      <div style={{ flex: 1, minWidth: 0, display: 'flex', gap: 8, alignItems: 'center' }}>{children}</div>
    </div>
  );
}

// ---- Notificações ao paciente (bloco final da drawer) ----------------------
function NotifRow({ n }) {
  const ch = NOTIF_CHANNELS[n.channel] || NOTIF_CHANNELS.whatsapp;
  const st = NOTIF_STATUS[n.status] || {};
  let when;
  if (n.status === 'agendada') when = `Agendada para ${fmtNotifWhen(n.scheduledFor)}`;
  else if (n.status === 'falhou') when = `Tentativa em ${fmtNotifWhen(n.scheduledFor)}`;
  else if (n.status === 'respondida') when = `Respondida · ${fmtNotifWhen(n.at)}`;
  else when = `${st.label} · ${fmtNotifWhen(n.at)}`;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', borderTop: `1px solid ${WT.borderSub}` }}>
      <span style={{ width: 32, height: 32, borderRadius: '50%', flex: 'none', background: ch.color + '2e', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
        <WIcon name={ch.icon} size={15} color={ch.color} />
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 14, fontWeight: WT.wEmph, color: WT.fg }}>{n.label}</div>
        <div style={{ fontSize: 12, color: WT.muted }}>{ch.label} · {when}</div>
      </div>
      <WBadge type={st.badge} icon={st.icon}>{st.label}</WBadge>
    </div>
  );
}
function NotificationsSection({ appt }) {
  const list = apptNotifications(appt);
  const ns = notifSummary(appt);
  return (
    <Section icon="bell-ring" title="Notificações ao paciente">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 14, color: WT.fg2, marginTop: -2 }}>
        <WIcon name={ns.received ? 'check-check' : 'clock'} size={15} color={ns.received ? WT.success : WT.muted} />
        <span><strong style={{ fontWeight: WT.wHead, color: WT.fg }}>{ns.received}</strong> recebida{ns.received !== 1 ? 's' : ''} de {ns.sent} enviada{ns.sent !== 1 ? 's' : ''}</span>
        {ns.scheduled > 0 && <span>· {ns.scheduled} agendada{ns.scheduled > 1 ? 's' : ''}</span>}
        {ns.failed > 0 && <span style={{ color: WT.danger }}>· {ns.failed} com falha</span>}
        {ns.confirmed && <WBadge type="success" icon="user-check">Presença confirmada</WBadge>}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {list.length === 0
          ? <div style={{ fontSize: 14, color: WT.muted, padding: '8px 0' }}>Nenhuma notificação para este agendamento.</div>
          : list.map((n, i) => <NotifRow key={n.key + i} n={n} />)}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: WT.muted }}>
        <WIcon name="info" size={12} color={WT.muted} />Enviadas por WhatsApp, SMS e e-mail conforme as preferências do paciente.
      </div>
    </Section>
  );
}

// ---- Full booking form (Tier 2) --------------------------------------------
function BookingForm({ init, config, perms, onCancel, onSave, onDraft, onPatientChange, embedded }) {
  const [form, setForm] = React.useState(() => {
    const f = {
      patient: init.patient || null, procIds: init.procIds || (init.procId ? [init.procId] : []), proId: init.proId || PROS[0].id,
      date: init.date || TODAY, time: init.time || '08:00', local: PROS.find(p => p.id === (init.proId || PROS[0].id))?.room || UNITS[0],
      plano: false, convenio: '', tabela: '', valor: '', canal: 'Telefone', notas: '', paciente: {}, equip: init.equip || '', recur: init.recur || null,
      retornoDe: init.retornoDe || (init.appt && init.appt.retornoDe) || null, retMotivo: (init.appt && init.appt.retMotivo) || '', _editId: init.appt ? init.appt.id : null,
    };
    // tabela particular: a do agendamento (edição), a escolhida no agendamento rápido ou a da ficha do paciente
    const a0 = init.appt || null;
    const ptTab = f.patient && f.patient.patientId ? ((patientById(f.patient.patientId) || {}).tabela || '') : '';
    f.tabela = a0 ? (a0.tabela || '') : (init.tabela != null ? init.tabela : (camposCfg().exibir.includes('Tabela') ? ptTab : ''));
    if (!tabelaValid(f.tabela, f.proId)) f.tabela = '';
    const sumPrice = a0 && a0.price != null ? a0.price : procsPrice(f.procIds, f.tabela, f.proId);
    f.valor = f.procIds.length ? String(sumPrice.toFixed(2)) : '';
    // duração digitada: a do agendamento (edição) ou a que veio do agendamento rápido; null = tempo dos procedimentos
    f.dur = (a0 ? (a0.durManual ? a0.dur : null) : init.dur) || null;
    return f;
  });
  const [errors, setErrors] = React.useState({});
  const edConv = !!(window.__ed && window.__ed.conv);
  const upd = patch => setForm(s => ({ ...s, ...patch }));
  const updPac = (k, v) => setForm(s => ({ ...s, paciente: { ...s.paciente, [k]: v } }));
  const totalDur = form.procIds.reduce((s, id) => s + ((PROCS[id] || {}).dur || 0), 0);
  const autoDur = totalDur || gradeSlotAt(form.proId, form.date, form.time) || 30;
  const effDur = form.dur || autoDur;
  React.useEffect(() => { onDraft && onDraft({ time: form.time, dur: effDur }); }, [form.time, effDur]);
  React.useEffect(() => { onPatientChange && onPatientChange(form.patient); }, [form.patient]);
  const reqEquipId = form.procIds.map(id => (PROCS[id] || {}).reqEquip).find(Boolean) || null;
  const [showEquip, setShowEquip] = React.useState(!!init.equip);
  // equipamento padrão do procedimento: preenche só quando o campo está vazio; a recepção pode trocar
  React.useEffect(() => { if (reqEquipId && !form.equip) upd({ equip: reqEquipId }); }, [reqEquipId]);
  const equipInUse = (window.__ed && window.__ed.equip && form.equip) ? equipBusy(form.equip, form.date, form.time, effDur, form._editId) : null;

  // tabela particular em vigor: só em agendamento particular e com o campo exibido (ou quando o agendamento já tem tabela)
  const camposTab = camposCfg();
  const showTabela = camposTab.exibir.includes('Tabela') || (config.paciente.obrigar || []).includes('Tabela') || (config.paciente.exibir || []).includes('Tabela') || !!(init.appt && init.appt.tabela);
  const reqTabela = camposTab.obrigar.includes('Tabela') || (config.paciente.obrigar || []).includes('Tabela');
  const tab = !form.plano && showTabela ? form.tabela : '';
  // o valor do agendamento é a soma dos procedimentos na tabela; recalcula quando mudam os procedimentos, a tabela ou o pagador
  const priceOf = (ids, t = tab, pro = form.proId) => String(procsPrice(ids, t, pro).toFixed(2));
  const setProcs = ids => upd({ procIds: ids, dur: null, valor: ids.length ? priceOf(ids) : form.valor });
  // trocar a tabela troca o valor, mesmo que alguém tenha digitado outro
  const setTabela = v => { upd({ tabela: v, _tabDropped: null, valor: form.procIds.length ? priceOf(form.procIds, v) : form.valor }); setErrors(s => ({ ...s, tabela: undefined })); };
  // tabela limitada a outra unidade não acompanha a troca de profissional; a lista de preços pode valer só para alguns profissionais
  const tabPatch = (proId, ids = form.procIds) => (form.tabela && !tabelaValid(form.tabela, proId))
    ? { tabela: '', _tabDropped: tabelaName(form.tabela), valor: ids.length ? priceOf(ids, '', proId) : form.valor } : {};
  const setPro = v => {
    const drop = tabPatch(v); const t = 'tabela' in drop ? '' : tab;
    const before = procsPrice(form.procIds, tab, form.proId); const after = procsPrice(form.procIds, t, v);
    upd({ proId: v, local: PROS.find(p => p.id === v)?.room, ...(form.procIds.length && after !== before ? { valor: String(after.toFixed(2)) } : {}), ...drop });
  };
  const setPlano = plano => upd({ plano, valor: form.procIds.length ? priceOf(form.procIds, !plano && showTabela ? form.tabela : '') : form.valor });
  // paciente escolhido: o campo vem com a tabela da ficha (vazio se o paciente não tem ou se ela não vale aqui)
  const pickPatient = p => {
    const rec = p && p.patientId ? patientById(p.patientId) : null;
    const t = showTabela && rec && rec.tabela && tabelaValid(rec.tabela, form.proId) ? rec.tabela : '';
    upd({ patient: p, retornoDe: null, retMotivo: '', tabela: t, _tabDropped: null, ...(t !== form.tabela && form.procIds.length && !form.plano ? { valor: priceOf(form.procIds, t) } : {}) });
  };

  // ---- retorno: origens do paciente na data escolhida ----
  const retOn = retEnabled();
  const pidF = form.patient && form.patient.patientId;
  const origins = retOn && pidF ? retOrigins(pidF, form.date, window.__appts, form._editId) : [];
  const selRet = retOn && form.procIds.some(isRetProc);
  const roomOf = proId => (PROS.find(p => p.id === proId) || {}).room;
  // "Agendar retorno com Dr(a). X": mesmo profissional, procedimento de retorno da origem, origem ligada
  const pickRet = i => { upd({ retornoDe: i.o.id, retMotivo: '', proId: i.o.pro, local: roomOf(i.o.pro), procIds: [i.retProc], dur: null, valor: priceOf([i.retProc], tab, i.o.pro), ...tabPatch(i.o.pro, [i.retProc]) }); setErrors(s => ({ ...s, retorno: undefined, procIds: undefined })); };
  // período encerrado / falta no retorno: sugere consulta normal do procedimento de origem com o mesmo profissional
  const pickConsult = i => upd({ retornoDe: null, retMotivo: '', proId: i.o.pro, local: roomOf(i.o.pro), procIds: [i.o.proc], dur: null, valor: priceOf([i.o.proc], tab, i.o.pro), ...tabPatch(i.o.pro, [i.o.proc]) });

  // assemble configurable patient fields to render
  const pacObrig = (config.paciente.obrigar || []);
  const pacExib = (config.paciente.exibir || []);
  // campos adicionais do agendamento: vêm de Configurações da Agenda
  const campos = camposCfg();
  const agObrig = campos.obrigar;
  const agExib = campos.exibir;
  // Tabela particular é desenhada em Pagamento, não entre os dados do paciente
  const allFields = Array.from(new Set([...pacObrig, ...pacExib, ...agObrig, ...agExib])).filter(f => PATIENT_FIELDS[f] && f !== 'Tabela');
  const patientFieldsToRender = [...CAMPOS_ORDEM.filter(f => allFields.includes(f)), ...allFields.filter(f => !CAMPOS_ORDEM.includes(f))];
  const requiredSet = new Set([...pacObrig, ...agObrig]);

  // prefill known data for existing patient so required fields are satisfied
  React.useEffect(() => {
    if (form.patient && form.patient.patientId) {
      const p = patientById(form.patient.patientId) || {};
      setForm(s => ({ ...s, paciente: { ...s.paciente, Nascimento: s.paciente.Nascimento || p.birth, Cel1: s.paciente.Cel1 || p.phone, CPF: s.paciente.CPF || patientKnown(p, 'CPF'), Prioridade: s.paciente.Prioridade || patientKnown(p, 'Prioridade') } }));
    }
  }, [form.patient && form.patient.patientId]);

  function validate() {
    const e = {};
    if (!form.patient) e.patient = 'Selecione ou cadastre o paciente';
    if (!form.procIds.length) e.procIds = 'Selecione ao menos um procedimento';
    if (!form.date) e.date = 'Obrigatório';
    if (!form.time) e.time = 'Obrigatório';
    if (!form.local) e.local = 'Obrigatório';
    if (equipInUse) e.equip = equipBusyText(equipInUse);
    if (!form.plano && !form.valor && form.valor !== '0') e.valor = 'Informe o valor';
    if (form.plano && !form.convenio) e.convenio = 'Selecione o convênio';
    if (!form.plano && showTabela && reqTabela && !form.tabela) e.tabela = 'Selecione a tabela particular';
    // retorno: origem válida na data, profissional igual ou da mesma especialidade; sem origem → motivo obrigatório
    if (selRet) {
      const o = form.retornoDe ? (window.__appts || []).find(x => x.id === form.retornoDe) : null;
      if (!o && !form.retMotivo) e.retorno = 'Escolha a consulta de origem ou informe o motivo';
      if (o) {
        const info = retOriginInfo(o, form.date, window.__appts, form._editId);
        const oPro = PROS.find(p => p.id === o.pro); const nPro = PROS.find(p => p.id === form.proId);
        if (!info || info.state === 'vencido') e.retorno = info ? `Fora do período de retorno: vale até ${retFmt(info.until)}` : `A data precisa ser depois da consulta de origem (${retFmt(o.date)})`;
        else if (info.state !== 'valido') e.retorno = 'Esta consulta já tem retorno ligado a ela';
        else if (oPro && nPro && oPro.id !== nPro.id && !specsOf(nPro).some(s => specsOf(oPro).includes(s))) e.retorno = `O retorno precisa ser com ${oPro.name} ou outro profissional de ${specsOf(oPro).join(', ')}`;
      }
    }
    // contact: at least one of Tel1/Cel1/Email1
    const hasContact = CONTACT_FIELDS.some(f => (form.paciente[f] || '').trim());
    if (!hasContact) e._contact = 'Informe ao menos um contato (telefone ou e-mail)';
    // configured required patient fields
    requiredSet.forEach(f => { if (PATIENT_FIELDS[f] && f !== 'Tabela' && !(form.paciente[f] || '').toString().trim()) e['pac_' + f] = 'Obrigatório'; });
    return e;
  }

  function submit(checkin) {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; } // NO DATA WIPE — form state untouched
    onSave({ form, checkin });
  }

  const errCount = Object.keys(errors).length;
  // telemedicina: agendamento já salvo mostra o link (ou o aviso da Doctoralia); em criação, só o aviso abaixo dos procedimentos
  const teleSel = form.procIds.some(isTeleProc);
  const teleAppt = teleSel && init.appt && !['cancelado', 'remarcado'].includes(init.appt.status) ? { ...init.appt, pro: form.proId, proc: form.procIds[0], procs: form.procIds } : null;

  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: '16px 16px 24px', display: 'flex', flexDirection: 'column', gap: 16, background: WT.raised }}>
        {errCount > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', borderRadius: WT.rM, background: WT.dangerSoft, border: `1px solid ${WT.borderDanger}`, color: WT.danger, fontSize: 14, fontWeight: WT.wEmph }}>
            <WIcon name="alert-triangle" size={16} color={WT.danger} />
            {errCount} campo(s) precisam de atenção — seus dados foram mantidos.
          </div>
        )}

        {init.readOnly && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '8px 12px', borderRadius: WT.rM, background: WT.inset, border: `1px solid ${WT.border}`, fontSize: 14, color: WT.fg2, lineHeight: 1.45 }}>
            <div style={{ display: 'flex', gap: 8 }}><WIcon name="lock" size={15} color={WT.fg2} style={{ flex: 'none', marginTop: 2 }} /><span>{init.readOnly}</span></div>
            {init.onLinkedNew && <div><WButton variant="default" size="s" leadingIcon="link" label="Novo agendamento vinculado" onClick={init.onLinkedNew} /></div>}
          </div>
        )}
        {init.linkedFrom && <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: WT.fg2 }}><WIcon name="link" size={14} color={WT.accent} />Vinculado ao agendamento de {dateUtil.fmtShortDate(init.linkedFrom.date)} às {init.linkedFrom.start}</div>}
        {teleAppt && <Section icon="video" title="Link da telemedicina"><TeleLink bare a={teleAppt} /></Section>}
        <fieldset disabled={!!init.readOnly} style={{ border: 0, padding: 0, margin: 0, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 16, opacity: init.readOnly ? 0.7 : 1 }}>
        <Section icon="user-round" title="Paciente">
          <IRow icon="user-round" title="Paciente"><div style={{ flex: 1, minWidth: 0 }}><PatientAutocomplete compact locked={!!init.editing} value={form.patient} onSelect={pickPatient} onNew={name => pickPatient({ patientName: name, isNew: true })} error={errors.patient} /></div></IRow>
          {!init.editing && origins.length > 0 && <div style={{ paddingLeft: 26 }}><RetornoBanner origins={origins} selectedId={form.retornoDe} onPick={pickRet} onConsult={pickConsult} /></div>}
          {form.patient && form.patient.isNew && (
            <div style={{ fontSize: 12, color: WT.fg2, display: 'flex', alignItems: 'center', gap: 8, paddingLeft: 26 }}><WIcon name="info" size={13} color={WT.accent} />Novo cadastro — preencha os dados exigidos pela clínica.</div>
          )}
          {errors._contact && <div style={{ fontSize: 12, color: WT.danger, display: 'flex', alignItems: 'center', gap: 4, paddingLeft: 26 }}><WIcon name="alert-circle" size={12} color={WT.danger} />{errors._contact}</div>}
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 8, paddingLeft: 26 }}>
            {patientFieldsToRender.map(f => (
              <PatientField key={f} name={f} value={form.paciente[f]} onChange={v => updPac(f, v)} required={requiredSet.has(f)} error={errors['pac_' + f]} />
            ))}
          </div>
        </Section>

        <Section icon="clipboard-list" title="Detalhes da visita">
          <IRow icon="id-card" title="Profissional"><WSelect value={form.proId} onChange={setPro} options={PROS.map(p => ({ value: p.id, label: `${p.name} · ${p.spec}` }))} placeholder="" style={{ flex: 1, minWidth: 0 }} /></IRow>
          <IRow icon="calendar" title="Data e horário">
            <WInput type="date" value={form.date} onChange={v => upd({ date: v })} error={errors.date} style={{ flex: 1.4, minWidth: 0 }} />
            <WInput value={form.time} onChange={v => upd({ time: v })} suffixIcon="clock" error={errors.time} style={{ flex: 1, minWidth: 0 }} />
          </IRow>
          {window.__mvp
            ? <IRow icon="door-open" title="Local / sala (definido pela grade)"><span style={{ flex: 1, minWidth: 0, fontSize: 14, color: WT.fg2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{form.local || '—'}</span></IRow>
            : <IRow icon="door-open" title="Local / sala"><WSelect value={form.local} onChange={v => upd({ local: v })} options={ROOMS.map(r => r.name)} error={errors.local} placeholder="" style={{ flex: 1, minWidth: 0 }} /></IRow>}
          <IRow icon="stethoscope" title="Procedimentos"><div style={{ flex: 1, minWidth: 0 }}><ProcMultiSelect compact required value={form.procIds} onChange={setProcs} dur={form.dur} autoDur={autoDur} onDur={v => upd({ dur: v })} error={errors.procIds} options={PROC_LIST} tabela={tab} proId={form.proId} prices={!form.plano} /></div></IRow>
          {form.procIds.length > 1 && <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingLeft: 26 }}><span style={{ fontSize: 12, color: WT.muted }}>Cor do agendamento pelo 1º procedimento</span></div>}
          {teleSel && !init.appt && <TeleNote proId={form.proId} style={{ paddingLeft: 26 }} />}
          {selRet && <RetornoOrigemField form={form} upd={patch => { upd(patch); setErrors(s => ({ ...s, retorno: undefined })); }} origins={origins} error={errors.retorno} />}
          {!window.__mvp && !init.editing && <IRow icon="repeat" title="Repetição"><RecurrenceSelect bare date={form.date} value={form.recur} onChange={v => upd({ recur: v })} /></IRow>}
          {init.editing && init.appt && init.appt.series && <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: WT.fg2, paddingLeft: 26 }}><WIcon name="repeat" size={14} color={WT.accent} />{rcLabel(init.appt.seriesRule)} · {init.scope === 'all' ? 'editando toda a série' : init.scope === 'following' ? 'editando esta e as seguintes' : 'editando só esta ocorrência'}</div>}
          {window.__ed && window.__ed.equip && ((showEquip || form.equip || reqEquipId)
            ? <IRow icon="wrench" title="Equipamento">
                <WSelect value={form.equip} onChange={v => upd({ equip: v })} options={[{ value: '', label: 'Nenhum' }, ...EQUIP.map(e => ({ value: e.id, label: e.name }))]} placeholder="Vincular equipamento…" error={equipInUse ? equipBusyText(equipInUse) : undefined} style={{ flex: 1, minWidth: 0 }} />
                {reqEquipId && form.equip === reqEquipId && <WIcon name="info" size={14} color={WT.accent} title="Equipamento padrão do procedimento selecionado" />}
                <WIconButton name="x" dim={28} title="Remover equipamento" onClick={() => { upd({ equip: '' }); setShowEquip(false); }} />
              </IRow>
            : <IRow icon="wrench" title="Equipamento"><button type="button" onClick={() => setShowEquip(true)} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, height: 32, padding: '0 8px', borderRadius: WT.rM, border: `1px dashed ${WT.borderHover}`, background: 'transparent', cursor: 'pointer', fontFamily: WT.font, fontSize: 14, fontWeight: WT.wEmph, color: WT.accent }}><WIcon name="plus" size={14} color={WT.accent} />Adicionar equipamento</button></IRow>)}
        </Section>

        <Section icon="banknote" title="Pagamento">
          {edConv && <WSegmented value={form.plano ? 'convenio' : 'particular'} onChange={v => setPlano(v === 'convenio')} options={[{ value: 'convenio', label: 'Convênio' }, { value: 'particular', label: 'Particular' }]} />}
          {edConv && form.plano && <IRow icon="shield-check" title="Convênio"><WSelect value={form.convenio} onChange={v => upd({ convenio: v })} options={CONVENIOS.filter(c => c !== 'Particular')} error={errors.convenio} placeholder="Convênio" style={{ flex: 1, minWidth: 0 }} /></IRow>}
          {edConv && form.plano && <IRow icon="id-card" title="Carteirinha"><WInput value={form.paciente.Matricula1 || ''} onChange={v => updPac('Matricula1', v)} placeholder="Matrícula / carteirinha" error={errors.pac_Matricula1} style={{ flex: 1, minWidth: 0 }} /></IRow>}
          {!form.plano && showTabela && <IRow icon="table" title="Tabela particular"><WSelect value={form.tabela} onChange={setTabela} options={tabelaOpts(form.proId, reqTabela)} error={errors.tabela} placeholder="Selecione a tabela particular" style={{ flex: 1, minWidth: 0 }} /></IRow>}
          {!form.plano && showTabela && form._tabDropped && !form.tabela && <div data-tab-dropped style={{ display: 'flex', alignItems: 'flex-start', gap: 8, paddingLeft: 26, fontSize: 12, color: WT.fg2 }}><WIcon name="info" size={13} color={WT.accent} style={{ marginTop: 2, flex: 'none' }} /><span>A tabela {form._tabDropped} não vale para a unidade deste profissional. O valor voltou para o do cadastro.</span></div>}
          {(!edConv || !form.plano) && <IRow icon="banknote" title="Valor"><WInput value={form.valor} onChange={v => upd({ valor: v })} placeholder="Valor (R$)" error={errors.valor} style={{ flex: 1, minWidth: 0 }} /></IRow>}
          {!form.plano && tab && form.procIds.length > 0 && (() => { const pt = procsPrice(form.procIds, tab, form.proId); const pb = procsPrice(form.procIds, ''); const typed = Number(String(form.valor).replace(',', '.')); return (
            <div data-tab-hint style={{ paddingLeft: 26, fontSize: 12, color: WT.fg2 }}>
              {pt === pb ? `A tabela ${tabelaName(tab)} não muda o valor ${form.procIds.length > 1 ? 'destes procedimentos' : 'deste procedimento'} com este profissional.` : (typed === pt ? `Valor da tabela ${tabelaName(tab)}.` : `Valor digitado. Pela tabela ${tabelaName(tab)}: ${brl(pt)}.`) + ` Sem tabela: ${brl(pb)}.`}
            </div>
          ); })()}
        </Section>

        <Section icon="git-branch" title="Origem e observações">
          <IRow icon="megaphone" title="Canal de origem"><WSelect value={form.canal} onChange={v => upd({ canal: v })} options={CHANNELS} placeholder="" style={{ flex: 1, minWidth: 0 }} /></IRow>
          <IRow icon="sticky-note" title="Observações"><WTextarea value={form.notas} onChange={v => upd({ notas: v })} rows={2} placeholder="Observações internas, preparo…" style={{ flex: 1, minWidth: 0 }} /></IRow>
        </Section>
        </fieldset>

        {init.appt && <NotificationsSection appt={init.appt} />}
      </div>

      <div style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 8, padding: 16, borderTop: `1px solid ${WT.border}`, background: WT.raised }}>
        <WButton variant="default" label={init.readOnly ? 'Fechar' : 'Cancelar'} onClick={onCancel} />
        <span style={{ flex: 1 }} />
        {!init.readOnly && <WButton variant="primary" leadingIcon="check" label="Salvar" onClick={() => submit(false)} />}
      </div>
    </div>
  );
}

// ---- Patient tab bar (Agendamento · Ficha · Histórico · Conta) --------------
// MVP: Ficha · Histórico · Conta abrem a tela do paciente no Feegow legado (sem edição pelo agendamento)
// cada botão abre a aba certa da ficha via ToArea (Pacientes.asp clica no item do menu) — patch local nº 7, CON-1946
const LEGACY_PATIENT_AREA = { historico: 'menu-aba-pacientes-agendamentos', conta: 'menu-aba-pacientes-conta' };
const legacyPatientUrl = (pid, area) => `https://app.feegow.com/main/?P=Pacientes&Pers=1&I=${String(pid || '').replace(/\D/g, '') || pid}${LEGACY_PATIENT_AREA[area] ? '&ToArea=' + LEGACY_PATIENT_AREA[area] : ''}`;
function PatientTabBar({ tab, setTab, hasPatient, isNewPt, perms, pid }) {
  const legacy = !!window.__mvp;
  const tabs = [
    { id: 'agendamento', label: 'Agendamento', icon: 'calendar-days' },
    { id: 'ficha',       label: 'Ficha',       icon: 'user-round' },
    { id: 'historico',   label: 'Histórico',   icon: 'list', disabled: !hasPatient || isNewPt, hint: 'Disponível após selecionar/salvar o paciente' },
    { id: 'conta',       label: 'Conta',       icon: 'wallet', disabled: !perms.verConta || !hasPatient || isNewPt, hint: !perms.verConta ? 'Você não tem permissão para ver a conta' : 'Disponível após selecionar/salvar o paciente' },
  ];
  // botões (não abas): no agendamento mostra Ficha · Histórico · Conta; fora dele, "Agendamento" volta ao formulário
  const shown = tabs.filter(t => t.id !== 'agendamento' || tab !== 'agendamento');
  return (
    <div style={{ display: 'flex', gap: 8, padding: '4px 16px 8px', borderBottom: `1px solid ${WT.borderSub}`, background: WT.raised, flex: 'none' }}>
      {shown.map(t => {
        const active = tab === t.id;
        return (
          <button key={t.id} aria-pressed={active} disabled={t.disabled} title={t.disabled ? t.hint : legacy && t.id !== 'agendamento' ? 'Abre a tela do paciente no Feegow (nova aba)' : undefined}
            onClick={() => { if (t.disabled) return; if (legacy && t.id !== 'agendamento') { window.open(legacyPatientUrl(pid, t.id), '_blank', 'noopener'); return; } setTab(t.id); }}
            onMouseEnter={e => { if (!t.disabled && !active) e.currentTarget.style.background = WT.hover; }} onMouseLeave={e => { if (!active) e.currentTarget.style.background = '#ffffff'; }}
            style={{
              flex: 1, minWidth: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, height: 32, padding: '0 8px', borderRadius: WT.rM,
              border: `1px solid ${active ? WT.borderAccent : WT.border}`, background: active ? WT.accentSoft : '#ffffff', boxShadow: active ? 'none' : WT.shEmphasis,
              cursor: t.disabled ? 'not-allowed' : 'pointer', fontFamily: WT.font, fontSize: 14, fontWeight: WT.wEmph, whiteSpace: 'nowrap',
              color: t.disabled ? WT.placeholder : (active ? WT.accent : WT.fg),
            }}>
            <WIcon name={t.id === 'agendamento' ? 'arrow-left' : t.icon} size={14} color={t.disabled ? WT.placeholder : (active ? WT.accent : WT.muted)} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.label}</span>
            {legacy && t.id !== 'agendamento' && <WIcon name="external-link" size={12} color={WT.muted} style={{ flex: 'none' }} />}
          </button>
        );
      })}
    </div>
  );
}

// ---- Booking host (drawer / modal / sheet) ----------------------------------
// ---- Trilha de alterações do agendamento (drawer sobreposta) ----------------
function AuditTrailDrawer({ appt, compact, onClose }) {
  const log = apptAuditLog(appt);
  const useSheet = compact;
  const width = useSheet ? '100%' : Math.min(460, window.innerWidth - 48);
  const fmtWhen = w => (typeof fmtNotifWhen === 'function' ? fmtNotifWhen(w) : w.toLocaleString('pt-BR'));
  return (
    <div onMouseDown={onClose} style={{ position: 'fixed', inset: 0, background: WT.backdrop || '#25282880', zIndex: 1200, display: 'flex', justifyContent: useSheet ? 'center' : 'flex-end', alignItems: useSheet ? 'flex-end' : 'stretch' }}>
      <div onMouseDown={e => e.stopPropagation()} style={{ background: WT.raised, display: 'flex', flexDirection: 'column', boxShadow: WT.shDialog, width, height: useSheet ? '88%' : '100%', maxWidth: '100%', borderRadius: useSheet ? '16px 16px 0 0' : 0, animation: useSheet ? 'sheetUp .22s ease' : 'drawerIn .2s ease', overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 16px', borderBottom: `1px solid ${WT.borderSub}`, flex: 'none' }}>
          <WIcon name="history" size={18} color={WT.accent} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 16, fontWeight: WT.wHead, color: WT.fg }}>Histórico de alterações</div>
            <div style={{ fontSize: 12, color: WT.muted }}>{log.length} registro{log.length !== 1 ? 's' : ''} · {fmtLongDate(appt.date)}{appt.start ? ` · ${appt.start}` : ''}</div>
          </div>
          <WIconButton name="x" onClick={onClose} />
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 16px 32px' }}>
          {log.length === 0
            ? <div style={{ fontSize: 14, color: WT.muted }}>Nenhuma alteração registrada.</div>
            : (
              <div style={{ position: 'relative', display: 'flex', flexDirection: 'column' }}>
                <div style={{ position: 'absolute', left: 14, top: 6, bottom: 6, width: 2, background: WT.borderSub }} />
                {log.map((e, i) => (
                  <div key={i} style={{ position: 'relative', display: 'flex', gap: 16, paddingBottom: i === log.length - 1 ? 0 : 18 }}>
                    <span style={{ width: 32, height: 32, borderRadius: '50%', flex: 'none', background: e.color + '2e', border: `2px solid ${WT.raised}`, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', zIndex: 1 }}>
                      <WIcon name={e.icon} size={15} color={e.color} />
                    </span>
                    <div style={{ flex: 1, minWidth: 0, paddingTop: 2 }}>
                      <div style={{ fontSize: 14, fontWeight: WT.wEmph, color: WT.fg }}>{e.title}</div>
                      {e.detail && <div style={{ fontSize: 12, color: WT.fg2, marginTop: 1 }}>{e.detail}</div>}
                      <div style={{ fontSize: 12, color: WT.muted, marginTop: 3, display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                        <WIcon name="user" size={11} color={WT.muted} />{e.actor}<span style={{ opacity: .5 }}>·</span>{fmtWhen(e.when)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
        </div>
      </div>
    </div>
  );
}

function BookingHost({ init, config, flow, compact, perms, appts, flash, onCancel, onSave, onDraft, onBlock, push, blockApi }) {
  const [tab, setTab] = React.useState('agendamento');
  const [kind, setKind] = React.useState(init.kind === 'bloqueio' ? 'bloqueio' : init.fitIn ? 'encaixe' : 'agendamento');
  const [showAudit, setShowAudit] = React.useState(false);
  const [patient, setPatient] = React.useState(init.patient || null);
  const pid = patient && patient.patientId;
  const pObj = pid ? patientById(pid) : null;
  const isNewPt = !pid || !!(patient && patient.isNew);
  const hasPatient = !!pObj;
  // Ficha / Histórico / Conta só existem depois de escolher o paciente
  React.useEffect(() => { if (!hasPatient && tab !== 'agendamento') setTab('agendamento'); }, [hasPatient]);
  const _perms = perms || { editFicha: true, verConta: true };
  const title = kind === 'bloqueio' ? (init.block ? 'Bloqueio' : 'Novo bloqueio') : kind === 'encaixe' ? 'Novo encaixe' : (init.readOnly ? 'Agendamento' : init.editing ? 'Editar agendamento' : 'Novo agendamento');
  const ptName = pObj ? pObj.name : (patient && patient.patientName);

  const editing = !!init.editing && !!init.appt;
  const Header = (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 8px 8px 16px', flex: 'none' }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 16, fontWeight: WT.wHead, color: WT.fg, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ptName || title}</div>
        <div style={{ fontSize: 12, color: WT.muted }}>{ptName ? title + ' · ' : ''}{fmtLongDate(init.date || TODAY)}{init.time ? ` · ${init.time}` : ''}</div>
      </div>
      {editing && <WButton variant="default" size="s" leadingIcon="history" label="Alterações" onClick={() => setShowAudit(true)} />}
      <WIconButton name="x" onClick={onCancel} />
    </div>
  );

  // tipo de ação escolhido no topo da criação (agendamento · bloqueio · encaixe)
  // só os tipos que o usuário tem permissão de criar
  const kindOpts = [{ value: 'agendamento', label: 'Agendamento', perm: 'book' }, { value: 'bloqueio', label: 'Bloqueio', perm: 'block' }, { value: 'encaixe', label: 'Encaixe', perm: 'fitin' }].filter(o => permOf(o.perm));
  const KindBar = !init.editing && !init.block && kindOpts.length > 1 && (
    <div style={{ flex: 'none', padding: '8px 16px 8px' }}>
      <WSegmented value={kind} onChange={setKind} options={kindOpts} />
    </div>
  );

  let body;
  if (kind === 'bloqueio') body = <BlockModal embedded ctx={{ proId: init.proId, date: init.date, time: init.time }} block={init.block} appts={appts} onClose={onCancel} onConfirm={blockApi.onConfirm} onDelete={blockApi.onDelete} />;
  else if (tab === 'ficha') body = <FichaTab patient={pObj} pending={patient} perms={_perms} onFlash={flash} />;
  else if (tab === 'historico') body = <HistoricoTab patient={pObj} appts={appts} />;
  else if (tab === 'conta') body = <ContaTab patient={pObj} perms={_perms} onFlash={flash} />;
  else body = <BookingForm init={{ ...init, fitIn: kind === 'encaixe' }} config={config} perms={_perms} onCancel={onCancel} onSave={onSave} onDraft={onDraft} onPatientChange={setPatient} />;

  // modo "empurra": painel lateral no fluxo da página, sem scrim — a agenda continua visível e utilizável
  if (push) {
    const pw = tab === 'agendamento' ? 336 : 720;
    return (
      <div style={{ flex: 'none', width: pw, maxWidth: '50%', display: 'flex', flexDirection: 'column', background: WT.raised, borderLeft: `1px solid ${WT.border}`, minWidth: 0, minHeight: 0, overflow: 'hidden', transition: 'width .2s ease', animation: 'drawerIn .2s ease' }}>
        {Header}
        {KindBar}
        {hasPatient && kind !== 'bloqueio' && <PatientTabBar tab={tab} setTab={setTab} hasPatient={hasPatient} isNewPt={isNewPt} perms={_perms} pid={pid} />}
        {body}
        {showAudit && editing && <AuditTrailDrawer appt={init.appt} compact={compact} onClose={() => setShowAudit(false)} />}
      </div>
    );
  }

  const useSheet = compact;
  const useModal = !compact && flow === 'modal';
  const wide = tab !== 'agendamento';
  const vw = window.innerWidth;
  // Tamanho fixo: a ficha é a prioridade de dimensionamento, então a drawer
  // mantém a mesma largura em ambas as abas (não encolhe no agendamento).
  const width = useSheet ? '100%' : Math.min(880, vw - 48);
  return (
    <div onMouseDown={onCancel} style={{ position: 'fixed', inset: 0, background: WT.backdrop || '#25282880', zIndex: 1100, display: 'flex', justifyContent: useModal ? 'center' : (useSheet ? 'center' : 'flex-end'), alignItems: useSheet ? 'flex-end' : (useModal ? 'center' : 'stretch'), padding: useModal ? 24 : 0 }}>
      <div onMouseDown={e => e.stopPropagation()} style={{
        background: WT.raised, display: 'flex', flexDirection: 'column', boxShadow: WT.shDialog,
        width, height: (useModal && !wide) ? 'auto' : '100%', maxHeight: useSheet ? '94%' : (useModal ? '92vh' : '100%'),
        maxWidth: '100%', borderRadius: useSheet ? '16px 16px 0 0' : (useModal ? 16 : 0),
        animation: useSheet ? 'sheetUp .22s ease' : 'drawerIn .2s ease', transition: 'width .2s ease', overflow: 'hidden',
      }}>
        {Header}
        {KindBar}
        {hasPatient && kind !== 'bloqueio' && <PatientTabBar tab={tab} setTab={setTab} hasPatient={hasPatient} isNewPt={isNewPt} perms={_perms} pid={pid} />}
        {body}
      </div>
      {showAudit && editing && <AuditTrailDrawer appt={init.appt} compact={compact} onClose={() => setShowAudit(false)} />}
    </div>
  );
}

Object.assign(window, { PatientAutocomplete, QuickCreatePopover, PatientField, BookingForm, BookingHost, AuditTrailDrawer });
