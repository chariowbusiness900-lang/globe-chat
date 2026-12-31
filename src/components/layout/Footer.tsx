import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-line/70">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-8 text-center sm:px-6">
        <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-muted">
          <Link to="/confidentialite" className="transition-colors hover:text-primary">
            Confidentialité
          </Link>
          <Link to="/conditions" className="transition-colors hover:text-primary">
            Conditions
          </Link>
          <Link to="/mentions-legales" className="transition-colors hover:text-primary">
            Mentions légales
          </Link>
        </nav>
        <p className="text-sm font-medium text-ink">© 2026 Globe Chat - Un projet d’ASSVA Code</p>
        <p className="text-xs text-muted">Globe Chat n’est pas affilié à Google, Supabase ni WhatsApp.</p>
      </div>
    </footer>
  );
}
