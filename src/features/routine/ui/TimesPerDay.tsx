/** @jsxImportSource @emotion/react */
import { MAX_TIMES_PER_DAY, Routine, RoutineProperties } from "@entities/routine";
import { Icon } from "@shared/components/Icon";
import { Modal } from "@shared/components/modal/styled";
import { formatNumber, t } from "@shared/i18n";


interface TimesPerDayProps {
  routine: Routine;
  setProperties: (properties: Partial<RoutineProperties>) => void;
}
/**
 * 루틴을 하루에 몇 번 하는지 정하는 옵션 컴포넌트
 */
export const TimesPerDay = ({ routine, setProperties }: TimesPerDayProps) => {
  const { timesPerDay } = routine.properties;
  return (
    <Modal.Section name={t("tasks.routine.timesPerDay")}>
      <div
        role="group"
        aria-label={t("tasks.routine.timesPerDay")}
        css={{
          display: "flex",
          alignItems: "center",
          gap: 4,
        }}
      >
        <StepButton
          icon="minus"
          label={t("tasks.routine.fewerTimes")}
          disabled={timesPerDay <= 1}
          onClick={() => setProperties({ timesPerDay: timesPerDay - 1 })}
        />
        <span
          aria-live="polite"
          css={{
            minWidth: "2em",
            textAlign: "center",
            fontSize: "var(--font-ui-medium)",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {formatNumber(timesPerDay)}
        </span>
        <StepButton
          icon="plus"
          label={t("tasks.routine.moreTimes")}
          disabled={timesPerDay >= MAX_TIMES_PER_DAY}
          onClick={() => setProperties({ timesPerDay: timesPerDay + 1 })}
        />
      </div>
    </Modal.Section>
  )
}


interface StepButtonProps {
  icon: string;
  label: string;
  disabled: boolean;
  onClick: () => void;
}
const StepButton = ({ icon, label, disabled, onClick }: StepButtonProps) => {
  return (
    <button
      type="button"
      className="clickable-icon"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      css={{
        width: 32,
        height: 32,
        justifyContent: "center",
        backgroundColor: "var(--background-modifier-hover)",
        "&:disabled": {
          opacity: 0.4,
          cursor: "default",
        },
        ".is-phone &": {
          width: 40,
          height: 40,
        },
      }}
    >
      <Icon icon={icon} />
    </button>
  )
}
