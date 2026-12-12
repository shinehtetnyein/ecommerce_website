import React from 'react';

export interface SidebarProps {
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export function Sidebar({ title, children, className = '' }: SidebarProps) {
  return (
    <aside
      aria-label={title || 'Sidebar'}
      className={`border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] ${className}`}
    >
      {title && (
        <div className="border-b border-[var(--border-subtle)] px-5 py-4">
          <h2 className="font-display text-sm font-semibold text-[var(--text-main)]">{title}</h2>
        </div>
      )}
      {children}
    </aside>
  );
}
