import { create } from "zustand";
import type { AgentEvent } from "./api";

export type ChatItem = { who: "user" | "agent"; event?: AgentEvent; text?: string };

type ChatState = {
  sessionId: string;
  items: ChatItem[];
  busy: boolean;
  push: (item: ChatItem) => void;
  setBusy: (busy: boolean) => void;
};

export const useChat = create<ChatState>((set) => ({
  sessionId: crypto.randomUUID(),
  items: [],
  busy: false,
  push: (item) => set((s) => ({ items: [...s.items, item] })),
  setBusy: (busy) => set({ busy }),
}));
