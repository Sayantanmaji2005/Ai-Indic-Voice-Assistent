import Link from "next/link";
import { ArrowLeft, Shield, FileText, CheckCircle2, Lock, Scale, Mail } from "lucide-react";

export const metadata = {
  title: "Terms of Service — Indica AI Voice Assistant",
  description: "Terms and conditions governing the use of Indica AI voice intelligence, real-time speech synthesis, and live web search grounding.",
};

export default function TermsPage() {
  return (
    <div className="editorial-page legal-page">
      {/* Floating Pill Nav Bar */}
      <header className="legal-nav-header">
        <div className="legal-nav-container">
          <Link href="/" className="designer-brand-wordmark" aria-label="Indica AI Home">
            <span className="wordmark-main">
              Indic<span className="wordmark-highlight">a</span>
            </span>
            <span className="wordmark-badge">LEGAL</span>
          </Link>

          <div className="legal-nav-actions">
            <Link href="/privacy" className="legal-nav-link">
              Privacy Policy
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
            <Scale size={13} className="text-emerald-600" />
            <span>OPERATING PROTOCOL • EFFECTIVE NOVEMBER 2026</span>
          </div>
          <h1 className="legal-hero-title">
            Terms of <span className="hero-title-italic">Service.</span>
          </h1>
          <p className="legal-hero-subtitle">
            Welcome to Indica. By accessing or using our multilingual voice intelligence, speech synthesis, 
            multimodal vision scanning, or search workspace services, you agree to these Terms of Service.
          </p>
        </div>
      </section>

      {/* Main Content Body */}
      <main className="legal-body-section">
        <div className="legal-container">
          <div className="legal-grid">
            {/* Sidebar / Quick Jump */}
            <aside className="legal-sidebar">
              <span className="legal-sidebar-title">Table of Contents</span>
              <ul className="legal-sidebar-list">
                <li><a href="#acceptance">1. Acceptance of Terms</a></li>
                <li><a href="#services">2. Description of Services</a></li>
                <li><a href="#privacy-ram">3. Zero-Retention RAM Policy</a></li>
                <li><a href="#accounts">4. User Accounts & Google Auth</a></li>
                <li><a href="#acceptable-use">5. Acceptable Use Policy</a></li>
                <li><a href="#ip">6. Intellectual Property</a></li>
                <li><a href="#disclaimers">7. Disclaimers & Grounding</a></li>
                <li><a href="#termination">8. Termination & Contact</a></li>
              </ul>
            </aside>

            {/* Document Articles */}
            <article className="legal-article-content">
              <div id="acceptance" className="legal-block">
                <h2>1. Acceptance of Terms</h2>
                <p>
                  These Terms of Service (&ldquo;Terms&rdquo;) constitute a legally binding agreement between you 
                  (&ldquo;User&rdquo;, &ldquo;you&rdquo;) and Indica AI Inc. (&ldquo;Indica&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;). 
                  By clicking &ldquo;Continue with Google&rdquo;, using our voice input, accessing our search workspace, 
                  or interacting with any Indica application, you acknowledge that you have read, understood, 
                  and agreed to be bound by these Terms and our Privacy Policy.
                </p>
              </div>

              <div id="services" className="legal-block">
                <h2>2. Description of Services</h2>
                <p>
                  Indica provides next-generation acoustic intelligence specifically calibrated for Indian languages 
                  and dialects. Services include:
                </p>
                <ul>
                  <li>Real-time speech-to-text (STT) and text-to-speech (TTS) in 13+ Scheduled Indian languages.</li>
                  <li>Multi-engine web search grounding with live cited verification.</li>
                  <li>Multimodal document, medical report, and prescription OCR analysis.</li>
                  <li>Duplex live voice conversation companion modes.</li>
                </ul>
              </div>

              <div id="privacy-ram" className="legal-block">
                <h2>3. Zero-Retention RAM Architecture</h2>
                <p>
                  Our system is architected around the core principle of ephemeral processing. Spoken audio packets 
                  streamed to Indica are processed in temporary encrypted RAM buffers to perform acoustic recognition 
                  and synthesis. Once the turn completes and the answer is returned, audio packets are purged from memory. 
                  Indica does not retain, monetize, or train foundation models on raw user voice recordings.
                </p>
              </div>

              <div id="accounts" className="legal-block">
                <h2>4. User Accounts &amp; Google Authentication</h2>
                <p>
                  To provide synchronized search memory, language preferences, and personal workspaces, Indica offers 
                  single-sign-on authentication via Google OAuth 2.0. You are responsible for safeguarding your credentials 
                  and maintaining control over access to your account.
                </p>
              </div>

              <div id="acceptable-use" className="legal-block">
                <h2>5. Acceptable Use Policy</h2>
                <p>
                  You agree not to use Indica to:
                </p>
                <ul>
                  <li>Generate defamatory, abusive, unlawful, or sexually explicit audio content.</li>
                  <li>Attempt to decompile, reverse engineer, or probe vulnerabilities in our neural acoustic pipelines.</li>
                  <li>Impersonate any person or brand without explicit authorization.</li>
                  <li>Automate adversarial spam or denial-of-service traffic against our inference gateways.</li>
                </ul>
              </div>

              <div id="ip" className="legal-block">
                <h2>6. Intellectual Property</h2>
                <p>
                  All software, model weights, pipeline architectures, wordmarks, and visual interfaces are the exclusive 
                  intellectual property of Indica AI Inc. You retain full ownership of any original files, documents, or texts 
                  you provide to the service.
                </p>
              </div>

              <div id="disclaimers" className="legal-block">
                <h2>7. Disclaimers &amp; Live Search Grounding</h2>
                <p>
                  Indica utilizes advanced neural models and live search crawlers (including Tavily, Wikipedia, and regional news indices). 
                  While we prioritize grounded facts, AI-generated outputs and synthesized speech are provided &ldquo;as is&rdquo;. 
                  Medical, financial, or legal interpretations must be independently confirmed by licensed professionals.
                </p>
              </div>

              <div id="termination" className="legal-block">
                <h2>8. Termination &amp; Contact</h2>
                <p>
                  We reserve the right to suspend or terminate access for violations of these Terms. For questions, 
                  clarifications, or legal inquiries, please contact our team at:
                </p>
                <div className="legal-contact-card">
                  <Mail size={18} className="text-emerald-600" />
                  <div>
                    <strong>Legal &amp; Compliance Team</strong>
                    <span>legal@indica.ai • New Delhi, India</span>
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
            <span>Designed for Bharat • Real-Time Indic Acoustics</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
