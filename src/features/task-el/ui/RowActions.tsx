/** @jsxImportSource @emotion/react */
import { css } from "@emotion/react";
import { Menu } from "obsidian";
import { OptionIcon } from "./OptionIcon";


const MENU_CLASS = "dr-row-menu";
const INFO_CLASS = "dr-row-info";

const rowActionsStyle = css({
  display: "flex",
  alignItems: "center",
  flexShrink: 0,
  paddingInlineEnd: 4,
  [`.${INFO_CLASS}`]: {
    display: "flex",
    // 메뉴 버튼에 포커스가 있을 때 정보를 숨길 수 있도록 DOM에서는 버튼을 앞에 두고, 화면에서는 정보를 앞에 둔다.
    order: -1,
    paddingInlineEnd: 6,
  },

  // 마우스를 쓰는 기기에서는 메뉴 버튼을 행에 올렸을 때만 보여주고, 그동안 정보가 자리를 내준다.
  // 터치 기기에서는 올려볼 수 없으므로 둘 다 늘 보여준다.
  "@media (hover: hover)": {
    display: "grid",
    justifyItems: "end",
    "& > *": {
      gridArea: "1 / 1",
      transition: "opacity 120ms ease-out",
    },
    [`.${MENU_CLASS}`]: {
      opacity: 0,
    },
    // 숨은 정보가 같은 자리의 메뉴 버튼을 가려 클릭을 가로채지 않게 한다.
    [`.${INFO_CLASS}`]: {
      pointerEvents: "none",
    },
    [`*:hover > & > .${MENU_CLASS}, & > .${MENU_CLASS}:focus-within`]: {
      opacity: 1,
    },
    [`*:hover > & > .${INFO_CLASS}, & > .${MENU_CLASS}:focus-within + .${INFO_CLASS}`]: {
      opacity: 0,
    },
  },
  "@media (prefers-reduced-motion: reduce)": {
    "& > *": {
      transition: "none",
    },
  },
});


interface RowActionsProps {
  menuLabel: string;
  onOptionMenu: (m: Menu) => void | Promise<void>;
  // 행 끝에 보여줄 정보(연속 기록 등)
  info?: React.ReactNode;
}
export const RowActions = ({ menuLabel, onOptionMenu, info }: RowActionsProps) => {
  return (
    <div css={rowActionsStyle}>
      <div className={MENU_CLASS}>
        <OptionIcon label={menuLabel} onOptionMenu={onOptionMenu} />
      </div>
      {info && <div className={INFO_CLASS}>{info}</div>}
    </div>
  )
}
