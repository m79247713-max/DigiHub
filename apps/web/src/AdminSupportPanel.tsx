import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "./supabaseClient";

type AdminTicket = { id: string; owner_id: string; subject: string; status: string; initial_message: string; created_at: string };
type TicketReply = { id: string; author_id: string; message: string; is_staff_reply: boolean; created_at: string };

export default function AdminSupportPanel() {
  const [userId, setUserId] = useState<string | null>(null);
  const [allowed, setAllowed] = useState(false);
  const [tickets, setTickets] = useState<AdminTicket[]>([]);
  const [selected, setSelected] = useState("");
  const [replies, setReplies] = useState<TicketReply[]>([]);
  const [draft, setDraft] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !userId) { setAllowed(false); setTickets([]); setSelected(""); return; }
    let cancelled = false;
    async function load() {
      const role = await supabase!.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle();
      if (cancelled) return;
      if (!role.data) { setAllowed(false); setTickets([]); return; }
      setAllowed(true);
      const { data, error } = await supabase!.from("support_tickets").select("id,owner_id,subject,status,initial_message,created_at").order("created_at", { ascending: false });
      if (cancelled) return;
      if (error) setMessage(error.message);
      else { setTickets(data ?? []); if (!selected && data?.[0]) setSelected(data[0].id); }
    }
    load();
    return () => { cancelled = true; };
  }, [userId]);

  useEffect(() => {
    if (!supabase || !selected || !allowed) { setReplies([]); return; }
    supabase.from("support_replies").select("id,author_id,message,is_staff_reply,created_at").eq("ticket_id", selected).order("created_at", { ascending: true })
      .then(({ data, error }) => { if (error) setMessage(error.message); else setReplies(data ?? []); });
  }, [selected, allowed, tickets]);

  const visibleTickets = tickets.filter((ticket) => statusFilter === "all" || ticket.status === statusFilter);

  async function updateTicketStatus(nextStatus: string) {
    if (!supabase || !selected) return;
    setBusy(true); setMessage("");
    const { error } = await supabase.from("support_tickets").update({ status: nextStatus }).eq("id", selected);
    if (error) setMessage("تغییر وضعیت انجام نشد: " + error.message);
    else { setTickets((items) => items.map((ticket) => ticket.id === selected ? { ...ticket, status: nextStatus } : ticket)); setMessage("وضعیت تیکت به‌روزرسانی شد."); }
    setBusy(false);
  }

  async function sendReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !userId || !selected || !draft.trim()) return;
    setBusy(true); setMessage("");
    const { error } = await supabase.from("support_replies").insert({
      ticket_id: selected, author_id: userId, message: draft.trim(), is_staff_reply: true,
    });
    if (error) setMessage(error.message);
    else {
      await supabase.from("support_tickets").update({ status: "waiting_user" }).eq("id", selected);
      setDraft(""); setMessage("پاسخ انسانی ثبت شد.");
      const { data } = await supabase.from("support_replies").select("id,author_id,message,is_staff_reply,created_at").eq("ticket_id", selected).order("created_at", { ascending: true });
      setReplies(data ?? []);
      setTickets((items) => items.map((ticket) => ticket.id === selected ? { ...ticket, status: "waiting_user" } : ticket));
    }
    setBusy(false);
  }

  return <section id="admin-support" className="admin-card">
    <div className="planner-heading"><div><h2>مدیریت درخواست‌های پشتیبانی</h2><p>پاسخ دستی به تیکت‌های کاربران؛ بدون پیام مستقیم خارج از تیکت</p></div></div>
    {!supabase ? <p className="empty">اتصال Supabase هنوز پیکربندی نشده است.</p> :
      !userId ? <p className="empty">برای دسترسی به صف پشتیبانی وارد حساب مدیر شو.</p> :
      !allowed ? <p className="empty">این حساب دسترسی مدیر ندارد.</p> :
      <>
      <label className="support-status-filter">فیلتر وضعیت تیکت
        <select value={statusFilter} onChange={(event) => {
          const next = event.target.value;
          setStatusFilter(next);
          const matches = tickets.filter((ticket) => next === "all" || ticket.status === next);
          if (!matches.some((ticket) => ticket.id === selected)) setSelected(matches[0]?.id ?? "");
        }}>
          <option value="all">همه وضعیت‌ها</option><option value="open">باز</option><option value="in_progress">در حال بررسی</option><option value="waiting_user">منتظر پاسخ کاربر</option><option value="resolved">حل‌شده</option><option value="closed">بسته‌شده</option>
        </select>
      </label>
      <div className="support-layout">
        <div className="support-ticket-list">{visibleTickets.map((ticket) =>
          <button type="button" className={selected === ticket.id ? "support-ticket selected" : "support-ticket"} key={ticket.id} onClick={() => setSelected(ticket.id)}>
            <strong>{ticket.subject}</strong><span>{ticket.status} · {new Date(ticket.created_at).toLocaleDateString("fa-IR")}</span>
          </button>
        )}{visibleTickets.length === 0 && <p className="empty">تیکتی با این وضعیت پیدا نشد.</p>}</div>
        <div className="support-thread">
          {tickets.find((ticket) => ticket.id === selected) ? <>
            <h3>{tickets.find((ticket) => ticket.id === selected)?.subject}</h3>
            <label className="support-status-filter">وضعیت تیکت<select value={tickets.find((ticket) => ticket.id === selected)?.status ?? "open"} disabled={busy} onChange={(e) => void updateTicketStatus(e.target.value)}><option value="open">باز</option><option value="in_progress">در حال بررسی</option><option value="waiting_user">منتظر پاسخ کاربر</option><option value="resolved">حل‌شده</option><option value="closed">بسته‌شده</option></select></label>
            <p>{tickets.find((ticket) => ticket.id === selected)?.initial_message}</p>
            {replies.map((reply) => <article className={reply.is_staff_reply ? "support-reply staff" : "support-reply"} key={reply.id}>
              <strong>{reply.is_staff_reply ? "پشتیبانی" : "کاربر"}</strong><p>{reply.message}</p><time>{new Date(reply.created_at).toLocaleString("fa-IR")}</time>
            </article>)}
            <form className="support-reply-form" onSubmit={sendReply}>
              <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} placeholder="پاسخ مدیر..." aria-label="پاسخ مدیر" />
              <button type="submit" disabled={busy || !draft.trim()}>ارسال پاسخ</button>
            </form>
          </> : <p className="empty">تیکت بازی وجود ندارد.</p>}
        </div>
      </div>
      </>
    }
    {message && <p className="account-message" role="status">{message}</p>}
  </section>;
}
