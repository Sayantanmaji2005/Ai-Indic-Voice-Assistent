"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Copy, Check, Pencil, Pin, PinOff, Trash2 } from "lucide-react";

export function ConversationActionMenu({
    isOpen,
    anchorRect,
    isPinned = false,
    onClose,
    onPinToggle,
    onRename,
    onCopy,
    onDelete,
}) {
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        setCopied(false);
        const onKeyDown = (e) => {
            if (e.key === "Escape") onClose?.();
        };
        const onScrollOrResize = () => onClose?.();
        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("resize", onScrollOrResize);
        return () => {
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("resize", onScrollOrResize);
        };
    }, [isOpen, onClose]);

    if (!isOpen || !anchorRect || typeof document === "undefined") return null;

    const menuWidth = 204;
    const menuApproxHeight = 196;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let left = anchorRect.right - menuWidth;
    if (anchorRect.left + menuWidth <= vw - 12 && anchorRect.left < 280) {
        // Sidebar item: anchor cleanly just below & slightly right so it floats over content like ChatGPT
        left = Math.min(vw - menuWidth - 12, Math.max(12, anchorRect.right - 24));
    } else {
        left = Math.max(12, Math.min(vw - menuWidth - 12, anchorRect.right - menuWidth));
    }

    const openUpwards = anchorRect.bottom + menuApproxHeight > vh - 14;
    const top = openUpwards
        ? Math.max(12, anchorRect.top - menuApproxHeight - 4)
        : Math.min(vh - menuApproxHeight - 12, anchorRect.bottom + 6);

    return createPortal(
        <div
            className="chatgpt-context-backdrop"
            onClick={onClose}
            aria-hidden="false"
        >
            <div
                className="chatgpt-context-menu"
                style={{ top: `${top}px`, left: `${left}px`, width: `${menuWidth}px` }}
                onClick={(e) => e.stopPropagation()}
                role="menu"
            >
                {onPinToggle && (
                    <button
                        type="button"
                        className="chatgpt-context-item"
                        role="menuitem"
                        onClick={() => {
                            onPinToggle();
                            onClose?.();
                        }}
                    >
                        {isPinned ? <PinOff size={15} strokeWidth={1.85} /> : <Pin size={15} strokeWidth={1.85} />}
                        <span>{isPinned ? "Unpin chat" : "Pin chat"}</span>
                    </button>
                )}

                {onRename && (
                    <button
                        type="button"
                        className="chatgpt-context-item"
                        role="menuitem"
                        onClick={() => {
                            onClose?.();
                            onRename();
                        }}
                    >
                        <Pencil size={15} strokeWidth={1.85} />
                        <span>Rename</span>
                    </button>
                )}

                {onCopy && (
                    <button
                        type="button"
                        className="chatgpt-context-item"
                        role="menuitem"
                        onClick={() => {
                            onCopy();
                            setCopied(true);
                            setTimeout(() => onClose?.(), 320);
                        }}
                    >
                        {copied ? <Check size={15} strokeWidth={2} color="#059669" /> : <Copy size={15} strokeWidth={1.85} />}
                        <span>{copied ? "Copied!" : "Copy text"}</span>
                    </button>
                )}

                <div className="chatgpt-context-divider" />

                <button
                    type="button"
                    className="chatgpt-context-item danger"
                    role="menuitem"
                    onClick={() => {
                        onClose?.();
                        onDelete?.();
                    }}
                >
                    <Trash2 size={15} strokeWidth={1.9} />
                    <span>Delete</span>
                </button>
            </div>
        </div>,
        document.body
    );
}
