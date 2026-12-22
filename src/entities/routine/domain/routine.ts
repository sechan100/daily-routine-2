import { Day, DayOfWeek } from "@shared/period/day";
import { validateObsidianFileTitle } from "@shared/utils/validate-obsidian-file-title";
import { keys } from "es-toolkit/compat";
import { err, ok, Result } from "neverthrow";
import { INTERVAL_UNITS, MAX_TIMES_PER_DAY, Routine, RoutineProperties } from "./routine-type";


type NameValidationArgs = {
  name: string;
  existingNames: string[];
}
const validateName = ({
  name: name0,
  existingNames
}: NameValidationArgs): Result<string, string> => {
  return validateObsidianFileTitle(name0)
  .andThen(name1 => {
    return existingNames.includes(name1) ? err('duplicated') : ok(name1);
  });
}

// 사용자에게 보여줄 문구는 호출하는 쪽(UI)이 code로 만든다.
export type TagError = {
  code: 'not-string' | 'empty' | 'whitespace' | 'reserved-char';
  tag: string;
}

/**
 * tag들을 정규화(앞의 '#' 제거, trim)하고 검증한다. 중복은 제거된다.
 */
const validateTags = (tags0: unknown[]): Result<string[], TagError> => {
  const tags: string[] = [];
  for(const t of tags0){
    if(typeof t !== 'string') return err({ code: 'not-string', tag: String(t) });
    const tag = t.trim().replace(/^#+/, '');
    if(tag === '') return err({ code: 'empty', tag });
    if(/\s/.test(tag)) return err({ code: 'whitespace', tag });
    if(tag.includes('%')) return err({ code: 'reserved-char', tag });
    if(!tags.includes(tag)) tags.push(tag);
  }
  return ok(tags);
}

/**
 * @param frontmatter frontmatter를 해석한 js object
 */
const validateRoutineProperties = (frontmatter: unknown): Result<RoutineProperties, string> => {
  if(typeof frontmatter !== 'object'){
    return err('Internal error: Invalid frontmatter format');
  }
  const p = frontmatter as Record<string, unknown>;

  if(
    'order' in p &&
    typeof p.order === 'number'
  ){
    if(p.order < 0) return err("Order must be a non-negative integer.");
  } else {
    return err("property 'order' is missing or not a number.");
  }

  if(
    'group' in p &&
    typeof p.group === 'string'
  ){
    //
  } else {
    return err("property 'group' is missing or not a existing group name.");
  }

  if(
    'showOnCalendar' in p && 
    typeof p.showOnCalendar === 'boolean'
  ){
    //
  } else {
    return err("property 'showOnCalendar' is missing or not a boolean.");
  }

  if(
    'activeCriteria' in p &&
    typeof p.activeCriteria === 'string'
  ){
    if(!["week", "month", "interval"].includes(p.activeCriteria)) return err("property 'activeCriteria' must be one of 'week', 'month', or 'interval'");
  } else {
    return err("property 'activeCriteria' is missing or not a string.");
  }

  if(
    'daysOfWeek' in p &&
    Array.isArray(p.daysOfWeek)
  ){
    for(const d of p.daysOfWeek){
      if(!keys(DayOfWeek).includes(d)) return err(`Invalid property 'dayOfWeek': ${d}`);
    }
  } else {
    return err("property 'daysOfWeek' is missing or not an array of dayOfWeek.");
  }

  if(
    'daysOfMonth' in p &&
    Array.isArray(p.daysOfMonth)
  ){
    for(const d of p.daysOfMonth){
      if(typeof d !== 'number') return err(`property 'DayOfMonth' must be a number: ${d}`);
      if(d < 0 || d > 31) return err(`property 'DayOfMonth' must be between 0 and 31: ${d}`);
    }
  } else {
    return err("property 'daysOfMonth' is missing or not an array of number.");
  }

  if('intervalDays' in p){
    if(
      typeof p.intervalDays !== 'number' ||
      !Number.isInteger(p.intervalDays) ||
      p.intervalDays < 1
    ) return err("property 'intervalDays' must be an integer greater than or equal to 1.");
  } else {
    // 구버전 루틴 파일에는 존재하지 않는 property이므로 기본값으로 채운다.
    p.intervalDays = 1;
  }

  if('intervalUnit' in p){
    if(!(INTERVAL_UNITS as readonly unknown[]).includes(p.intervalUnit)) return err(`property 'intervalUnit' must be one of ${INTERVAL_UNITS.join(", ")}.`);
  } else {
    // 구버전 루틴 파일에는 존재하지 않는 property이므로 기본값으로 채운다.
    p.intervalUnit = "day";
  }

  if('intervalStart' in p){
    // yaml 파서가 날짜를 Date 객체로 해석하는 경우를 보정한다. yaml의 날짜(시각 없음)는 UTC 자정이므로,
    // 로컬 시각으로 읽으면 UTC보다 서쪽(미주 등)에서는 하루 앞당겨진다. UTC 기준 연월일을 그대로 쓴다.
    if(p.intervalStart instanceof Date) p.intervalStart = p.intervalStart.toISOString().slice(0, 10);
    if(
      typeof p.intervalStart !== 'string' ||
      !Day.isValidFormat(p.intervalStart)
    ) return err("property 'intervalStart' must be a valid 'YYYY-MM-DD' date string.");
    // 이전 버전이 앱 언어의 숫자로 저장한 값('٢٠٢٦-١٠-٢٣')은 아라비아 숫자로 맞춘다. 다음에 루틴을 저장할 때 파일도 고쳐진다.
    p.intervalStart = Day.fromString(p.intervalStart).format();
  } else {
    // 구버전 루틴 파일에는 존재하지 않는 property이므로 기본값으로 채운다.
    p.intervalStart = Day.today().format();
  }

  if(
    'enabled' in p &&
    typeof p.enabled === 'boolean'
  ){
    //
  } else {
    return err("property 'enabled' is missing or not a boolean.");
  }

  if('tags' in p){
    if(!Array.isArray(p.tags)) return err("property 'tags' must be an array of string.");
    const tagsValidation = validateTags(p.tags);
    if(tagsValidation.isErr()) return err(`Invalid property 'tags': ${tagsValidation.error.code} ('${tagsValidation.error.tag}')`);
    p.tags = tagsValidation.value;
  } else {
    // 구버전 루틴 파일에는 존재하지 않는 property이므로 기본값으로 채운다.
    p.tags = [];
  }

  if(p.timesPerDay !== undefined && p.timesPerDay !== null){
    if(
      typeof p.timesPerDay !== 'number' ||
      !Number.isInteger(p.timesPerDay) ||
      p.timesPerDay < 1 ||
      p.timesPerDay > MAX_TIMES_PER_DAY
    ) return err(`property 'timesPerDay' must be an integer between 1 and ${MAX_TIMES_PER_DAY}.`);
  } else {
    // 구버전 루틴 파일에는 존재하지 않는 property이고, Obsidian 속성 창에서 값을 지우면 null이 된다. 둘 다 하루 한 번으로 본다.
    p.timesPerDay = 1;
  }

  return ok(p as RoutineProperties);
}

/**
 * intervalStart로부터 intervalDays(단위는 intervalUnit) 간격마다 돌아오는 날인지. 시작일 당일을 포함하고, 시작일 이전은 아니다.
 * 월·년 단위는 시작일과 같은 날짜에 돌아오며, 그 달에 그 날짜가 없으면(31일, 2월 29일) 그 달의 마지막 날로 한다.
 */
const isOnInterval = (p: RoutineProperties, day: Day): boolean => {
  const start = Day.fromString(p.intervalStart);
  const dayDiff = day.wholeDayDiff(start);
  if(dayDiff < 0) return false;

  switch(p.intervalUnit){
    case "day": return dayDiff % p.intervalDays === 0;
    case "week": return dayDiff % (p.intervalDays * 7) === 0;
    case "month":
    case "year": {
      const months = p.intervalUnit === "year" ? p.intervalDays * 12 : p.intervalDays;
      const monthDiff = (day.year - start.year) * 12 + (day.month - start.month);
      return monthDiff % months === 0 && day.date === Math.min(start.date, day.daysInMonth());
    }
  }
}

/**
 * routine의 여러 properties들을 분석하여, day에 루틴을 수행해야하는지의 여부를 반환한다.
 */
const isDueTo = (routine: Routine, day: Day): boolean => {
  const p = routine.properties;

  if(!p.enabled) return false;

  if(p.activeCriteria === "month"){
    const days = Array.from(p.daysOfMonth);
    // 0이 존재하는 경우, 0을 매개받은 day의 달의 마지막 날짜로 치환한다.
    if(days.contains(0)) {
      const lastDayOfMonth = day.daysInMonth();
      days.remove(0);
      days.push(lastDayOfMonth);
    }
    if(!days.contains(day.date)) return false;
  }
  else if(p.activeCriteria === "week") {
    if(!p.daysOfWeek.contains(day.dow)) return false;
  }
  else if(p.activeCriteria === "interval") {
    if(!isOnInterval(p, day)) return false;
  }
  else {
    throw new Error('Invalid activeCriteria');
  }
  return true;
}

// 다음 수행일을 찾는 기간(일). 1년에 한 번 하는 루틴까지는 항상 찾는다.
const NEXT_DUE_WINDOW_DAYS = 366;

/**
 * from을 포함해 그 뒤로 처음 수행하는 날. 일시정지됐거나 1년 안에 수행일이 없으면 null.
 */
const nextDueDay = (routine: Routine, from: Day): Day | null => {
  if(!routine.properties.enabled) return null;
  let day = from;
  for(let i = 0; i <= NEXT_DUE_WINDOW_DAYS; i++){
    if(isDueTo(routine, day)) return day;
    day = day.clone(m => m.add(1, "day"));
  }
  return null;
}


export const RoutineEntity = {
  validateName,
  validateTags,
  validateRoutineProperties,
  isDueTo,
  nextDueDay,
}
