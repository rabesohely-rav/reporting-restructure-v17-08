const MONTHS = [
  'JANVIER', 'FÉVRIER', 'MARS', 'AVRIL', 'MAI', 'JUIN',
  'JUILLET', 'AOÛT', 'SEPTEMBRE', 'OCTOBRE', 'NOVEMBRE', 'DÉCEMBRE'
];

const STORAGE_PREFIX = 'reporting-mensuel-france-services:';
const STORAGE_LAST_SLOT_KEY = `${STORAGE_PREFIX}__last__`;
const PAGE1_T1_LIMIT = 30;
const PAGE2_T1_LIMIT = 10;
const DEFAULT_STORAGE_SLOT = 'Reporting';
const DEFAULT_YEAR = String(new Date().getFullYear());
const FOOTER_CLEARANCE_PX = 10;

const COLORS = {
  modalites: ['#7eaede', '#f27543', '#a7adb5'],
  partenaires: ['#86c2eb', '#f0a25b', '#c9b0a8', '#efd05f', '#8dbfe8', '#9dd0a0', '#7dc67c', '#5ea2d9', '#c7d36b'],
  thematiques: '#d1cc67'
};

const PARTNER_COLOR_MAP = {
  "ministere de l'interieur / france titres": '#86c2eb',
  "ministère de l'intérieur / france titres": '#86c2eb',
  'assurance maladie (cpam)': '#f0a25b',
  'assurance retraite (carsat)': '#d9d9d9',
  'finances publiques (ddfip)': '#efd05f',
  'mutualite sociale agricole (msa)': '#9dd0a0',
  'mutualité sociale agricole (msa)': '#9dd0a0',
  'allocations familiales (caf)': '#8dbfe8',
  'france travail': '#5ea2d9'
};

const DATA_BLOCKS = [
  { inputId: 'inputCommunesUsagers', statusId: 'statusCommunesUsagers', key: 'communes_usagers' },
  { inputId: 'inputPermanences', statusId: 'statusPermanences', key: 'permanences' },
  { inputId: 'inputModalites', statusId: 'statusModalites', key: 'modalites_acces' },
  { inputId: 'inputPartenaires', statusId: 'statusPartenaires', key: 'partenaires' },
  { inputId: 'inputThematiques', statusId: 'statusThematiques', key: 'thematiques' }
];

const LIVE_PREVIEW_INPUT_IDS = [
  'nomFs',
  'periodeMois',
  'periodeAnnee',
  'nombreAccompagnements',
  'inputCommunesUsagers',
  'inputPermanences',
  'inputModalites',
  'inputPartenaires',
  'inputThematiques'
];

const SAMPLE = {
  nom_fs: '',
  periode_mois: 'Janvier',
  periode_annee: DEFAULT_YEAR,
  periode_label: `Janvier ${DEFAULT_YEAR}`,
  nombre_accompagnements: 701,
  storage_slot: DEFAULT_STORAGE_SLOT,
  communes_usagers: [
    { label: 'Alzonne', value: 102 }, { label: 'Arzens', value: 2 }, { label: 'Bram', value: 3 },
    { label: 'Carcassonne', value: 1 }, { label: 'Carlipa', value: 2 }, { label: 'Cenne-Monestiés', value: 1 },
    { label: 'Montolieu', value: 5 }, { label: 'Montréal', value: 4 }, { label: 'Moussoulens', value: 16 },
    { label: 'Pennautier', value: 1 }, { label: 'Pezens', value: 15 }, { label: 'Raissac-sur-Lampy', value: 8 },
    { label: 'Saint-Hilaire', value: 1 }, { label: 'Saint-Martin-le-Vieil', value: 1 }, { label: 'Sainte-Eulalie', value: 6 },
    { label: 'Saissac', value: 2 }, { label: 'Ventenac-Cabardès', value: 3 }, { label: "Villelongue-d'Aude", value: 1 }
  ],
  permanences: [
    { label: 'PEZENS', value: 2 },
    { label: 'RAISSAC SUR LAMPY', value: 1 }
  ],
  modalites_acces: [
    { label: 'En France services - Sur rendez-vous', value: 51 },
    { label: 'En France services - Visite spontanée', value: 40 },
    { label: 'Par téléphone - Appel spontané', value: 9 }
  ],
  partenaires: [
    { label: 'Assurance retraite (Carsat)', value: 33 },
    { label: "Ministère de l'intérieur / France Titres", value: 18 },
    { label: 'Finances publiques (DDFiP)', value: 14 },
    { label: 'Assurance Maladie (CPAM)', value: 13 },
    { label: 'Mutualité sociale agricole (MSA)', value: 9 },
    { label: 'Allocations familiales (Caf)', value: 8 },
    { label: 'Chèque énergie', value: 5 }
  ],
  thematiques: [
    { label: 'Dossier de retraite', value: 34 },
    { label: 'Santé', value: 26 },
    { label: 'Imposition', value: 15 },
    { label: 'Titre de séjour', value: 14 },
    { label: "Titre d'identité", value: 11 }
  ],
  demandes_annee: MONTHS.map((mois, index) => ({ mois, value: index === 0 ? 701 : 0 }))
};

