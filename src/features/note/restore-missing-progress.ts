import { NoteEntity, noteRepository, RoutineNote, TaskProgressEntity } from "@entities/note";
import { routineRepository } from "@entities/routine";


/**
 * 하루 여러 번 하는 루틴의 횟수를 모르는 이전 버전(1.2.0 이하)이 다른 기기에서 노트를 고치면, 노트에서 목표와 횟수가 지워진다.
 * 그대로 두면 한 번만 눌러도 완료되므로 오늘 노트에 목표를 되돌려 놓는다. 지워진 횟수는 알 수 없어 0부터 다시 센다.
 * 지난 날의 노트는 그때의 목표를 알 수 없으므로 그대로 둔다.
 */
export const restoreMissingProgress = async (note: RoutineNote): Promise<RoutineNote> => {
  if(!note.day.isToday()) return note;
  try {
    const goals = new Map((await routineRepository.loadAll()).map(r => [r.name, r.properties.timesPerDay]));
    const fill = (target: RoutineNote) => NoteEntity.flatten(target).reduce((filled, { name }) => {
      return TaskProgressEntity.changeInNote(filled, name, task => {
        const progress = TaskProgressEntity.start(goals.get(name) ?? 1);
        if(task.taskType !== "routine" || task.progress || !progress) return task;
        return TaskProgressEntity.restore({ ...task, progress }, task);
      });
    }, target);

    if(fill(note) === note) return note;
    return await noteRepository.updateWith(note.day, fill) ?? note;
  } catch(e) {
    // 되돌리지 못해도 노트를 여는 일은 막지 않는다.
    console.error("[Daily Routine] Failed to restore the times per day of the note.", e);
    return note;
  }
}
