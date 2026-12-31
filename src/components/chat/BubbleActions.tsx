import { RefreshCw, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useGroupStore } from "@/stores/useGroupStore";
import { useMessageStore } from "@/stores/useMessageStore";
import { useUIStore } from "@/stores/useUIStore";

/** Actions de bulle : suppression (moi ou chef) et vidage du cache de traduction (chef). */
export function BubbleActions({
  messageId,
  isMine,
  amOwner,
  hasTranslation,
  iconClass,
}: {
  messageId: string;
  isMine: boolean;
  amOwner: boolean;
  hasTranslation: boolean;
  iconClass: string;
}) {
  const backend = useGroupStore((s) => s.backend);
  const requestConfirm = useUIStore((s) => s.requestConfirm);

  if (!backend) return null;

  const handleDelete = () => {
    requestConfirm({
      title: "Supprimer ce message ?",
      body: isMine
        ? "Ton message disparaîtra pour tout le groupe."
        : "En tant que chef, tu peux supprimer le message de ce membre pour tout le groupe.",
      confirmLabel: "Supprimer",
      danger: true,
      onConfirm: async () => {
        await backend.softDeleteMessage(messageId);
        useMessageStore.getState().removeMessage(messageId);
      },
    });
  };

  const handleClearCache = () => {
    requestConfirm({
      title: "Vider le cache de ce message ?",
      body: "Les traductions enregistrées seront supprimées. Le prochain lecteur de chaque langue en créera une nouvelle.",
      confirmLabel: "Vider le cache",
      onConfirm: async () => {
        await backend.deleteTranslationsForMessage(messageId);
        const store = useMessageStore.getState();
        store.removeTranslationsForMessage(messageId);
        const styled = { ...store.styled };
        delete styled[messageId];
        useMessageStore.setState({ styled });
      },
    });
  };

  return (
    <>
      {isMine || amOwner ? (
        <button
          type="button"
          className={cn(iconClass)}
          onClick={handleDelete}
          aria-label="Supprimer le message"
          title="Supprimer le message"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      ) : null}
      {amOwner && hasTranslation ? (
        <button
          type="button"
          className={cn(iconClass)}
          onClick={handleClearCache}
          aria-label="Vider le cache de traduction"
          title="Vider le cache de traduction"
        >
          <RefreshCw className="h-3 w-3" />
        </button>
      ) : null}
    </>
  );
}
