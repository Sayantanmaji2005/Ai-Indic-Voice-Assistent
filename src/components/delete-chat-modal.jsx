"use client";

import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { Trash2, X } from "lucide-react";

export function DeleteChatModal({
    isOpen,
    title = "Delete chat?",
    itemLabel,
    description,
    confirmLabel = "Delete",
    onCancel,
    onConfirm,
}) {
    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e) => {
            if (e.key === "Escape") {
                onCancel?.();
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [isOpen, onCancel]);

    if (!isOpen || typeof document === "undefined") return null;

    return createPortal(
        <div
            className="chatgpt-delete-overlay"
            onClick={onCancel}
            role="dialog"
            aria-modal="true"
            aria-labelledby="chatgpt-delete-modal-title"
        >
            <div
                className="chatgpt-delete-card"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="chatgpt-delete-header">
                    <div className="chatgpt-delete-title-wrap">
                        <span className="chatgpt-delete-icon-badge">
                            <Trash2 size={16} strokeWidth={2.1} />
                        </span>
                        <h3 id="chatgpt-delete-modal-title" className="chatgpt-delete-title">
                            {title}
                        </h3>
                    </div>
                    <button
                        type="button"
                        className="chatgpt-delete-close-x"
                        onClick={onCancel}
                        aria-label="Cancel"
                    >
                        <X size={16} />
                    </button>
                </div>

                <p className="chatgpt-delete-body">
                    {description ? (
                        description
                    ) : (
                        <>
                            This will delete{" "}
                            <strong className="chatgpt-delete-item-name">
                                &ldquo;{itemLabel || "this chat"}&rdquo;
                            </strong>{" "}
                            permanently from your chat history.
                        </>
                    )}
                </p>

                <div className="chatgpt-delete-actions">
                    <button
                        type="button"
                        className="chatgpt-delete-cancel-btn"
                        onClick={onCancel}
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        className="chatgpt-delete-confirm-btn"
                        onClick={onConfirm}
                    >
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}
