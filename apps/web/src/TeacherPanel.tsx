import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "./supabaseClient";

type Submission = { id: string; title: string; content_kind: string; review_status: string; review_note: string | null; created_at: string };
type ResourceSubmission = { id: string; title: string; subject: string; review_status: string; review_note: string | null; created_at: string };

export default function TeacherPanel() {
  const [userId, setUserId] = useState<string | null>(null);
  const [isTeacher, setIsTeacher] = useState(false);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [libraryUploads, setLibraryUploads] = useState<ResourceSubmission[]>([]);
  const [kind, setKind] = useState("handout");
  const [title, setTitle] = useState("");
  const [contentText, setContentText] = useState("");
  const [libraryTitle, setLibraryTitle] = useState("");
  const [libraryDescription, setLibraryDescription] = useState("");
  const [librarySubject, setLibrarySubject] = useState("");
  const [libraryGrade, setLibraryGrade] = useState("9");
  const [libraryFile, setLibraryFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !userId) { setIsTeacher(false); setSubmissions([]); setLibraryUploads([]); return; }
    let cancelled = false;
    async function load() {
      const role = await supabase!.from("user_roles").select("role").eq("user_id", userId).eq("role", "teacher").maybeSingle();
      if (cancelled) return;
      if (!role.data) { setIsTeacher(false); setSubmissions([]); setLibraryUploads([]); return; }
      setIsTeacher(true);
      const [submissionResult, resourceResult] = await Promise.all([
        supabase!.from("teacher_submissions").select("id,title,content_kind,review_status,review_note,created_at").eq("author_id", userId).order("created_at", { ascending: false }),
        supabase!.from("library_resources").select("id,title,subject,review_status,review_note,created_at").eq("uploader_id", userId).order("created_at", { ascending: false }),
      ]);
      if (cancelled) return;
      if (submissionResult.error || resourceResult.error) setMessage(submissionResult.error?.message || resourceResult.error?.message || "خطا در دریافت ارسال‌ها");
      setSubmissions(submissionResult.data ?? []);
      setLibraryUploads(resourceResult.data ?? []);
    }
    load();
    return () => { cancelled = true; };
  }, [userId]);

  async function submitText(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !userId || !title.trim() || !contentText.trim()) return;
    setBusy(true); setMessage("");
    const { data, error } = await supabase.from("teacher_submissions").insert({
      author_id: userId, content_kind: kind, title: title.trim(),
      payload: { text: contentText.trim() }, review_status: "pending",
    }).select("id,title,content_kind,review_status,review_note,created_at").single();
    if (error) setMessage(error.message);
    else { setSubmissions((items) => [data, ...items]); setTitle(""); setContentText(""); setMessage("محتوا برای بررسی مدیر ارسال شد."); }
    setBusy(false);
  }

  async function uploadLibraryFile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !userId || !libraryFile || !libraryTitle.trim()) return;
    const allowedTypes = ["application/pdf", "image/png", "image/jpeg"];
    if (!allowedTypes.includes(libraryFile.type)) { setMessage("فقط فایل PDF یا تصویر PNG/JPEG مجاز است."); return; }
    if (libraryFile.size > 50 * 1024 * 1024) { setMessage("حجم فایل نباید بیشتر از ۵۰ مگابایت باشد."); return; }
    setBusy(true); setMessage("");
    const safeName = libraryFile.name.replace(/[^A-Za-z0-9_.-]/g, "_");
    const objectPath = userId + "/" + crypto.randomUUID() + "-" + safeName;
    const { error: uploadError } = await supabase.storage.from("digihub-library").upload(objectPath, libraryFile, { contentType: libraryFile.type, upsert: false });
    if (uploadError) { setMessage(uploadError.message); setBusy(false); return; }
    const { data, error } = await supabase.from("library_resources").insert({
      uploader_id: userId, title: libraryTitle.trim(), description: libraryDescription.trim(),
      resource_type: libraryFile.type === "application/pdf" ? "pdf" : "document",
      object_path: objectPath, subject: librarySubject.trim(), grade: Number(libraryGrade), review_status: "pending",
    }).select("id,title,subject,review_status,review_note,created_at").single();
    if (error) {
      await supabase.storage.from("digihub-library").remove([objectPath]);
      setMessage(error.message);
    } else {
      setLibraryUploads((items) => [data, ...items]);
      setLibraryTitle(""); setLibraryDescription(""); setLibrarySubject(""); setLibraryFile(null);
      setMessage("فایل بارگذاری شد و برای تأیید مدیر ارسال شد.");
    }
    setBusy(false);
  }

  return <section id="teacher" className="teacher-card">
    <div className="planner-heading"><div><h2>پنل معلم</h2><p>ارسال محتوای آموزشی و فایل برای بررسی و انتشار</p></div></div>
    {!supabase ? <p className="empty">برای استفاده از پنل معلم، اتصال حساب باید پیکربندی شود.</p> :
      !userId ? <p className="empty">برای ورود به پنل معلم وارد حساب کاربری شو.</p> :
      !isTeacher ? <p className="empty">این حساب نقش معلم ندارد. نقش‌ها فقط از مسیر مدیریتی امن تخصیص داده می‌شوند.</p> :
      <>
        <form className="teacher-form" onSubmit={submitText}>
          <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="نوع محتوا">
            <option value="handout">جزوه یا محتوای آموزشی</option><option value="question_set">مجموعه سؤال</option><option value="exam">آزمون</option><option value="announcement">اعلان آموزشی</option>
          </select>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان محتوا" aria-label="عنوان محتوا" required />
          <textarea value={contentText} onChange={(e) => setContentText(e.target.value)} placeholder="متن یا توضیحات محتوا..." aria-label="محتوا" rows={4} required />
          <button type="submit" disabled={busy || !title.trim() || !contentText.trim()}>ارسال برای بررسی</button>
        </form>
        <h3>بارگذاری جزوه و فایل آموزشی</h3>
        <form className="teacher-form" onSubmit={uploadLibraryFile}>
          <input value={libraryTitle} onChange={(e) => setLibraryTitle(e.target.value)} placeholder="عنوان فایل" aria-label="عنوان فایل" required />
          <input value={librarySubject} onChange={(e) => setLibrarySubject(e.target.value)} placeholder="درس یا موضوع" aria-label="درس فایل" />
          <select value={libraryGrade} onChange={(e) => setLibraryGrade(e.target.value)} aria-label="پایه فایل">{Array.from({ length: 12 }, (_, i) => String(i + 1)).map((value) => <option key={value} value={value}>پایه {value}</option>)}</select>
          <textarea value={libraryDescription} onChange={(e) => setLibraryDescription(e.target.value)} placeholder="توضیحات (اختیاری)" aria-label="توضیحات فایل" rows={2} />
          <input type="file" accept="application/pdf,image/png,image/jpeg" onChange={(e) => setLibraryFile(e.target.files?.[0] ?? null)} aria-label="انتخاب فایل" required />
          <button type="submit" disabled={busy || !libraryFile || !libraryTitle.trim()}>بارگذاری برای بررسی</button>
        </form>
        <h3>فایل‌های ارسالی من</h3>
        <div className="teacher-submissions">{libraryUploads.map((item) =>
          <article className="teacher-submission" key={item.id}><strong>{item.title}</strong><span>{item.subject || "عمومی"} · {item.review_status} · {new Date(item.created_at).toLocaleDateString("fa-IR")}</span>{item.review_status === "rejected" && item.review_note && <p className="teacher-review-note">دلیل رد: {item.review_note}</p>}</article>
        )}</div>
        <h3>ارسال‌های متنی من</h3>
        <div className="teacher-submissions">{submissions.map((item) =>
          <article className="teacher-submission" key={item.id}><strong>{item.title}</strong><span>{item.content_kind} · {item.review_status} · {new Date(item.created_at).toLocaleDateString("fa-IR")}</span>{item.review_status === "rejected" && item.review_note && <p className="teacher-review-note">دلیل رد: {item.review_note}</p>}</article>
        )}</div>
      </>
    }
    {message && <p className="account-message" role="status">{message}</p>}
    <p className="study-tools-footnote">فقط محتوای تأییدشده منتشر می‌شود. فایل‌ها در مخزن خصوصی نگهداری می‌شوند.</p>
  </section>;
}
