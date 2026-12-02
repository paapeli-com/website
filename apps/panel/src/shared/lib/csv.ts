/** One CSV cell, quoted. Text a spreadsheet would run as a formula (a device
 *  can be named "=HYPERLINK(...)") gets a leading apostrophe, so it opens as
 *  text. Plain numbers, negative ones included, are left as they are. */
export const csvCell = (value: unknown): string => {
  const text = String(value ?? "");
  const risky = /^[=+\-@\t\r]/.test(text) && !/^[+-]?\d+(\.\d+)?$/.test(text);
  return `"${(risky ? "'" + text : text).replace(/"/g, '""')}"`;
};
