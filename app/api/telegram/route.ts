import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  try {
    const { chatId, ticket, text } = await req.json()
    const token = process.env.TELEGRAM_BOT_TOKEN

    if (!token) {
      return NextResponse.json(
        { error: 'Falta TELEGRAM_BOT_TOKEN en variables de entorno' },
        { status: 500 }
      )
    }

    if (!chatId || (!ticket && !text)) {
      return NextResponse.json(
        { error: 'Faltan datos de chatId, ticket o text' },
        { status: 400 }
      )
    }

    const mensaje = ticket
      ? [
          `🚌 <b>PREPARATORIA ESTADO DE MÉXICO</b>`,
          `<i>Sistema de Transporte Escolar (SITE)</i>`,
          ``,
          `Estimado tutor, le informamos que el alumno <b>${ticket.alumno}</b> realizó una compra de viajes.`,
          ``,
          `🧾 <b>COMPROBANTE DIGITAL</b>`,
          `━━━━━━━━━━━━━━━━━━━━`,
          `📌 <b>Folio:</b> <code>${ticket.folio}</code>`,
          `📅 <b>Fecha:</b> ${ticket.fecha}`,
          `🆔 <b>Matrícula:</b> ${ticket.matricula || 'N/A'}`,
          `🎟️ <b>Compra:</b> ${ticket.cantidad} viaje(s)`,
          `💵 <b>Total pagado:</b> $${Number(ticket.monto).toFixed(2)} MXN`,
          `━━━━━━━━━━━━━━━━━━━━`,
          `✅ <b>Saldo disponible:</b> <b>${ticket.nuevoSaldo} viaje(s)</b>`,
          ``,
          `<i>Atendido por: ${ticket.cajero || 'Caja'}</i>`
        ].join('\n')
      : text

    const telegramRes = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: mensaje,
          parse_mode: 'HTML'
        })
      }
    )

    const data = await telegramRes.json()

    if (!telegramRes.ok) {
      return NextResponse.json(
        { error: data.description || 'Error en API de Telegram' },
        { status: telegramRes.status }
      )
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Error en /api/telegram:', error)
    return NextResponse.json(
      { error: 'Error interno al enviar a Telegram' },
      { status: 500 }
    )
  }
}
