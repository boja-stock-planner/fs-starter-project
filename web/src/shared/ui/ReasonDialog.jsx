import { useEffect, useState } from 'react';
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
  useEffect(() => {
    if (open) setAlasan('');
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
        <DialogContent className="dialog-content reason-dialog-content">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (alasan.trim()) onConfirm(alasan.trim());
            }}
          >
            <label>
              Alasan <span>(wajib)</span>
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
