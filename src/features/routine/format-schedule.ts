import { RoutineProperties } from "@entities/routine";
import { formatDayOfWeek, formatNumber, t } from "@shared/i18n";
import { Day } from "@shared/period/day";


/**
 * 루틴의 반복 설정을 한 줄로 요약한다. en "Every 3 months", "Mon, Wed, Fri" / ko "3개월마다", "월, 수, 금"
 * 하루에 여러 번 하는 루틴이면 횟수를 덧붙인다. en "Every day · 8 times a day" / ko "매일 · 하루 8번"
 */
export const formatSchedule = (p: RoutineProperties): string => {
  const days = formatDays(p);
  return p.timesPerDay > 1 ? `${days} · ${t("tasks.schedule.timesPerDay", { count: formatNumber(p.timesPerDay) })}` : days;
}

const formatDays = (p: RoutineProperties): string => {
  switch(p.activeCriteria){
    case "week": {
      const days = Day.getDaysOfWeek().filter(dow => p.daysOfWeek.includes(dow));
      return days.length === 7 ? t("tasks.schedule.day_one") : days.map(dow => formatDayOfWeek(dow)).join(", ");
    }
    case "month": {
      // 0은 그 달의 마지막 날이므로 맨 뒤에 둔다.
      const days = p.daysOfMonth.filter(d => d !== 0).sort((a, b) => a - b)
      .map(d => t("tasks.schedule.dayOfMonth", { day: formatNumber(d) }));
      if(p.daysOfMonth.includes(0)) days.push(t("tasks.schedule.lastDay"));
      return t("tasks.schedule.monthDays", { days: days.join(", ") });
    }
    case "interval":
      return p.intervalDays === 1
        ? t(`tasks.schedule.${p.intervalUnit}_one`)
        : t(`tasks.schedule.${p.intervalUnit}_other`, { count: formatNumber(p.intervalDays) });
  }
}
