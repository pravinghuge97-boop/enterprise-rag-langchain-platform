import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './Dropdown.css';

export const Dropdown = ({
  trigger,
  items = [],
  align = 'left',
  className = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className={`ui-dropdown ${className}`} ref={dropdownRef}>
      <div 
        className="ui-dropdown-trigger" 
        onClick={() => setIsOpen(!isOpen)}
      >
        {trigger}
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -5, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -5, scale: 0.95 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className={`ui-dropdown-menu ui-dropdown-menu--${align}`}
          >
            {items.map((item, index) => {
              if (item.divider) {
                return <div key={index} className="ui-dropdown-divider" />;
              }

              const Icon = item.icon;
              return (
                <button
                  key={index}
                  className={`ui-dropdown-item ${item.danger ? 'ui-dropdown-item--danger' : ''}`}
                  onClick={() => {
                    item.onClick && item.onClick();
                    setIsOpen(false);
                  }}
                >
                  {Icon && <Icon size={16} className="ui-dropdown-item-icon" />}
                  {item.label}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
