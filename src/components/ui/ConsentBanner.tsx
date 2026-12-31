import { ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { STORAGE_KEYS } from "@/lib/constants";
import { readText, writeText } from "@/lib/storage";
import { Button } from "./Button";

/** Bandeau de consentement : affiché tant que "globe_chat_consent" n'est pas à 1. */
export function ConsentBanner() {
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(readText(STORAGE_KEYS.consent) !== "1");
  }, []);

  if (!visible) return null;

  const accept = () => {
    writeText(STORAGE_KEYS.consent, "1");
    setVisible(false);
  };

  return (
    <div className="fixed inset-x-0 bottom-4 z-40 px-4">
      <div className="animate-rise mx-auto flex max-w-2xl flex-col gap-3 rounded-2xl border border-line bg-card p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="flex flex-1 items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-soft text-soft-ink">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <p className="text-sm leading-relaxed text-muted">
            Globe Chat n’a ni compte obligatoire, ni serveur central, ni traqueur. Les messages vivent dans la
            base du chef du groupe, ta clé IA reste sur ton appareil.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-stretch">
          <Button size="sm" onClick={accept}>
            J’ai compris
          </Button>
          <Button size="sm" variant="ghost" onClick={() => navigate("/confidentialite")}>
            Lire d’abord
          </Button>
        </div>
      </div>
    </div>
  );
}
