import { csvCell } from "./csv";

/** Saves rows as a CSV file; every cell is quoted and made safe for a spreadsheet. */
export const downloadCsv = (name: string, header: string[], rows: unknown[][]) => {
  const text = [header.join(","), ...rows.map((r) => r.map(csvCell).join(","))].join("\n");
  // The mark tells Excel the file is UTF-8, so Persian and Arabic names read correctly.
  const url = URL.createObjectURL(new Blob(["\ufeff" + text], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name}-${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};
