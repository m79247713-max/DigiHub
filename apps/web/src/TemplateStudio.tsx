import { useState } from "react";
import pptxgen from "pptxgenjs";
import { DIGIHUB_LOGO_DATA } from "./digihubLogo";

type ThemeMode = "light" | "dark";
const palettes = {
  light: { page: "F3F7FF", panel: "FFFFFF", ink: "14213D", muted: "60708D", accent: "2563EB", accent2: "06B6D4", border: "D8E4F5", soft: "EAF2FF" },
  dark: { page: "080F24", panel: "111D38", ink: "F3F7FF", muted: "A9B9D6", accent: "38BDF8", accent2: "8B5CF6", border: "29446C", soft: "17294B" },
};

export default function TemplateStudio() {
  const [mode, setMode] = useState<ThemeMode>("light");
  const [kind, setKind] = useState("جزوه");
  const [title, setTitle] = useState("عنوان اصلی محتوا");
  const [grade, setGrade] = useState("");
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [author, setAuthor] = useState("");
  const [content, setContent] = useState("");
  const [message, setMessage] = useState("");
  const p = palettes[mode];

  async function exportPowerPoint() {
    try {
      const pptx = new pptxgen();
      pptx.layout = "LAYOUT_WIDE";
      pptx.author = "DigiHub";
      pptx.subject = "قالب منابع آموزشی";
      pptx.title = title || "قالب آموزشی DigiHub";
      pptx.company = "DigiHub";
      pptx.lang = "fa-IR";
      pptx.theme = { headFontFace: "Arial", bodyFontFace: "Arial", lang: "fa-IR" };
      const addFrame = (slide: pptxgen.Slide, pageNo: number) => {
        slide.background = { color: p.page };
        slide.addShape(pptx.ShapeType.roundRect, { x: 0.18, y: 0.16, w: 12.97, h: 7.18, rectRadius: 0.16, fill: { color: p.page }, line: { color: p.border, width: 1.4 } });
        slide.addShape(pptx.ShapeType.roundRect, { x: 0.48, y: 0.34, w: 12.36, h: 0.92, rectRadius: 0.12, fill: { color: p.panel }, line: { color: p.border, width: 0.8 }, shadow: { type: "outer", color: "000000", opacity: 0.12, blur: 2, angle: 45, distance: 1 } });
        slide.addImage({ data: DIGIHUB_LOGO_DATA, x: 0.68, y: 0.45, w: 0.68, h: 0.68 });
        slide.addText("مرکز منابع آموزشی", { x: 8.1, y: 0.48, w: 4.35, h: 0.38, fontFace: "Arial", fontSize: 20, bold: true, color: p.ink, align: "right", margin: 0, rtlMode: true, breakLine: false });
        slide.addText("DIGIHUB  |  LEARNING RESOURCES", { x: 8.1, y: 0.88, w: 4.35, h: 0.2, fontFace: "Arial", fontSize: 9, bold: true, color: p.muted, align: "right", margin: 0 });
        slide.addShape(pptx.ShapeType.roundRect, { x: 0.9, y: 1.55, w: 11.55, h: 5.25, rectRadius: 0.2, fill: { color: p.panel }, line: { color: p.border, width: 1.1 } });
        slide.addShape(pptx.ShapeType.line, { x: 1.2, y: 6.95, w: 10.9, h: 0, line: { color: p.accent, transparency: 35, width: 1.2 } });
        slide.addText("DigiHub  •  قابل ویرایش و تکثیر", { x: 0.85, y: 7.02, w: 5.2, h: 0.18, fontFace: "Arial", fontSize: 8, color: p.muted, margin: 0 });
        slide.addText("PAGE  /  " + pageNo, { x: 10.9, y: 7.02, w: 1.35, h: 0.18, fontFace: "Arial", fontSize: 8, color: p.muted, align: "right", margin: 0 });
      };
      const cover = pptx.addSlide();
      addFrame(cover, 1);
      cover.addText("عنوان درس / مجموعه", { x: 2.2, y: 2.0, w: 9.7, h: 0.35, fontFace: "Arial", fontSize: 16, bold: true, color: p.muted, align: "right", margin: 0, rtlMode: true });
      cover.addText(title || "عنوان اصلی محتوا", { x: 2.0, y: 2.52, w: 9.9, h: 0.78, fontFace: "Arial", fontSize: 29, bold: true, color: p.ink, align: "right", valign: "mid", margin: 0, rtlMode: true });
      cover.addText("پایه تحصیلی: " + (grade || "____________") + "      درس: " + (subject || "____________"), { x: 2.0, y: 3.75, w: 9.9, h: 0.35, fontFace: "Arial", fontSize: 13, color: p.ink, align: "right", margin: 0, rtlMode: true });
      cover.addText("مبحث: " + (topic || "________________") + "      تهیه‌کننده: " + (author || "________________"), { x: 2.0, y: 4.28, w: 9.9, h: 0.35, fontFace: "Arial", fontSize: 13, color: p.ink, align: "right", margin: 0, rtlMode: true });
      cover.addShape(pptx.ShapeType.roundRect, { x: 2.0, y: 5.35, w: 9.9, h: 0.62, rectRadius: 0.1, fill: { color: p.soft }, line: { color: p.border, width: 0.6 } });
      cover.addText(kind + "  •  بانک تست  •  آزمون  •  درس‌نامه", { x: 2.2, y: 5.52, w: 9.5, h: 0.24, fontFace: "Arial", fontSize: 12, color: p.muted, align: "right", margin: 0, rtlMode: true });
      const body = pptx.addSlide();
      addFrame(body, 2);
      body.addText(topic || "عنوان بخش / مبحث", { x: 2.0, y: 1.86, w: 9.9, h: 0.42, fontFace: "Arial", fontSize: 19, bold: true, color: p.accent, align: "right", margin: 0, rtlMode: true });
      body.addText(content || "متن درس‌نامه، پرسش‌ها، نکته‌ها و توضیحات خود را در این قسمت وارد کنید.", { x: 1.55, y: 2.48, w: 10.55, h: 3.95, fontFace: "Arial", fontSize: 15, color: p.ink, align: "right", valign: "top", margin: 0.16, breakLine: false, rtlMode: true, paraSpaceAfterPt: 8 });
      const safeName = (title || "DigiHub").replace(/[\\/:*?"<>|]/g, "-").slice(0, 50);
      await pptx.writeFile({ fileName: "DigiHub-" + (mode === "light" ? "Light" : "Dark") + "-" + safeName + ".pptx" });
      setMessage("فایل PowerPoint ساخته شد.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "ساخت فایل PowerPoint ناموفق بود.");
    }
  }

  return <section id="templates" className="template-studio" data-theme={mode}>
    <div className="planner-heading">
      <div><h2>قالب‌ساز آموزشی DigiHub</h2><p>یک ساختار ثابت برای جزوه، بانک تست، آزمون و درس‌نامه؛ فقط رنگ پوسته تغییر می‌کند.</p></div>
      <span className="progress">PDF و PowerPoint</span>
    </div>
    <div className="template-toolbar">
      <div className="template-theme-switch" role="group" aria-label="پوسته قالب">
        <button type="button" className={mode === "light" ? "active" : ""} onClick={() => setMode("light")}>روشن</button>
        <button type="button" className={mode === "dark" ? "active" : ""} onClick={() => setMode("dark")}>تیره</button>
      </div>
      <label>نوع محتوا<select value={kind} onChange={(e) => setKind(e.target.value)}><option>جزوه</option><option>بانک تست</option><option>آزمون</option><option>درس‌نامه</option></select></label>
    </div>
    <div className="template-fields">
      <label>عنوان اصلی<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان مجموعه یا محتوا" /></label>
      <label>پایه تحصیلی<input value={grade} onChange={(e) => setGrade(e.target.value)} placeholder="مثلاً نهم" /></label>
      <label>درس<input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="مثلاً علوم" /></label>
      <label>مبحث<input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="نام فصل یا مبحث" /></label>
      <label>تهیه‌کننده<input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="نام تهیه‌کننده (اختیاری)" /></label>
    </div>
    <label className="template-content-label">محتوای صفحه داخلی<textarea rows={5} value={content} onChange={(e) => setContent(e.target.value)} placeholder="متن جزوه، سؤال‌ها یا توضیحات را اینجا وارد کن..." /></label>
    <div className="template-actions">
      <button type="button" onClick={() => window.print()}>چاپ / ذخیره PDF</button>
      <button type="button" onClick={() => void exportPowerPoint()}>دریافت PowerPoint قابل ویرایش</button>
    </div>
    {message && <p className="account-message" role="status">{message}</p>}
    <div id="template-print-area" className="template-preview">
      <article className="template-page template-cover">
        <header><img src={DIGIHUB_LOGO_DATA} alt="نشان DigiHub" /><div><strong>مرکز منابع آموزشی</strong><small>DIGIHUB | LEARNING RESOURCES</small></div></header>
        <main><p className="template-kicker">عنوان درس / مجموعه</p><h3>{title || "عنوان اصلی محتوا"}</h3><div className="template-meta"><span>پایه تحصیلی: {grade || "____________"}</span><span>درس: {subject || "____________"}</span><span>مبحث: {topic || "____________"}</span><span>تهیه‌کننده: {author || "________________"}</span></div><p className="template-kind">{kind}  •  بانک تست  •  آزمون  •  درس‌نامه</p></main>
        <footer><span>DigiHub • قابل ویرایش و تکثیر</span><span>PAGE / 01</span></footer>
      </article>
      <article className="template-page template-content-page">
        <header><img src={DIGIHUB_LOGO_DATA} alt="نشان DigiHub" /><div><strong>مرکز منابع آموزشی</strong><small>DIGIHUB | LEARNING RESOURCES</small></div></header>
        <main><h3>{topic || "عنوان بخش / مبحث"}</h3><div className="template-writing-area">{content || "متن درس‌نامه، پرسش‌ها، نکته‌ها و توضیحات خود را در این قسمت وارد کنید."}</div></main>
        <footer><span>DigiHub • قابل ویرایش و تکثیر</span><span>PAGE / 02</span></footer>
      </article>
    </div>
    <p className="study-tools-footnote">برای PDF، گزینهٔ «ذخیره به‌صورت PDF» را در پنجرهٔ چاپ مرورگر انتخاب کن. خروجی PowerPoint شامل جلد و صفحهٔ داخلی قابل ویرایش است.</p>
  </section>;
}