const $ = (id) => document.getElementById(id);
const hiddenModalites = new Set();
const hiddenPartenaires = new Set();

function formatNumber(value) {
  return new Intl.NumberFormat('fr-FR').format(value);
}

function normalizeText(value) {
  return String(value || '')
    .replace(/\r/g, '')
    .replace(/\u00A0/g, ' ')
    .trim();
}

function toNumber(value) {
  if (typeof value !== 'string') return Number(value);
  return Number(value.replace(/\s/g, '').replace(',', '.'));
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function percentOf(value, total) {
  if (!total) return '0%';
  return `${Math.round((value / total) * 100)}%`;
}

function totalOf(rows) {
  return rows.reduce((sum, row) => sum + Number(row.value || 0), 0);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function setStatus(id, type, message) {
  const el = $(id);
  el.className = `status ${type}`;
  el.textContent = message;
}

function setFeedback(type, message) {
  const el = $('saveFeedback');
  el.className = `card save-feedback ${type}`;
  el.textContent = message;
}

function setText(id, value) {
  const el = $(id);
  if (el) el.textContent = value;
}

function clearHtml(...ids) {
  ids.forEach((id) => {
    const el = $(id);
    if (el) el.innerHTML = '';
  });
}

function parsePairs(rawText) {
  const text = normalizeText(rawText);
  if (!text) return [];

  const lines = text.split('\n').map((line) => line.trim()).filter(Boolean);
  const pairs = [];
  let index = 0;

  while (index < lines.length) {
    const labelParts = [];

    while (index < lines.length && Number.isNaN(toNumber(lines[index]))) {
      labelParts.push(lines[index]);
      index += 1;
    }

    if (!labelParts.length || index >= lines.length) {
      throw new Error('Format invalide : libellé sans valeur');
    }

    const value = toNumber(lines[index]);
    if (Number.isNaN(value) || value < 0) {
      throw new Error('Format invalide : valeur numérique attendue');
    }

    pairs.push({
      label: labelParts.join(' ').replace(/\s+/g, ' ').trim(),
      value
    });

    index += 1;
  }

  return pairs;
}

function serializePairs(rows) {
  return rows.map((row) => `${row.label}\n\n${row.value}`).join('\n');
}

function wrapAxisLabel(label, max = 14) {
  const words = String(label || '').split(' ');
  const lines = [];
  let current = '';

  words.forEach((word) => {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= max || !current) current = next;
    else {
      lines.push(current);
      current = word;
    }
  });

  if (current) lines.push(current);
  return lines;
}

function renderYearEditor(rows) {
  const tbody = $('editorDemandesTable').querySelector('tbody');
  tbody.innerHTML = rows.map((row, index) => `
    <tr>
      <td>${escapeHtml(row.mois)}</td>
      <td><input type="number" min="0" step="1" value="${row.value}" data-year-index="${index}" /></td>
    </tr>
  `).join('');
}

function readYearEditor() {
  return MONTHS.map((mois, index) => ({
    mois,
    value: Math.max(0, parseInt(document.querySelector(`[data-year-index="${index}"]`)?.value || '0', 10) || 0)
  }));
}

function renderTableBody(tbodyId, rows, { blankZero = false } = {}) {
  $(tbodyId).innerHTML = rows.map((row) => {
    const value = Number(row.value || 0);
    const isBlank = blankZero && value === 0;
    const label = row.label || row.mois;
    return `
      <tr>
        <td>${escapeHtml(label)}</td>
        <td class="${isBlank ? 'zero-cell' : ''}">${isBlank ? '&nbsp;' : formatNumber(value)}</td>
      </tr>
    `;
  }).join('');
}

function extractYear(label) {
  const match = String(label || '').match(/(20\d{2})/);
  return match ? match[1] : DEFAULT_YEAR;
}

function splitPeriodeLabel(label) {
  const text = String(label || '').trim();
  if (!text) return { mois: 'Janvier', annee: DEFAULT_YEAR };

  const yearMatch = text.match(/(\d{4})/);
  const annee = yearMatch ? yearMatch[1] : DEFAULT_YEAR;
  const mois = text.replace(/(\d{4})/, '').trim() || 'bilan';

  return { mois, annee };
}

function buildPeriodeLabel(mois, annee) {
  const normalizedMois = String(mois || '').trim() || 'Janvier';
  const normalizedAnnee = /^\d{4}$/.test(String(annee || '').trim()) ? String(annee).trim() : DEFAULT_YEAR;
  return normalizedMois === 'bilan' ? normalizedAnnee : `${normalizedMois} ${normalizedAnnee}`.trim();
}

function updateFormYearDisplay(annee) {
  setText('formYearDisplay', String(annee || DEFAULT_YEAR));
}

function setPeriodeMode(mois) {
  const periodeSplit = document.querySelector('.periode-split');
  if (!periodeSplit) return;
  periodeSplit.classList.toggle('bilan-mode', String(mois || '').trim() === 'bilan');
}

function polarToCartesian(cx, cy, radius, angle) {
  const radian = ((angle - 90) * Math.PI) / 180;
  return {
    x: cx + (radius * Math.cos(radian)),
    y: cy + (radius * Math.sin(radian))
  };
}

function describeArc(cx, cy, radius, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, radius, endAngle);
  const end = polarToCartesian(cx, cy, radius, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} 0 ${end.x} ${end.y} L ${cx} ${cy} Z`;
}

function describeDonutSegment(cx, cy, outerRadius, innerRadius, startAngle, endAngle) {
  const startOuter = polarToCartesian(cx, cy, outerRadius, endAngle);
  const endOuter = polarToCartesian(cx, cy, outerRadius, startAngle);
  const startInner = polarToCartesian(cx, cy, innerRadius, startAngle);
  const endInner = polarToCartesian(cx, cy, innerRadius, endAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';

  return [
    `M ${startOuter.x} ${startOuter.y}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 0 ${endOuter.x} ${endOuter.y}`,
    `L ${startInner.x} ${startInner.y}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 1 ${endInner.x} ${endInner.y}`,
    'Z'
  ].join(' ');
}

function pieLabelPosition(cx, cy, radius, startAngle, endAngle) {
  return polarToCartesian(cx, cy, radius, startAngle + ((endAngle - startAngle) / 2));
}

function renderPieSvg(containerId, rows, colors, { doughnut = false } = {}) {
  const container = $(containerId);
  const visibleRows = rows.filter((row) => Number(row.value) > 0);
  const total = totalOf(visibleRows);

  if (!total) {
    container.innerHTML = '<div class="empty-chart">Aucune donnée</div>';
    return;
  }

  const width = doughnut ? 340 : 300;
  const height = doughnut ? 220 : 200;
  const cx = 110;
  const cy = height / 2;
  const outerRadius = doughnut ? 82 : 74;
  const innerRadius = doughnut ? 36 : 0;
  let angle = 0;

  const segments = visibleRows.map((row, index) => {
    const sweep = (Number(row.value) / total) * 360;
    const start = angle;
    const end = angle + sweep;
    angle = end;

    const path = doughnut
      ? describeDonutSegment(cx, cy, outerRadius, innerRadius, start, end)
      : describeArc(cx, cy, outerRadius, start, end);

    const labelPos = pieLabelPosition(cx, cy, outerRadius + 20, start, end);

    return `
      <path d="${path}" fill="${colors[index]}" stroke="#ffffff" stroke-width="2"></path>
      <text x="${labelPos.x}" y="${labelPos.y}" font-size="12" font-weight="700" fill="#444" text-anchor="middle" dominant-baseline="middle">${percentOf(row.value, total)}</text>
    `;
  }).join('');

  container.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" aria-hidden="true">
      ${segments}
    </svg>
  `;
}

