import { ALLOWED_ZONES, AllowedZone, SmtRecord, SortConfig } from '../types/smt';

// Use Google Sheets raw CSV export endpoint with explicit gid for sheet "All".
// Unlike gviz/tq, /export?format=csv completely ignores active Basic Filters,
// Filter Views, and hidden rows on the master spreadsheet.
const SHEET_CSV_URL =
  'https://docs.google.com/spreadsheets/d/1jVxJJ7fUdLFeS2HMD-ZsJ5YSHAmHBm1TEGZaHiJb-G8/export?format=csv&gid=417045660';

// Internal spreadsheet column mapping (0-based indices)
const INTERNAL_COL = {
  ZONA: 0,
  NIP: 1,
  NAMA: 2,
  GAP_FURNI: 61,
  GAP_ACCS: 64,
  TOTAL_SALES: 68,
  ACHV_PCT: 69,
  MTD_MINUS: 70,
  STATUS: 72,
} as const;

export function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentVal = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentVal += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentVal += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentVal);
      currentVal = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentVal);
      rows.push(currentRow);
      currentRow = [];
      currentVal = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentVal);
      rows.push(currentRow);
      currentRow = [];
      currentVal = '';
    } else {
      currentVal += ch;
    }
  }

  if (currentVal.length > 0 || currentRow.length > 0) {
    currentRow.push(currentVal);
    rows.push(currentRow);
  }

  return rows;
}

export function parseSmartNumber(val: string | number | null | undefined): number | null {
  if (val === null || val === undefined) return null;
  if (typeof val === 'number') return Number.isNaN(val) ? null : val;

  let str = String(val).trim();
  if (!str || str === '-' || str.startsWith('#')) return null;

  const hasPercent = str.includes('%');
  let isNegative = false;

  if (str.startsWith('(') && str.endsWith(')')) {
    isNegative = true;
    str = str.slice(1, -1);
  }

  str = str.replace(/rp|idr|%/gi, '').replace(/\s+/g, '');

  if (str.startsWith('-')) {
    isNegative = true;
    str = str.slice(1);
  } else if (str.startsWith('+')) {
    str = str.slice(1);
  }

  if (!str || !/\d/.test(str)) return null;

  const hasDot = str.includes('.');
  const hasComma = str.includes(',');

  if (hasDot && hasComma) {
    if (str.lastIndexOf(',') > str.lastIndexOf('.')) {
      str = str.replace(/\./g, '').replace(',', '.');
    } else {
      str = str.replace(/,/g, '');
    }
  } else if (hasComma) {
    const parts = str.split(',');
    if (parts.length > 2) {
      str = str.replace(/,/g, '');
    } else {
      const decLen = parts[1].length;
      if (hasPercent || decLen !== 3) {
        str = str.replace(',', '.');
      } else {
        str = str.replace(/,/g, '');
      }
    }
  } else if (hasDot) {
    const parts = str.split('.');
    if (parts.length > 2) {
      str = str.replace(/\./g, '');
    } else {
      const decLen = parts[1].length;
      if (!hasPercent && decLen === 3) {
        str = str.replace(/\./g, '');
      }
    }
  }

  const num = parseFloat(str);
  if (Number.isNaN(num)) return null;
  return isNegative ? -num : num;
}

const OCT_ALIASES = new Set(['OCT', 'OCT ZONE']);

function normalizeZone(rawValue: string): AllowedZone | null {
  const cleaned = rawValue.replace(/\s+/g, ' ').trim().toUpperCase();
  if (!cleaned) return null;

  if (OCT_ALIASES.has(cleaned)) {
    return 'OCT';
  }

  if ((ALLOWED_ZONES as readonly string[]).includes(cleaned)) {
    return cleaned as AllowedZone;
  }

  return null;
}

function buildRecord(
  id: string,
  zona: AllowedZone,
  nip: string,
  nama: string,
  gapFurni: number | null,
  gapAccs: number | null,
  totalSales: number | null,
  achvPct: number | null,
  mtdMinus: number | null,
  statusRaw: string
): SmtRecord {
  const status = statusRaw.trim().toUpperCase();
  const isFulfill = status === 'DAPAT INSENTIF';
  const isAchieveGtFulfill =
    !isFulfill &&
    achvPct !== null &&
    achvPct >= 100 &&
    status === 'TIDAK DAPAT INSENTIF';
  const isAchvFurni = !isFulfill && gapFurni !== null && gapFurni >= 0;
  const isAchvAccs = !isFulfill && gapAccs !== null && gapAccs >= 0;
  const bothNotAchieved =
    gapFurni !== null && gapFurni < 0 && gapAccs !== null && gapAccs < 0;
  const hasNegativeMtd = mtdMinus !== null && mtdMinus < 0;

  return {
    id,
    zona,
    nip,
    nama,
    gapFurni,
    gapAccs,
    totalSales,
    achvPct,
    mtdMinus,
    status,
    isFulfill,
    isAchieveGtFulfill,
    isAchvFurni,
    isAchvAccs,
    isMinusLt10:
      !isFulfill && bothNotAchieved && hasNegativeMtd && Math.abs(mtdMinus) < 10,
    isMinusGt10:
      !isFulfill && bothNotAchieved && hasNegativeMtd && Math.abs(mtdMinus) >= 10,
  };
}

