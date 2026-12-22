/** @jsxImportSource @emotion/react */
import { Tile } from "../model/types"
import { Circle } from "@shared/components/Circle";
import { calendarSkeletonCss } from "@shared/components/BaseCalendar";
import { formatFullDate, formatNumber, t } from "@shared/i18n";
import { Day } from "@shared/period/day";
import { Interpolation, Theme } from "@emotion/react";


// 이웃한 원끼리 붙지 않게 띄운다.
const TILE_GAP = 6;

const fillCss = {
  position: "absolute",
  inset: TILE_GAP / 2,
  width: `calc(100% - ${TILE_GAP}px)`,
  height: `calc(100% - ${TILE_GAP}px)`,
} as const;


type TileLook = {
  text: Interpolation<Theme>;
  // 원의 안쪽과 테두리. 없으면 그리지 않는다.
  fill?: string;
  ring?: string;
}

const toTileLook = (state: Tile["state"], isToday: boolean): TileLook => {
  switch(state){
    case "accomplished": return {
      text: { color: "var(--text-on-accent)", fontWeight: "var(--font-semibold)" },
      fill: "var(--interactive-accent)",
    };
    // 색을 구별하지 못해도 하지 않은 날과 가릴 수 있도록 숫자에 줄을 긋는다.
    case "failed": return {
      text: { color: "var(--text-muted)", textDecoration: "line-through" },
      ring: "color-mix(in srgb, var(--text-error) 45%, transparent)",
    };
    case "un-checked": return {
      text: { color: isToday ? "var(--interactive-accent)" : "var(--text-muted)" },
      ring: "var(--background-modifier-border)",
    };
    // 건너뛴 날은 예정이 없던 날과 구별되도록 안쪽만 옅게 채운다.
    case "skipped": return {
      text: { color: "var(--text-faint)" },
      fill: "var(--background-modifier-hover)",
    };
    case "inactive": return {
      text: { color: "var(--text-faint)" },
    };
  }
}


const toTileLabel = ({ day }: Tile, state: Tile["state"], progress: Tile["progress"]): string => {
  const name = formatFullDate(day);
  switch(state){
    case "accomplished": return t("stats.calendar.taskDone", { name });
    case "failed": return t("stats.calendar.taskFailed", { name });
    case "skipped": return t("stats.calendar.taskSkipped", { name });
    default: return progress ? `${name} ${formatNumber(progress.count)}/${formatNumber(progress.goal)}` : name;
  }
}


type Props = {
  tile: Tile;
  today: Day;
  // 행 높이. 너비가 좁으면 너비에, 높이가 모자라면 이 값에 맞춰 원 크기가 정해진다.
  maxHeight: number;
  loading?: boolean;
}
export const CalendarTile = ({
  tile,
  today,
  maxHeight,
  loading = false,
}: Props) => {
  const isToday = tile.day.isSameDay(today);
  // 루틴이 예정됐던 날 중 결과가 정해질 수 있는 날(오늘까지)만 강조한다.
  const isActive = !loading && tile.day.wholeDayDiff(today) <= 0;
  const state = isActive ? tile.state : "inactive";
  const look = toTileLook(state, isToday);
  const progress = state === "un-checked" ? tile.progress : undefined;
  
  return (
    <div css={[{
      position: "relative",
      width: "100%",
      aspectRatio: "1 / 1",
      minHeight: 0,
      maxHeight,
    }, loading && calendarSkeletonCss]}>
      {(look.fill || look.ring) && (
        <Circle
          css={fillCss}
          color={look.ring ?? "transparent"}
          percentage={100}
          transition={false}
          strokeWidth={10}
          fill={look.fill}
        />
      )}
      {progress && progress.count > 0 && (
        <Circle
          css={fillCss}
          color="var(--interactive-accent)"
          percentage={progress.count / progress.goal * 100}
          transition={false}
          strokeWidth={10}
          rotate={-90}
        />
      )}
      <div role="img" aria-label={toTileLabel(tile, state, progress)} css={[{
        ...fillCss,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        lineHeight: 1,
        fontSize: "var(--font-ui-small)",
        fontVariantNumeric: "tabular-nums",
      }, isToday && { fontWeight: "var(--font-semibold)" }, look.text]}>
        {formatNumber(tile.day.date)}
      </div>
    </div>
  )
}
