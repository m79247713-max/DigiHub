import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "./supabaseClient";

type Submission = { id: string; title: string; content_kind: string; review_status: string; created_at: string };

export default function TeacherPanel() {
  const [userId, setUserId] = useState<string | null>(null);
  const [isTeacher, setIsTeacher] = useState(false);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [kind, setKind] = useState("handout");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !userId) { setIsTeacher(false); setSubmissions([]); return; }
    let cancelled = false;
    async function load() {
      const role = await supabase!.from("user_roles").select("role").eq("user_id", userId).eq("role", "teacher").maybeSingle();
      if (cancelled) return;
      if (!role.data) { setIsTeacher(false); setSubmissions([]); return; }
      setIsTeacher(true);
      const { data, error } = await supabase!.from("teacher_submissions").select("id,title,content_kind,review_status,created_at").eq("author_id", userId).order("created_at", { ascending: false });
      if (cancelled) return;
      if (error) setMessage(error.message); else setSubmissions(data ?? []);
    }
    load();
    return () => { cancelled = true; };
  }, [userId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !userId || !title.trim() || !content.trim()) return;
    setBusy(true); setMessage("");
    const { data, error } = await supabase.from("teacher_submissions").insert({
      author_id: userId, content_kind: kind, title: title.trim(),
      payload: { text: content.trim() }, review_status: "pending",
    }).select("id,title,content_kind,review_status,created_at").single();
    if (error) setMessage(error.message);
    else { setSubmissions((items) => [data, ...items]); setTitle(""); setContent(""); setMessage("محتوا برای بررسی مدیر ارسال شد."); }
    setBusy(false);
  }

  return <section id="teacher" className="teacher-card">
    <div className="planner-heading"><div><h2>پنل معلم</h2><p>ارسال محتوای آموزشی برای بررسی و انتشار</p></div></div>
    {!supabase ? <p className="empty">برای استفاده از پنل معلم، اتصال حساب باید پیکربندی شود.</p> :
      !userId ? <p className="empty">برای ورود به پنل معلم وارد حساب کاربری شو.</p> :
      !isTeacher ? <p className="empty">این حساب نقش معلم ندارد. نقش‌ها فقط از مسیر مدیریتی امن تخصیص داده می‌شوند.</p> :
      <>
        <form className="teacher-form" onSubmit={submit}>
          <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="نوع محتوا">
            <option value="handout">جزوه یا محتوای آموزشی</option><option value="question_set">مجموعه سؤال</option><option value="exam">آزمون</option><option value="announcement">اعلان آموزشی</option>
          </select>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان محتوا" aria-label="عنوان محتوا" required />
          <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="متن یا توضیحات محتوا..." aria-label="محتوا" rows={4} required />
          <button type="submit" disabled={busy || !title.trim() || !content.trim()}>ارسال برای بررسی</button>
        </form>
        <h3>ارسال‌های من</h3>
        <div className="teacher-submissions">{submissions.map((item) =>
          <article className="teacher-submission" key={item.id}><strong>{item.title}</strong><span>{item.content_kind} · {item.review_status} · {new Date(item.created_at).toLocaleDateString("fa-IR")}</span></article>
        )}</div>
      </>
    }
    {message && <p className="account-message" role="status">{message}</p>}
    <p className="study-tools-footnote">هیچ محتوایی پیش از تأیید مدیر برای دانش‌آموزان منتشر نمی‌شود.</p>
  </section>;
}
