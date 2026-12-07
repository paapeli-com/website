import { useState } from "react";
import { createRoot } from "react-dom/client";
import logo from "@paapeli/brand/logo.svg";
import { examples, searchSamples, type LookupKey, type Summary } from "./sampleRecords";
import "./style.css";

const number = new Intl.NumberFormat("fa-IR");
const toman = (irr: number) => `${number.format(irr / 10)} تومان`;

function PaymentDetail({ record }: { record: Summary }) {
  const [revealed, setRevealed] = useState(false);
  const { contact, balanceIRR, attempts } = record;
  const { member, phone } = contact;
  return (
    <section aria-label="پرونده فضای کاری">
      <h2>{member.workspaceName}</h2>
      <p>{member.displayName} — <bdi>{member.workspaceId}</bdi></p>
      {phone && <p>تلفن: <bdi>{revealed ? phone : `•••• ${phone.slice(-4)}`}</bdi>{" "}
        <button type="button" aria-pressed={revealed} onClick={() => setRevealed(!revealed)}>
          {revealed ? "پنهان کردن" : "نمایش شماره"}
        </button>
      </p>}
      <p>موجودی کیف پول: <strong>{balanceIRR === null ? "در انتظار ایجاد کیف پول" : toman(balanceIRR)}</strong></p>
      <h3>پرداخت‌های اخیر</h3>
      {attempts.length === 0 ? <p>پرداختی برای این فضای کاری ثبت نشده است.</p> :
        <div className="scroll"><table>
          <thead><tr><th>شناسه پرداخت</th><th>شارژ درخواستی</th><th>مبلغ تأییدشده بانک</th><th>واریز به کیف پول</th></tr></thead>
          <tbody>{attempts.map(attempt => <tr key={attempt.paymentId}>
            <td><bdi>{attempt.paymentId}</bdi></td>
            <td>{toman(attempt.requestedCreditIRR)}</td>
            <td>{attempt.verifiedChargeIRR === undefined ? "نامشخص" : toman(attempt.verifiedChargeIRR)}</td>
            <td>{attempt.posting
              ? <>{toman(attempt.posting.creditedIRR)}<small>شناسه ثبت: <bdi>{attempt.posting.postingId}</bdi></small></>
              : "واریزی ثبت نشده است"}</td>
          </tr>)}</tbody>
        </table></div>}
    </section>
  );
}

function App() {
  const [key, setKey] = useState<LookupKey>("email");
  const [query, setQuery] = useState<string>(examples.email);
  const [results, setResults] = useState<Summary[] | null>(null);
  const [selected, setSelected] = useState<Summary | null>(null);

  function resetResults() {
    setResults(null);
    setSelected(null);
  }

  return <>
    <header><img src={logo} alt="پاپلی" /><span>پنل کارکنان</span></header>
    <main>
      <h1>پیگیری پرداخت فضای کاری</h1>
      <p>پیش‌نمایش با داده‌های نمونه؛ به اطلاعات مشتریان متصل نیست.</p>
      <form onSubmit={event => {
        event.preventDefault();
        setSelected(null);
        setResults(searchSamples(key, query.trim()));
      }}>
        <label>جستجو بر اساس<select value={key} onChange={event => {
          const next = event.target.value as LookupKey;
          setKey(next);
          setQuery(examples[next]);
          resetResults();
        }}>
          <option value="email">ایمیل</option><option value="phone">شماره تلفن</option><option value="workspaceId">شناسه فضای کاری</option>
        </select></label>
        <label>مقدار دقیق<input required dir="ltr" value={query} onChange={event => {
          setQuery(event.target.value);
          resetResults();
        }} /></label>
        <button type="submit">جستجو</button>
      </form>
      {results !== null && <section>
        <h2>فضاهای کاری</h2>
        {results.length === 0 ? <p role="status">فضای کاری منطبقی پیدا نشد.</p> :
          <ul>{results.map(record => <li key={record.contact.member.workspaceId}>
            <button type="button" aria-pressed={selected === record} onClick={() => setSelected(record)}>
              {record.contact.member.workspaceName}
            </button>
            <span>{record.contact.member.displayName}</span><bdi>{record.contact.member.workspaceId}</bdi>
          </li>)}</ul>}
      </section>}
      {selected && <PaymentDetail key={selected.contact.member.workspaceId} record={selected} />}
    </main>
  </>;
}

createRoot(document.getElementById("root")!).render(<App />);
