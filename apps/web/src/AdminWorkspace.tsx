import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";
import { DIGIHUB_LOGO_DATA } from "./digihubLogo";
import AdminReviewPanel from "./AdminReviewPanel";
import AdminUsersPanel from "./AdminUsersPanel";
import AdminSupportPanel from "./AdminSupportPanel";
import AdminAuditPanel from "./AdminAuditPanel";

type AdminPage = "overview" | "review" | "users" | "support" | "audit";
type Stats = {
  users: number | null;
  pendingSubmissions: number | null;
  pendingQuestions: number | null;
  pendingResources: number | null;
  supportTickets: number | null;
  exams: number | null;
  auditEvents: number | null;
};

const navigation: { id: AdminPage; title: string; icon: string; description: string }[] = [
  { id: "overview", title: "نمای کلی", icon: "▦", description: "وضعیت کلی سامانه" },
  { id: "review", title: "بررسی محتوا", icon: "✓", description: "درخواست‌های در انتظار بررسی" },
  { id: "users", title: "مدیریت کاربران", icon: "♙", description: "حساب‌ها و نقش‌ها" },
  { id: "support", title: "پشتیبانی", icon: "▤", description: "درخواست‌ها و پاسخ‌ها" },
  { id: "audit", title: "گزارش حسابرسی", icon: "◷", description: "ردپای عملیات مدیریتی" },
];

const initialStats: Stats = {
  users: null,
  pendingSubmissions: null,
  pendingQuestions: null,
  pendingResources: null,
  supportTickets: null,
  exams: null,
  auditEvents: null,
};

function formatCount(value: number | null) {
  return value === null ? "—" : value.toLocaleString("fa-IR");
}

