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
        <svg width="118" height="118" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 8h14l-1.3 10.4a2 2 0 0 1-2 1.6H8.3a2 2 0 0 1-2-1.6L5 8Z" />
          <path d="M9 8a3 3 0 0 1 6 0" />
          <path d="m9.5 13.5 2 2 3.5-3.5" />
        </svg>
      </div>
    ),
    size,
  );
}
