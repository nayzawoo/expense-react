import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  CalendarDays,
  Clock,
  Receipt,
  Users,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { fetchDashboard } from '@/api/dashboard'
import { isApiError } from '@/api/errors'
import type { DashboardActivity, DashboardSnapshot } from '@/api/types'
import { useAuth } from '@/auth/useAuth'
import { CategoryShareChart } from '@/components/charts/CategoryShareChart'
import { MoneyBarChart } from '@/components/charts/MoneyBarChart'
import { SpendingPaceChart } from '@/components/charts/SpendingPaceChart'
import { CreateExpenseDialog } from '@/components/expenses/CreateExpenseDialog'
import { PageEmptyState } from '@/components/PageEmptyState'
import { PageErrorAlert } from '@/components/PageErrorAlert'
import { PageLoading } from '@/components/PageLoading'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { toBeneficiaryBarPoints } from '@/lib/chart-data'
import { formatMoney } from '@/lib/money'
import { cn } from '@/lib/utils'

function todayExpenseAmount(dashboard: DashboardSnapshot | null): string | undefined {
  if (!dashboard) {
    return undefined
  }
  const day = Number(dashboard.asOf.slice(8, 10))
  if (Number.isFinite(day)) {
    const match = dashboard.spendingPace.find((point) => point.day === day)
    if (match?.expense != null && match.expense !== '') {
      return match.expense
    }
  }
  return '0'
}

function activityLabel(
  activity: DashboardActivity,
  t: (key: string, options?: Record<string, string>) => string,
): string {
  if (activity.kind === 'TRANSFER') {
    const from = activity.sourceAccount?.name ?? '—'
    const to = activity.destinationAccount?.name ?? '—'
    return t('dashboard.activity.transferBetween', { from, to })
  }
  if (activity.account?.name) {
    return activity.account.name
  }
  if (activity.note?.trim()) {
    return activity.note.trim()
  }
  return t(`dashboard.activity.kinds.${activity.kind}`, {
    defaultValue: activity.kind,
  })
}

