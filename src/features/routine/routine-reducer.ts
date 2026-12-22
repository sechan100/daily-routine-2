import { Routine, RoutineProperties } from "@entities/routine";
import { t } from "@shared/i18n";
import { Day } from "@shared/period/day";


export type RoutineReduceAction = 
{
  type: "SET_NAME",
  payload: string;
} | {
  type: "SET_PROPERTIES",
  payload: Partial<RoutineProperties>;
}

export interface RoutineReducer {
  (state: Routine, action: RoutineReduceAction): Routine;
}


export const routineReducer: RoutineReducer = (state, action) => {
  switch (action.type) {
    case 'SET_NAME':
      return {
        ...state,
        name: action.payload,
      }
    case 'SET_PROPERTIES':
      return {
        ...state,
        properties: repairHiddenInterval({
          ...state.properties,
          ...action.payload,
        })
      }
    default:
      throw new Error(`Unhandled action type: ${JSON.stringify(action)}`);
  }
};


const isValidIntervalDays = (days: number) => Number.isInteger(days) && days >= 1;

/**
 * 간격 입력칸을 비운 채 요일·날짜 반복으로 바꾸면 그 칸이 화면에서 사라져 사용자가 고칠 수 없다.
 * 고르지 않은 기준의 값도 루틴 파일에 저장되고 읽을 때 함께 검사하므로, 그대로 저장하면 루틴을 읽지 못한다. 기본값으로 되돌린다.
 */
const repairHiddenInterval = (p: RoutineProperties): RoutineProperties => {
  if(p.activeCriteria === "interval") return p;
  return {
    ...p,
    intervalDays: isValidIntervalDays(p.intervalDays) ? p.intervalDays : 1,
    intervalStart: Day.isValidFormat(p.intervalStart) ? p.intervalStart : Day.today().format(),
  };
}


/**
 * active criteria 설정이 루틴을 한 번도 수행하지 않게 되는지 검사한다.
 * @returns 저장할 수 없는 이유(사용자에게 보여줄 문구). 저장해도 되면 null
 */
export const getActiveCriteriaError = (p: RoutineProperties): string | null => {
  switch(p.activeCriteria){
    case "week": return p.daysOfWeek.length === 0 ? t("tasks.criteria.weekError") : null;
    case "month": return p.daysOfMonth.length === 0 ? t("tasks.criteria.monthError") : null;
    // 입력을 지우는 중간 상태는 NaN으로 들어오므로, 저장 시점에 여기서 걸러낸다.
    case "interval":
      if(!isValidIntervalDays(p.intervalDays)) return t("tasks.criteria.intervalError");
      // 날짜 입력칸을 비우면 빈 문자열이 들어온다.
      return Day.isValidFormat(p.intervalStart) ? null : t("tasks.criteria.intervalStartError");
  }
}
