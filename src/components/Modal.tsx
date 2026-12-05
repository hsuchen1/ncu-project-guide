/**
 * 全站共用無障礙彈窗元件（基於原生 `<dialog>`）
 * 開啟時鎖定背景捲動並將焦點移至標題；關閉或按下 Esc／點擊遮罩時自動還原捲動與原先焦點。
 */
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export default function Modal({ title, eyebrow, onClose, children, className = '' }: {
  title: string; eyebrow: string; onClose: () => void; children: ReactNode; className?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current!;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    element.showModal();
    heading.current?.focus({ preventScroll: true });
    return () => {
      element.close();
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog ref={dialog} className={`board-dialog${className ? ` ${className}` : ''}`} aria-labelledby={titleId}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="dialog-document">
        <header className="dialog-header">
          <p className="document-code">{eyebrow}</p>
          <button className="dialog-close" type="button" aria-label="關閉視窗" onClick={onClose}><X size={22} aria-hidden="true" /></button>
          <h2 ref={heading} id={titleId} tabIndex={-1}>{title}</h2>
        </header>
        {children}
      </div>
    </dialog>
  );
}
