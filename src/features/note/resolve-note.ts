import { DR_SETTING } from "@app/settings/setting-provider";
import { noteRepository, RoutineNote } from "@entities/note";
import { RoutineNoteCreator } from "@entities/routine-to-note/RoutineNoteCreator";
import { t } from "@shared/i18n";
import { Day } from "@shared/period/day";
import { Notice } from "obsidian";
import { carryOverTodos, notifyCarriedOver } from "./carry-over-todos";
import { restoreMissingProgress } from "./restore-missing-progress";


/**
 * 최종적으로 RoutineNote 데이터를 가져오고 처리하는 일련의 과정을 수행한다.
 * note가 존재한다면 반환하고, 존재하지 않는다면 생성한 다음 오늘에 해당하는 노트라면 저장하는등의 복잡한 과정을 수행할 수 있다.
 */
export const resolveRoutineNote = async (day: Day): Promise<RoutineNote> => {
  // 오늘 노트를 바꾸므로 먼저 끝낸 뒤에 읽는다.
  if(day.isToday() && DR_SETTING.carryOverTodos()) await carryOverOncePerDay(day);

  const savedNote = await noteRepository.load(day);
  if(savedNote) return await restoreMissingProgress(savedNote);

  const noteCreator = await RoutineNoteCreator.withLoadFromRepositoryAsync();
  const routineNote = noteCreator.create(day);
  if(day.isToday()){
    await noteRepository.persist(routineNote);
  }
  return routineNote;
}

// 마지막으로 자동 가져오기를 한 날. 미뤄 둔 todo가 있으면 오늘 노트 파일이 전날 미리 만들어지므로, 파일을 만든 시점이 아니라 날짜로 판단한다.
// 가져오는 도중에 오늘 노트를 또 열면 옮기기 전의 노트를 읽지 않도록, 진행 중인 작업을 함께 기다린다.
let lastCarryOver: { dayKey: string; done: Promise<void> } | null = null;
export const resetCarriedOverDayForTest = () => { lastCarryOver = null; };

const carryOverOncePerDay = (today: Day): Promise<void> => {
  const dayKey = today.format();
  if(lastCarryOver?.dayKey !== dayKey) lastCarryOver = { dayKey, done: carryOver(today) };
  return lastCarryOver.done;
}

// 가져오지 못해도 오늘 노트를 여는 일은 막지 않는다. 옮기지 못한 todo는 원래 노트에 그대로 있다.
const carryOver = async (today: Day): Promise<void> => {
  try {
    notifyCarriedOver(await carryOverTodos(today));
  } catch(e) {
    console.error("[Daily Routine] Failed to carry over unfinished todos.", e);
    new Notice(t("tasks.todo.carryOverFailed"));
  }
}
