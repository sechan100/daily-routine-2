import { NoteEntity, noteRepository, RoutineNote, Task, TaskProgressEntity, TaskState } from "@entities/note";


/**
 * task의 상태를 바꾸고 저장한 노트를 반환한다.
 * 노트 파일이 없어 사용자에게 생성을 물었는데 거절했다면, 아무것도 바꾸지 않은 원래 노트를 반환한다.
 */
export const changeTaskState = (note: RoutineNote, taskName: string, state: TaskState): Promise<RoutineNote> => {
  return changeTask(note, taskName, task => TaskProgressEntity.changeState(task, state));
}

// 한 번 했다고 기록한다. 하루에 한 번 하는 task는 바로 완료된다.
export const advanceTask = (note: RoutineNote, taskName: string): Promise<RoutineNote> => {
  return changeTask(note, taskName, TaskProgressEntity.advance);
}

// 하루에 여러 번 하는 task의 마지막 한 번을 되돌린다.
export const stepBackTask = (note: RoutineNote, taskName: string): Promise<RoutineNote> => {
  return changeTask(note, taskName, TaskProgressEntity.stepBack);
}


const changeTask = async (note: RoutineNote, taskName: string, change: (task: Task) => Task): Promise<RoutineNote> => {
  const mutate = (target: RoutineNote) => TaskProgressEntity.changeInNote(target, taskName, change);

  // 파일이 있으면 파일의 최신 내용에 바로 적용한다. 화면의 노트가 오래됐어도(에디터에서 직접 수정 등) 그 변경을 덮어쓰지 않는다.
  const updated = await noteRepository.updateWith(note.day, mutate);
  if(updated) return updated;

  if(!NoteEntity.findTask(note, taskName)) throw new Error("Check state change target task not found");
  const changed = mutate(note);
  const saved = await noteRepository.saveOnUserConfirm(changed);
  return saved ? changed : note;
}
