import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Check,
  RefreshCw,
  Search,
  Trophy,
  X,
} from 'lucide-react';
import { SectionCard } from './components/SectionCard';
import { SortableHeader } from './components/SortableHeader';
import { SummaryCharts } from './components/SummaryCharts';
import {
  ALLOWED_ZONES,
  REF_SMT_POPULATION,
  SectionTab,
  shortZoneLabel,
  SmtRecord,
  SortConfig,
  SortKey,
  ZoneFilter,
} from './types/smt';
import {
  fetchSheetData,
  formatIDR,
  formatPct,
  getOfflineSampleRecords,
  sortRecords,
} from './utils/sheetParser';

type TableSectionKey = 'sec1' | 'sec2' | 'sec3' | 'sec4' | 'sec5' | 'sec6';

const INITIAL_SORT_STATE: Record<TableSectionKey, SortConfig> = {
  sec1: { key: 'totalSales', dir: 'desc' },
  sec2: { key: 'achvPct', dir: 'desc' },
  sec3: { key: 'gapFurni', dir: 'desc' },
  sec4: { key: 'gapAccs', dir: 'desc' },
  sec5: { key: 'mtdMinus', dir: 'desc' },
  sec6: { key: 'mtdMinus', dir: 'asc' },
};

const NAV_TABS: { id: SectionTab; label: string }[] = [
  { id: 'sec1', label: 'SMT FULFILL' },
  { id: 'sec2', label: 'ACHIEVE>FULFILL' },
  { id: 'sec3', label: 'ACHIEVE FURNI ONLY' },
  { id: 'sec4', label: 'ACHIEVE ACCS ONLY' },
  { id: 'sec5', label: 'Minus <10%' },
  { id: 'sec6', label: 'Minus ≥10%' },
  { id: 'sec7', label: 'Summary' },
];

const ZONE_OPTIONS: {
  id: ZoneFilter;
  label: string;
  activeClass: string;
  idleClass: string;
}[] = [
  {
    id: 'ALL',
    label: 'Semua Zona',
    activeClass: 'bg-gradient-to-r from-[#0f294a] to-[#1e4b85] text-white shadow-xs',
    idleClass: 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900',
  },
  {
    id: 'COMMERCIAL ZONE',
    label: 'Commercial',
    activeClass: 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-xs',
    idleClass: 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100',
  },
  {
    id: 'LIVING ZONE',
    label: 'Living',
    activeClass: 'bg-gradient-to-r from-sky-600 to-cyan-600 text-white shadow-xs',
    idleClass: 'bg-sky-50 text-sky-700 hover:bg-sky-100',
  },
  {
    id: 'SLEEPING ZONE',
    label: 'Sleeping',
    activeClass: 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-xs',
    idleClass: 'bg-violet-50 text-violet-700 hover:bg-violet-100',
  },
  {
    id: 'DINING ZONE',
    label: 'Dining',
    activeClass: 'bg-gradient-to-r from-teal-600 to-emerald-600 text-white shadow-xs',
    idleClass: 'bg-teal-50 text-teal-700 hover:bg-teal-100',
  },
  {
    id: 'OCT',
    label: 'OCT',
    activeClass: 'bg-gradient-to-r from-fuchsia-600 to-pink-600 text-white shadow-xs',
    idleClass: 'bg-fuchsia-50 text-fuchsia-700 hover:bg-fuchsia-100',
  },
];

const ZONE_CHIP_CLASSES: Record<string, string> = {
  'COMMERCIAL ZONE': 'bg-indigo-100 text-indigo-800 border-indigo-200',
  'LIVING ZONE': 'bg-sky-100 text-sky-800 border-sky-200',
  'SLEEPING ZONE': 'bg-violet-100 text-violet-800 border-violet-200',
  'DINING ZONE': 'bg-teal-100 text-teal-800 border-teal-200',
  OCT: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200',
};

type MetricTone = 'emerald' | 'violet' | 'blue' | 'teal' | 'amber' | 'rose';

const METRIC_TONE_CLASSES: Record<
  MetricTone,
  {
    heroCard: string;
    heroLabel: string;
    heroSub: string;
    pctCard: string;
    pctLabel: string;
    pctValue: string;
    barTrack: string;
    barFill: string;
    barNote: string;
  }
> = {
  emerald: {
    heroCard: 'bg-gradient-to-br from-emerald-600 to-teal-600',
    heroLabel: 'text-emerald-100',
    heroSub: 'text-emerald-100',
    pctCard: 'border-emerald-200/80',
    pctLabel: 'text-emerald-800',
    pctValue: 'text-emerald-700',
    barTrack: 'bg-emerald-100',
    barFill: 'bg-gradient-to-r from-emerald-500 to-teal-500',
    barNote: 'text-emerald-700/80',
  },
  violet: {
    heroCard: 'bg-gradient-to-br from-violet-600 to-purple-600',
    heroLabel: 'text-violet-100',
    heroSub: 'text-violet-100',
    pctCard: 'border-violet-200/80',
    pctLabel: 'text-violet-800',
    pctValue: 'text-violet-700',
    barTrack: 'bg-violet-100',
    barFill: 'bg-gradient-to-r from-violet-500 to-purple-500',
    barNote: 'text-violet-700/80',
  },
  blue: {
    heroCard: 'bg-gradient-to-br from-blue-600 to-indigo-600',
    heroLabel: 'text-blue-100',
    heroSub: 'text-blue-100',
    pctCard: 'border-blue-200/80',
    pctLabel: 'text-blue-800',
    pctValue: 'text-blue-700',
    barTrack: 'bg-blue-100',
    barFill: 'bg-gradient-to-r from-blue-500 to-indigo-500',
    barNote: 'text-blue-700/80',
  },
  teal: {
    heroCard: 'bg-gradient-to-br from-teal-600 to-cyan-600',
    heroLabel: 'text-teal-100',
    heroSub: 'text-teal-100',
    pctCard: 'border-teal-200/80',
    pctLabel: 'text-teal-800',
    pctValue: 'text-teal-700',
    barTrack: 'bg-teal-100',
    barFill: 'bg-gradient-to-r from-teal-500 to-cyan-500',
    barNote: 'text-teal-700/80',
  },
  amber: {
    heroCard: 'bg-gradient-to-br from-amber-500 to-orange-500',
    heroLabel: 'text-amber-50',
    heroSub: 'text-amber-50',
    pctCard: 'border-amber-200/80',
    pctLabel: 'text-amber-800',
    pctValue: 'text-amber-700',
    barTrack: 'bg-amber-100',
    barFill: 'bg-gradient-to-r from-amber-400 to-orange-500',
    barNote: 'text-amber-700/85',
  },
  rose: {
    heroCard: 'bg-gradient-to-br from-rose-600 to-red-500',
    heroLabel: 'text-rose-100',
    heroSub: 'text-rose-100',
    pctCard: 'border-rose-200/80',
    pctLabel: 'text-rose-800',
    pctValue: 'text-rose-700',
    barTrack: 'bg-rose-100',
    barFill: 'bg-gradient-to-r from-rose-500 to-red-500',
    barNote: 'text-rose-700/85',
  },
};

