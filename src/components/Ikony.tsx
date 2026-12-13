import { Tvar } from "./KosikIkona";

// Ikony hlavičky seznamu (D54): nastavení, Úkolníček a Košík. Kreslené čarou jako srdíčko u pole.

// Ozubené kolečko: nastavení košíku (D54, místo tří teček).
export function IkonaNastaveni({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M10.3 3.2h3.4l.5 2.4a6.9 6.9 0 0 1 1.7 1l2.3-.8 1.7 2.9-1.8 1.6a7 7 0 0 1 0 2l1.8 1.6-1.7 2.9-2.3-.8a6.9 6.9 0 0 1-1.7 1l-.5 2.4h-3.4l-.5-2.4a6.9 6.9 0 0 1-1.7-1l-2.3.8-1.7-2.9 1.8-1.6a7 7 0 0 1 0-2L3.9 8.7l1.7-2.9 2.3.8a6.9 6.9 0 0 1 1.7-1Z" />
      <circle cx="12" cy="12" r="2.8" />
    </svg>
  );
}

// Úkolníček: zápisník s fajfkou (D54).
export function IkonaUkolnicek({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="4.5" y="4" width="15" height="17" rx="3" />
      <path d="M9 2.8v2.6M15 2.8v2.6" />
      <path d="m8.3 11.2 1.6 1.6 3-3" />
      <path d="M8.5 16.5h7" />
    </svg>
  );
}

// Košík: návrat z Úkolníčku na nákupní seznam (D54).
export function IkonaKosik({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M8 9.5 11 4M16 9.5 13 4" />
      <path d="M3.5 9.5h17l-1.7 9a2 2 0 0 1-2 1.6H7.2a2 2 0 0 1-2-1.6Z" />
      <path d="M9.5 13v3.5M14.5 13v3.5" />
    </svg>
  );
}

// Postavička Úkolníčku: zápisník s kroužkovou vazbou, tužkou a obličejem jako potraviny (2026-12-13).
export function ZapisnikPostavicka({ className = "h-16 w-16" }: { className?: string }) {
  return (
    <svg viewBox="-17 2 34 34" className={`kresba ${className}`} role="img" aria-label="Úkolníček">
      <rect x="-10.5" y="7.5" width="20" height="26" rx="2.6" fill="#e8e3f6" />
      <rect x="-11.5" y="6.5" width="20" height="26" rx="2.6" fill="#fffdf7" stroke="#d9d3ee" strokeWidth="0.8" />
      <rect x="-11.5" y="6.5" width="20" height="5" rx="2.6" className="fill-akcent" />
      <rect x="-11.5" y="9" width="20" height="2.5" className="fill-akcent" />
      <g fill="#fffdf7" stroke="#b9b0d6" strokeWidth="0.6">
        <circle cx="-7" cy="6.5" r="1.3" />
        <circle cx="-1.5" cy="6.5" r="1.3" />
        <circle cx="4" cy="6.5" r="1.3" />
      </g>
      <g stroke="#e3ddf2" strokeWidth="0.8" strokeLinecap="round">
        <path d="M-8.5 26 h11" />
        <path d="M-8.5 29.5 h8" />
      </g>
      <path d="M-8.6 25.7 l1 1 1.8 -2.2" stroke="#5a9e32" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <g transform="translate(-1.5 0)">
        <Tvar y={17.5} />
      </g>
      {/* tužka opřená o pravý okraj */}
      <g transform="rotate(28 11 20)">
        <rect x="9.4" y="9" width="3.4" height="17" rx="0.6" fill="#f5c842" />
        <rect x="9.4" y="9" width="3.4" height="2.4" rx="0.6" fill="#ff8fa8" />
        <rect x="9.4" y="11" width="3.4" height="1" fill="#c9c1dd" />
        <path d="M9.4 26 L11.1 30 L12.8 26Z" fill="#f2d7b0" />
        <path d="M10.5 28.6 L11.1 30 L11.7 28.6Z" fill="#2a2238" />
      </g>
    </svg>
  );
}
