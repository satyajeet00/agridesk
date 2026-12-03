"use client";

import { createContext, useContext } from "react";
import type { Dealer } from "./api";
import type { Session } from "./session";

export type DealerContextValue = {
  session: Session;
  dealer: Dealer | null;
  isOwner: boolean;
  /** true when the plan has ended: reads work, writes return 402 */
  readOnly: boolean;
  shopName: string;
  refreshDealer: () => Promise<void>;
};

export const DealerContext = createContext<DealerContextValue | null>(null);

export function useDealer(): DealerContextValue {
  const ctx = useContext(DealerContext);
  if (!ctx) throw new Error("useDealer must be used inside the dashboard layout");
  return ctx;
}
