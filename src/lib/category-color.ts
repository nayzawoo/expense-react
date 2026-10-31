import type { CategoryRef } from '@/api/types'

const FALLBACK_COLORS = [
  '#8b5cf6', '#10b981', '#f59e0b', '#3b82f6', '#f43f5e', '#06b6d4', '#d946ef',
]

export function categoryColor(category: CategoryRef): string {
  if (category.color && /^#[0-9a-f]{6}$/i.test(category.color)) {
    return category.color
  }
  const hash = Array.from(category.id).reduce(
    (value, character) => (value * 31 + character.charCodeAt(0)) >>> 0,
    0,
  )
  return FALLBACK_COLORS[hash % FALLBACK_COLORS.length]!
}
