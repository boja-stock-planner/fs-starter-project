import { useEffect, useRef, useState } from 'react';
import { Button } from './button.jsx';
import {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from './dialog.jsx';

export function ReasonDialog({ open, title, description, onConfirm, onCancel, pending = false }) {
  const [alasan, setAlasan] = useState('');
  const opener = useRef(null);
  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement;
    setAlasan('');
  }, [open]);
  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onCancel();
      }}
    >
      <DialogPortal>
        <DialogOverlay className="dialog-overlay reason-dialog-overlay" />
        <DialogContent
          className="dialog-content reason-dialog-content"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            opener.current?.focus();
          }}
        >
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
          <form
            className="drawer-form"
            onSubmit={(event) => {
              event.preventDefault();
              if (alasan.trim()) onConfirm(alasan.trim());
            }}
          >
            <label>
              <span>Alasan <span className="muted">(wajib)</span></span>
              <textarea
                className="input"
                value={alasan}
                onChange={(event) => setAlasan(event.target.value)}
              />
            </label>
            <div className="dialog-actions">
              <DialogClose asChild>
                <Button variant="outline" type="button">
                  Batal
                </Button>
              </DialogClose>
              <Button type="submit" disabled={!alasan.trim() || pending}>
                Konfirmasi
              </Button>
            </div>
          </form>
        </DialogContent>
      </DialogPortal>
    </Dialog>
  );
}
