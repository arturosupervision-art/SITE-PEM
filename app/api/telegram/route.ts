import { NextResponse } from 'next/server';

const escapeHtml = (value: unknown) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { ticket, chatId, text, mensaje, message } = body;

    const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const destino =
      (chatId ? String(chatId).trim() : '') || process.env.TELEGRAM_CHAT_ID?.trim();

    if (!token || !destino) {
      return NextResponse.json(
        { error: 'Faltan las claves de Telegram (TELEGRAM_BOT_TOKEN o chatId)' },
        { status: 500 }
      );
    }

    let textoEnviar = '';
    let parseMode: 'HTML' | undefined = undefined;

    if (ticket) {
      const montoFormateado = Number(ticket.monto ?? 0).toFixed(2);
      textoEnviar = `
<pre>
================================
      PREPARATORIA UDL
    TRANSPORTE ESCOLAR
================================
Folio:  ${escapeHtml(ticket.folio)}
Fecha:  ${escapeHtml(ticket.fecha)}
Cajero: ${escapeHtml(ticket.cajero)}
--------------------------------
ALUMNO:
${escapeHtml(ticket.alumno)}
Matrícula: ${escapeHtml(ticket.matricula)}
--------------------------------
CONCEPTO
Viajes / Boletos:  ${escapeHtml(ticket.cantidad)} pza(s)
TOTAL PAGADO:      $${montoFormateado} MXN
--------------------------------
SALDO ACTUAL:      ${escapeHtml(ticket.nuevoSaldo)} viajes
================================
   ¡Gracias por tu compra!
    Comprobante Digital
================================
</pre>
`.trim();
      parseMode = 'HTML';
    } else if (text || mensaje || message) {
      textoEnviar = String(text || mensaje || message);
    } else {
      return NextResponse.json(
        { error: 'Falta el objeto ticket o el texto del mensaje' },
        { status: 400 }
      );
    }

    const payload: Record<string, string> = {
      chat_id: destino,
      text: textoEnviar,
    };
    if (parseMode) {
      payload.parse_mode = parseMode;
    }

    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) {
      console.error('Error de Telegram API:', data);
      return NextResponse.json({ error: data.description || data }, { status: 400 });
    }

    return NextResponse.json({ ok: true, messageId: data.result?.message_id });
  } catch (error) {
    console.error('Error interno en /api/telegram:', error);
    return NextResponse.json(
      { error: 'Error al enviar a Telegram', details: String(error) },
      { status: 500 }
    );
  }
}
