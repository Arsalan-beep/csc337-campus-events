"use client";

import { useSyncExternalStore } from "react";

const subscribe = (onChange: () => void) => {
  const timer = setInterval(onChange, 1000);
  return () => clearInterval(timer);
};
const currentSecond = () => Math.floor(Date.now() / 1000) * 1000;

/** The time, updated every second. Null on the server, where "now" would be the build time. */
export const useNow = (): number | null => useSyncExternalStore(subscribe, currentSecond, () => null);