function getZoneRanking(list: SmtRecord[]) {
  return ALLOWED_ZONES.map((zone) => ({
    zone,
    label: shortZoneLabel(zone),
    count: list.filter((r) => r.zona === zone).length,
    chipClass: ZONE_CHIP_CLASSES[zone] || 'bg-slate-100 text-slate-700 border-slate-200',
  })).sort((a, b) => b.count - a.count);
}

function SectionMetricStrip({
  totalLabel,
  pctLabel,
  rekapLabel,
  count,
  tone,
  zoneRanking,
  showTrophy = false,
}: {
  totalLabel: string;
  pctLabel: string;
  rekapLabel: string;
  count: number;
  tone: MetricTone;
  zoneRanking: ReturnType<typeof getZoneRanking>;
  showTrophy?: boolean;
}) {
  const styles = METRIC_TONE_CLASSES[tone];
  const rawPct = (count / REF_SMT_POPULATION) * 100;
  const clampedPct = Math.min(100, rawPct);

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-12">
      <div className={`lg:col-span-3 rounded-xl p-4 text-white shadow-xs ${styles.heroCard}`}>
        <p className={`text-[11px] font-semibold uppercase tracking-wide ${styles.heroLabel}`}>
          {totalLabel}
        </p>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-3xl font-extrabold font-mono tabular-nums">
            {count}
          </span>
          <span className={`text-xs font-semibold tabular-nums ${styles.heroSub}`}>
            dari {REF_SMT_POPULATION} SMT
          </span>
        </div>
      </div>

      <div className={`lg:col-span-4 rounded-xl bg-white/90 border p-4 ${styles.pctCard}`}>
        <div className="flex items-baseline justify-between gap-2">
          <p className={`text-[11px] font-bold uppercase tracking-wide ${styles.pctLabel}`}>
            {pctLabel}
          </p>
          <span className={`text-2xl font-extrabold font-mono tabular-nums ${styles.pctValue}`}>
            {rawPct.toFixed(1)}%
          </span>
        </div>
        <div className={`mt-2.5 h-2.5 w-full overflow-hidden rounded-full ${styles.barTrack}`}>
          <div
            className={`h-full rounded-full transition-all duration-500 ${styles.barFill}`}
            style={{ width: `${clampedPct}%` }}
          />
        </div>
        <p className={`mt-1.5 text-[11px] font-medium ${styles.barNote}`}>
          Persentase dari {REF_SMT_POPULATION} SMT terdaftar
        </p>
      </div>

      <div className={`lg:col-span-5 rounded-xl bg-white/90 border p-4 ${styles.pctCard}`}>
        <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
          {rekapLabel}
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {zoneRanking.map((item, idx) => (
            <span
              key={item.zone}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold tabular-nums ${item.chipClass}`}
            >
              {showTrophy && idx === 0 && item.count > 0 && (
                <Trophy className="h-3.5 w-3.5 text-amber-500 shrink-0" aria-hidden="true" />
              )}
              <span>{item.label}:</span>
              <span className="font-mono">{item.count}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function CrossCategoryStatus({ value }: { value: number | null }) {
  if (value === null || Number.isNaN(value)) {
    return <span className="text-slate-400">—</span>;
  }
  if (value >= 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 whitespace-nowrap">
        <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Aman / Tercapai</span>
      </span>
    );
  }
  return (
    <span className="font-mono text-[12px] font-semibold text-rose-600 tabular-nums whitespace-nowrap">
      {formatIDR(value)}
    </span>
  );
}

function ZoneTag({ zona }: { zona: string }) {
  const styleMap: Record<string, string> = {
    'COMMERCIAL ZONE': 'bg-indigo-100/80 text-indigo-800',
    'LIVING ZONE': 'bg-sky-100/80 text-sky-800',
    'SLEEPING ZONE': 'bg-violet-100/80 text-violet-800',
    'DINING ZONE': 'bg-teal-100/80 text-teal-800',
    OCT: 'bg-fuchsia-100/80 text-fuchsia-800',
  };
  return (
    <span
      className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${
        styleMap[zona] || 'bg-slate-100 text-slate-700'
      }`}
    >
      {shortZoneLabel(zona)}
    </span>
  );
}

function EmptyTableRow({ colSpan, message }: { colSpan: number; message?: string }) {
  return (
    <tr>
      <td
        colSpan={colSpan}
        className="px-4 py-10 text-center text-xs font-medium text-slate-400"
      >
        {message || 'Tidak ada data yang sesuai filter saat ini.'}
      </td>
    </tr>
  );
}

function TableSkeleton({ cols }: { cols: number }) {
  return (
    <div className="p-4 space-y-2.5">
      {Array.from({ length: 5 }).map((_, rowIdx) => (
        <div
          key={rowIdx}
          className="grid gap-4"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: cols }).map((__, colIdx) => (
            <div key={colIdx} className="h-4 rounded bg-slate-100 animate-pulse" />
          ))}
        </div>
      ))}
    </div>
  );
}

