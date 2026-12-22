import { RoutineNote, RoutineTask, TaskState } from "@entities/note";
import { Day } from "@shared/period/day";
import { act, createElement } from "react";
import { createRoot, Root } from "react-dom/client";
import type { DayTasks } from "../streak";
import { useNoteHistory } from "../use-note-history";

const TODAY = "2025-01-13";
const YESTERDAY = "2025-01-12";

jest.mock("@app/settings/setting-provider", () => ({ DR_SETTING: { weekStartDow: jest.fn(() => 1) } }));
jest.mock("@shared/today/use-today", () => {
  const today = jest.requireActual<{ Day: typeof Day }>("@shared/period/day").Day.fromString("2025-01-13");
  return { useToday: (select: (s: { today: Day }) => unknown) => select({ today }) };
});

const handlers = new Set<(file: { path: string }) => void>();
jest.mock("@shared/utils/plugin-service-locator", () => ({
  plugin: () => ({ app: { vault: {
    on: (event: string, cb: (file: { path: string }) => void) => {
      if(event === "modify") handlers.add(cb);
      return cb;
    },
    offref: (cb: (file: { path: string }) => void) => handlers.delete(cb),
  } } }),
}));

const loadBetween = jest.fn();
const load = jest.fn();
jest.mock("@entities/note", () => ({
  NoteEntity: { flatten: (note: RoutineNote) => note.children },
  ROUTINE_ARCHIVE_PATH: (day: Day) => `notes/${day.format()}.md`,
  noteRepository: { loadBetween: () => loadBetween(), load: (day: Day) => load(day) },
}));

const note = (date: string, state: TaskState): RoutineNote => {
  const task: RoutineTask = { elementType: "task", taskType: "routine", name: "Workout", state, showOnCalendar: false, tags: [] };
  return { day: Day.fromString(date), children: [task] };
};
const modify = (date: string) => handlers.forEach(cb => cb({ path: `notes/${date}.md` }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root;
let history: DayTasks[] | null;
const Probe = () => {
  history = useNoteHistory();
  return null;
};
const mount = () => act(async () => { root.render(createElement(Probe)); });
const flush = (ms = 0) => act(async () => { await jest.advanceTimersByTimeAsync(ms); });
const states = () => history && Object.fromEntries(history.map(({ day, tasks }) => [day.format(), tasks[0].state]));

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  history = null;
  root = createRoot(document.createElement("div"));
});
afterEach(async () => {
  await act(async () => root.unmount());
  expect(handlers.size).toBe(0);
  jest.useRealTimers();
});


describe("useNoteHistory", () => {
  it("노트가 바뀌면 그날만 다시 읽는다", async () => {
    loadBetween.mockResolvedValue([note(YESTERDAY, "accomplished"), note(TODAY, "un-checked")]);
    await mount();
    load.mockResolvedValue(note(TODAY, "accomplished"));
    modify(TODAY);
    await flush(100);
    expect(load).toHaveBeenCalledTimes(1);
    expect(states()).toEqual({ [YESTERDAY]: "accomplished", [TODAY]: "accomplished" });
  });

  it("처음 읽는 동안 바뀐 노트도 다 읽은 뒤에 다시 읽어 반영한다", async () => {
    let finish: (notes: RoutineNote[]) => void = () => {};
    loadBetween.mockReturnValue(new Promise<RoutineNote[]>(resolve => { finish = resolve; }));
    await mount();
    load.mockResolvedValue(note(TODAY, "accomplished"));
    modify(TODAY);
    await flush(200);
    expect(history).toBeNull();
    // 바뀌기 전에 읽어 둔 내용으로 끝난다.
    finish([note(TODAY, "un-checked")]);
    await flush(200);
    expect(states()).toEqual({ [TODAY]: "accomplished" });
  });

  it("읽지 못하는 노트가 있어도 나머지 기록은 보여준다", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    loadBetween.mockRejectedValue(new Error("disk error"));
    load.mockImplementation(async (day: Day) => {
      if(day.format() === YESTERDAY) throw new Error("disk error");
      return day.format() === TODAY ? note(TODAY, "accomplished") : null;
    });
    await mount();
    await flush();
    expect(states()).toEqual({ [TODAY]: "accomplished" });
  });
});
