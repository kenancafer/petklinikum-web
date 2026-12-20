export function PawFallback() {
  return (
    <svg data-testid="paw-fallback" viewBox="0 0 200 200" role="presentation" aria-hidden="true"
      style={{ width: 'min(100%, 320px)', height: 'auto', display: 'block', margin: '0 auto' }}>
      <g fill="#F28C1B">
        <ellipse cx="100" cy="132" rx="50" ry="40" />
        <ellipse cx="40" cy="88" rx="18" ry="24" transform="rotate(-20 40 88)" />
        <ellipse cx="76" cy="44" rx="18" ry="24" transform="rotate(-7 76 44)" />
        <ellipse cx="124" cy="44" rx="18" ry="24" transform="rotate(7 124 44)" />
        <ellipse cx="160" cy="88" rx="18" ry="24" transform="rotate(20 160 88)" />
      </g>
    </svg>
  );
}
