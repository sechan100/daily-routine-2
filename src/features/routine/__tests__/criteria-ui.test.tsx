import { DR_SETTING } from "@app/settings/setting-provider";
import { DayOfWeek } from "@shared/period/day";
import { setAppLanguageForTest } from "@shared/i18n/language";
import { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { IntervalOption } from "../ui/active-criteria-interval";
import { MonthOption } from "../ui/active-criteria-month";
import { WeekOption } from "../ui/active-criteria-week";

jest.mock("@app/settings/setting-provider", () => ({
  DR_SETTING: {
    weekStartDow: jest.fn(() => 1),
  },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const render = (node: React.ReactNode) => act(() => root.render(node));

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  setAppLanguageForTest(null);
  (DR_SETTING.weekStartDow as jest.Mock).mockReturnValue(1);
});


describe("WeekOption", () => {
  const labels = () => [...container.querySelectorAll("button")].map(b => b.textContent);

  it("영어: 월요일부터 짧은 요일 이름을 보여준다", () => {
    setAppLanguageForTest("en");
    render(<WeekOption daysOfWeek={[DayOfWeek.MON]} setProperties={jest.fn()} />);
    expect(labels()).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
  });

  it("한국어: 토요일 시작 주 설정을 따른다", () => {
    setAppLanguageForTest("ko");
    (DR_SETTING.weekStartDow as jest.Mock).mockReturnValue(6);
    render(<WeekOption daysOfWeek={[DayOfWeek.SAT]} setProperties={jest.fn()} />);
    expect(labels()).toEqual(["토", "일", "월", "화", "수", "목", "금"]);
    const first = container.querySelector("button");
    expect(first?.getAttribute("aria-label")).toBe("토요일");
    expect(first?.getAttribute("aria-pressed")).toBe("true");
  });

  it("아랍어: 짧은 이름이 단추를 넘치므로 한 글자 이름을 쓰고, 긴 이름은 aria-label에 둔다", () => {
    setAppLanguageForTest("ar");
    render(<WeekOption daysOfWeek={[DayOfWeek.MON]} setProperties={jest.fn()} />);
    const buttons = [...container.querySelectorAll("button")];
    const labels = buttons.map(b => b.textContent);
    expect(labels.every(text => Array.from(text ?? "").length === 1)).toBe(true);
    const monday = buttons[0];
    expect(Array.from(monday.getAttribute("aria-label") ?? "").length).toBeGreaterThan(3);
  });

  it("버튼을 누르면 요일 enum 값이 토글된다", () => {
    setAppLanguageForTest("ko");
    const setProperties = jest.fn();
    render(<WeekOption daysOfWeek={[DayOfWeek.MON]} setProperties={setProperties} />);
    act(() => container.querySelectorAll("button")[1].click());
    expect(setProperties).toHaveBeenCalledWith({ daysOfWeek: [DayOfWeek.MON, DayOfWeek.TUE] });
  });
});


describe("IntervalOption", () => {
  const interval = { intervalDays: 3, intervalUnit: "month", intervalStart: "2026-10-23" } as const;
  const sentence = () => [...(container.querySelector("label") as HTMLElement).childNodes].map(n => n.nodeName === "#text" ? n.textContent : n.nodeName);
  const unitSelect = () => container.querySelector("select") as HTMLSelectElement;
  const dateInput = () => container.querySelector("input[type='date']") as HTMLInputElement;
  // React가 관리하는 입력칸의 값을 사용자가 바꾼 것처럼 바꾼다.
  const change = (el: HTMLInputElement | HTMLSelectElement, value: string) => act(() => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value")?.set?.call(el, value);
    el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
  });

  it("영어: 'Every N months' 순서로 숫자와 단위를 보여준다", () => {
    setAppLanguageForTest("en");
    render(<IntervalOption {...interval} setProperties={jest.fn()} />);
    expect(sentence()).toEqual(["Every ", "INPUT", " ", "SELECT"]);
    expect(container.querySelector("input")?.value).toBe("3");
    expect(unitSelect().value).toBe("month");
    expect([...unitSelect().options].map(o => o.textContent)).toEqual(["days", "weeks", "months", "years"]);
  });

  it("영어: 간격이 1이면 단위를 단수로 쓴다", () => {
    setAppLanguageForTest("en");
    render(<IntervalOption {...interval} intervalDays={1} setProperties={jest.fn()} />);
    expect([...unitSelect().options].map(o => o.textContent)).toEqual(["day", "week", "month", "year"]);
  });

  it("문장은 dir=auto라 오른쪽에서 왼쪽으로 쓰는 앱에서도 영어 어순이 유지된다", () => {
    setAppLanguageForTest("en");
    render(<IntervalOption {...interval} setProperties={jest.fn()} />);
    expect(container.querySelector("label")?.getAttribute("dir")).toBe("auto");
  });

  it("한국어: 단위 뒤에 '마다'가 붙는다", () => {
    setAppLanguageForTest("ko");
    render(<IntervalOption {...interval} setProperties={jest.fn()} />);
    expect(sentence()).toEqual(["INPUT", " ", "SELECT", "마다"]);
    expect([...unitSelect().options].map(o => o.textContent)).toEqual(["일", "주", "개월", "년"]);
    expect(container.querySelectorAll("button")[0].textContent).toBe("오늘부터 시작");
  });

  it("단위와 시작일을 바꾸면 저장 형식의 값으로 올린다", () => {
    const setProperties = jest.fn();
    render(<IntervalOption {...interval} setProperties={setProperties} />);
    expect(dateInput().value).toBe("2026-10-23");
    change(unitSelect(), "year");
    expect(setProperties).toHaveBeenCalledWith({ intervalUnit: "year" });
    change(dateInput(), "2027-03-01");
    expect(setProperties).toHaveBeenCalledWith({ intervalStart: "2027-03-01" });
  });
});


describe("MonthOption", () => {
  it("영어: 마지막 날 버튼이 'Last day'이고 날짜 타일은 1~31이다", () => {
    setAppLanguageForTest("en");
    render(<MonthOption daysOfMonth={[1]} setProperties={jest.fn()} />);
    const buttons = [...container.querySelectorAll("button")].map(b => b.textContent);
    expect(buttons).toContain("Last day");
    expect(buttons.filter(text => /^\d+$/.test(text ?? "")).length).toBe(31);
  });

  it.each([0, 1, 6])("주 시작 요일 설정(%i)과 무관하게 앞쪽 빈 칸이 없다 (고정된 달이라 1일이 첫 칸이다)", (weekStart) => {
    (DR_SETTING.weekStartDow as jest.Mock).mockReturnValue(weekStart);
    setAppLanguageForTest("en");
    render(<MonthOption daysOfMonth={[1]} setProperties={jest.fn()} />);
    const firstTile = container.querySelector(".react-calendar__month-view__days > button") as HTMLElement;
    // react-calendar는 앞쪽 빈 칸을 첫 타일의 여백으로 만든다.
    expect(firstTile.style.marginLeft).toBe("");
  });

  it("한국어: 마지막 날 버튼이 '말일'이고, 누르면 0(마지막 날)이 토글된다", () => {
    setAppLanguageForTest("ko");
    const setProperties = jest.fn();
    render(<MonthOption daysOfMonth={[1]} setProperties={setProperties} />);
    const lastDay = [...container.querySelectorAll("button")].find(b => b.textContent === "말일");
    expect(lastDay).toBeDefined();
    act(() => lastDay?.click());
    expect(setProperties).toHaveBeenCalledWith({ daysOfMonth: [1, 0] });
  });
});