export function DashboardPage() {
  const { t } = useTranslation()
  const { user, household } = useAuth()
  const [dashboard, setDashboard] = useState<DashboardSnapshot | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const loadGeneration = useRef(0)

  const load = useCallback(async () => {
    if (!household) {
      setDashboard(null)
      setLoading(false)
      setError(t('dashboard.loadError'))
      return
    }

    const requestId = ++loadGeneration.current
    setLoading(true)
    setError(null)
    try {
      const snapshot = await fetchDashboard(household.id)
      if (requestId !== loadGeneration.current) {
        return
      }
      setDashboard(snapshot)
    } catch (err) {
      if (requestId !== loadGeneration.current) {
        return
      }
      setDashboard(null)
      if (err instanceof TypeError) {
        setError(t('common.offlineOrApi'))
      } else if (isApiError(err)) {
        setError(t('dashboard.loadError'))
      } else {
        setError(t('dashboard.loadError'))
      }
    } finally {
      if (requestId === loadGeneration.current) {
        setLoading(false)
      }
    }
  }, [household, t])

  useEffect(() => {
    void load()
  }, [load])

  const currency = dashboard?.currency ?? household?.currency ?? ''
  const todayExpense = todayExpenseAmount(dashboard)
  const hasBeneficiarySpending =
    loading || (dashboard != null && dashboard.beneficiarySpending.length > 0)

  return (
    <section className="grid min-w-0 gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            {t('dashboard.title')}
          </h1>
          <p className="text-sm text-muted-foreground">
            {user
              ? t('dashboard.greeting', { name: user.displayName })
              : t('dashboard.subtitle')}
          </p>
          {dashboard ? (
            <p className="text-xs text-muted-foreground">
              {t('dashboard.periodRange', {
                from: dashboard.period.from,
                to: dashboard.period.to,
              })}
              {' · '}
              {t('dashboard.asOf', { date: dashboard.asOf })}
            </p>
          ) : null}
        </div>
        <CreateExpenseDialog onCreated={load} />
      </div>

      {error ? (
        <PageErrorAlert
          title={t('dashboard.title')}
          message={error}
          onRetry={() => void load()}
        />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryMetric
          loading={loading}
          label={t('dashboard.expenseThisMonth')}
          tone="expense"
          value={
            dashboard
              ? formatMoney(dashboard.overview.expense, currency)
              : undefined
          }
          hint={
            dashboard?.overview.elapsedDayAverage
              ? t('dashboard.elapsedAverage', {
                  amount: formatMoney(
                    dashboard.overview.elapsedDayAverage,
                    currency,
                  ),
                })
              : undefined
          }
          icon={<ArrowDownRight className="size-4" aria-hidden />}
        />
        <SummaryMetric
          loading={loading}
          label={t('dashboard.expensePreviousMonth')}
          tone="previous"
          value={
            dashboard
              ? dashboard.overview.previousSamePeriodExpense != null
                ? formatMoney(
                    dashboard.overview.previousSamePeriodExpense,
                    currency,
                  )
                : t('dashboard.notAvailable')
              : undefined
          }
          hint={
            dashboard
              ? t('dashboard.periodRange', {
                  from: dashboard.comparisonPeriod.from,
                  to: dashboard.comparisonPeriod.to,
                })
              : undefined
          }
          icon={<CalendarDays className="size-4" aria-hidden />}
        />
        <SummaryMetric
          loading={loading}
          label={t('dashboard.expenseToday')}
          tone="today"
          value={
            todayExpense !== undefined
              ? formatMoney(todayExpense, currency)
              : undefined
          }
          hint={dashboard ? dashboard.asOf : undefined}
          icon={<Clock className="size-4" aria-hidden />}
        />
      </div>

      <Card className="min-w-0 overflow-visible">
        <CardHeader>
          <CardTitle>{t('dashboard.spendingPace')}</CardTitle>
          <CardDescription>{t('dashboard.spendingPaceHint')}</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <PageLoading />
          ) : dashboard ? (
            <SpendingPaceChart
              points={dashboard.spendingPace}
              comparisonComplete={dashboard.comparisonPeriod.coverage.complete}
              currency={currency}
            />
          ) : null}
        </CardContent>
      </Card>

      <div
        className={cn(
          'grid min-w-0 gap-4',
          hasBeneficiarySpending && 'lg:grid-cols-2',
        )}
      >
        <Card className="min-w-0 overflow-visible">
          <CardHeader>
            <CardTitle>{t('dashboard.categoryBreakdown')}</CardTitle>
            <CardDescription>
              {t('dashboard.categoryBreakdownHint')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <PageLoading />
            ) : dashboard ? (
              <CategoryShareChart
                rows={dashboard.categoryBreakdown}
                currency={currency}
                title={t('dashboard.categoryBreakdown')}
                emptyLabel={t('dashboard.categoryBreakdownEmpty')}
              />
            ) : null}
          </CardContent>
        </Card>

        {loading ? (
          <Card className="min-w-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="size-4" aria-hidden />
                {t('dashboard.beneficiarySpending')}
              </CardTitle>
              <CardDescription>
                {t('dashboard.beneficiarySpendingHint')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PageLoading />
            </CardContent>
          </Card>
        ) : dashboard && dashboard.beneficiarySpending.length > 0 ? (
          <Card className="min-w-0 overflow-visible">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="size-4" aria-hidden />
                {t('dashboard.beneficiarySpending')}
              </CardTitle>
              <CardDescription>
                {t('dashboard.beneficiarySpendingHint')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <MoneyBarChart
                items={toBeneficiaryBarPoints(
                  dashboard.beneficiarySpending,
                  currency,
                )}
                currency={currency}
                title={t('dashboard.beneficiarySpending')}
                emptyLabel={t('dashboard.beneficiarySpendingEmpty')}
                chartName="beneficiary-spending"
              />
            </CardContent>
          </Card>
        ) : null}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Receipt className="size-4" aria-hidden />
            {t('dashboard.recentActivity')}
          </CardTitle>
          <CardDescription>{t('dashboard.recentActivityHint')}</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <PageLoading />
          ) : dashboard && dashboard.recentActivity.length > 0 ? (
            <ul className="grid gap-3">
              {dashboard.recentActivity.map((activity) => (
                <li
                  key={activity.id}
                  className="flex items-start justify-between gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <ActivityKindBadge kind={activity.kind} />
                      <span className="truncate text-sm font-medium">
                        {activityLabel(activity, t)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {activity.effectiveDate}
                      {activity.note?.trim() && activity.kind !== 'TRANSFER'
                        ? ` · ${activity.note.trim()}`
                        : null}
                    </p>
                  </div>
                  <div
                    className={cn(
                      'shrink-0 text-sm font-medium',
                      activity.kind === 'EXPENSE' && 'text-destructive',
                      activity.kind === 'INCOME' &&
                        'text-emerald-700 dark:text-emerald-400',
                    )}
                  >
                    {formatMoney(activity.amount, activity.currency || currency)}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <PageEmptyState
              icon={Receipt}
              message={t('dashboard.activityEmpty')}
            />
          )}
        </CardContent>
      </Card>
    </section>
  )
}

function SummaryMetric({
  loading,
  label,
  value,
  hint,
  icon,
  tone = 'expense',
}: {
  loading: boolean
  label: string
  value?: string
  hint?: string
  icon?: ReactNode
  tone?: 'expense' | 'previous' | 'today'
}) {
  const accent = {
    expense: 'var(--chart-3)',
    previous: 'var(--chart-4)',
    today: 'var(--chart-1)',
  }[tone]
  return (
    <Card
      style={{
        borderTopColor: accent,
        borderTopWidth: 3,
        background: `linear-gradient(135deg, color-mix(in oklch, ${accent} 7%, var(--card)), var(--card))`,
      }}
    >
      <CardHeader className="pb-2">
        <CardDescription className="flex items-center gap-2">
          {icon}
          {label}
        </CardDescription>
        <CardTitle className="text-xl tabular-nums">
          {loading ? <Skeleton className="h-7 w-28" /> : (value ?? '—')}
        </CardTitle>
      </CardHeader>
      {hint ? (
        <CardContent className="pt-0">
          <p className="text-xs text-muted-foreground">{hint}</p>
        </CardContent>
      ) : null}
    </Card>
  )
}

function ActivityKindBadge({ kind }: { kind: string }) {
  const { t } = useTranslation()
  const label = t(`dashboard.activity.kinds.${kind}`, { defaultValue: kind })
  const icon =
    kind === 'INCOME' ? (
      <ArrowUpRight className="size-3" aria-hidden />
    ) : kind === 'TRANSFER' ? (
      <ArrowLeftRight className="size-3" aria-hidden />
    ) : (
      <ArrowDownRight className="size-3" aria-hidden />
    )

  return (
    <Badge
      variant="secondary"
      className={cn(
        'gap-1 font-normal',
        kind === 'INCOME'
          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
          : kind === 'TRANSFER'
            ? 'bg-blue-500/10 text-blue-700 dark:text-blue-400'
            : 'bg-orange-500/10 text-orange-700 dark:text-orange-400',
      )}
    >
      {icon}
      {label}
    </Badge>
  )
}
