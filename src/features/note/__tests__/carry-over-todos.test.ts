import { NoteEntity, NoteElement, RoutineNote, RoutineTask, TaskGroup, TodoTask } from "@entities/note";
import { Day } from "@shared/period/day";
import { CARRY_OVER_WINDOW_DAYS, carryOverTodos, countUnfinishedTodos } from "../carry-over-todos";
import { resetCarriedOverDayForTest, resolveRoutineNote } from "../resolve-note";
import { DR_SETTING } from "@app/settings/setting-provider";
import { noteRepository } from "@entities/note/repository/note-repository";
import { parseRoutineNote, removeUnfinishedTodoLines, serializeRoutineNote, writeTasksSection } from "@entities/note/repository/serializer";
import { onTodosCarriedOver } from "../carry-over-todos";
import { Notice } from "obsidian";

jest.mock("@app/settings/setting-provider", () => ({
  DR_SETTING: {
    weekStartDow: jest.fn(() => 1),
    carryOverTodos: jest.fn(() => false),
  },
}));
jest.mock("obsidian", () => ({
  Notice: jest.fn(),
  moment: jest.requireActual("moment"),
}));

/** vault 대신 메모리에 노트 파일 내용을 둔다. updateWith는 실제 구현처럼 쓰는 순간의 노트에 mutate를 적용한다. */
const files = new Map<string, string>();
const read = (day: Day): RoutineNote | null => {
  const content = files.get(day.format());
  return content === undefined ? null : parseRoutineNote(day, content);
};
const failOnUpdate = new Set<string>();
jest.mock("@entities/note/repository/note-repository", () => ({
  noteRepository: {
    load: jest.fn(async (day: Day) => read(day)),
    loadBetween: jest.fn(async (start: Day, end: Day) => [...files.keys()].map(key => Day.fromString(key)).filter(day => day.isBetween(start, end, "day", "[]")).map(day => read(day))),
    persist: jest.fn(async (note: RoutineNote) => {
      if(files.has(note.day.format())) return false;
      files.set(note.day.format(), serializeRoutineNote(note));
      return true;
    }),
    updateWith: jest.fn(async (day: Day, mutate: (current: RoutineNote) => RoutineNote) => {
      if(failOnUpdate.has(day.format())) throw new Error("disk error");
      const current = read(day);
      if(!current) return null;
      const next = mutate(current);
      files.set(day.format(), writeTasksSection(files.get(day.format()) ?? "", next));
      return next;
    }),
    removeUnfinishedTodos: jest.fn(async (day: Day, names: string[]) => {
      if(failOnUpdate.has(day.format())) throw new Error("disk error");
      files.set(day.format(), removeUnfinishedTodoLines(day, files.get(day.format()) ?? "", names));
    }),
  },
}));
jest.mock("@entities/routine-to-note/RoutineNoteCreator", () => ({
  RoutineNoteCreator: { withLoadFromRepositoryAsync: jest.fn(async () => ({ create: (day: Day) => ({ day, children: [] }) })) },
}));

const todo = (name: string, partial?: Partial<TodoTask>): TodoTask => ({
  elementType: "task", taskType: "todo", name, state: "un-checked", showOnCalendar: true, tags: [], ...partial,
});
const routine = (name: string, partial?: Partial<RoutineTask>): RoutineTask => ({
  elementType: "task", taskType: "routine", name, state: "un-checked", showOnCalendar: false, tags: [], ...partial,
});
const group = (name: string, ...children: TaskGroup["children"]): TaskGroup => ({ elementType: "group", name, children, isOpen: true });

const today = Day.today();
const ago = (days: number) => today.clone(m => m.subtract(days, "day"));
const put = (day: Day, ...children: NoteElement[]) => files.set(day.format(), serializeRoutineNote({ day, children }));
const namesOn = (day: Day) => NoteEntity.flatten(read(day) as RoutineNote).map(t => t.name);

beforeEach(() => {
  files.clear();
  failOnUpdate.clear();
  resetCarriedOverDayForTest();
  jest.spyOn(console, "error").mockImplementation(() => undefined);
  (DR_SETTING.carryOverTodos as jest.Mock).mockReturnValue(false);
});


