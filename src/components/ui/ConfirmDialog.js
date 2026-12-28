'use client';

import Modal from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'danger',
  loading = false,
  confirmDisabled = false,
  onConfirm,
  onCancel,
  children,
}) {
  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onCancel}
      title={title}
      variant="dialog"
      maxWidthClass="max-w-md"
    >
      <p className="text-sm leading-relaxed text-ink-secondary">{description}</p>
      {children}
      <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
        <Button
          variant="secondary"
          onClick={onCancel}
          disabled={loading}
          className="w-full sm:w-auto"
        >
          {cancelLabel}
        </Button>
        <Button
          variant={tone === 'warning' ? 'warning' : 'danger'}
          onClick={onConfirm}
          disabled={loading || confirmDisabled}
          className="w-full sm:w-auto"
        >
          {loading ? 'Procesando...' : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
