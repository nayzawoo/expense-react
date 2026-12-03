import type { Expense } from '@/api/expenses'

export function groupExpensesByDate(expenses: Expense[]) {
  const groups = new Map<string, Expense[]>()
  for (const expense of expenses) {
    const group = groups.get(expense.effectiveDate)
    if (group) {
      group.push(expense)
    } else {
      groups.set(expense.effectiveDate, [expense])
    }
  }
  return [...groups].sort(([left], [right]) => right.localeCompare(left))
}

/** Format a calendar date without shifting it into the browser's timezone. */
export function formatExpenseDate(date: string): string {
  const [year, month, day] = date.split('-')
  const weekday = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`))
  return `${day}-${month}-${year} (${weekday})`
}

/** Shift a YYYY-MM calendar month by deltaMonths without timezone drift. */
export function shiftYearMonth(yearMonth: string, deltaMonths: number): string {
  const [yearStr, monthStr] = yearMonth.split('-')
  const year = Number(yearStr)
  const monthIndex = Number(monthStr) - 1
  if (!Number.isFinite(year) || !Number.isFinite(monthIndex)) {
    return yearMonth
  }
  const shifted = new Date(Date.UTC(year, monthIndex + deltaMonths, 1))
  const nextYear = shifted.getUTCFullYear()
  const nextMonth = String(shifted.getUTCMonth() + 1).padStart(2, '0')
  return `${nextYear}-${nextMonth}`
}

/** Format a YYYY-MM calendar month for display without shifting timezone. */
export function formatExpenseMonth(yearMonth: string, locale: string): string {
  const [yearStr, monthStr] = yearMonth.split('-')
  const year = Number(yearStr)
  const monthIndex = Number(monthStr) - 1
  if (!Number.isFinite(year) || !Number.isFinite(monthIndex) || monthIndex < 0) {
    return yearMonth
  }
  const localeTag = locale.startsWith('my') ? 'my-MM' : 'en-US'
  return new Intl.DateTimeFormat(localeTag, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, monthIndex, 1)))
}
