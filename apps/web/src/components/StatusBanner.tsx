export function StatusBanner({
  kind,
  message,
}: {
  kind: 'error' | 'success' | 'info';
  message: string;
}) {
  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      aria-live="polite"
      className={`banner banner-${kind}`}
    >
      {message}
    </div>
  );
}