function renderBarSvg(containerId, rows) {
  const container = $(containerId);
  const visibleRows = rows.filter((row) => Number(row.value || 0) > 0);

  if (!visibleRows.length) {
    container.innerHTML = '<div class="empty-chart">Aucune donnée</div>';
    return;
  }

  const values = visibleRows.map((row) => Number(row.value || 0));
  const max = Math.max(...values, 1);
  const total = totalOf(visibleRows);

  const chart = {
    width: 1120,
    height: 330,
    left: 72,
    right: 22,
    top: 26,
    bottom: 112
  };

  const innerWidth = chart.width - chart.left - chart.right;
  const innerHeight = chart.height - chart.top - chart.bottom;
  const slotWidth = innerWidth / visibleRows.length;
  const barWidth = Math.min(180, Math.max(90, slotWidth - 34));

  const grid = [];
  for (let i = 0; i <= 4; i += 1) {
    const y = chart.top + ((innerHeight * i) / 4);
    const value = Math.round(max - ((max * i) / 4));
    grid.push(`<line x1="${chart.left}" y1="${y}" x2="${chart.width - chart.right}" y2="${y}" stroke="#d3d3d3" stroke-width="1.4" />`);
    grid.push(`<text x="${chart.left - 14}" y="${y + 5}" font-size="18" fill="#666" text-anchor="end">${value}</text>`);
  }

  const bars = visibleRows.map((row, index) => {
    const value = Number(row.value || 0);
    const height = innerHeight * (value / max);
    const x = chart.left + (index * slotWidth) + ((slotWidth - barWidth) / 2);
    const y = chart.top + innerHeight - height;
    const labelLines = wrapAxisLabel(row.label, 18);
    const labelSvg = labelLines.map((line, lineIndex) => `
      <text x="${x + (barWidth / 2)}" y="${chart.height - 62 + (lineIndex * 20)}" font-size="18" fill="#666" text-anchor="middle">${escapeHtml(line)}</text>
    `).join('');

    return `
      <rect x="${x}" y="${y}" width="${barWidth}" height="${height}" fill="${COLORS.thematiques}" stroke="#c6c052" stroke-width="1.5"></rect>
      <text x="${x + (barWidth / 2)}" y="${Math.max(20, y - 12)}" font-size="22" font-weight="700" fill="#444" text-anchor="middle">${percentOf(value, total)}</text>
      ${labelSvg}
    `;
  }).join('');

  container.innerHTML = `<svg viewBox="0 0 ${chart.width} ${chart.height}" aria-hidden="true">${grid.join('')}${bars}</svg>`;
}

