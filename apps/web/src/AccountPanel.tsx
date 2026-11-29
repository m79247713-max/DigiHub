import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabaseClient";

export default function AccountPanel() {
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => data.subscription.unsubscribe();
  }, []);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage("");
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setMessage(error ? error.message : "ورود انجام شد.");
    setBusy(false);
  }
  async function signUp() {
    if (!supabase || !email.trim() || password.length < 8) return;
    setBusy(true); setMessage("");
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { display_name: displayName.trim() } } });
    setMessage(error ? error.message : data.session ? "حساب ساخته شد و وارد شدید." : "حساب ساخته شد؛ برای فعال‌سازی، ایمیل تأیید را بررسی کنید.");
    setBusy(false);
  }
  async function signOut() {
    if (!supabase) return;
    setBusy(true);
    const { error } = await supabase.auth.signOut();
    setMessage(error ? error.message : "از حساب خارج شدید.");
    setBusy(false);
  }

  return <section id="account" className="account-card">
    <div className="planner-heading"><div><h2>حساب کاربری</h2><p>ورود و ثبت‌نام امن از طریق Supabase Auth</p></div></div>
    {!supabase ? <p className="empty">اتصال حساب هنوز پیکربندی نشده است. برای فعال‌سازی، آدرس پروژه و کلید عمومی anon در متغیرهای محیطی وب قرار می‌گیرند؛ هیچ کلید مدیریتی نباید در برنامه قرار گیرد.</p> :
      session ? <div className="account-session"><strong>{session.user.email}</strong><button type="button" onClick={signOut} disabled={busy}>خروج از حساب</button></div> :
      <form className="account-form" onSubmit={signIn}>
        <input value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="نام نمایشی (اختیاری)" aria-label="نام نمایشی" />\n        <input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="ایمیل" aria-label="ایمیل" />
        <input type="password" required minLength={8} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="گذرواژه (حداقل ۸ نویسه)" aria-label="گذرواژه" />
        <div className="account-actions"><button type="submit" disabled={busy}>ورود</button><button type="button" disabled={busy || password.length < 8 || !email.trim()} onClick={signUp}>ساخت حساب</button></div>
      </form>
    }
    {message && <p className="account-message" role="status">{message}</p>}
    <p className="study-tools-footnote">در حال حاضر یادداشت‌ها، برنامه‌ریز و مرور به‌صورت محلی کار می‌کنند؛ همگام‌سازی بین دستگاه‌ها پس از راه‌اندازی پروژه Supabase فعال می‌شود.</p>
  </section>;
}