export function extractSMTRows(rows: string[][]): SmtRecord[] {
  // Default to row 11 (0-based index 10) unless dynamic header row "ZONA" + "NIP" is found
  let startIdx = rows.length > 10 ? 10 : 0;

  for (let i = 0; i < Math.min(rows.length, 30); i++) {
    const c0 = (rows[i][0] || '').trim().toUpperCase();
    const c1 = (rows[i][1] || '').trim().toUpperCase();
    if (c0 === 'ZONA' && c1 === 'NIP') {
      startIdx = i + 1;
      break;
    }
  }

  const records: SmtRecord[] = [];
  for (let i = startIdx; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length < 3) continue;

    // Normalize valid zones (Commercial, Living, Sleeping, Dining, and OCT; ICF excluded)
    const zona = normalizeZone(row[INTERNAL_COL.ZONA] || '');
    if (!zona) continue;

    const nip = (row[INTERNAL_COL.NIP] || '').trim();
    const nama = (row[INTERNAL_COL.NAMA] || '').trim();
    if (
      !nip ||
      !nama ||
      nip.toUpperCase() === 'NIP' ||
      nama.toUpperCase() === 'NAMA' ||
      nip.toUpperCase() === 'TOTAL' ||
      nama.toUpperCase() === 'TOTAL'
    ) {
      continue;
    }

    records.push(
      buildRecord(
        `${nip}-${i}`,
        zona,
        nip,
        nama,
        parseSmartNumber(row[INTERNAL_COL.GAP_FURNI]),
        parseSmartNumber(row[INTERNAL_COL.GAP_ACCS]),
        parseSmartNumber(row[INTERNAL_COL.TOTAL_SALES]),
        parseSmartNumber(row[INTERNAL_COL.ACHV_PCT]),
        parseSmartNumber(row[INTERNAL_COL.MTD_MINUS]),
        row[INTERNAL_COL.STATUS] || ''
      )
    );
  }

  return records;
}