export default function AdminWorkspace({ onExit }: { onExit: () => void }) {
  const [page, setPage] = useState<AdminPage>("overview");
  const [stats, setStats] = useState<Stats>(initialStats);
  const [loadingStats, setLoadingStats] = useState(true);
  const [statsMessage, setStatsMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadStats() {
      setLoadingStats(true);
      setStatsMessage("");

      const [
        users,
        submissions,
        questions,
        resources,
        tickets,
        exams,
        audit,
      ] = await Promise.all([
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("teacher_submissions").select("id", { count: "exact", head: true }).eq("review_status", "pending"),
        supabase.from("questions").select("id", { count: "exact", head: true }).eq("publication_state", "pending"),
        supabase.from("library_resources").select("id", { count: "exact", head: true }).eq("review_status", "pending"),
        supabase.from("support_tickets").select("id", { count: "exact", head: true }),
        supabase.from("exams").select("id", { count: "exact", head: true }),
        supabase.from("audit_events").select("id", { count: "exact", head: true }),
      ]);

      if (!active) return;

      setStats({
        users: users.error ? null : users.count ?? 0,
        pendingSubmissions: submissions.error ? null : submissions.count ?? 0,
        pendingQuestions: questions.error ? null : questions.count ?? 0,
        pendingResources: resources.error ? null : resources.count ?? 0,
        supportTickets: tickets.error ? null : tickets.count ?? 0,
        exams: exams.error ? null : exams.count ?? 0,
        auditEvents: audit.error ? null : audit.count ?? 0,
      });

      const failed = [users, submissions, questions, resources, tickets, exams, audit].filter((result) => result.error);
      if (failed.length) {
        setStatsMessage("بعضی آمارها به‌دلیل محدودیت دسترسی یا خطای دریافت نمایش داده نشدند. بخش‌های مدیریتی وضعیت دسترسی مستقل خود را بررسی می‌کنند.");
      }
      setLoadingStats(false);
    }

    void loadStats();
    return () => { active = false; };
  }, []);

  const totalPending = [
    stats.pendingSubmissions,
    stats.pendingQuestions,
    stats.pendingResources,
  ].every((value) => value !== null)
    ? (stats.pendingSubmissions ?? 0) + (stats.pendingQuestions ?? 0) + (stats.pendingResources ?? 0)
    : null;

  return (
    <div className="admin-workspace" dir="rtl">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <img className="admin-brand-logo" src={DIGIHUB_LOGO_DATA} alt="نشان اصلی DigiHub" />
          <span><strong>DigiHub</strong><small>مرکز مدیریت سامانه</small></span>
        </div>

        <div className="admin-nav-caption">مدیریت سامانه</div>
        <nav className="admin-nav" aria-label="منوی مدیریت">
          {navigation.map((item) => (
            <button
              type="button"
              key={item.id}
              className={page === item.id ? "active" : ""}
              onClick={() => setPage(item.id)}
              aria-current={page === item.id ? "page" : undefined}
            >
              <span className="admin-nav-icon" aria-hidden="true">{item.icon}</span>
              <span className="admin-nav-copy"><strong>{item.title}</strong><small>{item.description}</small></span>
              {page === item.id && <span className="admin-nav-indicator" />}
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-secure-note"><span>●</span><div><strong>محیط مدیریتی</strong><small>دسترسی بر اساس نقش حساب</small></div></div>
          <button type="button" className="admin-exit-button" onClick={onExit}>↩ بازگشت به فضای شخصی</button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="admin-breadcrumb">DigiHub / مدیریت</span>
            <h1>{navigation.find((item) => item.id === page)?.title ?? "مدیریت"}</h1>
          </div>
          <div className="admin-topbar-right">
            <span className="admin-status"><i /> پنل مدیریت</span>
            <button type="button" className="admin-mobile-exit" onClick={onExit}>فضای شخصی</button>
          </div>
        </header>

        {page === "overview" && (
          <section className="admin-page">
            <div className="admin-welcome">
              <div><span className="admin-eyebrow">مرکز کنترل DigiHub</span><h2>نمای کلی سامانه</h2><p>خلاصه‌ای از وضعیت کاربران، محتوای آموزشی و فعالیت‌های مدیریتی.</p></div>
              <button type="button" onClick={() => window.location.reload()}>↻ تازه‌سازی صفحه</button>
            </div>

            <div className="admin-section-heading"><div><h2>آمار سامانه</h2><p>مقادیر از پایگاه داده خوانده می‌شوند؛ مقدار ناموجود به‌صورت خط تیره نمایش داده می‌شود.</p></div>{loadingStats && <span className="admin-loading">در حال دریافت…</span>}</div>
            <div className="admin-stat-grid">
              <article className="admin-stat-card"><span className="admin-stat-icon blue">♙</span><div><small>کل کاربران</small><strong>{formatCount(stats.users)}</strong><span>پروفایل‌های ثبت‌شده</span></div></article>
              <article className="admin-stat-card"><span className="admin-stat-icon amber">◷</span><div><small>محتوای در انتظار بررسی</small><strong>{formatCount(totalPending)}</strong><span>مجموع سه صف بررسی</span></div></article>
              <article className="admin-stat-card"><span className="admin-stat-icon violet">▤</span><div><small>درخواست‌های پشتیبانی</small><strong>{formatCount(stats.supportTickets)}</strong><span>کل درخواست‌های ثبت‌شده</span></div></article>
              <article className="admin-stat-card"><span className="admin-stat-icon teal">▣</span><div><small>آزمون‌ها</small><strong>{formatCount(stats.exams)}</strong><span>آزمون‌های ثبت‌شده</span></div></article>
              <article className="admin-stat-card"><span className="admin-stat-icon blue">▧</span><div><small>ارسال‌های معلمان</small><strong>{formatCount(stats.pendingSubmissions)}</strong><span>در انتظار بررسی</span></div></article>
              <article className="admin-stat-card"><span className="admin-stat-icon amber">?</span><div><small>سؤال‌های در انتظار</small><strong>{formatCount(stats.pendingQuestions)}</strong><span>صف تأیید سؤال</span></div></article>
              <article className="admin-stat-card"><span className="admin-stat-icon violet">▤</span><div><small>منابع کتابخانه</small><strong>{formatCount(stats.pendingResources)}</strong><span>در انتظار انتشار</span></div></article>
              <article className="admin-stat-card"><span className="admin-stat-icon teal">◉</span><div><small>رویدادهای حسابرسی</small><strong>{formatCount(stats.auditEvents)}</strong><span>ثبت‌شده در سامانه</span></div></article>
            </div>
            {statsMessage && <p className="admin-inline-note" role="status">{statsMessage}</p>}

            <div className="admin-section-heading"><div><h2>دسترسی سریع</h2><p>بخش‌های اصلی مدیریت از اینجا در دسترس‌اند.</p></div></div>
            <div className="admin-shortcuts">
              {navigation.filter((item) => item.id !== "overview").map((item) => (
                <button type="button" key={item.id} onClick={() => setPage(item.id)}>
                  <span>{item.icon}</span><div><strong>{item.title}</strong><small>{item.description}</small></div><b>←</b>
                </button>
              ))}
            </div>
          </section>
        )}

        {page === "review" && <section className="admin-page admin-module-page"><AdminReviewPanel /></section>}
        {page === "users" && <section className="admin-page admin-module-page"><AdminUsersPanel /></section>}
        {page === "support" && <section className="admin-page admin-module-page"><AdminSupportPanel /></section>}
        {page === "audit" && <section className="admin-page admin-module-page"><AdminAuditPanel /></section>}
      </main>
    </div>
  );
}
