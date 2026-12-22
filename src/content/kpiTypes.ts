export type KpiGroup = 'P–Q analysis' | 'Clustering' | 'Exceptions & travel' | 'Takt & capacity';
export interface KpiCardData {
  id: string;
  group: KpiGroup;
  title: string;
  what: string;
  formula: string;
  when: string;
  traps: string;
  cites: string[];
}
export const KPI_GROUPS: KpiGroup[] = ['P–Q analysis', 'Clustering', 'Exceptions & travel', 'Takt & capacity'];
