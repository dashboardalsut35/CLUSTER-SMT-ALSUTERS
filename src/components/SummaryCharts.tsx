import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ALLOWED_ZONES, shortZoneLabel, SmtRecord } from '../types/smt';

interface SummaryChartsProps {
  records: SmtRecord[];
  fulfillList: SmtRecord[];
  minusLt10List: SmtRecord[];
  minusGt10List: SmtRecord[];
}

const STATUS_COLORS = ['#10b981', '#f59e0b', '#f43f5e', '#6366f1'];

export function SummaryCharts({
  records,
  fulfillList,
  minusLt10List,
  minusGt10List,
}: SummaryChartsProps) {
  const othersCount = Math.max(
    0,
    records.length - (fulfillList.length + minusLt10List.length + minusGt10List.length)
  );

  const statusData = [
    { name: 'Fulfill', value: fulfillList.length },
    { name: 'Minus < 10%', value: minusLt10List.length },
    { name: 'Minus ≥ 10%', value: minusGt10List.length },
    { name: 'Lainnya', value: othersCount },
  ].filter((item) => item.value > 0 || records.length === 0);

  const zoneData = ALLOWED_ZONES.map((zone) => ({
    zona: shortZoneLabel(zone),
    Fulfill: fulfillList.filter((r) => r.zona === zone).length,
    Minus:
      minusLt10List.filter((r) => r.zona === zone).length +
      minusGt10List.filter((r) => r.zona === zone).length,
  }));

  const topFulfill = [...zoneData].sort((a, b) => b.Fulfill - a.Fulfill)[0];
  const topMinus = [...zoneData].sort((a, b) => b.Minus - a.Minus)[0];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 pt-6 border-t border-slate-100">
      {/* Status Distribution Donut */}
      <div className="lg:col-span-5 flex flex-col rounded-xl bg-gradient-to-br from-slate-50 via-indigo-50/40 to-emerald-50/30 p-4 border border-slate-200/70">
        <div className="mb-3">
          <h3 className="text-sm font-bold text-slate-900">
            Distribusi Status SMT
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Fulfill · Minus &lt;10% · Minus ≥10% · Lainnya
          </p>
        </div>

        <div className="h-[260px] w-full">
          {records.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-slate-400">
              Belum ada data untuk ditampilkan
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <defs>
                  <linearGradient id="gradFulfill" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#0d9488" />
                  </linearGradient>
                  <linearGradient id="gradAmber" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#fbbf24" />
                    <stop offset="100%" stopColor="#f97316" />
                  </linearGradient>
                  <linearGradient id="gradRose" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#fb7185" />
                    <stop offset="100%" stopColor="#e11d48" />
                  </linearGradient>
                  <linearGradient id="gradOther" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#818cf8" />
                    <stop offset="100%" stopColor="#4f46e5" />
                  </linearGradient>
                </defs>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="46%"
                  innerRadius={62}
                  outerRadius={94}
                  paddingAngle={3}
                  stroke="#ffffff"
                  strokeWidth={2}
                >
                  {statusData.map((entry) => {
                    const fillUrl =
                      entry.name === 'Fulfill'
                        ? 'url(#gradFulfill)'
                        : entry.name === 'Minus < 10%'
                        ? 'url(#gradAmber)'
                        : entry.name === 'Minus ≥ 10%'
                        ? 'url(#gradRose)'
                        : 'url(#gradOther)';
                    return (
                      <Cell
                        key={entry.name}
                        fill={fillUrl || STATUS_COLORS[3]}
                      />
                    );
                  })}
                </Pie>
                <Tooltip
                  formatter={(value, name) => {
                    const numeric = Number(value ?? 0);
                    return [
                      `${numeric} SMT (${records.length > 0 ? ((numeric / records.length) * 100).toFixed(1) : '0.0'}%)`,
                      String(name ?? ''),
                    ];
                  }}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    boxShadow: '0 8px 20px rgba(15, 23, 42, 0.1)',
                    fontSize: '12px',
                    fontFamily: 'Plus Jakarta Sans, sans-serif',
                  }}
                />
                <Legend
                  verticalAlign="bottom"
                  height={32}
                  iconType="circle"
                  iconSize={10}
                  wrapperStyle={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Zone Comparison Bar Chart */}
      <div className="lg:col-span-7 flex flex-col rounded-xl bg-gradient-to-br from-slate-50 via-blue-50/35 to-rose-50/25 p-4 border border-slate-200/70">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Penyumbang Fulfill vs Minus per Zona
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Perbandingan SMT Fulfill vs Minus (termasuk OCT &amp; ICF)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
            <span className="rounded-lg bg-emerald-100 px-2.5 py-1 font-bold text-emerald-800">
              Top Fulfill: {topFulfill && topFulfill.Fulfill > 0 ? `${topFulfill.zona} (${topFulfill.Fulfill})` : '—'}
            </span>
            <span className="rounded-lg bg-rose-100 px-2.5 py-1 font-bold text-rose-800">
              Top Minus: {topMinus && topMinus.Minus > 0 ? `${topMinus.zona} (${topMinus.Minus})` : '—'}
            </span>
          </div>
        </div>

        <div className="h-[260px] w-full">
          {records.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-slate-400">
              Belum ada data untuk ditampilkan
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={zoneData}
                margin={{ top: 10, right: 8, left: -16, bottom: 4 }}
                barGap={8}
              >
                <defs>
                  <linearGradient id="barFulfill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#0d9488" />
                  </linearGradient>
                  <linearGradient id="barMinus" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fb7185" />
                    <stop offset="100%" stopColor="#e11d48" />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#dbe3ee"
                />
                <XAxis
                  dataKey="zona"
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                  tick={{ fill: '#1e293b', fontSize: 12, fontWeight: 600 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(99, 102, 241, 0.06)' }}
                  formatter={(value, name) => [
                    `${Number(value ?? 0)} SMT`,
                    String(name ?? ''),
                  ]}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    boxShadow: '0 8px 20px rgba(15, 23, 42, 0.1)',
                    fontSize: '12px',
                    fontFamily: 'Plus Jakarta Sans, sans-serif',
                  }}
                />
                <Legend
                  verticalAlign="bottom"
                  height={32}
                  iconType="circle"
                  iconSize={10}
                  wrapperStyle={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}
                />
                <Bar
                  dataKey="Fulfill"
                  name="SMT Fulfill"
                  fill="url(#barFulfill)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={42}
                />
                <Bar
                  dataKey="Minus"
                  name="SMT Minus"
                  fill="url(#barMinus)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={42}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