function renderHtmlLegend(containerId, rows, colors, hiddenSet, onToggle) {
  const container = $(containerId);
  container.innerHTML = rows.map((row, index) => `
    <div class="legend-item ${hiddenSet.has(index) ? 'inactive' : ''}" data-index="${index}">
      <button type="button" aria-label="Filtrer ${escapeHtml(row.label)}">
        <span class="legend-swatch" style="background:${colors[index]}"></span>
        <span class="legend-label">${escapeHtml(row.label)}</span>
      </button>
    </div>
  `).join('');

  container.querySelectorAll('.legend-item button').forEach((button) => {
    button.addEventListener('click', (event) => {
      const index = Number(event.currentTarget.closest('.legend-item').dataset.index);
      if (hiddenSet.has(index)) hiddenSet.delete(index);
      else hiddenSet.add(index);
      onToggle();
    });
  });
}

function filteredRows(rows, hiddenSet) {
  return rows.map((row, index) => ({
    ...row,
    value: hiddenSet.has(index) ? 0 : row.value
  }));
}

function renderModalites(rows, usePage2 = false) {
  const chartId = usePage2 ? 'chartModalitesPage2' : 'chartModalites';
  const legendId = usePage2 ? 'legendModalitesPage2' : 'legendModalites';

  renderPieSvg(chartId, filteredRows(rows, hiddenModalites), COLORS.modalites);
  renderHtmlLegend(legendId, rows, COLORS.modalites, hiddenModalites, () => renderReport(currentData()));
}

