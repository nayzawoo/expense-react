import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import type { AuthContextValue } from '@/auth/auth-context'
import type { Beneficiary } from '@/api/beneficiaries'
import type { Expense } from '@/api/expenses'
import { ExpensesPage } from '@/pages/ExpensesPage'
import {
  sampleAccounts,
  sampleCategories,
  sampleHousehold,
  sampleUser,
} from '@/test/fixtures'
import { renderWithProviders } from '@/test/render'

const useAuthMock = vi.fn()
const listExpensesMock = vi.fn()
const listAccountsMock = vi.fn()
const listCategoriesMock = vi.fn()
const listBeneficiariesMock = vi.fn()

vi.mock('@/auth/useAuth', () => ({
  useAuth: () => useAuthMock(),
}))

vi.mock('@/api/expenses', () => ({
  listExpenses: (...args: unknown[]) => listExpensesMock(...args),
  createExpense: vi.fn(),
  replaceExpense: vi.fn(),
  voidExpense: vi.fn(),
}))

vi.mock('@/api/accounts', () => ({
  listAccounts: (...args: unknown[]) => listAccountsMock(...args),
}))

vi.mock('@/api/categories', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/api/categories')>()
  return {
    ...actual,
    listCategories: (...args: unknown[]) => listCategoriesMock(...args),
  }
})

vi.mock('@/api/beneficiaries', () => ({
  listBeneficiaries: (...args: unknown[]) => listBeneficiariesMock(...args),
}))

vi.mock('@/lib/household-date', () => ({
  householdToday: () => '2026-10-19',
}))

const sampleBeneficiaries: Beneficiary[] = [
  {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    name: 'Family Pool',
    kind: 'HOUSEHOLD',
    sortOrder: 0,
    status: 'ACTIVE',
    version: 0,
  },
]

const sampleExpenses: Expense[] = [
  {
    id: 'exp-oct-1',
    kind: 'EXPENSE',
    state: 'POSTED',
    effectiveDate: '2026-10-19',
    amount: '2500',
    currency: 'MMK',
    note: 'October lunch',
    account: { id: sampleAccounts[0]!.id, name: 'Cash', kind: 'CASH' },
    category: { id: sampleCategories[0]!.id, name: 'Food', kind: null },
    beneficiary: { id: sampleBeneficiaries[0]!.id, name: 'Family Pool', kind: 'HOUSEHOLD' },
    createdBy: { userId: sampleUser.id, displayName: sampleUser.displayName },
    recordedAt: '2026-10-19T05:00:00Z',
    version: 0,
    revisionNo: 1,
    capabilities: { canReplace: true, canVoid: true },
  },
  {
    id: 'exp-sep-1',
    kind: 'EXPENSE',
    state: 'POSTED',
    effectiveDate: '2026-09-12',
    amount: '4000',
    currency: 'MMK',
    note: 'September groceries',
    account: { id: sampleAccounts[0]!.id, name: 'Cash', kind: 'CASH' },
    category: { id: sampleCategories[0]!.id, name: 'Food', kind: null },
    beneficiary: { id: sampleBeneficiaries[0]!.id, name: 'Family Pool', kind: 'HOUSEHOLD' },
    createdBy: { userId: sampleUser.id, displayName: sampleUser.displayName },
    recordedAt: '2026-09-12T05:00:00Z',
    version: 0,
    revisionNo: 1,
    capabilities: { canReplace: true, canVoid: true },
  },
]

function authValue(): AuthContextValue {
  return {
    status: 'authenticated',
    user: sampleUser,
    household: sampleHousehold,
    error: null,
    login: vi.fn(),
    logout: vi.fn(),
    changePassword: vi.fn(),
    refreshSession: vi.fn(),
    clearError: vi.fn(),
  }
}

describe('ExpensesPage monthly pagination', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('omits from/to date range inputs and paginates expenses by month', async () => {
    const user = userEvent.setup()
    useAuthMock.mockReturnValue(authValue())
    listExpensesMock.mockResolvedValue(sampleExpenses)
    listAccountsMock.mockResolvedValue(sampleAccounts)
    listCategoriesMock.mockResolvedValue(sampleCategories)
    listBeneficiariesMock.mockResolvedValue(sampleBeneficiaries)

    renderWithProviders(<ExpensesPage />)

    expect(await screen.findByText('October lunch')).toBeInTheDocument()
    expect(screen.queryByText('September groceries')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('From')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('To')).not.toBeInTheDocument()
    expect(screen.getByText('October 2026')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Previous month' }))

    expect(screen.getByText('September 2026')).toBeInTheDocument()
    expect(screen.getByText('September groceries')).toBeInTheDocument()
    expect(screen.queryByText('October lunch')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next month' })).toBeEnabled()

    await user.click(screen.getByRole('button', { name: 'This month' }))
    expect(screen.getByText('October 2026')).toBeInTheDocument()
    expect(screen.getByText('October lunch')).toBeInTheDocument()
  })
})
