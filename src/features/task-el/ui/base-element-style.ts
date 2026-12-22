import { css } from "@emotion/react";
import { accentTint } from "@shared/components/accent-tint";


// 손가락으로 누르는 기기에서는 행을 더 높게 한다.
export const elementHeightStyle = css({
  height: 36,
  ".is-mobile &": {
    height: 44,
  },
});

export const rowRadius = "var(--radius-m)";

export const baseHeaderStyle = css({
  display: "flex",
  position: "relative",
  alignItems: "center",
  justifyContent: "space-between",
  borderRadius: rowRadius,
  transition: "background-color 120ms ease-out",
  "& *": {
    touchAction: "manipulation",
    userSelect: "none",
  },
  "&::after": {
    content: "''",
  },
  // hover는 터치 기기에서 탭 후 계속 남으므로 hover 가능한 포인터에서만 쓴다.
  "@media (hover: hover)": {
    "&:hover": {
      backgroundColor: "var(--background-modifier-hover)",
    },
  },
  "@media (prefers-reduced-motion: reduce)": {
    transition: "none",
  },
});

// 키보드 포커스 표시: MUI 기본 focus 배경/ripple 대신 accent outline을 쓴다.
export const focusRingStyle = css({
  "&&.Mui-focusVisible": {
    backgroundColor: "transparent",
    outline: "2px solid var(--interactive-accent)",
    outlineOffset: "-2px",
  },
});

export const pressedStyle = css({
  position: "relative",
  "&::after": {
    content: "''",
    position: "absolute",
    top: "0",
    left: "0",
    width: "100%",
    height: "100%",
    borderRadius: rowRadius,
    backgroundColor: "var(--background-modifier-active-hover)",
    transition: "ease-in 0.25s",
  }
});

export const dragReadyStyle = css({
  position: "relative",
  "&::after": {
    content: "''",
    position: "absolute",
    top: "0",
    left: "0",
    width: "100%",
    height: "100%",
    borderRadius: rowRadius,
    backgroundColor: accentTint(35),
  }
});

export const draggingStyle = css({
  position: "relative",
  "&::after": {
    content: "''",
    position: "absolute",
    top: "0",
    left: "0",
    width: "100%",
    height: "100%",
    borderRadius: rowRadius,
    backgroundColor: accentTint(35),
  }
});
