import { Routine, RoutineGroup } from "@entities/routine";


/**
 * 루틴을 노트에 놓이는 순서대로 늘어놓는다. 그룹 안의 루틴은 그 그룹의 자리에 모인다.
 * 존재하지 않는 그룹을 가리키는 루틴은 노트를 만들 때처럼 그룹이 없는 것으로 본다.
 */
export const sortRoutines = (routines: Routine[], groups: RoutineGroup[]): Routine[] => {
  const groupOrders = new Map(groups.map(g => [g.name, g.properties.order]));
  const rootOrder = ({ properties: p }: Routine) => groupOrders.get(p.group) ?? p.order;
  return [...routines].sort((a, b) =>
    rootOrder(a) - rootOrder(b)
    || a.properties.group.localeCompare(b.properties.group)
    || a.properties.order - b.properties.order
  );
}
