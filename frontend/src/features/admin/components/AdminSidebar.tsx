import React from 'react';
import {
  BarChart3,
  BookOpen,
  Inbox,
  Layers,
  LogOut,
  Package,
  Settings,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Dialog } from '../../../components/common/Dialog';
import { ThemeToggle } from '../../../components/common/ThemeToggle';
import { resolveApiUrl } from '../../../services/api/axiosInstance';
import {
  ADMIN_ROLE_LABELS,
  hasPermission,
  type AdminUser,
  type Permission,
} from '../../../types';
import type { AdminTab } from '../types';

interface AdminSidebarProps {
  admin: AdminUser;
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  onLogout: () => void;
  pendingOrders?: number;
  messageCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function AdminSidebar({
  admin,
  activeTab,
  onSelectTab,
  onLogout,
  pendingOrders,
  messageCount,
  mobileOpen,
  onCloseMobile,
}: AdminSidebarProps) {
  const allNavItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    permission?: Permission;
  }> = [
    {
      id: 'overview',
      label: 'Overview',
      icon: <BarChart3 className="h-4 w-4" aria-hidden="true" />,
      permission: 'dashboard:read',
    },
    {
      id: 'orders',
      label: 'Orders & Sales',
      icon: <Package className="h-4 w-4" aria-hidden="true" />,
      badge: pendingOrders,
      permission: 'orders:read',
    },
    {
      id: 'products',
      label: 'Inventory',
      icon: <Layers className="h-4 w-4" aria-hidden="true" />,
      permission: 'products:read',
    },
    {
      id: 'customers',
      label: 'Customers',
      icon: <Users className="h-4 w-4" aria-hidden="true" />,
      permission: 'customers:read',
    },
    {
      id: 'messages',
      label: 'Messages',
      icon: <Inbox className="h-4 w-4" aria-hidden="true" />,
      badge: messageCount,
      permission: 'messages:read',
    },
    { id: 'settings', label: 'Settings', icon: <Settings className="h-4 w-4" aria-hidden="true" /> },
  ];

  const navItems = allNavItems.filter(
    (item) => !item.permission || hasPermission(admin.permissions, item.permission)
  );
  const roleLabel = ADMIN_ROLE_LABELS[admin.role] || admin.role;

  return (
    <>
      <aside className="hidden w-[260px] shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-[var(--border-subtle)] px-6">
          <Link to="/" className="font-display text-base font-bold tracking-tight text-[var(--text-main)]">
            Vanguard Atelier
          </Link>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-text)]">
            Admin
          </span>
        </div>

        <nav className="flex-1 space-y-1 p-4" aria-label="Admin sections">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[var(--brand-solid)] text-[var(--brand-solid-text)]'
                    : 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-main)]'
                }`}
              >
                <span className="flex items-center gap-3">
                  {item.icon}
                  {item.label}
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      active ? 'opacity-85' : 'text-[var(--accent-text)]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-[var(--border-subtle)] p-4">
          <div className="flex items-center justify-between gap-2 px-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[var(--text-main)]">{admin.name}</p>
              <p className="truncate text-xs text-[var(--text-muted)]">{admin.email}</p>
              <span className="mt-1 inline-block rounded-md bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[var(--accent-text)]">
                {roleLabel}
              </span>
            </div>
            <ThemeToggle />
          </div>
          <a
            href={resolveApiUrl('/api/docs')}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)]"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Swagger API Docs
          </a>
          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="flex-1 rounded-xl border border-[var(--border-strong)] px-3 py-2 text-center text-xs font-medium text-[var(--text-main)] hover:bg-[var(--bg-subtle)]"
            >
              Storefront
            </Link>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] px-3 py-2 text-xs font-medium text-[var(--danger-text)] hover:bg-[var(--danger-bg)]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      <Dialog
        open={mobileOpen}
        onClose={onCloseMobile}
        title="Vanguard Admin"
        variant="drawer-left"
        closedby="any"
      >
        <div className="flex min-h-full flex-col justify-between p-4">
          <nav aria-label="Mobile admin sections" className="space-y-1">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    onSelectTab(item.id);
                    onCloseMobile();
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                    active
                      ? 'bg-[var(--brand-solid)] text-[var(--brand-solid-text)]'
                      : 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    {item.icon}
                    {item.label}
                  </span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span className="font-mono text-xs tabular-nums">{item.badge}</span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="mt-6 space-y-2 border-t border-[var(--border-subtle)] pt-4">
            <div className="px-1">
              <span className="inline-block rounded-md bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[var(--accent-text)]">
                {roleLabel}
              </span>
            </div>
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-medium text-[var(--text-muted)]">Color Theme</span>
              <ThemeToggle />
            </div>
            <a
              href={resolveApiUrl('/api/docs')}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-xl border border-[var(--border-subtle)] py-2 text-center text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)]"
            >
              Swagger API Docs
            </a>
            <Link
              to="/"
              onClick={onCloseMobile}
              className="block rounded-xl border border-[var(--border-strong)] py-2 text-center text-xs font-medium text-[var(--text-main)] hover:bg-[var(--bg-subtle)]"
            >
              View Storefront
            </Link>
            <button
              type="button"
              onClick={onLogout}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--danger-border)] py-2.5 text-sm font-medium text-[var(--danger-text)] hover:bg-[var(--danger-bg)]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
