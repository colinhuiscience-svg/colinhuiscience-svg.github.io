import { ArrowRight, Cloud, LoaderCircle, LockKeyhole, MessageCircle, Send, ShieldCheck, Sparkles, Users, X } from "lucide-react";
import { FormEvent, useState } from "react";
import { startLogin } from "@/const";

const REMEMBERED_EMAIL_KEY = "sky.prototype.remembered-email";

export default function Auth() {
  const [email, setEmail] = useState(() => { try { return localStorage.getItem(REMEMBERED_EMAIL_KEY) || ""; } catch { return ""; } });
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(() => { try { return Boolean(localStorage.getItem(REMEMBERED_EMAIL_KEY)); } catch { return false; } });
  const [loginState, setLoginState] = useState<"idle" | "loading" | "error">("idle");
  const [loginError, setLoginError] = useState("");
  const [conciergeOpen, setConciergeOpen] = useState(false);
  const [conciergeInput, setConciergeInput] = useState("");
  const [conciergeState, setConciergeState] = useState<"idle" | "loading" | "ready">("idle");
  const [conciergeReply, setConciergeReply] = useState("");

  const submitLogin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim()) { setLoginError("Enter your email to continue."); setLoginState("error"); return; }
    try { if (rememberMe) localStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim()); else localStorage.removeItem(REMEMBERED_EMAIL_KEY); } catch { /* Storage can be unavailable in private browsing. */ }
    setLoginError("");
    setLoginState("loading");
    try { startLogin(); } catch (error) { setLoginState("error"); setLoginError(error instanceof Error ? error.message : "Secure sign-in is currently unavailable. Please try again later."); }
  };

  const submitConcierge = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!conciergeInput.trim()) return;
    setConciergeState("loading");
    window.setTimeout(() => { setConciergeReply("Start with one observation, one possible explanation, and one next test. A useful question names what you will measure and what result would weaken your first explanation."); setConciergeState("ready"); }, 850);
  };

  return <main className="sky-auth-shell sky-auth-prototype-shell">
    <div className="sky-auth-ambient" aria-hidden="true"><span /><span /><span /></div>
    <section className="sky-auth-card sky-login-card">
      <div className="sky-brand auth-brand"><div className="sky-brand-mark" aria-hidden="true" /><div><div className="sky-brand-word">SKY</div><div className="sky-brand-sub">Studio / research</div></div></div>
      <div className="sky-login-kicker"><LockKeyhole size={13} /> Private research workspace</div>
      <h1>Continue your research.</h1>
      <p className="sky-auth-lede">A quiet place for unfinished questions, sharp feedback, and the next test worth running.</p>
      <form className="sky-login-form" onSubmit={submitLogin} noValidate>
        <div><label className="sky-label" htmlFor="login-email">Email address</label><input id="login-email" className="sky-input" type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" required /></div>
        <div><label className="sky-label" htmlFor="login-password">Password <span className="sky-muted">(optional preview field)</span></label><input id="login-password" className="sky-input" type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} placeholder="Handled by secure sign-in" /></div>
        <div className="sky-login-options"><label className="sky-toggle"><input type="checkbox" checked={rememberMe} onChange={event => setRememberMe(event.target.checked)} /> Remember me</label><button className="sky-text-button" type="button" onClick={() => { setLoginError("Secure sign-in opens through Manus. No password is stored by SKY."); setLoginState("error"); }}>Need help?</button></div>
        <button className="sky-primary-btn sky-login-submit" type="submit" disabled={loginState === "loading"}>{loginState === "loading" ? <><LoaderCircle className="sky-spin" size={16} /> Opening secure sign-in…</> : <>Log in with Manus <ArrowRight size={15} /></>}</button>
        {loginState === "error" && <div className="sky-intentional-error" role="alert"><ShieldCheck size={16} /><span>{loginError || "Secure sign-in is currently unavailable. Please try again later."}</span></div>}
      </form>
      <div className="sky-auth-trust"><span><ShieldCheck size={14} /> Secure Manus sign-in</span><span><Users size={14} /> Student-first community</span><span><Sparkles size={14} /> Concierge preview</span></div>
      <div className="sky-auth-note"><Cloud size={15} /><span>SKY uses secure Manus sign-in. Your password is never stored or sent to this app.</span></div>
    </section>
    <button className="sky-floating-concierge" onClick={() => setConciergeOpen(value => !value)} aria-expanded={conciergeOpen} aria-controls="auth-concierge-panel"><MessageCircle size={17} /><span>Concierge</span></button>
    {conciergeOpen && <section id="auth-concierge-panel" className="sky-concierge-panel" aria-label="AI Concierge"><div className="sky-concierge-panel-header"><div><div className="sky-eyebrow">SKY Concierge</div><strong>A thinking space before you sign in.</strong></div><button className="sky-icon-button" onClick={() => setConciergeOpen(false)} aria-label="Close Concierge"><X size={15} /></button></div><p>Ask for a sharper question or a possible next test. You can try the research coach before signing in.</p><form className="sky-concierge-form" onSubmit={submitConcierge}><textarea className="sky-textarea" value={conciergeInput} onChange={event => { setConciergeInput(event.target.value); setConciergeState("idle"); setConciergeReply(""); }} placeholder="What are you trying to understand?" aria-label="Concierge message" /><button className="sky-primary-btn" type="submit" disabled={conciergeState === "loading"}>{conciergeState === "loading" ? <><LoaderCircle className="sky-spin" size={15} /> Thinking…</> : <><Send size={15} /> Ask Concierge</>}</button></form>{conciergeState === "ready" && <div className="sky-ai-message ai" role="status"><Sparkles size={15} /><span>{conciergeReply}</span></div>}</section>}
  </main>;
}
