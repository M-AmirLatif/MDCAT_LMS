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

function getSmartPercentScale(data = [], keys = [], referenceValue = 0) {
  let maxVal = Number.isFinite(Number(referenceValue)) ? Number(referenceValue) : 0
  data.forEach((row) => {
    keys.forEach((key) => {
      const raw = row?.[key]
      if (raw !== null && raw !== undefined && raw !== '') {
        const num = Number(raw)
        if (Number.isFinite(num) && num > maxVal) {
          maxVal = num
        }
      }
    })
  })

  if (maxVal <= 18) return { domain: [0, 20], ticks: [0, 5, 10, 15, 20] }
  if (maxVal <= 28) return { domain: [0, 30], ticks: [0, 10, 20, 30] }
  if (maxVal <= 48) return { domain: [0, 50], ticks: [0, 10, 25, 40, 50] }
  if (maxVal <= 72) return { domain: [0, 75], ticks: [0, 25, 50, 75] }
  return { domain: [0, 100], ticks: [0, 25, 50, 75, 100] }
}

function countSeriesPoints(data = [], key) {
  return data.reduce((count, row) => {
    const raw = row?.[key]
    return raw !== null && raw !== undefined && Number.isFinite(Number(raw)) ? count + 1 : count
  }, 0)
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
      <div className="ace-chart-tooltip-head">
        <span className="ace-chart-tooltip-title">{title}</span>
        {subtitle ? <span className="ace-chart-tooltip-sub">{subtitle}</span> : null}
      </div>
      <div className="ace-chart-tooltip-list">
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
    </div>
  )
}

const renderReferencePill = (text) => ({ viewBox }) => {
  if (!viewBox) return null
  const pillWidth = Math.max(54, text.length * 6.5 + 14)
  const pillHeight = 18
  const x = viewBox.x + viewBox.width - pillWidth - 4
  const y = viewBox.y - pillHeight / 2
  return (
    <g pointerEvents="none">
      <rect
        x={x}
        y={y}
        width={pillWidth}
        height={pillHeight}
        rx={9}
        fill="#fffbeb"
        stroke="#d97706"
        strokeWidth={1}
      />
      <text
        x={x + pillWidth / 2}
        y={y + pillHeight / 2 + 3.5}
        textAnchor="middle"
        fill="#92400e"
        fontSize={10.5}
        fontWeight={700}
      >
        {text}
      </text>
    </g>
  )
}

