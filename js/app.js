// ═══════════════════════════════════════════════════════════
// CONFIG
// ═══════════════════════════════════════════════════════════
const SHEET_ID = '1XurPErGg5saGH7D-3WuZt8PvGXdCbq9J9NdHqzjmsCU';
const SHEETS_URLS = [
  `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&sheet=Respuestas%20de%20formulario%201`,
  `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv`,
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vQm3ew04YOcQ3ZH4nav5ba0W4w97dxbm09rNJS-oZ862PUHWuEtLa7RXW1w1VeXRI5NCcWRVKw75H8v/pub?output=csv',
];
const STORAGE = 'finanzas_v3';

const BUDGET = {
  alimentacion:    700,
  transporte:     1200,
  servicios:       615,
  deuda:          2122.84,
  ahorro:          700,
  emergencia:      300,
  inversion:      1000,
  negocio:           0,
  entretenimiento: 3000,
  salud:             0,
  educacion:         0,
  ropa:              0,
  vivienda:          0,
  otros:             0,
};
const INCOME_DEFAULT = 12331.09;

const FORM_CAT = {
  'Retiro efectivo'    : 'otros',
  'Gasolina'           : 'transporte',
  'Visa cuotas'        : 'deuda',
  'Luz'                : 'servicios',
  'Internet / Teléfono': 'servicios',
  'Salud'              : 'salud',
  'Educación'          : 'educacion',
  'Ropa'               : 'ropa',
  'Gimnasio / Deporte' : 'entretenimiento',
  'Entretenimiento'    : 'entretenimiento',
  'Ahorro'             : 'ahorro',
  'Deudas / Créditos'  : 'deuda',
  'Familia'            : 'otros',
  'Peces'              : 'otros',
  'Tecnología'         : 'otros',
  'Emergencias'        : 'emergencia',
  'Parqueo'            : 'transporte',
  'Gastos-Carro'       : 'transporte',
  'Despensa'           : 'alimentacion',
  'Comida Rapida'      : 'alimentacion',
  'Aseo Personal'      : 'otros',
  'Barbero'            : 'otros',
  'Suscripciones'      : 'servicios',
  'Negocio'            : 'negocio',
  'Otro'               : 'otros',
};

const FORM_CAT_ALIASES = {
  'Educacion'             : 'Educación',
  'Deudas / Creditos'     : 'Deudas / Créditos',
  'Comida Rápida'         : 'Comida Rapida',
  'Tecnologia'            : 'Tecnología',
  'Internet / Telefono'   : 'Internet / Teléfono',
  'Gasolina '             : 'Gasolina',
  'Salud '                : 'Salud',
  'Entretenimiento '      : 'Entretenimiento',
  'Alimentación'          : 'Despensa',
  'Alimentacion'          : 'Despensa',
};

const CAT_CFG = {
  alimentacion:    { label:'Alimentación',    icon:'🍔', color:'#ff6b6b' },
  transporte:      { label:'Transporte',       icon:'🚗', color:'#ffd166' },
  vivienda:        { label:'Vivienda',         icon:'🏠', color:'#f472b6' },
  servicios:       { label:'Servicios/Suscr.', icon:'💡', color:'#a78bfa' },
  salud:           { label:'Salud',            icon:'🏥', color:'#34d399' },
  educacion:       { label:'Educación',        icon:'📚', color:'#60a5fa' },
  entretenimiento: { label:'Entretenimiento',  icon:'🎮', color:'#fb923c' },
  ropa:            { label:'Ropa',             icon:'👕', color:'#e879f9' },
  inversion:       { label:'Inversión',        icon:'📈', color:'#00d4aa' },
  ahorro:          { label:'Ahorro',           icon:'🏦', color:'#38bdf8' },
  emergencia:      { label:'Emergencia',       icon:'🛡️', color:'#f59e0b' },
  deuda:           { label:'Deuda/Cuotas',     icon:'💳', color:'#f87171' },
  negocio:         { label:'Negocio',          icon:'💼', color:'#818cf8' },
  otros:           { label:'Otros',            icon:'📦', color:'#94a3b8' },
};

const RULE_CFG = [
  { key:'necesario',  pct:50, label:'50% — Lo Necesario', color:'#6c63ff', tip:'Vivienda, alim., transporte, servicios, deuda.' },
  { key:'inversion',  pct:15, label:'15% — Inversión',    color:'#00d4aa', tip:'Fondos, educación, activos.' },
  { key:'emergencia', pct:20, label:'20% — Emergencia',   color:'#ffd166', tip:'Cuenta de acceso rápido.' },
  { key:'disfrute',   pct:15, label:'15% — Disfrute',     color:'#ff6b6b', tip:'Entretenimiento, ropa, gustos.' },
];

const CAT_RULE = {
  alimentacion:'necesario', transporte:'necesario', vivienda:'necesario',
  servicios:'necesario', salud:'necesario', deuda:'necesario', negocio:'inversion', otros:'necesario',
  educacion:'inversion', inversion:'inversion',
  ahorro:'emergencia',
  emergencia:'emergencia',
  entretenimiento:'disfrute', ropa:'disfrute',
};

// ═══════════════════════════════════════════════════════════
// STATE
// ═══════════════════════════════════════════════════════════
let stored = JSON.parse(localStorage.getItem(STORAGE) || 'null');
let db = stored || { manual:[], tarjetas:[], ingresos:{}, sheetsData:[] };
if (!db.manual)     db.manual    = [];
if (!db.tarjetas)   db.tarjetas  = [];
if (!db.ingresos)   db.ingresos  = {};
if (!db.sheetsData) db.sheetsData = [];

function save() { localStorage.setItem(STORAGE, JSON.stringify(db)); }

// ═══════════════════════════════════════════════════════════
// BILLING CYCLE  (día 25 prev → día 24 actual)
// ═══════════════════════════════════════════════════════════
function getCycleDates(label) {
  const [y, m] = label.split('-').map(Number);
  return {
    start: new Date(y, m - 2, 25),
    end:   new Date(y, m - 1, 24),
  };
}

function formatCycleLabel(label) {
  const [y, m] = label.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('es', { month:'long', year:'numeric' })
           .replace(/^\w/, c => c.toUpperCase());
}

function dateInCycle(dateStr, cycleLabel) {
  if (!dateStr) return false;
  const d = new Date(dateStr + 'T12:00');
  const { start, end } = getCycleDates(cycleLabel);
  return d >= start && d <= end;
}

