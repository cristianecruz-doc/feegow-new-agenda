/* ============================================================================
   Feegow — New Agenda · Mock data (realistic Brazilian clinic)
   "Hoje" = o dia REAL em que o protótipo é aberto. Todos os exemplos de
   agendamentos e horários livres são gerados para o mês inteiro, relativos a
   este dia, para que a agenda esteja sempre "viva" seja qual for a data.
   ============================================================================ */

const _isoOf = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const _NOW = new Date();
const _TODAY_D = new Date(_NOW.getFullYear(), _NOW.getMonth(), _NOW.getDate());
const TODAY = _isoOf(_TODAY_D);                 // dia atual (real)
const _MON_D = (() => { const x = new Date(_TODAY_D); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; })();
const WEEK_START = _isoOf(_MON_D);              // segunda-feira da semana atual
const NOW_DT = _NOW;                            // "agora" = horário real de abertura
const NOW_MIN_D = _NOW.getHours() * 60 + _NOW.getMinutes();

// ---- Professionals ----------------------------------------------------------
const PROS = [
  { id: 'p1', name: 'Dra. Renata Alves',   short: 'Renata A.',   initials: 'RA', spec: 'Dermatologia',  specs: ['Dermatologia', 'Tricologia'], room: 'Consultório 1 · Pardal',     unit: 'Unidade Centro',   color: '#1b9a83', doctoralia: true },
  { id: 'p2', name: 'Dr. Bruno Tavares',   short: 'Bruno T.', initials: 'BT', spec: 'Ortopedia',     specs: ['Ortopedia', 'Traumatologia', 'Medicina Esportiva'], room: 'Consultório 2 · Bem-te-vi',  unit: 'Unidade Centro',   color: '#2591ce' },
  { id: 'p3', name: 'Dra. Camila Souza',   short: 'Camila S.',   initials: 'CS', spec: 'Cardiologia',   room: 'Consultório 3 · Sabiá',      unit: 'Unidade Centro',   color: '#c76c8f', doctoralia: true },
  { id: 'p4', name: 'Dr. Felipe Moreira',  short: 'Felipe M.', initials: 'FM', spec: 'Clínico Geral',  room: 'Consultório 4 · Tucano',     unit: 'Unidade Zona Sul', color: '#b17f3a' },
  { id: 'p5', name: 'Dra. Patrícia Lima',  short: 'Patrícia L.',    initials: 'PL', spec: 'Pediatria',     room: 'Consultório 5 · Colibri',    unit: 'Unidade Zona Sul', color: '#1a95ad', doctoralia: true },
  { id: 'p6', name: 'Dr. André Siqueira', short: 'André S.', initials: 'AS', spec: 'Clínico Geral', room: 'Consultório 6', unit: 'Unidade Centro', color: '#878895' },
  { id: 'p7', name: 'Dra. Beatriz Nogueira', short: 'Beatriz N.', initials: 'BN', spec: 'Ginecologia', room: 'Consultório 7', unit: 'Unidade Zona Sul', color: '#b76ebc' },
  { id: 'p8', name: 'Dr. Carlos Menezes', short: 'Carlos M.', initials: 'CM', spec: 'Urologia', room: 'Consultório 8', unit: 'Unidade Centro', color: '#2591ce' },
  { id: 'p9', name: 'Dra. Daniela Freitas', short: 'Daniela F.', initials: 'DF', spec: 'Endocrinologia', room: 'Consultório 9', unit: 'Unidade Zona Sul', color: '#c9733a' },
  { id: 'p10', name: 'Dr. Eduardo Pacheco', short: 'Eduardo P.', initials: 'EP', spec: 'Neurologia', room: 'Consultório 10', unit: 'Unidade Centro', color: '#878895' },
  { id: 'p11', name: 'Dra. Fernanda Rocha', short: 'Fernanda R.', initials: 'FR', spec: 'Psiquiatria', room: 'Consultório 11', unit: 'Unidade Zona Sul', color: '#c76c8f' },
  { id: 'p12', name: 'Dr. Gustavo Lopes', short: 'Gustavo L.', initials: 'GL', spec: 'Oftalmologia', room: 'Consultório 12', unit: 'Unidade Centro', color: '#1b9a83' },
  { id: 'p13', name: 'Dra. Helena Barros', short: 'Helena B.', initials: 'HB', spec: 'Reumatologia', room: 'Consultório 13', unit: 'Unidade Zona Sul', color: '#c9733a' },
  { id: 'p14', name: 'Dr. Igor Cavalcanti', short: 'Igor C.', initials: 'IC', spec: 'Gastroenterologia', room: 'Consultório 14', unit: 'Unidade Centro', color: '#859019' },
  { id: 'p15', name: 'Dra. Juliana Prado', short: 'Juliana P.', initials: 'JP', spec: 'Nutrologia', room: 'Consultório 15', unit: 'Unidade Zona Sul', color: '#2591ce' },
  { id: 'p16', name: 'Dr. Leonardo Ribas', short: 'Leonardo R.', initials: 'LR', spec: 'Otorrinolaringologia', room: 'Consultório 16', unit: 'Unidade Centro', color: '#b17f3a' },
  { id: 'p17', name: 'Dra. Mariana Teles', short: 'Mariana T.', initials: 'MT', spec: 'Pneumologia', room: 'Consultório 17', unit: 'Unidade Zona Sul', color: '#9979cf' },
  { id: 'p18', name: 'Dr. Nelson Aguiar', short: 'Nelson A.', initials: 'NA', spec: 'Geriatria', room: 'Consultório 18', unit: 'Unidade Centro', color: '#1b9a83' },
  { id: 'p19', name: 'Dra. Olívia Martins', short: 'Olívia M.', initials: 'OM', spec: 'Mastologia', room: 'Consultório 19', unit: 'Unidade Zona Sul', color: '#c76c8f' },
  { id: 'p20', name: 'Dr. Rafael Quintana', short: 'Rafael Q.', initials: 'RQ', spec: 'Angiologia', room: 'Consultório 20', unit: 'Unidade Centro', color: '#2591ce' },
];
// listas de profissionais mostram só os primeiros N; os demais aparecem ao buscar pelo nome
const PRO_LIST_LIMIT = 10;
// especialidades de um profissional (array) + label "primeira +X"
const specsOf = pro => (pro && pro.specs && pro.specs.length ? pro.specs : (pro && pro.spec ? [pro.spec] : []));
const specLabel = pro => { const l = specsOf(pro); return l.length > 1 ? `${l[0]} +${l.length - 1}` : (l[0] || ''); };
const proHasSpec = (pro, s) => specsOf(pro).includes(s);

// ---- Equipment / resources (first-class columns) ----------------------------
const EQUIP = [
  { id: 'e1', name: 'Ultrassom GE Logiq',   initials: 'US', spec: 'Sala de Ultrassom',     color: '#9979cf' },
  { id: 'e2', name: 'Eletrocardiógrafo',    initials: 'ECG', spec: 'Sala de Exames',        color: '#c76c8f' },
  { id: 'e3', name: 'Sala de Procedimentos', initials: 'SP', spec: 'Procedimentos',          color: '#1b9a83' },
];