export function AceSubjectTrendChart({
  data = [],
  subjects = ['Biology', 'Chemistry', 'Physics', 'English'],
  overallAccuracy = 0,
  height = 260,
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

  const yScale = useMemo(
    () => getSmartPercentScale(data, activeSubjects, overallAccuracy),
    [data, activeSubjects, overallAccuracy],
  )

  const gridStroke = chartTheme.isDark ? 'rgba(138, 174, 224, 0.1)' : 'rgba(15, 23, 42, 0.08)'
  const axisFill = chartTheme.isDark ? '#8B9FC2' : '#475569'

  return (
    <div className="ace-chart-shell">
      <div className="ace-chart-legend" role="group" aria-label="Toggle subject trend series">
        {subjects.map((name, idx) => {
          const color = getAceSubjectColor(name, idx)
          const isMuted = Boolean(hiddenSeries[name])
          const latest = latestValues[name]
          const hasData = latest !== null
          return (
            <button
              key={name}
              type="button"
              className={`ace-chart-legend-pill ${isMuted ? 'is-muted' : ''} ${!hasData ? 'is-unavailable' : ''}`}
              onClick={() => toggleSeries(name)}
              aria-pressed={!isMuted}
            >
              <span className="ace-chart-legend-dot" style={{ background: color, color }} />
              <span>{name}</span>
              {hasData ? <span className="ace-chart-legend-val">{latest}%</span> : null}
            </button>
          )
        })}
      </div>

      <div className="ace-chart-canvas" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 2 }}>
            <defs>
              {subjects.map((name, idx) => {
                const color = getAceSubjectColor(name, idx)
                return (
                  <linearGradient key={name} id={`ace-subj-${uid}-${idx}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={0.14} />
                    <stop offset="100%" stopColor={color} stopOpacity={0.0} />
                  </linearGradient>
                )
              })}
            </defs>
            <CartesianGrid strokeDasharray="3 5" vertical={false} stroke={gridStroke} />
            <XAxis
              dataKey="attemptLabel"
              axisLine={false}
              tickLine={false}
              tick={{ fill: axisFill, fontSize: 11 }}
              minTickGap={22}
            />
            <YAxis
              domain={yScale.domain}
              ticks={yScale.ticks}
              width={42}
              tickFormatter={(v) => `${v}%`}
              axisLine={false}
              tickLine={false}
              tick={{ fill: axisFill, fontSize: 11 }}
            />
            <Tooltip
              allowEscapeViewBox={{ x: false, y: false }}
              cursor={{ stroke: 'rgba(138, 174, 224, 0.35)', strokeWidth: 1, strokeDasharray: '3 3' }}
              content={<AceChartTooltip suffix="%" />}
            />
            {overallAccuracy > 0 ? (
              <ReferenceLine
                y={overallAccuracy}
                stroke="rgba(217, 119, 6, 0.55)"
                strokeDasharray="4 4"
                label={renderReferencePill(`Avg ${overallAccuracy}%`)}
              />
            ) : null}
            {activeSubjects.map((name) => {
              const idx = subjects.indexOf(name)
              const color = getAceSubjectColor(name, idx)
              const pointCount = countSeriesPoints(data, name)
              return (
                <Area
                  key={name}
                  type="monotone"
                  dataKey={name}
                  name={name}
                  stroke={color}
                  strokeWidth={2.25}
                  fill={`url(#ace-subj-${uid}-${idx})`}
                  connectNulls={false}
                  dot={pointCount === 1 ? { r: 3.5, fill: color, strokeWidth: 0 } : false}
                  activeDot={{ r: 4.5, fill: color, stroke: '#041024', strokeWidth: 2 }}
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

export function AceOverallTrendChart({ data = [], overallAccuracy = 0, height = 260 }) {
  const uid = useId().replace(/:/g, '')
  const chartTheme = useThemeMode()
  const yScale = useMemo(
    () => getSmartPercentScale(data, ['Overall'], overallAccuracy),
    [data, overallAccuracy],
  )
  const pointCount = useMemo(() => countSeriesPoints(data, 'Overall'), [data])
  const gridStroke = chartTheme.isDark ? 'rgba(138, 174, 224, 0.1)' : 'rgba(15, 23, 42, 0.08)'
  const axisFill = chartTheme.isDark ? '#8B9FC2' : '#475569'
  const primaryColor = chartTheme.isDark ? '#18D6A3' : '#004B3A'

  return (
    <div className="ace-chart-shell">
      <div className="ace-chart-canvas" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 2 }}>
            <defs>
              <linearGradient id={`ace-overall-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={primaryColor} stopOpacity={0.26} />
                <stop offset="100%" stopColor={primaryColor} stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 5" vertical={false} stroke={gridStroke} />
            <XAxis
              dataKey="attemptLabel"
              axisLine={false}
              tickLine={false}
              tick={{ fill: axisFill, fontSize: 11 }}
              minTickGap={22}
            />
            <YAxis
              domain={yScale.domain}
              ticks={yScale.ticks}
              width={42}
              tickFormatter={(v) => `${v}%`}
              axisLine={false}
              tickLine={false}
              tick={{ fill: axisFill, fontSize: 11 }}
            />
            <Tooltip
              allowEscapeViewBox={{ x: false, y: false }}
              cursor={{ stroke: 'rgba(24, 214, 163, 0.4)', strokeWidth: 1, strokeDasharray: '3 3' }}
              content={<AceChartTooltip suffix="%" />}
            />
            {overallAccuracy > 0 ? (
              <ReferenceLine
                y={overallAccuracy}
                stroke="rgba(217, 119, 6, 0.55)"
                strokeDasharray="4 4"
                label={renderReferencePill(`Overall ${overallAccuracy}%`)}
              />
            ) : null}
            <Area
              type="monotone"
              dataKey="Overall"
              name="Combined Accuracy"
              stroke={primaryColor}
              strokeWidth={2.5}
              fill={`url(#ace-overall-${uid})`}
              connectNulls={false}
              dot={pointCount === 1 ? { r: 3.5, fill: primaryColor, strokeWidth: 0 } : false}
              activeDot={{ r: 5, fill: primaryColor, stroke: chartTheme.isDark ? '#041024' : '#ffffff', strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export function AceBarDistributionChart({ data = [], height = 250 }) {
  const uid = useId().replace(/:/g, '')
  const chartTheme = useThemeMode()
  const gridStroke = chartTheme.isDark ? 'rgba(138, 174, 224, 0.1)' : 'rgba(15, 23, 42, 0.08)'
  const axisFill = chartTheme.isDark ? '#8B9FC2' : '#475569'
  const barStart = chartTheme.isDark ? '#18D6A3' : '#004B3A'
  const barEnd = chartTheme.isDark ? '#3285FF' : '#FF5A36'

  return (
    <div className="ace-chart-shell">
      <div className="ace-chart-canvas" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 10, left: -14, bottom: 2 }}>
            <defs>
              <linearGradient id={`ace-bar-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={barStart} stopOpacity={0.95} />
                <stop offset="100%" stopColor={barEnd} stopOpacity={0.78} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 5" vertical={false} stroke={gridStroke} />
            <XAxis
              dataKey="band"
              axisLine={false}
              tickLine={false}
              tick={{ fill: axisFill, fontSize: 11 }}
            />
            <YAxis
              allowDecimals={false}
              width={36}
              axisLine={false}
              tickLine={false}
              tick={{ fill: axisFill, fontSize: 11 }}
            />
            <Tooltip
              allowEscapeViewBox={{ x: false, y: false }}
              cursor={{ fill: 'rgba(24, 214, 163, 0.08)' }}
              content={<AceChartTooltip suffix=" students" />}
            />
            <Bar
              dataKey="count"
              name="Attempts"
              fill={`url(#ace-bar-${uid})`}
              radius={[8, 8, 0, 0]}
              maxBarSize={44}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export function AceMultiSeriesLineChart({ data = [], lines = [], height = 265 }) {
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

  const yScale = useMemo(() => getSmartPercentScale(data, activeLines, 0), [data, activeLines])
  const gridStroke = chartTheme.isDark ? 'rgba(138, 174, 224, 0.1)' : 'rgba(15, 23, 42, 0.08)'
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
          <AreaChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 2 }}>
            <defs>
              {lines.map((name, idx) => {
                const color = ACE_SERIES_PALETTE[idx % ACE_SERIES_PALETTE.length]
                return (
                  <linearGradient key={name} id={`ace-ms-${uid}-${idx}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={0.14} />
                    <stop offset="100%" stopColor={color} stopOpacity={0} />
                  </linearGradient>
                )
              })}
            </defs>
            <CartesianGrid strokeDasharray="3 5" vertical={false} stroke={gridStroke} />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: axisFill, fontSize: 11 }}
              minTickGap={22}
            />
            <YAxis
              domain={yScale.domain}
              ticks={yScale.ticks}
              width={42}
              tickFormatter={(v) => `${v}%`}
              axisLine={false}
              tickLine={false}
              tick={{ fill: axisFill, fontSize: 11 }}
            />
            <Tooltip
              allowEscapeViewBox={{ x: false, y: false }}
              cursor={{ stroke: 'rgba(138, 174, 224, 0.35)', strokeWidth: 1, strokeDasharray: '3 3' }}
              content={<AceChartTooltip suffix="%" />}
            />
            {activeLines.map((name) => {
              const idx = lines.indexOf(name)
              const color = ACE_SERIES_PALETTE[idx % ACE_SERIES_PALETTE.length]
              const pointCount = countSeriesPoints(data, name)
              return (
                <Area
                  key={name}
                  type="monotone"
                  dataKey={name}
                  name={name}
                  stroke={color}
                  strokeWidth={2.25}
                  fill={`url(#ace-ms-${uid}-${idx})`}
                  connectNulls={false}
                  dot={pointCount === 1 ? { r: 3.5, fill: color, strokeWidth: 0 } : false}
                  activeDot={{ r: 4.5, fill: color, stroke: '#041024', strokeWidth: 2 }}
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

export function AceSingleTrendChart({ data = [], height = 190 }) {
  const uid = useId().replace(/:/g, '')
  const chartTheme = useThemeMode()
  const yScale = useMemo(() => getSmartPercentScale(data, ['score'], 0), [data])
  const pointCount = useMemo(() => countSeriesPoints(data, 'score'), [data])
  const gridStroke = chartTheme.isDark ? 'rgba(138, 174, 224, 0.1)' : 'rgba(15, 23, 42, 0.08)'
  const axisFill = chartTheme.isDark ? '#8B9FC2' : '#475569'
  const singleColor = chartTheme.isDark ? '#18D6A3' : '#004B3A'

  return (
    <div className="ace-chart-canvas" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id={`ace-single-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={singleColor} stopOpacity={0.26} />
              <stop offset="100%" stopColor={singleColor} stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 5" vertical={false} stroke={gridStroke} />
          <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: axisFill, fontSize: 11 }} />
          <YAxis
            domain={yScale.domain}
            ticks={yScale.ticks}
            width={42}
            tickFormatter={(v) => `${v}%`}
            axisLine={false}
            tickLine={false}
            tick={{ fill: axisFill, fontSize: 11 }}
          />
          <Tooltip
            allowEscapeViewBox={{ x: false, y: false }}
            content={<AceChartTooltip suffix="%" />}
          />
          <Area
            type="monotone"
            dataKey="score"
            name="Score"
            stroke={singleColor}
            strokeWidth={2.25}
            fill={`url(#ace-single-${uid})`}
            connectNulls={false}
            dot={pointCount === 1 ? { r: 3.5, fill: singleColor, strokeWidth: 0 } : false}
            activeDot={{ r: 4.5, fill: singleColor, stroke: chartTheme.isDark ? '#041024' : '#ffffff', strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export function AceSubjectPieChart({ data = [], height = 240 }) {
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
              outerRadius={88}
              paddingAngle={4}
              stroke="none"
              isAnimationActive={false}
            >
              {data.map((entry, idx) => (
                <Cell key={entry.name} fill={entry.fill || getAceSubjectColor(entry.name, idx)} />
              ))}
            </Pie>
            <Tooltip
              allowEscapeViewBox={{ x: false, y: false }}
              content={<AceChartTooltip suffix=" MCQs" />}
            />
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
