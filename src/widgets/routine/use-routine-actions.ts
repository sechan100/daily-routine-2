import { routineRepository } from "@entities/routine";
import { useRoutineMutationMerge } from "@features/merge-note";
import { doConfirm } from "@shared/components/modal/confirm-modal";
import { t } from "@shared/i18n";
import { Notice } from "obsidian";
import { useCallback } from "react";


/**
 * 루틴 자체를 바꾸는 동작. 노트의 task 메뉴와 루틴 목록이 함께 쓴다.
 * 바꾼 뒤에는 오늘과 미래 노트에 반영하고, 실패는 Notice로 알린다.
 */
export const useRoutineActions = () => {
  const { mergeNotes } = useRoutineMutationMerge();

  const deleteRoutine = useCallback(async (name: string) => {
    const deleteConfirm = await doConfirm({
      title: t("tasks.routine.deleteTitle"),
      confirmText: t("common.delete"),
      description: t("tasks.routine.deleteConfirm", { name }),
      confirmBtnVariant: "destructive"
    })
    if(!deleteConfirm) return;

    try {
      await routineRepository.delete(name);
    } catch(e) {
      console.error("Failed to delete routine.", e);
      new Notice(t("tasks.routine.deleteFailed", { name }));
      return;
    }
    void mergeNotes();
    new Notice(t("tasks.routine.deleted", { name }));
  }, [mergeNotes]);

  // enabled가 false면 일시정지. 다시 켤 때까지 새 노트에 만들어지지 않는다.
  const setRoutineEnabled = useCallback(async (name: string, enabled: boolean) => {
    try {
      const routine = await routineRepository.load(name);
      await routineRepository.update({ ...routine, properties: { ...routine.properties, enabled } });
    } catch(e) {
      console.error("Failed to pause or resume routine.", e);
      new Notice(t("tasks.routine.saveFailed", { name }));
      return;
    }
    void mergeNotes();
    new Notice(t(enabled ? "tasks.routine.resumed" : "tasks.routine.paused", { name }));
  }, [mergeNotes]);

  return { deleteRoutine, setRoutineEnabled };
}