describe("carryOverTodos", () => {
  it("지난 노트의 끝내지 못한 todo만 오래된 것부터 오늘 노트 맨 앞으로 옮긴다", async () => {
    put(ago(1), todo("어제 할 일"), todo("끝낸 일", { state: "accomplished" }), todo("실패한 일", { state: "failed" }), todo("건너뛴 일", { state: "skipped" }), routine("운동"));
    put(ago(3), group("집안일", todo("빨래")));
    put(today, routine("운동"));

    const result = await carryOverTodos(today);

    expect(result.moved).toEqual(["빨래", "어제 할 일"]);
    expect(namesOn(today)).toEqual(["빨래", "어제 할 일", "운동"]);
    expect(namesOn(ago(1))).toEqual(["끝낸 일", "실패한 일", "건너뛴 일", "운동"]);
    expect(namesOn(ago(3))).toEqual([]);
  });

  it("todo의 본문·태그·캘린더 표시 값을 그대로 옮긴다", async () => {
    const original = todo("장보기", { body: ["\t- 우유"], tags: ["home"], showOnCalendar: false });
    put(ago(1), original);
    put(today);
    await carryOverTodos(today);
    expect(read(today)?.children).toEqual([original]);
  });

  it("오늘 노트에 같은 이름의 task가 있으면 옮기지 않고 원래 노트에 남긴다", async () => {
    put(ago(1), todo("운동"), todo("빨래"));
    put(today, routine("운동"));
    const result = await carryOverTodos(today);
    expect(result).toEqual({ moved: ["빨래"], kept: ["운동"], notRemovedDays: [] });
    expect(namesOn(ago(1))).toEqual(["운동"]);
    expect(namesOn(today)).toEqual(["빨래", "운동"]);
  });

  it("이름이 같은 todo가 여러 날에 있으면 오래된 것 하나만 옮기고 나머지는 남긴다", async () => {
    put(ago(2), todo("빨래", { body: ["\t- 이불"] }));
    put(ago(1), todo("빨래", { body: ["\t- 수건"] }));
    put(today);
    const result = await carryOverTodos(today);
    expect(result).toEqual({ moved: ["빨래"], kept: ["빨래"], notRemovedDays: [] });
    expect(NoteEntity.findTask(read(today) as RoutineNote, "빨래")?.body).toEqual(["\t- 이불"]);
    expect(namesOn(ago(2))).toEqual([]);
    expect(namesOn(ago(1))).toEqual(["빨래"]);
  });

  it("같은 이름의 루틴 task는 건드리지 않는다", async () => {
    put(ago(1), routine("독서"), todo("독서"));
    put(today);
    await carryOverTodos(today);
    expect(read(ago(1))?.children).toEqual([routine("독서")]);
  });

  it("오늘 노트 파일이 없으면 만들고 옮긴다", async () => {
    put(ago(1), todo("빨래"));
    await carryOverTodos(today);
    expect(namesOn(today)).toEqual(["빨래"]);
  });

  it("옮길 것이 없으면 오늘 노트 파일을 만들지 않는다", async () => {
    put(ago(1), todo("빨래", { state: "accomplished" }));
    expect(await carryOverTodos(today)).toEqual({ moved: [], kept: [], notRemovedDays: [] });
    expect(files.has(today.format())).toBe(false);
  });

  it("정해진 기간보다 오래된 노트와 오늘 이후의 노트는 보지 않는다", async () => {
    put(ago(CARRY_OVER_WINDOW_DAYS + 1), todo("오래된 일"));
    put(ago(CARRY_OVER_WINDOW_DAYS), todo("경계의 일"));
    put(ago(-1), todo("내일 할 일"));
    put(today, todo("오늘 할 일"));
    expect(await countUnfinishedTodos(today)).toBe(1);
    expect((await carryOverTodos(today)).moved).toEqual(["경계의 일"]);
  });

  it("오늘 노트에 쓰지 못하면 지난 노트에서 지우지 않는다", async () => {
    put(ago(1), todo("빨래"));
    put(today);
    failOnUpdate.add(today.format());
    await expect(carryOverTodos(today)).rejects.toThrow("disk error");
    expect(namesOn(ago(1))).toEqual(["빨래"]);
  });

  it("지난 노트 하나에서 지우지 못해도 나머지 노트는 계속 처리한다", async () => {
    put(ago(2), todo("빨래"));
    put(ago(1), todo("장보기"));
    put(today);
    failOnUpdate.add(ago(2).format());
    const { notRemovedDays } = await carryOverTodos(today);
    expect(namesOn(today)).toEqual(["빨래", "장보기"]);
    expect(namesOn(ago(1))).toEqual([]);
    expect(notRemovedDays.map(d => d.format())).toEqual([ago(2).format()]);
  });

  it("todo 아래에 이어 쓴 일기는 그날의 노트에 남긴다", async () => {
    const lines = (...l: string[]) => l.join("\n");
    put(ago(1), routine("운동"), todo("장보기", { body: ["\t- 우유", "", "### 일기", "좋은 하루였다."] }));
    put(today, routine("운동"));
    await carryOverTodos(today);
    expect(read(today)?.children).toEqual([todo("장보기", { body: ["\t- 우유"] }), routine("운동")]);
    expect(files.get(ago(1).format())).toContain(lines("### 일기", "좋은 하루였다."));
    expect(files.get(ago(1).format())).not.toContain("우유");
  });

  it("옮긴 것이 있을 때만 구독자에게 알린다", async () => {
    const onCarried = jest.fn();
    const off = onTodosCarriedOver(onCarried);
    put(today);
    await carryOverTodos(today);
    expect(onCarried).not.toHaveBeenCalled();
    put(ago(1), todo("빨래"));
    await carryOverTodos(today);
    expect(onCarried).toHaveBeenCalledTimes(1);
    off();
  });
});


