"use client";

import { useEffect, useState } from "react";
import { obnovitZalohu, spustitZalohovani } from "@/lib/zaloha";
import App from "./App";

// Start nativní appky (D43): nejdřív případně obnovit paměť ze zálohy, pak teprve appka
// (ta si při startu čte košíky, přihlášení i vzhled).
export default function NativniStart() {
  const [pripraveno, setPripraveno] = useState(false);
  useEffect(() => {
    let zastavit = () => {};
    obnovitZalohu().then(() => {
      setPripraveno(true);
      zastavit = spustitZalohovani();
    });
    return () => zastavit();
  }, []);
  return pripraveno ? <App /> : <main className="flex-1" aria-busy />;
}
