/** @jsxImportSource @emotion/react */
import { formatDayOfMonth, formatFullDate, formatMonthDayNumeric, formatWeekdayShort } from "@shared/i18n";
import { Day } from "@shared/period/day";
import React, { useEffect, useMemo, useState } from "react";
import { DayNode } from "./types";
import { dr } from "@shared/utils/daily-routine-bem";
import { useWeeksActiveDay } from "./WeeksContext";
import { PerformanceCircle } from "@features/performance";
import { useToday } from "@shared/today/use-today";


const bem = dr("weeks");

// 다른 주로 넘기면 어느 달인지 알 수 없으므로, 매달 1일은 달까지 쓴다.
// 원 안에 들어가야 하므로 한국어의 "12. 1."처럼 공백이 낀 표기는 공백을 지운다. (en "12/1", ko "12.1.", de "1.12.")
const dayLabel = (day: Day): string => day.date === 1 ? formatMonthDayNumeric(day).replace(/\s+/g, "") : formatDayOfMonth(day);

interface DayNodeProps {
  dayNode: DayNode;
  onClick: (day: Day, event?: React.MouseEvent) => void;
}
export const DayNodeComponent = React.memo(({ dayNode: { day, performance: _performance }, onClick }: DayNodeProps) => {
  // 자정을 넘기면 갱신되어 오늘 표시와 미래 날짜 흐림이 따라 바뀐다.
  const today = useToday(s => s.today);
  const isToday = day.isSameDay(today);
  const isFuture = day.wholeDayDiff(today) > 0;

  const activeNode = useWeeksActiveDay();
  const isActiveDay = useMemo(() => day.isSameDay(activeNode.day), [activeNode.day, day]);
  const [performance, setPerformance] = useState(_performance);

  /**
   * percentage를 적절하게 업데이트한다.
   * 해당 컴포넌트가 active된 상태에서는 percentage가 변경될 수 있다.
   * 이 때, 변경된 percentage를 보존하여 active가 해제되어도 마지막 변경을 기억하여, 원래의 percentage로 돌아가지 않도록 한다.
   */
  useEffect(() => {
    if(isActiveDay){
      setPerformance(activeNode.performance);
    }
  }, [isActiveDay, activeNode.performance]);

  return (
    <div
      className={bem("day", { today: isToday, active: isActiveDay, future: isFuture })}
      aria-current={isToday ? "date" : undefined}
      aria-label={formatFullDate(day)}
      css={{
        // 7칸이 좁은 사이드바에서도 잘리지 않도록 폭을 균등하게 나누고, 내용 때문에 늘어나지 않게 한다.
        flex: "1 1 0",
        minWidth: 0,
        // 날짜 문구의 글자 크기를 칸 폭에 맞추기 위한 기준(cqw)
        containerType: "inline-size",
        height: "100%",
        padding: "6px 0 4px",
        cursor: "pointer",
        borderRadius: "var(--radius-m)",
        transition: "background-color 120ms ease-out",
        "@media (hover: hover)": {
          "&:hover": {
            backgroundColor: "var(--background-modifier-hover)",
          },
        },
        "@media (prefers-reduced-motion: reduce)": {
          transition: "none",
        },
      }}
      onClick={(e) => onClick(day, e)}
    >
      <div
        css={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          gap: 5,
          height: "100%",
        }}
      >
        <div
          css={{
            textAlign: "center",
            // 언어마다 요일 이름의 길이가 다르므로, 좁은 칸에서는 칸 폭에 맞춰 줄인다. (container query 미지원 환경은 앞의 값을 쓴다)
            fontSize: ["11px", "min(11px, 24cqw)"],
            lineHeight: 1,
            whiteSpace: "nowrap",
            color: isToday ? "var(--interactive-accent)" : isFuture ? "var(--text-faint)" : "var(--text-muted)",
            fontWeight: isToday ? "var(--font-semibold)" : undefined,
          }}
        >
          {formatWeekdayShort(day)}
        </div>
        <PerformanceCircle
          css={{
            display: "block",
            // 넓은 pane에서 원이 줄 높이를 넘지 않도록
            maxWidth: 38,
          }}
          width="100%"
          performance={performance}
          text={dayLabel(day)}
          selected={isActiveDay}
          today={isToday}
          future={isFuture}
        />
      </div>
    </div>
  )
});
