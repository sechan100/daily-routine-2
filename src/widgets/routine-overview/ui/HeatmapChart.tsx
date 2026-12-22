/** @jsxImportSource @emotion/react */
import { accentTint } from "@shared/components/accent-tint";
import { formatMonthShort } from "@shared/i18n";
import { DayFormat } from "@shared/period/day";
import React from "react";
import { HeatmapGrid, HeatmapRecord } from "../model/heatmap";


const CELL = 11;
const GAP = 3;
const STEP = CELL + GAP;
const RADIUS = 3;
const LABEL_HEIGHT = 15;

export const heatmapWeeksFor = (width: number) => Math.max(1, Math.floor((width + GAP) / STEP));

// 예정됐지만 하지 않은 날도 예정이 없던 날과 구별되도록 옅은 강조색으로 둔다.
const SCHEDULED_TINT = 20;
const ALMOST_DONE_TINT = 70;

const cellFill = (record: HeatmapRecord | undefined): string => {
  switch(record?.type){
    case "done": return "var(--interactive-accent)";
    case "scheduled": return accentTint(Math.round(SCHEDULED_TINT + (ALMOST_DONE_TINT - SCHEDULED_TINT) * record.ratio));
    default: return "var(--background-modifier-hover)";
  }
}


interface HeatmapChartProps {
  grid: HeatmapGrid;
  records: ReadonlyMap<DayFormat, HeatmapRecord>;
  label: string;
}
export const HeatmapChart = React.memo(({ grid, records, label }: HeatmapChartProps) => {
  const width = grid.weeks * STEP - GAP;
  const height = LABEL_HEIGHT + 7 * STEP - GAP;
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      css={{
        display: "block",
        // 시간은 언제나 오른쪽으로 흐르게 그린다. 오른쪽에서 왼쪽으로 쓰는 언어에서는 좌우를 뒤집는다.
        ".mod-rtl &": {
          transform: "scaleX(-1)",
          text: {
            // 글자가 x의 왼쪽으로 뻗지 않게 한다.
            direction: "ltr",
            transform: "scaleX(-1)",
            transformBox: "fill-box",
            transformOrigin: "center",
          },
        },
      }}
    >
      {grid.months.map(({ column, month }) => (
        <text key={column} x={column * STEP} y={8} fontSize={10} fill="var(--text-faint)">
          {formatMonthShort(month)}
        </text>
      ))}
      {grid.cells.map(({ key, column, row }) => (
        <rect
          key={key}
          x={column * STEP}
          y={LABEL_HEIGHT + row * STEP}
          width={CELL}
          height={CELL}
          rx={RADIUS}
          fill={cellFill(records.get(key))}
        />
      ))}
    </svg>
  )
});
