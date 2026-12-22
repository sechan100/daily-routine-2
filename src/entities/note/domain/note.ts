import { isTask, isTaskGroup, NotePerformance, NoteElement, RoutineNote, Task, TaskGroup, TaskParent } from "./note.type";

// 건너뛴 task는 하지 않기로 한 일이므로 모든 수치에서 뺀다.
const getPerformance = (note: RoutineNote): NotePerformance => {
  const tasks = flatten(note).filter(t => t.state !== "skipped");
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.state !== "un-checked").length;
  const uncompletedTasks = totalTasks - completedTasks;
  const completion = totalTasks === 0 ? 0 : (completedTasks / totalTasks) * 100;
  const accomplishedTasks = tasks.filter(t => t.state === "accomplished").length;
  const accomplishment = totalTasks === 0 ? 0 : (accomplishedTasks / totalTasks) * 100;
  return { 
    totalTasks,
    completedTasks,
    completion,
    uncompletedTasks,
    accomplishedTasks,
    accomplishment,
  };
}

const getEmptyNotePerformance = (): NotePerformance => {
  return {
    totalTasks: 0,
    completedTasks: 0,
    completion: 0,
    uncompletedTasks: 0,
    accomplishedTasks: 0,
    accomplishment: 0,
  }
}

// elementType을 지정하면 해당 타입의 요소만 찾는다. (task와 group이 같은 이름을 가질 수 있으므로)
const findEl = (parent: TaskParent, name: string, elementType?: NoteElement['elementType']): NoteElement | null => {
  for(const el of parent.children){
    if(isTaskGroup(el)){
      if(el.name === name && elementType !== 'task'){
        return el;
      }
      if(elementType !== 'group'){
        const rs = findEl(el, name, elementType);
        if(rs) return rs;
      }
    } else if(isTask(el)){
      if(el.name === name && elementType !== 'group') return el;
    }
  }
  return null;
}

const findGroup = (note: RoutineNote, name: string): TaskGroup | null => {
  const rs = findEl(note, name, 'group');
  return rs && isTaskGroup(rs) ? rs : null;
}

const findTask = (note: RoutineNote, name: string): Task | null => {
  const rs = findEl(note, name, 'task');
  return rs && isTask(rs) ? rs : null;
}

const findParent = (note: RoutineNote, name: string, elementType: NoteElement['elementType'] = 'task'): TaskParent => {
  for(const el of note.children){
    if(isTaskGroup(el)){
      if(el.name === name && elementType === 'group'){
        return note;
      }
      if(elementType === 'task'){
        for(const t of el.children){
          if(t.name === name) return el;
        }
      }
    } else if(isTask(el)){
      if(el.name === name && elementType === 'task') return note;
    }
  }
  throw new Error(`Task or Group not found: ${name}`);
}

const flatten = (note: RoutineNote): Task[] => {
  return note.children.flatMap(t => isTaskGroup(t) ? t.children : [t as Task]);
}

// 전달받은 노트는 수정하지 않고 새 노트를 반환한다.
const replaceTask = (note: RoutineNote, taskName: string, withTask: Task): RoutineNote => {
  const parent = findParent(note, taskName, 'task');
  const children = note.children.map(el => {
    if(isTaskGroup(el) && el === parent){
      return { ...el, children: el.children.map(t => t.name === taskName ? withTask : t) };
    }
    return parent === note && isTask(el) && el.name === taskName ? withTask : el;
  });
  return { ...note, children };
}


export const NoteEntity = {
  getPerformance,
  getEmptyNotePerformance,
  findEl,
  findGroup,
  findTask,
  findParent,
  replaceTask,
  flatten,
}