// ---- Rooms / consultórios (also selectable as columns) ----------------------
const ROOMS = [
  { id: 'r1', name: 'Consultório 1 · Pardal',    initials: 'C1', spec: 'Dermatologia', unit: 'Unidade Centro',   color: '#2591ce' },
  { id: 'r2', name: 'Consultório 2 · Bem-te-vi', initials: 'C2', spec: 'Ortopedia',    unit: 'Unidade Centro',   color: '#1a95ad' },
  { id: 'r3', name: 'Consultório 3 · Sabiá',     initials: 'C3', spec: 'Cardiologia',  unit: 'Unidade Centro',   color: '#c76c8f' },
  { id: 'r4', name: 'Consultório 4 · Tucano',    initials: 'C4', spec: 'Clínico Geral', unit: 'Unidade Zona Sul', color: '#b17f3a' },
  { id: 'r5', name: 'Consultório 5 · Colibri',   initials: 'C5', spec: 'Pediatria',    unit: 'Unidade Zona Sul', color: '#1b9a83' },
  { id: 'r6', name: 'Sala de Procedimentos',     initials: 'SP', spec: 'Procedimentos', unit: 'Unidade Centro',   color: '#9979cf' },
  { id: 'r7', name: 'Sala de Ultrassom',         initials: 'SU', spec: 'Imagem',        unit: 'Unidade Centro',   color: '#9979cf' },
];
// nome curto da sala (parte após o "·"): "Consultório 1 · Pardal" → "Pardal"
const roomShort = name => !name ? '' : (name.includes('·') ? name.split('·').pop().trim() : name);
// sala efetiva: explícita no agendamento → sala da grade ativa no horário → sala-base do profissional
const effectiveRoom = a => a.room || gradeRoomAt(a.pro, a.date, a.start) || (PROS.find(p => p.id === a.pro) || {}).room || null;

