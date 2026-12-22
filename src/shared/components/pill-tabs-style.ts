import { css } from "@emotion/react";
import { accentTint } from "./accent-tint";


/**
 * 고른 탭을 밑줄 대신 옅은 강조색 알약으로 보여주는 MUI Tabs 모양. 아래쪽 탭과 달성 화면의 하위 탭이 함께 쓴다.
 */
export const pillTabsCss = css({
  minHeight: 0,
  "& .MuiTabs-indicator": {
    display: "none",
  },
  "& .MuiTabs-flexContainer": {
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
});

export const pillTabCss = css({
  "&&": {
    minWidth: 0,
    minHeight: 0,
    height: 32,
    gap: 6,
    padding: "0 14px",
    borderRadius: 16,
    boxShadow: "none",
    backgroundColor: "transparent",
    color: "var(--text-muted)",
    fontFamily: "inherit",
    fontSize: "var(--font-ui-smaller)",
    fontWeight: "var(--font-medium)",
    letterSpacing: "normal",
    textTransform: "none",
    opacity: 1,
    transition: "background-color 120ms ease-out, color 120ms ease-out",
    "@media (prefers-reduced-motion: reduce)": {
      transition: "none",
    },
  },
  "&& > .MuiTab-iconWrapper": {
    margin: 0,
  },
  "@media (hover: hover)": {
    "&&:hover": {
      backgroundColor: "var(--background-modifier-hover)",
    },
  },
  "&&.Mui-selected": {
    color: "var(--interactive-accent)",
    backgroundColor: accentTint(13),
  },
  // 키보드 focus는 MUI의 focus ripple 대신 얇은 테두리로 표시한다.
  "&&.Mui-focusVisible": {
    outline: "2px solid var(--background-modifier-border-focus)",
    outlineOffset: "-2px",
  },
});
