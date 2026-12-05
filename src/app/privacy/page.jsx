import Link from "next/link";
import { ArrowLeft, ShieldCheck, Lock, EyeOff, Server, HardDrive, CheckCircle2, Mail } from "lucide-react";

export const metadata = {
  title: "Privacy Policy & Principles — Indica AI Voice Assistant",
  description: "Learn how Indica safeguards your privacy with ephemeral in-memory processing, zero raw voice retention, and end-to-end encrypted sessions.",
};

export default function PrivacyPage() {
  return (
    <div className="editorial-page legal-page">
      {/* Floating Pill Nav Bar */}
      <header className="legal-nav-header">
        <div className="legal-nav-container">
          <Link href="/" className="designer-brand-wordmark" aria-label="Indica AI Home">
            <span className="wordmark-main">
              Indic<span className="wordmark-highlight">a</span>
            </span>
            <span className="wordmark-badge">PRIVACY</span>
          </Link>

          <div className="legal-nav-actions">
            <Link href="/terms" className="legal-nav-link">
              Terms of Service
            </Link>
            <Link href="/" className="legal-nav-back-btn">
              <ArrowLeft size={14} />
              <span>Back to Home</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Header */}
      <section className="legal-hero-section">
        <div className="legal-container">
          <div className="legal-badge">
            <ShieldCheck size={13} className="text-emerald-600" />
            <span>ZERO DATA RETENTION ARCHITECTURE • UPDATED NOVEMBER 2026</span>
          </div>
          <h1 className="legal-hero-title">
            Privacy <span className="hero-title-italic">Principles.</span>
          </h1>
          <p className="legal-hero-subtitle">
            Privacy is our founding philosophy. Indica is engineered from the ground up so your raw voice, 
            personal conversations, and uploaded documents are never weaponized, stored, or sold.
          </p>
        </div>
      </section>

      {/* 3 Core Tenet Cards */}
      <section className="legal-pillars-section">
        <div className="legal-container">
          <div className="legal-pillars-grid">
            <div className="legal-pillar-card">
              <div className="pillar-icon-wrap">
                <Lock size={20} className="text-emerald-700" />
              </div>
              <h3>Ephemeral RAM Buffers</h3>
              <p>
                Microphone audio streams are decoded in temporary volatile RAM. Packets are permanently discarded 
                the moment speech-to-text transcription completes.
              </p>
            </div>

            <div className="legal-pillar-card">
              <div className="pillar-icon-wrap">
                <EyeOff size={20} className="text-emerald-700" />
              </div>
              <h3>Zero Model Training</h3>
              <p>
                We do not feed your voice recordings or personal inquiries into foundational model training sets. 
                Your acoustic identity remains entirely your own.
              </p>
            </div>

            <div className="legal-pillar-card">
              <div className="pillar-icon-wrap">
                <HardDrive size={20} className="text-emerald-700" />
              </div>
              <h3>Account History Controls</h3>
              <p>
                Conversation history is cached in your browser and synced to Indica when you sign in. You can clear saved history from your profile menu.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Detailed Policy Content */}
      <main className="legal-body-section">
        <div className="legal-container">
          <div className="legal-grid">
            {/* Sidebar / Quick Jump */}
            <aside className="legal-sidebar">
              <span className="legal-sidebar-title">Privacy Sections</span>
              <ul className="legal-sidebar-list">
                <li><a href="#voice-data">1. Voice Data &amp; Audio Processing</a></li>
                <li><a href="#documents">2. Document &amp; Medical Image OCR</a></li>
                <li><a href="#google-auth">3. Google Authentication</a></li>
                <li><a href="#search-privacy">4. Multi-Engine Search Queries</a></li>
                <li><a href="#cookies">5. Cookies &amp; Local Storage</a></li>
                <li><a href="#user-rights">6. Your Rights &amp; Data Erasure</a></li>
                <li><a href="#contact-dpo">7. Data Protection Officer</a></li>
              </ul>
            </aside>

            {/* Document Articles */}
            <article className="legal-article-content">
              <div id="voice-data" className="legal-block">
                <h2>1. Voice Data &amp; Audio Processing</h2>
                <p>
                  When you speak to Indica via the microphone or live assistant:
                </p>
                <ul>
                  <li>
                    <strong>Microphone Permission:</strong> Your browser requests mic access only when you tap the mic 
                    button or initiate the assistant.
                  </li>
                  <li>
                    <strong>Encrypted Streaming:</strong> Audio chunks are streamed over TLS 1.3 encrypted websockets 
                    directly to in-memory transcription runtimes.
                  </li>
                  <li>
                    <strong>Instant Purge:</strong> We do not write raw WAV, MP3, or PCM audio to permanent disk storage. 
                    Once transcription is finalized, buffer handles are explicitly deallocated.
                  </li>
                </ul>
              </div>

              <div id="documents" className="legal-block">
                <h2>2. Document &amp; Medical Image OCR</h2>
                <p>
                  When you attach a file, medical prescription, lab report, or PDF:
                </p>
                <ul>
                  <li>Files are processed locally or in memory to extract text and structured data.</li>
                  <li>Documents are never shared with advertisers, brokers, or external indexers.</li>
                  <li>Temporary OCR previews are retained only within your active browser tab session.</li>
                </ul>
              </div>

              <div id="google-auth" className="legal-block">
                <h2>3. Google Authentication &amp; Profile Data</h2>
                <p>
                  When you authenticate via Google OAuth 2.0:
                </p>
                <ul>
                  <li>We collect only your basic profile information (Full Name, Email Address, and Avatar URL).</li>
                  <li>We do not request access to your Google Drive, Gmail, Contacts, or Calendar.</li>
                  <li>A signed, HTTP-only session cookie is used to verify your Indica account on the server.</li>
                </ul>
              </div>

              <div id="search-privacy" className="legal-block">
                <h2>4. Multi-Engine Search Queries</h2>
                <p>
                  To verify facts and deliver multi-source evidence, Indica synthesizes answers from verified web indices 
                  (such as Tavily, Wikipedia, and PIB). All search queries dispatched to external crawlers are anonymized 
                  and stripped of personal identifiers.
                </p>
              </div>

              <div id="cookies" className="legal-block">
                <h2>5. Cookies &amp; Local Storage</h2>
                <p>
                  Indica uses a signed, HTTP-only session cookie and browser LocalStorage:
                </p>
                <ul>
                  <li>LocalStorage keeps your signed-in profile, selected language, and a local cache of recent history.</li>
                  <li>Signed-in conversation history is stored on Indica's server in MongoDB Atlas and associated with your verified Google account.</li>
                  <li>We do not employ third-party behavioral ad trackers or cross-site tracking beacons.</li>
                </ul>
              </div>

              <div id="user-rights" className="legal-block">
                <h2>6. Your Rights &amp; Data Erasure</h2>
                <p>
                  You possess absolute sovereignty over your workspace data:
                </p>
                <ul>
                  <li><strong>Clear History:</strong> You can wipe your entire conversation history at any time using the &ldquo;Clear All History&rdquo; option in the user profile menu.</li>
                  <li><strong>Revoke Access:</strong> You can disconnect your Google Account at any time via your Google Security Settings.</li>
                </ul>
              </div>

              <div id="contact-dpo" className="legal-block">
                <h2>7. Contact Our Data Protection Officer (DPO)</h2>
                <p>
                  If you have questions regarding this Privacy Policy or wish to exercise your statutory privacy rights, 
                  please reach out to our dedicated privacy office:
                </p>
                <div className="legal-contact-card">
                  <Mail size={18} className="text-emerald-600" />
                  <div>
                    <strong>Data Protection Officer</strong>
                    <span>privacy@indica.ai • New Delhi, India</span>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </div>
      </main>

      {/* Minimal Footer */}
      <footer className="editorial-footer legal-footer">
        <div className="editorial-container">
          <div className="editorial-footer-bottom">
            <span>&copy; {new Date().getFullYear()} Indica AI Inc. All rights reserved.</span>
            <span>Zero Data Retention Architecture • Ephemeral Neural Acoustics</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
