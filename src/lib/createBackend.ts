import type { GroupBackend } from "./backend";
import { LocalBackend } from "./localBackend";
import { SupabaseBackend } from "./supabase";
import type { InviteConfig } from "@/types/api";

/** Fabrique unique : Supabase du chef si le lien porte sa config, sinon base locale de démo. */
export function createBackend(config: InviteConfig, slug: string, memberId: string | null): GroupBackend {
  if (config.m === "supabase" && config.u && config.k) {
    return new SupabaseBackend(config.u, config.k, slug, memberId);
  }
  return new LocalBackend(slug, memberId);
}
