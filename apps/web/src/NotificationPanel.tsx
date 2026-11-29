import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";

type Notice = { id: string; title: string; body: string; category: string; read_at: string | null; created_at: string };

export default function NotificationPanel() {
  const [userId, setUserId] = useState<string | null>(null);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !userId) { setNotices([]); return; }
    let cancelled = false;
    supabase.from("notifications").select("id,title,body,category,read_at,created_at").order("created_at", { ascending: false }).limit(50)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) setMessage(error.message); else setNotices(data ?? []);
      });
    return () => { cancelled = true; };
  }, [userId]);

  async function markRead(id: string) {
    if (!supabase) return;
    const readAt = new Date().toISOString();
    const { error } = await supabase.from("notifications").update({ read_at: readAt }).eq("id", id);
    if (error) setMessage(error.message);
    else setNotices((items) => items.map((item) => item.id === id ? { ...item, read_at: readAt } : item));
  }

  const unread = notices.filter((item) => !item.read_at).length;
  return <section id="notifications" className="notifications-card">
    <div className="planner-heading"><div><h2>اعلان‌ها</h2><p>پیام‌های سیستمی و آموزشی حساب کاربری</p></div><span className="progress">{unread} خوانده‌نشده</span></div>
    {!supabase ? <p className="empty">اعلان‌های حساب پس از پیکربندی Supabase فعال می‌شوند.</p> :
      !userId ? <p className="empty">برای مشاهده اعلان‌ها وارد حساب کاربری شو.</p> :
      notices.length === 0 ? <p className="empty">اعلانی برای نمایش وجود ندارد.</p> :
      <div className="notifications-list">{notices.map((notice) =>
        <article className={notice.read_at ? "notice-item" : "notice-item unread"} key={notice.id}>
          <div><strong>{notice.title}</strong><span>{notice.category} · {new Date(notice.created_at).toLocaleString("fa-IR")}</span></div>
          <p>{notice.body}</p>
          {!notice.read_at && <button type="button" onClick={() => markRead(notice.id)}>علامت‌گذاری به‌عنوان خوانده‌شده</button>}
        </article>
      )}</div>
    }
    {message && <p className="account-message" role="status">{message}</p>}
  </section>;
}
