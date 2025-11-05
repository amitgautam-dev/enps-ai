import React, { createContext, useContext, useState, ReactNode } from 'react';

interface VortexoCoachContextType {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  toggle: () => void;
}

const VortexoCoachContext = createContext<VortexoCoachContextType | undefined>(undefined);

interface VortexoCoachProviderProps {
  children: ReactNode;
}

export function VortexoCoachProvider({ children }: VortexoCoachProviderProps) {
  const [isOpen, setIsOpen] = useState(false);

  const toggle = () => {
    setIsOpen(!isOpen);
  };

  return (
    <VortexoCoachContext.Provider value={{ isOpen, setIsOpen, toggle }}>
      {children}
    </VortexoCoachContext.Provider>
  );
}

export function useVortexoCoach() {
  const context = useContext(VortexoCoachContext);
  if (context === undefined) {
    throw new Error('useVortexoCoach must be used within a VortexoCoachProvider');
  }
  return context;
}