// ---- Availability grades (grade de horários de atendimento) -----------------
// Cada médico monta blocos por dia da semana. Cada bloco: início/fim, intervalo
// padrão (slotMin → duração padrão do agendamento quando o procedimento não tem
// tempo mínimo), cor (padrão verde), e limites de convênios/procedimentos.
// days: 0=dom … 6=sáb.
// Cada bloco pode ter: label, color (padrão verde), slotMin (intervalo → duração
// padrão quando o procedimento não tem tempo configurado), procs (null = todos),
// convenios (null = todos). days: 0=dom … 6=sáb.
const GREEN = '#1c7f00';
const GRADES = [
  // Dra. Renata — manhã de consultas no Pardal, tarde de procedimentos no Bem-te-vi
  // (exemplo: mesmo profissional, dois turnos em salas diferentes). Início e fim
  // mudam a cada dia da semana; almoço fixo 12:00–13:00.
  ...[[1, '07:30', '17:00'], [2, '08:30', '19:00'], [3, '09:00', '18:30'], [4, '07:00', '16:00'], [5, '08:00', '15:00']].flatMap(([d, ini, fim]) => [
    { pro: 'p1', days: [d], start: ini,     end: '12:00', slotMin: 30, color: GREEN,     label: 'Consultas',     procs: ['derm', 'retorno', 'tele'], convenios: ['Particular', 'Unimed'], room: 'Consultório 1 · Pardal', doctoralia: true },
    { pro: 'p1', days: [d], start: '13:00', end: fim,     slotMin: 60, color: '#9979cf', label: 'Procedimentos', procs: ['mapa', 'infil', 'usg'], convenios: ['Particular', 'Unimed'], room: 'Consultório 2 · Bem-te-vi' },
  ]),
  { pro: 'p1', days: [6],             start: '08:30', end: '12:30', slotMin: 30, color: GREEN,      label: 'Consultas',     procs: ['derm', 'retorno', 'tele'], convenios: ['Particular', 'Unimed'], room: 'Consultório 1 · Pardal', doctoralia: true },
  // Dr. Bruno — dois turnos verdes
  { pro: 'p2', days: [1, 2, 3, 4, 5], start: '08:00', end: '13:30', slotMin: 60, color: GREEN,      label: '',   room: 'Consultório 2 · Bem-te-vi', procs: ['orto', 'retorno'], convenios: ['Particular', 'SulAmérica'], intervals: [{ start: '12:00', end: '12:30', label: 'Almoço' }] },
  { pro: 'p2', days: [1, 2, 3, 4, 5], start: '14:00', end: '18:00', slotMin: 60, color: GREEN,      label: '',   room: 'Consultório 2 · Bem-te-vi', procs: ['orto', 'retorno', 'infil'], convenios: ['Particular', 'SulAmérica'] },
  // Dra. Camila — dia todo, convênios limitados; início/fim diferentes a cada dia
  ...[[1, '08:00', '17:00', '12:00', '13:00'], [2, '09:30', '18:30', '13:00', '14:00'], [3, '07:30', '14:00', '12:00', '12:30'], [4, '10:00', '19:00', '13:00', '14:00'], [5, '08:30', '16:00', '12:00', '13:00']].map(([d, ini, fim, li, lf]) => (
    { pro: 'p3', days: [d], start: ini, end: fim, slotMin: 15, color: '#1a95ad',  label: 'Cardiologia',   procs: ['cardio', 'retorno', 'retcardio', 'ecg', 'tele'], convenios: ['Particular', 'Unimed', 'Bradesco Saúde'], intervals: [{ start: li, end: lf, label: 'Almoço' }], doctoralia: true })),
  // Dr. Felipe — clínico; início/fim diferentes a cada dia (seg e sex só meio período)
  ...[[1, '07:00', '13:00', null], [2, '08:00', '16:30', ['12:00', '13:00']], [3, '10:00', '19:00', ['13:00', '14:00']], [4, '09:00', '17:30', ['12:30', '13:30']], [5, '07:30', '12:30', null]].map(([d, ini, fim, lunch]) => (
    { pro: 'p4', days: [d], start: ini, end: fim, slotMin: 15, color: GREEN,      label: 'Clínica geral', procs: ['clinico', 'retorno', 'tele'], convenios: ['Particular', 'Amil'], ...(lunch ? { intervals: [{ start: lunch[0], end: lunch[1], label: 'Almoço' }] } : {}) })),
  // Dra. Patrícia — manhã consultas, tarde vacinação
  { pro: 'p5', days: [1, 2, 3, 4, 5], start: '08:00', end: '12:00', slotMin: 10, color: GREEN,      label: 'Consultas',     procs: ['pedia', 'retorno'], convenios: ['Particular', 'Bradesco Saúde'], doctoralia: true },
  { pro: 'p5', days: [2, 4],          start: '14:00', end: '16:00', slotMin: 15, color: '#b17f3a',  label: 'Vacinação',     procs: ['vacina'], convenios: ['Particular', 'Bradesco Saúde'] },
];
function gradesFor(proId, iso) {
  const wd = parseISO_(iso).getDay();
  return GRADES.filter(g => g.pro === proId && g.days.includes(wd));
}
function parseISO_(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
const _hm = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
// bloco ativo no horário hhmm
function gradeAt(proId, iso, hhmm) {
  const mins = _hm(hhmm);
  return gradesFor(proId, iso).find(g => mins >= _hm(g.start) && mins < _hm(g.end)) || null;
}
// duração padrão: tempo do procedimento OU, se não houver, o intervalo da grade
function gradeSlotAt(proId, iso, hhmm) { const g = gradeAt(proId, iso, hhmm); return g ? g.slotMin : 30; }
// sala da grade ativa no horário (null se a grade não define sala)
function gradeRoomAt(proId, iso, hhmm) { const g = gradeAt(proId, iso, hhmm); return g ? (g.room || null) : null; }
// salas distintas que o profissional usa nesse dia (pelas grades)
function proRoomsOn(proId, iso) { return [...new Set(gradesFor(proId, iso).map(g => g.room).filter(Boolean))]; }
// a grade aceita esse procedimento / convênio?
function gradeAccepts(g, { procId, conv } = {}) {
  if (!g) return false;
  if (procId && g.procs && !g.procs.includes(procId)) return false;
  if (conv && g.convenios && !g.convenios.includes(conv)) return false;
  return true;
}
// algum bloco do dia aceita a condição (proc/convênio)?
function dayAcceptsCond(proId, iso, cond) { return gradesFor(proId, iso).some(g => gradeAccepts(g, cond)); }

// ---- Procedures (drive duration, type color, base price) --------------------
// color = cor escolhida pela clínica no cadastro do procedimento (opcional); sem ela, o card usa a cor do tipo
const PROCS = {
  derm:   { id: 'derm',   name: 'Consulta Dermatologia',  type: 'consulta',     dur: 30, price: 250 },
  orto:   { id: 'orto',   name: 'Consulta Ortopedia',     type: 'consulta',     dur: 30, price: 280, color: '#9979cf' },
  cardio: { id: 'cardio', name: 'Consulta Cardiologia',   type: 'consulta',     dur: 40, price: 350, color: '#c9733a' },
  clinico:{ id: 'clinico',name: 'Consulta Clínico Geral', type: 'consulta',     dur: 30, price: 200 },
  pedia:  { id: 'pedia',  name: 'Consulta Pediatria',     type: 'consulta',     dur: 30, price: 220 },
  retorno:{ id: 'retorno',name: 'Retorno',                type: 'retorno',      dur: 15, price: 0 },
  retcardio:{ id: 'retcardio', name: 'Retorno Cardiologia', type: 'retorno',  dur: 20, price: 120, color: '#c9733a' },
  ecg:    { id: 'ecg',    name: 'Eletrocardiograma',      type: 'exame',        dur: 20, price: 120, reqEquip: 'e2' },
  usg:    { id: 'usg',    name: 'Ultrassonografia',       type: 'exame',        dur: 30, price: 180, reqEquip: 'e1' },
  mapa:   { id: 'mapa',   name: 'Mapeamento de pele',     type: 'procedimento', dur: 45, price: 400, color: '#b17f3a' },
  infil:  { id: 'infil',  name: 'Infiltração',            type: 'procedimento', dur: 30, price: 350 },
  vacina: { id: 'vacina', name: 'Vacinação',              type: 'procedimento', dur: 15, price: 90 },
  tele:   { id: 'tele',   name: 'Teleconsulta',           type: 'telemedicina', dur: 20, price: 150 },
};
const PROC_LIST = Object.values(PROCS);

// ---- Tabelas particulares (só Feegow) ---------------------------------------
// Como no legado (tabelaparticular + listas de preço em procedimentostabelas):
// - a tabela escolhida no agendamento particular troca o valor de cada procedimento;
// - procedimento sem valor na tabela usa o valor do cadastro (PROCS.price);
// - a tabela pode ser limitada a unidades (units): fora delas não aparece no campo;
// - a lista de preços pode ser limitada a profissionais (pros): a tabela aparece para todos,
//   mas só troca o valor quando o agendamento é com um deles.
// Fora do mock: vigência da lista por data, limite por especialidade e variações de preço.
const TABELAS = [
  { id: 'tb4', name: 'Campanha Zona Sul', prices: { clinico: 150, pedia: 170, vacina: 60 }, units: ['Unidade Zona Sul'] },
  { id: 'tb2', name: 'Funcionários e familiares', prices: { derm: 125, orto: 140, cardio: 175, clinico: 100, pedia: 110, ecg: 60, usg: 90, mapa: 200, infil: 175, vacina: 45, tele: 75 } },
  { id: 'tb3', name: 'Parceria Academia Vida', prices: { orto: 220, infil: 280 }, pros: ['p2'] },
  { id: 'tb1', name: 'Social', prices: { derm: 180, orto: 200, cardio: 250, clinico: 140, pedia: 160, retcardio: 80, ecg: 90, usg: 130, tele: 110 } },
];
const tabelaById = id => TABELAS.find(t => t.id === id) || null;
const tabelaName = id => (tabelaById(id) || {}).name || '';
// tabelas que aparecem no campo: as da unidade do profissional do agendamento, em ordem alfabética
function tabelasFor(proId) {
  const pro = PROS.find(p => p.id === proId);
  return TABELAS.filter(t => !t.units || !pro || t.units.includes(pro.unit));
}
const tabelaValid = (id, proId) => !id || tabelasFor(proId).some(t => t.id === id);
// valor de um procedimento: o da tabela (quando a lista vale para o profissional), senão o do cadastro
function procPrice(procId, tabId, proId) {
  const t = tabelaById(tabId);
  const applies = t && (!t.pros || !proId || t.pros.includes(proId)) && t.prices[procId] != null;
  return applies ? t.prices[procId] : ((PROCS[procId] || {}).price || 0);
}
const procsPrice = (ids, tabId, proId) => (ids || []).reduce((s, id) => s + procPrice(id, tabId, proId), 0);

// ---- Retorno (follow-up) — regras padrão (RETORNO-FOLLOW-UP-INVENTARIO-…-2026-11-18 §4) ----
// Por procedimento de ORIGEM: on = oferece retorno · dias = DiasRetorno (0 = usa o padrão da clínica)
// · ret = procedimento do tipo Retorno a agendar ('' = o padrão da clínica).
// Por convênio: dias (RetornoConsulta) — quando preenchido, vence o procedimento.
const RET_RULES_DEFAULT = {
  procs: {
    derm:    { on: true,  dias: 30, ret: '' },
    orto:    { on: true,  dias: 30, ret: '' },
    cardio:  { on: true,  dias: 60, ret: 'retcardio' },
    clinico: { on: true,  dias: 15, ret: '' },
    pedia:   { on: true,  dias: 0,  ret: '' },
    mapa:    { on: true,  dias: 30, ret: '' },
    infil:   { on: false, dias: 0,  ret: '' },
    ecg:     { on: false, dias: 0,  ret: '' },
    usg:     { on: false, dias: 0,  ret: '' },
    vacina:  { on: false, dias: 0,  ret: '' },
    tele:    { on: false, dias: 0,  ret: '' },
  },
  convs: { Unimed: 21, Amil: 0, 'Bradesco Saúde': 0, 'SulAmérica': 0 },
};
// padrão da clínica (licença): dias e procedimento de retorno
const RET_PADRAO_DEFAULT = { dias: 30, proc: 'retorno' };

const CONVENIOS = ['Particular', 'Unimed', 'Amil', 'Bradesco Saúde', 'SulAmérica'];
const UNITS = ['Unidade Centro', 'Unidade Zona Sul'];
const CHANNELS = ['Telefone', 'WhatsApp', 'Balcão', 'Portal do paciente', 'Indicação'];

// ---- Patients ---------------------------------------------------------------
// priority: campo de Prioridade do cadastro (Cardíaco, Criança de colo, etc.)
const PRIORITIES = {
  cardiaco:     { label: 'Cardíaco',                icon: 'heart-pulse' },
  crianca_colo: { label: 'Criança de colo',         icon: 'baby' },
  lactante:     { label: 'Lactante',                icon: 'baby' },
  deficiencia:  { label: 'Portador de deficiência', icon: 'accessibility' },
  obeso:        { label: 'Obeso',                   icon: 'user-round' },
  idoso:        { label: 'Idoso 60+',               icon: 'person-standing' },
  gestante:     { label: 'Gestante',                icon: 'baby' },
};
// cpf = exibido na busca quando "Mostrar CPF na busca de pacientes" está ativo
// cardExp = validade da carteirinha do convênio (vencida → bloqueio/aviso ao agendar)
// noShows = faltas registradas (regra de pagamento antecipado)
const PATIENTS = [
  { id: 'pt1',  name: 'Ana Beatriz Oliveira',   phone: '(11) 98472-1130', birth: '1989-03-12', conv: 'Unimed', cpf: '184.330.276-01' },
  { id: 'pt2',  name: 'Carlos Eduardo Lima',    phone: '(11) 99641-8820', birth: '1976-11-02', conv: 'Particular', tabela: 'tb1' },
  { id: 'pt3',  name: 'Mariana Silva Costa',    phone: '(11) 98155-3074', birth: '1994-07-28', conv: 'Bradesco Saúde' },
  { id: 'pt4',  name: 'Larissa Gomes',          phone: '(11) 99022-6651', birth: '2001-01-19', conv: 'Amil', firstVisit: true },
  { id: 'pt5',  name: 'Pedro Henrique Souza',   phone: '(11) 98890-4417', birth: '1985-09-05', conv: 'Particular' },
  { id: 'pt6',  name: 'Helena Martins',         phone: '(11) 97441-2208', birth: '1968-05-23', conv: 'Unimed', priority: 'idoso' },
  { id: 'pt7',  name: 'Marcos Vinícius Rocha',  phone: '(11) 99513-7762', birth: '1991-12-14', conv: 'SulAmérica' },
  { id: 'pt8',  name: 'Fernanda Dias',          phone: '(11) 98033-5519', birth: '1983-08-30', conv: 'Particular', tabela: 'tb2' },
  { id: 'pt9',  name: 'Rafael Almeida',         phone: '(11) 99720-1184', birth: '1979-02-08', conv: 'Amil' },
  { id: 'pt10', name: 'Thiago Barbosa',         phone: '(11) 98266-9043', birth: '1996-10-17', conv: 'Particular', firstVisit: true },
  { id: 'pt11', name: 'Gustavo Carvalho',       phone: '(11) 99388-7251', birth: '1972-04-26', conv: 'Unimed' },
  { id: 'pt12', name: 'Juliana Ferreira',       phone: '(11) 98612-3390', birth: '1990-06-11', conv: 'Particular' },
  { id: 'pt13', name: 'Patrícia Nunes',         phone: '(11) 97155-8806', birth: '1987-09-21', conv: 'Bradesco Saúde' },
  { id: 'pt14', name: 'Lucas Pereira Ramos',    phone: '(11) 99841-2237', birth: '2018-03-03', conv: 'Unimed', priority: 'crianca_colo' },
  { id: 'pt15', name: 'Sofia Cardoso',          phone: '(11) 98477-6610', birth: '2020-11-09', conv: 'Particular', firstVisit: true },
  { id: 'pt16', name: 'Eduardo Nogueira',       phone: '(11) 99230-4471', birth: '1959-07-15', conv: 'Amil', priority: 'cardiaco', cpf: '905.223.118-40' },
  // homônimos — demonstram o CPF na busca
  { id: 'pt17', name: 'Maria Silva Santos',     phone: '(11) 98311-7742', birth: '1981-04-09', conv: 'Particular', cpf: '342.118.907-55' },
  { id: 'pt18', name: 'Maria Silva Santos',     phone: '(11) 99657-2093', birth: '1997-12-01', conv: 'Unimed',     cpf: '118.554.230-71' },
  // carteirinha de convênio vencida
  { id: 'pt19', name: 'Renata Alves Prado',     phone: '(11) 98120-6634', birth: '1986-02-17', conv: 'Unimed', cpf: '772.409.185-32', cardExp: '12/05/2026' },
  // três faltas registradas (pagamento antecipado / bloqueio de retorno)
  { id: 'pt20', name: 'Otávio Bezerra Lima',    phone: '(11) 99744-8120', birth: '1974-08-24', conv: 'Particular', cpf: '506.813.744-09', noShows: 3 },
];
const patientById = id => PATIENTS.find(p => p.id === id);
// CPF do cadastro (gerado de forma determinística quando o mock não traz um)
function cpfOf(p) {
  if (!p) return '';
  if (p.cpf) return p.cpf;
  const s = String(10000000000 + (_nseed('cpf' + p.id) % 89999999999));
  return `${s.slice(0, 3)}.${s.slice(3, 6)}.${s.slice(6, 9)}-${s.slice(9, 11)}`;
}

// ---- Appointments (busy realistic day) --------------------------------------
// a = { id, pro, pt, proc, start("HH:MM"), status, conv, plano(bool), date, fitIn, note, equip, channel }
let _id = 0;
const A = (pro, pt, proc, start, status, conv, opts = {}) => {
  _id++;
  // proc pode ser id único OU array de ids (várias num mesmo agendamento)
  const ids = Array.isArray(proc) ? proc : [proc];
  const procedure = PROCS[ids[0]];
  const sumDur = ids.reduce((s, id) => s + ((PROCS[id] || {}).dur || 0), 0);
  const convName = conv || (patientById(pt) || {}).conv || 'Particular';
  // particular: o agendamento guarda a tabela (a da ficha do paciente, se ela vale para o profissional)
  const ptTab = (patientById(pt) || {}).tabela || null;
  const tabela = convName !== 'Particular' ? null : (opts.tabela !== undefined ? opts.tabela : (ptTab && tabelaValid(ptTab, pro) ? ptTab : null));
  const sumPrice = procsPrice(ids, tabela, pro);
  return {
    id: 'a' + _id, pro, pt, proc: ids[0], procs: ids, start, status,
    conv: convName,
    plano: convName !== 'Particular', tabela,
    date: opts.date || TODAY,
    dur: opts.dur || sumDur || procedure.dur,
    price: opts.price != null ? opts.price : sumPrice,
    fitIn: !!opts.fitIn, note: opts.note || null, equip: opts.equip || null,
    channel: opts.channel || 'Telefone', room: opts.room || null,
    reason: opts.reason || null, paid: !!opts.paid,
  };
};

// ---- Blocks (out-of-office) — modelo conforme SPEC-Bloqueio-Agenda ----------
// Campos: scope ('pro'|'multi'|'clinica'|'equip') · pro · pros[] · units[]
//  · date (DataDe) · dateEnd (DataA) · start/end (HoraDe/HoraA) · allDay
//  · diasSemana[] (recorrência JS 0=dom..6=sáb, só dentro do range)
//  · titulo · descricao · tipo ('manual'|'grade'|'feriado'|'herdado')
function _genBlocks() {
  const out = [];
  let n = 0;
  const B = o => { n++; out.push({ id: 'b' + n, units: ['Unidade Centro'], scope: 'pro', tipo: 'manual', ...o }); };
  _monthDates().forEach(iso => {
    const wd = parseISO_(iso).getDay();
    if (wd === 0 || wd === 6) return;                       // seg–sex
    B({ pro: 'p1', start: '12:00', end: '13:00', date: iso, titulo: 'Almoço' });
    if (wd === 2 || wd === 4) B({ pro: 'p3', start: '12:30', end: '14:00', date: iso, titulo: 'Reunião clínica', descricao: 'Alinhamento da equipe de cardiologia.' });
  });
  // hoje: cirurgia do Dr. Bruno
  B({ pro: 'p2', start: '11:30', end: '13:30', date: TODAY, titulo: 'Cirurgia (centro)' });
  // recorrente (ter/qui) nesta semana — Dr. Felipe
  B({ pro: 'p4', start: '15:00', end: '15:30', date: WEEK_START, dateEnd: _isoOf(new Date(_MON_D.getTime() + 5 * 86400000)), diasSemana: [2, 4], titulo: 'Reunião de equipe' });
  // feriado da clínica (dia inteiro) — 3ª sexta-feira do mês
  const y = _TODAY_D.getFullYear(), m = _TODAY_D.getMonth();
  const hol = new Date(y, m, 1);
  while (hol.getDay() !== 5) hol.setDate(hol.getDate() + 1);
  hol.setDate(hol.getDate() + 14);
  if (hol.getMonth() !== m) hol.setDate(hol.getDate() - 7);
  return out;
}
const SEED_BLOCKS = _genBlocks();
// um bloqueio se aplica a uma data?
function blockOnDate(b, iso) {
  if (b.diasSemana && b.diasSemana.length) {
    if (iso < b.date || iso > (b.dateEnd || b.date)) return false;
    return b.diasSemana.includes(parseISO_(iso).getDay());
  }
  if (b.dateEnd) return iso >= b.date && iso <= b.dateEnd;
  return iso === b.date;
}
// o bloqueio cobre este profissional?
function blockCoversPro(b, proId) {
  if (b.scope === 'clinica') return true;
  if (b.scope === 'multi') return (b.pros || []).includes(proId);
  return b.pro === proId;
}
const DOW_ABBR = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
function recurLabel(b) {
  if (!b.diasSemana || !b.diasSemana.length) return null;
  const d = [...b.diasSemana].sort((a, c) => a - c);
  // contíguo? mostra intervalo
  const isRange = d.length > 2 && d.every((v, i) => i === 0 || v === d[i - 1] + 1);
  return isRange ? `${DOW_ABBR[d[0]]}–${DOW_ABBR[d[d.length - 1]]}` : d.map(x => DOW_ABBR[x]).join(', ');
}
// editabilidade conforme tipo (SPEC §5/§6)
function blockEditable(b) {
  if (b.tipo === 'grade') return { edit: false, del: false, note: 'Este bloqueio é um intervalo de grade e não pode ser excluído pela agenda.' };
  if (b.tipo === 'herdado') return { edit: false, del: false, note: 'Bloqueio herdado da matriz — somente leitura nesta unidade.' };
  if (b.tipo === 'feriado') return { edit: true, del: true, confirm: true, note: 'Bloqueio gerado a partir de um feriado.' };
  return { edit: true, del: true };
}

// ---- Geração de agendamentos para o mês inteiro -----------------------------
// Percorre a grade de cada profissional em cada dia útil do mês atual e ocupa
// parte dos horários de forma determinística, deixando lacunas como horários
// livres. O status é derivado da data/horário em relação ao "agora" real:
// dias passados → finalizado/faltou; hoje → segue o relógio; futuros → marcado.
function _monthDates() {
  const y = _TODAY_D.getFullYear(), m = _TODAY_D.getMonth();
  const last = new Date(y, m + 1, 0).getDate();
  const out = [];
  for (let d = 1; d <= last; d++) out.push(_isoOf(new Date(y, m, d)));
  return out;
}
function _statusFor(iso, startMin, dur, seed) {
  if (iso < TODAY) { const r = seed % 12; return r === 0 ? 'faltou' : r === 1 ? 'cancelado' : 'finalizado'; }
  if (iso > TODAY) { return seed % 3 === 0 ? 'confirmado' : 'marcado'; }
  // hoje — relativo ao horário real de abertura
  if (startMin + dur <= NOW_MIN_D) return seed % 9 === 0 ? 'faltou' : 'finalizado';
  if (startMin <= NOW_MIN_D) return seed % 2 === 0 ? 'em_atendimento' : 'aguardando';
  if (startMin - NOW_MIN_D <= 90) return 'confirmado';
  return seed % 3 === 0 ? 'confirmado' : 'marcado';
}
// todos os slots possíveis (ocupados ou não) de um profissional num dia
function _slotsForDay(proId, iso) {
  const slots = [];
  gradesFor(proId, iso).forEach(g => {
    const step = g.slotMin || 30;
    const procs = (g.procs && g.procs.length) ? g.procs : ['retorno'];
    for (let s = _hm(g.start); s + step <= _hm(g.end); s += step) {
      if ((g.intervals || []).some(iv => s >= _hm(iv.start) && s < _hm(iv.end))) continue;
      const hhmm = fmtMin(s);
      const seed = _nseed(iso + proId + hhmm);
      slots.push({ g, s, step, hhmm, seed, procId: procs[seed % procs.length] });
    }
  });
  return slots;
}
function _apptFromSlot(proId, iso, slot, statusOverride, extraOpts) {
  const { g, s, step, hhmm, seed, procId } = slot;
  const proc = PROCS[procId] || {};
  const pt = PATIENTS[(seed >>> 3) % PATIENTS.length].id;
  const conv = g.convenios ? g.convenios[seed % g.convenios.length] : undefined;
  const opts = { date: iso, dur: step, ...(extraOpts || {}) };
  if (proc.reqEquip) opts.equip = proc.reqEquip;
  const status = statusOverride || _statusFor(iso, s, proc.dur || step, seed);
  const a = A(proId, pt, procId, hhmm, status, conv, opts);
  a._filler = true;   // agendamento de preenchimento: não entra na busca de origens de retorno (deixa o aviso só nos casos montados abaixo)
  return a;
}
const _CANCEL_REASONS = ['Cancelado pelo paciente', 'Cancelado pela clínica', 'Paciente desmarcou', 'Convênio não autorizado'];
const _RESCHED_REASONS = ['Remarcado a pedido do paciente', 'Remarcado por conflito de agenda', 'Remarcado pela clínica'];
function _genMonthAppts() {
  const out = [];
  _monthDates().forEach(iso => {
    PROS.forEach(pro => {
      const slots = _slotsForDay(pro.id, iso);
      if (!slots.length) return;                             // dia sem grade → sem agendamentos
      // ~48% de ocupação determinística; sobram horários livres
      let occupied = slots.filter(sl => sl.seed % 100 < 48);
      if (occupied.length < 2) occupied = slots.slice(0, Math.min(2, slots.length));
      // escolhe 2 slots distintos para os exemplos obrigatórios (1 cancelado + 1 remarcado)
      const daySeed = _nseed('ex' + iso + pro.id);
      const iCan = daySeed % occupied.length;
      let iRem = (daySeed >>> 4) % occupied.length;
      if (iRem === iCan) iRem = (iRem + 1) % occupied.length;
      const canReason = _CANCEL_REASONS[daySeed % _CANCEL_REASONS.length];
      const remReason = _RESCHED_REASONS[(daySeed >>> 2) % _RESCHED_REASONS.length];
      // telemedicina: toda agenda que atende teleconsulta tem pelo menos 1 teleconsulta ativa por dia
      // (exemplo fixo do link de telemedicina: Dr. Felipe = link da Feegow; Dra. Renata e Dra. Camila = Doctoralia)
      const teleDur = PROCS.tele.dur;
      const teleLive = (sl, i) => i !== iCan && i !== iRem && !['cancelado', 'faltou'].includes(_statusFor(iso, sl.s, teleDur, sl.seed));
      let iTele = -1;
      if (!occupied.some((sl, i) => sl.procId === 'tele' && teleLive(sl, i))) {
        const cands = occupied.map((sl, i) => i).filter(i => occupied[i].g.procs && occupied[i].g.procs.includes('tele') && teleLive(occupied[i], i));
        if (cands.length) iTele = cands[(daySeed >>> 6) % cands.length];
        else {
          // dia com pouca ocupação: ocupa um horário livre com a teleconsulta
          const free = slots.filter(sl => !occupied.includes(sl) && sl.g.procs && sl.g.procs.includes('tele') && teleLive(sl, -1));
          if (free.length) { occupied.push(free[(daySeed >>> 6) % free.length]); iTele = occupied.length - 1; }
        }
      }
      occupied.forEach((sl0, i) => {
        const sl = i === iTele ? { ...sl0, procId: 'tele' } : sl0;
        if (i === iCan) out.push(_apptFromSlot(pro.id, iso, sl, 'cancelado', { reason: canReason }));
        else if (i === iRem) out.push(_apptFromSlot(pro.id, iso, sl, 'remarcado', { reason: remReason }));
        else out.push(_apptFromSlot(pro.id, iso, sl));
      });
    });
  });
  return out;
}
// Casos "ricos" no dia de hoje: apenas a Dra. Camila (p3) tem mais de um
// agendamento no mesmo horário (paralelo + encaixe). Demais médicos: um por slot.
function _todayFlavor() {
  const mk = (pro, pt, proc, start, conv, opts = {}) => {
    const ids = Array.isArray(proc) ? proc : [proc];
    const dur = opts.dur || ids.reduce((a, id) => a + ((PROCS[id] || {}).dur || 0), 0);
    const seed = _nseed('flav' + pro + start);
    return A(pro, pt, proc, start, _statusFor(TODAY, _hm(start), dur, seed), conv, { date: TODAY, ...opts });
  };
  // ---- retorno (follow-up): origens Atendidas + retornos ligados (retornoDe = RetornoID) ----
  const ago = n => { const x = new Date(_TODAY_D); x.setDate(x.getDate() - n); return _isoOf(x); };
  const link = (r, o) => { r.retornoDe = o.id; return r; };
  // Pedro (pt5): Cardiologia há 20 dias → retorno hoje com o procedimento "Retorno Cardiologia" (pago)
  const oPedro = A('p3', 'pt5', 'cardio', '09:00', 'finalizado', 'Particular', { date: ago(20) });
  // Fernanda (pt8): duas origens válidas (Dermatologia há 12 dias e Ortopedia há 5 dias)
  const oFer1 = A('p1', 'pt8', 'derm', '10:30', 'finalizado', 'Particular', { date: ago(12) });
  const oFer2 = A('p2', 'pt8', 'orto', '09:00', 'finalizado', 'Particular', { date: ago(5) });
  // Ana Beatriz (pt1): Cardiologia pela Unimed há 25 dias → o convênio dá 21 dias (vence os 60 do procedimento) → período encerrado
  const oAna = A('p3', 'pt1', 'cardio', '08:00', 'finalizado', 'Unimed', { date: ago(25) });
  // Otávio (pt20): Ortopedia há 10 dias e faltou ao retorno há 3 dias (config "Não liberar novo retorno após falta")
  const oOta = A('p2', 'pt20', 'orto', '14:00', 'finalizado', 'Particular', { date: ago(10) });
  const rOta = link(A('p2', 'pt20', 'retorno', '15:00', 'faltou', 'Particular', { date: ago(3) }), oOta);
  // Camila (p3), grade de 15 min: dois agendamentos no mesmo slot das 10:00
  return [
    oPedro, oFer1, oFer2, oAna, oOta, rOta,
    link(mk('p3', 'pt5', 'retcardio', '10:00', 'Particular'), oPedro),
    mk('p3', 'pt16', 'retorno', '10:00', 'Amil', { fitIn: true, reason: 'Encaixe — dor aguda' }),
    // casos de apoio às Configurações da Agenda (status fixo p/ serem sempre demonstráveis)
    A('p1', 'pt19', 'derm', '09:00', 'marcado', 'Unimed', { date: TODAY }),                  // carteirinha vencida
    A('p4', 'pt3', 'clinico', '11:00', 'marcado', 'Particular', { date: TODAY, paid: true, price: 180 }), // atendimento já pago
  ];
}

// Dia de demonstração da visão de Equipamentos: durações diferentes (15 a 60 min) e profissionais
// diferentes em cada aparelho, para mostrar os 3 layouts do card com paciente + profissional.
function _equipDemo() {
  const mk = (pro, pt, proc, start, conv, equip, dur) => {
    const seed = _nseed('eq' + pro + start);
    return A(pro, pt, proc, start, _statusFor(TODAY, _hm(start), dur, seed), conv, { date: TODAY, equip, dur });
  };
  return [
    mk('p7',  'pt3',  'usg',    '09:00', 'Bradesco Saúde', 'e1', 30),
    mk('p8',  'pt7',  'usg',    '09:45', 'SulAmérica',     'e1', 45),
    mk('p7',  'pt12', 'usg',    '11:00', 'Particular',     'e1', 30),
    mk('p8',  'pt9',  'usg',    '11:45', 'Amil',           'e1', 60),
    mk('p8',  'pt15', 'usg',    '14:00', 'Particular',     'e1', 45),
    mk('p12', 'pt2',  'ecg',    '10:15', 'Particular',     'e2', 30),
    mk('p2',  'pt20', 'infil',  '09:30', 'Particular',     'e3', 30),
    mk('p5',  'pt4',  'vacina', '10:30', 'Amil',           'e3', 15),
    mk('p16', 'pt6',  'infil',  '11:00', 'Unimed',         'e3', 45),
  ];
}
const _EQUIP_DEMO = _equipDemo();
const _apptOverlap = (a, b) => a.date === b.date && _hm(a.start) < _hm(b.start) + b.dur && _hm(b.start) < _hm(a.start) + a.dur;
// os exemplos de equipamento substituem os agendamentos de preenchimento do mesmo profissional no mesmo horário
const ALL_APPTS = _genMonthAppts().filter(f => !_EQUIP_DEMO.some(e => e.pro === f.pro && _apptOverlap(f, e))).concat(_todayFlavor(), _EQUIP_DEMO);

// Equipamento em uso: outro agendamento ativo usa o mesmo equipamento no mesmo horário (regra do legado:
// "Este equipamento já está agendado para o profissional X nesta data entre as HH:MM e HH:MM").
function equipBusy(equipId, date, time, dur, exceptId) {
  if (!equipId || !time) return null;
  const probe = { date, start: time, dur: dur || 30 };
  return (window.__appts || ALL_APPTS).find(a => a.equip === equipId && a.id !== exceptId && !a.deleted
    && !['cancelado', 'remarcado'].includes(a.status) && _apptOverlap(a, probe)) || null;
}
function equipBusyText(a) {
  if (!a) return null;
  const pro = PROS.find(p => p.id === a.pro);
  return `Equipamento em uso${pro ? ' por ' + pro.name : ''}, das ${a.start} às ${fmtMin(_hm(a.start) + a.dur)}`;
}

// ---- Multi-procedure helpers ------------------------------------------------
const apptProcIds = a => (a.procs && a.procs.length ? a.procs : [a.proc]);

// ---- Telemedicina: link da consulta ------------------------------------------
// Regra do legado (DivAgendamento): médico com telemedicina da Doctoralia → o link vai ao paciente só pela
// notificação da Doctoralia. Nos demais casos o link é da Feegow e a clínica pode copiar e enviar.
const isTeleProc = id => (PROCS[id] || {}).type === 'telemedicina';
const teleIntegrated = proId => !!(PROS.find(p => p.id === proId) || {}).doctoralia;
// link de exemplo (no produto ele vem de /telemedicina/gerar-link)
const teleLinkUrl = a => `https://telemedicina.feegow.com/consulta/${_nseed('tele' + a.id + a.pt).toString(36)}${_nseed(a.pt + 'tele' + a.id).toString(36)}`;
// null = agendamento sem teleconsulta; integrated = sem link na agenda; url = link da Feegow para copiar
function teleInfo(a) {
  if (!a || !apptProcIds(a).some(isTeleProc)) return null;
  const integrated = teleIntegrated(a.pro);
  return { integrated, url: integrated ? null : teleLinkUrl(a) };
}
const apptProcList = a => apptProcIds(a).map(id => PROCS[id]).filter(Boolean);
const apptDurSum = a => apptProcIds(a).reduce((s, id) => s + ((PROCS[id] || {}).dur || 0), 0);
const apptPriceSum = a => procsPrice(apptProcIds(a), a.plano ? null : a.tabela, a.pro);
function apptProcLabel(a) {
  const list = apptProcList(a);
  if (list.length <= 1) return (list[0] || {}).name || '';
  return `${list[0].name} +${list.length - 1}`;
}

// ---- Clinic required-fields config presets (spec §10.2) ---------------------
const PATIENT_FIELDS = {
  Nascimento: 'Data de nascimento', Sexo: 'Sexo', Profissao: 'Profissão', Documento: 'Documento (RG)',
  Origem: 'Origem (como chegou)', Email1: 'E-mail', CPF: 'CPF', Pendencias: 'Pendências',
  IndicadoPor: 'Indicado por', IndicadoPorSelecao: 'Profissional solicitante', Matricula1: 'Matrícula / carteirinha',
  NomeSocial: 'Nome social', Cel1: 'Celular', Tel1: 'Telefone fixo', Tabela: 'Tabela particular', Prioridade: 'Prioridade',
};

const CLINIC_CONFIGS = {
  padrao: {
    label: 'Clínica Padrão',
    desc: 'Configuração mínima — só o essencial.',
    paciente: { obrigar: [], exibir: [] },
    agendamento: { obrigar: ['Cel1'], exibir: [] },
  },
  exigente: {
    label: 'Clínica Exigente (mais campos)',
    desc: 'Exige nascimento, origem, carteirinha e CPF; exibe sexo e profissão.',
    paciente: { obrigar: ['Nascimento', 'Origem', 'Matricula1', 'CPF'], exibir: ['Sexo', 'Profissao', 'Documento'] },
    agendamento: { obrigar: ['Tel1', 'Cel1', 'Email1', 'Tabela'], exibir: ['Origem', 'IndicadoPorSelecao'] },
  },
  convenio: {
    label: 'Operadora / Convênio',
    desc: 'Foco em dados de plano: carteirinha e nascimento obrigatórios.',
    paciente: { obrigar: ['Matricula1', 'Nascimento'], exibir: ['Documento'] },
    agendamento: { obrigar: ['Cel1', 'Email1'], exibir: ['IndicadoPorSelecao'] },
  },
};

// ---- Notificações ao paciente (eventos de confirmação de agenda) ------------
// "Agora" (NOW_DT) = horário real de abertura, definido no topo do arquivo.
const NOTIF_CHANNELS = {
  whatsapp: { label: 'WhatsApp', icon: 'message-circle', color: '#1b9a83' },
  sms:      { label: 'SMS',      icon: 'smartphone',     color: '#2591ce' },
  email:    { label: 'E-mail',   icon: 'mail',           color: '#b17f3a' },
};
// received=true → conta como "recebida" no resumo do card
const NOTIF_STATUS = {
  respondida: { label: 'Confirmou presença', badge: 'success', icon: 'check-check',     received: true },
  lida:       { label: 'Lida',               badge: 'success', icon: 'check-check',     received: true },
  entregue:   { label: 'Entregue',           badge: 'info',    icon: 'check',           received: true },
  enviada:    { label: 'Enviada',            badge: 'neutral', icon: 'send',            received: false },
  agendada:   { label: 'Agendada',           badge: 'neutral', icon: 'clock',           received: false },
  falhou:     { label: 'Falha no envio',     badge: 'danger',  icon: 'alert-triangle',  received: false },
};
// modelos de evento. before = minutos antes do início; post = após o fim.
const NOTIF_DEFS = [
  { key: 'criacao',     label: 'Confirmação de agendamento', before: 3 * 1440 }, // ~3 dias antes
  { key: 'lembrete',    label: 'Lembrete da consulta',        before: 1440 },     // 24h antes
  { key: 'confirmacao', label: 'Pedido de confirmação',       before: 1320 },     // véspera, ~22h antes
  { key: 'diadia',      label: 'Lembrete no dia',             before: 120 },      // 2h antes
  { key: 'pesquisa',    label: 'Pesquisa de satisfação',      post: true },        // 1h após o fim
];
function _nseed(str) { let h = 0; for (let i = 0; i < String(str).length; i++) h = (h * 31 + String(str).charCodeAt(i)) >>> 0; return h; }
function apptDateTime(a) { const [y, mo, d] = a.date.split('-').map(Number); const m = toMin(a.start); return new Date(y, mo - 1, d, Math.floor(m / 60), m % 60); }
// canal preferido do paciente (determinístico): maioria WhatsApp, alguns SMS/e-mail
function apptChannel(a) { const s = _nseed(a.pt) % 10; return s < 6 ? 'whatsapp' : s < 8 ? 'sms' : 'email'; }

// gera a lista de notificações de um agendamento (status derivado do estado + do "agora")
function apptNotifications(a) {
  if (!a) return [];
  const seed = _nseed(a.id);
  const start = apptDateTime(a);
  const endDT = new Date(start.getTime() + (a.dur || 30) * 60000);
  const ch = apptChannel(a);
  const out = [];
  if (a.status === 'cancelado') {
    const sentAt = new Date(NOW_DT.getTime() - 35 * 60000);
    out.push({ key: 'cancelamento', label: 'Aviso de cancelamento', channel: ch, status: 'entregue', at: sentAt, scheduledFor: sentAt });
  }
  NOTIF_DEFS.forEach((def, i) => {
    if (def.key === 'pesquisa' && a.status !== 'finalizado') return;       // só após atendimento
    if (a.status === 'cancelado' && def.key !== 'criacao') return;        // cancelado: sem lembretes futuros
    const sendDT = def.post ? new Date(endDT.getTime() + 60 * 60000) : new Date(start.getTime() - def.before * 60000);
    let status, at = null;
    if (sendDT > NOW_DT) { status = 'agendada'; }
    else {
      const delivered = new Date(sendDT.getTime() + (1 + (seed % 4)) * 60000);
      if (ch === 'email' && def.key === 'lembrete' && seed % 7 === 0) { status = 'falhou'; at = sendDT; }
      else if (def.key === 'confirmacao') {
        if (['confirmado', 'aguardando', 'em_atendimento', 'finalizado'].includes(a.status)) { status = 'respondida'; at = new Date(delivered.getTime() + (5 + (seed % 40)) * 60000); }
        else { status = 'entregue'; at = delivered; }
      } else { status = (seed + i) % 3 === 0 ? 'entregue' : 'lida'; at = delivered; }
    }
    out.push({ key: def.key, label: def.label, channel: ch, status, at, scheduledFor: sendDT });
  });
  return out.sort((x, y) => x.scheduledFor - y.scheduledFor);
}
function notifSummary(a) {
  const list = apptNotifications(a);
  let sent = 0, received = 0, scheduled = 0, failed = 0, replied = 0, lastReceived = null;
  list.forEach(n => {
    const meta = NOTIF_STATUS[n.status] || {};
    if (n.status === 'agendada') scheduled++; else sent++;
    if (n.status === 'falhou') failed++;
    if (meta.received) { received++; if (n.at && (!lastReceived || n.at > lastReceived)) lastReceived = n.at; }
    if (n.status === 'respondida') replied++;
  });
  return { total: list.length, sent, received, scheduled, failed, replied, lastReceived, confirmed: replied > 0 };
}
// data/hora amigável relativa ao "agora": "hoje · 09:45", "ontem · 18:00", "16 jun · 08:30"
function fmtNotifWhen(d) {
  if (!d) return '';
  const sd = (x, y) => x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate();
  const day = 86400000;
  let pfx;
  if (sd(d, NOW_DT)) pfx = 'hoje';
  else if (sd(d, new Date(NOW_DT.getTime() - day))) pfx = 'ontem';
  else if (sd(d, new Date(NOW_DT.getTime() + day))) pfx = 'amanhã';
  else pfx = `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
  return `${pfx} · ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

// ---- Trilha de alterações (audit log) de um agendamento --------------------
// Determinístico a partir do id/estado do agendamento. Retorna entradas
// ordenadas do mais recente → mais antigo (ideal p/ linha do tempo descendente).
const _AUDIT_ACTORS = ['Ana Paula (Recepção)', 'Carla Mendes (Recepção)', 'Rafael Lima (Recepção)', 'Juliana Prado (Recepção)'];
function apptAuditLog(a) {
  if (!a) return [];
  const seed = _nseed('audit' + a.id);
  const pro = PROS.find(p => p.id === a.pro) || {};
  const drName = p => p && p.name ? `Dr(a). ${p.name.replace(/^(Dra?\.?|Dr\.?)\s*/i, '')}` : 'Profissional';
  const proName = drName(pro);
  const withPro = d => d ? `${proName} · ${d}` : proName;
  const recep = _AUDIT_ACTORS[seed % _AUDIT_ACTORS.length];
  const chLabel = { whatsapp: 'WhatsApp', sms: 'SMS', email: 'e-mail' }[apptChannel(a)] || 'WhatsApp';
  const start = apptDateTime(a);
  const D = minsBefore => new Date(start.getTime() - minsBefore * 60000);
  const dayMin = 1440;
  const out = [];
  // criação (2–12 dias antes)
  const daysAgo = 2 + (seed % 11);
  const online = seed % 3 === 0;
  out.push({
    icon: online ? 'globe' : 'calendar-plus', color: WT.accent,
    title: 'Agendamento criado', when: D(daysAgo * dayMin + (seed % 300)),
    actor: online ? 'Doctoralia (agendamento online)' : recep,
    detail: `${proName} · ${a.start} · ${(PROCS[a.proc] || {}).name || 'Procedimento'}`,
  });
  // confirmação de notificação
  out.push({
    icon: 'send', color: WT.info,
    title: `Confirmação enviada por ${chLabel}`, when: D(daysAgo * dayMin - 120),
    actor: 'Sistema', detail: withPro('Mensagem automática de confirmação de horário.'),
  });
  // remarcação de horário (sempre para status remarcado; às vezes p/ outros)
  if (a.status === 'remarcado' || a.rescheduledFrom || seed % 4 === 0) {
    const mv = a.movedTo;
    const oldHM = mv ? a.start : (a.prevStart || fmtMin((toMin(a.start) - 30 + 24 * 60) % (24 * 60)));
    const newHM = mv ? mv.start : a.start;
    const oldPro = PROS.find(p => p.id === (mv ? a.pro : (a.prevPro || a.pro)));
    const newPro = PROS.find(p => p.id === (mv ? mv.pro : a.pro)) || pro;
    const proPart = oldPro && newPro && oldPro.id !== newPro.id ? `${drName(oldPro)} → ${drName(newPro)}` : `Mesmo profissional · ${drName(newPro)}`;
    const cleanReason = (a.reason || '').replace(/\s*·?\s*era\s+\d{1,2}:\d{2}\s*$/i, '').trim();
    out.push({
      icon: 'calendar-clock', color: WT.warning,
      title: 'Horário remarcado', when: D((1 + (seed % 3)) * dayMin),
      actor: seed % 2 ? `Paciente (${chLabel})` : recep,
      detail: `${oldHM} → ${newHM} · ${proPart}${cleanReason ? ' · ' + cleanReason : ''}`,
    });
  }
  // troca de procedimento (ocasional)
  if (seed % 5 === 0) {
    out.push({
      icon: 'replace', color: WT.fg2,
      title: 'Procedimento alterado', when: D((1 + (seed % 2)) * dayMin + 60),
      actor: recep, detail: withPro(`Retorno → ${(PROCS[a.proc] || {}).name || 'Procedimento'}`),
    });
  }
  // confirmação de presença
  if (['confirmado', 'aguardando', 'em_atendimento', 'finalizado'].includes(a.status)) {
    out.push({ icon: 'user-check', color: WT.success, title: 'Presença confirmada pelo paciente', when: D(dayMin - 200), actor: `Paciente (${chLabel})`, detail: withPro('Respondeu "Sim" ao lembrete de confirmação.') });
  }
  // check-in
  if (['aguardando', 'em_atendimento', 'finalizado'].includes(a.status)) {
    out.push({ icon: 'log-in', color: STATUS.aguardando.fg, title: 'Check-in realizado', when: D(20), actor: recep, detail: withPro('Paciente na sala de espera.') });
  }
  if (['em_atendimento', 'finalizado'].includes(a.status)) {
    out.push({ icon: 'stethoscope', color: STATUS.em_atendimento.fg, title: 'Atendimento iniciado', when: D(-5), actor: proName, detail: proName });
  }
  if (a.status === 'finalizado') {
    out.push({ icon: 'check-check', color: STATUS.finalizado.fg, title: 'Atendimento finalizado', when: D(-(a.dur || 30)), actor: proName, detail: proName });
  }
  if (a.status === 'faltou') {
    out.push({ icon: 'user-x', color: STATUS.faltou.fg, title: 'Marcado como falta', when: D(-15), actor: recep, detail: withPro('Paciente não compareceu.') });
  }
  if (a.status === 'cancelado') {
    out.push({ icon: 'x-circle', color: STATUS.cancelado.dot, title: 'Agendamento cancelado', when: D((seed % 2) * dayMin + 90), actor: seed % 2 ? `Paciente (${chLabel})` : recep, detail: withPro(a.reason || 'Cancelado') });
  }
  return out.sort((x, y) => y.when - x.when);
}

Object.assign(window, {
  apptAuditLog,
  TODAY, WEEK_START, PROS, specsOf, specLabel, proHasSpec, EQUIP, ROOMS, effectiveRoom, roomShort, GRADES, gradesFor, gradeAt, gradeSlotAt, gradeRoomAt, proRoomsOn, gradeAccepts, dayAcceptsCond, PROCS, PROC_LIST, TABELAS, tabelaById, tabelaName, tabelasFor, tabelaValid, procPrice, procsPrice, CONVENIOS, UNITS, CHANNELS, equipBusy, equipBusyText,
  PATIENTS, patientById, cpfOf, ALL_APPTS, SEED_BLOCKS, blockOnDate, blockCoversPro, recurLabel, blockEditable, DOW_ABBR, PATIENT_FIELDS, CLINIC_CONFIGS, PRIORITIES,
  apptProcIds, apptProcList, apptDurSum, apptPriceSum, apptProcLabel, isTeleProc, teleIntegrated, teleInfo,
  NOTIF_CHANNELS, NOTIF_STATUS, apptNotifications, notifSummary, fmtNotifWhen,
});

window.PRO_LIST_LIMIT = PRO_LIST_LIMIT;