// ═══════════════════════════════════════════════════════════
// CYCLE SELECTOR
// ═══════════════════════════════════════════════════════════
const cycleSelect = document.getElementById('cycleSelect');
const now = new Date();

function calcCurrentCycle() {
  let m = now.getMonth() + 1;
  let y = now.getFullYear();
  if (now.getDate() >= 25) { m++; if (m > 12) { m = 1; y++; } }
  return `${y}-${String(m).padStart(2, '0')}`;
}
let currentCycle = calcCurrentCycle();

function initCycles() {
  const opts = [];
  const [cy, cm] = currentCycle.split('-').map(Number);
  for (let i = 0; i < 13; i++) {
    let m = cm - i; let y = cy;
    if (m <= 0) { m += 12; y--; }
    const val = `${y}-${String(m).padStart(2, '0')}`;
    opts.push(`<option value="${val}">${formatCycleLabel(val)}</option>`);
  }
  cycleSelect.innerHTML = opts.join('');
  cycleSelect.value = currentCycle;
}
cycleSelect.addEventListener('change', () => { currentCycle = cycleSelect.value; renderAll(); });

// ═══════════════════════════════════════════════════════════
// GOOGLE SHEETS FETCH
// ═══════════════════════════════════════════════════════════
async function fetchSheets() {
  const status = document.getElementById('syncStatus');
  status.textContent = 'Sincronizando…';
  let lastErr = '';
  for (const url of SHEETS_URLS) {
    try {
      const res = await fetch(url, { cache:'no-store' });
      if (!res.ok) { lastErr = 'HTTP ' + res.status; continue; }
      const text = await res.text();
      if (!text || text.length < 20) { lastErr = 'Respuesta vacía'; continue; }
      const rows = parseCSV(text);
      if (!rows.length) { lastErr = 'CSV sin filas'; continue; }
      db.sheetsData = rows;
      db.lastSync = new Date().toISOString();
      save();
      const t = new Date(db.lastSync);
      status.textContent = `✓ ${t.toLocaleTimeString('es', { hour:'2-digit', minute:'2-digit' })}`;
      renderAll();
      toast(`✓ ${rows.length} registros cargados de Google Sheets`);
      return;
    } catch (e) { lastErr = e.message; console.error('URL falló:', url, e); }
  }
  status.textContent = '⚠ Sin conexión';
  toast('Sin conexión con Sheets. Datos locales activos. (' + lastErr + ')');
}

function parseCSV(text) {
  const lines = text.trim().split('\n');
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map(s => s.trim().replace(/^"|"$/g, ''));
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCSVLine(lines[i]);
    if (cols.length < 4) continue;
    const obj = {};
    headers.forEach((h, j) => obj[h] = (cols[j] || '').replace(/^"|"$/g, '').trim());
    rows.push(obj);
  }
  return rows;
}

function splitCSVLine(line) {
  const result = []; let cur = ''; let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') { inQ = !inQ; }
    else if (c === ',' && !inQ) { result.push(cur); cur = ''; }
    else cur += c;
  }
  result.push(cur);
  return result;
}

// Columnas: A Marca temporal | B Fecha del gasto | C Categoría | D Descripción | E Monto
//           F ¿Presupuestado? | G Tengo que cobrar?
function sheetsRowToGasto(row, idx) {
  const fecha    = row['Fecha del gasto'] || '';
  const catForm  = (row['Categoría del gasto'] || '').trim();
  const desc     = row['Descripción del gasto'] || '';
  const montoStr = row['Monto del gasto'] || '0';
  const presup   = row['¿Este gasto estaba presupuestado?'] || row['¿Este gasto estaba presupuestado? '] || '';
  const cobrar   = row['Tengo que cobrar este monto?'] || row['Tengo que cobrar este monto? '] || '';

  const dateISO   = parseFormDate(fecha);
  const amount    = parseFloat(String(montoStr).replace(/[^0-9.]/g, '')) || 0;
  const canonical = FORM_CAT_ALIASES[catForm.trim()] || catForm.trim();
  const cat       = FORM_CAT[canonical] || 'otros';

  return {
    id: 's' + idx,
    amount,
    date: dateISO,
    cat,
    catForm,
    desc: desc || catForm,
    method: 'form',
    recurrent: 'no',
    cobrar: cobrar && cobrar.trim() !== '' && cobrar.trim().toLowerCase() !== 'no' ? cobrar.trim() : '',
    budgeted: presup.trim().toLowerCase().startsWith('s') ? 'si' : 'no',
    src: 'sheets',
  };
}

function parseFormDate(str) {
  if (!str) return '';
  str = str.trim();
  const m1 = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m1) {
    const [, p1, p2, y] = m1;
    const d1 = parseInt(p1), d2 = parseInt(p2);
    if (d1 > 12) return `${y}-${p2.padStart(2,'0')}-${p1.padStart(2,'0')}`;
    if (d2 > 12) return `${y}-${p1.padStart(2,'0')}-${p2.padStart(2,'0')}`;
    return `${y}-${p2.padStart(2,'0')}-${p1.padStart(2,'0')}`;
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  return str;
}

// ═══════════════════════════════════════════════════════════
// DATA HELPERS
// ═══════════════════════════════════════════════════════════
function getGastosMes() {
  const sheetsGastos = db.sheetsData.map((r, i) => sheetsRowToGasto(r, i)).filter(g => g.amount > 0);
  return [...sheetsGastos, ...db.manual].filter(g => dateInCycle(g.date, currentCycle));
}
function getIncome() { return db.ingresos[currentCycle] || INCOME_DEFAULT; }

function byCategory() {
  const cats = {};
  getGastosMes().forEach(g => { cats[g.cat] = (cats[g.cat] || 0) + g.amount; });
  return cats;
}
const q   = n  => `Q${(n || 0).toLocaleString('es', { minimumFractionDigits:2, maximumFractionDigits:2 })}`;
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;

// ═══════════════════════════════════════════════════════════
// NAVIGATION
// ═══════════════════════════════════════════════════════════
function showPage(id, btn) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  document.getElementById('page-' + id).classList.add('active');
  if (btn) btn.classList.add('active');
  renderAll();
}

