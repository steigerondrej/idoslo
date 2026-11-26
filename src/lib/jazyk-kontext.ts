"use client";

import { createContext, useContext } from "react";
import type { Jazyk } from "./preklad";

// Přepínání jazyka z panelu ⋯ (D33). Samotné texty čte t() z preklad.ts.
export const JazykKontext = createContext<{ jazyk: Jazyk; nastavit: (j: Jazyk) => void }>({
  jazyk: "cs",
  nastavit: () => {},
});

export function useJazyk() {
  return useContext(JazykKontext);
}
