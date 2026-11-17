import React, { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';

const LearnMore: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Automatically scroll to the section provided in the URL hash (e.g., #privacy)
  useEffect(() => {
    if (location.hash) {
      const element = document.getElementById(location.hash.substring(1));
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [location]);

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] font-sans">
      
      {/* Sticky Header */}
      <header className="sticky top-0 z-50 bg-[var(--bg-primary)]/80 backdrop-blur-md border-b border-[var(--border-color)] px-6 h-14 flex items-center justify-between">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
          <ArrowLeft size={14} /> Back to Workspace
        </button>
        <span className="font-serif text-sm font-semibold tracking-wide">Delofy Legal & Policies</span>
        <div className="w-20"></div> {/* Spacer for centering */}
      </header>

      {/* Content Body */}
      <div className="max-w-3xl mx-auto px-6 py-12 flex flex-col gap-16">
        
        <section id="about" className="scroll-mt-24">
          <h2 className="text-lg font-semibold mb-4 text-[var(--text-primary)]">About Delofy AI</h2>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)] mb-3">
            Delofy AI is a proprietary intelligence engine designed to accelerate software engineering, data analysis, and deep research. Our platform integrates multi-modal models within a securely isolated Docker ecosystem, ensuring that your code is executed safely and efficiently.
          </p>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Built for professionals, Delofy features advanced Long-Term Memory structures and autonomous Agentic Skills, seamlessly bridging the gap between conversational AI and dedicated engineering environments.
          </p>
        </section>

        <section id="usage" className="scroll-mt-24">
          <h2 className="text-lg font-semibold mb-4 text-[var(--text-primary)]">Usage Policy</h2>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)] mb-3">
            To ensure the highest quality of service for all users, Delofy AI implements a Super Session Pacing Engine. 
          </p>
          <ul className="list-disc pl-4 space-y-2 text-xs text-[var(--text-secondary)]">
            <li><strong>Free Tier:</strong> Users are allocated 200 high-capacity requests per day. Soft pauses occur every 25 requests to prevent accidental spamming, and a 1-hour cooldown engages at 50 requests.</li>
            <li><strong>Pro Tier:</strong> Subscribers receive 300 requests per day with absolute priority processing and zero cooldowns, alongside access to premium Delofy Pro 6.0 routing.</li>
            <li><strong>Acceptable Use:</strong> Users may not utilize the platform for malicious code generation, unauthorized penetration testing, or generating illegal content.</li>
          </ul>
        </section>

        <section id="privacy" className="scroll-mt-24">
          <h2 className="text-lg font-semibold mb-4 text-[var(--text-primary)]">Privacy Policy</h2>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)] mb-3">
            Your privacy and code security are our absolute priority. We do not sell your data, nor do we use your private workspace artifacts to train underlying foundation models.
          </p>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Any code executed within the Delofy environment runs inside isolated, ephemeral Docker containers that are instantly destroyed upon completion. Project summaries and long-term memory structures are securely encrypted and stored exclusively within your designated PostgreSQL records.
          </p>
        </section>

        <section id="terms" className="scroll-mt-24">
          <h2 className="text-lg font-semibold mb-4 text-[var(--text-primary)]">Terms of Service</h2>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)] mb-3">
            By utilizing the Delofy AI platform, you agree to these terms. Subscriptions are billed on a monthly cycle via our secure payment partners (Paystack, Flutterwave, or Korapay). 
          </p>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            You may cancel your subscription at any time. Upon cancellation, your account will downgrade to the Free Tier at the end of your current billing cycle. Delofy AI reserves the right to suspend accounts that violate the usage policy or attempt to bypass security perimeters.
          </p>
        </section>

      </div>
    </div>
  );
};

export default LearnMore;