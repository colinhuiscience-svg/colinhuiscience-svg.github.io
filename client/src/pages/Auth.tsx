import { ArrowRight, Cloud, ShieldCheck, Users, WandSparkles } from "lucide-react";
import { useEffect } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { startLogin } from "../const";

export default function Auth() {
  const [, setLocation] = useLocation();
  const me = trpc.auth.me.useQuery();
  useEffect(() => { if (me.data) setLocation("/"); }, [me.data, setLocation]);
  return <main className="sky-auth-shell">
    <section className="sky-auth-card">
      <div className="sky-brand auth-brand"><div className="sky-brand-mark" aria-hidden="true" /><div><div className="sky-brand-word">SKY</div><div className="sky-brand-sub">Studio / research</div></div></div>
      <div className="sky-eyebrow">A workshop for unfinished research</div>
      <h1>Make the next step testable.</h1>
      <p className="sky-auth-lede">SKY is a feedback studio for self-directed high-school and early-university students who want thoughtful peer feedback outside formal lab systems.</p>
      <button className="sky-primary-btn auth-login" onClick={() => startLogin()}>Sign in or create a free account <ArrowRight size={15} /></button>
      <div className="sky-auth-trust"><span><ShieldCheck size={14} /> Secure Manus OAuth</span><span><Users size={14} /> Student-first community</span><span><WandSparkles size={14} /> Open-source AI Concierge</span></div>
      <div className="sky-auth-note"><Cloud size={15} /><span>Your first focus is custom: describe the field you keep returning to, and the Concierge will check that it is a legitimate research area before saving it.</span></div>
    </section>
  </main>;
}
