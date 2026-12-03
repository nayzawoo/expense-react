import { Tooltip, type TooltipProps } from 'recharts'

import { MoneyChartTooltip } from '@/components/charts/MoneyChartTooltip'

type ChartTooltipProps = {
  allowEscapeViewBox?: { x?: boolean; y?: boolean }
  cursor?: TooltipProps<number, string>['cursor']
}

export function ChartTooltip({
  allowEscapeViewBox = { x: false, y: false },
  cursor,
}: ChartTooltipProps = {}) {
  return (
    <Tooltip
      content={MoneyChartTooltip}
      isAnimationActive={false}
      allowEscapeViewBox={allowEscapeViewBox}
      cursor={cursor}
      wrapperStyle={{ pointerEvents: 'none', zIndex: 60 }}
    />
  )
}
