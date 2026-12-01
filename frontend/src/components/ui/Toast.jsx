import React, { createContext, useContext, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import './Toast.css';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((message, type = 'info') => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => removeToast(id), 4000);
  }, [removeToast]);

  const toast = {
    success: (msg) => addToast(msg, 'success'),
    error: (msg) => addToast(msg, 'error'),
    warning: (msg) => addToast(msg, 'warning'),
    info: (msg) => addToast(msg, 'info'),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="ui-toast-container">
        <AnimatePresence>
          {toasts.map((t) => (
            <ToastItem key={t.id} toast={t} onClose={() => removeToast(t.id)} />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within a ToastProvider');
  return context;
};

const ToastItem = ({ toast, onClose }) => {
  const icons = {
    success: <CheckCircle className="ui-toast-icon ui-toast-icon--success" size={20} />,
    error: <XCircle className="ui-toast-icon ui-toast-icon--error" size={20} />,
    warning: <AlertTriangle className="ui-toast-icon ui-toast-icon--warning" size={20} />,
    info: <Info className="ui-toast-icon ui-toast-icon--info" size={20} />
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
      className={`ui-toast ui-toast--${toast.type}`}
    >
      <div className="ui-toast-content">
        {icons[toast.type]}
        <span className="ui-toast-message">{toast.message}</span>
      </div>
      <button className="ui-toast-close" onClick={onClose} aria-label="Close toast">
        <X size={16} />
      </button>
      <div className="ui-toast-progress">
        <div className="ui-toast-progress-bar" />
      </div>
    </motion.div>
  );
};
