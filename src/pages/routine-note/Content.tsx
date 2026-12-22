/** @jsxImportSource @emotion/react */
import { isTask, isTaskGroup, NoteEntity } from '@entities/note';
import { noteViewEvents, onTodosCarriedOver, useNoteFileSync, useRoutineNote } from "@features/note";
import { RoutineStreaksContext, useRoutineStreaks } from '@features/streak';
import { HiddenTasksContext, isTaskHidden, renderTask, TaskDndContext, useHiddenTasks } from '@features/task-el';
import { DR_SETTING } from '@app/settings/setting-provider';
import { formatNumber, t } from '@shared/i18n';
import { Day } from '@shared/period/day';
import { useToday } from '@shared/today/use-today';
import { dr } from "@shared/utils/daily-routine-bem";
import { useRoutineListModal, useStartRoutineModal } from '@widgets/routine';
import { TaskGroupWidget, useCreateGroupModal } from '@widgets/task-group';
import { confirmCarryOverTodos, useAddTodoModal } from '@widgets/todo';
import { WeeksWidget } from "@widgets/weeks";
import { Menu, Notice } from "obsidian";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRoutineMutationMerge } from '@features/merge-note';
import { NoteEmptyState } from './NoteEmptyState';
import { NOTE_CONTENT_MAX_WIDTH, NoteHeader } from './NoteHeader';
import { useTodayRollover } from './use-today-rollover';


const startRoutineIcon = "alarm-clock-plus";
const addTodoIcon = "list-plus";
const allRoutinesIcon = "list";
const carryOverIcon = "calendar-arrow-down";

const bem = dr("note");


