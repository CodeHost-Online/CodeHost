'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface DropdownOption {
  value: string;
  label: string;
}

export interface DropdownSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
  wrapperClassName?: string;
  menuClassName?: string;
  size?: 'xs' | 'sm' | 'md';
  placeholder?: string;
}

interface MenuPosition {
  top?: number;
  bottom?: number;
  left: number;
  minWidth: number;
  maxWidth: number;
}

export default function DropdownSelect({
  value,
  onChange,
  options,
  ariaLabel,
  disabled = false,
  className = '',
  wrapperClassName = 'inline-block',
  menuClassName = '',
  size = 'md',
  placeholder = 'Select...',
}: DropdownSelectProps) {
  const listboxId = useId();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const [menuPos, setMenuPos] = useState<MenuPosition | null>(null);

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  const computeMenuPosition = useCallback((): MenuPosition | null => {
    const el = triggerRef.current;
    if (!el || typeof window === 'undefined') return null;
    const rect = el.getBoundingClientRect();
    const estimatedHeight = Math.min(264, options.length * 36 + 16);
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < estimatedHeight && rect.top > estimatedHeight;
    const minWidth = Math.max(rect.width, 168);
    const maxWidth = Math.min(340, window.innerWidth - 16);
    const effectiveWidth = Math.min(minWidth, maxWidth);
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - effectiveWidth - 8));

    if (openUpward) {
      return {
        bottom: window.innerHeight - rect.top + 6,
        left,
        minWidth,
        maxWidth,
      };
    }
    return {
      top: rect.bottom + 6,
      left,
      minWidth,
      maxWidth,
    };
  }, [options.length]);

  const closeMenu = useCallback(() => {
    setOpen(false);
    setMenuPos(null);
    setHighlightedIndex(-1);
  }, []);

  const openMenu = useCallback(
    (initialHighlight?: number) => {
      if (disabled) return;
      const pos = computeMenuPosition();
      setMenuPos(pos);
      setOpen(true);
      setHighlightedIndex(
        initialHighlight !== undefined ? initialHighlight : selectedIndex >= 0 ? selectedIndex : 0
      );
    },
    [disabled, computeMenuPosition, selectedIndex]
  );

  const toggleMenu = () => {
    if (open) closeMenu();
    else openMenu();
  };

  const selectOption = (opt: DropdownOption) => {
    if (opt.value !== value) {
      onChange(opt.value);
    }
    closeMenu();
    triggerRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      closeMenu();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMenu();
        triggerRef.current?.focus();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightedIndex((prev) => (prev + 1) % options.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightedIndex((prev) => (prev <= 0 ? options.length - 1 : prev - 1));
      } else if (e.key === 'Home') {
        e.preventDefault();
        setHighlightedIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setHighlightedIndex(Math.max(0, options.length - 1));
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const opt = options[highlightedIndex];
        if (opt) {
          if (opt.value !== value) onChange(opt.value);
          closeMenu();
          triggerRef.current?.focus();
        }
      }
    };

    const handleScroll = (e: Event) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) {
        return;
      }
      closeMenu();
    };

    const handleResize = () => {
      closeMenu();
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleResize);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
    };
  }, [open, options, highlightedIndex, value, onChange, closeMenu]);

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openMenu(selectedIndex >= 0 ? selectedIndex : 0);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        openMenu(selectedIndex >= 0 ? selectedIndex : Math.max(0, options.length - 1));
      }
    }
  };

  const sizeClass =
    size === 'xs'
      ? 'h-7 px-2.5 text-[10px] rounded-lg gap-1.5'
      : size === 'sm'
      ? 'h-8 px-2.5 text-xs rounded-lg gap-1.5'
      : 'h-9 px-3 text-xs rounded-lg gap-2';

  return (
    <div className={`relative ${wrapperClassName}`}>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={toggleMenu}
        onKeyDown={handleTriggerKeyDown}
        className={`inline-flex items-center justify-between bg-white dark:bg-[#161B26] border border-slate-200/90 dark:border-[#232A3A] text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-[#33405A] hover:bg-slate-50/70 dark:hover:bg-[#1C2230] font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:border-[#0052FF] dark:focus:border-[#3B82F6] focus:ring-2 focus:ring-blue-500/15 dark:focus:ring-blue-500/25 ${sizeClass} ${
          open ? 'border-[#0052FF] dark:border-[#3B82F6] ring-2 ring-blue-500/15 dark:ring-blue-500/25' : ''
        } ${className}`}
      >
        <span className="truncate">{selectedOption ? selectedOption.label : placeholder}</span>
        <ChevronDown
          size={size === 'xs' ? 12 : 14}
          className={`shrink-0 text-slate-400 dark:text-slate-400 transition-transform duration-150 ${
            open ? 'rotate-180 text-[#0052FF] dark:text-[#5B94FF]' : ''
          }`}
        />
      </button>

      {open && menuPos && (
        <div
          ref={menuRef}
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          style={{
            top: menuPos.top,
            bottom: menuPos.bottom,
            left: menuPos.left,
            minWidth: menuPos.minWidth,
            maxWidth: menuPos.maxWidth,
          }}
          className={`fixed z-[80] rounded-xl bg-white dark:bg-[#11151E] border border-slate-200/90 dark:border-[#232A3A] shadow-xl shadow-slate-900/12 dark:shadow-black/65 p-1.5 max-h-64 overflow-y-auto animate-dropdown-pop ${menuClassName}`}
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isHighlighted = idx === highlightedIndex;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setHighlightedIndex(idx)}
                onClick={() => selectOption(opt)}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50/90 dark:bg-[#0052FF]/15 text-[#0052FF] dark:text-[#8AB4FF] font-semibold'
                    : isHighlighted
                    ? 'bg-slate-100/80 dark:bg-[#1C2230] text-slate-900 dark:text-slate-100 font-medium'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-[#1C2230] font-medium'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && (
                  <Check size={13} className="shrink-0 text-[#0052FF] dark:text-[#5B94FF]" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
