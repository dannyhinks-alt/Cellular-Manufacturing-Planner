import { createContext, useContext, type ReactNode } from 'react';
import { usePlannerStoreImpl, type PlannerStore } from './usePlannerStore';

const Ctx = createContext<PlannerStore | null>(null);

export function PlannerProvider({ children }: { children: ReactNode }) {
  return <Ctx.Provider value={usePlannerStoreImpl()}>{children}</Ctx.Provider>;
}

export function usePlanner(): PlannerStore {
  const s = useContext(Ctx);
  if (!s) throw new Error('usePlanner must be used inside <PlannerProvider>');
  return s;
}
