/** @jsxImportSource @emotion/react */
import { NotePerformance } from "@entities/note";
import { Icon } from "@shared/components/Icon";
import { formatNumber, t } from "@shared/i18n";
import { MenuComponent } from "@shared/components/Menu";
import { Day } from "@shared/period/day";
import { Menu } from "obsidian";
import { noteDateLabel, relativeDayLabel } from "./day-label";


// 스켈레톤과 같은 높이를 쓰기 위해 고정한다.
export const NOTE_HEADER_HEIGHT = 60;

// 넓은 pane에서 헤더와 task 목록이 한없이 늘어나지 않도록 폭을 제한한다.
export const NOTE_CONTENT_MAX_WIDTH = "720px";

export const NOTE_PROGRESS_HEIGHT = 3;


interface NoteHeaderProps {
  day: Day;
  today: Day;
  performance: NotePerformance;
  className?: string;
  onGoToToday: () => void;
  onAddTodo: () => void;
  onMenuShow: (menu: Menu) => void;
}
export const NoteHeader = ({
  day,
  today,
  performance,
  className,
  onGoToToday,
  onAddTodo,
  onMenuShow,
}: NoteHeaderProps) => {
  const isToday = day.isSameDay(today);

  return (
    <div css={{
      boxSizing: "border-box",
      flexShrink: 0,
      width: "100%",
      maxWidth: NOTE_CONTENT_MAX_WIDTH,
      margin: "0 auto",
      padding: "0 14px",
    }}>
      <header
        className={className}
        css={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          boxSizing: "border-box",
          height: NOTE_HEADER_HEIGHT,
        }}
      >
        {/* 날짜는 두 줄로 고정해서, 날짜를 오가도 헤더 높이가 바뀌지 않고 좁은 사이드바에서도 버튼과 겹치지 않게 한다. */}
        <div css={{
          display: "flex",
          flexDirection: "column",
          gap: 2,
          flexGrow: 1,
          minWidth: 0,
          lineHeight: 1.3,
          whiteSpace: "nowrap",
        }}>
          <span css={{
            fontSize: "1.2em",
            fontWeight: "var(--font-semibold)",
            letterSpacing: "-0.01em",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}>
            {noteDateLabel(day, today)}
          </span>
          <span css={{
            fontSize: "var(--font-ui-smaller)",
            color: "var(--text-muted)",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}>
            <span css={isToday && { color: "var(--interactive-accent)", fontWeight: "var(--font-medium)" }}>
              {relativeDayLabel(day, today)}
            </span>
            {performance.totalTasks > 0 && <> · {progressLabel(performance)}</>}
          </span>
        </div>
        <div css={{
          display: "flex",
          alignItems: "center",
          flexShrink: 0,
          // 버튼 안쪽 여백만큼 당겨서 아이콘을 아래 진행 막대의 끝에 맞춘다.
          marginInlineEnd: -6,
        }}>
          {!isToday && (
            <button
              type="button"
              className="clickable-icon"
              aria-label={t("shell.action.goToToday")}
              onClick={onGoToToday}
              css={{
                color: "var(--interactive-accent)",
                fontSize: "var(--font-ui-smaller)",
                fontWeight: "var(--font-medium)",
              }}
            >
              {t("common.today")}
            </button>
          )}
          <Icon icon="plus" ariaLabel={t("shell.action.addTodo")} onClick={onAddTodo} />
          <MenuComponent icon="ellipsis-vertical" ariaLabel={t("shell.note.moreOptions")} onMenuShow={onMenuShow} />
        </div>
      </header>
      <ProgressBar percent={performance.accomplishment} />
    </div>
  )
}


const progressLabel = ({ accomplishedTasks, totalTasks }: NotePerformance): string => {
  if(accomplishedTasks === totalTasks) return t("shell.note.allDone");
  return t("shell.note.progress", { done: formatNumber(accomplishedTasks), total: formatNumber(totalTasks) });
}

// 같은 내용을 위의 글이 말해주므로 화면 낭독기에는 숨긴다.
const ProgressBar = ({ percent }: { percent: number }) => {
  return (
    <div
      aria-hidden
      css={{
        height: NOTE_PROGRESS_HEIGHT,
        borderRadius: NOTE_PROGRESS_HEIGHT / 2,
        backgroundColor: "var(--background-modifier-border)",
        overflow: "hidden",
      }}
    >
      <div
        style={{ width: `${percent}%` }}
        css={{
          height: "100%",
          borderRadius: "inherit",
          backgroundColor: "var(--interactive-accent)",
          transition: "width 250ms ease-out",
          "@media (prefers-reduced-motion: reduce)": {
            transition: "none",
          },
        }}
      />
    </div>
  )
}
