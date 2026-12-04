import './WindowFrame.css';

export default function WindowFrame({
  title = 'study-copilot',
  rightSlot = null,
  className = '',
  children,
}) {
  return (
    <div className={`window-frame ${className}`}>
      <div className="window-titlebar">
        <div className="window-titlebar-left">
          <div className="window-dots" aria-hidden="true">
            <span className="window-dot window-dot-red" />
            <span className="window-dot window-dot-yellow" />
            <span className="window-dot window-dot-green" />
          </div>
          <span className="window-title">{title}</span>
        </div>
        {rightSlot && <div className="window-titlebar-right">{rightSlot}</div>}
      </div>
      <div className="window-body">{children}</div>
    </div>
  );
}
