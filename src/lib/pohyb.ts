"use client";

import { useCallback, useRef, useState } from "react";

// Odchod s animací (D28): komponenta nejdřív dohraje zavření (data-odchazi), pak zavolá akci,
// která ji odstraní. Při „Omezit pohyb“ se nečeká.
export const DOBA_ODCHODU = 220;

export function useOdchod(doba = DOBA_ODCHODU) {
  const [odchazi, setOdchazi] = useState(false);
  const bezi = useRef(false);
  const odejit = useCallback(
    (potom: () => void) => {
      if (bezi.current) return;
      bezi.current = true;
      const klid = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setOdchazi(true);
      setTimeout(() => {
        potom();
        // Okno, které zůstává v appce (jen se skrylo), půjde příště zase otevřít s animací.
        bezi.current = false;
        setOdchazi(false);
      }, klid ? 0 : doba);
    },
    [doba],
  );
  return { odchazi, odejit, data: odchazi ? { "data-odchazi": "" } : {} };
}
