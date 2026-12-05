"use client";
import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { History, LogOut, MoreHorizontal, Pin, PinOff, Search, Sparkles, Trash2, X } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { DeleteChatModal } from "@/components/delete-chat-modal";
export function UserProfileMenu({ variant = "topbar", onSelectHistory, }) {
    const { user, isAuthenticated, openAuthModal, logout, history, clearHistory, deleteHistoryItem, togglePinHistoryItem } = useAuth();
    const [isOpen, setIsOpen] = useState(false);
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [historySearch, setHistorySearch] = useState("");
    const [pendingDeleteItem, setPendingDeleteItem] = useState(null);
    const [pendingClearAll, setPendingClearAll] = useState(false);
    const [avatarError, setAvatarError] = useState(false);
    const menuRef = useRef(null);

    useEffect(() => {
        if (!showHistoryModal) {
            setHistorySearch("");
            return;
        }
        const onKeyDown = (e) => {
            if (e.key === "Escape" && !pendingDeleteItem && !pendingClearAll) {
                setShowHistoryModal(false);
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [showHistoryModal, pendingDeleteItem, pendingClearAll]);

    useEffect(() => {
        setAvatarError(false);
    }, [user?.avatar]);

    useEffect(() => {
        function handleClickOutside(event) {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);
    if (!isAuthenticated || !user) {
        if (variant === "sidebar") {
            return (<div className="gpt-user-footer gpt-user-logged-out" onClick={openAuthModal} role="button" tabIndex={0} title="Sign in with Google">
          <div className="gpt-user-left">
            <div className="gpt-logged-out-avatar">
              <svg viewBox="0 0 24 24" width="16" height="16">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"/>
                <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.16 0 9.97 0 12s.45 3.84 1.25 5.42l4.03-3.15z"/>
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
              </svg>
            </div>
            <div className="gpt-user-info">
              <span className="gpt-user-name">Sign In</span>
              <span className="gpt-user-sub">Google Account</span>
            </div>
          </div>
          <Sparkles size={14} style={{ color: "#d35b37", flexShrink: 0 }}/>
        </div>);
        }
        return (<button className="google-top-signin-btn" onClick={openAuthModal}>
        <svg className="google-icon-sm" viewBox="0 0 24 24" width="16" height="16">
          <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"/>
          <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.16 0 9.97 0 12s.45 3.84 1.25 5.42l4.03-3.15z"/>
          <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
        </svg>
        <span>Sign in with Google</span>
      </button>);
    }
    const initials = (user.name || "User")
        .trim()
        .split(/\s+/)
        .map((n) => n[0])
        .filter(Boolean)
        .slice(0, 2)
        .join("")
        .toUpperCase() || "U";
    return (<div className="profile-menu-container" ref={menuRef}>
      {variant === "sidebar" ? (<div className="gpt-user-footer profile-mini" onClick={() => setIsOpen(!isOpen)} role="button" tabIndex={0} aria-expanded={isOpen}>
          <div className="gpt-user-left">
            {user.avatar && !avatarError ? (
              <img
                src={user.avatar}
                alt={user.name}
                referrerPolicy="no-referrer"
                crossOrigin="anonymous"
                onError={() => setAvatarError(true)}
                className="gpt-user-avatar"
              />
            ) : (
              <div className="gpt-user-avatar-fallback">{initials}</div>
            )}
            <div className="gpt-user-info">
              <strong>{user.name.toUpperCase()}</strong>
              <small>Personal workspace</small>
            </div>
          </div>
          <MoreHorizontal size={17} strokeWidth={1.75} style={{ color: "#71717a", flexShrink: 0 }}/>
        </div>) : (<button className="avatar-btn" onClick={() => setIsOpen(!isOpen)} aria-label="User profile menu" aria-expanded={isOpen}>
          {user.avatar && !avatarError ? (
            <img
              src={user.avatar}
              alt={user.name}
              referrerPolicy="no-referrer"
              crossOrigin="anonymous"
              onError={() => setAvatarError(true)}
              className="avatar-img-top"
            />
          ) : (
            <span className="avatar-initials-top">{initials}</span>
          )}
        </button>)}

      {isOpen && (<div className={`user-dropdown ${variant === "sidebar" ? "dropdown-sidebar" : "dropdown-topbar"}`}>
          <div className="dropdown-user-header">
            {user.avatar && !avatarError ? (
              <img
                src={user.avatar}
                alt={user.name}
                referrerPolicy="no-referrer"
                crossOrigin="anonymous"
                onError={() => setAvatarError(true)}
                className="dropdown-avatar"
              />
            ) : (
              <span className="dropdown-avatar-initials">{initials}</span>
            )}
            <div className="dropdown-user-details">
              <strong>{user.name}</strong>
              <span>{user.email}</span>
              <div className="google-badge">
                <svg viewBox="0 0 24 24" width="12" height="12">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"/>
                  <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.16 0 9.97 0 12s.45 3.84 1.25 5.42l4.03-3.15z"/>
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
                </svg>
                <span>Google Verified</span>
              </div>
            </div>
          </div>

          <div className="dropdown-divider"/>

          <button className="dropdown-item" onClick={() => {
                setShowHistoryModal(true);
                setIsOpen(false);
            }}>
            <History size={15}/>
            <span>Manage Chat History</span>
          </button>

          <button className="dropdown-item logout-item" onClick={() => {
                logout();
                setIsOpen(false);
            }}>
            <LogOut size={15}/>
            <span>Sign Out</span>
          </button>
        </div>)}

      {showHistoryModal && typeof document !== "undefined" && createPortal(
        <div
          className="history-modal-overlay"
          onClick={() => setShowHistoryModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="manage-history-modal-title"
        >
          <div className="history-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="history-header">
              <div className="history-title-block">
                <div className="history-icon-badge">
                  <History size={18} />
                </div>
                <div className="history-title-meta">
                  <div className="history-title-row">
                    <h3 id="manage-history-modal-title">Manage Chat History</h3>
                    {history.length > 0 && (
                      <span className="history-count-pill">{history.length}</span>
                    )}
                  </div>
                  <small className="history-account-sub">
                    {user?.email ? `Account: ${user.email}` : "Guest Session"}
                  </small>
                </div>
              </div>
              <div className="history-header-actions">
                {history.length > 0 && (
                  <button
                    type="button"
                    className="clear-history-btn"
                    onClick={() => setPendingClearAll(true)}
                  >
                    <Trash2 size={13} />
                    <span>Clear all</span>
                  </button>
                )}
                <button
                  type="button"
                  className="history-close-btn"
                  onClick={() => setShowHistoryModal(false)}
                  aria-label="Close chat history"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {history.length > 0 && (
              <div className="history-search-wrap">
                <Search size={14} className="history-search-icon" />
                <input
                  type="text"
                  className="history-search-input"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search past conversations..."
                  aria-label="Filter chat history"
                />
                {historySearch && (
                  <button
                    type="button"
                    className="history-search-clear"
                    onClick={() => setHistorySearch("")}
                    aria-label="Clear search filter"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            )}

            <div className="history-list">
              {(() => {
                const needle = historySearch.trim().toLowerCase();
                const filteredHistory = needle
                  ? history.filter((item) =>
                      String(item?.title || item?.query || "").toLowerCase().includes(needle)
                    )
                  : history;

                if (history.length === 0) {
                  return (
                    <div className="history-empty">
                      <History size={26} strokeWidth={1.6} />
                      <p>No search history yet. Try asking or speaking in any Indian language!</p>
                    </div>
                  );
                }

                if (filteredHistory.length === 0) {
                  return (
                    <div className="history-empty">
                      <Search size={24} strokeWidth={1.6} />
                      <p>No chats match &ldquo;{historySearch}&rdquo;</p>
                    </div>
                  );
                }

                return filteredHistory.map((item) => (
                  <div key={item.id} className={`history-row ${item.pinned ? "is-pinned" : ""}`}>
                    <button
                      type="button"
                      className="history-query-content"
                      onClick={() => {
                        setShowHistoryModal(false);
                        onSelectHistory?.(item.query, item.language, item.mode, item);
                      }}
                    >
                      <span className="history-lang-tag">
                        {String(item.language || "auto").toUpperCase()}
                      </span>
                      <span className="history-text">{item.title || item.query}</span>
                      {item.pinned && (
                        <span className="history-pinned-pill">Pinned</span>
                      )}
                      <small className="history-time">
                        {item.timestamp ? new Date(item.timestamp).toLocaleDateString() : ""}
                      </small>
                    </button>
                    <button
                      type="button"
                      className={`history-pin-item ${item.pinned ? "active" : ""}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePinHistoryItem?.(item.id);
                      }}
                      title={item.pinned ? "Unpin chat" : "Pin chat"}
                      aria-label={item.pinned ? `Unpin ${item.title || item.query}` : `Pin ${item.title || item.query}`}
                    >
                      {item.pinned ? <PinOff size={14} /> : <Pin size={14} />}
                    </button>
                    <button
                      type="button"
                      className="history-delete-item"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPendingDeleteItem(item);
                      }}
                      title="Delete chat"
                      aria-label={`Delete ${item.title || item.query}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ));
              })()}
            </div>
          </div>
        </div>,
        document.body
      )}

      <DeleteChatModal
        isOpen={Boolean(pendingDeleteItem) || pendingClearAll}
        title={pendingClearAll ? "Clear all chat history?" : "Delete chat?"}
        itemLabel={pendingDeleteItem?.query}
        description={pendingClearAll ? "This will permanently delete all saved conversations from your chat history." : undefined}
        confirmLabel={pendingClearAll ? "Delete all" : "Delete"}
        onCancel={() => {
            setPendingDeleteItem(null);
            setPendingClearAll(false);
        }}
        onConfirm={() => {
            if (pendingClearAll) {
                clearHistory();
                setPendingClearAll(false);
                return;
            }
            if (pendingDeleteItem) {
                deleteHistoryItem(pendingDeleteItem.id);
                setPendingDeleteItem(null);
            }
        }}
      />
    </div>);
}
