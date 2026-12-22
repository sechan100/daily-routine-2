import { NoteEntity, RoutineNote, Task } from "@entities/note";
import { createContext, useContext, useEffect, useState } from "react";


// 방금 끝낸 항목은 체크되는 모습을 볼 수 있도록 잠시 남겨 둔다.
const LINGER_MS = 900;

const NONE: ReadonlySet<string> = new Set();

// 오래된 노트에는 같은 이름의 todo와 루틴이 함께 있을 수 있으므로, 종류까지 같아야 같은 task로 본다.
const keyOf = (task: Task) => `${task.taskType}:${task.name}`;

const isCompleted = (task: Task) => task.state !== "un-checked";

const findJustCompleted = (before: RoutineNote, after: RoutineNote): string[] => {
  if(!before.day.isSameDay(after.day)) return [];
  const unfinished = new Set(NoteEntity.flatten(before).filter(task => !isCompleted(task)).map(keyOf));
  return NoteEntity.flatten(after).filter(isCompleted).map(keyOf).filter(key => unfinished.has(key));
}


/**
 * 완료한 항목을 숨길 때 숨길 항목들. 숨기지 않으면 비어 있다. 어떤 항목이 숨겨졌는지는 isTaskHidden으로 확인한다.
 */
export const useHiddenTasks = (note: RoutineNote, hideCompleted: boolean): ReadonlySet<string> => {
  const [lastNote, setLastNote] = useState(note);
  const [lingering, setLingering] = useState(NONE);

  // effect에서 바꾸면 끝낸 항목이 한 번 사라졌다가 다시 나타나므로, 그리기 전에 맞춘다.
  if(lastNote !== note){
    setLastNote(note);
    const kept = lastNote.day.isSameDay(note.day) ? Array.from(lingering) : [];
    const next = [...kept, ...findJustCompleted(lastNote, note)];
    if(next.length > 0 || lingering.size > 0) setLingering(new Set(next));
  }

  useEffect(() => {
    if(lingering.size === 0) return;
    const timer = window.setTimeout(() => setLingering(NONE), LINGER_MS);
    return () => window.clearTimeout(timer);
  }, [lingering]);

  if(!hideCompleted) return NONE;
  return new Set(NoteEntity.flatten(note).filter(isCompleted).map(keyOf).filter(key => !lingering.has(key)));
}

export const isTaskHidden = (hidden: ReadonlySet<string>, task: Task) => hidden.has(keyOf(task));


/**
 * 목록을 그리는 화면이 정한 숨길 항목들. 그룹은 자기 안의 항목을 직접 그리므로 context로 내려준다.
 */
export const HiddenTasksContext = createContext<ReadonlySet<string>>(NONE);

export const useIsTaskHidden = () => {
  const hidden = useContext(HiddenTasksContext);
  return (task: Task) => isTaskHidden(hidden, task);
}
