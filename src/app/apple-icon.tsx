import { ImageResponse } from "next/og";

// Ikona na ploše iPhonu (Přidat na plochu). iOS si rohy zaoblí sám, proto plný čtverec.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(160deg, #9584ea 0%, #6352c0 100%)",
        }}
      >
        {/* Logo D35: košík s očima, přes celou plochu ikony (iOS rohy zaoblí sám) */}
        <svg width="180" height="180" viewBox="0 0 64 64">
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
    ),
    size,
  );
}
