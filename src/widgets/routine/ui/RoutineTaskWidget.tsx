import { NoteEntity, RoutineTask, TaskEntity, TaskGroup, TaskState } from "@entities/note";
import { StreakBadge, useRoutineStreakOf } from "@features/streak";
import { BaseTaskFeature } from "@features/task-el";
import React, { useCallback } from "react";
import { useRoutineOptionModal } from "./routine-option";
import { useRoutineActions } from "../use-routine-actions";
import { routineRepository } from "@entities/routine";
import { Menu, Notice } from "obsidian";
import { doConfirm } from "@shared/components/modal/confirm-modal";
import { changeTaskState, stepBackTask } from "@features/task-el/model/change-task-state";
import { updateNote } from "@features/task-el/model/update-note";
import { useRoutineNote } from "@features/note";
import { ResultAsync } from "neverthrow";
import { t } from "@shared/i18n";

interface RoutineTaskProps {
  task: RoutineTask;
  parent: TaskGroup | null;
}
export const RoutineTaskWidget = React.memo(({ task, parent }: RoutineTaskProps) => {
  const RoutineOptionModal = useRoutineOptionModal();
  const { deleteRoutine, setRoutineEnabled } = useRoutineActions();
  const noteStore = useRoutineNote();
  const { note } = noteStore;
  const streak = useRoutineStreakOf(task.name);


  const removeRoutineFromNoteOnly = useCallback(async () => {
    const removeConfirm = await doConfirm({
      title: t("tasks.routine.removeFromNoteTitle"),
      confirmText: t("common.remove"),
      description: t("tasks.routine.removeFromNoteConfirm", { name: task.name }),
      confirmBtnVariant: "destructive"
    })
    if(!removeConfirm) return;

    try {
      // 확인창을 기다리는 동안 파일이 바뀌었을 수 있으므로, 파일의 최신 내용에서 이 task만 제거한다.
      const newNote = await updateNote(note, current => {
        return NoteEntity.findTask(current, task.name) ? TaskEntity.removeTask(current, task.name) : current;
      });
      noteStore.setNote(newNote);
    } catch(e) {
      console.error("Failed to remove routine task from note.", e);
      new Notice(t("tasks.routine.removeFromNoteFailed", { name: task.name }));
    }
  }, [note, noteStore, task.name])


  const checkAs = useCallback(async (state: TaskState) => {
    try {
      const newNote = await changeTaskState(note, task.name, state);
      noteStore.setNote(newNote);
    } catch(e) {
      console.error(`Failed to check task as ${state}.`, e);
      new Notice(t("tasks.task.updateFailed", { name: task.name }));
    }
  }, [note, noteStore, task.name])

  const stepBack = useCallback(async () => {
    try {
      noteStore.setNote(await stepBackTask(note, task.name));
    } catch(e) {
      console.error("Failed to undo one count.", e);
      new Notice(t("tasks.task.updateFailed", { name: task.name }));
    }
  }, [note, noteStore, task.name])


  const onOptionMenu = useCallback(async (m: Menu) => {
    const routineResult = await (ResultAsync.fromThrowable(async () => await routineRepository.load(task.name)))();
    const routine = routineResult.isOk() ? routineResult.value : null;
    /**
     * 과거에 수행했던 routine을 오늘날에 와서 삭제했을 때, 그 routine을 수행했던 과거노트에서 routine option을 열 수 있다.
     * 이 경우 현재는 존재하지 않는 routine에 대한 option을 열게되므로, 전체 루틴에 영향을 미치는 옵션들은 보이면 안된다.
     */
    const isRoutineExist = routine !== null;

    /**
     * ROUTINE INFO
     */
    m.addItem(i => {
      i.setTitle(t(isRoutineExist ? "tasks.menu.routineInfo" : "tasks.menu.routineInfoDeleted", { name: task.name }));
      i.setIcon("info");
      i.setDisabled(!isRoutineExist);
    })
    m.addSeparator();

    isRoutineExist && m.addItem(i => {
      i.setTitle(t("common.edit"));
      i.setIcon("pencil");
      i.onClick(async () => {
        RoutineOptionModal.open({ routine });
      })
    })

    // 하루에 여러 번 하는 루틴은 누를 때마다 한 번씩 늘어나므로, 한 번에 끝내거나 잘못 누른 것을 되돌릴 길을 둔다.
    if(task.progress && task.state === "un-checked"){
      m.addItem(i => {
        i.setTitle(t("tasks.menu.complete"));
        i.setIcon("check-check");
        i.onClick(() => checkAs("accomplished"));
      })
      task.progress.count > 0 && m.addItem(i => {
        i.setTitle(t("tasks.menu.stepBack"));
        i.setIcon("undo-2");
        i.onClick(stepBack);
      })
    }

    task.state !== "failed" && m.addItem(i => {
      i.setTitle(t("tasks.menu.checkAsFailed"));
      i.setIcon("cross");
      i.onClick(() => checkAs("failed"));
    })

    task.state !== "skipped" && m.addItem(i => {
      i.setTitle(t("tasks.menu.skip"));
      i.setIcon("skip-forward");
      i.onClick(() => checkAs("skipped"));
    })

    m.addItem(i => {
      i.setTitle(t("tasks.menu.removeFromNoteOnly"));
      i.setIcon("list-x");
      i.onClick(removeRoutineFromNoteOnly);
    })

    isRoutineExist && m.addItem(i => {
      const { enabled } = routine.properties;
      i.setTitle(t(enabled ? "tasks.menu.pauseRoutine" : "tasks.menu.resumeRoutine"));
      i.setIcon(enabled ? "pause" : "play");
      i.onClick(() => setRoutineEnabled(task.name, !enabled));
    })

    isRoutineExist && m.addItem(i => {
      i.setTitle(t("common.delete"));
      i.setIcon("trash");
      i.onClick(() => deleteRoutine(task.name));
    })
  }, [RoutineOptionModal, checkAs, deleteRoutine, removeRoutineFromNoteOnly, setRoutineEnabled, stepBack, task.name, task.progress, task.state])
  

  return (
    <>
      <BaseTaskFeature
        parent={parent}
        className="dr-routine-task"
        task={task}
        info={<StreakBadge count={streak} />}
        onOptionMenu={onOptionMenu}
      />
      <RoutineOptionModal />
    </>
  )
});