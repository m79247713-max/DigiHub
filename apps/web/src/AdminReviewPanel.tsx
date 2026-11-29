import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";

type ReviewKind = "submission" | "question" | "library";
type ReviewItem = { id: string; kind: ReviewKind; title: string; subtitle: string; createdAt: string };

export default function AdminReviewPanel() {
  const [userId, setUserId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !userId) { setIsAdmin(false); setItems([]); return; }
    setIsAdmin(false);\n    setItems([]);\n    let cancelled = false;\n    async function load() {
      const role = await supabase!.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle();
      if (cancelled) return;
      if (role.error || !role.data) { setIsAdmin(false); setItems([]); return; }
      setIsAdmin(true);
      const [submissions, questions, library] = await Promise.all([
        supabase!.from("teacher_submissions").select("id,title,content_kind,created_at").eq("review_status", "pending"),
        supabase!.from("questions").select("id,subject,grade,chapter,stem,created_at").eq("publication_state", "pending"),
        supabase!.from("library_resources").select("id,title,resource_type,created_at").eq("review_status", "pending"),
      ]);
      if (cancelled) return;
      const merged: ReviewItem[] = [
        ...(submissions.data ?? []).map((item) => ({ id: item.id, kind: "submission" as const, title: item.title, subtitle: "ارسال معلم · " + item.content_kind, createdAt: item.created_at })),
        ...(questions.data ?? []).map((item) => ({ id: item.id, kind: "question" as const, title: item.subject + " · " + (item.chapter || "بدون فصل"), subtitle: "سؤال پایه " + (item.grade ?? "نامشخص"), createdAt: item.created_at })),
        ...(library.data ?? []).map((item) => ({ id: item.id, kind: "library" as const, title: item.title, subtitle: "کتابخانه · " + item.resource_type, createdAt: item.created_at })),
      ];
      setItems(merged.sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
      const error = submissions.error || questions.error || library.error;
      if (error) setMessage(error.message);
    }
    load();
    return () => { cancelled = true; };
  }, [userId]);

  async function review(item: ReviewItem, approve: boolean) {
    if (!supabase || !userId) return;
    setBusyId(item.id); setMessage("");
    const status = approve ? "approved" : "rejected";
    let error: { message: string } | null = null;
    if (item.kind === "submission") {
      const result = await supabase.from("teacher_submissions").update({ review_status: status, reviewer_id: userId, reviewed_at: new Date().toISOString() }).eq("id", item.id);
      error = result.error;
    } else if (item.kind === "question") {
      const result = await supabase.from("questions").update({ publication_state: status }).eq("id", item.id);
      error = result.error;
    } else {
      const result = await supabase.from("library_resources").update({ review_status: status }).eq("id", item.id);
      error = result.error;
    }
    if (error) setMessage(error.message);
    else setItems((current) => current.filter((entry) => entry.id !== item.id));
    setBusyId("");
  }

  return <section id="admin" className="admin-card">
    <div className="planner-heading"><div><h2>پنل مدیریت · بررسی محتوا</h2><p>صف بررسی سؤال‌ها، محتوای معلمان و منابع آموزشی</p></div></div>
    {!supabase ? <p className="empty">برای فعال‌شدن پنل، پروژه Supabase باید پیکربندی شود.</p> :
      !userId ? <p className="empty">برای ورود به پنل مدیریت ابتدا وارد حساب کاربری شو.</p> :
      !isAdmin ? <p className="empty">این حساب دسترسی مدیر ندارد.</p> :
      <div className="admin-queue">
        <strong>{items.length} مورد در انتظار بررسی</strong>
        {items.length === 0 ? <p className="empty">صف بررسی خالی است.</p> : items.map((item) =>
          <article className="admin-item" key={item.kind + item.id}>
            <div><strong>{item.title}</strong><p>{item.subtitle} · {new Date(item.createdAt).toLocaleDateString("fa-IR")}</p></div>
            <div className="admin-actions">
              <button type="button" disabled={busyId === item.id} onClick={() => review(item, true)}>تأیید</button>
              <button type="button" className="delete" disabled={busyId === item.id} onClick={() => review(item, false)}>رد</button>
            </div>
          </article>
        )}
      </div>
    }
    {message && <p className="account-message" role="status">{message}</p>}
    <p className="study-tools-footnote">دسترسی فقط از نقش admin سمت سرور خوانده می‌شود؛ هیچ نقش مدیریتی از رابط کاربری قابل اعطا نیست.</p>
  </section>;
}
