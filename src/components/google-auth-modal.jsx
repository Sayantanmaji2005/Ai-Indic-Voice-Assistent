"use client";
import React from "react";
import Link from "next/link";
import { LoaderCircle, X, ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

export function GoogleAuthModal() {
  const { isAuthModalOpen, closeAuthModal, loginWithGoogle, isLoading, authError } = useAuth();

  if (!isAuthModalOpen) return null;

  const handleGoogleSignIn = () => {
    void loginWithGoogle();
  };

  return (
    <div className="enterprise-auth-overlay" onClick={closeAuthModal}>
      <div className="compact-auth-card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="compact-modal-close"
          onClick={closeAuthModal}
          aria-label="Close modal"
        >
          <X size={16} />
        </button>

        {/* Clean Logo & Title */}
        <div className="compact-auth-header">
          <div className="designer-brand-wordmark" style={{ marginBottom: "14px" }}>
            <span className="wordmark-main">
              Indic<span className="wordmark-highlight">a</span>
            </span>
            <span className="wordmark-badge">AI</span>
          </div>
          <h2 className="compact-auth-title">Welcome to Indica</h2>
          <p className="compact-auth-subtitle">
            Sign in with Google to access your voice assistant, search history, and multi-dialect synthesis.
          </p>
        </div>

        {/* Error Notification */}
        {authError && (
          <div className="compact-auth-error">
            <span>{authError}</span>
          </div>
        )}

        {/* Clean Google Sign-In Button */}
        <div className="compact-auth-actions">
          <button
            type="button"
            className="compact-google-btn"
            onClick={handleGoogleSignIn}
            disabled={isLoading}
          >
            {isLoading ? (
              <LoaderCircle className="spin" size={18} />
            ) : (
              <svg viewBox="0 0 24 24" width="18" height="18">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"/>
                <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.16 0 9.97 0 12s.45 3.84 1.25 5.42l4.03-3.15z"/>
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
              </svg>
            )}
            <span>Continue with Google</span>
          </button>
        </div>

        {/* Minimal Footer */}
        <div className="compact-auth-footer">
          <p className="compact-legal-note">
            By signing in, you agree to our{" "}
            <Link href="/terms" target="_blank" onClick={closeAuthModal}>
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/privacy" target="_blank" onClick={closeAuthModal}>
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
