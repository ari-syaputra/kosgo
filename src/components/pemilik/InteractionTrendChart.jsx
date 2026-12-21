import Link from 'next/link';

const RANGES = [
  { value: '7', label: '7 Hari' },
  { value: '30', label: '30 Hari' },
  { value: '90', label: '3 Bulan' },
  { value: '365', label: '1 Tahun' },
];

const SERIES = [
  { key: 'views', label: 'Lihat detail', color: '#078b59' },
  { key: 'contacts', label: 'WhatsApp', color: '#cf6b3b' },
  { key: 'bookings', label: 'Booking', color: '#3566a8' },
];

function getPoints(data, key, maxValue) {
  const width = 720;
  const height = 220;
  const left = 38;
  const right = 12;
  const top = 14;
  const bottom = 32;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;

  return data.map((item, index) => ({
    x: left + (data.length === 1 ? plotWidth / 2 : (index / (data.length - 1)) * plotWidth),
    y: top + plotHeight - (item[key] / maxValue) * plotHeight,
    ...item,
  }));
}

export default function InteractionTrendChart({ data, range, totals, changePercent }) {
  const maxValue = Math.max(4, ...data.flatMap((item) => SERIES.map(({ key }) => item[key])));
  const gridValues = [0, Math.ceil(maxValue / 3), Math.ceil((maxValue * 2) / 3), maxValue];

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-950">Aktivitas pencari kos</h2>
          <p className="mt-0.5 text-xs text-slate-500">Detail dilihat, WhatsApp dibuka, dan booking dikirim</p>
        </div>
        <nav aria-label="Periode grafik" className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
          {RANGES.map((item) => (
            <Link
              key={item.value}
              href={`/dashboard/pemilik?range=${item.value}`}
              aria-current={range === item.value ? 'page' : undefined}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                range === item.value
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>

      <div className="grid gap-5 p-5 lg:grid-cols-[190px_minmax(0,1fr)]">
        <div className="flex flex-col justify-center rounded-lg bg-[#edf7f1] p-4">
          <p className="text-xs font-semibold text-slate-600">Total interaksi</p>
          <p className="mt-1 text-3xl font-bold tracking-tight text-slate-950">{totals.all}</p>
          <p className={`mt-2 text-xs font-semibold ${changePercent >= 0 ? 'text-emerald-800' : 'text-rose-700'}`}>
            {changePercent >= 0 ? '+' : ''}{changePercent}% dari periode sebelumnya
          </p>
          <div className="mt-4 space-y-2">
            {SERIES.map((series) => (
              <p key={series.key} className="flex items-center justify-between gap-2 text-xs text-slate-600">
                <span className="inline-flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: series.color }} />
                  {series.label}
                </span>
                <strong className="text-slate-900">{totals[series.key]}</strong>
              </p>
            ))}
          </div>
        </div>

        <div className="min-w-0 overflow-x-auto">
          <svg viewBox="0 0 720 220" role="img" aria-label={`Grafik aktivitas pencari ${range === '365' ? 'per bulan' : range === '90' ? 'per minggu' : 'per hari'}`} className="h-56 min-w-140 w-full">
            <defs>
              <linearGradient id="view-fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#078b59" stopOpacity="0.20" />
                <stop offset="100%" stopColor="#078b59" stopOpacity="0.015" />
              </linearGradient>
            </defs>
            {gridValues.map((value, index) => {
              const y = 14 + (174 * index) / (gridValues.length - 1);
              return (
                <g key={`${value}-${index}`}>
                  <line x1="38" x2="708" y1={y} y2={y} stroke="#e7ece9" strokeWidth="1" />
                  <text x="28" y={y + 4} textAnchor="end" fontSize="10" fill="#718079">{Math.max(0, maxValue - value)}</text>
                </g>
              );
            })}

            {SERIES.map((series) => {
              const points = getPoints(data, series.key, maxValue);
              const line = points.map((point) => `${point.x},${point.y}`).join(' ');
              const baseline = 188;
              const area = `${points[0]?.x ?? 38},${baseline} ${line} ${points.at(-1)?.x ?? 708},${baseline}`;
              return (
                <g key={series.key}>
                  {series.key === 'views' && <polygon points={area} fill="url(#view-fill)" />}
                  <polyline points={line} fill="none" stroke={series.color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                  {points.map((point) => (
                    <circle key={`${series.key}-${point.label}`} cx={point.x} cy={point.y} r="3.5" fill={series.color} stroke="white" strokeWidth="1.5">
                      <title>{`${point.label}: ${point[series.key]} ${series.label.toLowerCase()}`}</title>
                    </circle>
                  ))}
                </g>
              );
            })}

            {data.map((item, index) => {
              const x = 38 + (data.length === 1 ? 335 : (index / (data.length - 1)) * 670);
              const showLabel = data.length <= 12 || index % Math.ceil(data.length / 8) === 0 || index === data.length - 1;
              return showLabel ? <text key={item.key} x={x} y="211" textAnchor="middle" fontSize="10" fill="#718079">{item.label}</text> : null;
            })}
          </svg>
        </div>
      </div>
    </section>
  );
}