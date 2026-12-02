export default function Loader({ full, label = 'Rolling film…' }) {
  return (
    <div className={`loader ${full ? 'loader--full' : ''}`} role="status">
      <span className="reel" />
      <span className="loader__label">{label}</span>
    </div>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ error }) {
  return (
    <div className="container">
      <EmptyState title="Something went sideways.">{error?.message || 'Please try again.'}</EmptyState>
    </div>
  );
}
