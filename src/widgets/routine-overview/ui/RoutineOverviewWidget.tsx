/** @jsxImportSource @emotion/react */
import { Routine } from "@entities/routine";
import { DayTasks, RoutineStreakCalculator, StreakBadge, useNoteHistory } from "@features/streak";
import { ButtonBase } from "@mui/material";
import { formatNumber, t } from "@shared/i18n";
import { useToday } from "@shared/today/use-today";
import { useRoutineList } from "@widgets/routine";
import { useEffect, useMemo, useRef, useState } from "react";
import { HeatmapGrid, RoutineHeatmap } from "../model/heatmap";
import { HeatmapChart, heatmapWeeksFor } from "./HeatmapChart";


// 카드 안쪽 좌우 여백(px)
const CARD_PADDING = 8;


interface RoutineOverviewWidgetProps {
  onRoutineClick: (routineName: string) => void;
}
/**
 * 모든 루틴의 최근 기록을 한 화면에서 비교하는 목록. 폭에 들어가는 만큼의 주를 보여준다.
 */
export const RoutineOverviewWidget = ({ onRoutineClick }: RoutineOverviewWidgetProps) => {
  const routines = useRoutineList();
  const history = useNoteHistory();
  const today = useToday(s => s.today);
  const { ref, weeks } = useWeeksInWidth();

  const grid = useMemo(() => weeks === null ? null : RoutineHeatmap.createGrid(today, weeks), [today, weeks]);
  const streaks = useMemo(() => {
    return RoutineStreakCalculator.currentStreaks(history ?? [], (routines ?? []).map(r => r.name), today);
  }, [history, routines, today]);

  return (
    <div
      ref={ref}
      css={{
        height: "100%",
        overflowY: "auto",
      }}
    >
      {routines?.length === 0 && (
        <div css={{ padding: "3em 0", textAlign: "center", color: "var(--text-muted)" }}>
          {t("stats.routine.noneFound")}
        </div>
      )}
      {grid && history && routines?.map(routine => (
        <RoutineCard
          key={routine.name}
          routine={routine}
          history={history}
          grid={grid}
          streak={streaks.get(routine.name) ?? 0}
          onClick={onRoutineClick}
        />
      ))}
    </div>
  )
}


// 스크롤 막대가 생기면 폭이 줄어들므로, 내용이 놓이는 폭(clientWidth)을 기준으로 한다.
const useWeeksInWidth = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [weeks, setWeeks] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if(!el) return;
    const observer = new ResizeObserver(() => setWeeks(heatmapWeeksFor(el.clientWidth - CARD_PADDING * 2)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, weeks };
}


interface RoutineCardProps {
  routine: Routine;
  history: DayTasks[];
  grid: HeatmapGrid;
  streak: number;
  onClick: (routineName: string) => void;
}
const RoutineCard = ({ routine, history, grid, streak, onClick }: RoutineCardProps) => {
  const { name, properties: { enabled } } = routine;
  const records = useMemo(() => RoutineHeatmap.collectRecords(history, name), [history, name]);
  const label = useMemo(() => {
    const shown = grid.cells.flatMap(({ key }) => records.get(key) ?? []);
    return t("stats.overview.summary", {
      name,
      weeks: formatNumber(grid.weeks),
      scheduled: formatNumber(shown.length),
      done: formatNumber(shown.filter(r => r.type === "done").length),
    });
  }, [grid, name, records]);

  return (
    <ButtonBase
      component="div"
      disableRipple
      onClick={() => onClick(name)}
      css={{
        display: "block",
        width: "100%",
        padding: `10px ${CARD_PADDING}px 12px`,
        boxSizing: "border-box",
        borderRadius: "var(--radius-m)",
        textAlign: "start",
        // MUI 기본 글꼴 대신 앱의 글꼴을 쓴다.
        font: "inherit",
        opacity: enabled ? 1 : 0.55,
        "@media (hover: hover)": {
          "&:hover": { backgroundColor: "var(--background-modifier-hover)" },
        },
        "&&.Mui-focusVisible": {
          outline: "2px solid var(--interactive-accent)",
          outlineOffset: "-2px",
        },
      }}
    >
      <div css={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
        marginBottom: 6,
      }}>
        <span dir="auto" css={{
          minWidth: 0,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          fontSize: "var(--font-ui-small)",
          fontWeight: "var(--font-medium)",
        }}>
          {name}
        </span>
        {enabled
          ? <StreakBadge count={streak} />
          : <span css={{ flexShrink: 0, fontSize: "var(--font-ui-smaller)", color: "var(--text-faint)" }}>{t("tasks.schedule.paused")}</span>
        }
      </div>
      <HeatmapChart grid={grid} records={records} label={label} />
    </ButtonBase>
  )
}