// ═══════════════════════════════════════════════════════════
// RENDER ALL
// ═══════════════════════════════════════════════════════════
if (window.ChartDataLabels) { Chart.register(ChartDataLabels); }
let charts = {};
function destroyChart(key) { if (charts[key]) { charts[key].destroy(); delete charts[key]; } }

function renderAll() {
  const income = getIncome();
  document.getElementById('incomeDisplay').textContent =
    income.toLocaleString('es', { minimumFractionDigits:2, maximumFractionDigits:2 });
  const { start, end } = getCycleDates(currentCycle);
  document.getElementById('cycleRange').innerHTML =
    `<strong>${start.toLocaleDateString('es', { day:'2-digit', month:'short' })}</strong> → ` +
    `<strong>${end.toLocaleDateString('es', { day:'2-digit', month:'short', year:'numeric' })}</strong>`;

  renderKPIs(income);
  renderBudgetChart();
  renderRuleBars(income);
  renderCatChart();
  renderCobrar();
  renderAlerts(income);
  renderGastosTable();
  renderTopChart();
  renderTimeline();
  renderCumulChart();
  renderBudgetedChart();
  renderDiagnostico();
  renderUnbudgeted();
  renderTopGastos();
  renderPresupuesto();
}

// ── KPIs ─────────────────────────────────────────────────
function renderKPIs(income) {
  const gastos = getGastosMes();
  const total  = gastos.reduce((s, g) => s + g.amount, 0);
  const left   = income - total;
  const totalBudget = Object.values(BUDGET).reduce((a, b) => a + b, 0);
  document.getElementById('kpi-cards').innerHTML = `
    <div class="card card-sm">
      <div class="card-title">Ingreso neto</div>
      <div class="card-value pos">${q(income)}</div>
      <div class="card-sub">Ciclo actual</div>
    </div>
    <div class="card card-sm">
      <div class="card-title">Total gastado</div>
      <div class="card-value ${total > income * 0.9 ? 'neg' : 'warn'}">${q(total)}</div>
      <div class="card-sub">${pct(total, income)}% del ingreso</div>
    </div>
    <div class="card card-sm">
      <div class="card-title">Disponible</div>
      <div class="card-value ${left < 0 ? 'neg' : 'pos'}">${q(left)}</div>
      <div class="card-sub">${left < 0 ? '⚠ Déficit' : 'Sin comprometer'}</div>
    </div>
    <div class="card card-sm">
      <div class="card-title">vs Presupuesto</div>
      <div class="card-value ${total > totalBudget ? 'neg' : 'pos'}">${pct(total, totalBudget)}%</div>
      <div class="card-sub">Presup: ${q(totalBudget)}</div>
    </div>
  `;
}

// ── BUDGET VS REAL CHART ──────────────────────────────────
function renderBudgetChart() {
  destroyChart('budget');
  const cats = byCategory();
  const allCats = new Set([...Object.keys(cats), ...Object.keys(BUDGET).filter(k => BUDGET[k] > 0)]);
  const labels = [], budgets = [], actuals = [];
  allCats.forEach(k => {
    const b = BUDGET[k] || 0; const a = cats[k] || 0;
    if (b === 0 && a === 0) return;
    const cfg = CAT_CFG[k];
    labels.push((cfg?.icon || '') + (cfg?.label || k));
    budgets.push(b);
    actuals.push(a);
  });
  const ctx = document.getElementById('budgetChart').getContext('2d');
  charts.budget = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label:'Presupuesto', data:budgets, backgroundColor:'rgba(108,99,255,.25)', borderColor:'rgba(108,99,255,.7)', borderWidth:1, borderRadius:4 },
        { label:'Real',        data:actuals, backgroundColor:actuals.map((a, i) => a > budgets[i] ? 'rgba(255,107,107,.7)' : 'rgba(0,212,170,.7)'), borderRadius:4 },
      ],
    },
    options: {
      responsive:true, maintainAspectRatio:false, indexAxis:'y',
      plugins: {
        legend: { labels:{ color:'#8b8fa8', font:{ size:11 } } },
        tooltip: { callbacks:{ label: c => ` ${q(c.parsed.x)}` } },
        datalabels: { display:false },
      },
      scales: {
        x: { ticks:{ color:'#8b8fa8', callback: v => `Q${v}` }, grid:{ color:'#2e3148' } },
        y: { ticks:{ color:'#8b8fa8' }, grid:{ display:false } },
      },
    },
  });
}

// ── RULE BARS ─────────────────────────────────────────────
function renderRuleBars(income) {
  const cats = byCategory();
  const ruleSpend = {};
  RULE_CFG.forEach(r => { ruleSpend[r.key] = 0; });
  Object.entries(cats).forEach(([cat, amt]) => {
    const rule = CAT_RULE[cat] || 'necesario';
    ruleSpend[rule] = (ruleSpend[rule] || 0) + amt;
  });
  document.getElementById('rule-bars').innerHTML = RULE_CFG.map(r => {
    const budget = income * r.pct / 100;
    const spent  = ruleSpend[r.key] || 0;
    const p      = budget ? Math.min(100, Math.round(spent / budget * 100)) : 0;
    const over   = spent > budget && budget > 0;
    return `<div class="rule-item">
      <div class="rule-header">
        <div class="rule-label">
          <span class="rule-badge" style="background:${r.color}22;color:${r.color}">${r.pct}%</span>${r.label}
        </div>
        <span style="font-size:12px;color:${over ? 'var(--danger)' : 'var(--muted)'}">${q(spent)} / ${q(budget)}</span>
      </div>
      <div class="bar-bg"><div class="bar-fill" style="width:${p}%;background:${over ? 'var(--danger)' : r.color}"></div></div>
      <div class="rule-sub"><span>${r.tip}</span><span style="color:${over ? 'var(--danger)' : 'var(--muted)'}">${p}%${over ? ' ⚠' : ''}</span></div>
    </div>`;
  }).join('');
}

