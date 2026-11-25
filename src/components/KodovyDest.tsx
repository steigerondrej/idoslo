"use client";

import { useEffect, useRef } from "react";

// Padající zelený kód na pozadí (téma Terminál). Lehký canvas, při Omezit pohyb stojí.
const ZNAKY = "アイウエオカキクケコサシスセソ0123456789ABCDEFĚŠČŘŽÝÁÍÉ<>[]{}=+*";

export default function KodovyDest({ className = "" }: { className?: string }) {
  const platno = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = platno.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const klid = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const velikost = 16;
    let sloupce: number[] = [];
    let ramec = 0;
    let posledni = 0;

    function rozmery() {
      if (!c) return;
      const dpr = window.devicePixelRatio || 1;
      c.width = c.clientWidth * dpr;
      c.height = c.clientHeight * dpr;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      sloupce = Array.from({ length: Math.ceil(c.clientWidth / velikost) }, () => Math.random() * -40);
    }
    rozmery();
    window.addEventListener("resize", rozmery);

    function krok(cas: number) {
      ramec = requestAnimationFrame(krok);
      if (cas - posledni < 55) return; // ~18 snímků za vteřinu stačí
      posledni = cas;
      const w = c!.clientWidth;
      const h = c!.clientHeight;
      ctx!.fillStyle = "rgba(2, 4, 3, 0.12)";
      ctx!.fillRect(0, 0, w, h);
      ctx!.font = `${velikost}px monospace`;
      sloupce.forEach((y, i) => {
        const znak = ZNAKY[Math.floor(Math.random() * ZNAKY.length)];
        ctx!.fillStyle = Math.random() > 0.96 ? "#d7ffe2" : "#39ff6a";
        ctx!.fillText(znak, i * velikost, y * velikost);
        sloupce[i] = y * velikost > h && Math.random() > 0.97 ? 0 : y + 1;
      });
    }
    if (!klid) ramec = requestAnimationFrame(krok);

    return () => {
      cancelAnimationFrame(ramec);
      window.removeEventListener("resize", rozmery);
    };
  }, []);

  return <canvas ref={platno} aria-hidden className={`pointer-events-none ${className}`} />;
}
