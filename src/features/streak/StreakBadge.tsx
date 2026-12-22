/** @jsxImportSource @emotion/react */
import { Icon } from "@shared/components/Icon";
import { formatNumber, t } from "@shared/i18n";


// 한 번은 이어진 기록이 아니므로 두 번째부터 보여준다.
const MIN_STREAK = 2;

interface StreakBadgeProps {
  count: number;
}
export const StreakBadge = ({ count }: StreakBadgeProps) => {
  if(count < MIN_STREAK) return null;
  return (
    <span
      role="img"
      aria-label={t("tasks.task.streak", { count: formatNumber(count) })}
      css={{
        display: "inline-flex",
        alignItems: "center",
        gap: 3,
        flexShrink: 0,
        lineHeight: 1,
        color: "var(--text-faint)",
        fontSize: "var(--font-ui-smaller)",
        fontVariantNumeric: "tabular-nums",
      }}
    >
      <Icon icon="flame" size="12px" />
      {formatNumber(count)}
    </span>
  )
}
