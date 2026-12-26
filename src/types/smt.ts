export const REF_SMT_POPULATION = 148;

export const ALLOWED_ZONES = [
  'COMMERCIAL ZONE',
  'LIVING ZONE',
  'SLEEPING ZONE',
  'DINING ZONE',
  'OCT',
] as const;

export type AllowedZone = (typeof ALLOWED_ZONES)[number];
export type ZoneFilter = 'ALL' | AllowedZone;
export type SectionTab = 'sec1' | 'sec2' | 'sec3' | 'sec4' | 'sec5' | 'sec6' | 'sec7';

export type SortDirection = 'asc' | 'desc';

export type SortKey =
  | 'zona'
  | 'nip'
  | 'nama'
  | 'totalSales'
  | 'achvPct'
  | 'mtdMinus'
  | 'gapFurni'
  | 'gapAccs';

export interface SortConfig {
  key: SortKey;
  dir: SortDirection;
}

export interface SmtRecord {
  id: string;
  zona: AllowedZone;
  nip: string;
  nama: string;
  gapFurni: number | null;
  gapAccs: number | null;
  totalSales: number | null;
  achvPct: number | null;
  mtdMinus: number | null;
  status: string;
  isFulfill: boolean;
  isAchieveGtFulfill: boolean;
  isAchvFurni: boolean;
  isAchvAccs: boolean;
  isMinusLt10: boolean;
  isMinusGt10: boolean;
}

export function shortZoneLabel(zona: string): string {
  if (zona === 'OCT') return 'OCT';
  const cleaned = zona.replace(/\s*ZONE$/i, '').trim();
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
}
