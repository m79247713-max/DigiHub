import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";

type AuditEvent = { id: number; actor_id: string | null; action: string; target_type: string; target_id: string | null; metadata: Record<string, unknown>; created_at: string };

export default function AdminAuditPanel() {
  const [userId, setUserId] = useState<string | null>(null);
  const [allowed, setAllowed] = useState(false);
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [message, setMessage] = useState("");
  const [actorNames, setActorNames] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !userId) { setAllowed(false); setEvents([]); return; }
    let cancelled = false;
    async function load() {
      const role = await supabase!.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle();
      if (cancelled) return;
      if (!role.data) { setAllowed(false); setEvents([]); return; }
      setAllowed(true);
      const { data, error } = await supabase!.from("audit_events").select("id,actor_id,action,target_type,target_id,metadata,created_at").order("created_at", { ascending: false }).limit(50);
      if (cancelled) return;
      if (error) setMessage(error.message); else {
        const rows = (data ?? []) as AuditEvent[];
        setEvents(rows);
        const actorIds = [...new Set(rows.map((event) => event.actor_id).filter((id): id is string => Boolean(id)))];
        if (actorIds.length) {
          const { data: actors, error: actorError } = await supabase!.from("profiles").select("id,display_name").in("id", actorIds);
          if (!cancelled && !actorError) setActorNames(Object.fromEntries((actors ?? []).map((actor) => [actor.id, actor.display_name || "مدیر بدون نام"])));
        }
      }
    }
    load();
    return () => { cancelled = true; };
  }, [userId]);

  const visibleEvents = events.filter((event) => filter === "all" || event.action.startsWith(filter));

  return <section id="admin-audit" className="admin-card">
    <div className="planner-heading"><div><h2>گزارش حسابرسی</h2><p>۵۰ رویداد مدیریتی و امنیتی اخیر</p></div><span className="progress">{events.length} رویداد</span></div>
    {!supabase ? <p className="empty">اتصال Supabase پیکربندی نشده است.</p> :
      !userId ? <p className="empty">برای مشاهده گزارش وارد حساب مدیر شو.</p> :
      !allowed ? <p className="empty">این حساب دسترسی مدیر ندارد.</p> :
      <>
      <div className="admin-audit-filters"><select aria-label="فیلتر نوع رویداد" value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">همه رویدادها</option><option value="role.">تغییر نقش‌ها</option><option value="profile.">تغییرات پروفایل</option><option value="content.">بررسی محتوا</option></select><span>{visibleEvents.length} رویداد</span></div><div className="audit-list">{visibleEvents.map((event) =>
        <article className="audit-item" key={event.id}>
          <div><strong>{event.action}</strong><span>{event.target_type} · {event.target_id || "—"}</span></div>
          <time>{new Date(event.created_at).toLocaleString("fa-IR")}</time>
          <span>عامل: {event.actor_id ? (actorNames[event.actor_id] || event.actor_id.slice(0, 8)) : "سامانه"}</span>
          <small>{JSON.stringify(event.metadata)}</small>
        </article>
      )}</div>
      </>
    }
    {message && <p className="account-message" role="status">{message}</p>}
  </section>;
}
