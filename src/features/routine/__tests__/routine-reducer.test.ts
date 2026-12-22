import { Routine, RoutineProperties } from "@entities/routine/domain/routine-type";
import { DayOfWeek } from "@shared/period/day";
import { RoutineEntity } from "@entities/routine/domain/routine";
import { getActiveCriteriaError, routineReducer } from "@features/routine/routine-reducer";

jest.mock("@app/settings/setting-provider", () => ({
  DR_SETTING: {
    weekStartDow: jest.fn(() => 1),
  },
}));

const makeProps = (props: Partial<RoutineProperties>): RoutineProperties => ({
  order: 0,
  group: "UNGROUPED",
  showOnCalendar: false,
  activeCriteria: "week",
  daysOfWeek: [DayOfWeek.MON],
  daysOfMonth: [1],
  intervalDays: 1,
  intervalUnit: "day",
  intervalStart: "2025-01-01",
  enabled: true,
  tags: [],
  timesPerDay: 1,
  ...props,
});

describe("getActiveCriteriaError", () => {
  it("요일을 하나도 고르지 않은 week 루틴은 저장할 수 없다", () => {
    expect(getActiveCriteriaError(makeProps({ activeCriteria: "week", daysOfWeek: [] }))).not.toBeNull();
    expect(getActiveCriteriaError(makeProps({ activeCriteria: "week", daysOfWeek: [DayOfWeek.SUN] }))).toBeNull();
  });

  it("날짜를 하나도 고르지 않은 month 루틴은 저장할 수 없다", () => {
    expect(getActiveCriteriaError(makeProps({ activeCriteria: "month", daysOfMonth: [] }))).not.toBeNull();
    // 0은 '마지막 날'이다.
    expect(getActiveCriteriaError(makeProps({ activeCriteria: "month", daysOfMonth: [0] }))).toBeNull();
  });

  it("활성 기준이 아닌 쪽의 비어 있는 값은 무시한다", () => {
    expect(getActiveCriteriaError(makeProps({ activeCriteria: "week", daysOfMonth: [] }))).toBeNull();
    expect(getActiveCriteriaError(makeProps({ activeCriteria: "month", daysOfWeek: [] }))).toBeNull();
  });

  it.each([NaN, 0, -1, 1.5])("interval 루틴의 intervalDays가 %p 이면 저장할 수 없다", (intervalDays) => {
    expect(getActiveCriteriaError(makeProps({ activeCriteria: "interval", intervalDays }))).not.toBeNull();
  });

  it("interval 루틴의 intervalDays가 1 이상의 정수면 저장할 수 있다", () => {
    expect(getActiveCriteriaError(makeProps({ activeCriteria: "interval", intervalDays: 3 }))).toBeNull();
  });
});

describe("routineReducer", () => {
  const change = (before: Partial<RoutineProperties>, payload: Partial<RoutineProperties>) => {
    return routineReducer({ name: "a", properties: makeProps(before) } as Routine, { type: "SET_PROPERTIES", payload }).properties;
  };

  it.each(["week", "month"] as const)("간격 입력칸을 비운 채 %s 반복으로 바꿔도 다시 읽을 수 있는 값으로 저장한다", (activeCriteria) => {
    const saved = change({ activeCriteria: "interval", intervalStart: "", intervalDays: NaN }, { activeCriteria });
    expect(getActiveCriteriaError(saved)).toBeNull();
    expect(RoutineEntity.validateRoutineProperties({ ...saved }).isOk()).toBe(true);
  });

  it("간격 반복을 고르고 있는 동안에는 비운 입력을 그대로 두고, 올바른 값은 기준을 바꿔도 유지한다", () => {
    expect(change({ activeCriteria: "interval" }, { intervalStart: "" }).intervalStart).toBe("");
    expect(change({ activeCriteria: "interval", intervalDays: 3 }, { activeCriteria: "week" })).toMatchObject({ intervalDays: 3, intervalStart: "2025-01-01" });
  });
});