// ── CAT DONUT ─────────────────────────────────────────────
function renderCatChart() {
  destroyChart('cat');
  const cats = byCategory();
  const keys = Object.keys(cats);
  if (!keys.length) return;
  const ctx = document.getElementById('catChart').getContext('2d');
  charts.cat = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: keys.map(k => (CAT_CFG[k]?.icon || '') + ' ' + (CAT_CFG[k]?.label || k)),
      datasets: [{ data:Object.values(cats), backgroundColor:keys.map(k => CAT_CFG[k]?.color || '#94a3b8'), borderWidth:0 }],
    },
    options: {
      responsive:true, maintainAspectRatio:false,
      plugins: {
        legend: { position:'right', labels:{ color:'#8b8fa8', font:{ size:11 }, padding:8, boxWidth:12 } },
        tooltip: { callbacks:{ label: c => ` ${q(c.parsed)}` } },
        datalabels: {
          display: ctx => ctx.dataset.data[ctx.dataIndex] / Object.values(cats).reduce((a, b) => a + b, 0) >= 0.05,
          color: '#fff',
          font: { size:10, weight:'bold' },
          formatter: (val) => {
            const total = Object.values(cats).reduce((a, b) => a + b, 0);
            return total ? Math.round(val / total * 100) + '%' : '';
          },
        },
      },
    },
  });
}

// ── POR COBRAR ────────────────────────────────────────────
function renderCobrar() {
  const gastos = getGastosMes().filter(g => g.cobrar && g.cobrar.toLowerCase() !== 'no');
  const el = document.getElementById('cobrar-section');
  if (!gastos.length) {
    el.innerHTML = '<div class="empty" style="padding:20px"><div class="empty-icon">✅</div><div>Sin gastos por cobrar.</div></div>';
    return;
  }
  const byPerson = {};
  gastos.forEach(g => { byPerson[g.cobrar] = byPerson[g.cobrar] || []; byPerson[g.cobrar].push(g); });
  const grandTotal = gastos.reduce((s, g) => s + g.amount, 0);
  el.innerHTML = Object.entries(byPerson).map(([person, gs]) => {
    const total = gs.reduce((s, g) => s + g.amount, 0);
    return `<div style="margin-bottom:14px">
      <div style="display:flex;justify-content:space-between;margin-bottom:8px">
        <strong>${person}</strong><span class="warn" style="font-weight:700">${q(total)}</span>
      </div>
      ${gs.map(g => `<div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted);padding:4px 0;border-bottom:1px solid var(--border)">
        <span>${g.desc}</span><span>${q(g.amount)}</span>
      </div>`).join('')}
    </div>`;
  }).join('') + `<div style="display:flex;justify-content:space-between;padding-top:12px;margin-top:4px;border-top:2px solid var(--border)">
    <span style="font-size:13px;font-weight:700;color:var(--text)">Total pendiente</span>
    <span style="font-size:16px;font-weight:700;color:var(--warning)">${q(grandTotal)}</span>
  </div>`;
}

// ── ALERTS ────────────────────────────────────────────────
function renderAlerts(income) {
  const total = getGastosMes().reduce((s, g) => s + g.amount, 0);
  const cats  = byCategory();
  const alerts = [];
  if (income && total > income)
    alerts.push({ type:'danger', msg:`🚨 Gastos (${q(total)}) superan el ingreso (${q(income)}). Déficit: ${q(total - income)}.` });
  else if (income && total > income * 0.9)
    alerts.push({ type:'warning', msg:`⚡ Llevas el ${pct(total, income)}% del ingreso gastado.` });
  const rec = (cats.entretenimiento || 0) + (cats.ropa || 0);
  if (income && rec > income * 0.15)
    alerts.push({ type:'warning', msg:`Entretenimiento + ropa: ${q(rec)} (${pct(rec, income)}% del ingreso). Recomendado: máx 10%.` });
  db.tarjetas.forEach(t => {
    if (t.limit && t.used / t.limit > 0.8)
      alerts.push({ type:'danger', msg:`💳 ${t.name} al ${pct(t.used, t.limit)}% del límite.` });
  });
  document.getElementById('alerts-section').innerHTML =
    alerts.length ? alerts.map(a => `<div class="alert alert-${a.type}"><span>${a.msg}</span></div>`).join('') : '';
}

// ── GASTOS TABLE ──────────────────────────────────────────
function renderGastosTable() {
  const gastos = getGastosMes().sort((a, b) => b.date.localeCompare(a.date));
  document.getElementById('gastos-count').textContent = `(${gastos.length} registros)`;
  const tbody = document.getElementById('gastos-table');
  const empty = document.getElementById('gastos-empty');
  if (!gastos.length) { tbody.innerHTML = ''; empty.style.display = 'block'; return; }
  empty.style.display = 'none';
  tbody.innerHTML = gastos.map(g => {
    const cfg = CAT_CFG[g.cat] || { icon:'📦', label:g.cat, color:'#94a3b8' };
    const d   = g.date ? new Date(g.date + 'T12:00').toLocaleDateString('es', { day:'2-digit', month:'short' }) : '';
    const cobrarTag = g.cobrar ? `<span class="cobrar-tag">${g.cobrar}</span>` : '';
    return `<tr>
      <td style="color:var(--muted);white-space:nowrap">${d}</td>
      <td>${g.desc || '—'}</td>
      <td><span class="badge" style="background:${cfg.color}22;color:${cfg.color}">${cfg.icon} ${cfg.label}</span></td>
      <td>${cobrarTag}</td>
      <td style="font-weight:700;color:var(--danger);white-space:nowrap">-${q(g.amount)}</td>
    </tr>`;
  }).join('');
}

// ── TOP CHART ─────────────────────────────────────────────
function renderTopChart() {
  destroyChart('top');
  const cats   = byCategory();
  const sorted = Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 8);
  if (!sorted.length) return;
  const ctx = document.getElementById('topChart').getContext('2d');
  charts.top = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: sorted.map(([k]) => (CAT_CFG[k]?.icon || '') + ' ' + (CAT_CFG[k]?.label || k)),
      datasets: [{ data:sorted.map(([, v]) => v), backgroundColor:sorted.map(([k]) => (CAT_CFG[k]?.color || '#6c63ff') + 'cc'), borderRadius:6, borderSkipped:false }],
    },
    options: {
      responsive:true, maintainAspectRatio:false, indexAxis:'y',
      plugins: { legend:{ display:false }, tooltip:{ callbacks:{ label: c => ` ${q(c.parsed.x)}` } }, datalabels:{ display:false } },
      scales: {
        x: { ticks:{ color:'#8b8fa8', callback: v => `Q${v}` }, grid:{ color:'#2e3148' } },
        y: { ticks:{ color:'#8b8fa8' }, grid:{ display:false } },
      },
    },
  });
}

