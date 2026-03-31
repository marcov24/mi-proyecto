import { createContext } from "react";

interface ToastProviderProps {
  children: React.ReactNode;
};

interface Toast {
  title: string;
  message: string;
  variant: string;
};

export interface ToastContextType {
  addToast: (toast: Toast) => void;
};

const ToastContext = createContext<ToastContextType | null>(null);

export { ToastContext };

export function ToastProvider({ children }: ToastProviderProps) {
  const addToast = (toast: Toast) => {
    console.log("Toast added:", toast);
  };

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
    </ToastContext.Provider>
  )
}