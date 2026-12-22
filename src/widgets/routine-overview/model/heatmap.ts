import { DayTasks } from "@features/streak";
import { Day, DayFormat } from "@shared/period/day";
import { Month } from "@shared/period/month";
import { Week } from "@shared/period/week";


/**
 * 열 하나가 한 주, 행 하나가 한 요일인 격자. 마지막 열은 오늘이 있는 주이고, 오늘 뒤의 칸은 없다.
 */
export type HeatmapGrid = {
  weeks: number;
  cells: { key: DayFormat; column: number; row: number }[];
  // 달이 바뀌는 열과 그 달
  months: { column: number; month: Month }[];
}

/**
 * 그날의 기록.
 * - none: 예정이 없던 날, 노트가 없는 날, 건너뛴 날
 * - scheduled: 예정됐지만 끝내지 못한 날. ratio는 그날 채운 비율(하루에 여러 번 하는 루틴)
 */
export type HeatmapRecord = { type: "none" } | { type: "scheduled"; ratio: number } | { type: "done" };

// 달 이름이 다음 달 이름이나 격자 끝과 겹치지 않으려면 필요한 열 수
const MONTH_LABEL_COLUMNS = 3;


const createGrid = (today: Day, weeks: number): HeatmapGrid => {
  const firstDay = Week.of(today).subtract_cpy(weeks - 1).startDay;
  const dayCount = today.wholeDayDiff(firstDay) + 1;

  const cells: HeatmapGrid["cells"] = [];
  const starts: HeatmapGrid["months"] = [];
  for(let i = 0; i < dayCount; i++){
    const day = firstDay.clone(m => m.add(i, "day"));
    const column = Math.floor(i / 7);
    cells.push({ key: day.format(), column, row: i % 7 });
    // 격자가 달 중간에서 시작하면 첫 열에도 그 달의 이름을 붙인다.
    if(i === 0 || day.date === 1) starts.push({ column, month: new Month(day) });
  }
  const months = starts.filter(({ column }, i) => {
    const end = starts[i + 1]?.column ?? weeks;
    return end - column >= MONTH_LABEL_COLUMNS;
  });
  return { weeks, cells, months };
}

const collectRecords = (days: DayTasks[], routineName: string): Map<DayFormat, HeatmapRecord> => {
  const records = new Map<DayFormat, HeatmapRecord>();
  for(const { day, tasks } of days){
    const task = tasks.find(t => t.taskType === "routine" && t.name === routineName);
    if(!task || task.state === "skipped") continue;
    records.set(day.format(), task.state === "accomplished"
      ? { type: "done" }
      : { type: "scheduled", ratio: task.progress ? task.progress.count / task.progress.goal : 0 });
  }
  return records;
}


export const RoutineHeatmap = {
  createGrid,
  collectRecords,
}
