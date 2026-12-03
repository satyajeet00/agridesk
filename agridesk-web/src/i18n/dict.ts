import common from "./messages/common";
import auth from "./messages/auth";
import farmers from "./messages/farmers";
import billing from "./messages/billing";
import inventory from "./messages/inventory";

type L = "hi" | "en" | "mr";
const build = (l: L) => ({ ...common[l], ...auth[l], ...farmers[l], ...billing[l], ...inventory[l] });

export type Messages = ReturnType<typeof build>;
export const DICTS: Record<L, Messages> = { hi: build("hi"), en: build("en"), mr: build("mr") };
