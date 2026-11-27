"use client";

import { useEffect, useRef } from "react";
import { jeZima, useSnihZapnuty } from "@/lib/snih";

// Sněžení přes celou appku (D48). Po spuštění hustě, v seznamu se během pár vteřin zklidní,
// ať nepřekáží. Klepání vrstvou projde, okna (⋯, potvrzení) jsou nad sněhem.
// Vločky jsou bílé s jemnou levandulovou září, aby byly vidět i na světlém pozadí.

type Vlocka = { x: number; y: number; r: number; v: number; faze: number; kmit: number; hvezda: boolean; ziva: boolean };

const HUSTE = 1 / 1700; // vloček na px² po spuštění (telefon ≈ 190)
const MALO = 1 / 11000; // v seznamu (telefon ≈ 30)
const ZKLIDNENI = 2.8; // s, jak rychle se hustota mění

export default function Snih({ husto }: { husto: boolean }) {
  const zapnuto = useSnihZapnuty();
  const platno = useRef<HTMLCanvasElement>(null);
  const cil = useRef(husto ? 1 : MALO / HUSTE);
  useEffect(() => {
    cil.current = husto ? 1 : MALO / HUSTE;
  }, [husto]);

  const aktivni = zapnuto && jeZima();

  useEffect(() => {
    const canvas = platno.current;
    if (!aktivni || !canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const hex = getComputedStyle(document.documentElement).getPropertyValue("--akcent").trim().replace("#", "");
    const akcent = hex.length === 6 ? [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(",") : "123,105,214";
    const tmavy = window.matchMedia("(prefers-color-scheme: dark)").matches;

    // Předkreslené vločky (kroužky v 6 velikostech + hvězdička), kreslení je pak levné.
    const VELIKOSTI = [1, 1.5, 2, 2.6, 3.2, 4];
    const obrazek = (r: number, hvezda: boolean) => {
      const okraj = hvezda ? 3 : 4;
      const s = Math.ceil((r + okraj) * 2 * dpr);
      const c = document.createElement("canvas");
      c.width = c.height = s;
      const g = c.getContext("2d")!;
      g.scale(dpr, dpr);
      const st = s / dpr / 2;
      g.translate(st, st);
      const tvar = () => {
        if (hvezda) {
          g.lineWidth = 1.3;
          g.lineCap = "round";
          for (let i = 0; i < 6; i++) {
            g.rotate(Math.PI / 3);
            g.beginPath();
            g.moveTo(0, 0);
            g.lineTo(0, -r);
            g.moveTo(0, -r * 0.55);
            g.lineTo(r * 0.28, -r * 0.8);
            g.moveTo(0, -r * 0.55);
            g.lineTo(-r * 0.28, -r * 0.8);
            g.stroke();
          }
        } else {
          g.beginPath();
          g.arc(0, 0, r, 0, Math.PI * 2);
          g.fill();
        }
      };
      g.fillStyle = g.strokeStyle = "#ffffff";
      if (tmavy) {
        g.shadowColor = "rgba(255,255,255,0.5)";
        g.shadowBlur = okraj;
        tvar();
      } else {
        // Na světlém pozadí bílá zanikne: levandulová záře ve dvou vrstvách, pak čistě bílá vločka.
        g.shadowColor = `rgba(${akcent},0.75)`;
        g.shadowBlur = 2.5;
        tvar();
        tvar();
        g.shadowColor = "transparent";
        tvar();
      }
      return c;
    };
    const kolecka = VELIKOSTI.map((r) => obrazek(r, false));
    const hvezdicka = obrazek(7, true);

    let sirka = 0;
    let vyska = 0;
    const vlocky: Vlocka[] = [];

    const nova = (nahore: boolean): Vlocka => {
      const hvezda = Math.random() < 0.06;
      const r = hvezda ? 7 : VELIKOSTI[Math.floor(Math.random() ** 1.6 * VELIKOSTI.length)];
      return {
        x: Math.random() * sirka,
        y: nahore ? -10 - Math.random() * 40 : Math.random() * vyska,
        r,
        v: hvezda ? 22 + Math.random() * 14 : 18 + r * 14 + Math.random() * 16, // větší padají rychleji
        faze: Math.random() * Math.PI * 2,
        kmit: 0.4 + Math.random() * 0.9,
        hvezda,
        ziva: true,
      };
    };

    const rozmer = () => {
      sirka = window.innerWidth;
      vyska = window.innerHeight;
      canvas.width = Math.round(sirka * dpr);
      canvas.height = Math.round(vyska * dpr);
      const max = Math.round(sirka * vyska * HUSTE);
      // Po spuštění rovnou plno vloček po celé obrazovce.
      while (vlocky.length < max) vlocky.push(nova(false));
      vlocky.length = max;
    };
    rozmer();
    window.addEventListener("resize", rozmer);

    let hustota = 1; // start vždy hustě, v seznamu se pak zklidní
    let posledni = performance.now();
    let cas = 0;
    let snimek = 0;

    const krok = (ted: number) => {
      const dt = Math.min((ted - posledni) / 1000, 0.05);
      posledni = ted;
      cas += dt;
      hustota += (cil.current - hustota) * (1 - Math.exp(-dt / ZKLIDNENI));
      const pocet = Math.round(hustota * vlocky.length);
      const vitr = Math.sin(cas * 0.15) * 12;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, sirka, vyska);
      for (let i = 0; i < vlocky.length; i++) {
        let f = vlocky[i];
        if (!f.ziva) {
          if (i >= pocet) continue;
          f = vlocky[i] = nova(true); // hustota zase roste: nová vločka shora
        }
        f.y += f.v * dt;
        f.x += (vitr + Math.sin(cas * f.kmit + f.faze) * 14) * dt;
        if (f.y > vyska + 12) {
          // Spadlá vločka se vrátí nahoru, jen když má hustota pořád místo.
          if (i < pocet) vlocky[i] = nova(true);
          else f.ziva = false;
          continue;
        }
        if (f.x < -12) f.x += sirka + 24;
        else if (f.x > sirka + 12) f.x -= sirka + 24;
        const img = f.hvezda ? hvezdicka : kolecka[VELIKOSTI.indexOf(f.r)];
        const s = img.width / dpr;
        ctx.globalAlpha = f.hvezda ? 0.9 : 0.75 + f.r * 0.06;
        ctx.drawImage(img, f.x - s / 2, f.y - s / 2, s, s);
      }
      snimek = requestAnimationFrame(krok);
    };
    snimek = requestAnimationFrame(krok);

    return () => {
      cancelAnimationFrame(snimek);
      window.removeEventListener("resize", rozmer);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [aktivni]);

  if (!aktivni) return null;
  return <canvas ref={platno} aria-hidden className="pointer-events-none fixed inset-0 z-[35] h-full w-full" />;
}
