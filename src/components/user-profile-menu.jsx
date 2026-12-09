"use client";
import React, { useState, useRef, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { Brain, Calendar, Download, History, Images, LogOut, MessageSquare, MoreHorizontal, Pin, PinOff, Search, Sparkles, Trash2, X, ZoomIn } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { DeleteChatModal } from "@/components/delete-chat-modal";

function downloadLibraryImage(dataUrl, rawName = "indica-artwork") {
    if (!dataUrl || typeof document === "undefined") return;
    const isJpeg = dataUrl.startsWith("data:image/jpeg") || dataUrl.startsWith("data:image/jpg");
    const ext = isJpeg ? "jpg" : "png";
    const safeSlug = String(rawName || "indica-artwork")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 42) || "indica-artwork";
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${safeSlug}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}

export function UserProfileMenu({ variant = "topbar", onSelectHistory, }) {
    const { user, userMemory, removeBrainMemoryNote, isAuthenticated, openAuthModal, logout, history, clearHistory, deleteHistoryItem, togglePinHistoryItem } = useAuth();
    const [isOpen, setIsOpen] = useState(false);
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [showLibraryModal, setShowLibraryModal] = useState(false);
    const [showMemoryModal, setShowMemoryModal] = useState(false);
    const [historySearch, setHistorySearch] = useState("");
    const [librarySearch, setLibrarySearch] = useState("");
    const [lightboxItem, setLightboxItem] = useState(null);
    const [pendingDeleteItem, setPendingDeleteItem] = useState(null);
    const [pendingClearAll, setPendingClearAll] = useState(false);
    const [avatarError, setAvatarError] = useState(false);
    const menuRef = useRef(null);
    const brainNotes = userMemory?.brainNotes || [];
    const birthdayCtx = userMemory?.birthdayContext;

    const libraryImages = useMemo(() => {
        const list = [];
        const seen = new Set();
        const pushEntry = (gen, item, msgTimestamp, keySuffix) => {
            if (!gen?.dataUrl || typeof gen.dataUrl !== "string" || !gen.dataUrl.startsWith("data:image/")) return;
            const dedupeId = `${item.id || item.query}::${gen.dataUrl.slice(0, 64)}::${gen.dataUrl.length}`;
            if (seen.has(dedupeId)) return;
            seen.add(dedupeId);
            list.push({
                key: `${item.id || "img"}-${keySuffix}`,
                dataUrl: gen.dataUrl,
                prompt: gen.prompt || item.title || item.query || "Generated Artwork",
                enhancedPrompt: gen.enhancedPrompt || "",
                provider: gen.provider || "Indica AI Studio",
                style: gen.style || "",
                aspectRatio: gen.aspectRatio || "",
                width: gen.width,
                height: gen.height,
                timestamp: msgTimestamp || item.timestamp || 0,
                historyItem: item,
            });
        };

        for (const item of Array.isArray(history) ? history : []) {
            if (!item) continue;
            if (Array.isArray(item.messages)) {
                item.messages.forEach((msg, mIdx) => {
                    if (msg?.role === "assistant" && msg?.result?.generatedImage) {
                        pushEntry(msg.result.generatedImage, item, msg.timestamp, `m${mIdx}`);
                    }
                });
            }
            if (item.result?.generatedImage) {
                pushEntry(item.result.generatedImage, item, item.timestamp, "top");
            }
        }
        return list.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    }, [history]);

    useEffect(() => {
        if (!showHistoryModal && !showLibraryModal && !showMemoryModal) {
            setHistorySearch("");
            setLibrarySearch("");
            setLightboxItem(null);
            return;
        }
        const onKeyDown = (e) => {
            if (e.key !== "Escape") return;
            if (lightboxItem) {
                setLightboxItem(null);
                return;
            }
            if (showLibraryModal) {
                setShowLibraryModal(false);
                return;
            }
            if (showMemoryModal) {
                setShowMemoryModal(false);
                return;
            }
            if (showHistoryModal && !pendingDeleteItem && !pendingClearAll) {
                setShowHistoryModal(false);
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [showHistoryModal, showLibraryModal, showMemoryModal, lightboxItem, pendingDeleteItem, pendingClearAll]);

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
          {showMemoryModal && typeof document !== "undefined" && createPortal(
        <div
          className="history-modal-overlay"
          onClick={() => setShowMemoryModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="indica-memory-modal-title"
        >
          <div className="history-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="history-header">
              <div className="history-title-block">
                <div className="history-icon-badge">
                  <Brain size={18} />
                </div>
                <div className="history-title-meta">
                  <div className="history-title-row">
                    <h3 id="indica-memory-modal-title">Indica Personal Memory</h3>
                    {brainNotes.length > 0 && (
                      <span className="history-count-pill">{brainNotes.length}</span>
                    )}
                  </div>
                  <small className="history-account-sub">
                    Details learned from your daily chats &amp; voice calls
                  </small>
                </div>
              </div>
              <div className="history-header-actions">
                <button
                  type="button"
                  className="history-close-btn"
                  onClick={() => setShowMemoryModal(false)}
                  aria-label="Close memory drawer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="history-list">
              {birthdayCtx?.hasBirthday && (
                <div className="memory-birthday-strip">
                  <Calendar size={15} />
                  <div>
                    <strong>Birthday Saved: {birthdayCtx.dobDisplay}</strong>
                    <small>
                      {birthdayCtx.isBirthdayToday
                        ? "Today is your birthday!"
                        : `${birthdayCtx.daysUntilBirthday} day(s) away — Indica will wish you automatically`}
                    </small>
                  </div>
                </div>
              )}

              {brainNotes.length === 0 ? (
                <div className="history-empty">
                  <Brain size={26} strokeWidth={1.6} />
                  <p>No personal notes stored yet. Tell Indica your birthday, working hours, or daily habits in chat or voice and it will remember automatically.</p>
                </div>
              ) : (
                [...brainNotes].reverse().map((note, idx) => (
                  <div key={`${idx}-${note.slice(0, 24)}`} className="history-row">
                    <div className="history-query-content" style={{ cursor: "default" }}>
                      <span className="history-text" style={{ whiteSpace: "normal", lineHeight: 1.45 }}>
                        {note.replace(/\s*\[DOB:\d{2}-\d{2}\]/g, "")}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="history-delete-item"
                      onClick={() => removeBrainMemoryNote?.(note)}
                      title="Forget this detail"
                      aria-label="Forget this detail"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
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
                setShowLibraryModal(true);
                setIsOpen(false);
            }}>
            <Images size={15}/>
            <span>Library</span>
            {libraryImages.length > 0 && (
              <span className="dropdown-count-pill">{libraryImages.length}</span>
            )}
          </button>

          <button className="dropdown-item" onClick={() => {
                setShowMemoryModal(true);
                setIsOpen(false);
            }}>
            <Brain size={15}/>
            <span>Indica Memory</span>
            {brainNotes.length > 0 && (
              <span className="dropdown-count-pill">{brainNotes.length}</span>
            )}
          </button>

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

      {showLibraryModal && typeof document !== "undefined" && createPortal(
        <div
          className="history-modal-overlay"
          onClick={() => {
            if (lightboxItem) {
              setLightboxItem(null);
            } else {
              setShowLibraryModal(false);
            }
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="image-library-modal-title"
        >
          <div className="history-modal-card library-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="history-header">
              <div className="history-title-block">
                <div className="history-icon-badge">
                  <Images size={18} />
                </div>
                <div className="history-title-meta">
                  <div className="history-title-row">
                    <h3 id="image-library-modal-title">Library</h3>
                    {libraryImages.length > 0 && (
                      <span className="history-count-pill">{libraryImages.length}</span>
                    )}
                  </div>
                  <small className="history-account-sub">
                    All AI images generated across your Indica workspace
                  </small>
                </div>
              </div>
              <div className="history-header-actions">
                <button
                  type="button"
                  className="history-close-btn"
                  onClick={() => {
                    setLightboxItem(null);
                    setShowLibraryModal(false);
                  }}
                  aria-label="Close image library"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {libraryImages.length > 0 && (
              <div className="history-search-wrap">
                <Search size={14} className="history-search-icon" />
                <input
                  type="text"
                  className="history-search-input"
                  value={librarySearch}
                  onChange={(e) => setLibrarySearch(e.target.value)}
                  placeholder="Search generated photos by prompt, style, or engine..."
                  aria-label="Filter image library"
                />
                {librarySearch && (
                  <button
                    type="button"
                    className="history-search-clear"
                    onClick={() => setLibrarySearch("")}
                    aria-label="Clear library filter"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            )}

            <div className="library-body">
              {(() => {
                const needle = librarySearch.trim().toLowerCase();
                const filteredImages = needle
                  ? libraryImages.filter((entry) =>
                      `${entry.prompt} ${entry.enhancedPrompt} ${entry.style} ${entry.provider}`
                        .toLowerCase()
                        .includes(needle)
                    )
                  : libraryImages;

                if (libraryImages.length === 0) {
                  return (
                    <div className="history-empty">
                      <Images size={28} strokeWidth={1.6} />
                      <p>No generated images saved yet. Switch to Generate Photo in the chat bar to create artwork — every image automatically appears here!</p>
                    </div>
                  );
                }

                if (filteredImages.length === 0) {
                  return (
                    <div className="history-empty">
                      <Search size={24} strokeWidth={1.6} />
                      <p>No saved photos match &ldquo;{librarySearch}&rdquo;</p>
                    </div>
                  );
                }

                return (
                  <div className="library-grid">
                    {filteredImages.map((entry) => (
                      <div key={entry.key} className="library-card">
                        <button
                          type="button"
                          className="library-thumb-btn"
                          onClick={() => setLightboxItem(entry)}
                          title="View full image"
                        >
                          <img
                            src={entry.dataUrl}
                            alt={entry.prompt}
                            className="library-thumb-img"
                            loading="lazy"
                          />
                          {entry.style && (
                            <span className="library-style-badge">
                              {entry.style.replace(/_/g, " ")}
                            </span>
                          )}
                          <span className="library-zoom-pill" aria-hidden="true">
                            <ZoomIn size={13} />
                          </span>
                        </button>
                        <div className="library-card-info">
                          <div className="library-card-footer-row">
                            <div className="library-card-text-col">
                              <p className="library-card-prompt" title={entry.prompt}>
                                {entry.prompt}
                              </p>
                              <div className="library-card-meta">
                                <span>{entry.provider}</span>
                                {entry.timestamp > 0 && (
                                  <span>{new Date(entry.timestamp).toLocaleDateString()}</span>
                                )}
                              </div>
                            </div>
                            <div className="library-card-icon-actions">
                              <button
                                type="button"
                                className="library-icon-btn primary"
                                onClick={() => downloadLibraryImage(entry.dataUrl, entry.prompt)}
                                title="Download Image"
                                aria-label="Download Image"
                              >
                                <Download size={15} />
                              </button>
                              {onSelectHistory && entry.historyItem && (
                                <button
                                  type="button"
                                  className="library-icon-btn"
                                  onClick={() => {
                                    setLightboxItem(null);
                                    setShowLibraryModal(false);
                                    onSelectHistory(
                                      entry.historyItem.query,
                                      entry.historyItem.language,
                                      entry.historyItem.mode,
                                      entry.historyItem
                                    );
                                  }}
                                  title="Open in Chat"
                                  aria-label="Open in Chat"
                                >
                                  <MessageSquare size={15} />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>,
        document.body
      )}

      {lightboxItem && typeof document !== "undefined" && createPortal(
        <div
          className="library-lightbox-overlay"
          onClick={() => setLightboxItem(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Full image preview"
        >
          <div
            className="library-lightbox-card"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="library-lightbox-close"
              onClick={() => setLightboxItem(null)}
              aria-label="Close full image preview"
            >
              <X size={16} />
            </button>
            <div className="library-lightbox-img-wrap">
              <img
                src={lightboxItem.dataUrl}
                alt={lightboxItem.prompt}
                className="library-lightbox-img"
              />
            </div>
            <div className="library-lightbox-footer">
              <div className="library-lightbox-text">
                <strong>{lightboxItem.prompt}</strong>
                <small>
                  {lightboxItem.provider}
                  {lightboxItem.width && lightboxItem.height ? ` • ${lightboxItem.width} × ${lightboxItem.height}` : ""}
                  {lightboxItem.style ? ` • ${lightboxItem.style.replace(/_/g, " ")}` : ""}
                </small>
              </div>
              <div className="library-lightbox-actions">
                <button
                  type="button"
                  className="library-icon-btn primary lg"
                  onClick={() => downloadLibraryImage(lightboxItem.dataUrl, lightboxItem.prompt)}
                  title="Download Image"
                  aria-label="Download Image"
                >
                  <Download size={16} />
                </button>
                {onSelectHistory && lightboxItem.historyItem && (
                  <button
                    type="button"
                    className="library-icon-btn lg"
                    onClick={() => {
                      const hItem = lightboxItem.historyItem;
                      setLightboxItem(null);
                      setShowLibraryModal(false);
                      onSelectHistory(hItem.query, hItem.language, hItem.mode, hItem);
                    }}
                    title="Open in Chat"
                    aria-label="Open in Chat"
                  >
                    <MessageSquare size={16} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
      {showMemoryModal && typeof document !== "undefined" && createPortal(
        <div
          className="history-modal-overlay"
          onClick={() => setShowMemoryModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="indica-memory-modal-title"
        >
          <div className="history-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="history-header">
              <div className="history-title-block">
                <div className="history-icon-badge">
                  <Brain size={18} />
                </div>
                <div className="history-title-meta">
                  <div className="history-title-row">
                    <h3 id="indica-memory-modal-title">Indica Personal Memory</h3>
                    {brainNotes.length > 0 && (
                      <span className="history-count-pill">{brainNotes.length}</span>
                    )}
                  </div>
                  <small className="history-account-sub">
                    Details learned from your daily chats &amp; voice calls
                  </small>
                </div>
              </div>
              <div className="history-header-actions">
                <button
                  type="button"
                  className="history-close-btn"
                  onClick={() => setShowMemoryModal(false)}
                  aria-label="Close memory drawer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="history-list">
              {birthdayCtx?.hasBirthday && (
                <div className="memory-birthday-strip">
                  <Calendar size={15} />
                  <div>
                    <strong>Birthday Saved: {birthdayCtx.dobDisplay}</strong>
                    <small>
                      {birthdayCtx.isBirthdayToday
                        ? "Today is your birthday!"
                        : `${birthdayCtx.daysUntilBirthday} day(s) away — Indica will wish you automatically`}
                    </small>
                  </div>
                </div>
              )}

              {brainNotes.length === 0 ? (
                <div className="history-empty">
                  <Brain size={26} strokeWidth={1.6} />
                  <p>No personal notes stored yet. Tell Indica your birthday, working hours, or daily habits in chat or voice and it will remember automatically.</p>
                </div>
              ) : (
                [...brainNotes].reverse().map((note, idx) => (
                  <div key={`${idx}-${note.slice(0, 24)}`} className="history-row">
                    <div className="history-query-content" style={{ cursor: "default" }}>
                      <span className="history-text" style={{ whiteSpace: "normal", lineHeight: 1.45 }}>
                        {note.replace(/\s*\[DOB:\d{2}-\d{2}\]/g, "")}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="history-delete-item"
                      onClick={() => removeBrainMemoryNote?.(note)}
                      title="Forget this detail"
                      aria-label="Forget this detail"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>);
}
