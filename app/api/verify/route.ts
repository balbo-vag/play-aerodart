import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { licenseKey } = await request.json();

    if (!licenseKey) {
      return NextResponse.json({ success: false, message: "Kein Schlüssel angegeben." }, { status: 400 });
    }

    const apiKey = process.env.LICENSESEAT_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { success: false, message: "API-Key fehlt in den Server-Einstellungen (ENV)." },
        { status: 500 }
      );
    }

    // Direktes Verify bei LicenseSeat
    const response = await fetch("https://api.licenseseat.com/v1/licenses/verify", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        key: licenseKey,
      }),
    });

    const data = await response.json();

    if (response.ok && (data.valid || data.status === "active")) {
      return NextResponse.json({ success: true, data });
    } else {
      return NextResponse.json(
        { success: false, message: data.message || "Ungültiger oder abgelaufener Lizenzschlüssel." },
        { status: 401 }
      );
    }
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Verbindungsfehler zum LicenseSeat Server." },
      { status: 500 }
    );
  }
}
