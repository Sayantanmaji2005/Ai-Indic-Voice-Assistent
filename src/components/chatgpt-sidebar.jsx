"use client";
import React, { useState } from "react";
import { AudioWaveform, FileText, Image as ImageIcon, MessageSquare, MoreHorizontal, PanelLeftClose, Pin, Search, SquarePen, X } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { UserProfileMenu } from "@/components/user-profile-menu";
import { DeleteChatModal } from "@/components/delete-chat-modal";
import { ConversationActionMenu } from "@/components/conversation-action-menu";

export const ChatGptSidebar = React.memo(function ChatGptSidebar({
    currentQuery,
    activeChatId = null,
    onNewChat,
    onSelectChat,
    isOpen,
    onToggle,
    onReturnHome,
}) {
    const { history, deleteHistoryItem, renameHistoryItem, togglePinHistoryItem } = useAuth();
    const [activeItem, setActiveItem] = useState("");
    const [filterSearch, setFilterSearch] = useState("");
    const [isSearchingHistory, setIsSearchingHistory] = useState(false);
    const [pendingDeleteItem, setPendingDeleteItem] = useState(null);
    const [menuState, setMenuState] = useState({ item: null, anchorRect: null });
    const [editingId, setEditingId] = useState(null);
    const [editingValue, setEditingValue] = useState("");

    React.useEffect(() => {
        setActiveItem(currentQuery || "");
    }, [currentQuery]);

    const handleNewChat = () => {
        setActiveItem("");
        setFilterSearch("");
        setIsSearchingHistory(false);
        setEditingId(null);
        onNewChat();
        if (typeof window !== "undefined" && window.innerWidth <= 768 && onToggle) {
            onToggle();
        }
    };

    const handleConfirmDelete = () => {
        if (!pendingDeleteItem) return;
        const deletedId = pendingDeleteItem.id;
        const deletedQuery = pendingDeleteItem.query;
        deleteHistoryItem(deletedId);
        setPendingDeleteItem(null);

        if (
            (activeChatId && activeChatId === deletedId) ||
            (currentQuery && currentQuery === deletedQuery) ||
            (activeItem && activeItem === deletedQuery)
        ) {
            setActiveItem("");
            onNewChat?.();
        }
    };

    const handleCommitRename = () => {
        if (editingId && editingValue.trim()) {
            renameHistoryItem?.(editingId, editingValue.trim());
        }
        setEditingId(null);
        setEditingValue("");
    };

    const topMenuItems = [
        { id: "new", label: "New chat", icon: SquarePen, action: handleNewChat },
    ];

    const filteredHistory = history.filter((item) => {
        const displayLabel = (item.title || item.query || "").toLowerCase();
        const rawQuery = (item.query || "").toLowerCase();
        const term = filterSearch.toLowerCase();
        return displayLabel.includes(term) || rawQuery.includes(term);
    });

    return (
        <>
            <aside className={`gpt-sidebar ${isOpen ? "sidebar-open" : "sidebar-collapsed"}`}>
                {/* Top Header Row */}
                <div className="gpt-sidebar-header">
                    <div
                        className="designer-brand-wordmark"
                        onClick={onReturnHome}
                        style={{ cursor: onReturnHome ? "pointer" : "default" }}
                        role="button"
                        tabIndex={0}
                        aria-label="Indica AI Voice Assistant"
                    >
                        <span className="wordmark-main">
                            Indic<span className="wordmark-highlight">a</span>
                        </span>
                        <span className="wordmark-badge">AI</span>
                    </div>
                    <div className="gpt-header-actions">
                        <button
                            className="gpt-icon-btn"
                            onClick={() => setIsSearchingHistory(!isSearchingHistory)}
                            title="Search chats"
                            aria-label="Search chats"
                        >
                            <Search size={17} strokeWidth={1.75} />
                        </button>
                        <button
                            className="gpt-icon-btn"
                            onClick={onToggle}
                            title="Close sidebar"
                            aria-label="Toggle sidebar"
                        >
                            <PanelLeftClose size={17} strokeWidth={1.75} />
                        </button>
                    </div>
                </div>

                {isSearchingHistory && (
                    <div className="gpt-history-search-bar">
                        <Search size={14} strokeWidth={1.75} className="gpt-search-icon" />
                        <input
                            type="text"
                            placeholder="Search recent chats..."
                            value={filterSearch}
                            onChange={(e) => setFilterSearch(e.target.value)}
                            autoFocus
                        />
                        {filterSearch && (
                            <button onClick={() => setFilterSearch("")}>
                                <X size={13} strokeWidth={2} />
                            </button>
                        )}
                    </div>
                )}

                {/* New Chat Button */}
                <div className="gpt-nav-list">
                    {topMenuItems.map((item) => (
                        <button key={item.id} className="gpt-nav-item gpt-new-chat-btn" onClick={item.action}>
                            <item.icon size={16} strokeWidth={1.75} className="gpt-nav-icon" />
                            <span>{item.label}</span>
                        </button>
                    ))}
                </div>

                {/* Recents Section */}
                <div className="gpt-recents-section">
                    <div className="gpt-recents-heading-row">
                        <span className="gpt-recents-heading">Recents</span>
                        {history.length > 0 && (
                            <span className="gpt-recents-count">{history.length}</span>
                        )}
                    </div>
                    <div className="gpt-recents-list">
                        {filteredHistory.length === 0 ? (
                            <div className="gpt-empty-recents">
                                {filterSearch ? "No matching chats" : "No recent chats"}
                            </div>
                        ) : (
                            filteredHistory.map((item) => {
                                const displayTitle = item.title || item.query;
                                const isSelected = (activeChatId && activeChatId === item.id) || (!activeChatId && (activeItem === item.query || currentQuery === item.query));
                                const isEditing = editingId === item.id;
                                const isMenuActive = menuState.item?.id === item.id;
                                const isLiveThread = item.type === "live" || String(item.id || "").startsWith("live_");
                                const itemAttachment = item.result?.attachedFile || item.messages?.find((m) => m.attachment)?.attachment;
                                const isGeneratedImgThread = item.mode === "generate_image" || Boolean(item.result?.generatedImage);
                                const isGeneratedDocThread = item.mode === "document" || Boolean(item.result?.isGeneratedDocument);
                                const isPhotoThread = isGeneratedImgThread || Boolean(itemAttachment && String(itemAttachment.type || "").startsWith("image/"));
                                const isDocThread = isGeneratedDocThread || Boolean(itemAttachment && !isPhotoThread);

                                return (
                                    <div
                                        key={item.id}
                                        className={`gpt-recent-item ${isSelected ? "active" : ""} ${isMenuActive ? "menu-open" : ""}`}
                                        onClick={() => {
                                            if (isEditing) return;
                                            setActiveItem(item.query);
                                            onSelectChat(item.query, item.language, item.mode, item);
                                            if (typeof window !== "undefined" && window.innerWidth <= 768 && onToggle) {
                                                onToggle();
                                            }
                                        }}
                                        title={isLiveThread ? `Live Voice: ${displayTitle}` : itemAttachment ? `${displayTitle} (${itemAttachment.name})` : displayTitle}
                                    >
                                        <div className="gpt-recent-left">
                                            {item.pinned ? (
                                                <Pin size={12.5} strokeWidth={2} className="gpt-recent-pin-icon" />
                                            ) : isLiveThread ? (
                                                <AudioWaveform size={13.5} strokeWidth={1.9} className="gpt-recent-live-icon" />
                                            ) : isPhotoThread ? (
                                                <ImageIcon size={13} strokeWidth={1.9} className="gpt-recent-doc-icon" />
                                            ) : isDocThread ? (
                                                <FileText size={13} strokeWidth={1.9} className="gpt-recent-doc-icon" />
                                            ) : (
                                                <MessageSquare size={13} strokeWidth={1.75} className="gpt-recent-icon" />
                                            )}

                                            {isEditing ? (
                                                <input
                                                    type="text"
                                                    className="gpt-recent-rename-input"
                                                    value={editingValue}
                                                    onChange={(e) => setEditingValue(e.target.value)}
                                                    onClick={(e) => e.stopPropagation()}
                                                    onBlur={handleCommitRename}
                                                    onKeyDown={(e) => {
                                                        if (e.key === "Enter") {
                                                            e.preventDefault();
                                                            handleCommitRename();
                                                        } else if (e.key === "Escape") {
                                                            setEditingId(null);
                                                            setEditingValue("");
                                                        }
                                                    }}
                                                    autoFocus
                                                />
                                            ) : (
                                                <span className="gpt-recent-text">{displayTitle}</span>
                                            )}
                                        </div>

                                        {!isEditing && (
                                            <button
                                                type="button"
                                                className="gpt-recent-more-btn"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    const rect = e.currentTarget.getBoundingClientRect();
                                                    setMenuState({ item, anchorRect: rect });
                                                }}
                                                title="Conversation options"
                                                aria-label={`Options for ${displayTitle}`}
                                            >
                                                <MoreHorizontal size={15} strokeWidth={2} />
                                            </button>
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* Bottom User Profile Section with Menu Dropdown */}
                <UserProfileMenu variant="sidebar" onSelectHistory={onSelectChat} />
            </aside>

            {/* ChatGPT-style 3-dots Floating Popover Menu */}
            <ConversationActionMenu
                isOpen={Boolean(menuState.item)}
                anchorRect={menuState.anchorRect}
                isPinned={Boolean(menuState.item?.pinned)}
                onClose={() => setMenuState({ item: null, anchorRect: null })}
                onPinToggle={() => {
                    if (menuState.item) {
                        togglePinHistoryItem?.(menuState.item.id);
                    }
                }}
                onRename={() => {
                    if (menuState.item) {
                        setEditingId(menuState.item.id);
                        setEditingValue(menuState.item.title || menuState.item.query);
                    }
                }}
                onCopy={() => {
                    if (menuState.item && typeof navigator !== "undefined" && navigator.clipboard) {
                        const textToCopy = menuState.item.result?.answer || menuState.item.query;
                        void navigator.clipboard.writeText(textToCopy);
                    }
                }}
                onDelete={() => {
                    if (menuState.item) {
                        setPendingDeleteItem(menuState.item);
                    }
                }}
            />

            {/* ChatGPT-style Red Delete Confirmation Modal */}
            <DeleteChatModal
                isOpen={Boolean(pendingDeleteItem)}
                title="Delete chat?"
                itemLabel={pendingDeleteItem?.title || pendingDeleteItem?.query}
                confirmLabel="Delete"
                onCancel={() => setPendingDeleteItem(null)}
                onConfirm={handleConfirmDelete}
            />
        </>
    );
});
