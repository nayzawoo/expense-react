import type { CategoryRef } from '@/api/types'
import { categoryColor } from '@/lib/category-color'
import { CategoryIconView } from '@/lib/category-icons'

export function CategoryLabel({ category }: { category: CategoryRef }) {
  const color = categoryColor(category)
  return (
    <span className="inline-flex min-w-0 items-center gap-2.5">
      <span
        className="flex size-8 shrink-0 items-center justify-center rounded-xl"
        style={{ color, backgroundColor: `${color}18` }}
      >
        <CategoryIconView iconKey={category.iconKey ?? 'other'} className="size-4" />
      </span>
      <span className="truncate">{category.name}</span>
    </span>
  )
}
