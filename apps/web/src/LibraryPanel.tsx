import { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabaseClient";

type Resource = { id: string; title: string; description: string; resource_type: string; object_path: string | null; external_url: string | null; subject: string; grade: number | null; created_at: string };
type ReadyResource = Resource & { openUrl?: string };

export default function LibraryPanel() {
  const [userId, setUserId] = useState<string | null>(null);
  const [resources, setResources] = useState<ReadyResource[]>([]);
  const [studentGrade, setStudentGrade] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !userId) { setResources([]); return; }
    let cancelled = false;
    async function load() {
      const { data: profile } = await supabase!.from("profiles").select("grade").eq("id", userId).maybeSingle();
      if (cancelled) return;
      const grade = profile?.grade ?? null;
      setStudentGrade(grade);
      let resourceQuery = supabase!.from("library_resources")
        .select("id,title,description,resource_type,object_path,external_url,subject,grade,created_at")
        .eq("review_status", "approved").order("created_at", { ascending: false });
      if (grade !== null) resourceQuery = resourceQuery.or(`grade.is.null,grade.eq.${grade}`);
      const { data, error } = await resourceQuery;
      if (cancelled) return;
      if (error) { setMessage(error.message); return; }
      const ready = await Promise.all((data ?? []).map(async (resource) => {
        if (resource.external_url) return { ...resource, openUrl: resource.external_url };
        if (resource.object_path) {
          const { data: signed, error: signError } = await supabase!.storage.from("digihub-library").createSignedUrl(resource.object_path, 300);
          if (signError) setMessage(signError.message);
          return { ...resource, openUrl: signed?.signedUrl };
        }
        return resource;
      }));
      if (!cancelled) setResources(ready);
    }
    load();
    return () => { cancelled = true; };
  }, [userId]);

  const visible = useMemo(() => resources.filter((item) =>
    [item.title, item.description, item.subject, item.resource_type].join(" ").toLocaleLowerCase().includes(search.toLocaleLowerCase())
  ), [resources, search]);

  return <section id="library" className="library-card">
    <div className="planner-heading"><div><h2>کتابخانه آموزشی</h2><p>جزوه‌ها و منابعی که بررسی و تأیید شده‌اند</p></div><span className="progress">{resources.length} منبع{studentGrade !== null ? ` · پایه ${studentGrade}` : ""}</span></div>
    {!supabase ? <p className="empty">برای دریافت منابع، اتصال Supabase پیکربندی شود.</p> :
      !userId ? <p className="empty">برای مشاهده منابع وارد حساب کاربری شو.</p> :
      <>
        <input className="question-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="جست‌وجوی عنوان، درس یا توضیح" aria-label="جست‌وجو در کتابخانه" />
        <div className="library-list">{visible.map((item) =>
          <article className="library-item" key={item.id}>
            <div><strong>{item.title}</strong><span>{item.subject || "عمومی"} · پایه {item.grade ?? "همه پایه‌ها"} · {item.resource_type}</span><p>{item.description}</p></div>
            {item.openUrl ? <a href={item.openUrl} target="_blank" rel="noreferrer">بازکردن منبع</a> : <span className="empty">فایل در دسترس نیست</span>}
          </article>
        )}</div>
        {visible.length === 0 && <p className="empty">منبع تأییدشده‌ای پیدا نشد.</p>}
      </>
    }
    {message && <p className="account-message" role="status">{message}</p>}
    <p className="study-tools-footnote">فقط منابع تأییدشده نمایش داده می‌شوند؛ لینک فایل‌ها موقت و محدود به دسترسی مجاز است.</p>
  </section>;
}
