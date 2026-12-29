import React from 'react';
import { LogOut, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import EmoLearnLogo from './EmoLearnLogo';

export default function Sidebar({
  items,
  activeId,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  userInitial,
  displayName,
  journalCount,
  onLogout,
}) {
  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          className="sidebar-overlay"
          aria-label="Close navigation menu"
          onClick={onCloseMobile}
        />
      )}
      <aside
        className={`sidebar${collapsed ? ' collapsed' : ''}${mobileOpen ? ' mobile-open' : ''}`}
        aria-label="Primary navigation"
      >
        <div>
          <div className="sidebar-brand">
            <div className="brand-lockup">
              <EmoLearnLogo size={38} variant="lavender" />
              <div className="brand-text">
                <span className="brand-name">EmoLearn</span>
                <span className="brand-sub">Understand &amp; grow</span>
              </div>
            </div>
          </div>

          <nav className="sidebar-nav" role="tablist" aria-label="Sections">
            {items.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`sidebar-tab-${id}`}
                className={activeId === id ? 'active' : ''}
                aria-selected={activeId === id}
                aria-controls={`panel-${id}`}
                title={collapsed ? label : undefined}
                onClick={() => onNavigate(id)}
              >
                <Icon size={18} aria-hidden="true" />
                <span className="nav-label">{label}</span>
                {id === 'journal' && journalCount > 0 && (
                  <span className="sidebar-badge">{journalCount}</span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <span className="user-avatar" aria-hidden="true">{userInitial}</span>
            <div className="user-meta">
              <span className="user-email" title={displayName}>{displayName}</span>
              <span className="user-sub">Private account</span>
            </div>
          </div>
          <div className="sidebar-actions">
            <button type="button" className="btn ghost sm logout-btn" onClick={onLogout}>
              <LogOut size={15} aria-hidden="true" />
              <span className="logout-text">Log out</span>
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
