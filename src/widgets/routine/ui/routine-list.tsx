/** @jsxImportSource @emotion/react */
import { Routine, RoutineEntity, RoutineGroupEntity } from "@entities/routine";
import { formatSchedule } from "@features/routine";
import { MenuComponent } from "@shared/components/Menu";
import { createModal, ModalApi } from "@shared/components/modal/create-modal";
import { Modal } from "@shared/components/modal/styled";
import { TEXT_CSS } from "@shared/components/text-style";
import { formatHeaderDate, formatRelativeDay, t } from "@shared/i18n";
import { Day } from "@shared/period/day";
import { useToday } from "@shared/today/use-today";
import { ButtonBase } from "@mui/material";
import { Menu } from "obsidian";
import { useCallback } from "react";
import { useRoutineActions } from "../use-routine-actions";
import { useRoutineList } from "../use-routine-list";
import { useRoutineOptionModal } from "./routine-option";


/**
 * 일정과 상관없이 모든 루틴을 보여주는 목록. 오늘 노트에 나오지 않는 루틴(일시정지, 다음 수행일이 먼 루틴)을 여기서 찾는다.
 */
export const useRoutineListModal = createModal(({ modal }: { modal: ModalApi }) => {
  const routines = useRoutineList();
  const today = useToday(s => s.today);
  const RoutineOptionModal = useRoutineOptionModal();
  const { deleteRoutine, setRoutineEnabled } = useRoutineActions();

  const onEdit = useCallback((routine: Routine) => RoutineOptionModal.open({ routine }), [RoutineOptionModal]);
  const onMenuShow = useCallback((m: Menu, routine: Routine) => {
    const { name, properties: { enabled } } = routine;
    m.addItem(i => {
      i.setTitle(t("common.edit"));
      i.setIcon("pencil");
      i.onClick(() => onEdit(routine));
    });
    m.addItem(i => {
      i.setTitle(t(enabled ? "tasks.menu.pauseRoutine" : "tasks.menu.resumeRoutine"));
      i.setIcon(enabled ? "pause" : "play");
      i.onClick(() => setRoutineEnabled(name, !enabled));
    });
    m.addItem(i => {
      i.setTitle(t("common.delete"));
      i.setIcon("trash");
      i.onClick(() => deleteRoutine(name));
    });
  }, [deleteRoutine, onEdit, setRoutineEnabled]);

  return (
    <Modal header={t("tasks.routine.listTitle")} modal={modal}>
      {routines?.length === 0 && (
        <div css={{ padding: "2em 0", textAlign: "center", color: "var(--text-muted)" }}>
          {t("tasks.routine.listEmpty")}
        </div>
      )}
      {routines?.map(routine => (
        <RoutineRow
          key={routine.name}
          routine={routine}
          today={today}
          onEdit={onEdit}
          onMenuShow={onMenuShow}
        />
      ))}
      <RoutineOptionModal />
    </Modal>
  );
}, {
  sidebarLayout: true,
});


interface RoutineRowProps {
  routine: Routine;
  today: Day;
  onEdit: (routine: Routine) => void;
  onMenuShow: (m: Menu, routine: Routine) => void;
}
const RoutineRow = ({ routine, today, onEdit, onMenuShow }: RoutineRowProps) => {
  const { enabled, group } = routine.properties;
  const details = [
    formatSchedule(routine.properties),
    ...(group === RoutineGroupEntity.UNGROUPED_NAME ? [] : [group]),
    ...statusText(routine, today),
  ];

  return (
    <div css={{
      display: "flex",
      alignItems: "center",
      borderBottom: "1px solid var(--background-modifier-border)",
    }}>
      <ButtonBase
        component="div"
        disableRipple
        onClick={() => onEdit(routine)}
        css={{
          display: "block",
          flexGrow: 1,
          minWidth: 0,
          padding: "0.7em 0.5em",
          borderRadius: "var(--radius-s)",
          textAlign: "start",
          // MUI 기본 글꼴 대신 앱의 글꼴을 쓴다.
          font: "inherit",
          opacity: enabled ? 1 : 0.6,
          "@media (hover: hover)": {
            "&:hover": { backgroundColor: "var(--background-modifier-hover)" },
          },
          "&&.Mui-focusVisible": {
            outline: "2px solid var(--interactive-accent)",
            outlineOffset: "-2px",
          },
        }}
      >
        <div dir="auto" css={[TEXT_CSS.medium, { overflowWrap: "anywhere" }]}>{routine.name}</div>
        <div css={[TEXT_CSS.description, { marginTop: "0.3em", overflowWrap: "anywhere" }]}>{details.join(" · ")}</div>
      </ButtonBase>
      <MenuComponent
        icon="ellipsis"
        ariaLabel={t("tasks.routine.options")}
        onMenuShow={m => onMenuShow(m, routine)}
        css={{ flexShrink: 0, width: "3em", color: "var(--text-faint)" }}
      />
    </div>
  );
}

// 다음 수행일. 1년 안에 없으면 비운다.
const statusText = (routine: Routine, today: Day): string[] => {
  if(!routine.properties.enabled) return [t("tasks.schedule.paused")];
  const next = RoutineEntity.nextDueDay(routine, today);
  if(!next) return [];
  const date = next.wholeDayDiff(today) <= 1 ? formatRelativeDay(next, today) : formatHeaderDate(next, next.year !== today.year);
  return [t("tasks.schedule.next", { date })];
}
