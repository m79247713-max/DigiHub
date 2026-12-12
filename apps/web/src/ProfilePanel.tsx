import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "./supabaseClient";

export default function ProfilePanel() {
  const [userId, setUserId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [grade, setGrade] = useState("9");
  const [gradeLocked, setGradeLocked] = useState(false);
  const [locale, setLocale] = useState("fa");
  const [calendar, setCalendar] = useState("jalali");
  const [timezone, setTimezone] = useState("Asia/Tehran");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !userId) { setDisplayName(""); return; }
    let cancelled = false;
    supabase.from("profiles").select("display_name,grade,locale,calendar_preference,timezone").eq("id", userId).maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) setMessage(error.message);
        if (data) {
          setDisplayName(data.display_name ?? "");
          setGrade(String(data.grade ?? 9));
          setGradeLocked(data.grade !== null);
          setLocale(data.locale ?? "fa");
          setCalendar(data.calendar_preference ?? "jalali");
          setTimezone(data.timezone ?? "Asia/Tehran");
        }
      });
    return () => { cancelled = true; };
  }, [userId]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !userId) return;
    setBusy(true); setMessage("");
    const updates = {
      display_name: displayName.trim(), locale, calendar_preference: calendar, timezone: timezone.trim(),
      ...(!gradeLocked ? { grade: Number(grade) } : {}),
    };
    const { error } = await supabase.from("profiles").update(updates).eq("id", userId);
    if (!error && !gradeLocked) setGradeLocked(true);
    setMessage(error ? error.message : "پروفایل ذخیره شد.");
    setBusy(false);
  }

  return <section id="profile" className="profile-card">
    <div className="planner-heading"><div><h2>پروفایل دانش‌آموز</h2><p>اطلاعات پایه و ترجیح‌های حساب کاربری</p></div></div>
    {!supabase ? <p className="empty">برای فعال‌شدن پروفایل، اتصال Supabase پیکربندی شود.</p> :
      !userId ? <p className="empty">برای ویرایش پروفایل وارد حساب کاربری شو.</p> :
      <form className="profile-form" onSubmit={save}>
        <label>نام نمایشی<input value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={80} /></label>
        <label>پایه تحصیلی<select value={grade} disabled={gradeLocked} onChange={(e) => setGrade(e.target.value)}>{Array.from({ length: 12 }, (_, i) => String(i + 1)).map((value) => <option key={value} value={value}>پایه {value}</option>)}</select>{gradeLocked && <small>برای تغییر پایه با مدیر سامانه تماس بگیرید.</small>}</label>
        <label>زبان رابط<select value={locale} onChange={(e) => setLocale(e.target.value)}><option value="fa">فارسی</option><option value="en">English</option></select></label>
        <label>تقویم پیش‌فرض<select value={calendar} onChange={(e) => setCalendar(e.target.value)}><option value="jalali">شمسی</option><option value="gregorian">میلادی</option></select></label>
        <label>منطقه زمانی<input value={timezone} onChange={(e) => setTimezone(e.target.value)} placeholder="Asia/Tehran" /></label>
        <button type="submit" disabled={busy}>ذخیره پروفایل</button>
      </form>
    }
    {message && <p className="account-message" role="status">{message}</p>}
    <p className="study-tools-footnote">تنظیم زبان فعلاً در پروفایل ذخیره می‌شود؛ ترجمه کامل همه صفحه‌ها هنوز در حال توسعه است.</p>
  </section>;
}
