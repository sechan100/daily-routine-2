import { RoutineTask, TaskProgress, TaskState } from "../note.type";
import { TaskProgressEntity } from "../task-progress";

const { start, parse, changeState, advance, stepBack, restore } = TaskProgressEntity;

const task = (state: TaskState = "un-checked", progress?: TaskProgress): RoutineTask => ({
  elementType: "task",
  taskType: "routine",
  name: "Water",
  state,
  showOnCalendar: false,
  tags: [],
  ...(progress ? { progress } : {}),
});


describe("TaskProgressEntity.advance", () => {
  it("하루에 한 번 하는 task는 바로 완료된다", () => {
    expect(advance(task())).toEqual(task("accomplished"));
  });

  it("횟수를 채울 때까지는 끝나지 않은 채로 횟수만 늘고, 마지막 한 번에 완료된다", () => {
    let t = task("un-checked", start(3));
    t = advance(t);
    expect(t).toEqual(task("un-checked", { count: 1, goal: 3 }));
    t = advance(t);
    expect(t).toEqual(task("un-checked", { count: 2, goal: 3 }));
    t = advance(t);
    expect(t).toEqual(task("accomplished", { count: 3, goal: 3 }));
  });

  it("이미 끝난 task는 그대로 둔다", () => {
    for(const state of ["accomplished", "failed", "skipped"] as const){
      const done = task(state, { count: 3, goal: 3 });
      expect(advance(done)).toBe(done);
    }
  });
});


describe("TaskProgressEntity.stepBack", () => {
  it("한 번을 되돌리고, 0 아래로는 내려가지 않는다", () => {
    const one = task("un-checked", { count: 1, goal: 3 });
    const zero = stepBack(one);
    expect(zero).toEqual(task("un-checked", { count: 0, goal: 3 }));
    expect(stepBack(zero)).toBe(zero);
  });
});


describe("TaskProgressEntity.changeState", () => {
  it("완료로 바꾸면 횟수를 다 채우고, 완료를 해제하면 마지막 한 번만 되돌린다", () => {
    const done = changeState(task("un-checked", { count: 2, goal: 8 }), "accomplished");
    expect(done.progress).toEqual({ count: 8, goal: 8 });
    expect(changeState(done, "un-checked").progress).toEqual({ count: 7, goal: 8 });
  });

  it("실패·건너뜀으로 바꿨다가 해제해도 한 횟수가 남는다", () => {
    const failed = changeState(task("un-checked", { count: 2, goal: 8 }), "failed");
    expect(changeState(failed, "un-checked")).toEqual(task("un-checked", { count: 2, goal: 8 }));
  });
});


describe("TaskProgressEntity.parse", () => {
  it("노트에서 직접 체크를 바꿔 횟수와 어긋나면 체크를 따른다", () => {
    expect(parse("accomplished", 8, 3)).toEqual({ count: 8, goal: 8 });
    expect(parse("un-checked", 8, 8)).toEqual({ count: 7, goal: 8 });
  });

  it("횟수가 없거나 깨졌으면 0번으로, 목표가 없거나 깨졌으면 횟수를 세지 않는 task로 읽는다", () => {
    expect(parse("un-checked", 8, undefined)).toEqual({ count: 0, goal: 8 });
    expect(parse("un-checked", 8, -1)).toEqual({ count: 0, goal: 8 });
    for(const goal of [undefined, 1, 0, 2.5, "8"]) expect(parse("un-checked", goal, 3)).toBeUndefined();
  });
});


describe("TaskProgressEntity.restore: 루틴의 목표 횟수가 바뀌었을 때", () => {
  it("목표가 늘면 한 횟수를 유지한다", () => {
    expect(restore(task("un-checked", start(10)), task("un-checked", { count: 5, goal: 8 }))).toEqual(task("un-checked", { count: 5, goal: 10 }));
  });

  it("목표가 줄어 이미 채운 셈이 됐으면 완료가 된다", () => {
    expect(restore(task("un-checked", start(3)), task("un-checked", { count: 5, goal: 8 }))).toEqual(task("accomplished", { count: 3, goal: 3 }));
    expect(restore(task(), task("un-checked", { count: 5, goal: 8 }))).toEqual(task("accomplished"));
  });

  it("완료한 뒤 목표가 늘면 실제로 한 횟수만 남아 다시 끝내지 않은 task가 된다", () => {
    expect(restore(task("un-checked", start(8)), task("accomplished", { count: 3, goal: 3 }))).toEqual(task("un-checked", { count: 3, goal: 8 }));
  });

  it("목표를 줄였다가 되돌리면 원래 기록으로 돌아온다", () => {
    const record = task("un-checked", { count: 3, goal: 8 });
    const lowered = restore(task("un-checked", start(3)), record);
    expect(lowered).toEqual(task("accomplished", { count: 3, goal: 3 }));
    expect(restore(task("un-checked", start(8)), lowered)).toEqual(record);
  });

  it("횟수 없이 완료한 기록은 완료로 남는다", () => {
    expect(restore(task("un-checked", start(8)), task("accomplished"))).toEqual(task("accomplished", { count: 8, goal: 8 }));
  });

  it("실패·건너뜀은 목표가 바뀌어도 그대로다", () => {
    expect(restore(task("un-checked", start(3)), task("skipped", { count: 5, goal: 8 }))).toEqual(task("skipped", { count: 3, goal: 3 }));
  });

  it("아직 하지 않은 기록은 그대로 하지 않은 task다", () => {
    expect(restore(task("un-checked", start(8)), task())).toEqual(task("un-checked", { count: 0, goal: 8 }));
    expect(restore(task(), task("un-checked", { count: 0, goal: 8 }))).toEqual(task());
  });
});
