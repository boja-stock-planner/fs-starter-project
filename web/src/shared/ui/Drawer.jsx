import { useEffect, useRef } from 'react';
import { Dialog, DialogPortal, DialogOverlay, DialogContent, DialogTitle, DialogClose } from './dialog.jsx';
import { Icon } from './Icon.jsx';

export function Drawer({ open, title, description, onClose, children }) {
  const opener = useRef(null);
  useEffect(() => {
    if (open) opener.current = document.activeElement;
  }, [open]);
  return <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) onClose(); }}>
    <DialogPortal>
      <DialogOverlay className="dialog-overlay" />
      <DialogContent className="drawer" onCloseAutoFocus={(event) => { event.preventDefault(); opener.current?.focus(); }} aria-describedby={undefined}>
        <header className="drawer-header"><div>{description && <p className="drawer-context">{description}</p>}<DialogTitle>{title}</DialogTitle></div>
          <DialogClose className="drawer-close" aria-label="Tutup"><Icon name="x" /></DialogClose>
        </header>
        {children}
      </DialogContent>
    </DialogPortal>
  </Dialog>;
}
