import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 465,
  secure: true, // Port 465 nutzt direkt SSL/TLS
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function POST(request: Request) {
  try {
    const { name, email, category, subject, message } = await request.json();

    if (!subject || !message) {
      return NextResponse.json(
        { success: false, message: "Betreff und Nachricht sind erforderlich." },
        { status: 400 }
      );
    }

    await transporter.sendMail({
      from: process.env.SMTP_FROM || '"AeroDart" <no-reply@aerodart.de>',
      to: process.env.SUPPORT_EMAIL || "support@aerodart.de",
      replyTo: email || undefined,
      subject: `[Ticket: ${category || "Allgemein"}] ${subject}`,
      text: `Name: ${name || "Unbekannt"}\nE-Mail: ${email || "Keine angegeben"}\nKategorie: ${category || "Allgemein"}\n\nNachricht:\n${message}`,
    });

    return NextResponse.json({
      success: true,
      message: "Ticket erfolgreich übermittelt.",
    });
  } catch (error) {
    console.error("Fehler beim E-Mail-Versand:", error);
    return NextResponse.json(
      { success: false, message: "Fehler beim Verarbeiten des Tickets." },
      { status: 500 }
    );
  }
}