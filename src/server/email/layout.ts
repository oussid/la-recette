import "server-only";
import type { I18n } from "@/i18n/translator";
import { RESTAURANT } from "@/lib/restaurant";

/** What an email says; `renderEmail` lays it out in the brand's colours, as HTML and plain text. */
export type EmailContent = {
  subject: string;
  heading: string;
  paragraphs: string[];
  action: { label: string; url: string };
  /** Small print under the button (why you got it, what to do if it wasn't you). */
  footnotes: string[];
};

const COLORS = { brand: "#ffc72c", ink: "#111111", muted: "#6b6b6b", canvas: "#f5f5f4", border: "#e7e5e4" };
const FONT = "-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const escape = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const p = (text: string, style: string) => `<p style="margin:0 0 16px;${style}">${escape(text)}</p>`;

export function renderEmail(content: EmailContent, { locale, dir }: Pick<I18n, "locale" | "dir">) {
  const { heading, paragraphs, action, footnotes } = content;
  const align = dir === "rtl" ? "right" : "left";
  const url = escape(action.url);

  const html = `<!doctype html>
<html lang="${locale}" dir="${dir}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escape(content.subject)}</title></head>
<body style="margin:0;padding:0;background:${COLORS.canvas};font-family:${FONT};color:${COLORS.ink}">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORS.canvas};padding:32px 16px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;text-align:${align}">
        <tr><td style="padding:0 8px 20px">
          <span style="display:inline-block;background:${COLORS.brand};color:${COLORS.ink};font-weight:800;font-size:15px;padding:8px 14px;border-radius:999px">${escape(RESTAURANT.name)}</span>
        </td></tr>
        <tr><td style="background:#ffffff;border:1px solid ${COLORS.border};border-radius:20px;padding:32px 28px">
          <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;font-weight:800">${escape(heading)}</h1>
          ${paragraphs.map((text) => p(text, "font-size:16px;line-height:1.55")).join("\n          ")}
          <table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0"><tr><td style="background:${COLORS.brand};border-radius:999px">
            <a href="${url}" style="display:inline-block;padding:14px 28px;color:${COLORS.ink};font-weight:700;font-size:16px;text-decoration:none">${escape(action.label)}</a>
          </td></tr></table>
          ${footnotes.map((text) => p(text, `font-size:13px;line-height:1.5;color:${COLORS.muted}`)).join("\n          ")}
          <p style="margin:0;font-size:12px;line-height:1.5;color:${COLORS.muted};word-break:break-all"><a href="${url}" style="color:${COLORS.muted}">${url}</a></p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const text = [heading, ...paragraphs, `${action.label}: ${action.url}`, ...footnotes, `— ${RESTAURANT.name}`].join("\n\n");

  return { subject: content.subject, html, text };
}
