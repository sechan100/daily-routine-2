import { ActiveCriteria } from "./ui/ActiveCriteria";
import { TimesPerDay } from "./ui/TimesPerDay";

export const RoutineOption = Object.assign({}, {
  ActiveCriteria,
  TimesPerDay,
});
export * from "./routine-reducer";
export { formatSchedule } from "./format-schedule";