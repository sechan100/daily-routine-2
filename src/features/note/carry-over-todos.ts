import { NoteEntity, noteRepository, RoutineNote, TaskEntity } from "@entities/note";
import { RoutineNoteCreator } from "@entities/routine-to-note/RoutineNoteCreator";
import { formatFullDate, formatNumber, t } from "@shared/i18n";
import { Day } from "@shared/period/day";
import mitt from "mitt";
import { Notice } from "obsidian";


// 끝내지 못한 todo를 찾는 기간(오늘 앞의 날 수). 몇 년 전 노트의 todo까지 한꺼번에 쏟아지지 않도록 제한한다.
export const CARRY_OVER_WINDOW_DAYS = 30;

export type CarryOverResult = {
  // 오늘 노트로 옮긴 todo 이름
  moved: string[];
  // 오늘 노트에 같은 이름의 task가 있어 원래 노트에 남긴 todo 이름
  kept: string[];
  // 오늘 노트로 옮겼지만 원래 노트에서 지우지 못해 양쪽에 todo가 남은 날
  notRemovedDays: Day[];
}

const emitter = mitt<{ carried: void }>();

/**
 * 하나라도 옮겨서 여러 날의 노트가 함께 바뀌면 부른다.
 * @returns 구독 해제 함수
 */
export const onTodosCarriedOver = (handler: () => void): () => void => {
  emitter.on("carried", handler);
  return () => emitter.off("carried", handler);
}


// 끝내지 못한 todo가 있는 지난 노트들. 오래된 날부터.
const loadPastNotes = async (today: Day): Promise<RoutineNote[]> => {
  const start = today.clone(m => m.subtract(CARRY_OVER_WINDOW_DAYS, "day"));
  const end = today.clone(m => m.subtract(1, "day"));
  return (await noteRepository.loadBetween(start, end))
  .filter(note => TaskEntity.unfinishedTodos(note).length > 0)
  .sort((a, b) => a.day.wholeDayDiff(b.day));
}

export const countUnfinishedTodos = async (today: Day): Promise<number> => {
  return (await loadPastNotes(today)).reduce((count, note) => count + TaskEntity.unfinishedTodos(note).length, 0);
}

export const notifyCarriedOver = ({ moved, notRemovedDays }: CarryOverResult) => {
  if(moved.length > 0){
    new Notice(t(moved.length === 1 ? "tasks.todo.carriedOver_one" : "tasks.todo.carriedOver_other", { count: formatNumber(moved.length) }));
  }
  if(notRemovedDays.length > 0){
    new Notice(t("tasks.todo.carryOverNotRemoved", { days: notRemovedDays.map(formatFullDate).join(", ") }));
  }
}

/**
 * 지난 노트에서 끝내지 못한 todo를 오늘 노트로 옮긴다. 루틴은 날마다 새로 만들어지므로 옮기지 않는다.
 * 실패해도 todo를 잃지 않도록, 오늘 노트에 먼저 저장한 뒤에 지난 노트에서 지운다.
 */
export const carryOverTodos = async (today: Day): Promise<CarryOverResult> => {
  const pastNotes = await loadPastNotes(today);
  if(pastNotes.length === 0) return { moved: [], kept: [], notRemovedDays: [] };

  if(!await noteRepository.load(today)){
    await noteRepository.persist((await RoutineNoteCreator.withLoadFromRepositoryAsync()).create(today));
  }

  // 노트 안의 task는 이름으로 식별되므로, 오늘 노트의 최신 내용에 이미 있는 이름은 옮길 수 없다.
  let movedByNote: { day: Day; names: string[] }[] = [];
  let kept: string[] = [];
  await noteRepository.updateWith(today, current => {
    const usedNames = new Set(NoteEntity.flatten(current).map(t => t.name));
    kept = [];
    const carried = pastNotes.map(({ day, ...note }) => {
      const todos = TaskEntity.unfinishedTodos({ day, ...note }).filter(todo => {
        if(usedNames.has(todo.name)){
          kept.push(todo.name);
          return false;
        }
        usedNames.add(todo.name);
        return true;
      });
      return { day, todos };
    });
    movedByNote = carried.map(({ day, todos }) => ({ day, names: todos.map(t => t.name) }));
    return { ...current, children: [...carried.flatMap(c => c.todos), ...current.children] };
  });

  const notRemovedDays: Day[] = [];
  for(const { day, names } of movedByNote){
    if(names.length === 0) continue;
    try {
      await noteRepository.removeUnfinishedTodos(day, names);
    } catch(e) {
      // 이 노트에만 옮긴 todo가 남는다. 잃어버린 것은 없으므로 나머지 노트를 계속 처리한다.
      notRemovedDays.push(day);
      console.error(`[Daily Routine] Failed to remove carried todos from note '${day.format()}'.`, e);
    }
  }
  const moved = movedByNote.flatMap(m => m.names);
  if(moved.length > 0) emitter.emit("carried");
  return { moved, kept, notRemovedDays };
}
