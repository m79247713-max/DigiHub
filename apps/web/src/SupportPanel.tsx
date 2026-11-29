import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "./supabaseClient";

type Ticket = { id: string; subject: string; category: string; priority: string; status: string; initial_message: string; created_at: string };
type Reply = { id: string; author_id: string; message: string; is_staff_reply: boolean; created_at: string };

export default function SupportPanel() {
  const [userId, setUserId] = useState<string | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [replies, setReplies] = useState<Reply[]>([]);
  const [subject, setSubject] = useState("");
  const [initialMessage, setInitialMessage] = useState("");
  const [replyDraft, setReplyDraft] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  async function loadTickets() {
    if (!supabase || !userId) return;
    const { data, error } = await supabase.from("support_tickets").select("id,subject,category,priority,status,initial_message,created_at").order("created_at", { ascending: false });
    if (error) setMessage(error.message);
    else {
      setTickets(data ?? []);
      if (!selected && data?.[0]) setSelected(data[0].id);
    }
  }
  useEffect(() => {\n    if (!userId) { setTickets([]); setSelected(\"\"); setReplies([]); return; }\n    loadTickets();\n  }, [userId]);

  useEffect(() => {
    if (!supabase || !selected) { setReplies([]); return; }
    supabase.from("support_replies").select("id,author_id,message,is_staff_reply,created_at").eq("ticket_id", selected).order("created_at", { ascending: true })
      .then(({ data, error }) => { if (error) setMessage(error.message); else setReplies(data ?? []); });
  }, [selected, tickets]);

  async function createTicket(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !userId) return;
    setBusy(true); setMessage("");
    const { data, error } = await supabase.from("support_tickets").insert({
      owner_id: userId, subject: subject.trim(), initial_message: initialMessage.trim(),
    }).select("id,subject,category,priority,status,initial_message,created_at").single();
    if (error) setMessage(error.message);
    else { setTickets((items) => [data, ...items]); setSelected(data.id); setSubject(""); setInitialMessage(""); setMessage("درخواست پشتیبانی ثبت شد."); }
    setBusy(false);
  }

  async function sendReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !userId || !selected || !replyDraft.trim()) return;
    setBusy(true); setMessage("");
    const { data, error } = await supabase.from("support_replies").insert({
      ticket_id: selected, author_id: userId, message: replyDraft.trim(), is_staff_reply: false,
    }).select("id,author_id,message,is_staff_reply,created_at").single();
    if (error) setMessage(error.message);
    else { setReplies((items) => [...items, data]); setReplyDraft(""); }
    setBusy(false);
  }

  const activeTicket = tickets.find((ticket) => ticket.id === selected);
  return <section id="support" className="support-card">
    <div className="planner-heading"><div><h2>پشتیبانی</h2><p>ثبت درخواست و مشاهده پاسخ‌های پشتیبان انسانی</p></div><span className="progress">{tickets.length} درخواست</span></div>
    {!supabase ? <p className="empty">اتصال حساب برای استفاده از پشتیبانی نیاز است.</p> :
      !userId ? <p className="empty">برای ثبت درخواست پشتیبانی وارد حساب کاربری شو.</p> :
      <>
        <form className="support-form" onSubmit={createTicket}>
          <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="موضوع درخواست" aria-label="موضوع درخواست" required />
          <textarea value={initialMessage} onChange={(e) => setInitialMessage(e.target.value)} placeholder="شرح مشکل یا درخواست..." aria-label="شرح درخواست" rows={3} required />
          <button type="submit" disabled={busy || !subject.trim() || !initialMessage.trim()}>ثبت درخواست جدید</button>
        </form>
        <div className="support-layout">
          <div className="support-ticket-list">{tickets.map((ticket) =>
            <button type="button" key={ticket.id} className={selected === ticket.id ? "support-ticket selected" : "support-ticket"} onClick={() => setSelected(ticket.id)}>
              <strong>{ticket.subject}</strong><span>{ticket.status} · {new Date(ticket.created_at).toLocaleDateString("fa-IR")}</span>
            </button>
          )}</div>
          <div className="support-thread">
            {activeTicket ? <>
              <h3>{activeTicket.subject}</h3><p>{activeTicket.initial_message}</p>
              {replies.map((reply) => <article className={reply.is_staff_reply ? "support-reply staff" : "support-reply"} key={reply.id}>
                <strong>{reply.is_staff_reply ? "پشتیبانی DigiHub" : "شما"}</strong><p>{reply.message}</p><time>{new Date(reply.created_at).toLocaleString("fa-IR")}</time>
              </article>)}
              <form className="support-reply-form" onSubmit={sendReply}>
                <textarea value={replyDraft} onChange={(e) => setReplyDraft(e.target.value)} placeholder="پیام تکمیلی..." rows={2} aria-label="پیام تکمیلی" />
                <button type="submit" disabled={busy || !replyDraft.trim()}>ارسال پیام</button>
              </form>
            </> : <p className="empty">درخواستی برای نمایش وجود ندارد.</p>}
          </div>
        </div>
      </>
    }
    {message && <p className="account-message" role="status">{message}</p>}
  </section>;
}
