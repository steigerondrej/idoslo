"use client";

// Hmatová odezva (D45). iPhone v prohlížeči vibrovat neumí vůbec, nativní appka má jemné ťuknutí
// Taptic Engine jako systémové appky. Na Androidu v prohlížeči krátké zavibrování.
import { jeNativni } from "./nativni";

export type Hmat = "lehky" | "stredni" | "uspech" | "chyba";
const MS: Record<Hmat, number | number[]> = { lehky: 15, stredni: 30, uspech: [20, 60, 30], chyba: [40, 60, 40] };

export function hmat(druh: Hmat = "lehky") {
  if (!jeNativni()) {
    try {
      navigator.vibrate?.(MS[druh]);
    } catch {}
    return;
  }
  import("@capacitor/haptics")
    .then(({ Haptics, ImpactStyle, NotificationType }) => {
      if (druh === "lehky") return Haptics.impact({ style: ImpactStyle.Light });
      if (druh === "stredni") return Haptics.impact({ style: ImpactStyle.Medium });
      return Haptics.notification({ type: druh === "uspech" ? NotificationType.Success : NotificationType.Error });
    })
    .catch(() => {});
}
