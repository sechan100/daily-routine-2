import { NotePerformance } from "@entities/note";
import { accentTint } from "@shared/components/accent-tint";
import { Circle } from "@shared/components/Circle";
import React from "react";

const cleanPercentage = (percentage: number) => {
  const isNegativeOrNaN = !Number.isFinite(+percentage) || percentage < 0; // we can set non-numbers to 0 here
  const isTooHigh = percentage > 100;
  return isNegativeOrNaN ? 0 : (isTooHigh ? 100 : +percentage);
};


// 원 안에 한 줄로 들어가는 글자 수. 이를 넘는 글("12.31." 등)은 글자 크기를 줄여 원 밖으로 나가지 않게 한다.
const FULL_SIZE_TEXT_MAX_CHARS = 2;
const FULL_FONT_SIZE = 72;
const MIN_FONT_SIZE = 34;

const textFontSize = (text: string) => {
  const length = Array.from(text).length;
  if(length <= FULL_SIZE_TEXT_MAX_CHARS) return FULL_FONT_SIZE;
  return Math.max(MIN_FONT_SIZE, Math.floor(FULL_FONT_SIZE * FULL_SIZE_TEXT_MAX_CHARS / length * 1.25));
}

// 고리 안쪽에 채우는 원의 반지름. 고리와 사이를 띄운다.
const INNER_RADIUS = 69;


interface PercentageCircleProps {
  performance: NotePerformance;
  text: string;
  // 지금 보고 있는 날. 고리 안을 강조색으로 채운다.
  selected?: boolean;
  today?: boolean;
  // 아직 오지 않은 날. 채울 것이 없으므로 빈 고리를 그리지 않는다.
  future?: boolean;
  transition?: boolean;
  width?: string;
  className?: string;
}
export const PerformanceCircle = React.memo(({
  performance,
  width,
  className,
  text,
  selected = false,
  today = false,
  future = false,
  transition=true
}: PercentageCircleProps) => {
  const accomplishment = cleanPercentage(performance.accomplishment);
  const completion = cleanPercentage(performance.completion);
  const isPerfect = accomplishment === 100;
  const innerFill = selected ? "var(--interactive-accent)" : isPerfect ? accentTint(13) : null;
  const textColor = selected ? "var(--text-on-accent)"
    : today ? "var(--interactive-accent)"
    : future ? "var(--text-faint)"
    : "var(--text-normal)";
  return (
    <svg width={width??"100%"} viewBox="0 0 200 200" className={className}>
      <g transform="rotate(-90 100 100)" >
        <Circle transition={false} color={future ? "transparent" : "var(--background-modifier-border)"} percentage={100} />
        <Circle transition={transition} color={completion ? accentTint(35) : "transparent"} percentage={completion} />
        <Circle transition={transition} color={accomplishment ? "var(--interactive-accent)" : "transparent"} percentage={accomplishment} />
      </g>
      {innerFill && <circle cx={100} cy={100} r={INNER_RADIUS} fill={innerFill} />}
      <text
        x="50%"
        y="50%"
        textAnchor="middle"
        fontSize={textFontSize(text)}
        fontWeight={selected || today ? "var(--font-semibold)" : undefined}
        dominantBaseline="central"
        fill={textColor}
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {text}
      </text>
    </svg>
  );
});
