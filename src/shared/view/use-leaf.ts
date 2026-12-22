import { DailyRoutineObsidianView } from "@app/obsidian-view";
import { createStoreContext } from "@shared/zustand/create-store-context";
import { WorkspaceLeaf } from "obsidian";


interface UseDrLeafData {
  leaf: WorkspaceLeaf;
  setShow: (show: boolean) => void;
}
interface UseLeaf {
  leaf: WorkspaceLeaf;
  view: DailyRoutineObsidianView;
  refresh: () => void;
}
export const [UseLeafProvider, useLeaf] = createStoreContext<UseDrLeafData, UseLeaf>((data) => {
  return {
    leaf: data.leaf,
    view: data.leaf.view as DailyRoutineObsidianView,
    refresh: () => {
      data.setShow(false);
      window.setTimeout(() => data.setShow(true), 0);
    },
  }
});