function normalizePartnerLabel(label) {
  return String(label || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function groupAndSortPartenaires(rows) {
  const validRows = rows
    .map((row) => ({ label: String(row.label || '').trim(), value: Number(row.value || 0) }))
    .filter((row) => row.label && row.value > 0)
    .sort((a, b) => (b.value - a.value) || a.label.localeCompare(b.label, 'fr', { sensitivity: 'base' }));

  if (validRows.length <= 8) return validRows;

  const keptRows = validRows.slice(0, 7);
  const remainingRows = validRows.slice(7);
  keptRows.push({
    label: `Autres (${remainingRows.length})`,
    value: remainingRows.reduce((sum, row) => sum + row.value, 0)
  });

  return keptRows;
}

function partnerColor(label, index) {
  return PARTNER_COLOR_MAP[normalizePartnerLabel(label)] || COLORS.partenaires[index % COLORS.partenaires.length];
}

function buildPartnerLabelSlots(rows, total, cx, cy, outerRadius) {
  const slots = [];
  let angle = 0;

  rows.forEach((row, index) => {
    const sweep = (Number(row.value) / total) * 360;
    const start = angle;
    const end = angle + sweep;
    const color = partnerColor(row.label, index);
    const mid = start + (sweep / 2);

    slots.push({
      row,
      color,
      start,
      end,
      p1: polarToCartesian(cx, cy, outerRadius - 6, mid),
      p2: polarToCartesian(cx, cy, outerRadius + 18, mid),
      isRight: Math.cos(((mid - 90) * Math.PI) / 180) >= 0,
      lines: row.label.length > 30 ? wrapAxisLabel(row.label, 30) : [row.label],
      fontSize: 18,
      lineHeight: 21
    });

    angle = end;
  });

  return slots;
}

function enrichPartnerSlotMetrics(slot) {
  const textHalfHeight = ((slot.lines.length - 1) * slot.lineHeight) / 2;
  slot.textHalfHeight = textHalfHeight;
  slot.above = Math.max(14, textHalfHeight + 4);
  slot.below = textHalfHeight + slot.lineHeight + 14;
}

function spreadPartnerSlots(slots, xText) {
  const top = 48;
  const bottom = 345;
  const safetyGap = 14;

  slots.forEach((slot) => {
    enrichPartnerSlotMetrics(slot);
    slot.xText = xText;
  });

  slots.forEach((slot, index) => {
    const minY = top + slot.above;
    const maxY = bottom - slot.below;
    let y = clamp(slot.p2.y, minY, maxY);

    if (index > 0) {
      const previous = slots[index - 1];
      const minAllowed = previous.labelY + previous.below + slot.above + safetyGap;
      if (y < minAllowed) y = minAllowed;
    }

    slot.labelY = y;
  });

  for (let index = slots.length - 2; index >= 0; index -= 1) {
    const current = slots[index];
    const next = slots[index + 1];
    const maxAllowed = next.labelY - current.below - next.above - safetyGap;
    if (current.labelY > maxAllowed) current.labelY = maxAllowed;
  }

  slots.forEach((slot, index) => {
    const minY = top + slot.above;
    const maxY = bottom - slot.below;
    slot.labelY = clamp(slot.labelY, minY, maxY);

    if (index > 0) {
      const previous = slots[index - 1];
      const minAllowed = previous.labelY + previous.below + slot.above + safetyGap;
      if (slot.labelY < minAllowed) slot.labelY = minAllowed;
    }
  });
}

function renderPartnerConnectors(slots, total) {
  return slots.map((slot) => {
    const elbowX = slot.isRight ? 610 : 290;
    const lineEndX = slot.isRight ? slot.xText - 70 : slot.xText + 70;
    const connectorY = slot.labelY + 8;
    const firstLineY = slot.labelY - slot.textHalfHeight;
    const labelBottomY = slot.labelY + slot.below;
    const rectX = slot.isRight ? slot.xText - 112 : slot.xText - 118;
    const labelBlock = slot.lines.map((line, index) => `
      <text x="${slot.xText}" y="${firstLineY + (index * slot.lineHeight)}" font-size="${slot.fontSize}" font-weight="700" fill="#111" text-anchor="middle">${escapeHtml(line)}</text>
    `).join('');

    return `
      <line x1="${slot.p1.x}" y1="${slot.p1.y}" x2="${elbowX}" y2="${connectorY}" stroke="#1f4aa0" stroke-width="2.4"></line>
      <line x1="${elbowX}" y1="${connectorY}" x2="${lineEndX}" y2="${connectorY}" stroke="#1f4aa0" stroke-width="2.4"></line>
      <rect x="${rectX}" y="${slot.labelY - 12}" width="16" height="16" fill="${slot.color}" stroke="#d9d9d9" stroke-width="1.5"></rect>
      ${labelBlock}
      <text x="${slot.xText}" y="${labelBottomY}" font-size="${slot.fontSize}" font-weight="700" fill="#111" text-anchor="middle">, ${percentOf(slot.row.value, total)}</text>
    `;
  }).join('');
}

function renderPartenairesStandard(containerId, rows) {
  const container = $(containerId);
  const visibleRows = groupAndSortPartenaires(filteredRows(rows, hiddenPartenaires));
  const total = totalOf(visibleRows);

  if (!total) {
    container.innerHTML = '<div class="empty-chart">Aucune donnée</div>';
    return;
  }

  const svg = { width: 940, height: 390, cx: 450, cy: 215, outerRadius: 88, innerRadius: 44 };
  const slots = buildPartnerLabelSlots(visibleRows, total, svg.cx, svg.cy, svg.outerRadius);
  const leftSlots = slots.filter((slot) => !slot.isRight).sort((a, b) => a.p2.y - b.p2.y);
  const rightSlots = slots.filter((slot) => slot.isRight).sort((a, b) => a.p2.y - b.p2.y);

  spreadPartnerSlots(leftSlots, 125);
  spreadPartnerSlots(rightSlots, 750);

  const segments = slots.map((slot) => `
    <path d="${describeDonutSegment(svg.cx + 4, svg.cy + 4, svg.outerRadius, svg.innerRadius, slot.start, slot.end)}" fill="rgba(0,0,0,0.10)" stroke="none"></path>
    <path d="${describeDonutSegment(svg.cx, svg.cy, svg.outerRadius, svg.innerRadius, slot.start, slot.end)}" fill="${slot.color}" stroke="#ffffff" stroke-width="3"></path>
  `).join('');

  container.innerHTML = `
    <svg viewBox="0 0 ${svg.width} ${svg.height}" aria-hidden="true" role="img">
      ${segments}
      <circle cx="${svg.cx}" cy="${svg.cy}" r="${svg.innerRadius - 3}" fill="#fff"></circle>
      ${renderPartnerConnectors(slots, total)}
    </svg>
  `;
}

function renderPartenaires(rows) {
  renderPartenairesStandard('chartPartenaires', rows);
  clearHtml('legendPartenaires');
}

function renderThematiques(rows) {
  renderBarSvg('chartThematiques', rows);
  renderBarSvg('chartThematiquesPage3', rows);
}

function splitRowsForPages(rows) {
  const overflowExists = rows.length > PAGE1_T1_LIMIT;
  return {
    firstPage: rows.slice(0, PAGE1_T1_LIMIT),
    continuation: rows.slice(PAGE1_T1_LIMIT, PAGE1_T1_LIMIT + PAGE2_T1_LIMIT),
    overflowExists,
    requiresPage3: overflowExists
  };
}

function filteredDemandes(rows) {
  return rows.filter((row) => Number(row.value || 0) !== 0);
}

function toggleOverflowLayout(hasOverflow) {
  $('t1ContinuationBlock').classList.toggle('hidden', !hasOverflow);
  $('g1Page2Block').classList.toggle('hidden', !hasOverflow);
  $('g1Page1Block').classList.toggle('hidden', hasOverflow);
  $('reportPage2').classList.toggle('has-t1-overflow', hasOverflow);
}

function togglePage(pageId, enabled) {
  $(pageId).classList.toggle('hidden', !enabled);
}

function showBlock(blockId, enabled) {
  $(blockId).classList.toggle('hidden', !enabled);
}

function footerSafeBottom(pageId) {
  const page = $(pageId);
  const footerNumber = page.querySelector('.footer-number');
  const footerLogo = page.querySelector('.footer-logo');
  const pageRect = page.getBoundingClientRect();
  const footerTop = Math.min(
    footerNumber.getBoundingClientRect().top,
    footerLogo.getBoundingClientRect().top
  );

  return footerTop - pageRect.top - FOOTER_CLEARANCE_PX;
}

function blockContentBottomWithinPage(pageId, blockId) {
  const page = $(pageId);
  const block = $(blockId);
  if (!page || !block || block.classList.contains('hidden')) return true;

  const pageRect = page.getBoundingClientRect();
  const safeBottom = footerSafeBottom(pageId);
  const visibleChildren = Array.from(block.children).filter((child) => {
    return child instanceof HTMLElement && !child.classList.contains('hidden');
  });

  const targetRect = visibleChildren.length
    ? visibleChildren.reduce((lowest, child) => {
        const rect = child.getBoundingClientRect();
        return rect.bottom > lowest.bottom ? rect : lowest;
      }, visibleChildren[0].getBoundingClientRect())
    : block.getBoundingClientRect();

  return (targetRect.bottom - pageRect.top) <= safeBottom;
}

function resetPaginationPlacement() {
  showBlock('thematiquesPage2Block', true);
  showBlock('thematiquesPage3Block', false);
  showBlock('bottomSummariesPage2', true);
  showBlock('bottomSummariesPage3', false);
  showBlock('bottomSummariesPage4', false);
  togglePage('reportPage3', false);
  togglePage('reportPage4', false);
}

function applyPriorityPagination() {
  resetPaginationPlacement();

  let g3Page = 'reportPage2';
  let g3BlockId = 'thematiquesPage2Block';

  if (!blockContentBottomWithinPage('reportPage2', 'thematiquesPage2Block')) {
    showBlock('thematiquesPage2Block', false);
    showBlock('bottomSummariesPage2', true);
    togglePage('reportPage3', true);
    showBlock('thematiquesPage3Block', true);
    g3Page = 'reportPage3';
    g3BlockId = 'thematiquesPage3Block';
  }

  if (g3Page === 'reportPage2') {
    if (!blockContentBottomWithinPage('reportPage2', 'bottomSummariesPage2')) {
      showBlock('bottomSummariesPage2', false);
      togglePage('reportPage3', true);
      showBlock('bottomSummariesPage3', true);
    }
    return;
  }

  showBlock('bottomSummariesPage2', false);
  if (!blockContentBottomWithinPage('reportPage3', g3BlockId)) {
    console.warn('G3 dépasse la zone utile de la page 3 malgré le basculement.');
  }

  showBlock('bottomSummariesPage3', true);
  if (!blockContentBottomWithinPage('reportPage3', 'bottomSummariesPage3')) {
    showBlock('bottomSummariesPage3', false);
    togglePage('reportPage4', true);
    showBlock('bottomSummariesPage4', true);
  }
}

function renderReport(data) {
  const split = splitRowsForPages(data.communes_usagers);
  const demandesNonZero = filteredDemandes(data.demandes_annee);
  const totalDemandes = totalOf(data.demandes_annee);
  const year = extractYear(data.periode_label);

  setText('displayNomFs', data.nom_fs || 'Nom de la France Services');
  setText('displayPeriode', data.periode_label || 'Mois année');
  setText('displayNombreAccompagnements', formatNumber(data.nombre_accompagnements || 0));
  setText('displayNombrePermanences', formatNumber(totalOf(data.permanences)));
  setText('displayTotalCommunesUsagers', formatNumber(totalOf(data.communes_usagers)));
  setText('displayTotalAnnee', formatNumber(totalDemandes));
  setText('displayTotalAnneePage3', formatNumber(totalDemandes));
  setText('displayTotalAnneePage4', formatNumber(totalDemandes));
  setText('displayYear', year);
  setText('displayYearPage3', year);
  setText('displayYearPage4', year);

  renderTableBody('tbodyCommunesUsagers', split.firstPage);
  renderTableBody('tbodyCommunesUsagersPage2', split.continuation);
  renderTableBody('tbodyPermanences', data.permanences);
  renderTableBody('tbodyDemandesAnnee', demandesNonZero);
  renderTableBody('tbodyDemandesAnneePage3', demandesNonZero);
  renderTableBody('tbodyDemandesAnneePage4', demandesNonZero);

  toggleOverflowLayout(split.overflowExists);

  if (split.overflowExists) {
    clearHtml('legendModalites', 'chartModalites');
    renderModalites(data.modalites_acces, true);
  } else {
    clearHtml('legendModalitesPage2', 'chartModalitesPage2');
    renderModalites(data.modalites_acces, false);
  }

  renderPartenaires(data.partenaires);
  renderThematiques(data.thematiques);
  applyPriorityPagination();
}

function collectFormData() {
  const periode_mois = $('periodeMois').value.trim() || 'Janvier';
  const periode_annee = String($('periodeAnnee').value || '').trim();

  const data = {
    nom_fs: $('nomFs').value.trim(),
    periode_mois,
    periode_annee,
    periode_label: buildPeriodeLabel(periode_mois, periode_annee),
    nombre_accompagnements: Math.max(0, parseInt($('nombreAccompagnements').value || '0', 10) || 0),
    storage_slot: $('storageSlot').value.trim() || DEFAULT_STORAGE_SLOT,
    communes_usagers: [],
    permanences: [],
    modalites_acces: [],
    partenaires: [],
    thematiques: [],
    demandes_annee: readYearEditor()
  };

  const errors = [];

  DATA_BLOCKS.forEach(({ inputId, statusId, key }) => {
    try {
      data[key] = parsePairs($(inputId).value);
      if (!data[key].length) {
        errors.push(`${key} vide`);
        setStatus(statusId, 'warn', 'Bloc vide');
      } else {
        setStatus(statusId, 'ok', `${data[key].length} ligne(s) reconnue(s)`);
      }
    } catch (error) {
      errors.push(`${key} invalide`);
      setStatus(statusId, 'error', error.message);
    }
  });

  const invalidYear = !/^\d{4}$/.test(data.periode_annee)
    || Number(data.periode_annee) < 2000
    || Number(data.periode_annee) > 2100;

  if (invalidYear) errors.push('année invalide');
  updateFormYearDisplay(data.periode_annee);

  return { data, errors };
}

function currentData() {
  return collectFormData().data;
}

function storageKey(slot) {
  return STORAGE_PREFIX + slot.trim();
}

function normalizedData(data) {
  const fallbackPeriode = splitPeriodeLabel(data.periode_label || '');
  const periode_mois = data.periode_mois || fallbackPeriode.mois;
  const periode_annee = String(data.periode_annee || fallbackPeriode.annee || DEFAULT_YEAR);

  return {
    nom_fs: data.nom_fs || '',
    periode_mois,
    periode_annee,
    periode_label: buildPeriodeLabel(periode_mois, periode_annee),
    nombre_accompagnements: Number(data.nombre_accompagnements || 0),
    storage_slot: data.storage_slot || DEFAULT_STORAGE_SLOT,
    communes_usagers: Array.isArray(data.communes_usagers) ? data.communes_usagers : [],
    permanences: Array.isArray(data.permanences) ? data.permanences : [],
    modalites_acces: Array.isArray(data.modalites_acces) ? data.modalites_acces : [],
    partenaires: Array.isArray(data.partenaires) ? data.partenaires : [],
    thematiques: Array.isArray(data.thematiques) ? data.thematiques : [],
    demandes_annee: Array.isArray(data.demandes_annee) && data.demandes_annee.length === 12
      ? data.demandes_annee
      : MONTHS.map((mois) => ({ mois, value: 0 }))
  };
}

function fillForm(data) {
  const normalized = normalizedData(data);

  $('nomFs').value = normalized.nom_fs;
  $('periodeMois').value = normalized.periode_mois;
  $('periodeAnnee').value = normalized.periode_annee;
  $('nombreAccompagnements').value = normalized.nombre_accompagnements;
  $('storageSlot').value = normalized.storage_slot;
  $('inputCommunesUsagers').value = serializePairs(normalized.communes_usagers);
  $('inputPermanences').value = serializePairs(normalized.permanences);
  $('inputModalites').value = serializePairs(normalized.modalites_acces);
  $('inputPartenaires').value = serializePairs(normalized.partenaires);
  $('inputThematiques').value = serializePairs(normalized.thematiques);

  setPeriodeMode(normalized.periode_mois);
  updateFormYearDisplay(normalized.periode_annee);
  renderYearEditor(normalized.demandes_annee);

  hiddenModalites.clear();
  hiddenPartenaires.clear();
  renderReport(normalized);
}

function saveLocal() {
  const { data, errors } = collectFormData();
  if (errors.length) {
    setFeedback('error', `Sauvegarde refusée : ${errors.join(' | ')}`);
    return;
  }

  localStorage.setItem(storageKey(data.storage_slot), JSON.stringify(data));
  localStorage.setItem(STORAGE_LAST_SLOT_KEY, data.storage_slot);
  renderReport(data);
  setFeedback('ok', `Sauvegarde réussie : ${data.storage_slot}`);
}

function loadLocal() {
  let slot = $('storageSlot').value.trim();
  if (!slot) slot = localStorage.getItem(STORAGE_LAST_SLOT_KEY) || '';

  if (!slot) {
    fillForm(SAMPLE);
    setFeedback('warn', 'Aucune sauvegarde trouvée. Exemple chargé.');
    return;
  }

  const raw = localStorage.getItem(storageKey(slot));
  if (!raw) {
    fillForm(SAMPLE);
    setFeedback('warn', `Aucune sauvegarde trouvée pour : ${slot}. Exemple chargé.`);
    return;
  }

  try {
    fillForm(JSON.parse(raw));
    setFeedback('ok', `Données rechargées : ${slot}`);
  } catch {
    setFeedback('error', 'Sauvegarde locale corrompue.');
  }
}

function resetDownloadButton() {
  const button = $('btnDownload');
  button.disabled = false;
  button.textContent = 'Télécharger PDF';
}

async function exportFrozenPdfDownload() {
  const button = $('btnDownload');
  button.disabled = true;
  button.textContent = 'Préparation du PDF…';

  try {
    const { data, errors } = collectFormData();
    if (errors.length) {
      setFeedback('error', `Téléchargement refusé : ${errors.join(' | ')}`);
      return;
    }

    renderReport(data);
    document.body.classList.add('pdf-export');
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    if (!window.html2canvas || !window.jspdf || !window.jspdf.jsPDF) {
      throw new Error('Librairies PDF indisponibles');
    }

    const pages = Array.from(document.querySelectorAll('.report-page'))
      .filter((page) => !page.classList.contains('hidden'));

    if (!pages.length) throw new Error('Aucune page à exporter');

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });

    for (let index = 0; index < pages.length; index += 1) {
      const canvas = await window.html2canvas(pages[index], {
        scale: Math.max(2, window.devicePixelRatio || 1),
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        allowTaint: false,
        imageTimeout: 0,
        removeContainer: true
      });

      const imageData = canvas.toDataURL('image/jpeg', 0.98);
      if (index > 0) pdf.addPage('a4', 'portrait');
      pdf.addImage(imageData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
    }

    const slot = String(data.storage_slot || DEFAULT_STORAGE_SLOT).trim() || DEFAULT_STORAGE_SLOT;
    const safePeriod = (data.periode_label || 'reporting')
      .replace(/\s+/g, '-')
      .replace(/[^\p{L}\p{N}_-]+/gu, '');

    pdf.save(`${slot}-${safePeriod}.pdf`);
    setFeedback('ok', 'Export PDF figé généré. Le téléchargement doit démarrer automatiquement.');
  } catch (error) {
    console.error(error);
    const message = error && error.message ? error.message : String(error || 'Erreur inconnue');
    setFeedback('error', `L’export PDF figé a échoué : ${message}`);
  } finally {
    document.body.classList.remove('pdf-export');
    resetDownloadButton();
  }
}

function safelyRenderPreview() {
  try {
    renderReport(currentData());
  } catch {
    // L'aperçu en direct ne doit jamais bloquer la saisie.
  }
}

function syncPeriodUi(inputId, value) {
  if (inputId === 'periodeAnnee') updateFormYearDisplay(value);
  if (inputId === 'periodeMois') setPeriodeMode(value);
}

function updateWheelNumberInput(input, direction) {
  if (!input) return;

  const rawValue = String(input.value ?? '').trim();
  const current = rawValue === '' ? 0 : parseInt(rawValue, 10);
  if (!Number.isFinite(current)) return;

  const step = Number.isFinite(parseInt(input.step, 10)) && parseInt(input.step, 10) > 0
    ? parseInt(input.step, 10)
    : 1;
  const min = Number.isFinite(parseInt(input.min, 10)) ? parseInt(input.min, 10) : 0;
  const max = Number.isFinite(parseInt(input.max, 10)) ? parseInt(input.max, 10) : Infinity;

  input.value = String(clamp(current + (direction * step), min, max));
  if (input.id === 'periodeAnnee') updateFormYearDisplay(input.value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function attachLivePreview() {
  LIVE_PREVIEW_INPUT_IDS.forEach((id) => {
    const el = $(id);
    if (!el) return;

    el.addEventListener('input', () => {
      syncPeriodUi(id, el.value);
      safelyRenderPreview();
    });

    if (el.tagName === 'SELECT') {
      el.addEventListener('change', () => {
        syncPeriodUi(id, el.value);
        safelyRenderPreview();
      });
    }
  });

  document.addEventListener('input', (event) => {
    if (event.target?.matches('[data-year-index]')) safelyRenderPreview();
  });

  document.addEventListener('wheel', (event) => {
    const target = typeof event.target?.closest === 'function' ? event.target.closest('input') : null;
    const isWheelManaged = target && (
      target.id === 'periodeAnnee'
      || target.id === 'nombreAccompagnements'
      || target.matches('[data-year-index]')
    );

    if (!isWheelManaged) return;

    event.preventDefault();

    if (document.activeElement !== target) {
      try {
        target.focus({ preventScroll: true });
      } catch {
        target.focus();
      }
    }

    if (event.deltaY < 0) updateWheelNumberInput(target, +1);
    if (event.deltaY > 0) updateWheelNumberInput(target, -1);
  }, { passive: false });
}

function init() {
  const lastSlot = localStorage.getItem(STORAGE_LAST_SLOT_KEY);
  const hasLastSave = lastSlot && localStorage.getItem(storageKey(lastSlot));

  if (hasLastSave) {
    $('storageSlot').value = lastSlot;
    loadLocal();
  } else {
    fillForm(SAMPLE);
    setFeedback('warn', 'Aucune sauvegarde trouvée. Exemple chargé.');
  }

  $('btnSample').addEventListener('click', () => {
    fillForm(SAMPLE);
    setFeedback('ok', 'Exemple chargé.');
  });
  $('btnSaveLocal').addEventListener('click', saveLocal);
  $('btnLoadLocal').addEventListener('click', loadLocal);
  $('btnDownload').addEventListener('click', exportFrozenPdfDownload);

  attachLivePreview();
  window.addEventListener('load', safelyRenderPreview, { once: true });
}

document.addEventListener('DOMContentLoaded', init);
