import { useId, useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import useThemeMode from '../../hooks/useThemeMode'

const ACE_SUBJECT_COLORS = {
  Biology: '#18D6A3',
  Chemistry: '#A78BFA',
  Physics: '#3285FF',
  English: '#FFC857',
  'Logical Reasoning': '#38BDF8',
  FLPs: '#FF5C7A',
  'Past Papers': '#2DD4BF',
  Overall: '#18D6A3',
}

const ACE_SERIES_PALETTE = [
  '#18D6A3',
  '#3285FF',
  '#A78BFA',
  '#FFC857',
  '#FF5C7A',
  '#38BDF8',
]

function getAceSubjectColor(name, fallbackIndex = 0) {
  return ACE_SUBJECT_COLORS[name] || ACE_SERIES_PALETTE[fallbackIndex % ACE_SERIES_PALETTE.length]
}

export function AceChartTooltip({ active, label, payload, suffix = '%', labelOverride }) {
  if (!active || !payload?.length) return null

  const row = payload[0]?.payload || {}
  const title = labelOverride || row.attemptDate || label || row.label || 'Metric'
  const subtitle = row.label && row.label !== title ? row.label : null

  const validEntries = payload.filter(
    (entry) => entry.value !== null && entry.value !== undefined && Number.isFinite(Number(entry.value)),
  )
  if (!validEntries.length) return null

  return (
    <div className="ace-chart-tooltip">
      <div className="ace-chart-tooltip-title">{title}</div>
      {subtitle ? <div className="ace-chart-tooltip-sub">{subtitle}</div> : null}
      {validEntries.map((entry) => (
        <div className="ace-chart-tooltip-row" key={`${entry.dataKey}-${entry.name}`}>
          <span className="ace-chart-tooltip-name">
            <span
              className="ace-chart-tooltip-dot"
              style={{ background: entry.color || entry.stroke || entry.fill || '#18D6A3' }}
            />
            <span>{entry.name || entry.dataKey}</span>
          </span>
          <strong>
            {Math.round(Number(entry.value) || 0)}
            {suffix}
          </strong>
        </div>
      ))}
    </div>
  )
}

export function AceSubjectTrendChart({
  data = [],
  subjects = ['Biology', 'Chemistry', 'Physics', 'English'],
  overallAccuracy = 0,
  height = 280,
}) {
  const uid = useId().replace(/:/g, '')
  const chartTheme = useThemeMode()
  const [hiddenSeries, setHiddenSeries] = useState({})

  const activeSubjects = useMemo(() => {
    const visible = subjects.filter((name) => !hiddenSeries[name])
    return visible.length ? visible : subjects
  }, [subjects, hiddenSeries])

  const toggleSeries = (name) => {
    setHiddenSeries((prev) => {
      const next = { ...prev, [name]: !prev[name] }
      const remaining = subjects.filter((s) => !next[s])
      if (!remaining.length) return prev
      return next
    })
  }

  const latestValues = useMemo(() => {
    const map = {}
    subjects.forEach((name) => {
      const match = [...data].reverse().find((pt) => pt[name] !== null && pt[name] !== undefined && Number.isFinite(Number(pt[name])))
      map[name] = match ? Math.round(Number(match[name])) : null
    })
    return map
  }, [data, subjects])

  const gridStroke = chartTheme.isDark ? 'rgba(138, 174, 224, 0.12)' : 'rgba(15, 23, 42, 0.08)'
  const axisFill = chartTheme.isDark ? '#8B9FC2' : '#475569'

  return (
    <div className="ace-chart-shell">
      <div className="ace-chart-legend" role="group" aria-label="Toggle subject trend series">
        {subjects.map((name, idx) => {
          const color = getAceSubjectColor(name, idx)
          const isMuted = Boolean(hiddenSeries[name])
          const latest = latestValues[name]
          return (
            <button
              key={name}
              type="button"
              className={`ace-chart-legend-pill ${isMuted ? 'is-muted' : ''}`}
              onClick={() => toggleSeries(name)}
              aria-pressed={!isMuted}
            >
              <span className="ace-chart-legend-dot" style={{ background: color, color }} />
              <span>{name}</span>
              {latest !== null ? <span className="ace-chart-legend-val">{latest}%</span> : null}
            </button>
          )
        })}
      </div>

      <div className="ace-chart-canvas" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 12, right: 12, left: -16, bottom: 2 }}>
            <defs>
              {subjects.map((name, idx) => {
                const color = getAceSubjectColor(name, idx)
                return (
                  <linearGradient key={name} id={`ace-subj-${uid}-${idx}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={0.2} />
                    <stop offset="100%" stopColor={color} stopOpacity={0.0} />
                  </linearGradient>
                )
              })}
            </defs>
            <CartesianGrid strokeDasharray="4 5" vertical={false} stroke={gridStroke} />
            <XAxis
              dataKey="attemptLabel"
              axisLine={false}
              tickLine={false}
              tick={{ fill: axisFill, fontSize: 11.5 }}
              minTickGap={18}
            />
            <YAxis
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              tickFormatter={(v) => `${v}%`}
              axisLine={false}
              tickLine={false}
              tick={{ fill: axisFill, fontSize: 11.5 }}
            />
            <Tooltip content={<AceChartTooltip suffix="%" />} />
            {overallAccuracy > 0 ? (
              <ReferenceLine
                y={overallAccuracy}
                stroke="rgba(255, 200, 87, 0.55)"
                strokeDasharray="5 5"
                label={{
                  value: `Avg ${overallAccuracy}%`,
                  position: 'insideTopRight',
                  fill: '#FFC857',
                  fontSize: 11,
                  fontWeight: 700,
                }}
              />
            ) : null}
            {activeSubjects.map((name) => {
              const idx = subjects.indexOf(name)
              const color = getAceSubjectColor(name, idx)
              return (
                <Area
                  key={name}
                  type="monotone"
                  dataKey={name}
                  name={name}
                  stroke={color}
                  strokeWidth={2.5}
                  fill={`url(#ace-subj-${uid}-${idx})`}
                  connectNulls
                  dot={{ r: 3, fill: color, strokeWidth: 0 }}
                  activeDot={{ r: 5.5, fill: color, stroke: '#041024', strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              )
            })}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export function AceOverallTrendChart({ data = [], overallAccuracy = 0, height = 280 }) {
  const uid = useId().replace(/:/g, '')
  const chartTheme = useThemeMode()
  const gridStroke = chartTheme.isDark ? 'rgba(138, 174, 224, 0.12)' : 'rgba(15, 23, 42, 0.08)'
  const axisFill = chartTheme.isDark ? '#8B9FC2' : '#475569'

  return (
    <div className="ace-chart-shell">
      <div className="ace-chart-canvas" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 14, right: 12, left: -16, bottom: 2 }}>
            <defs>
              <linearGradient id={`ace-overall-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#18D6A3" stopOpacity={0.34} />
                <stop offset="100%" stopColor="#18D6A3" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="4 5" vertical={false} stroke={gridStroke} />
            <XAxis
              dataKey="attemptLabel"
              axisLine={false}
              tickLine={false}
              tick={{ fill: axisFill, fontSize: 11.5 }}
              minTickGap={18}
            />
            <YAxis
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              tickFormatter={(v) => `${v}%`}
              axisLine={false}
              tickLine={false}
              tick={{ fill: axisFill, fontSize: 11.5 }}
            />
            <Tooltip content={<AceChartTooltip suffix="%" />} />
            {overallAccuracy > 0 ? (
              <ReferenceLine
                y={overallAccuracy}
                stroke="rgba(255, 200, 87, 0.65)"
                strokeDasharray="5 5"
                label={{
                  value: `Overall ${overallAccuracy}%`,
                  position: 'insideTopRight',
                  fill: '#FFC857',
                  fontSize: 11,
                  fontWeight: 700,
                }}
              />
            ) : null}
            <Area
              type="monotone"
              dataKey="Overall"
              name="Combined Accuracy"
              stroke="#18D6A3"
              strokeWidth={3}
              fill={`url(#ace-overall-${uid})`}
              dot={{ r: 3.5, fill: '#18D6A3', strokeWidth: 0 }}
              activeDot={{ r: 6, fill: '#18D6A3', stroke: '#041024', strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export function AceBarDistributionChart({ data = [], height = 260 }) {
  const uid = useId().replace(/:/g, '')
  const chartTheme = useThemeMode()
  const gridStroke = chartTheme.isDark ? 'rgba(138, 174, 224, 0.12)' : 'rgba(15, 23, 42, 0.08)'
  const axisFill = chartTheme.isDark ? '#8B9FC2' : '#475569'

  return (
    <div className="ace-chart-shell">
      <div className="ace-chart-canvas" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 12, right: 10, left: -18, bottom: 2 }}>
            <defs>
              <linearGradient id={`ace-bar-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#18D6A3" stopOpacity={0.95} />
                <stop offset="100%" stopColor="#3285FF" stopOpacity={0.75} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="4 5" vertical={false} stroke={gridStroke} />
            <XAxis
              dataKey="band"
              axisLine={false}
              tickLine={false}
              tick={{ fill: axisFill, fontSize: 11.5 }}
            />
            <YAxis
              allowDecimals={false}
              axisLine={false}
              tickLine={false}
              tick={{ fill: axisFill, fontSize: 11.5 }}
            />
            <Tooltip
              cursor={{ fill: 'rgba(24, 214, 163, 0.08)' }}
              content={<AceChartTooltip suffix=" students" />}
            />
            <Bar
              dataKey="count"
              name="Attempts"
              fill={`url(#ace-bar-${uid})`}
              radius={[8, 8, 0, 0]}
              maxBarSize={48}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export function AceMultiSeriesLineChart({ data = [], lines = [], height = 280 }) {
  const uid = useId().replace(/:/g, '')
  const chartTheme = useThemeMode()
  const [hiddenLines, setHiddenLines] = useState({})

  const activeLines = useMemo(() => {
    const visible = lines.filter((name) => !hiddenLines[name])
    return visible.length ? visible : lines
  }, [lines, hiddenLines])

  const toggleLine = (name) => {
    setHiddenLines((prev) => {
      const next = { ...prev, [name]: !prev[name] }
      if (!lines.some((item) => !next[item])) return prev
      return next
    })
  }

  const gridStroke = chartTheme.isDark ? 'rgba(138, 174, 224, 0.12)' : 'rgba(15, 23, 42, 0.08)'
  const axisFill = chartTheme.isDark ? '#8B9FC2' : '#475569'

  return (
    <div className="ace-chart-shell">
      <div className="ace-chart-legend">
        {lines.map((name, idx) => {
          const color = ACE_SERIES_PALETTE[idx % ACE_SERIES_PALETTE.length]
          const isMuted = Boolean(hiddenLines[name])
          return (
            <button
              key={name}
              type="button"
              className={`ace-chart-legend-pill ${isMuted ? 'is-muted' : ''}`}
              onClick={() => toggleLine(name)}
            >
              <span className="ace-chart-legend-dot" style={{ background: color, color }} />
              <span>{name}</span>
            </button>
          )
        })}
      </div>

      <div className="ace-chart-canvas" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 12, right: 12, left: -16, bottom: 2 }}>
            <defs>
              {lines.map((name, idx) => {
                const color = ACE_SERIES_PALETTE[idx % ACE_SERIES_PALETTE.length]
                return (
                  <linearGradient key={name} id={`ace-ms-${uid}-${idx}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={0.16} />
                    <stop offset="100%" stopColor={color} stopOpacity={0} />
                  </linearGradient>
                )
              })}
            </defs>
            <CartesianGrid strokeDasharray="4 5" vertical={false} stroke={gridStroke} />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: axisFill, fontSize: 11.5 }}
              minTickGap={18}
            />
            <YAxis
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              tickFormatter={(v) => `${v}%`}
              axisLine={false}
              tickLine={false}
              tick={{ fill: axisFill, fontSize: 11.5 }}
            />
            <Tooltip content={<AceChartTooltip suffix="%" />} />
            {activeLines.map((name) => {
              const idx = lines.indexOf(name)
              const color = ACE_SERIES_PALETTE[idx % ACE_SERIES_PALETTE.length]
              return (
                <Area
                  key={name}
                  type="monotone"
                  dataKey={name}
                  name={name}
                  stroke={color}
                  strokeWidth={2.5}
                  fill={`url(#ace-ms-${uid}-${idx})`}
                  connectNulls
                  dot={{ r: 3, fill: color, strokeWidth: 0 }}
                  activeDot={{ r: 5.5, fill: color, stroke: '#041024', strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              )
            })}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export function AceSingleTrendChart({ data = [], height = 200 }) {
  const uid = useId().replace(/:/g, '')
  const chartTheme = useThemeMode()
  const gridStroke = chartTheme.isDark ? 'rgba(138, 174, 224, 0.12)' : 'rgba(15, 23, 42, 0.08)'
  const axisFill = chartTheme.isDark ? '#8B9FC2' : '#475569'

  return (
    <div className="ace-chart-canvas" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id={`ace-single-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#18D6A3" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#18D6A3" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="4 5" vertical={false} stroke={gridStroke} />
          <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: axisFill, fontSize: 11.5 }} />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 25, 50, 75, 100]}
            tickFormatter={(v) => `${v}%`}
            axisLine={false}
            tickLine={false}
            tick={{ fill: axisFill, fontSize: 11.5 }}
          />
          <Tooltip content={<AceChartTooltip suffix="%" />} />
          <Area
            type="monotone"
            dataKey="score"
            name="Score"
            stroke="#18D6A3"
            strokeWidth={2.5}
            fill={`url(#ace-single-${uid})`}
            dot={{ r: 3, fill: '#18D6A3', strokeWidth: 0 }}
            activeDot={{ r: 5.5, fill: '#18D6A3', stroke: '#041024', strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export function AceSubjectPieChart({ data = [], height = 250 }) {
  const total = data.reduce((sum, item) => sum + (Number(item.value) || 0), 0)

  return (
    <div className="ace-pie-layout">
      <div className="ace-chart-canvas" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={56}
              outerRadius={90}
              paddingAngle={4}
              stroke="none"
              isAnimationActive={false}
            >
              {data.map((entry, idx) => (
                <Cell key={entry.name} fill={entry.fill || getAceSubjectColor(entry.name, idx)} />
              ))}
            </Pie>
            <Tooltip content={<AceChartTooltip suffix=" MCQs" />} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="ace-pie-legend">
        {data.map((item, idx) => {
          const color = item.fill || getAceSubjectColor(item.name, idx)
          const pct = total > 0 ? Math.round(((Number(item.value) || 0) / total) * 100) : 0
          return (
            <div key={item.name} className="ace-pie-legend-row">
              <span className="ace-pie-legend-left">
                <span className="ace-chart-legend-dot" style={{ background: color, color }} />
                <span>{item.name}</span>
              </span>
              <span className="ace-pie-legend-right">
                {item.value} ({pct}%)
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
