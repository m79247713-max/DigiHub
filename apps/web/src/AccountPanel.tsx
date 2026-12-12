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
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => data.subscription.unsubscribe();
  }, []);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setMessage(error ? error.message : "ورود انجام شد.");
    setBusy(false);
  }

  async function signInWithGoogle() {
    setBusy(true);
    setMessage("");
    const redirectTo = new URL(import.meta.env.BASE_URL, window.location.origin).toString();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
        queryParams: { access_type: "online", prompt: "select_account" },
      },
    });
    if (error) {
      setMessage("ورود با Google انجام نشد: " + error.message);
      setBusy(false);
    }
  }

  async function signUp() {
    if (!email.trim() || password.length < 8) return;
    setBusy(true);
    setMessage("");
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { display_name: displayName.trim() } },
    });
    setMessage(error ? error.message : data.session ? "حساب ساخته شد و وارد شدید." : "حساب ساخته شد؛ برای فعال‌سازی، ایمیل تأیید را بررسی کنید.");
    setBusy(false);
  }

  async function signOut() {
    setBusy(true);
    const { error } = await supabase.auth.signOut();
    setMessage(error ? error.message : "از حساب خارج شدید.");
    setBusy(false);
  }

  return (
    <section id="account" className="account-card">
      <div className="planner-heading">
        <div><h2>حساب کاربری</h2><p>ورود و ثبت‌نام امن از طریق Supabase Auth</p></div>
      </div>
      {session ? (
        <div className="account-session">
          <strong>{session.user.email}</strong>
          <button type="button" onClick={signOut} disabled={busy}>خروج از حساب</button>
        </div>
      ) : (
        <>
          <button className="google-signin" type="button" onClick={signInWithGoogle} disabled={busy}>
            <span className="google-mark" aria-hidden="true">G</span>
            ادامه با Google
          </button>
          <div className="account-divider"><span>یا ورود با ایمیل</span></div>
          <form className="account-form" onSubmit={signIn}>
            <input
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              placeholder="نام نمایشی (اختیاری)"
              aria-label="نام نمایشی"
            />
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="ایمیل"
              aria-label="ایمیل"
            />
            <input
              type="password"
              required
              minLength={8}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="گذرواژه (حداقل ۸ نویسه)"
              aria-label="گذرواژه"
            />
            <div className="account-actions">
              <button type="submit" disabled={busy}>ورود</button>
              <button type="button" disabled={busy || password.length < 8 || !email.trim()} onClick={signUp}>ساخت حساب</button>
            </div>
          </form>
        </>
      )}
      {message && <p className="account-message" role="status">{message}</p>}
      <p className="study-tools-footnote">ورود با Google از سرویس احراز هویت گوگل استفاده می‌کند و ایمیل OTP از طرف DigiHub ارسال نمی‌کند. برای ورود ایمیلی، تأیید ایمیل مطابق تنظیمات Supabase انجام می‌شود.</p>
    </section>
  );
}
