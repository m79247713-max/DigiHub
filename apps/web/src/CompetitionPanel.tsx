import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";

type EventItem = { id: string; title: string; description: string; category: string; starts_at: string | null; ends_at: string | null; registration_closes_at: string | null };
type Registration = { event_id: string; status: string };

export default function CompetitionPanel() {
  const [userId, setUserId] = useState<string | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !userId) { setEvents([]); setRegistrations([]); return; }
    let cancelled = false;
    async function load() {
      const [eventResult, registrationResult] = await Promise.all([
        supabase!.from("competition_events").select("id,title,description,category,starts_at,ends_at,registration_closes_at").eq("state", "published").order("starts_at", { ascending: true }),
        supabase!.from("competition_registrations").select("event_id,status").eq("student_id", userId),
      ]);
      if (cancelled) return;
      if (eventResult.error || registrationResult.error) setMessage(eventResult.error?.message || registrationResult.error?.message || "خطا در دریافت رقابت‌ها");
      setEvents(eventResult.data ?? []);
      setRegistrations(registrationResult.data ?? []);
    }
    load();
    return () => { cancelled = true; };
  }, [userId]);

  async function register(eventId: string) {
    if (!supabase || !userId) return;
    setBusyId(eventId); setMessage("");
    const { error } = await supabase.from("competition_registrations").insert({ event_id: eventId, student_id: userId });
    if (error) setMessage(error.message);
    else setRegistrations((items) => [...items.filter((item) => item.event_id !== eventId), { event_id: eventId, status: "registered" }]);
    setBusyId("");
  }
  async function withdraw(eventId: string) {
    if (!supabase) return;
    setBusyId(eventId); setMessage("");
    const { error } = await supabase.from("competition_registrations").update({ status: "withdrawn" }).eq("event_id", eventId);
    if (error) setMessage(error.message);
    else setRegistrations((items) => items.map((item) => item.event_id === eventId ? { ...item, status: "withdrawn" } : item));
    setBusyId("");
  }

  return <section id="competitions" className="competitions-card">
    <div className="planner-heading"><div><h2>رقابت‌ها و چالش‌های علمی</h2><p>رویدادهای منتشرشده و ثبت‌نام دانش‌آموزی</p></div><span className="progress">{events.length} رویداد</span></div>
    {!supabase ? <p className="empty">برای ثبت‌نام در رقابت‌ها، اتصال حساب باید پیکربندی شود.</p> :
      !userId ? <p className="empty">برای مشاهده و ثبت‌نام وارد حساب کاربری شو.</p> :
      events.length === 0 ? <p className="empty">در حال حاضر رویداد منتشرشده‌ای وجود ندارد.</p> :
      <div className="competition-list">{events.map((item) => {
        const registration = registrations.find((entry) => entry.event_id === item.id);
        const closes = item.registration_closes_at ? new Date(item.registration_closes_at) : null;
        const closed = Boolean(closes && closes.getTime() < Date.now());
        return <article className="competition-item" key={item.id}>
          <div><strong>{item.title}</strong><span>{item.category} · {item.starts_at ? new Date(item.starts_at).toLocaleDateString("fa-IR") : "تاریخ اعلام نشده"}</span><p>{item.description}</p>{closes && <small>پایان ثبت‌نام: {closes.toLocaleDateString("fa-IR")}</small>}</div>
          {registration?.status === "registered" ? <button type="button" className="delete" disabled={busyId === item.id} onClick={() => withdraw(item.id)}>انصراف از ثبت‌نام</button> :
            registration?.status === "withdrawn" ? <span className="progress">انصراف داده‌ای</span> :
            <button type="button" disabled={closed || busyId === item.id} onClick={() => register(item.id)}>{closed ? "مهلت تمام شده" : "ثبت‌نام"}</button>}
        </article>;
      })}</div>
    }
    {message && <p className="account-message" role="status">{message}</p>}
  </section>;
}
