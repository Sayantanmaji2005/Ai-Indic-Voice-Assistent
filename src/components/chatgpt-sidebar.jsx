"use client";
import React, { useState } from "react";
import { MessageSquare, PanelLeftClose, Search, SquarePen, Trash2, X } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { UserProfileMenu } from "@/components/user-profile-menu";
import { DeleteChatModal } from "@/components/delete-chat-modal";

export const ChatGptSidebar = React.memo(function ChatGptSidebar({
    currentQuery,
    onNewChat,
    onSelectChat,
    isOpen,
    onToggle,
    onReturnHome,
}) {
    const { history, deleteHistoryItem } = useAuth();
    const [activeItem, setActiveItem] = useState("");
    const [filterSearch, setFilterSearch] = useState("");
    const [isSearchingHistory, setIsSearchingHistory] = useState(false);
    const [pendingDeleteItem, setPendingDeleteItem] = useState(null);

    // Sync active history item when currentQuery changes or is cleared
    React.useEffect(() => {
        setActiveItem(currentQuery || "");
    }, [currentQuery]);

    const handleNewChat = () => {
        setActiveItem("");
        setFilterSearch("");
        setIsSearchingHistory(false);
        onNewChat();
        if (typeof window !== "undefined" && window.innerWidth <= 768 && onToggle) {
            onToggle();
        }
    };

    const handleConfirmDelete = () => {
        if (!pendingDeleteItem) return;
        const deletedQuery = pendingDeleteItem.query;
        deleteHistoryItem(pendingDeleteItem.id);
        setPendingDeleteItem(null);

        if (
            (currentQuery && currentQuery === deletedQuery) ||
            (activeItem && activeItem === deletedQuery)
        ) {
            setActiveItem("");
            onNewChat?.();
        }
    };

    const topMenuItems = [
        { id: "new", label: "New chat", icon: SquarePen, action: handleNewChat },
    ];

    const filteredHistory = history.filter((item) =>
        item.query.toLowerCase().includes(filterSearch.toLowerCase())
    );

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
                                const isSelected = activeItem === item.query || currentQuery === item.query;
                                return (
                                    <div
                                        key={item.id}
                                        className={`gpt-recent-item ${isSelected ? "active" : ""}`}
                                        onClick={() => {
                                            setActiveItem(item.query);
                                            onSelectChat(item.query, item.language, item.mode, item);
                                            if (typeof window !== "undefined" && window.innerWidth <= 768 && onToggle) {
                                                onToggle();
                                            }
                                        }}
                                        title={item.query}
                                    >
                                        <div className="gpt-recent-left">
                                            <MessageSquare size={13} strokeWidth={1.75} className="gpt-recent-icon" />
                                            <span className="gpt-recent-text">{item.query}</span>
                                        </div>
                                        <button
                                            type="button"
                                            className="gpt-recent-delete"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setPendingDeleteItem(item);
                                            }}
                                            title="Delete chat"
                                            aria-label={`Delete chat ${item.query}`}
                                        >
                                            <Trash2 size={13} strokeWidth={1.85} />
                                        </button>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* Bottom User Profile Section with Menu Dropdown */}
                <UserProfileMenu variant="sidebar" onSelectHistory={onSelectChat} />
            </aside>

            {/* ChatGPT-style Red Delete Confirmation Modal */}
            <DeleteChatModal
                isOpen={Boolean(pendingDeleteItem)}
                title="Delete chat?"
                itemLabel={pendingDeleteItem?.query}
                confirmLabel="Delete"
                onCancel={() => setPendingDeleteItem(null)}
                onConfirm={handleConfirmDelete}
            />
        </>
    );
});