// ── TIMELINE POR DÍA ──────────────────────────────────────
function renderTimeline() {
  destroyChart('timeline');
  const gastos = getGastosMes();
  if (!gastos.length) return;
  const byDay = {};
  gastos.forEach(g => { if (g.date) byDay[g.date] = (byDay[g.date] || 0) + g.amount; });
  const { start, end } = getCycleDates(currentCycle);
  const days = [], vals = [];
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const key = d.toISOString().slice(0, 10);
    days.push(d.toLocaleDateString('es', { day:'2-digit', month:'short' }));
    vals.push(byDay[key] || 0);
  }
  const ctx = document.getElementById('timelineChart').getContext('2d');
  charts.timeline = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: days,
      datasets: [{
        label: 'Gasto diario', data:vals,
        backgroundColor: vals.map(v => v > 2000 ? 'rgba(255,107,107,.8)' : v > 1000 ? 'rgba(255,209,102,.8)' : 'rgba(108,99,255,.6)'),
        borderRadius: 3,
      }],
    },
    options: {
      responsive:true, maintainAspectRatio:false,
      plugins: { legend:{ display:false }, tooltip:{ callbacks:{ label: c => ` ${q(c.parsed.y)}` } }, datalabels:{ display:false } },
      scales: {
        x: { ticks:{ color:'#8b8fa8', maxRotation:45, font:{ size:10 } }, grid:{ display:false } },
        y: { ticks:{ color:'#8b8fa8', callback: v => `Q${v}` }, grid:{ color:'#2e3148' } },
      },
    },
  });
}

// ── GASTO ACUMULADO ───────────────────────────────────────
function renderCumulChart() {
  destroyChart('cumul');
  const gastos = getGastosMes();
  const income = getIncome();
  if (!gastos.length) return;
  const byDay = {};
  gastos.forEach(g => { if (g.date) byDay[g.date] = (byDay[g.date] || 0) + g.amount; });
  const { start, end } = getCycleDates(currentCycle);
  const days = [], cumul = []; let acc = 0;
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const key = d.toISOString().slice(0, 10);
    acc += (byDay[key] || 0);
    days.push(d.toLocaleDateString('es', { day:'2-digit', month:'short' }));
    cumul.push(acc);
  }
  const ctx = document.getElementById('cumulChart').getContext('2d');
  charts.cumul = new Chart(ctx, {
    type: 'line',
    data: {
      labels: days,
      datasets: [
        { label:'Acumulado', data:cumul, borderColor:'#ff6b6b', backgroundColor:'rgba(255,107,107,.1)', fill:true, tension:.3, borderWidth:2, pointRadius:0 },
        { label:'Ingreso',   data:days.map(() => income), borderColor:'#00d4aa', borderWidth:1.5, borderDash:[6,4], pointRadius:0, fill:false },
      ],
    },
    options: {
      responsive:true, maintainAspectRatio:false,
      plugins: { legend:{ labels:{ color:'#8b8fa8', font:{ size:11 } } }, tooltip:{ callbacks:{ label: c => ` ${q(c.parsed.y)}` } }, datalabels:{ display:false } },
      scales: {
        x: { ticks:{ color:'#8b8fa8', font:{ size:9 }, maxRotation:45 }, grid:{ display:false } },
        y: { ticks:{ color:'#8b8fa8', callback: v => `Q${v}` }, grid:{ color:'#2e3148' } },
      },
    },
  });
}

// ── PRESUPUESTADO VS NO ───────────────────────────────────
function renderBudgetedChart() {
  destroyChart('budgeted');
  const gastos = getGastosMes();
  if (!gastos.length) return;
  const si = gastos.filter(g => g.budgeted === 'si' || g.budgeted === undefined).reduce((s, g) => s + g.amount, 0);
  const no = gastos.filter(g => g.budgeted === 'no').reduce((s, g) => s + g.amount, 0);
  const ctx = document.getElementById('budgetedChart').getContext('2d');
  charts.budgeted = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Presupuestado', 'No presupuestado'],
      datasets: [{ data:[si, no], backgroundColor:['rgba(0,212,170,.7)', 'rgba(255,107,107,.7)'], borderWidth:0 }],
    },
    options: {
      responsive:true, maintainAspectRatio:false,
      plugins: {
        legend: { position:'bottom', labels:{ color:'#8b8fa8', font:{ size:12 }, padding:16 } },
        tooltip: { callbacks:{ label: c => ` ${q(c.parsed)}` } },
        datalabels: { display:false },
      },
    },
  });
}

