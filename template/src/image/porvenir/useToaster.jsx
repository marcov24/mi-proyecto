// ruta: src/hooks/useToaster.jsx

import { createContext, useContext } from "react";
import { Notyf } from "notyf";
import 'notyf/notyf.min.css';
import popSound from "../assets/sound/pop_sound.mp3";

const ToastContext = createContext();

const notyf = new Notyf({
  duration: 10000,
  position: {
    x: 'right',
    y: 'bottom',
  },
  dismissible: true,
  ripple: true,
  types: [
    {
      type: 'success',
      background: '#10B981',
      icon: {
        className: 'notyf__icon--success',
        tagName: 'span',
      }
    },
    {
      type: 'error',
      background: '#EF4444',
      icon: {
        className: 'notyf__icon--error',
        tagName: 'span',
      }
    },
    {
      type: 'warning',
      background: '#F59E0B',
      icon: {
        className: 'notyf__icon--warning',
        tagName: 'span',
      }
    },
    {
      type: 'info',
      background: '#3B82F6',
      icon: {
        className: 'notyf__icon--info',
        tagName: 'span',
      }
    }
  ]
});

const playSound = () => {
  const audio = new Audio(popSound);
  audio.play().catch(err => console.error("Error playing sound:", err));
};

export function ToastProvider({ children }) {
  const addToast = ({ title, message, variant = "default" }) => {
    playSound();

    let notyfType = 'success';
    switch (variant) {
      case 'destructive':
        notyfType = 'error';
        break;
      case 'success':
        notyfType = 'success';
        break;
      case 'warning':
        notyfType = 'warning';
        break;
      case 'info':
        notyfType = 'info';
        break;
      default:
        notyfType = 'success';
    }

    const fullMessage = title + (message ? `<br><small>${message}</small>` : '');

    notyf.open({
      type: notyfType,
      message: fullMessage,
    });
  };

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}