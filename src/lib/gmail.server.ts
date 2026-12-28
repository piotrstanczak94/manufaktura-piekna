import { connect as connectTLS } from "node:tls";
import nodemailer from "nodemailer";
import { z } from "zod";
import { brand, contact } from "@/content/siteContent";
import type { MailOutcome } from "./store.server";

type Message = { subject: string; text: string };
const recipient = z.email().max(120);
const smtpHost = "smtp.gmail.com";
const smtpPort = 465;

export function gmailSender(password: string, sender: string) {
  const transport = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: true,
    auth: { user: sender, pass: password },
    connectionTimeout: 8_000,
    greetingTimeout: 5_000,
    socketTimeout: 8_000,
    disableFileAccess: true,
    disableUrlAccess: true,
    // Let the Worker open a verified TLS socket directly instead of using
    // Nodemailer's separate Node DNS resolver.
    getSocket(_options, callback) {
      const socket = connectTLS({
        host: smtpHost,
        port: smtpPort,
        servername: smtpHost,
        rejectUnauthorized: true,
      });
      const timeout = setTimeout(
        () => socket.destroy(new Error("SMTP connection timeout")),
        5_000,
      );
      const onError = (error: Error) => {
        clearTimeout(timeout);
        callback(error, false);
      };
      socket.once("error", onError);
      socket.once("secureConnect", () => {
        clearTimeout(timeout);
        socket.removeListener("error", onError);
        callback(null, { connection: socket, secured: true });
      });
    },
  });

  return async (to: string, message: Message): Promise<MailOutcome> => {
    if (!recipient.safeParse(to).success) return "failed";
    try {
      const mail = {
        from: { name: brand.name, address: sender },
        replyTo: { name: "", address: contact.email },
        to: { name: "", address: to },
        ...message,
        signal: AbortSignal.timeout(20_000),
      };
      const result = await transport.sendMail(mail);
      if (result.accepted.length === 1) return "sent";
      console.warn({
        event: "gmail_smtp_delivery",
        outcome: "failed",
        stage: "acceptance",
        responseCode: null,
      });
      return "failed";
    } catch (error) {
      // Only a definitive rejection can be retried without reviewing Gmail.
      const details = typeof error === "object" && error !== null ? error : {};
      const code = "responseCode" in details ? details.responseCode : null;
      const responseCode =
        typeof code === "number" && code >= 400 && code < 600 ? code : null;
      const command =
        "command" in details && typeof details.command === "string"
          ? details.command
          : "";
      const stage = command.startsWith("AUTH")
        ? "AUTH"
        : command === "MAIL FROM" || command === "RCPT TO" || command === "DATA"
          ? command
          : "other";
      const outcome = responseCode === null ? "unknown" : "failed";
      console.warn({
        event: "gmail_smtp_delivery",
        outcome,
        stage,
        responseCode,
      });
      return outcome;
    }
  };
}
