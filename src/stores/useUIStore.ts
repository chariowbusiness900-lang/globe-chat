import { create } from "zustand";

export type SettingsTab = "profile" | "language" | "translation" | "key" | "appearance" | "group";

export interface ConfirmRequest {
  title: string;
  body: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void | Promise<void>;
}

interface UIState {
  settingsOpen: boolean;
  settingsTab: SettingsTab;
  inviteOpen: boolean;
  membersOpen: boolean;
  keyGuideOpen: boolean;
  confirm: ConfirmRequest | null;
  openSettings(tab?: SettingsTab): void;
  closeSettings(): void;
  setSettingsTab(tab: SettingsTab): void;
  setInviteOpen(open: boolean): void;
  setMembersOpen(open: boolean): void;
  setKeyGuideOpen(open: boolean): void;
  requestConfirm(request: ConfirmRequest): void;
  closeConfirm(): void;
  closeAll(): void;
}

export const useUIStore = create<UIState>()((set) => ({
  settingsOpen: false,
  settingsTab: "profile",
  inviteOpen: false,
  membersOpen: false,
  keyGuideOpen: false,
  confirm: null,
  openSettings: (tab) => set({ settingsOpen: true, settingsTab: tab ?? "profile" }),
  closeSettings: () => set({ settingsOpen: false }),
  setSettingsTab: (tab) => set({ settingsTab: tab }),
  setInviteOpen: (open) => set({ inviteOpen: open }),
  setMembersOpen: (open) => set({ membersOpen: open }),
  setKeyGuideOpen: (open) => set({ keyGuideOpen: open }),
  requestConfirm: (request) => set({ confirm: request }),
  closeConfirm: () => set({ confirm: null }),
  closeAll: () =>
    set({
      settingsOpen: false,
      inviteOpen: false,
      membersOpen: false,
      keyGuideOpen: false,
      confirm: null,
    }),
}));
