import { Day } from "@shared/period/day";
import { NoteEntity } from "../note";
import { RoutineNote, Task, TaskState } from "../note.type";

jest.mock("@app/settings/setting-provider", () => ({
  DR_SETTING: {
    weekStartDow: jest.fn(() => 1),
  },
}));

const note = (...states: TaskState[]): RoutineNote => ({
  day: Day.fromString("2025-01-15"),
  children: states.map((state, i): Task => ({
    elementType: "task",
    taskType: "routine",
    name: `t${i}`,
    state,
    showOnCalendar: false,
    tags: [],
  })),
});


describe("NoteEntity.getPerformance", () => {
  it("건너뛴 task는 하지 않기로 한 일이므로 전체에서 뺀다", () => {
    expect(NoteEntity.getPerformance(note("accomplished", "skipped"))).toMatchObject({
      totalTasks: 1,
      completedTasks: 1,
      completion: 100,
      accomplishment: 100,
    });
  });

  it("실패한 task는 전체에 남고 달성으로 세지 않는다", () => {
    expect(NoteEntity.getPerformance(note("accomplished", "failed", "un-checked", "un-checked"))).toMatchObject({
      totalTasks: 4,
      completion: 50,
      accomplishment: 25,
    });
  });

  it("모두 건너뛴 노트는 비율이 0이다 (NaN이 아니다)", () => {
    expect(NoteEntity.getPerformance(note("skipped"))).toMatchObject({ totalTasks: 0, completion: 0, accomplishment: 0 });
  });
});
