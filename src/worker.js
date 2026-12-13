import { EmailMessage } from "cloudflare:email";

const SENDER = "noreply@gracevillarino.com";
const RECIPIENT = "me@gracevillarino.com";

function buildRawEmail({ orgName, contactRole, email, websiteUrl, packageOption, message }) {
  const boundary = `----=_Part_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  const subject = `New Enquiry: ${packageOption || "General"} - ${orgName}`;
  const date = new Date().toUTCString();

  const textBody = [
    "New enquiry submitted from gracevillarino.com",
    "",
    `Organization: ${orgName}`,
    `Contact & Role: ${contactRole}`,
    `Email: ${email}`,
    websiteUrl ? `Website: ${websiteUrl}` : null,
    `Option Selected: ${packageOption}`,
    "",
    "Message / Notes:",
    message,
  ]
    .filter((line) => line !== null)
    .join("\r\n");

  return [
    `From: "Grace Villarino Website" <${SENDER}>`,
    `To: <${RECIPIENT}>`,
    `Reply-To: <${email}>`,
    `Subject: ${subject}`,
    `Date: ${date}`,
    `Message-ID: <${Date.now()}.${Math.random().toString(36).slice(2)}@gracevillarino.com>`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: 7bit",
    "",
    textBody,
    "",
    `--${boundary}--`,
  ].join("\r\n");
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/enquire" && request.method === "POST") {
      try {
        const data = await request.json();
        const orgName = String(data.orgName || "").trim();
        const contactRole = String(data.contactRole || "").trim();
        const email = String(data.email || "").trim();
        const websiteUrl = String(data.websiteUrl || "").trim();
        const packageOption = String(data.packageOption || "").trim();
        const message = String(data.message || "").trim();

        const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
        if (!orgName || !contactRole || !emailValid || !message) {
          return Response.json(
            { ok: false, error: "Please complete all required fields with a valid email address." },
            { status: 400 }
          );
        }

        const raw = buildRawEmail({
          orgName,
          contactRole,
          email,
          websiteUrl,
          packageOption,
          message,
        });

        const msg = new EmailMessage(SENDER, RECIPIENT, raw);
        await env.EMAIL.send(msg);

        return Response.json({ ok: true });
      } catch (err) {
        return Response.json(
          { ok: false, error: "Unable to send enquiry right now. Please try again later." },
          { status: 500 }
        );
      }
    }

    return env.ASSETS.fetch(request);
  },
};
