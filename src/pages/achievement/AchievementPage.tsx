/** @jsxImportSource @emotion/react */
import { Month } from "@shared/period/month";
import { NoteAchievementWidget } from "@widgets/note-achievement";
import TabNavItem from '@mui/material/Tab';
import TabNav from '@mui/material/Tabs';
import { useCallback, useState } from "react";
import { Icon } from "@shared/components/Icon";
import { pillTabCss, pillTabsCss } from "@shared/components/pill-tabs-style";
import { RoutineAchievementWidget, useRoutineSelector } from "@widgets/routine-achievement";
import { RoutineOverviewWidget } from "@widgets/routine-overview";
import { useTabHeight } from "@app/ui/use-tab-height";
import { t } from "@shared/i18n";


type AchievementType = "note" | "routine" | "overview";

// 하위 탭 높이(px). 위젯 높이를 계산할 때 뺀다.
const SUB_TABS_HEIGHT = 48;
// 넓은 창에서 원이 지나치게 커지지 않도록 달력 너비를 제한한다.
const CONTENT_MAX_WIDTH = 420;

export interface AchievementPageProps {
  month: Month;
}
export const AchievementPage = ({ month }: AchievementPageProps) => {
  const [type, setType] = useState<AchievementType>("note");
  const setCurrentRoutine = useRoutineSelector(s => s.setCurrentRoutine);
  const tabHeight = useTabHeight();
  const widgetHeight = Math.max(0, tabHeight - SUB_TABS_HEIGHT);

  const showRoutine = useCallback((routineName: string) => {
    setCurrentRoutine(routineName);
    setType("routine");
  }, [setCurrentRoutine]);

  return (
    <>
      <TabNav
        value={type}
        className="dr-tabs"
        scrollButtons={false}
        centered
        onChange={(_, value: AchievementType) => setType(value)}
        css={[pillTabsCss, {
          boxSizing: "border-box",
          height: SUB_TABS_HEIGHT,
          width: "100%",
          "& .MuiTabs-scroller": {
            height: "100%",
          },
        }]}
      >
        <TabNavItem
          label={t("stats.achievement.noteTab")}
          value={"note"} 
          icon={<Icon icon="notebook-pen" size="14px" />} 
          iconPosition="start"
          disableFocusRipple
          css={pillTabCss}
        />
        <TabNavItem 
          label={t("stats.achievement.routineTab")}
          value={"routine"}
          icon={<Icon icon="alarm-clock-check" size="14px" />}
          iconPosition="start"
          disableFocusRipple
          css={pillTabCss} 
        />
        <TabNavItem
          label={t("stats.achievement.overviewTab")}
          value={"overview"}
          icon={<Icon icon="layout-grid" size="14px" />}
          iconPosition="start"
          disableFocusRipple
          css={pillTabCss}
        />
      </TabNav>
      <div css={{
        display: "flex",
        justifyContent: "center",
        // 모아보기는 월 이동이 없으므로 남은 높이를 모두 쓴다.
        height: `calc(100% - ${SUB_TABS_HEIGHT}px)`,
        padding: "0 8px",
      }}>
        <div css={{
          width: "100%",
          minWidth: 0,
          maxWidth: CONTENT_MAX_WIDTH,
        }}>
        {type === "note" ?
          <NoteAchievementWidget month={month} height={widgetHeight} />
          : type === "routine" ?
          <RoutineAchievementWidget month={month} height={widgetHeight} />
          :
          <RoutineOverviewWidget onRoutineClick={showRoutine} />
        }
        </div>
      </div>
    </>
  )
}
