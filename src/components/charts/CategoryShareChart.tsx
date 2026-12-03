import { useMemo, useState } from 'react'
import { PieChart as PieIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Cell, Pie, PieChart } from 'recharts'

import { PageEmptyState } from '@/components/PageEmptyState'
import { ChartTooltip } from '@/components/charts/ChartTooltip'
import { ChartViewport } from '@/components/charts/ChartViewport'
import type { CategoryBreakdownRow } from '@/api/types'
import {
  pieCategoryShares,
  toCategorySharePoints,
  type CategorySharePoint,
} from '@/lib/chart-data'
import { formatMoney } from '@/lib/money'
import { cn } from '@/lib/utils'

type CategoryShareChartProps = {
  rows: CategoryBreakdownRow[]
  currency: string
  emptyLabel: string
  title: string
  showLegend?: boolean
}

const MAX_DONUT_SLICES = 7
const OTHER_SLICE_ID = '__other__'
const OTHER_SLICE_COLOR = 'var(--muted-foreground)'

export function CategoryShareChart({
  rows,
  currency,
  emptyLabel,
  title,
  showLegend = true,
}: CategoryShareChartProps) {
  const { t } = useTranslation()
  const [activeId, setActiveId] = useState<string | null>(null)

  const points = useMemo(
    () => toCategorySharePoints(rows, currency),
    [rows, currency],
  )
  const pieRows = useMemo(() => pieCategoryShares(points), [points])

  const totalAmount = useMemo(() => {
    let sum = 0
    for (const row of pieRows) {
      if (row.value != null) {
        sum += row.value
      }
    }
    return sum
  }, [pieRows])

  const donutRows: CategorySharePoint[] = useMemo(() => {
    if (pieRows.length <= MAX_DONUT_SLICES + 1) {
      return pieRows
    }
    const top = pieRows.slice(0, MAX_DONUT_SLICES)
    const rest = pieRows.slice(MAX_DONUT_SLICES)
    const otherValue = rest.reduce((acc, item) => acc + (item.value ?? 0), 0)
    const otherShare =
      totalAmount > 0 ? ((otherValue / totalAmount) * 100).toFixed(1) : '0'
    const otherLabel = t('charts.otherCategories', { defaultValue: 'Other' })
    return [
      ...top,
      {
        id: OTHER_SLICE_ID,
        name: otherLabel,
        color: OTHER_SLICE_COLOR,
        value: otherValue,
        amount: String(Math.round(otherValue)),
        sharePercent: otherShare,
        currency,
        label: otherLabel,
        amounts: {
          amount: String(Math.round(otherValue)),
          share: otherShare,
        },
      },
    ]
  }, [pieRows, totalAmount, currency, t])

  const activePoint = useMemo(() => {
    if (!activeId) {
      return null
    }
    return (
      points.find((row) => row.id === activeId) ??
      donutRows.find((row) => row.id === activeId) ??
      null
    )
  }, [activeId, points, donutRows])

  if (pieRows.length === 0) {
    return <PageEmptyState icon={PieIcon} message={emptyLabel} />
  }

  return (
    <figure className="min-w-0" data-chart="category-share">
      <figcaption className="sr-only">{title}</figcaption>
      <div className="relative min-w-0">
        <ChartViewport heightClassName="h-64 min-h-[16rem]">
          <PieChart accessibilityLayer>
            <Pie
              data={donutRows}
              dataKey="value"
              nameKey="name"
              innerRadius="60%"
              outerRadius="86%"
              paddingAngle={2}
              cornerRadius={4}
              stroke="var(--card)"
              strokeWidth={2}
              isAnimationActive={false}
              onMouseEnter={(_, index) => {
                const slice = donutRows[index]
                if (slice) {
                  setActiveId(slice.id)
                }
              }}
              onMouseLeave={() => setActiveId(null)}
            >
              {donutRows.map((row) => {
                const dimmed =
                  activeId != null &&
                  row.id !== activeId &&
                  !(
                    row.id === OTHER_SLICE_ID &&
                    !donutRows.some((slice) => slice.id === activeId)
                  )
                return (
                  <Cell
                    key={row.id}
                    fill={row.color}
                    fillOpacity={dimmed ? 0.35 : 1}
                    style={{ transition: 'fill-opacity 150ms ease' }}
                  />
                )
              })}
            </Pie>
            <ChartTooltip allowEscapeViewBox={{ x: false, y: false }} />
          </PieChart>
        </ChartViewport>
        <div
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
          aria-hidden="true"
        >
          {activePoint ? (
            <>
              <span className="max-w-[9rem] truncate text-xs font-medium text-muted-foreground">
                {activePoint.name}
              </span>
              <span className="mt-0.5 text-base font-semibold tracking-tight tabular-nums">
                {formatMoney(activePoint.amount, currency)}
              </span>
              {activePoint.sharePercent ? (
                <span className="text-xs text-muted-foreground tabular-nums">
                  {activePoint.sharePercent}%
                </span>
              ) : null}
            </>
          ) : (
            <>
              <span className="text-xs text-muted-foreground">
                {t('charts.total', { defaultValue: 'Total' })}
              </span>
              <span className="mt-0.5 text-base font-semibold tracking-tight tabular-nums">
                {formatMoney(String(Math.round(totalAmount)), currency)}
              </span>
            </>
          )}
        </div>
      </div>

      {showLegend ? (
        <ul className="mt-4 grid gap-2 text-sm">
          {points.map((row) => {
            const shareNum = Math.min(
              100,
              Math.max(0, Number(row.sharePercent) || 0),
            )
            const isHighlighted = activeId === row.id
            return (
              <li
                key={row.id}
                onMouseEnter={() => setActiveId(row.id)}
                onMouseLeave={() => setActiveId(null)}
                className={cn(
                  'grid gap-1.5 rounded-lg border border-transparent px-2.5 py-2 transition-colors',
                  isHighlighted
                    ? 'border-border/80 bg-muted/50'
                    : 'hover:bg-muted/30',
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: row.color }}
                      aria-hidden
                    />
                    <span className="min-w-0 truncate font-medium">
                      {row.name}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-baseline gap-2 tabular-nums">
                    <span className="font-medium">
                      {formatMoney(row.amount, currency)}
                    </span>
                    {row.sharePercent ? (
                      <span className="w-12 text-right text-xs text-muted-foreground">
                        {row.sharePercent}%
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full transition-all duration-200"
                    style={{
                      width: `${shareNum}%`,
                      backgroundColor: row.color,
                    }}
                  />
                </div>
              </li>
            )
          })}
        </ul>
      ) : null}
    </figure>
  )
}
