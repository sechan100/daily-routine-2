/** @jsxImportSource @emotion/react */
import { TaskState } from "@entities/note";
import { accentTint } from "@shared/components/accent-tint";
import { dr } from "@shared/utils/daily-routine-bem";
import { CSSObject } from "@emotion/react";
import React, { useRef } from "react";
import { CSSTransition } from "react-transition-group";


const bem = dr("task-cbx")

// CSSTransition이 붙이는 클래스(-enter, -enter-active, -exit, -exit-active)의 접두사
const MARK_CLASS = "dr-task-cbx-mark";
const MARK_ENTER_MS = 180;
const MARK_EXIT_MS = 120;

// CSSTransition의 nodeRef는 HTMLElement여야 하므로 svg를 span으로 감싸 애니메이션 대상으로 쓴다.
const CheckMarkWrapper = React.forwardRef<HTMLSpanElement, { children: React.ReactNode, size: number }>(
  ({ children, size }, ref) => {
    return (
      <span
        ref={ref}
        css={{
          // accomplished <-> failed가 바뀔 때 두 마크가 잠깐 겹치므로 서로 밀어내지 않게 띄운다.
          position: "absolute",
          inset: 0,
          margin: "auto",
          display: "block",
          width: size,
          height: size,
        }}
      >
        <svg
          viewBox="0 0 100 100"
          width={size}
          height={size}
          css={{
            display: "block",
            fill: "none",
            strokeLinecap: "round",
            strokeLinejoin: "round",
          }}
        >
          {children}
        </svg>
      </span>
    )
  }
)
CheckMarkWrapper.displayName = "CheckMarkWrapper";

const AccomplishCheckMark = () => {
  return (
    <polyline
      points="7 54 35 78 92 7"
      css={{
        strokeWidth: 15,
        stroke: "var(--text-on-accent)"
      }}
    />
  )
}

const FailedCheckMark = () => {
  const x = 15;
  const y = 100 - x;
  const color = "var(--text-error)";
  return (<>
    <polyline
      points={`${x} ${x} ${y} ${y}`}
      css={{
        strokeWidth: 15,
        stroke: color,
      }}
    />
    <polyline
      points={`${y} ${x} ${x} ${y}`}
      css={{
        strokeWidth: 15,
        stroke: color,
      }}
    />
  </>)
}

const SkippedCheckMark = () => {
  return (
    <polyline
      points="12 50 88 50"
      css={{
        strokeWidth: 15,
        stroke: "var(--text-muted)",
      }}
    />
  )
}



// 상자와 그 안의 표시 크기(px)
const BOX_SIZE = 17;
const MARK_SIZE = 10;

// 상자는 언제나 같은 크기로 남고, 채운 색과 표시만 상태에 따라 바뀐다.
const boxStateCss: Record<TaskState, CSSObject> = {
  "un-checked": {
    borderColor: "var(--checkbox-border-color)",
  },
  "accomplished": {
    borderColor: "var(--interactive-accent)",
    backgroundColor: "var(--interactive-accent)",
  },
  "failed": {
    borderColor: "transparent",
    backgroundColor: "color-mix(in srgb, var(--text-error) 16%, transparent)",
  },
  "skipped": {
    borderColor: "transparent",
    backgroundColor: "var(--background-modifier-border)",
  },
};


interface Props {
  state: TaskState;
  // 하루에 여러 번 하는 task를 지금까지 채운 비율(0~1). 상자를 아래에서부터 그만큼 채운다.
  ratio?: number;
  customAccomplishedSVG?: React.ReactNode;
  customFailedSVG?: React.ReactNode;
}
export const TaskCheckbox = ({
  state,
  ratio = 0,
  customAccomplishedSVG,
  customFailedSVG,
}: Props) => {
  // findDOMNode(StrictMode 경고)를 피하려고 CSSTransition에 노드를 직접 알려준다.
  const accomplishRef = useRef<HTMLSpanElement>(null);
  const failedRef = useRef<HTMLSpanElement>(null);
  const skippedRef = useRef<HTMLSpanElement>(null);
  return (
    <div
      className={bem("cbx")}
      css={[{
        display: "inline-block",
        position: "relative",
        boxSizing: "border-box",
        // 이름이 길어도 체크박스가 찌그러지지 않게
        flexShrink: 0,
        width: BOX_SIZE,
        height: BOX_SIZE,

        // checkbox style
        border: "1.5px solid",
        borderRadius: "5px",
        cursor: "pointer",
        transition: "border-color 120ms ease-out, background-color 120ms ease-out",

        // 체크: 살짝 튀어나왔다 자리잡는 pop-in, 해제: 빠르게 fade-out
        [`& .${MARK_CLASS}-enter`]: {
          transform: "scale(0.4)",
          opacity: 0,
        },
        [`& .${MARK_CLASS}-enter-active`]: {
          transform: "scale(1)",
          opacity: 1,
          transition: `transform ${MARK_ENTER_MS}ms cubic-bezier(.34, 1.56, .64, 1), opacity ${MARK_EXIT_MS}ms ease-out`,
        },
        [`& .${MARK_CLASS}-exit`]: {
          transform: "scale(1)",
          opacity: 1,
        },
        [`& .${MARK_CLASS}-exit-active`]: {
          transform: "scale(0.8)",
          opacity: 0,
          transition: `transform ${MARK_EXIT_MS}ms ease-out, opacity ${MARK_EXIT_MS}ms ease-out`,
        },

        "@media (prefers-reduced-motion: reduce)": {
          transition: "none",
          [`& .${MARK_CLASS}-enter-active, & .${MARK_CLASS}-exit-active`]: {
            transition: "none",
          },
        },
      }, boxStateCss[state], state === "un-checked" && ratio > 0 && {
        borderColor: "var(--interactive-accent)",
        backgroundImage: `linear-gradient(to top, ${accentTint(40)} ${ratio * 100}%, transparent ${ratio * 100}%)`,
      }]}
    >
      <CSSTransition
        nodeRef={accomplishRef}
        in={state === "accomplished"}
        timeout={{ enter: MARK_ENTER_MS, exit: MARK_EXIT_MS }}
        classNames={MARK_CLASS}
        unmountOnExit
      >
        <CheckMarkWrapper ref={accomplishRef} size={MARK_SIZE}>
          {customAccomplishedSVG ?? <AccomplishCheckMark />}
        </CheckMarkWrapper>
      </CSSTransition>
      <CSSTransition
        nodeRef={failedRef}
        in={state === "failed"}
        timeout={{ enter: MARK_ENTER_MS, exit: MARK_EXIT_MS }}
        classNames={MARK_CLASS}
        unmountOnExit
      >
        <CheckMarkWrapper ref={failedRef} size={MARK_SIZE}>
          {customFailedSVG ?? <FailedCheckMark />}
        </CheckMarkWrapper>
      </CSSTransition>
      <CSSTransition
        nodeRef={skippedRef}
        in={state === "skipped"}
        timeout={{ enter: MARK_ENTER_MS, exit: MARK_EXIT_MS }}
        classNames={MARK_CLASS}
        unmountOnExit
      >
        <CheckMarkWrapper ref={skippedRef} size={MARK_SIZE}>
          <SkippedCheckMark />
        </CheckMarkWrapper>
      </CSSTransition>
    </div>
  )
}
