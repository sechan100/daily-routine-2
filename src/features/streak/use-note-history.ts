import { NoteEntity, noteRepository, ROUTINE_ARCHIVE_PATH, RoutineNote } from "@entities/note";
import { Day, DayFormat } from "@shared/period/day";
import { useToday } from "@shared/today/use-today";
import { plugin } from "@shared/utils/plugin-service-locator";
import { debounce } from "es-toolkit/compat";
import { TAbstractFile } from "obsidian";
import { useEffect, useMemo, useState } from "react";
import { DayTasks, STREAK_WINDOW_DAYS } from "./streak";


/**
 * 오늘까지 최근 1년 노트의 task 목록을 날짜 오름차순으로 돌려준다. 노트 파일이 바뀌면 그 파일만 다시 읽는다.
 * @returns 처음 읽는 중이면 null
 */
export const useNoteHistory = (): DayTasks[] | null => {
  const today = useToday(s => s.today);
  const [historyByDay, setHistoryByDay] = useState<ReadonlyMap<DayFormat, DayTasks> | null>(null);

  useEffect(() => {
    const vault = plugin().app.vault;
    const firstDay = today.clone(m => m.subtract(STREAK_WINDOW_DAYS - 1, "day"));
    let disposed = false;

    // 처음 읽는 동안 바뀐 날도 여기에 모아 두었다가, 다 읽은 뒤에 다시 읽는다.
    const changedDays = new Set<DayFormat>();
    let loaded = false;

    // 병합·동기화처럼 여러 노트가 한꺼번에 바뀔 수 있으므로 모아서 읽는다.
    const reload = debounce(async () => {
      if(!loaded) return;
      const keys = Array.from(changedDays);
      changedDays.clear();
      const entries = await readDays(keys);
      if(disposed) return;
      setHistoryByDay(current => {
        const next = new Map(current);
        for(const [key, dayTasks] of entries){
          if(dayTasks) next.set(key, dayTasks);
          else next.delete(key);
        }
        return next;
      });
    }, 100);

    void readYear(firstDay, today).then(entries => {
      if(disposed) return;
      loaded = true;
      setHistoryByDay(new Map(entries));
      if(changedDays.size > 0) void reload();
    });

    const onChange = (path: string) => {
      const key = path.slice(path.lastIndexOf("/") + 1).replace(/\.md$/, "");
      if(!Day.isValidFormat(key)) return;
      const day = Day.fromString(key);
      if(ROUTINE_ARCHIVE_PATH(day) !== path || !day.isBetween(firstDay, today, "day", "[]")) return;
      changedDays.add(key);
      void reload();
    };
    const onFileChange = (file: TAbstractFile) => onChange(file.path);
    const refs = [
      vault.on("modify", onFileChange),
      vault.on("create", onFileChange),
      vault.on("delete", onFileChange),
      vault.on("rename", (file, oldPath) => {
        onChange(file.path);
        onChange(oldPath);
      }),
    ];
    return () => {
      disposed = true;
      reload.cancel();
      refs.forEach(ref => vault.offref(ref));
    };
  }, [today]);

  // 날짜의 저장 형식(YYYY-MM-DD)은 문자열 순서가 날짜 순서와 같다.
  return useMemo(() => {
    if(!historyByDay) return null;
    return Array.from(historyByDay.keys()).sort().map(key => historyByDay.get(key) as DayTasks);
  }, [historyByDay]);
}


const toDayTasks = (note: RoutineNote): DayTasks => ({ day: note.day, tasks: NoteEntity.flatten(note) });

// 노트가 없는 날은 null. 읽지 못한 날은 빼서, 이미 읽어 둔 기록이 있으면 그대로 두게 한다.
const readDays = async (keys: DayFormat[]): Promise<[DayFormat, DayTasks | null][]> => {
  const results = await Promise.allSettled(keys.map(key => noteRepository.load(Day.fromString(key))));
  return results.flatMap((result, i): [DayFormat, DayTasks | null][] => {
    if(result.status === "fulfilled") return [[keys[i], result.value && toDayTasks(result.value)]];
    console.error(`[Daily Routine] Failed to read the note '${keys[i]}'.`, result.reason);
    return [];
  });
}

const readYear = async (firstDay: Day, today: Day): Promise<[DayFormat, DayTasks][]> => {
  try {
    const notes = await noteRepository.loadBetween(firstDay, today);
    return notes.map(note => [note.day.format(), toDayTasks(note)]);
  } catch {
    // loadBetween은 하나만 읽지 못해도 전체가 실패한다. 하루씩 읽어서 읽을 수 있는 노트의 기록은 보여준다.
    const keys = Array.from({ length: today.wholeDayDiff(firstDay) + 1 }, (_, i) => firstDay.clone(m => m.add(i, "day")).format());
    return (await readDays(keys)).flatMap(([key, dayTasks]) => dayTasks ? [[key, dayTasks]] : []);
  }
}
