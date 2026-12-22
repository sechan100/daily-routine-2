import type { RoutineNote, Task, TaskProgress, TaskState } from "./note.type";
import { NoteEntity } from "./note";


/**
 * 하루에 여러 번 하는 루틴(물 8잔 등)의 횟수. 두 번 이상 하는 task만 progress를 가진다.
 *
 * 완료했는지는 언제나 state가 정하고, 횟수는 state와 어긋나지 않게 맞춘다.
 * - accomplished면 count는 goal과 같다. (노트에서 직접 [x]로 바꿔도 다 한 것이다)
 * - un-checked면 count는 goal보다 작다.
 */
const fitCount = (state: TaskState, { count, goal }: TaskProgress): TaskProgress => {
  switch(state){
    case "accomplished": return { count: goal, goal };
    case "un-checked": return { count: Math.min(count, goal - 1), goal };
    case "failed":
    case "skipped": return { count: Math.min(count, goal), goal };
  }
}

// 두 번 이상 하는 task만 횟수를 센다.
const start = (goal: number): TaskProgress | undefined => {
  return goal >= 2 ? { count: 0, goal } : undefined;
}

/**
 * 노트에 저장된 값을 읽는다. 사용자가 직접 고쳐 형식이 깨졌으면 횟수가 없는 task로 본다.
 */
const parse = (state: TaskState, goal: unknown, count: unknown): TaskProgress | undefined => {
  if(typeof goal !== "number" || !Number.isInteger(goal) || goal < 2) return undefined;
  const valid = typeof count === "number" && Number.isInteger(count) && count >= 0;
  return fitCount(state, { count: valid ? count : 0, goal });
}

const withProgress = <T extends Task>(task: T, state: TaskState, progress: TaskProgress | undefined): T => {
  const next: T = { ...task, state };
  if(progress) next.progress = progress;
  else delete next.progress;
  return next;
}

const changeState = <T extends Task>(task: T, state: TaskState): T => {
  return withProgress(task, state, task.progress && fitCount(state, task.progress));
}

/**
 * 한 번 했다고 기록한다. 마지막 횟수를 채우면 완료가 된다. 아직 끝내지 않은 task에만 적용된다.
 */
const advance = <T extends Task>(task: T): T => {
  if(task.state !== "un-checked") return task;
  if(!task.progress) return changeState(task, "accomplished");
  const count = task.progress.count + 1;
  if(count >= task.progress.goal) return changeState(task, "accomplished");
  return withProgress(task, "un-checked", { ...task.progress, count });
}

// 잘못 누른 한 번을 되돌린다. 아직 끝내지 않은 task에만 적용된다.
const stepBack = <T extends Task>(task: T): T => {
  if(task.state !== "un-checked" || !task.progress || task.progress.count === 0) return task;
  return withProgress(task, "un-checked", { ...task.progress, count: task.progress.count - 1 });
}

/**
 * 루틴으로부터 새로 만든 task에 노트의 기록(record)을 되돌려놓는다. 목표 횟수는 루틴을 따르고, 한 횟수는 노트를 따른다.
 * 횟수를 센 기록은 새 목표를 채웠는지로 완료를 다시 정한다. 완료한 채로 목표만 늘리면 하지 않은 횟수까지 한 것으로 남기 때문이다.
 * 횟수가 없는 기록(하루 한 번이던 때, 이전 버전이 횟수를 지운 노트)은 몇 번 했는지 알 수 없으므로 상태를 그대로 둔다.
 */
const restore = <T extends Task>(task: T, record: Pick<Task, "state" | "progress">): T => {
  const count = record.progress?.count ?? 0;
  const goal = task.progress?.goal ?? 1;
  const isCounted = record.progress !== undefined && (record.state === "accomplished" || record.state === "un-checked");
  const state = !isCounted ? record.state : count >= goal ? "accomplished" : "un-checked";
  return withProgress(task, state, task.progress && fitCount(state, { count, goal }));
}

// 이름이 taskName인 task에 change를 적용한 새 노트를 반환한다. 없거나 바뀐 것이 없으면 전달받은 노트를 그대로 반환한다.
const changeInNote = (note: RoutineNote, taskName: string, change: (task: Task) => Task): RoutineNote => {
  const task = NoteEntity.findTask(note, taskName);
  if(!task) return note;
  const changed = change(task);
  return changed === task ? note : NoteEntity.replaceTask(note, taskName, changed);
}


export const TaskProgressEntity = {
  start,
  parse,
  changeState,
  advance,
  stepBack,
  restore,
  changeInNote,
}
