import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "./supabaseClient";

type ReviewKind = "submission" | "question" | "library";
type ReviewStatus = "pending" | "approved" | "rejected";
type ReviewItem = {
  id: string;
  kind: ReviewKind;
  status: ReviewStatus;
  title: string;
  subtitle: string;
  authorId: string;
  authorName: string;
  grade: number | null;
  createdAt: string;
  preview: unknown;
  objectPath: string | null;
  externalUrl: string | null;
  reviewNote: string;
};
const kindLabels: Record<ReviewKind, string> = { submission: "ارسال معلم", question: "سؤال", library: "منبع کتابخانه" };
const statusLabels: Record<ReviewStatus, string> = { pending: "در انتظار", approved: "تأییدشده", rejected: "ردشده" };

function safePreview(value: unknown) {
  if (typeof value === "string") return value;
  if (value == null) return "پیش‌نمایشی برای این محتوا ثبت نشده است.";
  try { return JSON.stringify(value, null, 2); } catch { return String(value); }
}

export default function AdminReviewPanel() {
  const [userId, setUserId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [status, setStatus] = useState<ReviewStatus>("pending");
  const [kind, setKind] = useState<"all" | ReviewKind>("all");
  const [search, setSearch] = useState("");
  const [grade, setGrade] = useState("all");
  const [selected, setSelected] = useState<ReviewItem | null>(null);
  const [rejectionNote, setRejectionNote] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState("");
  const [loading, setLoading] = useState(false);
  const [fileUrl, setFileUrl] = useState("");

  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  const load = useCallback(async () => {
    if (!supabase || !userId) { setIsAdmin(false); setItems([]); return; }
    setLoading(true); setMessage("");
    const role = await supabase.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle();
    if (role.error || !role.data) { setIsAdmin(false); setItems([]); setLoading(false); return; }
    setIsAdmin(true);
    const [submissions, questions, library] = await Promise.all([
      supabase.from("teacher_submissions").select("id,title,content_kind,payload,author_id,created_at,review_status,review_note").eq("review_status", status),
      supabase.from("questions").select("id,subject,grade,chapter,stem,author_id,created_at,publication_state,review_note").eq("publication_state", status),
      supabase.from("library_resources").select("id,title,resource_type,description,subject,grade,uploader_id,created_at,review_status,review_note,object_path,external_url").eq("review_status", status),
    ]);
    const failure = submissions.error || questions.error || library.error;
    if (failure) { setMessage("دریافت بعضی صف‌ها ناموفق بود: " + failure.message); setItems([]); setLoading(false); return; }
    const raw = [
      ...(submissions.data ?? []).map((x) => ({ id:x.id, kind:"submission" as const, status:x.review_status as ReviewStatus, title:x.title, subtitle:"نوع: "+x.content_kind, authorId:x.author_id, grade:null, createdAt:x.created_at, preview:x.payload, objectPath:null, externalUrl:null, reviewNote:x.review_note ?? "" })),
      ...(questions.data ?? []).map((x) => ({ id:x.id, kind:"question" as const, status:x.publication_state as ReviewStatus, title:x.subject+" · "+(x.chapter || "بدون فصل"), subtitle:"سؤال آموزشی", authorId:x.author_id, grade:x.grade, createdAt:x.created_at, preview:x.stem, objectPath:null, externalUrl:null, reviewNote:x.review_note ?? "" })),
      ...(library.data ?? []).map((x) => ({ id:x.id, kind:"library" as const, status:x.review_status as ReviewStatus, title:x.title, subtitle:"کتابخانه · "+x.resource_type+" · "+(x.subject || "بدون درس"), authorId:x.uploader_id, grade:x.grade, createdAt:x.created_at, preview:x.description, objectPath:x.object_path, externalUrl:x.external_url, reviewNote:x.review_note ?? "" })),
    ];
    const authorIds = [...new Set(raw.map(x => x.authorId))];
    const profiles = authorIds.length ? await supabase.from("profiles").select("id,display_name").in("id", authorIds) : { data: [], error: null };
    const names = new Map((profiles.data ?? []).map(x => [x.id, x.display_name || "بدون نام"]));
    setItems(raw.map(x => ({ ...x, authorName:names.get(x.authorId) ?? "کاربر "+x.authorId.slice(0,8) } as ReviewItem)).sort((a,b) => b.createdAt.localeCompare(a.createdAt)));
    setLoading(false);
  }, [userId, status]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    let cancelled = false;
    async function makePreviewUrl() {
      setFileUrl("");
      if (!selected?.objectPath || !supabase) return;
      const { data, error } = await supabase.storage.from("digihub-library").createSignedUrl(selected.objectPath, 300);
      if (!cancelled && !error) setFileUrl(data.signedUrl);
    }
    void makePreviewUrl();
    return () => { cancelled = true; };
  }, [selected]);

  const visible = useMemo(() => items.filter(item =>
    (kind === "all" || item.kind === kind) &&
    (grade === "all" || String(item.grade ?? "") === grade) &&
    (search.trim() === "" || [item.title,item.subtitle,item.authorName].join(" ").toLocaleLowerCase("fa").includes(search.trim().toLocaleLowerCase("fa")))
  ), [items,kind,grade,search]);

  async function review(item: ReviewItem, next: "approved" | "rejected") {
    if (!supabase || !userId) return;
    if (next === "rejected" && rejectionNote.trim().length < 5) { setMessage("برای رد محتوا، دلیل حداقل ۵ نویسه‌ای وارد کن."); return; }
    setBusyId(item.id); setMessage("");
    const patch = { ...(item.kind === "question" ? { publication_state:next } : { review_status:next }), review_note: next === "rejected" ? rejectionNote.trim() : null, ...(item.kind === "submission" ? { reviewer_id:userId, reviewed_at:new Date().toISOString() } : {}) };
    const table = item.kind === "submission" ? "teacher_submissions" : item.kind === "question" ? "questions" : "library_resources";
    const { error } = await supabase.from(table).update(patch).eq("id",item.id);
    if (error) setMessage("ثبت تصمیم انجام نشد: "+error.message);
    else { setSelected(null); setRejectionNote(""); await load(); }
    setBusyId("");
  }

  return <section id="admin" className="admin-card">
    <div className="planner-heading"><div><h2>بررسی و مدیریت محتوا</h2><p>پیش‌نمایش، جست‌وجو، فیلتر وضعیت و ثبت دلیل رد محتوا</p></div><button type="button" onClick={() => void load()}>تازه‌سازی</button></div>
    {!supabase ? <p className="empty">پروژه Supabase پیکربندی نشده است.</p> : !userId ? <p className="empty">ابتدا وارد حساب کاربری شو.</p> : !isAdmin ? <p className="empty">این حساب دسترسی مدیر ندارد.</p> :
    <>
      <div className="admin-review-filters">
        <div className="admin-review-tabs">{(["pending","approved","rejected"] as ReviewStatus[]).map(x=><button type="button" key={x} className={status===x?"active":""} onClick={()=>setStatus(x)}>{statusLabels[x]}</button>)}</div>
        <input aria-label="جست‌وجوی محتوا یا نام فرستنده" placeholder="جست‌وجوی عنوان یا فرستنده…" value={search} onChange={e=>setSearch(e.target.value)} />
        <select aria-label="نوع محتوا" value={kind} onChange={e=>setKind(e.target.value as "all"|ReviewKind)}><option value="all">همه انواع</option><option value="submission">ارسال معلم</option><option value="question">سؤال</option><option value="library">منبع کتابخانه</option></select>
        <select aria-label="پایه تحصیلی" value={grade} onChange={e=>setGrade(e.target.value)}><option value="all">همه پایه‌ها</option>{Array.from({length:12},(_,i)=><option key={i+1} value={String(i+1)}>پایه {i+1}</option>)}</select>
      </div>
      {loading ? <p className="empty">در حال دریافت محتوا…</p> : visible.length===0 ? <p className="empty">موردی با این فیلترها پیدا نشد.</p> : <div className="admin-queue"><strong>{visible.length.toLocaleString("fa-IR")} مورد</strong>{visible.map(item=><article className="admin-item" key={item.kind+item.id}>
        <div><strong>{item.title}</strong><p>{kindLabels[item.kind]} · فرستنده: {item.authorName} · {item.grade ? "پایه "+item.grade+" · " : ""}{new Date(item.createdAt).toLocaleDateString("fa-IR")}</p>{item.reviewNote && <p>دلیل ثبت‌شده: {item.reviewNote}</p>}</div>
        <div className="admin-actions"><button type="button" onClick={()=>{setSelected(item);setRejectionNote("");}}>مشاهده</button>{status==="pending" && <><button type="button" disabled={busyId===item.id} onClick={()=>void review(item,"approved")}>تأیید</button><button type="button" className="delete" disabled={busyId===item.id} onClick={()=>{setSelected(item);setRejectionNote("");}}>رد با دلیل</button></>}</div>
      </article>)}</div>}
      {selected && <div className="admin-review-detail" role="dialog" aria-modal="true" aria-label="جزئیات محتوای ارسالی">
        <div className="planner-heading"><div><h3>{selected.title}</h3><p>{kindLabels[selected.kind]} · {selected.authorName}</p></div><button type="button" onClick={()=>setSelected(null)}>بستن</button></div>
        <pre>{safePreview(selected.preview)}</pre>
        {selected.externalUrl && <p><a href={selected.externalUrl} target="_blank" rel="noreferrer">مشاهده پیوند منبع</a></p>}
        {fileUrl && <p><a href={fileUrl} target="_blank" rel="noreferrer">پیش‌نمایش فایل خصوصی (پیوند موقت ۵ دقیقه‌ای)</a></p>}
        {status==="pending" && <div className="admin-review-decision"><label htmlFor="admin-rejection-note">دلیل رد (در صورت رد الزامی است)</label><textarea id="admin-rejection-note" value={rejectionNote} onChange={e=>setRejectionNote(e.target.value)} rows={3} placeholder="دلیل مشخص و قابل‌اقدام برای فرستنده…" /><div className="admin-actions"><button type="button" disabled={busyId===selected.id} onClick={()=>void review(selected,"approved")}>تأیید محتوا</button><button type="button" className="delete" disabled={busyId===selected.id} onClick={()=>void review(selected,"rejected")}>ثبت رد و دلیل</button></div></div>}
      </div>}
    </>}
    {message && <p className="account-message" role="status">{message}</p>}
    <p className="study-tools-footnote">دسترسی بررسی از نقش مدیر در پایگاه داده کنترل می‌شود؛ این صفحه به‌تنهایی مجوز مدیریتی ایجاد نمی‌کند.</p>
  </section>;
}
