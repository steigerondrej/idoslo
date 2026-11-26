import { ImageResponse } from "next/og";

// Náhled odkazu (D42): co se ukáže ve WhatsAppu, iMessage nebo na sítích, když někdo pošle odkaz
// na iDošlo nebo pozvánku do košíku. Česky i anglicky, ať funguje pro obě publika.
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "iDošlo";

export default function OgObrazek() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          gap: 64,
          padding: "0 96px",
          background: "linear-gradient(160deg, #f6f4fb 0%, #e6e0fa 100%)",
          color: "#2a2238",
        }}
      >
        <div
          style={{
            display: "flex",
            width: 300,
            height: 300,
            borderRadius: 72,
            flexShrink: 0,
            alignItems: "center",
            justifyContent: "center",
            background: "linear-gradient(160deg, #9584ea 0%, #6352c0 100%)",
            boxShadow: "0 24px 60px -20px rgba(99, 82, 192, 0.6)",
          }}
        >
          <svg width="300" height="300" viewBox="0 0 64 64">
            <path d="M17 30 C17 9 47 9 47 30" stroke="#f3e2c7" strokeWidth="3.6" fill="none" strokeLinecap="round" />
            <path d="M9 29 H55 L50.5 52 Q49.6 56 45.5 56 H18.5 Q14.4 56 13.5 52 Z" fill="#e0a865" />
            <path d="M19 33 V54 M27 33 V55.5 M37 33 V55.5 M45 33 V54" stroke="#c98c4c" strokeWidth="1.1" opacity="0.7" />
            <rect x="7" y="26.5" width="50" height="6" rx="3" fill="#c98c4c" />
            <ellipse cx="25" cy="41" rx="2.3" ry="2.9" fill="#2a2238" />
            <ellipse cx="39" cy="41" rx="2.3" ry="2.9" fill="#2a2238" />
            <circle cx="25.8" cy="39.9" r="0.8" fill="#fff" />
            <circle cx="39.8" cy="39.9" r="0.8" fill="#fff" />
            <ellipse cx="20" cy="46.5" rx="3" ry="1.8" fill="#ff7f9e" opacity="0.6" />
            <ellipse cx="44" cy="46.5" rx="3" ry="1.8" fill="#ff7f9e" opacity="0.6" />
            <path d="M28.5 46 Q32 50 35.5 46" stroke="#2a2238" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </svg>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 112, fontWeight: 800, letterSpacing: -4, lineHeight: 1 }}>iDošlo</div>
          <div style={{ marginTop: 28, fontSize: 44, fontWeight: 700, lineHeight: 1.2 }}>Společný nákupní seznam</div>
          <div style={{ marginTop: 8, fontSize: 36, color: "#6b6380", lineHeight: 1.2 }}>One shopping list for the whole household</div>
        </div>
      </div>
    ),
    size,
  );
}
