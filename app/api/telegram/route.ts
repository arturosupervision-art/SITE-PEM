import { NextResponse } from 'next/server';

const escapeHtml = (val: unknown) =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

function construirMensajeTicket(ticket: Record<string, unknown>): string {
  const fecha = new Date().toLocaleString('es-MX', {
    timeZone: 'America/Mexico_City',
    dateStyle: 'short',
    timeStyle: 'short',
  });

  const lineas = [
    '<b>🚌 SITE-PEM | Recibo Digital</b>',
    `<b>Fecha:</b> ${escapeHtml(ticket.fecha ?? fecha)}`,
    ticket.folio ? `<b>Folio:</b> ${escapeHtml(ticket.folio)}` : null,
    ticket.alumno ? `<b>Alumno:</b> ${escapeHtml(ticket.alumno)}` : null,
    ticket.matricula ? `<b>Matrícula:</b> ${escapeHtml(ticket.matricula)}` : null,
    ticket.boletos !== undefined ? `<b>Boletos adquiridos:</b> ${escapeHtml(ticket.boletos)}` : null,
    ticket.total !== undefined ? `<b>Total pagado:</b> $${Number(ticket.total).toFixed(2)}` : null,
    ticket.saldoNuevo !== undefined ? `<b>Boletos disponibles:</b> ${escapeHtml(ticket.saldoNuevo)}` : null,
    ticket.boletosDisponibles !== undefined
      ? `<b>Boletos disponibles:</b> ${escapeHtml(ticket.boletosDisponibles)}`
      : null,
  ].filter(Boolean);

  return lineas.join('\n');
}

export async function POST(req: Request) {
  try {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (!token) {
      return NextResponse.json(
        { ok: false, error: 'Falta configurar TELEGRAM_BOT_TOKEN en el servidor' },
        { status: 500 }
      );
    }

    const body = await req.json();

    // Acepta chatId, chat_id o chatIds (array)
    const rawIds: unknown[] = Array.isArray(body.chatIds)
      ? body.chatIds
      : [body.chatId ?? body.chat_id];

    const chatIds = rawIds
      .map((id) => String(id ?? '').trim())
      .filter((id) => id.length > 0);

    const textoDirecto = body.text ?? body.message ?? body.mensaje;
    const text =
      typeof textoDirecto === 'string' && textoDirecto.trim().length > 0
        ? textoDirecto.trim()
        : body.ticket && typeof body.ticket === 'object'
        ? construirMensajeTicket(body.ticket)
        : '';

    if (chatIds.length === 0 || !text) {
      return NextResponse.json(
        { ok: false, error: 'Falta chatId o contenido del mensaje' },
        { status: 400 }
      );
    }

    const resultados = await Promise.all(
      chatIds.map(async (chatId) => {
        const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text,
            parse_mode: 'HTML',
          }),
        });
        const data = await res.json();
        return { chatId, ok: res.ok && data.ok, data };
      })
    );

    const todosOk = resultados.every((r) => r.ok);
    return NextResponse.json(
      { ok: todosOk, resultados },
      { status: todosOk ? 200 : 502 }
    );
  } catch (error) {
    console.error('Error en /api/telegram:', error);
    return NextResponse.json(
      { ok: false, error: 'Error interno al enviar notificación de Telegram' },
      { status: 500 }
    );
  }
}
