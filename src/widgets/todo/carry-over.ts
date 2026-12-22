import { CARRY_OVER_WINDOW_DAYS, carryOverTodos, countUnfinishedTodos, notifyCarriedOver } from "@features/note";
import { doConfirm } from "@shared/components/modal/confirm-modal";
import { formatNumber, t } from "@shared/i18n";
import { Day } from "@shared/period/day";
import { Notice } from "obsidian";


/**
 * 끝내지 못한 지난 todo의 개수를 보여주고, 확인받으면 오늘 노트로 옮긴다. 결과는 Notice로 알린다.
 * @returns 하나라도 옮겼으면 true
 */
export const confirmCarryOverTodos = async (): Promise<boolean> => {
  const today = Day.today();
  const days = formatNumber(CARRY_OVER_WINDOW_DAYS);
  try {
    const count = await countUnfinishedTodos(today);
    if(count === 0){
      new Notice(t("tasks.todo.carryOverNone", { days }));
      return false;
    }
    const confirmed = await doConfirm({
      title: t("tasks.todo.carryOverTitle"),
      description: t(count === 1 ? "tasks.todo.carryOverConfirm_one" : "tasks.todo.carryOverConfirm_other", { count: formatNumber(count), days }),
      confirmText: t("tasks.todo.carryOver"),
      confirmBtnVariant: "accent",
    });
    if(!confirmed) return false;

    const result = await carryOverTodos(today);
    const { moved, kept } = result;
    notifyCarriedOver(result);
    if(kept.length > 0) new Notice(t("tasks.todo.carryOverKept", { names: kept.join(", ") }));
    return moved.length > 0;
  } catch(e) {
    console.error("[Daily Routine] Failed to carry over unfinished todos.", e);
    new Notice(t("tasks.todo.carryOverFailed"));
    return false;
  }
}