export const RoutineNoteContent = () => {
  const note = useRoutineNote(n=>n.note);
  const setNote = useRoutineNote(n=>n.setNote);
  const { mergeNotes } = useRoutineMutationMerge();
  useNoteFileSync();
  useTodayRollover();
  const today = useToday(s => s.today);

  const performance = useMemo(() => NoteEntity.getPerformance(note), [note]);
  const streaks = useRoutineStreaks(note, today);

  const [hideCompleted, setHideCompleted] = useState(() => DR_SETTING.hideCompletedTasks());
  const hiddenTasks = useHiddenTasks(note, hideCompleted);
  const changeHideCompleted = useCallback((hide: boolean) => {
    setHideCompleted(hide);
    DR_SETTING.setHideCompletedTasks(hide);
  }, []);

  // 명령 구독 콜백에서 최신 노트를 읽기 위한 ref
  const noteRef = useRef(note);
  noteRef.current = note;

  const AddTodoModal = useAddTodoModal();
  const StartRoutineModal = useStartRoutineModal();
  const CreateGroupModal = useCreateGroupModal();
  const RoutineListModal = useRoutineListModal();

  const openAddTodo = useCallback(() => AddTodoModal.open({}), [AddTodoModal]);
  const openStartRoutine = useCallback(() => StartRoutineModal.open({}), [StartRoutineModal]);
  const openRoutineList = useCallback(() => RoutineListModal.open({}), [RoutineListModal]);

  const [weeksRecenterSignal, setWeeksRecenterSignal] = useState(0);
  const goToToday = useCallback(() => {
    if(noteRef.current.day.isToday()){
      // 이미 오늘을 보고 있다면 다른 주로 넘겨둔 주간 바만 오늘의 주로 되돌린다.
      setWeeksRecenterSignal(n => n + 1);
    } else {
      setNote(Day.today());
    }
  }, [setNote]);

  // 주간 바는 보고 있는 날의 달성률만 갱신하므로, 여러 날의 노트가 함께 바뀌면 key를 바꿔 다시 불러온다.
  const [weeksReloadKey, setWeeksReloadKey] = useState(0);
  useEffect(() => onTodosCarriedOver(() => setWeeksReloadKey(n => n + 1)), []);

  const carryOverTodos = useCallback(async () => {
    if(await confirmCarryOverTodos()) setNote(Day.today());
  }, [setNote]);

  // 명령(command palette, 단축키)으로 들어온 동작
  useEffect(() => noteViewEvents.subscribe(action => {
    switch(action.type){
      case "add-todo":
        openAddTodo();
        break;
      case "start-routine":
        openStartRoutine();
        break;
      case "all-routines":
        openRoutineList();
        break;
      case "carry-over-todos":
        void carryOverTodos();
        break;
      case "go-to-today":
        goToToday();
        break;
      case "shift-day":
        setNote(noteRef.current.day.clone(m => m.add(action.offset, "day")));
        break;
    }
  }), [carryOverTodos, goToToday, openAddTodo, openRoutineList, openStartRoutine, setNote]);

  const syncNotesWithRoutines = useCallback(async () => {
    // 실패한 노트가 있으면 mergeNotes가 직접 알린다.
    if(await mergeNotes()) new Notice(t("shell.note.synced"));
  }, [mergeNotes]);

  const onNoteMenuShow = useCallback((m: Menu) => {
    m.addItem(item => {
      item.setIcon(addTodoIcon);
      item.setTitle(t("shell.action.addTodo"));
      item.onClick(openAddTodo);
    });
    m.addItem(item => {
      item.setIcon(startRoutineIcon);
      item.setTitle(t("shell.action.startRoutine"));
      item.onClick(openStartRoutine);
    });
    m.addItem(item => {
      item.setIcon("folder-plus");
      item.setTitle(t("shell.action.addGroup"));
      item.onClick(() => {
        CreateGroupModal.open({});
      });
    });

    m.addSeparator();
    m.addItem(item => {
      item.setIcon("eye-off");
      item.setTitle(t("shell.action.hideCompleted"));
      item.setChecked(hideCompleted);
      item.onClick(() => changeHideCompleted(!hideCompleted));
    });
    m.addItem(item => {
      item.setIcon(allRoutinesIcon);
      item.setTitle(t("shell.action.allRoutines"));
      item.onClick(openRoutineList);
    });
    m.addItem(item => {
      item.setIcon(carryOverIcon);
      item.setTitle(t("shell.action.carryOverTodos"));
      item.onClick(() => {
        void carryOverTodos();
      });
    });
    m.addItem(item => {
      item.setIcon("refresh-cw");
      item.setTitle(t("shell.action.syncNotes"));
      item.onClick(() => {
        void syncNotesWithRoutines();
      });
    });
  }, [CreateGroupModal, carryOverTodos, changeHideCompleted, hideCompleted, openAddTodo, openRoutineList, openStartRoutine, syncNotesWithRoutines]);

  // 날짜를 바꾸면 목록을 맨 위부터 보여준다.
  // 실제 스크롤 컨테이너는 TaskDndContext 안쪽에 있으므로, 목록에서 바깥 컨테이너까지 올라가며 모두 되돌린다.
  const tasksRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const dayKey = note.day.format();
  useLayoutEffect(() => {
    const boundary = tasksRef.current;
    let el: HTMLElement | null = listRef.current;
    while(el && boundary){
      el.scrollTop = 0;
      if(el === boundary) break;
      el = el.parentElement;
    }
  }, [dayKey]);

  // 숨겨진 항목이나 사라진 단추에 포커스가 있었으면 목록으로 옮긴다. 그러지 않으면 키보드로 쓰는 사람은 화면 맨 앞부터 다시 이동해야 한다.
  const lastFocusedRef = useRef<Element | null>(null);
  useLayoutEffect(() => {
    const list = listRef.current;
    if(!list || !lastFocusedRef.current || lastFocusedRef.current.isConnected) return;
    lastFocusedRef.current = null;
    if(list.ownerDocument.activeElement === list.ownerDocument.body) list.focus({ preventScroll: true });
  }, [hiddenTasks]);

  const isEmpty = note.children.length === 0;

  return (
    <div
      className={bem()}
      css={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <WeeksWidget key={weeksReloadKey} className={bem("weeks")} recenterSignal={weeksRecenterSignal} />
      <NoteHeader
        className={bem("header")}
        day={note.day}
        today={today}
        performance={performance}
        onGoToToday={goToToday}
        onAddTodo={openAddTodo}
        onMenuShow={onNoteMenuShow}
      />
      <div
        ref={tasksRef}
        className={bem("tasks")}
        css={{
          flexGrow: 1,
          minHeight: 0,
          overflowY: "auto",
        }}
      >
        <TaskDndContext>
          <div
            ref={listRef}
            tabIndex={-1}
            onFocus={e => { lastFocusedRef.current = e.target; }}
            css={{
              outline: "none",
              boxSizing: "border-box",
              maxWidth: NOTE_CONTENT_MAX_WIDTH,
              margin: "0 auto",
              padding: isEmpty ? undefined : "6px 6px 16px",
              height: isEmpty ? "100%" : undefined,
            }}
          >
            <RoutineStreaksContext.Provider value={streaks}>
              <HiddenTasksContext.Provider value={hiddenTasks}>
                {isEmpty ? (
                  <NoteEmptyState onAddTodo={openAddTodo} onStartRoutine={openStartRoutine} />
                ) : note.children.map(el => {
                  if(isTaskGroup(el)) {
                    return (
                      <TaskGroupWidget
                        key={`${note.day.format()}-${el.elementType}-${el.name}`}
                        group={el}
                      />)
                  } else if(isTask(el) && !isTaskHidden(hiddenTasks, el)) {
                    return renderTask(el, null);
                  } else {
                    return null;
                  }
                })}
              </HiddenTasksContext.Provider>
            </RoutineStreaksContext.Provider>
            {hiddenTasks.size > 0 && (
              <button
                type="button"
                className={`clickable-icon ${bem("show-completed")}`}
                onClick={() => changeHideCompleted(false)}
                css={{
                  height: 32,
                  margin: "4px 0",
                  padding: "0 8px",
                  color: "var(--text-faint)",
                  fontSize: "var(--font-ui-smaller)",
                }}
              >
                {t("shell.note.showCompleted", { count: formatNumber(hiddenTasks.size) })}
              </button>
            )}
          </div>
        </TaskDndContext>
      </div>
      <AddTodoModal />
      <StartRoutineModal />
      <CreateGroupModal />
      <RoutineListModal />
    </div>
  );
}
