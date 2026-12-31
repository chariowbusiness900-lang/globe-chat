import { useState } from "react";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { messageForAppError } from "@/lib/errors";
import { useUIStore } from "@/stores/useUIStore";
import { Button } from "./Button";
import { Modal } from "./Modal";

export function ConfirmDialog() {
  const confirm = useUIStore((s) => s.confirm);
  const closeConfirm = useUIStore((s) => s.closeConfirm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!confirm) return null;

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      await confirm.onConfirm();
      closeConfirm();
    } catch (caught) {
      setError(messageForAppError(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={() => {
        if (busy) return;
        setError(null);
        closeConfirm();
      }}
      title={confirm.title}
      size="sm"
      footer={
        <div className="flex justify-end gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setError(null);
              closeConfirm();
            }}
            disabled={busy}
          >
            Annuler
          </Button>
          <Button
            variant={confirm.danger ? "danger" : "primary"}
            size="sm"
            onClick={() => void run()}
            disabled={busy}
          >
            {busy ? "Un instant…" : confirm.confirmLabel}
          </Button>
        </div>
      }
    >
      <p className="text-sm leading-relaxed text-muted">{confirm.body}</p>
      {error ? (
        <div className="mt-3">
          <ErrorBanner message={error} onDismiss={() => setError(null)} />
        </div>
      ) : null}
    </Modal>
  );
}
