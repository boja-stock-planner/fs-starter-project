import { useEffect, useRef } from 'react';
import { Dialog, DialogPortal, DialogOverlay, DialogContent, DialogTitle, DialogClose } from './dialog.jsx';

export function Drawer({ open, title, onClose, children }) {
  const opener = useRef(null);
  useEffect(() => {
    if (open) opener.current = document.activeElement;
  }, [open]);
  return <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) onClose(); }}>
    <DialogPortal>
      <DialogOverlay className="dialog-overlay" />
      <DialogContent className="drawer" onCloseAutoFocus={(event) => { event.preventDefault(); opener.current?.focus(); }} aria-describedby={undefined}>
        <DialogTitle>{title}</DialogTitle>
        <DialogClose aria-label="Tutup">Tutup</DialogClose>
        {children}
      </DialogContent>
    </DialogPortal>
  </Dialog>;
}