export default function App() {
  const [rawRecords, setRawRecords] = useState<SmtRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSampleMode, setIsSampleMode] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string>('—');

  const [searchQuery, setSearchQuery] = useState('');
  const [activeZone, setActiveZone] = useState<ZoneFilter>('ALL');
  const [activeTab, setActiveTab] = useState<SectionTab>('sec1');
  const [dedupeByNip, setDedupeByNip] = useState(false);
  const [sortState, setSortState] = useState(INITIAL_SORT_STATE);

  const stampUpdatedTime = useCallback(() => {
    const now = new Date();
    const formatted = now.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setLastUpdated(formatted);
  }, []);

  const loadLiveData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const records = await fetchSheetData();
      setRawRecords(records);
      setIsSampleMode(false);
      stampUpdatedTime();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Terjadi kesalahan saat menarik data dari Google Sheets.';
      setErrorMessage(message);
    } finally {
      setIsLoading(false);
    }
  }, [stampUpdatedTime]);

  useEffect(() => {
    loadLiveData();
  }, [loadLiveData]);

  const handleLoadSample = () => {
    setRawRecords(getOfflineSampleRecords());
    setIsSampleMode(true);
    setErrorMessage(null);
    stampUpdatedTime();
  };

  const handleSort = (section: TableSectionKey, key: SortKey) => {
    setSortState((prev) => {
      const current = prev[section];
      if (current.key === key) {
        return {
          ...prev,
          [section]: { key, dir: current.dir === 'asc' ? 'desc' : 'asc' },
        };
      }
      const defaultDir =
        key === 'nama' || key === 'zona' || key === 'nip' ? 'asc' : 'desc';
      return {
        ...prev,
        [section]: { key, dir: defaultDir },
      };
    });
  };


  const duplicateNipCount = useMemo(() => {
    const seen = new Set<string>();
    let count = 0;
    for (const r of rawRecords) {
      if (seen.has(r.nip)) count++;
      else seen.add(r.nip);
    }
    return count;
  }, [rawRecords]);

  const workingRecords = useMemo(() => {
    let base = rawRecords;
    if (dedupeByNip) {
      const seen = new Set<string>();
      base = rawRecords.filter((r) => {
        if (seen.has(r.nip)) return false;
        seen.add(r.nip);
        return true;
      });
    }

    const q = searchQuery.trim().toLowerCase();
    return base.filter((r) => {
      if (activeZone !== 'ALL' && r.zona !== activeZone) return false;
      if (q && !r.nama.toLowerCase().includes(q) && !r.nip.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [rawRecords, dedupeByNip, activeZone, searchQuery]);

  const fulfillList = useMemo(
    () => sortRecords(workingRecords.filter((r) => r.isFulfill), sortState.sec1),
    [workingRecords, sortState.sec1]
  );

  const achieveGtFulfillList = useMemo(
    () => sortRecords(workingRecords.filter((r) => r.isAchieveGtFulfill), sortState.sec2),
    [workingRecords, sortState.sec2]
  );

  const furniList = useMemo(
    () => sortRecords(workingRecords.filter((r) => r.isAchvFurni), sortState.sec3),
    [workingRecords, sortState.sec3]
  );

  const accsList = useMemo(
    () => sortRecords(workingRecords.filter((r) => r.isAchvAccs), sortState.sec4),
    [workingRecords, sortState.sec4]
  );

  const minusLt10List = useMemo(
    () => sortRecords(workingRecords.filter((r) => r.isMinusLt10), sortState.sec5),
    [workingRecords, sortState.sec5]
  );

  const minusGt10List = useMemo(
    () => sortRecords(workingRecords.filter((r) => r.isMinusGt10), sortState.sec6),
    [workingRecords, sortState.sec6]
  );

  const pctOfPopulation = (count: number) => (count / REF_SMT_POPULATION) * 100;

  const filteredPct = pctOfPopulation(workingRecords.length);
  const fulfillPct = pctOfPopulation(fulfillList.length);
  const achieveGtPct = pctOfPopulation(achieveGtFulfillList.length);
  const notFulfillCount = Math.max(0, REF_SMT_POPULATION - fulfillList.length);
  const notFulfillPct = pctOfPopulation(notFulfillCount);
  const furniPct = pctOfPopulation(furniList.length);
  const accsPct = pctOfPopulation(accsList.length);
  const minusLt10Pct = pctOfPopulation(minusLt10List.length);
  const minusGt10Pct = pctOfPopulation(minusGt10List.length);

  const fulfillZoneRanking = useMemo(() => getZoneRanking(fulfillList), [fulfillList]);
  const achieveGtZoneRanking = useMemo(
    () => getZoneRanking(achieveGtFulfillList),
    [achieveGtFulfillList]
  );
  const furniZoneRanking = useMemo(() => getZoneRanking(furniList), [furniList]);
  const accsZoneRanking = useMemo(() => getZoneRanking(accsList), [accsList]);
  const minusLt10ZoneRanking = useMemo(() => getZoneRanking(minusLt10List), [minusLt10List]);
  const minusGt10ZoneRanking = useMemo(() => getZoneRanking(minusGt10List), [minusGt10List]);

  const isVisible = (tab: SectionTab) => activeTab === tab;
  const isInitialLoading = isLoading && rawRecords.length === 0;

  return (
    <div className="min-h-screen bg-[#eff4fa] text-slate-900">
      {/* Sticky Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 xl:gap-6 px-4 py-3 sm:px-6 lg:px-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('sec1');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-navy-900 whitespace-nowrap shrink-0"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#0f294a] via-[#1d4ed8] to-[#0d9488] text-white shadow-xs">
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>Cluster SMT Alsuters</span>
          </a>

          <nav
            aria-label="Navigasi section"
            className="hidden lg:flex items-center gap-0.5 xl:gap-1 rounded-xl bg-slate-100/90 p-1 text-[10.5px] xl:text-[11.5px] font-semibold"
          >
            {NAV_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-lg px-2 xl:px-2.5 py-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-gradient-to-r from-[#0f294a] to-[#1d4ed8] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={loadLiveData}
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 xl:px-4 py-2 text-xs font-bold text-white shadow-xs transition-all hover:from-emerald-700 hover:to-teal-700 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 shrink-0 ${isLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh Data</span>
          </button>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8">
        {/* Vibrant Gradient Hero Banner */}
        <div className="mb-5 rounded-2xl bg-gradient-to-r from-[#0f294a] via-[#1d4ed8] to-[#0d9488] px-6 py-5 text-white shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-[30px] text-balance">
                Cluster SMT Alsuters
              </h1>
              <p className="mt-1 text-xs sm:text-sm font-medium text-sky-100/95">
                Informa Alam Sutera · 4 Zona + OCT
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="rounded-xl bg-white/15 backdrop-blur-xs border border-white/20 px-4 py-2.5">
                <p className="text-[11px] font-medium text-sky-100">Last Updated</p>
                <p className="mt-0.5 font-mono font-bold text-white tabular-nums">
                  {lastUpdated}
                </p>
              </div>

              <div className="rounded-xl bg-white/15 backdrop-blur-xs border border-white/20 px-4 py-2.5">
                <p className="text-[11px] font-medium text-sky-100">Data Terfilter</p>
                <p className="mt-0.5 font-mono font-bold text-white tabular-nums">
                  {workingRecords.length} / {REF_SMT_POPULATION} SMT
                </p>
              </div>

              {isSampleMode && (
                <div className="rounded-xl bg-amber-400/90 px-3.5 py-2.5 text-amber-950 font-bold">
                  Mode Sampel Offline
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Vibrant Toolbar: Search + Zone Filters */}
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-[0_2px_10px_-4px_rgba(15,41,74,0.06)] lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama atau NIP..."
                aria-label="Cari nama atau NIP"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-xs font-semibold text-slate-800 placeholder-slate-400 outline-none transition-colors focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/15"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Filter zona"
            >
              {ZONE_OPTIONS.map((option) => {
                const active = activeZone === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setActiveZone(option.id)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      active ? option.activeClass : option.idleClass
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {duplicateNipCount > 0 && (
              <button
                type="button"
                onClick={() => setDedupeByNip((prev) => !prev)}
                className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  dedupeByNip
                    ? 'border-amber-300 bg-amber-100 text-amber-900'
                    : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                }`}
              >
                {dedupeByNip
                  ? `Duplikat NIP digabung (${duplicateNipCount})`
                  : `Gabungkan ${duplicateNipCount} duplikat NIP`}
              </button>
            )}

            {/* Mobile section tabs */}
            <div className="flex lg:hidden items-center gap-1 overflow-x-auto pb-0.5">
              {NAV_TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-gradient-to-r from-[#0f294a] to-[#1d4ed8] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Error Alert Banner */}
        {errorMessage && (
          <div
            role="alert"
            className="mb-6 rounded-2xl border border-rose-300 bg-gradient-to-r from-rose-50 to-orange-50/70 p-5 shadow-xs"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white">
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-rose-950">
                    Gagal Menarik Data dari Google Sheets
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-rose-800 max-w-2xl">
                    {errorMessage}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={loadLiveData}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-rose-700 cursor-pointer whitespace-nowrap"
                >
                  Coba Lagi
                </button>
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-bold text-rose-800 transition-colors hover:bg-rose-100 cursor-pointer whitespace-nowrap"
                >
                  Preview Data Sampel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 7 Main Sections Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* SECTION 1: SMT FULFILL (DAPAT INSENTIF) */}
          {isVisible('sec1') && (
            <SectionCard
              id="sec1"
              stepNumber="01"
              title="SMT FULFILL (Dapat Insentif)"
              subtitle="Target 80% Furniture & 20% Accessories terpenuhi"
              meta={`${fulfillList.length} SMT · ${fulfillPct.toFixed(1)}%`}
              theme="emerald"
              className="lg:col-span-12"
              headerExtra={
                <SectionMetricStrip
                  totalLabel="Total SMT Fulfill"
                  pctLabel="% Fulfillment Alsut"
                  rekapLabel="Rekap Fulfill per Zona"
                  count={fulfillList.length}
                  tone="emerald"
                  zoneRanking={fulfillZoneRanking}
                  showTrophy
                />
              }
            >
              {isInitialLoading ? (
                <TableSkeleton cols={6} />
              ) : (
                <div className="table-scroll max-h-[560px] overflow-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 z-10 border-b border-emerald-100 bg-emerald-50/70">
                      <tr>
                        <SortableHeader
                          label="Zona"
                          sortKey="zona"
                          currentSort={sortState.sec1}
                          onSort={(key) => handleSort('sec1', key)}
                        />
                        <SortableHeader
                          label="NIP"
                          sortKey="nip"
                          currentSort={sortState.sec1}
                          onSort={(key) => handleSort('sec1', key)}
                        />
                        <SortableHeader
                          label="Nama"
                          sortKey="nama"
                          currentSort={sortState.sec1}
                          onSort={(key) => handleSort('sec1', key)}
                        />
                        <SortableHeader
                          label="Total Sales"
                          sortKey="totalSales"
                          currentSort={sortState.sec1}
                          onSort={(key) => handleSort('sec1', key)}
                          align="right"
                        />
                        <SortableHeader
                          label="% Achv"
                          sortKey="achvPct"
                          currentSort={sortState.sec1}
                          onSort={(key) => handleSort('sec1', key)}
                          align="right"
                        />
                        <th className="px-4 py-3 text-center text-[12px] font-semibold text-slate-600 whitespace-nowrap">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-[13px]">
                      {fulfillList.length === 0 ? (
                        <EmptyTableRow colSpan={6} />
                      ) : (
                        fulfillList.map((row) => (
                          <tr
                            key={row.id}
                            className="transition-colors hover:bg-emerald-50/40"
                          >
                            <td className="px-4 py-2.5">
                              <ZoneTag zona={row.zona} />
                            </td>
                            <td className="px-4 py-2.5 font-mono text-[12px] text-slate-500 tabular-nums whitespace-nowrap">
                              {row.nip}
                            </td>
                            <td className="px-4 py-2.5 font-bold text-slate-800 whitespace-nowrap">
                              {row.nama}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-[12px] font-bold text-navy-900 tabular-nums whitespace-nowrap">
                              {formatIDR(row.totalSales)}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-[12px] font-bold text-emerald-700 tabular-nums whitespace-nowrap">
                              {formatPct(row.achvPct, 1)}
                            </td>
                            <td className="px-4 py-2.5 text-center whitespace-nowrap">
                              <span className="inline-flex items-center rounded-md bg-gradient-to-r from-emerald-600 to-teal-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                                {row.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </SectionCard>
          )}

          {/* SECTION 2: ACHIEVE>FULFILL */}
          {isVisible('sec2') && (
            <SectionCard
              id="sec2"
              stepNumber="02"
              title="ACHIEVE>FULFILL (≥100% Belum Fulfill)"
              subtitle="Target penjualan 100% tercapai, namun Furniture atau Accessories belum terpenuhi"
              meta={`${achieveGtFulfillList.length} SMT · ${achieveGtPct.toFixed(1)}%`}
              theme="violet"
              className="lg:col-span-12"
              headerExtra={
                <SectionMetricStrip
                  totalLabel="Total Achieve > Fulfill"
                  pctLabel="% dari Populasi Alsut"
                  rekapLabel="Rekap Achieve > Fulfill per Zona"
                  count={achieveGtFulfillList.length}
                  tone="violet"
                  zoneRanking={achieveGtZoneRanking}
                />
              }
            >
              {isInitialLoading ? (
                <TableSkeleton cols={7} />
              ) : (
                <div className="table-scroll max-h-[560px] overflow-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 z-10 border-b border-violet-100 bg-violet-50/80">
                      <tr>
                        <SortableHeader
                          label="Zona"
                          sortKey="zona"
                          currentSort={sortState.sec2}
                          onSort={(key) => handleSort('sec2', key)}
                        />
                        <SortableHeader
                          label="NIP"
                          sortKey="nip"
                          currentSort={sortState.sec2}
                          onSort={(key) => handleSort('sec2', key)}
                        />
                        <SortableHeader
                          label="Nama"
                          sortKey="nama"
                          currentSort={sortState.sec2}
                          onSort={(key) => handleSort('sec2', key)}
                        />
                        <SortableHeader
                          label="Total Sales"
                          sortKey="totalSales"
                          currentSort={sortState.sec2}
                          onSort={(key) => handleSort('sec2', key)}
                          align="right"
                        />
                        <SortableHeader
                          label="% Achv"
                          sortKey="achvPct"
                          currentSort={sortState.sec2}
                          onSort={(key) => handleSort('sec2', key)}
                          align="right"
                        />
                        <SortableHeader
                          label="Kekurangan Furniture"
                          sortKey="gapFurni"
                          currentSort={sortState.sec2}
                          onSort={(key) => handleSort('sec2', key)}
                          align="right"
                        />
                        <SortableHeader
                          label="Kekurangan Accessories"
                          sortKey="gapAccs"
                          currentSort={sortState.sec2}
                          onSort={(key) => handleSort('sec2', key)}
                          align="right"
                        />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-violet-100/60 text-[13px]">
                      {achieveGtFulfillList.length === 0 ? (
                        <EmptyTableRow colSpan={7} />
                      ) : (
                        achieveGtFulfillList.map((row) => (
                          <tr
                            key={row.id}
                            className="transition-colors hover:bg-violet-50/50"
                          >
                            <td className="px-4 py-2.5">
                              <ZoneTag zona={row.zona} />
                            </td>
                            <td className="px-4 py-2.5 font-mono text-[12px] text-slate-500 tabular-nums whitespace-nowrap">
                              {row.nip}
                            </td>
                            <td className="px-4 py-2.5 font-bold text-slate-800 whitespace-nowrap">
                              {row.nama}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-[12px] font-bold text-navy-900 tabular-nums whitespace-nowrap">
                              {formatIDR(row.totalSales)}
                            </td>
                            <td className="px-4 py-2.5 text-right whitespace-nowrap">
                              <span className="inline-flex rounded-md bg-violet-100 px-2 py-0.5 font-mono text-[12px] font-bold text-violet-800 tabular-nums">
                                {formatPct(row.achvPct, 1)}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-right whitespace-nowrap">
                              <CrossCategoryStatus value={row.gapFurni} />
                            </td>
                            <td className="px-4 py-2.5 text-right whitespace-nowrap">
                              <CrossCategoryStatus value={row.gapAccs} />
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </SectionCard>
          )}

          {/* SECTION 3: ACHIEVE FURNITURE */}
          {isVisible('sec3') && (
            <SectionCard
              id="sec3"
              stepNumber="03"
              title="ACHIEVE FURNI ONLY"
              subtitle="Target Furniture tercapai (belum fulfill) & status Accessories"
              meta={`${furniList.length} SMT · ${furniPct.toFixed(1)}%`}
              theme="blue"
              className="lg:col-span-12"
              headerExtra={
                <SectionMetricStrip
                  totalLabel="Total Achv Furniture"
                  pctLabel="% dari Populasi Alsut"
                  rekapLabel="Rekap Achv Furniture per Zona"
                  count={furniList.length}
                  tone="blue"
                  zoneRanking={furniZoneRanking}
                />
              }
            >
              {isInitialLoading ? (
                <TableSkeleton cols={5} />
              ) : (
                <div className="table-scroll max-h-[560px] overflow-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 z-10 border-b border-blue-100 bg-blue-50/70">
                      <tr>
                        <SortableHeader
                          label="Zona"
                          sortKey="zona"
                          currentSort={sortState.sec3}
                          onSort={(key) => handleSort('sec3', key)}
                        />
                        <SortableHeader
                          label="NIP"
                          sortKey="nip"
                          currentSort={sortState.sec3}
                          onSort={(key) => handleSort('sec3', key)}
                        />
                        <SortableHeader
                          label="Nama"
                          sortKey="nama"
                          currentSort={sortState.sec3}
                          onSort={(key) => handleSort('sec3', key)}
                        />
                        <SortableHeader
                          label="Kekurangan Furniture"
                          sortKey="gapFurni"
                          currentSort={sortState.sec3}
                          onSort={(key) => handleSort('sec3', key)}
                          align="right"
                        />
                        <SortableHeader
                          label="Kekurangan Accessories"
                          sortKey="gapAccs"
                          currentSort={sortState.sec3}
                          onSort={(key) => handleSort('sec3', key)}
                          align="right"
                        />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-[13px]">
                      {furniList.length === 0 ? (
                        <EmptyTableRow colSpan={5} />
                      ) : (
                        furniList.map((row) => (
                          <tr
                            key={row.id}
                            className="transition-colors hover:bg-blue-50/40"
                          >
                            <td className="px-4 py-2.5">
                              <ZoneTag zona={row.zona} />
                            </td>
                            <td className="px-4 py-2.5 font-mono text-[12px] text-slate-500 tabular-nums whitespace-nowrap">
                              {row.nip}
                            </td>
                            <td className="px-4 py-2.5 font-semibold text-slate-800 whitespace-nowrap">
                              {row.nama}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-[12px] font-bold text-blue-700 tabular-nums whitespace-nowrap">
                              {formatIDR(row.gapFurni, true)}
                            </td>
                            <td className="px-4 py-2.5 text-right whitespace-nowrap">
                              <CrossCategoryStatus value={row.gapAccs} />
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </SectionCard>
          )}

          {/* SECTION 4: ACHIEVE ACCESSORIES */}
          {isVisible('sec4') && (
            <SectionCard
              id="sec4"
              stepNumber="04"
              title="ACHIEVE ACCS ONLY"
              subtitle="Target Accessories tercapai (belum fulfill) & status Furniture"
              meta={`${accsList.length} SMT · ${accsPct.toFixed(1)}%`}
              theme="teal"
              className="lg:col-span-12"
              headerExtra={
                <SectionMetricStrip
                  totalLabel="Total Achv Accessories"
                  pctLabel="% dari Populasi Alsut"
                  rekapLabel="Rekap Achv Accessories per Zona"
                  count={accsList.length}
                  tone="teal"
                  zoneRanking={accsZoneRanking}
                />
              }
            >
              {isInitialLoading ? (
                <TableSkeleton cols={5} />
              ) : (
                <div className="table-scroll max-h-[560px] overflow-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 z-10 border-b border-teal-100 bg-teal-50/70">
                      <tr>
                        <SortableHeader
                          label="Zona"
                          sortKey="zona"
                          currentSort={sortState.sec4}
                          onSort={(key) => handleSort('sec4', key)}
                        />
                        <SortableHeader
                          label="NIP"
                          sortKey="nip"
                          currentSort={sortState.sec4}
                          onSort={(key) => handleSort('sec4', key)}
                        />
                        <SortableHeader
                          label="Nama"
                          sortKey="nama"
                          currentSort={sortState.sec4}
                          onSort={(key) => handleSort('sec4', key)}
                        />
                        <SortableHeader
                          label="Kekurangan Accessories"
                          sortKey="gapAccs"
                          currentSort={sortState.sec4}
                          onSort={(key) => handleSort('sec4', key)}
                          align="right"
                        />
                        <SortableHeader
                          label="Kekurangan Furniture"
                          sortKey="gapFurni"
                          currentSort={sortState.sec4}
                          onSort={(key) => handleSort('sec4', key)}
                          align="right"
                        />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-[13px]">
                      {accsList.length === 0 ? (
                        <EmptyTableRow colSpan={5} />
                      ) : (
                        accsList.map((row) => (
                          <tr
                            key={row.id}
                            className="transition-colors hover:bg-teal-50/40"
                          >
                            <td className="px-4 py-2.5">
                              <ZoneTag zona={row.zona} />
                            </td>
                            <td className="px-4 py-2.5 font-mono text-[12px] text-slate-500 tabular-nums whitespace-nowrap">
                              {row.nip}
                            </td>
                            <td className="px-4 py-2.5 font-semibold text-slate-800 whitespace-nowrap">
                              {row.nama}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-[12px] font-bold text-teal-700 tabular-nums whitespace-nowrap">
                              {formatIDR(row.gapAccs, true)}
                            </td>
                            <td className="px-4 py-2.5 text-right whitespace-nowrap">
                              <CrossCategoryStatus value={row.gapFurni} />
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </SectionCard>
          )}

          {/* SECTION 5: BELUM CAPAI KEDUANYA & MINUS < 10% */}
          {isVisible('sec5') && (
            <SectionCard
              id="sec5"
              stepNumber="05"
              title="Belum Capai Keduanya & Minus < 10%"
              subtitle="Belum capai keduanya · Minus MTD < 10%"
              meta={`${minusLt10List.length} SMT · ${minusLt10Pct.toFixed(1)}%`}
              theme="amber"
              className="lg:col-span-12"
              headerExtra={
                <SectionMetricStrip
                  totalLabel="Total Minus < 10%"
                  pctLabel="% dari Populasi Alsut"
                  rekapLabel="Rekap Minus < 10% per Zona"
                  count={minusLt10List.length}
                  tone="amber"
                  zoneRanking={minusLt10ZoneRanking}
                />
              }
            >
              {isInitialLoading ? (
                <TableSkeleton cols={6} />
              ) : (
                <div className="table-scroll max-h-[560px] overflow-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 z-10 border-b border-amber-100 bg-amber-50/80">
                      <tr>
                        <SortableHeader
                          label="Zona"
                          sortKey="zona"
                          currentSort={sortState.sec5}
                          onSort={(key) => handleSort('sec5', key)}
                        />
                        <SortableHeader
                          label="NIP"
                          sortKey="nip"
                          currentSort={sortState.sec5}
                          onSort={(key) => handleSort('sec5', key)}
                        />
                        <SortableHeader
                          label="Nama"
                          sortKey="nama"
                          currentSort={sortState.sec5}
                          onSort={(key) => handleSort('sec5', key)}
                        />
                        <SortableHeader
                          label="% Minus MTD"
                          sortKey="mtdMinus"
                          currentSort={sortState.sec5}
                          onSort={(key) => handleSort('sec5', key)}
                          align="right"
                        />
                        <SortableHeader
                          label="Kekurangan Furniture"
                          sortKey="gapFurni"
                          currentSort={sortState.sec5}
                          onSort={(key) => handleSort('sec5', key)}
                          align="right"
                        />
                        <SortableHeader
                          label="Kekurangan Accessories"
                          sortKey="gapAccs"
                          currentSort={sortState.sec5}
                          onSort={(key) => handleSort('sec5', key)}
                          align="right"
                        />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-amber-100/60 text-[13px]">
                      {minusLt10List.length === 0 ? (
                        <EmptyTableRow colSpan={6} />
                      ) : (
                        minusLt10List.map((row) => (
                          <tr
                            key={row.id}
                            className="transition-colors hover:bg-amber-50/60"
                          >
                            <td className="px-4 py-2.5">
                              <ZoneTag zona={row.zona} />
                            </td>
                            <td className="px-4 py-2.5 font-mono text-[12px] text-slate-500 tabular-nums whitespace-nowrap">
                              {row.nip}
                            </td>
                            <td className="px-4 py-2.5 font-semibold text-slate-800 whitespace-nowrap">
                              {row.nama}
                            </td>
                            <td className="px-4 py-2.5 text-right whitespace-nowrap">
                              <span className="inline-flex rounded-md bg-amber-100 px-2 py-0.5 font-mono text-[12px] font-bold text-amber-800 tabular-nums">
                                {formatPct(row.mtdMinus, 2)}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-[12px] text-slate-700 tabular-nums whitespace-nowrap">
                              {formatIDR(row.gapFurni)}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-[12px] text-slate-700 tabular-nums whitespace-nowrap">
                              {formatIDR(row.gapAccs)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </SectionCard>
          )}

          {/* SECTION 6: BELUM CAPAI KEDUANYA & MINUS >= 10% */}
          {isVisible('sec6') && (
            <SectionCard
              id="sec6"
              stepNumber="06"
              title="Belum Capai Keduanya & Minus ≥ 10%"
              subtitle="Belum capai keduanya · Minus MTD ≥ 10%"
              meta={`${minusGt10List.length} SMT · ${minusGt10Pct.toFixed(1)}%`}
              theme="rose"
              className="lg:col-span-12"
              headerExtra={
                <SectionMetricStrip
                  totalLabel="Total Minus ≥ 10%"
                  pctLabel="% dari Populasi Alsut"
                  rekapLabel="Rekap Minus ≥ 10% per Zona"
                  count={minusGt10List.length}
                  tone="rose"
                  zoneRanking={minusGt10ZoneRanking}
                />
              }
            >
              {isInitialLoading ? (
                <TableSkeleton cols={6} />
              ) : (
                <div className="table-scroll max-h-[560px] overflow-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 z-10 border-b border-rose-100 bg-rose-50/80">
                      <tr>
                        <SortableHeader
                          label="Zona"
                          sortKey="zona"
                          currentSort={sortState.sec6}
                          onSort={(key) => handleSort('sec6', key)}
                        />
                        <SortableHeader
                          label="NIP"
                          sortKey="nip"
                          currentSort={sortState.sec6}
                          onSort={(key) => handleSort('sec6', key)}
                        />
                        <SortableHeader
                          label="Nama"
                          sortKey="nama"
                          currentSort={sortState.sec6}
                          onSort={(key) => handleSort('sec6', key)}
                        />
                        <SortableHeader
                          label="% Minus MTD"
                          sortKey="mtdMinus"
                          currentSort={sortState.sec6}
                          onSort={(key) => handleSort('sec6', key)}
                          align="right"
                        />
                        <SortableHeader
                          label="Kekurangan Furniture"
                          sortKey="gapFurni"
                          currentSort={sortState.sec6}
                          onSort={(key) => handleSort('sec6', key)}
                          align="right"
                        />
                        <SortableHeader
                          label="Kekurangan Accessories"
                          sortKey="gapAccs"
                          currentSort={sortState.sec6}
                          onSort={(key) => handleSort('sec6', key)}
                          align="right"
                        />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-rose-100/70 text-[13px]">
                      {minusGt10List.length === 0 ? (
                        <EmptyTableRow colSpan={6} />
                      ) : (
                        minusGt10List.map((row) => (
                          <tr
                            key={row.id}
                            className="transition-colors hover:bg-rose-50/60"
                          >
                            <td className="px-4 py-2.5">
                              <ZoneTag zona={row.zona} />
                            </td>
                            <td className="px-4 py-2.5 font-mono text-[12px] text-slate-500 tabular-nums whitespace-nowrap">
                              {row.nip}
                            </td>
                            <td className="px-4 py-2.5 font-semibold text-slate-800 whitespace-nowrap">
                              {row.nama}
                            </td>
                            <td className="px-4 py-2.5 text-right whitespace-nowrap">
                              <span className="inline-flex rounded-md bg-rose-100 px-2 py-0.5 font-mono text-[12px] font-bold text-rose-800 tabular-nums">
                                {formatPct(row.mtdMinus, 2)}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-[12px] text-rose-700 tabular-nums whitespace-nowrap">
                              {formatIDR(row.gapFurni)}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-[12px] text-rose-700 tabular-nums whitespace-nowrap">
                              {formatIDR(row.gapAccs)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </SectionCard>
          )}

          {/* SECTION 7: SUMMARY SMT ALSUTERS */}
          {isVisible('sec7') && (
            <SectionCard
              id="sec7"
              stepNumber="07"
              title="Summary SMT Alsuters"
              subtitle="Ringkasan performa 4 zona + OCT"
              meta={`${workingRecords.length} baris · ${filteredPct.toFixed(1)}%`}
              theme="navy"
              className="lg:col-span-12"
            >
              <div className="p-5">
                {/* Colorful KPI Stat Grid (2 rows x 4 cols) */}
                <div className="grid grid-cols-2 gap-3 pb-6 sm:grid-cols-4">
                  <div className="rounded-xl bg-gradient-to-br from-[#0f294a] to-[#1d4ed8] p-3.5 text-white shadow-xs">
                    <p className="text-[11px] font-semibold text-sky-100">
                      Referensi SMT
                    </p>
                    <p className="mt-1.5 text-2xl font-extrabold font-mono tabular-nums">
                      {REF_SMT_POPULATION}
                    </p>
                    <p className="mt-0.5 text-[11px] text-sky-100/90 tabular-nums">
                      Terfilter {workingRecords.length} baris ({filteredPct.toFixed(1)}%)
                    </p>
                  </div>

                  <div className="rounded-xl bg-gradient-to-br from-emerald-50 to-teal-100/70 border border-emerald-200/80 p-3.5">
                    <p className="text-[11px] font-bold text-emerald-800">
                      SMT Fulfill
                    </p>
                    <p className="mt-1.5 text-2xl font-extrabold text-emerald-700 font-mono tabular-nums">
                      {fulfillList.length}
                    </p>
                    <p className="mt-0.5 text-[11px] font-bold text-emerald-600 tabular-nums">
                      {fulfillPct.toFixed(1)}% dari {REF_SMT_POPULATION}
                    </p>
                  </div>

                  <div className="rounded-xl bg-gradient-to-br from-violet-50 to-purple-100/75 border border-violet-200/80 p-3.5">
                    <p className="text-[11px] font-bold text-violet-800">
                      Achieve &gt; Fulfill
                    </p>
                    <p className="mt-1.5 text-2xl font-extrabold text-violet-700 font-mono tabular-nums">
                      {achieveGtFulfillList.length}
                    </p>
                    <p className="mt-0.5 text-[11px] font-bold text-violet-600 tabular-nums">
                      {achieveGtPct.toFixed(1)}% dari {REF_SMT_POPULATION}
                    </p>
                  </div>

                  <div className="rounded-xl bg-gradient-to-br from-slate-100 to-indigo-50/70 border border-slate-200 p-3.5">
                    <p className="text-[11px] font-bold text-slate-600">
                      Belum Fulfill
                    </p>
                    <p className="mt-1.5 text-2xl font-extrabold text-slate-800 font-mono tabular-nums">
                      {notFulfillCount}
                    </p>
                    <p className="mt-0.5 text-[11px] font-semibold text-slate-500 tabular-nums">
                      {notFulfillPct.toFixed(1)}% dari {REF_SMT_POPULATION}
                    </p>
                  </div>

                  <div className="rounded-xl bg-gradient-to-br from-blue-50 to-indigo-100/70 border border-blue-200/80 p-3.5">
                    <p className="text-[11px] font-bold text-blue-800">
                      Achv Furniture
                    </p>
                    <p className="mt-1.5 text-2xl font-extrabold text-blue-700 font-mono tabular-nums">
                      {furniList.length}
                    </p>
                    <p className="mt-0.5 text-[11px] font-bold text-blue-700/85 tabular-nums">
                      {furniPct.toFixed(1)}% dari {REF_SMT_POPULATION}
                    </p>
                  </div>

                  <div className="rounded-xl bg-gradient-to-br from-teal-50 to-cyan-100/70 border border-teal-200/80 p-3.5">
                    <p className="text-[11px] font-bold text-teal-800">
                      Achv Accessories
                    </p>
                    <p className="mt-1.5 text-2xl font-extrabold text-teal-700 font-mono tabular-nums">
                      {accsList.length}
                    </p>
                    <p className="mt-0.5 text-[11px] font-bold text-teal-700/85 tabular-nums">
                      {accsPct.toFixed(1)}% dari {REF_SMT_POPULATION}
                    </p>
                  </div>

                  <div className="rounded-xl bg-gradient-to-br from-amber-50 to-orange-100/70 border border-amber-200/90 p-3.5">
                    <p className="text-[11px] font-bold text-amber-800">
                      Minus &lt; 10%
                    </p>
                    <p className="mt-1.5 text-2xl font-extrabold text-amber-700 font-mono tabular-nums">
                      {minusLt10List.length}
                    </p>
                    <p className="mt-0.5 text-[11px] font-bold text-amber-700/85 tabular-nums">
                      {minusLt10Pct.toFixed(1)}% dari {REF_SMT_POPULATION}
                    </p>
                  </div>

                  <div className="rounded-xl bg-gradient-to-br from-rose-50 to-red-100/75 border border-rose-200/90 p-3.5">
                    <p className="text-[11px] font-bold text-rose-800">
                      Minus ≥ 10%
                    </p>
                    <p className="mt-1.5 text-2xl font-extrabold text-rose-700 font-mono tabular-nums">
                      {minusGt10List.length}
                    </p>
                    <p className="mt-0.5 text-[11px] font-bold text-rose-700/85 tabular-nums">
                      {minusGt10Pct.toFixed(1)}% dari {REF_SMT_POPULATION}
                    </p>
                  </div>
                </div>

                {/* Charts */}
                <SummaryCharts
                  records={workingRecords}
                  fulfillList={fulfillList}
                  achieveGtFulfillList={achieveGtFulfillList}
                  minusLt10List={minusLt10List}
                  minusGt10List={minusGt10List}
                />
              </div>
            </SectionCard>
          )}
        </div>
      </main>
    </div>
  );
}