// ── DIAGNÓSTICO ───────────────────────────────────────────
function renderDiagnostico() {
  const income = getIncome();
  const cats   = byCategory();
  const total  = Object.values(cats).reduce((a, b) => a + b, 0);
  const tips   = [];

  Object.entries(BUDGET).forEach(([cat, budget]) => {
    const real = cats[cat] || 0;
    if (budget > 0 && real > budget * 1.1) {
      const cfg = CAT_CFG[cat];
      tips.push({ type:'danger', msg:`${cfg?.icon || ''} <strong>${cfg?.label || cat}</strong>: gastaste ${q(real)} vs presupuesto ${q(budget)} (+${q(real - budget)}).` });
    }
  });

  const ruleSpend = {};
  RULE_CFG.forEach(r => { ruleSpend[r.key] = 0; });
  Object.entries(cats).forEach(([cat, amt]) => { ruleSpend[CAT_RULE[cat] || 'necesario'] += amt; });

  if (income) {
    RULE_CFG.forEach(r => {
      const budget = income * r.pct / 100;
      const spent  = ruleSpend[r.key] || 0;
      if (spent > budget)
        tips.push({ type:'warning', msg:`⚠️ <strong>${r.label}</strong>: gastaste ${q(spent)} (límite ${q(budget)}, exceso ${q(spent - budget)}).` });
    });

    const invSpent  = ruleSpend['inversion'] || 0;
    const invBudget = income * ((RULE_CFG.find(r => r.key === 'inversion') || { pct:15 }).pct) / 100;
    if (invSpent === 0)
      tips.push({ type:'danger', msg:`🚨 <strong>Inversión en cero</strong>: No has destinado nada a inversión este ciclo (meta: ${q(invBudget)}). Prioriza esto.` });
    else if (invSpent < invBudget * 0.5)
      tips.push({ type:'warning', msg:`📉 <strong>Inversión baja</strong>: Solo ${q(invSpent)} de ${q(invBudget)} meta de inversión (${pct(invSpent, invBudget)}%).` });
    else if (invSpent >= invBudget)
      tips.push({ type:'success', msg:`✅ <strong>Inversión</strong>: Cumpliste la meta con ${q(invSpent)} (${pct(invSpent, income)}% del ingreso).` });

    const emgSpent  = ruleSpend['emergencia'] || 0;
    const emgBudget = income * ((RULE_CFG.find(r => r.key === 'emergencia') || { pct:15 }).pct) / 100;
    if (emgSpent < emgBudget * 0.5 && emgBudget > 0)
      tips.push({ type:'warning', msg:`🛡️ <strong>Fondo emergencia bajo</strong>: Solo ${q(emgSpent)} de ${q(emgBudget)} meta (${pct(emgSpent, emgBudget)}%). Aumenta tu red de seguridad.` });
  }

  const inv = (cats.inversion || 0) + (cats.emergencia || 0);
  if (income && inv >= income * 0.30)
    tips.push({ type:'success', msg:`✅ Cumples la meta de ahorro/inversión: ${q(inv)} (${pct(inv, income)}% del ingreso).` });

  const unbudgeted = getGastosMes().filter(g => g.budgeted === 'no');
  if (unbudgeted.length) {
    const tot = unbudgeted.reduce((s, g) => s + g.amount, 0);
    tips.push({ type:'warning', msg:`⚡ Tienes <strong>${unbudgeted.length} gastos no presupuestados</strong> por ${q(tot)}. Revisa la pestaña Análisis.` });
  }

  const cobrar = getGastosMes().filter(g => g.cobrar && g.cobrar.toLowerCase() !== 'no' && g.cobrar.trim() !== '');
  if (cobrar.length) {
    const tot   = cobrar.reduce((s, g) => s + g.amount, 0);
    const names = [...new Map(
      cobrar.flatMap(g => g.cobrar.split(',').map(n => n.trim()).filter(Boolean))
            .map(n => [n.toLowerCase(), n])
    ).values()].join(', ');
    tips.push({ type:'info', msg:`💰 ${q(tot)} pendientes de cobrar a <strong>${names}</strong>.` });
  }

  if (income && total > income)
    tips.push({ type:'danger', msg:`🚨 Déficit de ${q(total - income)}. Gastos superiores al ingreso.` });

  if (!tips.length)
    tips.push({ type:'success', msg:'✅ Tus finanzas van bien este ciclo. Sigue así.' });

  document.getElementById('diagnostico').innerHTML =
    tips.map(t => `<div class="alert alert-${t.type}"><span>${t.msg}</span></div>`).join('');
}

// ── NO PRESUPUESTADOS ─────────────────────────────────────
function renderUnbudgeted() {
  const gastos = getGastosMes().filter(g => g.budgeted === 'no').sort((a, b) => b.amount - a.amount);
  const tbody  = document.getElementById('unbudgeted-table');
  const empty  = document.getElementById('unbudgeted-empty');
  if (!gastos.length) { tbody.innerHTML = ''; empty.style.display = 'block'; return; }
  empty.style.display = 'none';
  tbody.innerHTML = gastos.map(g => {
    const cfg = CAT_CFG[g.cat] || { icon:'📦', label:g.cat, color:'#94a3b8' };
    const d   = g.date ? new Date(g.date + 'T12:00').toLocaleDateString('es', { day:'2-digit', month:'short' }) : '';
    return `<tr>
      <td style="color:var(--muted)">${d}</td>
      <td>${g.desc || '—'}</td>
      <td><span class="badge" style="background:${cfg.color}22;color:${cfg.color}">${cfg.icon} ${cfg.label}</span></td>
      <td style="font-weight:700;color:var(--danger)">-${q(g.amount)}</td>
    </tr>`;
  }).join('');
}

// ── TOP GASTOS ────────────────────────────────────────────
let topSort = 'amount';
function setTopSort(mode) {
  topSort = mode;
  ['amount', 'cat'].forEach(m => {
    const btn = document.getElementById('sort-' + m);
    if (!btn) return;
    btn.style.background   = m === mode ? 'var(--accent)' : 'transparent';
    btn.style.color        = m === mode ? '#fff' : 'var(--muted)';
    btn.style.borderColor  = m === mode ? 'var(--accent)' : 'var(--border)';
  });
  renderTopGastos();
}

