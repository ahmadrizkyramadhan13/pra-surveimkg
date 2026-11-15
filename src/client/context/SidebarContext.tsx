import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const SIDEBAR_STORAGE_KEY = 'bmkg_presurvei_sidebar_open';

interface SidebarContextValue {
  isSidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
}

const SidebarContext = createContext<SidebarContextValue>({
  isSidebarOpen: true,
  setSidebarOpen: () => {},
  toggleSidebar: () => {},
});

export const SidebarProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpenState] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
    if (saved === null) return true;
    return saved === 'true';
  });

  const setSidebarOpen = useCallback((open: boolean) => {
    setIsSidebarOpenState(open);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(open));
    }
  }, []);

  const toggleSidebar = useCallback(() => {
    setIsSidebarOpenState((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      }
      return next;
    });
  }, []);

  // Trigger window resize after 310ms transition so Leaflet maps recalculate dimensions
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const timer = window.setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 310);
    return () => window.clearTimeout(timer);
  }, [isSidebarOpen]);

  return (
    <SidebarContext.Provider value={{ isSidebarOpen, setSidebarOpen, toggleSidebar }}>
      {children}
    </SidebarContext.Provider>
  );
};

export function useSidebar(): SidebarContextValue {
  return useContext(SidebarContext);
}
