// app/api/verify/route.ts
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { licenseKey } = await request.json();

    if (!licenseKey) {
      return NextResponse.json({ success: false, message: "Kein Schlüssel angegeben." }, { status: 400 });
    }

    const apiKey = process.env.LICENSESEAT_API_KEY;
    const slug = process.env.LICENSESEAT_PRODUCT_SLUG || "aerodart";

    // API-Aufruf laut Dokus[span_4](start_span)[span_4](end_span)
    const response = await fetch(`https://api.licenseseat.com/v1/products/${slug}/licenses/validate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`, // Bearer Token Auth[span_5](start_span)[span_5](end_span)
      },
      body: JSON.stringify({
        key: licenseKey,
      }),
    });

    const data = await response.json();

    if (response.ok && data.status === "active") {
      return NextResponse.json({ success: true, data });
    } else {
      return NextResponse.json(
        { success: false, message: data.message || "Ungültiger oder abgelaufener Lizenzschlüssel." },
        { status: 401 }
      );
    }
  } catch (error) {
    return NextResponse.json({ success: false, message: "Server-Verbindungsfehler." }, { status: 500 });
  }
}
