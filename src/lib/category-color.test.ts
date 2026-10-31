import { describe, expect, it } from 'vitest'
import { categoryColor } from '@/lib/category-color'

describe('categoryColor', () => {
  it('uses the saved category color', () => {
    expect(categoryColor({ id: 'food', name: 'Food', color: '#AABBCC' })).toBe('#AABBCC')
  })

  it('keeps a stable fallback across names, order and invalid metadata', () => {
    const color = categoryColor({ id: 'food', name: 'Food' })
    expect(color).toMatch(/^#[0-9a-f]{6}$/i)
    expect(categoryColor({ id: 'food', name: 'Renamed', color: 'invalid' })).toBe(color)
    expect(categoryColor({ id: 'food', name: 'Food', color: null })).toBe(color)
  })
})
