// Ukládání v telefonu (D38): všechno, co si appka pamatuje kvůli práci bez signálu, jde přes
// tenhle modul. V nativní appce (App Store) se tu vymění webové úložiště za nativní na jednom místě.

export function precist<T>(klic: string, vychozi: T): T {
  try {
    const s = localStorage.getItem(klic);
    return s ? (JSON.parse(s) as T) : vychozi;
  } catch {
    return vychozi;
  }
}

export function zapsat(klic: string, hodnota: unknown) {
  try {
    localStorage.setItem(klic, JSON.stringify(hodnota));
  } catch {
    // Plné úložiště: appka funguje dál, jen si toho bez signálu bude pamatovat míň.
  }
}

export function odebrat(klic: string) {
  try {
    localStorage.removeItem(klic);
  } catch {}
}
