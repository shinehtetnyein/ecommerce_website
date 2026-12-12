import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { type ThemePreference, useTheme } from '../../app/providers/ThemeProvider';

export function ThemeToggle({ className = '' }: { className?: string }) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      aria-pressed={isDark}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--text-main)] ${className}`}
    >
      {isDark ? (
        <Sun className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}

export function ThemeSelector() {
  const { preference, systemTheme, setPreference } = useTheme();

  const options: Array<{
    value: ThemePreference;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      value: 'system',
      label: `System (${systemTheme === 'dark' ? 'Dark' : 'Light'})`,
      icon: <Monitor className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      value: 'light',
      label: 'Light',
      icon: <Sun className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      value: 'dark',
      label: 'Dark',
      icon: <Moon className="h-3.5 w-3.5" aria-hidden="true" />,
    },
  ];

  return (
    <div role="radiogroup" aria-label="Color theme preference" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      {options.map((option) => {
        const checked = preference === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={checked}
            onClick={() => setPreference(option.value)}
            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors ${
              checked
                ? 'border-[#4F46E5] bg-[#6366F1]/12 text-[var(--accent-text)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
            }`}
          >
            {option.icon}
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
