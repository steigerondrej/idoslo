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