export async function fetchSheetData(): Promise<SmtRecord[]> {
  // Always pull raw CSV directly from sheet "All" with cache-busting timestamp
  // so master sheet filters / filter views / hidden rows do not affect app data.
  const url = `${SHEET_CSV_URL}&t=${Date.now()}`;
  const response = await fetch(url, {
    method: 'GET',
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(
      `Tidak dapat mengakses spreadsheet (HTTP ${response.status}). Pastikan koneksi stabil dan file dapat diakses.`
    );
  }

  const text = await response.text();
  const trimmed = text.trim().toLowerCase();

  if (
    !trimmed ||
    trimmed.startsWith('<!doctype') ||
    trimmed.startsWith('<html') ||
    trimmed.includes('accounts.google.com')
  ) {
    throw new Error(
      'Google Sheets belum terbuka untuk publik. Atur izin berbagi file menjadi "Anyone with the link can view" (Viewer), lalu coba lagi.'
    );
  }

  const rows = parseCSV(text);
  const parsed = extractSMTRows(rows);

  if (parsed.length === 0) {
    throw new Error(
      'Data terbaca, tetapi tidak ditemukan baris valid pada zona Commercial, Living, Sleeping, Dining, atau OCT.'
    );
  }

  return parsed;
}

export function getOfflineSampleRecords(): SmtRecord[] {
  const sampleRows: [AllowedZone, string, string, string, string, string, string, string, string][] = [
    ['LIVING ZONE', '171707', 'PUTRI AYU NAIBAHO', '221,737,914', '5,150,005', '475,675,001', '193.0%', '114.99%', 'DAPAT INSENTIF'],
    ['DINING ZONE', '148068', 'ZAM ZAM SALEHUDIN AHMADI', '120,828,199', '-12,363,563', '337,954,338', '150.1%', '72.12%', 'TIDAK DAPAT INSENTIF'],
    ['DINING ZONE', '171189', 'ABDURAHMAN WAHID', '102,021,545', '1,019,610', '329,137,433', '146.2%', '68.21%', 'DAPAT INSENTIF'],
    ['SLEEPING ZONE', '176137', 'RAHMAT ADITYA', '84,840,170', '13,041,621', '351,839,143', '142.7%', '64.75%', 'DAPAT INSENTIF'],
    ['COMMERCIAL ZONE', '112669', 'DWI APRINA', '59,479,730', '4,841,458', '311,738,901', '126.5%', '48.48%', 'DAPAT INSENTIF'],
    ['OCT', '168420', 'REZA PRATAMA', '14,250,000', '2,180,000', '212,450,000', '108.4%', '18.20%', 'DAPAT INSENTIF'],
    ['COMMERCIAL ZONE', '94840', 'LUKMANUL HAKIM', '62,753,233', '-5,327,451', '284,447,195', '126.4%', '48.36%', 'TIDAK DAPAT INSENTIF'],
    ['COMMERCIAL ZONE', '101853', 'RIKI SUBAGJA', '42,877,255', '7,527,115', '301,128,389', '122.2%', '44.17%', 'DAPAT INSENTIF'],
    ['LIVING ZONE', '183726', 'FAJRI SURYA RAMADHAN', '19,305,373', '5,963,502', '274,537,038', '111.4%', '33.38%', 'DAPAT INSENTIF'],
    ['DINING ZONE', '162284', 'YUKI FHILIF SAPUTRA', '9,661,971', '693,715', '258,088,714', '104.7%', '26.71%', 'DAPAT INSENTIF'],
    ['DINING ZONE', '190793', 'ANDRI', '9,705,348', '437,160', '257,712,383', '104.6%', '26.56%', 'DAPAT INSENTIF'],
    ['DINING ZONE', '177065', 'VANNY ERIYANI', '2,212,090', '5,205,234', '234,357,566', '104.1%', '26.10%', 'DAPAT INSENTIF'],
    ['LIVING ZONE', '200795', 'MUHAMMAD AGIL', '2,057,337', '2,441,011', '174,982,132', '102.9%', '24.93%', 'DAPAT INSENTIF'],
    ['COMMERCIAL ZONE', '199602', 'HARDIAN NOVANDA KURNIAWAN', '-290,008', '749,218', '170,459,210', '100.3%', '22.27%', 'DAPAT INSENTIF'],
    ['DINING ZONE', '171999', 'INDAH LIANA SARI', '-32,446,655', '2,970,584', '217,817,317', '88.4%', '10.37%', 'TIDAK DAPAT INSENTIF'],
    ['DINING ZONE', '102885', 'SUKMA ANDIKA', '-38,689,829', '-19,982,011', '190,650,467', '77.3%', '-0.65%', 'TIDAK DAPAT INSENTIF'],
    ['OCT', '179311', 'NANDA PUTRI', '-18,420,000', '-6,150,000', '168,900,000', '82.1%', '-4.35%', 'TIDAK DAPAT INSENTIF'],
    ['COMMERCIAL ZONE', '176649', 'PREDIANSYAH', '-35,123,023', '-17,352,823', '173,772,504', '77.2%', '-0.81%', 'TIDAK DAPAT INSENTIF'],
    ['SLEEPING ZONE', '175981', 'FITRI RAMAYANTI', '-43,326,125', '-16,017,557', '188,792,950', '76.6%', '-1.40%', 'TIDAK DAPAT INSENTIF'],
    ['LIVING ZONE', '178197', 'RYAN YULIANTO', '-51,241,918', '-28,835,975', '167,241,189', '67.9%', '-10.15%', 'TIDAK DAPAT INSENTIF'],
    ['SLEEPING ZONE', '182109', 'BAGAS PRAYOGA', '-70,877,544', '-10,015,682', '167,095,613', '67.8%', '-10.21%', 'TIDAK DAPAT INSENTIF'],
    ['COMMERCIAL ZONE', '176142', 'ISHAM MUSTAFID', '-41,689,577', '-41,703,956', '165,990,846', '67.3%', '-10.65%', 'TIDAK DAPAT INSENTIF'],
  ];

  return sampleRows.map((s, idx) =>
    buildRecord(
      `sample-${s[1]}-${idx}`,
      s[0],
      s[1],
      s[2],
      parseSmartNumber(s[3]),
      parseSmartNumber(s[4]),
      parseSmartNumber(s[5]),
      parseSmartNumber(s[6]),
      parseSmartNumber(s[7]),
      s[8]
    )
  );
}

export function sortRecords(list: SmtRecord[], config: SortConfig): SmtRecord[] {
  const mult = config.dir === 'asc' ? 1 : -1;
  return [...list].sort((a, b) => {
    const va = a[config.key];
    const vb = b[config.key];
    if (typeof va === 'string' || typeof vb === 'string') {
      return String(va || '').localeCompare(String(vb || '')) * mult;
    }
    const na = va === null ? -Infinity : va;
    const nb = vb === null ? -Infinity : vb;
    return (na - nb) * mult;
  });
}

export function formatIDR(num: number | null, showPlus = false): string {
  if (num === null || Number.isNaN(num)) return '—';
  const absVal = Math.round(Math.abs(num)).toLocaleString('id-ID');
  if (num < 0) return `-Rp ${absVal}`;
  if (showPlus && num > 0) return `+Rp ${absVal}`;
  return `Rp ${absVal}`;
}

export function formatPct(num: number | null, decimals = 1): string {
  if (num === null || Number.isNaN(num)) return '—';
  return `${num.toFixed(decimals)}%`;
}
