"use client";

import { useEffect, useState } from "react";

// Výška klávesnice iPhonu: lišta s polem se posune nad ni (fixní prvky iOS jinak schová pod klávesnici).
export function useKlavesnice(): number {
  const [vyska, setVyska] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const prepocitat = () => setVyska(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)));
    vv.addEventListener("resize", prepocitat);
    vv.addEventListener("scroll", prepocitat);
    return () => {
      vv.removeEventListener("resize", prepocitat);
      vv.removeEventListener("scroll", prepocitat);
    };
  }, []);
  return vyska;
}
