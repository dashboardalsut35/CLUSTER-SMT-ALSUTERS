import { ReactNode } from 'react';

export type SectionTheme =
  | 'navy'
  | 'emerald'
  | 'violet'
  | 'blue'
  | 'teal'
  | 'amber'
  | 'rose';

interface SectionCardProps {
  id: string;
  stepNumber: string;
  title: string;
  subtitle: string;
  meta?: string;
  theme?: SectionTheme;
  headerExtra?: ReactNode;
  children: ReactNode;
  className?: string;
}

const THEME_STYLES: Record<
  SectionTheme,
  {
    cardBorder: string;
    headerBg: string;
    headerBorder: string;
    badgeBg: string;
    metaBadge: string;
    titleText: string;
    subText: string;
  }
> = {
  navy: {
    cardBorder: 'border-indigo-200/80',
    headerBg: 'bg-gradient-to-r from-[#0f294a]/10 via-indigo-50/70 to-sky-50/40',
    headerBorder: 'border-indigo-100',
    badgeBg: 'bg-gradient-to-br from-[#0f294a] to-[#1e4b85] text-white shadow-xs',
    metaBadge: 'bg-indigo-100 text-indigo-800',
    titleText: 'text-slate-900',
    subText: 'text-slate-600',
  },
  emerald: {
    cardBorder: 'border-emerald-200/90',
    headerBg: 'bg-gradient-to-r from-emerald-100/70 via-teal-50/70 to-white',
    headerBorder: 'border-emerald-200/70',
    badgeBg: 'bg-gradient-to-br from-emerald-600 to-teal-500 text-white shadow-xs',
    metaBadge: 'bg-emerald-600 text-white',
    titleText: 'text-emerald-950',
    subText: 'text-emerald-800/80',
  },
  violet: {
    cardBorder: 'border-violet-200/90',
    headerBg: 'bg-gradient-to-r from-violet-100/75 via-purple-50/70 to-white',
    headerBorder: 'border-violet-200/70',
    badgeBg: 'bg-gradient-to-br from-violet-600 to-purple-600 text-white shadow-xs',
    metaBadge: 'bg-violet-600 text-white',
    titleText: 'text-violet-950',
    subText: 'text-violet-800/80',
  },
  blue: {
    cardBorder: 'border-blue-200/90',
    headerBg: 'bg-gradient-to-r from-blue-100/70 via-indigo-50/60 to-white',
    headerBorder: 'border-blue-200/70',
    badgeBg: 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-xs',
    metaBadge: 'bg-blue-600 text-white',
    titleText: 'text-blue-950',
    subText: 'text-blue-800/80',
  },
  teal: {
    cardBorder: 'border-teal-200/90',
    headerBg: 'bg-gradient-to-r from-teal-100/70 via-cyan-50/60 to-white',
    headerBorder: 'border-teal-200/70',
    badgeBg: 'bg-gradient-to-br from-teal-600 to-cyan-600 text-white shadow-xs',
    metaBadge: 'bg-teal-600 text-white',
    titleText: 'text-teal-950',
    subText: 'text-teal-800/80',
  },
  amber: {
    cardBorder: 'border-amber-200/90',
    headerBg: 'bg-gradient-to-r from-amber-100/80 via-orange-50/60 to-white',
    headerBorder: 'border-amber-200/70',
    badgeBg: 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-xs',
    metaBadge: 'bg-amber-500 text-white',
    titleText: 'text-amber-950',
    subText: 'text-amber-800/85',
  },
  rose: {
    cardBorder: 'border-rose-200/90',
    headerBg: 'bg-gradient-to-r from-rose-100/80 via-red-50/60 to-white',
    headerBorder: 'border-rose-200/70',
    badgeBg: 'bg-gradient-to-br from-rose-600 to-red-500 text-white shadow-xs',
    metaBadge: 'bg-rose-600 text-white',
    titleText: 'text-rose-950',
    subText: 'text-rose-800/85',
  },
};

export function SectionCard({
  id,
  stepNumber,
  title,
  subtitle,
  meta,
  theme = 'navy',
  headerExtra,
  children,
  className = '',
}: SectionCardProps) {
  const styles = THEME_STYLES[theme];

  return (
    <section
      id={id}
      className={`rounded-2xl border bg-white shadow-[0_2px_10px_-4px_rgba(15,41,74,0.08)] overflow-hidden scroll-mt-24 ${styles.cardBorder} ${className}`}
    >
      <div className={`px-5 py-4 border-b ${styles.headerBg} ${styles.headerBorder}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-bold ${styles.badgeBg}`}
            >
              {stepNumber}
            </span>
            <div className="min-w-0">
              <h2 className={`text-[15px] font-bold tracking-tight ${styles.titleText}`}>
                {title}
              </h2>
              <p className={`mt-0.5 text-xs ${styles.subText}`}>{subtitle}</p>
            </div>
          </div>

          {meta && (
            <span
              className={`rounded-lg px-2.5 py-1 text-xs font-bold font-mono tabular-nums whitespace-nowrap shrink-0 ${styles.metaBadge}`}
            >
              {meta}
            </span>
          )}
        </div>

        {headerExtra && <div className="mt-4">{headerExtra}</div>}
      </div>

      {children}
    </section>
  );
}
