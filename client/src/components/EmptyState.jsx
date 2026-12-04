import { EmptyDeskMascot } from './Doodles';

export default function EmptyState({
  title = 'Nothing on this desk yet',
  description = 'Upload your study notes or add an item to get started.',
  actionLabel,
  onAction,
}) {
  return (
    <div
      className="paper-card"
      style={{
        textAlign: 'center',
        padding: '2.5rem 1.5rem',
        background: 'var(--bg-paper)',
        borderStyle: 'dashed',
        borderColor: 'var(--border-dashed)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.85rem' }}>
        <EmptyDeskMascot size={112} />
      </div>
      <h3 className="font-hand" style={{ fontSize: '1.7rem', margin: '0 0 0.35rem' }}>
        {title}
      </h3>
      <p
        className="text-muted"
        style={{ maxWidth: 420, margin: '0 auto 1.2rem', fontSize: '0.94rem' }}
      >
        {description}
      </p>
      {actionLabel && onAction && (
        <button type="button" className="btn btn-primary" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
