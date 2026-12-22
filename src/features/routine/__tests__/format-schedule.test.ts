import { RoutineProperties } from "@entities/routine/domain/routine-type";
import { setAppLanguageForTest } from "@shared/i18n/language";
import { Day, DayOfWeek } from "@shared/period/day";
import { formatSchedule } from "../format-schedule";

jest.mock("@app/settings/setting-provider", () => ({
  DR_SETTING: {
    weekStartDow: jest.fn(() => 1),
  },
}));

const properties = (partial: Partial<RoutineProperties>): RoutineProperties => ({
  order: 0,
  group: "UNGROUPED",
  showOnCalendar: false,
  activeCriteria: "week",
  daysOfWeek: [],
  daysOfMonth: [],
  intervalDays: 1,
  intervalUnit: "day",
  intervalStart: "2026-01-01",
  enabled: true,
  tags: [],
  timesPerDay: 1,
  ...partial,
});
const inBoth = (partial: Partial<RoutineProperties>) => ["en", "ko"].map(language => {
  setAppLanguageForTest(language);
  return formatSchedule(properties(partial));
});

afterEach(() => setAppLanguageForTest(null));


describe("formatSchedule", () => {
  it("요일은 주 시작 요일 순서로 쓰고, 일곱 요일이면 매일로 줄인다", () => {
    expect(inBoth({ daysOfWeek: [DayOfWeek.SUN, DayOfWeek.FRI, DayOfWeek.MON] })).toEqual(["Mon, Fri, Sun", "월, 금, 일"]);
    expect(inBoth({ daysOfWeek: Day.getDaysOfWeek() })).toEqual(["Every day", "매일"]);
  });

  it("날짜는 오름차순으로 쓰고 마지막 날은 맨 뒤에 둔다", () => {
    expect(inBoth({ activeCriteria: "month", daysOfMonth: [0, 15, 1] })).toEqual(["Monthly on 1, 15, last day", "매월 1일, 15일, 말일"]);
  });

  it("원래 daysOfMonth 배열의 순서를 바꾸지 않는다", () => {
    const p = properties({ activeCriteria: "month", daysOfMonth: [15, 1] });
    formatSchedule(p);
    expect(p.daysOfMonth).toEqual([15, 1]);
  });

  it("하루에 여러 번 하는 루틴만 횟수를 덧붙인다", () => {
    expect(inBoth({ daysOfWeek: Day.getDaysOfWeek(), timesPerDay: 8 })).toEqual(["Every day · 8 times a day", "매일 · 하루 8번"]);
    expect(inBoth({ daysOfWeek: Day.getDaysOfWeek(), timesPerDay: 1 })).toEqual(["Every day", "매일"]);
  });

  it("간격은 단위와 단수·복수를 맞춘다", () => {
    expect(inBoth({ activeCriteria: "interval", intervalDays: 3, intervalUnit: "month" })).toEqual(["Every 3 months", "3개월마다"]);
    expect(inBoth({ activeCriteria: "interval", intervalDays: 1, intervalUnit: "year" })).toEqual(["Every year", "매년"]);
    expect(inBoth({ activeCriteria: "interval", intervalDays: 2, intervalUnit: "week" })).toEqual(["Every 2 weeks", "2주마다"]);
  });
});
