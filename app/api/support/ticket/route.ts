import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { name, email, category, subject, message } = await request.json();

    if (!subject || !message) {
      return NextResponse.json(
        { success: false, message: "Betreff und Nachricht sind erforderlich." },
        { status: 400 }
      );
    }

    // Hier kannst du deinen E-Mail-Dienst (z.B. Resend, Nodemailer, SendGrid) einbinden:
    // await sendEmail({ to: "support@aerodart.de", subject: `[Ticket: ${category}] ${subject}`, text: message, replyTo: email });

    console.log(`Support-Ticket erhalten von ${name} (${email}) - Kategorie: ${category} - Betreff: ${subject}`);

    return NextResponse.json({ success: true, message: "Ticket erfolgreich übermittelt." });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Fehler beim Verarbeiten des Tickets." },
      { status: 500 }
    );
  }
}
