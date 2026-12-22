import { Task, TaskProgress, TaskState } from "@entities/note/domain/note.type";
import { Day } from "@shared/period/day";
import { RoutineHeatmap } from "../heatmap";

const weekStartDow = jest.fn(() => 1);
jest.mock("@app/settings/setting-provider", () => ({
  DR_SETTING: {
    weekStartDow: () => weekStartDow(),
  },
}));

const { createGrid, collectRecords } = RoutineHeatmap;

const task = (name: string, state: TaskState, progress?: TaskProgress, taskType: Task["taskType"] = "routine"): Task => ({
  elementType: "task",
  taskType,
  name,
  state,
  showOnCalendar: false,
  tags: [],
  ...(progress ? { progress } : {}),
});

afterEach(() => weekStartDow.mockReturnValue(1));


describe("RoutineHeatmap.createGrid", () => {
  // 2026-12-22는 화요일이다.
  const today = Day.fromString("2026-12-22");

  it("마지막 열은 오늘이 있는 주이고, 오늘 뒤의 칸은 없다", () => {
    const { cells } = createGrid(today, 3);
    expect(cells[0]).toEqual({ key: "2026-12-07", column: 0, row: 0 });
    expect(cells[cells.length - 1]).toEqual({ key: "2026-12-22", column: 2, row: 1 });
    expect(cells).toHaveLength(7 * 2 + 2);
  });

  it("주 시작 요일 설정을 따른다", () => {
    weekStartDow.mockReturnValue(0);
    const { cells } = createGrid(today, 1);
    expect(cells.map(c => c.key)).toEqual(["2026-12-20", "2026-12-21", "2026-12-22"]);
  });

  it("달 이름은 달이 바뀌는 열에 붙이고, 다음 이름이나 격자 끝에 너무 가까우면 뺀다", () => {
    // 첫 열은 10월 26일~11월 1일이라 '10월'과 '11월'이 같은 자리에 온다.
    const { months } = createGrid(today, 9);
    expect(months.map(m => [m.column, m.month.monthNum])).toEqual([[0, 11], [5, 12]]);
  });
});


describe("RoutineHeatmap.collectRecords", () => {
  it("완료한 날과 예정됐던 날을 나누고, 건너뛴 날과 다른 항목은 넣지 않는다", () => {
    const records = collectRecords([
      { day: Day.fromString("2026-12-17"), tasks: [task("Read", "accomplished")] },
      { day: Day.fromString("2026-12-18"), tasks: [task("Water", "accomplished", { count: 8, goal: 8 })] },
      { day: Day.fromString("2026-12-19"), tasks: [task("Water", "un-checked", { count: 2, goal: 8 })] },
      { day: Day.fromString("2026-12-20"), tasks: [task("Water", "failed")] },
      { day: Day.fromString("2026-12-21"), tasks: [task("Water", "skipped")] },
      { day: Day.fromString("2026-12-22"), tasks: [task("Water", "accomplished", undefined, "todo")] },
    ], "Water");
    expect(Object.fromEntries(records)).toEqual({
      "2026-12-18": { type: "done" },
      "2026-12-19": { type: "scheduled", ratio: 0.25 },
      "2026-12-20": { type: "scheduled", ratio: 0 },
    });
  });
});
