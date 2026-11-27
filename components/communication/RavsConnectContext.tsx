"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

interface RavsConnectContextValue {
  isOpen: boolean;
  initialIntent: string | null;
  activeTab: "connect" | "assistant";
  openConnect: (intent?: string) => void;
  openAssistant: () => void;
  closeConnect: () => void;
}

const RavsConnectContext = createContext<RavsConnectContextValue | null>(null);

export function RavsConnectProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [initialIntent, setInitialIntent] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"connect" | "assistant">("connect");

  const openConnect = useCallback((intent?: string) => {
    setInitialIntent(intent || null);
    setActiveTab("connect");
    setIsOpen(true);
  }, []);

  const openAssistant = useCallback(() => {
    setActiveTab("assistant");
    setIsOpen(true);
  }, []);

  const closeConnect = useCallback(() => {
    setIsOpen(false);
  }, []);

  return (
    <RavsConnectContext.Provider
      value={{
        isOpen,
        initialIntent,
        activeTab,
        openConnect,
        openAssistant,
        closeConnect,
      }}
    >
      {children}
    </RavsConnectContext.Provider>
  );
}

export function useRavsConnect() {
  const ctx = useContext(RavsConnectContext);
  if (!ctx) {
    throw new Error("useRavsConnect must be used inside RavsConnectProvider");
  }
  return ctx;
}
