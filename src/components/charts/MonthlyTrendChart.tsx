import { useId } from 'react'
import { BarChart3 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  XAxis,
  YAxis,
} from 'recharts'

import { PageEmptyState } from '@/components/PageEmptyState'
import { ChartTooltip } from '@/components/charts/ChartTooltip'
import { ChartViewport } from '@/components/charts/ChartViewport'
import { CHART_SERIES } from '@/components/charts/chart-theme'
import type { MonthTrendPoint } from '@/api/types'
import {
  hasPlottableValues,
  monthAxisLabel,
  toMonthlyTrendPoints,
} from '@/lib/chart-data'
import { formatMoney } from '@/lib/money'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

type MonthlyTrendChartProps = {
  points: MonthTrendPoint[]
  currency: string
}

function compactAmountLabel(value: unknown): string {
  const numeric = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(numeric)) {
    return ''
  }
  const abs = Math.abs(numeric)
  if (abs >= 1_000_000) {
    const scaled = numeric / 1_000_000
    return `${Number.isInteger(scaled) ? scaled : scaled.toFixed(1)}M`
  }
  if (abs >= 1_000) {
    const scaled = numeric / 1_000
    return `${Number.isInteger(scaled) ? scaled : scaled.toFixed(1)}K`
  }
  return String(Math.round(numeric))
}

export function MonthlyTrendChart({
  points,
  currency,
}: MonthlyTrendChartProps) {
  const { t, i18n } = useTranslation()
  const gradientPrefix = useId().replace(/:/g, '')
  const barGradientId = `${gradientPrefix}-expense-bar`
  const currentBarGradientId = `${gradientPrefix}-current-bar`

  const data = toMonthlyTrendPoints(points, currency)
  const locale = i18n.resolvedLanguage ?? i18n.language
  const includeYear = new Set(data.map((point) => point.month.slice(0, 4))).size > 1
  const chartData = data.map((point) => ({
    ...point,
    axisLabel: monthAxisLabel(point.month, locale, includeYear),
  }))
  const hasValues = hasPlottableValues(data.map((point) => point.value))

  if (points.length === 0) {
    return (
      <PageEmptyState
        icon={BarChart3}
        message={t('reports.monthlyTrendEmpty')}
      />
    )
  }

  return (
    <figure className="min-w-0" data-chart="monthly-trend">
      <figcaption className="sr-only">{t('reports.monthlyTrend')}</figcaption>
      {hasValues ? (
        <ChartViewport heightClassName="h-72 min-h-[18rem]">
          <BarChart
            data={chartData}
            accessibilityLayer
            margin={{ top: 24, right: 12, left: 4, bottom: 8 }}
            barCategoryGap="24%"
          >
            <defs>
              <linearGradient id={barGradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={CHART_SERIES.expense} stopOpacity={0.95} />
                <stop offset="100%" stopColor={CHART_SERIES.expense} stopOpacity={0.45} />
              </linearGradient>
              <linearGradient id={currentBarGradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={CHART_SERIES.current} stopOpacity={0.95} />
                <stop offset="100%" stopColor={CHART_SERIES.current} stopOpacity={0.45} />
              </linearGradient>
            </defs>
            <CartesianGrid
              vertical={false}
              stroke={CHART_SERIES.grid}
              strokeDasharray="3 3"
              strokeOpacity={0.7}
            />
            <XAxis
              dataKey="axisLabel"
              tick={{ fill: CHART_SERIES.tick, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              tickMargin={8}
              interval={0}
            />
            <YAxis
              tickFormatter={compactAmountLabel}
              tick={{ fill: CHART_SERIES.tick, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              width={52}
            />
            <ChartTooltip cursor={{ fill: 'var(--muted)', fillOpacity: 0.45 }} />
            <Bar
              dataKey="value"
              name={t('charts.series.expense')}
              fill={`url(#${barGradientId})`}
              isAnimationActive={false}
              radius={[8, 8, 0, 0]}
              maxBarSize={52}
            >
              {chartData.map((entry) => (
                <Cell
                  key={entry.month}
                  fill={
                    entry.isPartial
                      ? `url(#${currentBarGradientId})`
                      : `url(#${barGradientId})`
                  }
                />
              ))}
              <LabelList
                dataKey="value"
                position="top"
                offset={8}
                formatter={(value: unknown) =>
                  value == null ? '' : compactAmountLabel(value)
                }
                style={{
                  fill: CHART_SERIES.tick,
                  fontSize: 11,
                  fontWeight: 500,
                }}
              />
            </Bar>
          </BarChart>
        </ChartViewport>
      ) : (
        <p className="text-sm text-muted-foreground">
          {t('reports.monthlyTrendEmpty')}
        </p>
      )}
      <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
        {data.map((point) => (
          <li
            key={point.month}
            className={cn(
              'flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-muted/20 px-3 py-2',
              point.isPartial && 'border-primary/30 bg-muted/40',
            )}
          >
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <span
                className="size-2 shrink-0 rounded-full"
                style={{
                  backgroundColor: point.isPartial
                    ? CHART_SERIES.current
                    : CHART_SERIES.expense,
                }}
                aria-hidden
              />
              <span className="font-medium tabular-nums">{point.month}</span>
              {point.isPartial ? (
                <Badge variant="outline" className="text-[11px]">
                  {t('reports.partialMonth')}
                </Badge>
              ) : null}
              {point.coverage !== 'COMPLETE' ? (
                <Badge variant="outline" className="text-[11px]">
                  {t(`reports.monthCoverage.${point.coverage}`, {
                    defaultValue: point.coverage,
                  })}
                </Badge>
              ) : null}
            </div>
            <span className="shrink-0 font-medium tabular-nums text-foreground">
              {point.amounts.expense == null
                ? t('reports.notAvailable')
                : formatMoney(point.amounts.expense, currency)}
            </span>
          </li>
        ))}
      </ul>
    </figure>
  )
}
