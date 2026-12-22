import { TaskProgress, TaskState } from "@entities/note";
import { Day, DayFormat } from "@shared/period/day";


export type TileMap = Map<DayFormat, Tile>;
export type Tile = {
  day: Day;
  state: TaskState | "inactive";
  // 하루에 여러 번 하는 루틴이면, 그날 한 횟수
  progress?: TaskProgress;
}