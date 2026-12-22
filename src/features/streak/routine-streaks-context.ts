import { NoteEntity, RoutineNote } from "@entities/note";
import { Day } from "@shared/period/day";
import { createContext, useContext, useMemo } from "react";
import { DayTasks, RoutineStreakCalculator } from "./streak";
import { useNoteHistory } from "./use-note-history";


const NO_STREAKS: ReadonlyMap<string, number> = new Map();

/**
 * 보고 있는 노트의 루틴별 연속 기록(그 노트의 날까지). 목록을 그리는 화면이 한 번 계산해서 각 행에 내려준다.
 */
export const RoutineStreaksContext = createContext<ReadonlyMap<string, number>>(NO_STREAKS);

export const useRoutineStreakOf = (routineName: string): number => useContext(RoutineStreaksContext).get(routineName) ?? 0;

export const useRoutineStreaks = (note: RoutineNote, today: Day): ReadonlyMap<string, number> => {
  const history = useNoteHistory();
  return useMemo(() => {
    // 아직 오지 않은 날에는 이어진 기록이 없다.
    if(!history || note.day.wholeDayDiff(today) > 0) return NO_STREAKS;
    // 방금 체크한 결과가 바로 보이도록, 보고 있는 날은 읽어 둔 기록 대신 화면의 노트를 쓴다.
    const tasks = NoteEntity.flatten(note);
    const days: DayTasks[] = [...history.filter(({ day }) => day.wholeDayDiff(note.day) < 0), { day: note.day, tasks }];
    const routineNames = tasks.filter(t => t.taskType === "routine").map(t => t.name);
    return RoutineStreakCalculator.currentStreaks(days, routineNames, today);
  }, [history, note, today]);
}