describe("resolveRoutineNote: 자동으로 가져오기", () => {
  it("설정이 꺼져 있으면 오늘 노트를 만들어도 옮기지 않는다", async () => {
    put(ago(1), todo("빨래"));
    expect(NoteEntity.flatten(await resolveRoutineNote(today))).toEqual([]);
    expect(namesOn(ago(1))).toEqual(["빨래"]);
  });

  it("설정이 켜져 있으면 오늘 노트를 처음 만들 때 옮긴 노트를 돌려준다", async () => {
    (DR_SETTING.carryOverTodos as jest.Mock).mockReturnValue(true);
    put(ago(1), todo("빨래"));
    expect(NoteEntity.flatten(await resolveRoutineNote(today)).map(t => t.name)).toEqual(["빨래"]);
  });

  it("어제 미뤄 둔 todo 때문에 오늘 노트가 미리 만들어져 있어도 옮긴다", async () => {
    (DR_SETTING.carryOverTodos as jest.Mock).mockReturnValue(true);
    put(ago(1), todo("빨래"));
    put(today, todo("미뤄 둔 일"));
    expect(NoteEntity.flatten(await resolveRoutineNote(today)).map(t => t.name)).toEqual(["빨래", "미뤄 둔 일"]);
  });

  it("하루에 한 번만 옮기고, 다른 날의 노트를 열 때는 옮기지 않는다", async () => {
    (DR_SETTING.carryOverTodos as jest.Mock).mockReturnValue(true);
    put(ago(2), todo("빨래"));
    await resolveRoutineNote(ago(1));
    expect(namesOn(ago(2))).toEqual(["빨래"]);
    await resolveRoutineNote(today);
    expect(namesOn(today)).toEqual(["빨래"]);
    put(ago(2), todo("일부러 지난 날에 적은 일"));
    await resolveRoutineNote(today);
    expect(namesOn(ago(2))).toEqual(["일부러 지난 날에 적은 일"]);
  });

  it("가져오는 도중에 오늘 노트를 또 열어도 옮긴 뒤의 노트를 돌려준다", async () => {
    (DR_SETTING.carryOverTodos as jest.Mock).mockReturnValue(true);
    put(ago(1), todo("빨래"));
    put(today, todo("오늘 할 일"));
    const notes = await Promise.all([resolveRoutineNote(today), resolveRoutineNote(today)]);
    for(const note of notes) expect(NoteEntity.flatten(note).map(t => t.name)).toEqual(["빨래", "오늘 할 일"]);
  });

  it("지난 노트에서 지우지 못하면 양쪽에 남았다고 알린다", async () => {
    (DR_SETTING.carryOverTodos as jest.Mock).mockReturnValue(true);
    (Notice as unknown as jest.Mock).mockClear();
    put(ago(1), todo("빨래"));
    put(today);
    failOnUpdate.add(ago(1).format());
    await resolveRoutineNote(today);
    expect(Notice).toHaveBeenCalledTimes(2);
  });

  it("옮기지 못해도 오늘 노트는 연다", async () => {
    (DR_SETTING.carryOverTodos as jest.Mock).mockReturnValue(true);
    put(ago(1), todo("빨래"));
    failOnUpdate.add(today.format());
    expect((await resolveRoutineNote(today)).day.isSameDay(today)).toBe(true);
    expect(noteRepository.persist).toHaveBeenCalled();
    expect(namesOn(ago(1))).toEqual(["빨래"]);
  });
});
