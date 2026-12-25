const TURKISH_SAMPLE = 'Pijamalı hasta yağız şoföre çabucak güvendi. — ğ Ğ ş Ş ı İ ö Ö ç Ç ü Ü';

const TOKEN_SWATCHES = [
  { name: '--bg-canvas', label: 'Zemin (Parşömen / Gece)' },
  { name: '--bg-surface', label: 'Kart Yüzeyi' },
  { name: '--color-primary', label: 'Birincil (Okyanus Mavisi)' },
  { name: '--color-accent', label: 'Vurgu (Koyu Turuncu)' },
];

export function TypographyTestPage() {
  return (
    <main>
      <section className="card">
        <span className="badge">Self-Host Font &amp; Türkçe Karakter Doğrulaması</span>
        <h1 style={{ marginTop: '0.75rem' }}>Fraunces Başlık: {TURKISH_SAMPLE}</h1>
        <p>
          <strong>IBM Plex Sans Gövde:</strong> {TURKISH_SAMPLE}
        </p>
        <p className="mono">
          <strong>JetBrains Mono Kod:</strong> {TURKISH_SAMPLE}
        </p>
      </section>

      <section className="card">
        <h2>Tema Tokenları</h2>
        <div className="token-grid">
          {TOKEN_SWATCHES.map((item) => (
            <div className="swatch" key={item.name}>
              <div className="swatch-box" style={{ background: `var(${item.name})` }} />
              <div className="mono" style={{ fontSize: '0.85rem' }}>
                {item.name}
              </div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                {item.label}
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
