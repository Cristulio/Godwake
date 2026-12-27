import { useId, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useT } from '../../i18n/useT';
import { Icon } from './Icon';
import { useEscape } from './useEscape';
import { useInputBlock } from './useInputBlock';

interface ModalProps {
  title: string;
  icon?: string;
  /** Leave out for a window that only its own buttons can close. */
  onClose?: () => void;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'warm' | 'blood';
  children: ReactNode;
  footer?: ReactNode;
}

/** The one window every dialog uses: framed, closed by Escape, the cross or a click outside. */
export function Modal({ title, icon, onClose, size = 'md', tone = 'warm', children, footer }: ModalProps) {
  const { t } = useT();
  const titleId = useId();
  useEscape(() => onClose?.());
  const overlay = useInputBlock<HTMLDivElement>();
  return createPortal(
    <div ref={overlay} tabIndex={-1} className="modal animate-fade-in" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`modal-box modal-${size} frame ${tone === 'blood' ? 'frame-blood' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="modal-head">
          {icon && <Icon name={icon} size={48} />}
          <h2 id={titleId}>{title}</h2>
          {onClose && (
            <button type="button" className="modal-x" onClick={onClose} aria-label={t('ui.common.close')}>
              ×
            </button>
          )}
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-foot">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}