function renderTopGastos() {
  const allGastos = getGastosMes();
  const gastos = topSort === 'cat'
    ? [...allGastos].sort((a, b) => {
        const la = CAT_CFG[a.cat]?.label || a.cat;
        const lb = CAT_CFG[b.cat]?.label || b.cat;
        return la.localeCompare(lb, 'es') || (b.amount - a.amount);
      })
    : [...allGastos].sort((a, b) => b.amount - a.amount);

  const total = gastos.reduce((s, g) => s + g.amount, 0);
  const avg   = gastos.length ? total / gastos.length : 0;

  document.getElementById('tg-total').textContent = q(total);
  document.getElementById('tg-count').textContent = `${gastos.length} transacciones`;
  document.getElementById('tg-avg').textContent   = q(avg);
  document.getElementById('tg-top1').textContent  = gastos[0]
    ? `Mayor: ${gastos[0].desc || gastos[0].catForm} (${q(gastos[0].amount)})` : '—';

  const tbody = document.getElementById('top-table');
  const empty = document.getElementById('top-empty');
  if (!gastos.length) { tbody.innerHTML = ''; empty.style.display = 'block'; }
  else {
    empty.style.display = 'none';
    const maxAmt = Math.max(...gastos.map(g => g.amount), 1);
    tbody.innerHTML = gastos.map((g, i) => {
      const cfg  = CAT_CFG[g.cat] || { icon:'📦', label:g.cat, color:'#94a3b8' };
      const d    = g.date ? new Date(g.date + 'T12:00').toLocaleDateString('es', { day:'2-digit', month:'short' }) : '';
      const rank = topSort === 'cat'
        ? `<span style="color:var(--muted)">${i + 1}</span>`
        : (i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `<span style="color:var(--muted)">${i + 1}</span>`);
      const barW = Math.round(g.amount / maxAmt * 100);
      return `<tr>
        <td style="text-align:center">${rank}</td>
        <td>
          <div style="font-weight:600">${g.desc || '—'}</div>
          <div style="height:4px;background:var(--surface2);border-radius:4px;margin-top:4px;width:120px">
            <div style="height:4px;border-radius:4px;background:${cfg.color};width:${barW}%"></div>
          </div>
        </td>
        <td><span class="badge" style="background:${cfg.color}22;color:${cfg.color}">${cfg.icon} ${cfg.label}</span></td>
        <td style="color:var(--muted);white-space:nowrap">${d}</td>
        <td style="font-weight:700;color:var(--danger);white-space:nowrap">${q(g.amount)}</td>
      </tr>`;
    }).join('');
  }

  const cats = {}, catCount = {};
  gastos.forEach(g => {
    cats[g.cat]     = (cats[g.cat]     || 0) + g.amount;
    catCount[g.cat] = (catCount[g.cat] || 0) + 1;
  });
  const sortedCats = Object.entries(cats).sort((a, b) => b[1] - a[1]);
  document.getElementById('catsum-table').innerHTML = sortedCats.map(([cat, amt], i) => {
    const cfg = CAT_CFG[cat] || { icon:'📦', label:cat, color:'#94a3b8' };
    const p   = total ? Math.round(amt / total * 100) : 0;
    return `<tr>
      <td style="color:var(--muted);text-align:center">${i + 1}</td>
      <td><span class="badge" style="background:${cfg.color}22;color:${cfg.color}">${cfg.icon} ${cfg.label}</span></td>
      <td style="color:var(--muted);text-align:center">${catCount[cat]}</td>
      <td style="font-weight:700;color:var(--danger)">${q(amt)}</td>
      <td>
        <div style="display:flex;align-items:center;gap:8px">
          <div style="flex:1;height:6px;background:var(--surface2);border-radius:4px">
            <div style="height:6px;border-radius:4px;background:${cfg.color};width:${p}%"></div>
          </div>
          <span style="font-size:11px;color:var(--muted);min-width:28px">${p}%</span>
        </div>
      </td>
    </tr>`;
  }).join('');

  const income      = getIncome();
  const noSanoItems = [
    { cat:'entretenimiento', label:'Entretenimiento',          tip:'Incluye salidas, streaming, cine. Sano: máx 10% del ingreso.', icon:'🎮' },
    { cat:'otros',           label:'Gastos varios / Retiro efectivo', tip:'Efectivo sin categoría clara es un hoyo financiero — difícil de rastrear.', icon:'📦' },
    { cat:'ropa',            label:'Ropa / Moda',              tip:'Compras de impulso. Sano: máx 5% del ingreso.', icon:'👕' },
    { cat:'alimentacion',    label:'Comida rápida',            tip:'Comer fuera frecuentemente puede duplicar tu gasto de alimentación vs cocinar en casa.', icon:'🍔', subcat:true },
  ];
  document.getElementById('no-sano-section').innerHTML = noSanoItems.map(item => {
    const amt = cats[item.cat] || 0;
    if (!amt) return '';
    const p      = income ? pct(amt, income) : 0;
    const isHigh = p > 10;
    return `<div class="alert alert-${isHigh ? 'warning' : 'info'}" style="flex-direction:column;gap:4px">
      <div style="display:flex;justify-content:space-between;width:100%">
        <strong>${item.icon} ${item.label}</strong>
        <span style="font-weight:700">${q(amt)} (${p}%)</span>
      </div>
      <div style="font-size:11px;opacity:.8">${item.tip}</div>
      ${isHigh ? `<div style="font-size:11px;font-weight:600;margin-top:2px">⚠ Excede el límite recomendado — considera reducirlo Q${Math.round(amt - income * 0.1)} este ciclo.</div>` : ''}
    </div>`;
  }).join('');
}

// ── IMPORT CSV FILE ────────────────────────────────────────
function importCSVFile(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    const text = e.target.result;
    const rows = parseCSV(text);
    if (!rows.length) { toast('CSV vacío o formato no reconocido'); return; }
    db.sheetsData = rows;
    db.lastSync   = new Date().toISOString();
    save();
    document.getElementById('syncStatus').textContent = `✓ CSV importado (${rows.length} filas)`;
    renderAll();
    toast(`✓ ${rows.length} registros importados del CSV`);
  };
  reader.readAsText(file, 'UTF-8');
  input.value = '';
}

// ── INCOME MODAL ──────────────────────────────────────────
function openIncomeModal() {
  document.getElementById('incomeInput').value = getIncome() || '';
  document.getElementById('incomeModal').classList.add('open');
  setTimeout(() => document.getElementById('incomeInput').focus(), 100);
}
function closeIncomeModal() { document.getElementById('incomeModal').classList.remove('open'); }
function saveIncomeModal() {
  const val = parseFloat(document.getElementById('incomeInput').value) || 0;
  db.ingresos[currentCycle] = val;
  save(); closeIncomeModal(); renderAll(); toast('Ingreso actualizado ✓');
}

// ── BUDGET MODAL ──────────────────────────────────────────
let _editingBudgetCat = null;
function openBudgetModal(cat) {
  _editingBudgetCat = cat;
  const cfg = CAT_CFG[cat];
  document.getElementById('budgetModalTitle').textContent = `${cfg?.icon || ''} Presupuesto — ${cfg?.label || cat}`;
  document.getElementById('budgetInput').value = BUDGET[cat] || '';
  const rule = RULE_CFG.find(r => r.key === CAT_RULE[cat]);
  document.getElementById('budgetModalHint').textContent = `Regla asignada: ${rule?.label || '—'}`;
  document.getElementById('budgetModal').classList.add('open');
  setTimeout(() => document.getElementById('budgetInput').focus(), 100);
}
function closeBudgetModal() { document.getElementById('budgetModal').classList.remove('open'); }
function saveBudgetModal() {
  if (!_editingBudgetCat) return;
  BUDGET[_editingBudgetCat] = parseFloat(document.getElementById('budgetInput').value) || 0;
  db.customBudgets = db.customBudgets || {};
  db.customBudgets[_editingBudgetCat] = BUDGET[_editingBudgetCat];
  save(); closeBudgetModal(); renderAll(); toast('Presupuesto guardado ✓');
}

// ── RENDER PRESUPUESTO ─────────────────────────────────────
const RULE_LABELS = { necesario:'50% Lo Necesario', inversion:'25% Inversión', emergencia:'15% Emergencia', disfrute:'10% Disfrute' };
const RULE_COLORS = { necesario:'#6c63ff', inversion:'#00d4aa', emergencia:'#ffd166', disfrute:'#ff6b6b' };

