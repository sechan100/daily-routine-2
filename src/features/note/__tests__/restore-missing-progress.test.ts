import { RoutineNote, RoutineTask, TodoTask } from "@entities/note";
import { noteRepository } from "@entities/note/repository/note-repository";
import { Day } from "@shared/period/day";
import { restoreMissingProgress } from "../restore-missing-progress";

jest.mock("@app/settings/setting-provider", () => ({
  DR_SETTING: { weekStartDow: jest.fn(() => 1) },
}));
jest.mock("obsidian", () => ({ moment: jest.requireActual("moment") }));

let saved: RoutineNote;
jest.mock("@entities/note/repository/note-repository", () => ({
  noteRepository: {
    updateWith: jest.fn(async (_day: Day, mutate: (current: RoutineNote) => RoutineNote) => saved = mutate(saved)),
  },
}));
const loadAll = jest.fn();
jest.mock("@entities/routine", () => ({ routineRepository: { loadAll: () => loadAll() } }));

const routine = (name: string, partial?: Partial<RoutineTask>): RoutineTask => ({
  elementType: "task", taskType: "routine", name, state: "un-checked", showOnCalendar: false, tags: [], ...partial,
});
const todo = (name: string): TodoTask => ({
  elementType: "task", taskType: "todo", name, state: "un-checked", showOnCalendar: false, tags: [],
});
const open = (note: RoutineNote) => {
  saved = note;
  return restoreMissingProgress(note);
};

beforeEach(() => {
  jest.clearAllMocks();
  loadAll.mockResolvedValue([
    { name: "Water", properties: { timesPerDay: 8 } },
    { name: "Workout", properties: { timesPerDay: 1 } },
  ]);
});


describe("restoreMissingProgress", () => {
  it("이전 버전이 지운 목표를 오늘 노트에 되돌리고 저장한다", async () => {
    const note = await open({ day: Day.today(), children: [routine("Water"), routine("Workout")] });
    expect(note.children).toEqual([routine("Water", { progress: { count: 0, goal: 8 } }), routine("Workout")]);
    expect(saved).toEqual(note);
  });

  it("이미 완료한 기록은 완료로 남긴다", async () => {
    const note = await open({ day: Day.today(), children: [routine("Water", { state: "accomplished" })] });
    expect(note.children).toEqual([routine("Water", { state: "accomplished", progress: { count: 8, goal: 8 } })]);
  });

  it("되돌릴 것이 없으면 파일을 건드리지 않는다", async () => {
    const counted = { day: Day.today(), children: [routine("Water", { progress: { count: 3, goal: 8 } }), todo("Workout")] };
    expect(await open(counted)).toBe(counted);
    const past = { day: Day.today().clone(m => m.subtract(1, "day")), children: [routine("Water")] };
    expect(await open(past)).toBe(past);
    expect(noteRepository.updateWith).not.toHaveBeenCalled();
  });

  it("루틴을 읽지 못해도 노트는 그대로 연다", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    loadAll.mockRejectedValue(new Error("disk error"));
    const note = { day: Day.today(), children: [routine("Water")] };
    expect(await open(note)).toBe(note);
  });
});
