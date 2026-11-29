import { useEffect, useMemo, useState, type FormEvent } from "react";

type PersonalQuestion = {
  id: string; subject: string; grade: string; chapter: string; difficulty: number;
  stem: string; options: string[]; correctIndex: number; explanation: string; createdAt: string;
};
const KEY = "digihub.personal-question-bank.v1";
function readQuestions(): PersonalQuestion[] {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]") as PersonalQuestion[]; }
  catch { return []; }
}

export default function QuestionBank() {
  const [questions, setQuestions] = useState<PersonalQuestion[]>(readQuestions);
  const [subject, setSubject] = useState("");
  const [grade, setGrade] = useState("9");
  const [chapter, setChapter] = useState("");
  const [difficulty, setDifficulty] = useState(3);
  const [stem, setStem] = useState("");
  const [options, setOptions] = useState(["", "", "", ""]);
  const [correctIndex, setCorrectIndex] = useState(0);
  const [explanation, setExplanation] = useState("");
  const [search, setSearch] = useState("");
  const [revealed, setRevealed] = useState<string[]>([]);

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(questions)); }, [questions]);
  const visible = useMemo(() => questions.filter((q) =>
    [q.subject, q.chapter, q.stem, ...q.options].join(" ").toLocaleLowerCase().includes(search.toLocaleLowerCase())
  ), [questions, search]);

  function addQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!subject.trim() || !stem.trim() || options.some((option) => !option.trim())) return;
    setQuestions((items) => [{
      id: crypto.randomUUID(), subject: subject.trim(), grade, chapter: chapter.trim(), difficulty,
      stem: stem.trim(), options: options.map((option) => option.trim()), correctIndex,
      explanation: explanation.trim(), createdAt: new Date().toISOString(),
    }, ...items]);
    setChapter(""); setStem(""); setOptions(["", "", "", ""]); setExplanation("");
  }

  function updateOption(index: number, value: string) {
    setOptions((items) => items.map((option, i) => i === index ? value : option));
  }

  return <section id="questions" className="question-bank-card">
    <div className="planner-heading"><div><h2>بانک سؤال شخصی</h2><p>سؤال‌های تمرینی خودت را با پاسخ و توضیح ثبت و مرور کن.</p></div><span className="progress">{questions.length} سؤال</span></div>
    <form className="question-form" onSubmit={addQuestion}>
      <div className="question-fields">
        <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="درس" aria-label="درس" required />
        <select value={grade} onChange={(e) => setGrade(e.target.value)} aria-label="پایه">{Array.from({ length: 12 }, (_, i) => String(i + 1)).map((n) => <option key={n} value={n}>پایه {n}</option>)}</select>
        <input value={chapter} onChange={(e) => setChapter(e.target.value)} placeholder="فصل یا مبحث" aria-label="فصل" />
        <select value={difficulty} onChange={(e) => setDifficulty(Number(e.target.value))} aria-label="درجه سختی"><option value={1}>آسان</option><option value={2}>نسبتاً آسان</option><option value={3}>متوسط</option><option value={4}>سخت</option><option value={5}>چالشی</option></select>
      </div>
      <textarea value={stem} onChange={(e) => setStem(e.target.value)} placeholder="متن سؤال..." aria-label="متن سؤال" rows={3} required />
      {options.map((option, index) => <div className="option-entry" key={index}>
        <label><input type="radio" name="correct-option" checked={correctIndex === index} onChange={() => setCorrectIndex(index)} aria-label={"گزینه " + (index + 1) + " پاسخ صحیح است"} /> گزینه {index + 1}</label>
        <input value={option} onChange={(e) => updateOption(index, e.target.value)} placeholder={"متن گزینه " + (index + 1)} required />
      </div>)}
      <textarea value={explanation} onChange={(e) => setExplanation(e.target.value)} placeholder="توضیح پاسخ (اختیاری)" aria-label="توضیح پاسخ" rows={2} />
      <button type="submit">ذخیره سؤال</button>
    </form>
    <input className="question-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="جست‌وجوی سؤال، درس یا فصل" aria-label="جست‌وجو در بانک سؤال" />
    <div className="question-list">{visible.length === 0 ? <p className="empty">سؤالی ثبت نشده یا نتیجه‌ای پیدا نشد.</p> : visible.map((q) => {
      const isRevealed = revealed.includes(q.id);
      return <article className="question-item" key={q.id}>
        <div className="question-meta"><strong>{q.subject} · پایه {q.grade}</strong><span>{q.chapter || "بدون فصل"} · سختی {q.difficulty}/5</span></div>
        <p className="question-stem">{q.stem}</p>
        <ol>{q.options.map((option, index) => <li key={index}>{option}</li>)}</ol>
        <div className="question-actions">
          <button type="button" onClick={() => setRevealed((items) => isRevealed ? items.filter((id) => id !== q.id) : [...items, q.id])}>{isRevealed ? "پنهان‌کردن پاسخ" : "نمایش پاسخ"}</button>
          <button type="button" className="delete" onClick={() => setQuestions((items) => items.filter((item) => item.id !== q.id))}>حذف</button>
        </div>
        {isRevealed && <div className="answer-panel"><strong>پاسخ صحیح: گزینه {q.correctIndex + 1}</strong>{q.explanation && <p>{q.explanation}</p>}</div>}
      </article>;
    })}</div>
    <p className="study-tools-footnote">این بانک سؤال شخصی و محلی است؛ برای آزمون‌های رسمی، پاسخ‌نامه باید فقط از مسیر امن سمت سرور ارائه شود.</p>
  </section>;
}
