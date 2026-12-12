import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";

type AppRole = "student" | "teacher" | "counselor" | "parent" | "admin";
type Profile = { id: string; display_name: string; grade: number | null; created_at: string };
type RoleRow = { user_id: string; role: AppRole };
type SubmissionCounts = { submitted: number; approved: number; rejected: number };

export default function AdminUsersPanel() {
  const [userId, setUserId] = useState<string | null>(null);
  const [allowed, setAllowed] = useState(false);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [submissionCounts, setSubmissionCounts] = useState<Record<string, SubmissionCounts>>({});
  const [choices, setChoices] = useState<Record<string, AppRole>>({});
  const [gradeChoices, setGradeChoices] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [gradeFilter, setGradeFilter] = useState("all");
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !userId) { setAllowed(false); setProfiles([]); setRoles([]); return; }
    let cancelled = false;
    async function load() {
      const role = await supabase!.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle();
      if (cancelled) return;
      if (!role.data) { setAllowed(false); setProfiles([]); setRoles([]); return; }
      setAllowed(true);
      const [profileResult, roleResult, submissionResult] = await Promise.all([
        supabase!.from("profiles").select("id,display_name,grade,created_at").order("created_at", { ascending: false }).range(0, 99),
        supabase!.from("user_roles").select("user_id,role"),
        supabase!.from("teacher_submissions").select("author_id,review_status"),
      ]);
      if (cancelled) return;
      if (profileResult.error || roleResult.error || submissionResult.error) { setMessage(profileResult.error?.message || roleResult.error?.message || submissionResult.error?.message || "خطا در دریافت کاربران"); return; }
      setProfiles(profileResult.data ?? []);
      setHasMore((profileResult.data ?? []).length === 100);
      setRoles((roleResult.data ?? []) as RoleRow[]);
      const counts: Record<string, SubmissionCounts> = {};
      for (const row of submissionResult.data ?? []) {
        const current = counts[row.author_id] ?? { submitted: 0, approved: 0, rejected: 0 };
        if (row.review_status === "pending") current.submitted += 1;
        else if (row.review_status === "approved") current.approved += 1;
        else if (row.review_status === "rejected") current.rejected += 1;
        counts[row.author_id] = current;
      }
      setSubmissionCounts(counts);
    }
    load();
    return () => { cancelled = true; };
  }, [userId]);

  const visibleProfiles = profiles.filter((profile) => {
    const userRoles = roles.filter((role) => role.user_id === profile.id).map((role) => role.role);
    const matchesSearch = !search.trim() || [profile.display_name, profile.id].join(" ").toLocaleLowerCase("fa").includes(search.trim().toLocaleLowerCase("fa"));
    return matchesSearch && (roleFilter === "all" || userRoles.includes(roleFilter as AppRole)) && (gradeFilter === "all" || String(profile.grade ?? "") === gradeFilter);
  });

  async function loadMoreUsers() {
    if (!supabase || loadingMore || !hasMore) return;
    setLoadingMore(true);
    const from = profiles.length;
    const { data, error } = await supabase.from("profiles").select("id,display_name,grade,created_at").order("created_at", { ascending: false }).range(from, from + 99);
    if (error) setMessage(error.message);
    else { setProfiles((current) => [...current, ...(data ?? []).filter((item) => !current.some((existing) => existing.id === item.id))]); setHasMore((data ?? []).length === 100); }
    setLoadingMore(false);
  }

  async function changeGrade(targetId: string, currentGrade: number | null) {
    if (!supabase) return;
    const grade = Number(gradeChoices[targetId] ?? currentGrade ?? 9);
    if (!Number.isInteger(grade) || grade < 1 || grade > 12) return;
    setBusy(targetId); setMessage("");
    const { error } = await supabase.rpc("admin_set_user_grade", { _user_id: targetId, _grade: grade });
    if (error) setMessage(error.message);
    else {
      setProfiles((items) => items.map((item) => item.id === targetId ? { ...item, grade } : item));
      setMessage("پایه تحصیلی کاربر تغییر کرد و در گزارش حسابرسی ثبت شد.");
    }
    setBusy("");
  }

  async function changeRole(targetId: string, grant: boolean) {
    if (!supabase) return;
    setBusy(targetId); setMessage("");
    const role = choices[targetId] ?? "teacher";
    const { error } = await supabase.rpc("admin_set_user_role", { _user_id: targetId, _role: role, _grant: grant });
    if (error) setMessage(error.message);
    else {
      setRoles((items) => grant
        ? items.some((item) => item.user_id === targetId && item.role === role) ? items : [...items, { user_id: targetId, role }]
        : items.filter((item) => !(item.user_id === targetId && item.role === role)));
      setMessage(grant ? "نقش اعطا شد و در گزارش حسابرسی ثبت شد." : "نقش لغو شد و در گزارش حسابرسی ثبت شد.");
    }
    setBusy("");
  }

  return <section id="admin-users" className="admin-card">
    <div className="planner-heading"><div><h2>مدیریت کاربران و نقش‌ها</h2><p>تخصیص نقش از طریق RPC امن و ثبت‌شده در گزارش حسابرسی</p></div><span className="progress">{profiles.length} کاربر</span></div>
    {!supabase ? <p className="empty">اتصال Supabase پیکربندی نشده است.</p> :
      !userId ? <p className="empty">برای مدیریت کاربران وارد حساب مدیر شو.</p> :
      !allowed ? <p className="empty">این حساب دسترسی مدیر ندارد.</p> :
      <>
      <div className="admin-user-filters"><input aria-label="جست‌وجوی کاربر" placeholder="جست‌وجوی نام یا شناسه کاربر…" value={search} onChange={(event) => setSearch(event.target.value)} /><select aria-label="فیلتر نقش" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}><option value="all">همه نقش‌ها</option><option value="student">دانش‌آموز</option><option value="teacher">معلم</option><option value="counselor">مشاور</option><option value="parent">والد</option><option value="admin">مدیر</option></select><select aria-label="فیلتر پایه" value={gradeFilter} onChange={(event) => setGradeFilter(event.target.value)}><option value="all">همه پایه‌ها</option>{Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={String(index + 1)}>پایه {index + 1}</option>)}</select><span>{visibleProfiles.length} نتیجه از {profiles.length} کاربر بارگذاری‌شده</span></div>
      <div className="admin-user-list">{visibleProfiles.map((profile) => {
        const userRoles = roles.filter((role) => role.user_id === profile.id).map((role) => role.role);
        const selectedRole = choices[profile.id] ?? "teacher";
        return <article className="admin-user" key={profile.id}>
          <div><strong>{profile.display_name || "کاربر بدون نام"}</strong><span>پایه {profile.grade ?? "—"} · {userRoles.join("، ") || "بدون نقش"}</span>{userRoles.includes("teacher") && <small>ارسال‌ها: {submissionCounts[profile.id]?.submitted ?? 0} در انتظار · {submissionCounts[profile.id]?.approved ?? 0} تأیید · {submissionCounts[profile.id]?.rejected ?? 0} ردشده</small>}<small>{profile.id}</small></div>
          <div className="admin-user-actions">
            <select value={gradeChoices[profile.id] ?? String(profile.grade ?? 9)} onChange={(event) => setGradeChoices((current) => ({ ...current, [profile.id]: event.target.value }))} aria-label="پایه تحصیلی کاربر">
              {Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={String(index + 1)}>پایه {index + 1}</option>)}
            </select>
            <button type="button" disabled={busy === profile.id} onClick={() => changeGrade(profile.id, profile.grade)}>ثبت پایه</button>
            <select value={selectedRole} onChange={(event) => setChoices((current) => ({ ...current, [profile.id]: event.target.value as AppRole }))} aria-label="نقش موردنظر">
              <option value="student">دانش‌آموز</option><option value="teacher">معلم</option><option value="counselor">مشاور</option><option value="parent">والد</option><option value="admin">مدیر</option>
            </select>
            <button type="button" disabled={busy === profile.id} onClick={() => changeRole(profile.id, true)}>اعطای نقش</button>
            <button type="button" className="delete" disabled={busy === profile.id || !userRoles.includes(selectedRole)} onClick={() => changeRole(profile.id, false)}>لغو نقش</button>
          </div>
        </article>;
      })}</div>
      {visibleProfiles.length === 0 && <p className="empty">کاربری با این فیلترها پیدا نشد.</p>}
      {hasMore && <button type="button" className="admin-load-more" onClick={() => void loadMoreUsers()} disabled={loadingMore}>{loadingMore ? "در حال دریافت…" : "بارگذاری ۱۰۰ کاربر بعدی"}</button>}
      </>
    }
    {message && <p className="account-message" role="status">{message}</p>}
  </section>;
}
