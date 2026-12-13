import { useState } from "react";
import { ArrowDownLeft, ArrowRight, ArrowUpRight, BarChart3, Check, Command, Fingerprint, Landmark, LockKeyhole, Menu, ShieldCheck, Sparkles, Wallet, X } from "lucide-react";

type LandingPageProps = { onLogin: () => void; onCreateAccount: () => void };

export default function LandingPage({ onLogin, onCreateAccount }: LandingPageProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return <main className="landing-page">
    <header className="landing-header">
      <a className="landing-brand" href="#top" aria-label="Ledger home" onClick={closeMenu}><span className="landing-brand-mark"><Command size={19}/></span><span>ledger<span>.</span></span></a>
      <button className="landing-menu-toggle" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X size={19}/> : <Menu size={19}/>}</button>
      <nav className={`landing-nav ${menuOpen ? "is-open" : ""}`} aria-label="Main navigation">
        <a href="#product" onClick={closeMenu}>Product</a><a href="#how-it-works" onClick={closeMenu}>How it works</a><a href="#security" onClick={closeMenu}>Security</a>
        <div className="landing-nav-actions"><button className="landing-login" onClick={() => { closeMenu(); onLogin(); }}>Sign in</button><button className="landing-nav-cta" onClick={() => { closeMenu(); onCreateAccount(); }}>Create account <ArrowRight size={15}/></button></div>
      </nav>
    </header>

    <section className="landing-hero" id="top">
      <div className="landing-hero-copy">
        <div className="landing-kicker"><span className="landing-kicker-dot"/> A clearer way to keep track</div>
        <h1>Your money,<br/>in <em>balance.</em></h1>
        <p className="landing-lede">A thoughtful home for your accounts and transfers. See the whole picture, understand every movement, and feel more in control.</p>
        <div className="landing-hero-actions"><button className="landing-primary" onClick={onCreateAccount}>Get started <ArrowRight size={17}/></button><button className="landing-secondary" onClick={onLogin}>I already have an account</button></div>
        <div className="landing-social-proof"><div className="landing-proof-icon"><ShieldCheck size={16}/></div><span><strong>Built on a real ledger</strong><small>Every transfer has a clear record.</small></span><span className="landing-proof-check"><Check size={14}/></span></div>
      </div>

      <div className="landing-hero-art" aria-label="Illustration of a personal finance dashboard">
        <div className="hero-orbit hero-orbit-one"/><div className="hero-orbit hero-orbit-two"/>
        <div className="hero-note hero-note-top"><span className="hero-note-icon"><ShieldCheck size={15}/></span><span><strong>Balanced by design</strong><small>Each side is accounted for</small></span></div>
        <div className="hero-dashboard">
          <div className="hero-dashboard-top"><div><span className="hero-dashboard-label">YOUR OVERVIEW</span><strong>Good morning, Alex</strong></div><span className="hero-dashboard-avatar">A</span></div>
          <div className="hero-balance-card"><div className="hero-balance-heading"><span>AVAILABLE BALANCE</span><span className="hero-live"><i/> LIVE</span></div><strong>₹ 84,260<span>.50</span></strong><div className="hero-chart"><span className="chart-label chart-label-a">₹90k</span><span className="chart-label chart-label-b">₹60k</span><svg viewBox="0 0 420 122" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="landingChartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#a7eac1" stopOpacity=".28"/><stop offset="1" stopColor="#a7eac1" stopOpacity="0"/></linearGradient></defs><path d="M0 94 C34 82 44 91 75 68 S123 79 153 61 195 72 224 48 264 69 295 42 339 51 369 26 401 37 420 12 V122 H0Z" fill="url(#landingChartFill)"/><path d="M0 94 C34 82 44 91 75 68 S123 79 153 61 195 72 224 48 264 69 295 42 339 51 369 26 401 37 420 12" fill="none" stroke="#9ce2b6" strokeWidth="2.5" vectorEffect="non-scaling-stroke"/></svg></div><div className="hero-chart-dates"><span>01 JUN</span><span>08 JUN</span><span>15 JUN</span><span>22 JUN</span><span>30 JUN</span></div></div>
          <div className="hero-account-row"><span className="hero-account-symbol"><Wallet size={17}/></span><span className="hero-account-name"><strong>Everyday account</strong><small>•••• 5281 · Active</small></span><strong className="hero-account-value">₹ 54,260</strong><ArrowRight size={14} className="hero-row-arrow"/></div>
          <div className="hero-activity"><div className="hero-activity-heading"><span>RECENT ACTIVITY</span><span>View all <ArrowRight size={12}/></span></div><div className="hero-activity-row"><span className="activity-icon activity-income"><ArrowDownLeft size={15}/></span><span><strong>Salary</strong><small>Today · Income</small></span><b>+ ₹ 42,000</b></div><div className="hero-activity-row"><span className="activity-icon activity-transfer"><ArrowUpRight size={15}/></span><span><strong>Monthly rent</strong><small>Yesterday · Housing</small></span><b className="activity-out">− ₹ 18,500</b></div></div>
        </div>
        <div className="hero-note hero-note-bottom"><span className="hero-note-icon hero-note-mint"><BarChart3 size={15}/></span><span><strong>Every move, explained</strong><small>Categories make patterns clearer</small></span></div>
        <span className="hero-sparkle sparkle-one"><Sparkles size={18}/></span><span className="hero-sparkle sparkle-two"><span/></span>
      </div>
      <a className="landing-scroll-cue" href="#product"><span/> Scroll to explore</a>
    </section>

    <section className="landing-proof-strip" aria-label="Ledger principles"><div><Fingerprint size={18}/><span>Private by default</span></div><i/><div><Landmark size={18}/><span>Double-entry accounting</span></div><i/><div><LockKeyhole size={18}/><span>Secure sign-in</span></div></section>

    <section className="landing-product section-wrap" id="product">
      <div className="landing-section-intro"><span className="landing-overline">A BETTER VIEW OF YOUR MONEY</span><h2>Clarity lives in<br/>the <em>details.</em></h2><p>Your financial life deserves more than a list of numbers. Ledger connects the details so they make sense together.</p></div>
      <div className="landing-feature-grid">
        <article className="landing-feature feature-featured"><span className="feature-number">01 / UNDERSTAND</span><span className="feature-icon"><BarChart3 size={20}/></span><h3>See the bigger picture.</h3><p>Bring your account balances and activity into one calm, clear overview.</p><div className="feature-mini-bars" aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div></article>
        <article className="landing-feature"><span className="feature-number">02 / MOVE</span><span className="feature-icon"><ArrowUpRight size={20}/></span><h3>Make every transfer count.</h3><p>Add a category and reason to remember what each payment was for.</p><div className="feature-category"><span>HOUSING</span><span>Groceries</span><span>Utilities</span></div></article>
        <article className="landing-feature"><span className="feature-number">03 / KEEP</span><span className="feature-icon"><LockKeyhole size={20}/></span><h3>Your records, ready.</h3><p>Review activity by category and download a statement when you need one.</p><div className="feature-statement"><span><span className="statement-paper">PDF</span><span><strong>Account statement</strong><small>Ready when you are</small></span></span><ArrowRight size={15}/></div></article>
      </div>
    </section>

    <section className="landing-method" id="how-it-works"><div className="section-wrap method-inner"><div className="method-heading"><span className="landing-overline">SIMPLE, BY DESIGN</span><h2>From first look<br/>to <em>full picture.</em></h2><p>Get started in a few steps. Ledger keeps the details organized as you go.</p><button className="landing-primary" onClick={onCreateAccount}>Open your account <ArrowRight size={17}/></button></div><div className="method-steps"><article><span>01</span><div><h3>Create your profile</h3><p>Set up your personal space and find your accounts in one place.</p></div><Check size={17}/></article><article><span>02</span><div><h3>Track what moves</h3><p>Record transfers with a category and a reason that makes sense to you.</p></div><Check size={17}/></article><article><span>03</span><div><h3>Stay in the picture</h3><p>Filter your activity and keep a downloadable statement for your records.</p></div><Check size={17}/></article></div></div></section>

    <section className="landing-security section-wrap" id="security"><div className="security-visual"><div className="security-ring ring-one"/><div className="security-ring ring-two"/><div className="security-shield"><ShieldCheck size={33}/></div><span className="security-token token-one"><LockKeyhole size={14}/></span><span className="security-token token-two"><Fingerprint size={14}/></span></div><div className="security-copy"><span className="landing-overline">BUILT WITH CARE</span><h2>Trust starts with<br/><em>transparency.</em></h2><p>Ledger records transfers as balanced entries and keeps personal profile details attached to your account. You stay in control of how you use your information.</p><div className="security-points"><span><Check size={14}/> Clear activity history</span><span><Check size={14}/> Protected account access</span><span><Check size={14}/> Statements you can keep</span></div></div></section>

    <section className="landing-final-cta"><div className="final-cta-glow"/><div className="final-cta-content"><span className="landing-overline">A LITTLE MORE CLARITY, EVERY DAY</span><h2>Make room for<br/>a clearer <em>picture.</em></h2><p>Start with your first account. The overview takes it from there.</p><button className="landing-primary" onClick={onCreateAccount}>Create your account <ArrowRight size={17}/></button><button className="final-login" onClick={onLogin}>Already have an account? <strong>Sign in</strong></button></div><div className="final-ledger-mark"><Command size={28}/><span>LEDGER / PERSONAL FINANCE</span><div className="final-ledger-lines"><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div></div></section>

    <footer className="landing-footer"><a className="landing-brand" href="#top"><span className="landing-brand-mark"><Command size={17}/></span><span>ledger<span>.</span></span></a><span>One thoughtful place for your money.</span><span>© {new Date().getFullYear()} Ledger</span></footer>
  </main>;
}
