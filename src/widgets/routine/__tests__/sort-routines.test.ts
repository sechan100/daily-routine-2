import { Routine, RoutineGroup } from "@entities/routine/domain/routine-type";
import { sortRoutines } from "../sort-routines";

const routine = (name: string, order: number, group = "UNGROUPED"): Routine => ({
  routineElementType: "routine",
  name,
  properties: {
    order,
    group,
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
  },
});
const group = (name: string, order: number): RoutineGroup => ({ routineElementType: "routine-group", name, properties: { order } });
const names = (routines: Routine[]) => routines.map(r => r.name);


describe("sortRoutines", () => {
  it("그룹 안의 루틴은 그룹의 자리에 모이고, 그 안에서는 자기 순서를 따른다", () => {
    const routines = [routine("물 마시기", 2), routine("스트레칭", 1, "아침"), routine("세수", 0, "아침"), routine("독서", 0)];
    expect(names(sortRoutines(routines, [group("아침", 1)]))).toEqual(["독서", "세수", "스트레칭", "물 마시기"]);
  });

  it("없는 그룹을 가리키는 루틴은 그룹이 없는 루틴처럼 자기 순서를 따른다", () => {
    const routines = [routine("운동", 2, "지운 그룹"), routine("독서", 1), routine("일기", 3)];
    expect(names(sortRoutines(routines, []))).toEqual(["독서", "운동", "일기"]);
  });

  it("받은 배열은 바꾸지 않는다", () => {
    const routines = [routine("b", 1), routine("a", 0)];
    sortRoutines(routines, []);
    expect(names(routines)).toEqual(["b", "a"]);
  });
});
