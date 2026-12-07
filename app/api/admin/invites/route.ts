import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import nodemailer from "nodemailer";
import crypto from "crypto";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 465,
  secure: true,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Hilfsfunktion: Prüft JWT-Token & Admin-Status
async function verifyAdmin(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const token = authHeader?.replace("Bearer ", "");

  if (!token) return null;

  const {
    data: { user },
    error,
  } = await supabaseAdmin.auth.getUser(token);

  if (error || !user) return null;

  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .single();

  if (!profile?.is_admin) return null;

  return user;
}

// Hilfsfunktion: Generiert Code im Format AERO-XXXX-XXXX
function generateInviteCode() {
  const part1 = crypto.randomBytes(2).toString("hex").toUpperCase();
  const part2 = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `AERO-${part1}-${part2}`;
}

// GET: Alle Einladungscodes laden
export async function GET(req: NextRequest) {
  const admin = await verifyAdmin(req);
  if (!admin) {
    return NextResponse.json({ error: "Nicht autorisiert." }, { status: 403 });
  }

  const { data, error } = await supabaseAdmin
    .from("invite_codes")
    .select("id, code, email, used_by, used_at, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: "Fehler beim Laden der Codes." }, { status: 500 });
  }

  return NextResponse.json({ invites: data || [] });
}

// POST: Neuen Code generieren & optional per E-Mail senden
export async function POST(req: NextRequest) {
  const admin = await verifyAdmin(req);
  if (!admin) {
    return NextResponse.json({ error: "Nicht autorisiert." }, { status: 403 });
  }

  try {
    const { email, sendEmail } = await req.json();
    const cleanEmail = email?.trim().toLowerCase() || null;
    const code = generateInviteCode();

    const { data, error } = await supabaseAdmin
      .from("invite_codes")
      .insert({
        code,
        email: cleanEmail,
        created_by: admin.id,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: "Code konnte nicht gespeichert werden." }, { status: 500 });
    }

    let emailSent = false;

    if (cleanEmail && sendEmail) {
      const inviteUrl = `https://play.aerodart.de/login?code=${encodeURIComponent(code)}`;

      await transporter.sendMail({
        from: process.env.SMTP_FROM || '"AeroDart" <no-reply@aerodart.de>',
        to: cleanEmail,
        subject: "Deine Einladung zur AeroDart Closed Beta 🎯",
        text: `Willkommen bei AeroDart!\n\nDein persönlicher Einladungscode lautet: ${code}\n\nKlicke auf diesen Link, um dein Testspieler-Konto einzurichten:\n${inviteUrl}\n\nBis gleich am Board,\ndein AeroDart-Team`,
        html: `
          <div style="background-color:#030408;color:#f1f5f9;font-family:Arial,sans-serif;padding:32px;border-radius:16px;max-width:520px;margin:0 auto;border:1px solid #1e293b;">
            <h2 style="color:#22d3ee;margin-top:0;letter-spacing:1px;">AERODART CLOSED BETA</h2>
            <p style="font-size:14px;line-height:1.6;color:#cbd5e1;">
              Du wurdest als Testspieler für <strong>play.aerodart.de</strong> eingeladen!
            </p>
            <div style="background-color:#0f172a;border:1px solid #22d3ee55;border-radius:12px;padding:16px;text-align:center;margin:24px 0;">
              <div style="font-size:11px;text-transform:uppercase;color:#94a3b8;letter-spacing:2px;margin-bottom:6px;">Dein Einladungscode</div>
              <div style="font-size:22px;font-weight:bold;color:#22d3ee;letter-spacing:3px;font-family:monospace;">${code}</div>
            </div>
            <div style="text-align:center;margin:28px 0;">
              <a href="${inviteUrl}" style="display:inline-block;background-color:#22d3ee;color:#020617;font-weight:bold;text-decoration:none;padding:14px 28px;border-radius:12px;font-size:14px;">
                Jetzt als Testspieler registrieren
              </a>
            </div>
            <p style="font-size:12px;color:#64748b;text-align:center;margin-bottom:0;">
              Falls der Button nicht funktioniert, kopiere diesen Link in deinen Browser:<br/>
              <a href="${inviteUrl}" style="color:#38bdf8;">${inviteUrl}</a>
            </p>
          </div>
        `,
      });

      emailSent = true;
    }

    return NextResponse.json({ invite: data, emailSent });
  } catch (err) {
    console.error("Admin Invite POST Fehler:", err);
    return NextResponse.json(
      { error: "Fehler beim Erstellen oder Versenden der Einladung." },
      { status: 500 }
    );
  }
}

// DELETE: Ungenutzten Code widerrufen/löschen
export async function DELETE(req: NextRequest) {
  const admin = await verifyAdmin(req);
  if (!admin) {
    return NextResponse.json({ error: "Nicht autorisiert." }, { status: 403 });
  }

  const { id } = await req.json();
  if (!id) {
    return NextResponse.json({ error: "ID fehlt." }, { status: 400 });
  }

  const { error } = await supabaseAdmin
    .from("invite_codes")
    .delete()
    .eq("id", id)
    .is("used_by", null);

  if (error) {
    return NextResponse.json({ error: "Code konnte nicht gelöscht werden." }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}