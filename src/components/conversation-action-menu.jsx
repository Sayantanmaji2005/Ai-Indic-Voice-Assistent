"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Copy, Check, Pencil, Pin, PinOff, Trash2 } from "lucide-react";

function computeClampedMenuCoords(anchorRect, measuredWidth, measuredHeight) {
    const edgePad = 12;
    const vw = window.visualViewport?.width || window.innerWidth || 1024;
    const vh = window.visualViewport?.height || window.innerHeight || 768;
    const offsetLeft = window.visualViewport?.offsetLeft || 0;
    const offsetTop = window.visualViewport?.offsetTop || 0;

    const menuWidth = Math.min(Math.max(168, measuredWidth || 204), Math.max(168, vw - edgePad * 2));
    const menuHeight = Math.min(measuredHeight || 196, Math.max(120, vh - edgePad * 2));

    let left = anchorRect.right - menuWidth;
    if (anchorRect.left + menuWidth <= vw - edgePad && anchorRect.left < 280) {
        // Sidebar item: float cleanly right of anchor while keeping safe viewport margins
        left = anchorRect.right - 24;
    }
    const minLeft = offsetLeft + edgePad;
    const maxLeft = Math.max(minLeft, offsetLeft + vw - menuWidth - edgePad);
    left = Math.max(minLeft, Math.min(maxLeft, left));

    const spaceBelow = offsetTop + vh - edgePad - (anchorRect.bottom + 6);
    const spaceAbove = anchorRect.top - 4 - (offsetTop + edgePad);
    const openUpwards = spaceBelow < menuHeight && spaceAbove >= spaceBelow;

    const rawTop = openUpwards
        ? anchorRect.top - menuHeight - 4
        : anchorRect.bottom + 6;
    const minTop = offsetTop + edgePad;
    const maxTop = Math.max(minTop, offsetTop + vh - menuHeight - edgePad);
    const top = Math.max(minTop, Math.min(maxTop, rawTop));

    return {
        top: Math.round(top),
        left: Math.round(left),
        width: Math.round(menuWidth),
        maxHeight: Math.round(Math.max(120, vh - edgePad * 2)),
    };
}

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
    const [coords, setCoords] = useState(null);
    const menuRef = useRef(null);

    const updateLayoutPosition = useCallback(() => {
        if (!isOpen || !anchorRect || typeof window === "undefined") return;
        const rect = menuRef.current?.getBoundingClientRect();
        const next = computeClampedMenuCoords(anchorRect, rect?.width, rect?.height);
        setCoords((prev) =>
            prev &&
            prev.top === next.top &&
            prev.left === next.left &&
            prev.width === next.width &&
            prev.maxHeight === next.maxHeight
                ? prev
                : next
        );
    }, [isOpen, anchorRect]);

    useLayoutEffect(() => {
        if (!isOpen || !anchorRect) {
            setCoords(null);
            return;
        }
        updateLayoutPosition();
    }, [isOpen, anchorRect, updateLayoutPosition, onPinToggle, onRename, onCopy]);

    useEffect(() => {
        if (!isOpen) return;
        setCopied(false);

        const onKeyDown = (e) => {
            if (e.key === "Escape") onClose?.();
        };
        const onViewportChange = () => onClose?.();
        const onScrollCapture = () => onClose?.();

        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("resize", onViewportChange, { passive: true });
        window.addEventListener("scroll", onScrollCapture, { capture: true, passive: true });
        window.visualViewport?.addEventListener("resize", onViewportChange);

        return () => {
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("resize", onViewportChange);
            window.removeEventListener("scroll", onScrollCapture, { capture: true });
            window.visualViewport?.removeEventListener("resize", onViewportChange);
        };
    }, [isOpen, onClose]);

    if (!isOpen || !anchorRect || typeof document === "undefined") return null;

    const activeCoords = coords || computeClampedMenuCoords(anchorRect, 204, 196);

    return createPortal(
        <div
            className="chatgpt-context-backdrop"
            onClick={onClose}
            aria-hidden="false"
        >
            <div
                ref={menuRef}
                className="chatgpt-context-menu"
                style={{
                    top: `${activeCoords.top}px`,
                    left: `${activeCoords.left}px`,
                    width: `${activeCoords.width}px`,
                    maxHeight: `${activeCoords.maxHeight}px`,
                    overflowY: "auto",
                }}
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
