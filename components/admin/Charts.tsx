// Grafik dashboard dalam SVG murni (tanpa pustaka grafik), meniru gaya grafik LMS PPLG.

export type GaugeItem = { label: string; value: number; color: string };

/** Lingkaran bertingkat (radial bar) dari -135° sampai 135°, satu cincin per kategori. */
export function RadialGauge({ items, centerLabel }: { items: GaugeItem[]; centerLabel: string }) {
  const total = items.reduce((a, b) => a + b.value, 0) || 1;
  const size = 240;
  const c = size / 2;
  const stroke = 13;
  const gap = 6;
  const arc = (r: number, frac: number) => {
    const start = (-135 * Math.PI) / 180;
    const end = start + (270 * Math.PI * Math.min(1, Math.max(frac, 0))) / 180;
    const p = (a: number) => [c + r * Math.sin(a), c - r * Math.cos(a)];
    const [x1, y1] = p(start);
    const [x2, y2] = p(end);
    return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${r} ${r} 0 ${end - start > Math.PI ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  };
  const first = items[0];
  const pct = (n: number) => Math.round((n / total) * 100);
  return (
    <div className="gauge">
      <svg viewBox={`0 0 ${size} ${size - 30}`} role="img" aria-label={items.map((i) => `${i.label} ${i.value}`).join(', ')}>
        {items.map((it, i) => {
          const r = c - stroke / 2 - 4 - i * (stroke + gap);
          return (
            <g key={it.label}>
              <path d={arc(r, 1)} className="gauge-track" strokeWidth={stroke} />
              {it.value > 0 && <path d={arc(r, it.value / total)} stroke={it.color} strokeWidth={stroke} className="gauge-bar" />}
            </g>
          );
        })}
        <text x={c} y={c - 4} className="gauge-pct">{pct(first.value)}%</text>
        <text x={c} y={c + 16} className="gauge-cap">{centerLabel}</text>
      </svg>
      <ul className="gauge-legend">
        {items.map((it) => (
          <li key={it.label}>
            <span><i style={{ background: it.color }} />{it.label} ({pct(it.value)}%)</span>
            <b>{it.value.toLocaleString('id-ID')}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Grafik area halus dengan titik di setiap bulan. */
export function AreaChart({ points }: { points: { label: string; value: number }[] }) {
  const W = 720;
  const H = 240;
  const pad = { l: 40, r: 30, t: 18, b: 38 };
  const max = Math.max(4, ...points.map((p) => p.value));
  const step = Math.ceil(max / 4);
  const top = step * 4;
  const x = (i: number) => pad.l + (i * (W - pad.l - pad.r)) / Math.max(1, points.length - 1);
  const y = (v: number) => pad.t + (1 - v / top) * (H - pad.t - pad.b);
  const xy = points.map((p, i) => [x(i), y(p.value)] as const);
  // Kurva halus (Catmull-Rom ke Bezier).
  let line = `M${xy[0][0]} ${xy[0][1]}`;
  for (let i = 0; i < xy.length - 1; i += 1) {
    const [p0, p1, p2, p3] = [xy[i - 1] ?? xy[i], xy[i], xy[i + 1], xy[i + 2] ?? xy[i + 1]];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    line += ` C${c1[0].toFixed(1)} ${Math.min(y(0), c1[1]).toFixed(1)} ${c2[0].toFixed(1)} ${Math.min(y(0), c2[1]).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  const area = `${line} L${xy.at(-1)![0]} ${y(0)} L${xy[0][0]} ${y(0)}Z`;
  return (
    <svg className="area" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={points.map((p) => `${p.label} ${p.value}`).join(', ')}>
      <defs>
        <linearGradient id="area-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#03AA12" stopOpacity=".32" />
          <stop offset="1" stopColor="#03AA12" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 1, 2, 3, 4].map((k) => (
        <g key={k}>
          <line x1={pad.l} x2={W - pad.r} y1={y(k * step)} y2={y(k * step)} className="area-grid" />
          <text x={pad.l - 10} y={y(k * step) + 4} className="area-axis" textAnchor="end">{k * step}</text>
        </g>
      ))}
      <path d={area} fill="url(#area-fill)" />
      <path d={line} className="area-line" />
      {points.map((p, i) => (
        <g key={p.label}>
          <title>{`${p.label}: ${p.value} berita`}</title>
          <circle cx={xy[i][0]} cy={xy[i][1]} r={i === points.length - 1 ? 6 : 4.5} className={`area-dot${i === points.length - 1 ? ' now' : ''}`} />
          <text x={xy[i][0]} y={H - 10} className={`area-axis${i === points.length - 1 ? ' now' : ''}`} textAnchor="middle">{p.label}</text>
        </g>
      ))}
    </svg>
  );
}