function saveRule(cat, rule) {
  CAT_RULE[cat] = rule;
  db.customRules = db.customRules || {};
  db.customRules[cat] = rule;
  save(); renderAll(); toast('Regla actualizada ✓');
}

function renderPresupuesto() {
  const formEntries = Object.entries(FORM_CAT).sort((a, b) => a[1].localeCompare(b[1]));
  let lastGroup = '';
  document.getElementById('unified-table').innerHTML = formEntries.map(([formCat, dashCat]) => {
    const cfg       = CAT_CFG[dashCat] || { icon:'📦', label:dashCat, color:'#94a3b8' };
    const rule      = CAT_RULE[dashCat] || 'necesario';
    const budget    = BUDGET[dashCat] || 0;
    const isNewGroup = dashCat !== lastGroup;
    lastGroup = dashCat;
    const groupBorder = isNewGroup ? 'border-top:2px solid var(--border)' : '';
    return `<tr style="${groupBorder}">
      <td style="font-size:13px;color:var(--text);font-weight:500">${formCat}</td>
      <td>
        <select onchange="saveFormCat('${formCat.replace(/'/g, "\\'")}',this.value)"
          style="background:${cfg.color}18;border:1px solid ${cfg.color}55;color:${cfg.color};
                 padding:5px 10px;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer;outline:none;min-width:160px">
          ${Object.keys(CAT_CFG).map(k =>
            `<option value="${k}" ${k === dashCat ? 'selected' : ''}>${CAT_CFG[k].icon} ${CAT_CFG[k].label}</option>`
          ).join('')}
        </select>
      </td>
      <td>
        <select onchange="saveRuleFromForm('${formCat.replace(/'/g, "\\'")}','${dashCat}',this.value)"
          style="background:${RULE_COLORS[rule]}18;border:1px solid ${RULE_COLORS[rule]}55;color:${RULE_COLORS[rule]};
                 padding:5px 10px;border-radius:8px;font-size:11px;font-weight:700;cursor:pointer;outline:none">
          ${Object.entries(RULE_LABELS).map(([k, v]) =>
            `<option value="${k}" ${k === rule ? 'selected' : ''}>${v}</option>`
          ).join('')}
        </select>
      </td>
      <td style="font-size:12px;color:${budget ? 'var(--text)' : 'var(--muted)'}">
        ${budget ? q(budget) : '<span style="color:var(--warning)">⚠ Sin presupuesto</span>'}
      </td>
    </tr>`;
  }).join('');

  document.getElementById('budget-breakdown-table').innerHTML = Object.keys(CAT_CFG).map(cat => {
    const cfg      = CAT_CFG[cat];
    const rule     = CAT_RULE[cat] || 'necesario';
    const budget   = BUDGET[cat] || 0;
    const hasBudget = budget > 0;
    return `<tr>
      <td><span class="badge" style="background:${cfg.color}22;color:${cfg.color}">${cfg.icon} ${cfg.label}</span></td>
      <td>
        <select onchange="saveRule('${cat}',this.value)"
          style="background:${RULE_COLORS[rule]}18;border:1px solid ${RULE_COLORS[rule]}44;color:${RULE_COLORS[rule]};
                 padding:4px 8px;border-radius:7px;font-size:11px;font-weight:600;cursor:pointer;outline:none">
          ${Object.entries(RULE_LABELS).map(([k, v]) =>
            `<option value="${k}" ${k === rule ? 'selected' : ''}>${v}</option>`
          ).join('')}
        </select>
      </td>
      <td>
        <div style="display:flex;align-items:center;gap:6px">
          <span style="font-size:12px;color:var(--muted)">Q</span>
          <input type="number" value="${budget || ''}" placeholder="0"
            onchange="saveBudgetInline('${cat}',this.value)"
            style="background:var(--surface2);border:1px solid var(--border);color:var(--text);
                   padding:5px 8px;border-radius:7px;font-size:13px;font-weight:700;width:100px;outline:none"
            onfocus="this.style.borderColor='var(--accent)'"
            onblur="this.style.borderColor='var(--border)'">
        </div>
      </td>
      <td>${hasBudget
        ? '<span style="color:var(--success);font-size:12px">✅ Asignado</span>'
        : '<span style="color:var(--warning);font-size:12px">⚠️ Sin presupuesto</span>'
      }</td>
    </tr>`;
  }).join('');
}

function saveRuleFromForm(formCat, dashCat, rule) { saveRule(dashCat, rule); }

function saveBudgetInline(cat, val) {
  BUDGET[cat] = parseFloat(val) || 0;
  db.customBudgets = db.customBudgets || {};
  db.customBudgets[cat] = BUDGET[cat];
  save(); renderPresupuesto(); renderKPIs(getIncome()); renderBudgetChart(); renderRuleBars(getIncome());
  toast('Presupuesto guardado ✓');
}

function saveFormCat(formCat, dashCat) {
  FORM_CAT[formCat] = dashCat;
  db.customFormCats = db.customFormCats || {};
  db.customFormCats[formCat] = dashCat;
  save(); renderAll(); toast('Categoría reasignada ✓');
}

// ── TOAST ──────────────────────────────────────────────────
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2800);
}

// ═══════════════════════════════════════════════════════════
// INIT
// ═══════════════════════════════════════════════════════════
initCycles();
if (db.customBudgets)  Object.assign(BUDGET, db.customBudgets);
if (db.customRules)    Object.assign(CAT_RULE, db.customRules);
if (db.customFormCats) {
  Object.entries(db.customFormCats).forEach(([k, v]) => {
    if (FORM_CAT.hasOwnProperty(k)) FORM_CAT[k] = v;
  });
}
document.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    if (document.getElementById('incomeModal').classList.contains('open'))  saveIncomeModal();
    if (document.getElementById('budgetModal').classList.contains('open'))  saveBudgetModal();
  }
  if (e.key === 'Escape') { closeIncomeModal(); closeBudgetModal(); }
});
if (db.lastSync) {
  const t = new Date(db.lastSync);
  document.getElementById('syncStatus').textContent =
    `✓ ${t.toLocaleDateString('es', { day:'2-digit', month:'short' })} ${t.toLocaleTimeString('es', { hour:'2-digit', minute:'2-digit' })}`;
}
renderAll();
fetchSheets();
