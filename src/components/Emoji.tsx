import { emojiPolozky } from "@/lib/katalog";

// Emoji položky s třídou, přes kterou ho témata přebarví (Klid černobíle, Terminál zeleně).
export function EmojiPolozky({ nazev, kategorie }: { nazev: string; kategorie: string }) {
  return <span className="ikona-emoji">{emojiPolozky(nazev, kategorie)}</span>;
}
