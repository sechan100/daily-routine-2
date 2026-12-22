import { DayOfWeek } from "@shared/period/day";


export type RoutineElement = {
  routineElementType: "routine" | "routine-group";
  name: string;
  properties: {
    order: number
  };
}
export const isRoutineElement = (r: unknown): r is RoutineElement => {
  const el = r as Partial<RoutineElement>;
  const hasName = typeof el.name === "string";
  const hasRoutineElementType = el.routineElementType === "routine" || el.routineElementType === "routine-group";
  return hasName && hasRoutineElementType;
}

export type Routine = RoutineElement & {
  routineElementType: "routine";
  properties: RoutineProperties;
};
export const isRoutine = (r: RoutineElement): r is Routine => {
  return r.routineElementType === "routine";
}

export const INTERVAL_UNITS = ["day", "week", "month", "year"] as const;
export type IntervalUnit = typeof INTERVAL_UNITS[number];

export const MAX_TIMES_PER_DAY = 99;

export type RoutineProperties = {
  order: number;
  group: string;
  showOnCalendar: boolean;
  activeCriteria: "week" | "month" | "interval";
  daysOfWeek: DayOfWeek[];
  daysOfMonth: number[];
  // 반복 간격. 단위는 intervalUnit이다. (단위가 생기기 전 이름이지만, 저장된 루틴 파일과의 호환을 위해 그대로 둔다)
  intervalDays: number;
  intervalUnit: IntervalUnit;
  intervalStart: string; // "YYYY-MM-DD"
  // false면 일시정지된 루틴이다. 노트에 만들어지지 않지만 설정과 지난 기록은 남는다.
  enabled: boolean;
  tags: string[];
  // 하루에 하는 횟수. 1이면 한 번 체크해서 끝내는 보통 루틴이다.
  timesPerDay: number;
};

export type RoutineGroup = RoutineElement & {
  routineElementType: "routine-group";
  properties: RoutineGroupProperties;
};
export const isRoutineGroup = (r: RoutineElement): r is RoutineGroup => {
  return r.routineElementType === "routine-group";
}

export type RoutineGroupProperties = {
  order: number;
};

