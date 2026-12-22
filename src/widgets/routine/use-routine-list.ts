import { groupRepository, Routine, routineRepository } from "@entities/routine";
import { ROUTINE_FOLDER_PATH } from "@entities/routine/repository/utils";
import { t } from "@shared/i18n";
import { plugin } from "@shared/utils/plugin-service-locator";
import { debounce } from "es-toolkit/compat";
import { Notice, TAbstractFile } from "obsidian";
import { useEffect, useState } from "react";
import { sortRoutines } from "./sort-routines";


/**
 * 모든 루틴을 노트에 놓이는 순서대로 읽는다. 루틴 폴더의 파일이 바뀌면 다시 읽는다.
 * @returns 처음 읽는 중이면 null
 */
export const useRoutineList = (): Routine[] | null => {
  const [routines, setRoutines] = useState<Routine[] | null>(null);

  useEffect(() => {
    const vault = plugin().app.vault;
    let disposed = false;

    const load = async () => {
      try {
        const loaded = sortRoutines(await routineRepository.loadAll(), await groupRepository.loadAll());
        if(!disposed) setRoutines(loaded);
      } catch(e) {
        console.error("[Daily Routine] Failed to load routines.", e);
        new Notice(t("tasks.routine.loadFailed"));
      }
    };
    void load();

    // 순서를 바꾸면 여러 파일이 한꺼번에 바뀌므로 모아서 한 번만 읽는다.
    const reload = debounce(() => void load(), 100);
    const folder = `${ROUTINE_FOLDER_PATH()}/`;
    const onChange = (file: TAbstractFile, oldPath?: string) => {
      if(file.path.startsWith(folder) || oldPath?.startsWith(folder)) reload();
    };
    const refs = [
      vault.on("modify", file => onChange(file)),
      vault.on("create", file => onChange(file)),
      vault.on("delete", file => onChange(file)),
      vault.on("rename", onChange),
    ];
    return () => {
      disposed = true;
      reload.cancel();
      refs.forEach(ref => vault.offref(ref));
    };
  }, []);

  return routines;
}
