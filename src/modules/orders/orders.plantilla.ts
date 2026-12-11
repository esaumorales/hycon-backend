import type { PedidoPublico } from './orders.types';

/**
 * Correo del pedido en HTML. Va con tablas y estilos en linea a proposito: los
 * clientes de correo no entienden flex ni hojas aparte, y Gmail borra el <style>.
 */

const VERDE = '#2f6b5f';
const VERDE_OSCURO = '#1f4a42';
const TEXTO = '#1f2a28';
const SUAVE = '#6b7b78';
const BORDE = '#e3e9e7';

const precio = (valor: number) => `S/ ${valor.toFixed(2)}`;

/** Sin esto, el nombre de un producto con < o & romperia el correo. */
const escapar = (texto: string) =>
  texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const miniatura = (linea: PedidoPublico['items'][number]) =>
  linea.imagen
    ? `<img src="${escapar(linea.imagen)}" width="56" height="56" alt="" style="display:block;width:56px;height:56px;border-radius:8px;object-fit:cover;border:1px solid ${BORDE};">`
    : `<div style="width:56px;height:56px;border-radius:8px;background:#f1f5f4;border:1px solid ${BORDE};"></div>`;

const fila = (linea: PedidoPublico['items'][number]) => `
  <tr>
    <td style="padding:12px 0;border-bottom:1px solid ${BORDE};width:56px;">${miniatura(linea)}</td>
    <td style="padding:12px 0 12px 14px;border-bottom:1px solid ${BORDE};font-size:14px;color:${TEXTO};">
      ${escapar(linea.nombre)}
      <div style="font-size:12px;color:${SUAVE};padding-top:3px;">
        ${linea.tipo === 'curso' ? 'Curso en línea' : `Cantidad: ${linea.cantidad}`}
      </div>
    </td>
    <td style="padding:12px 0;border-bottom:1px solid ${BORDE};font-size:14px;color:${TEXTO};text-align:right;white-space:nowrap;">
      ${precio(linea.total)}
    </td>
  </tr>`;

const totales = (pedido: PedidoPublico) => {
  const linea = (etiqueta: string, valor: string, fuerte = false) => `
    <tr>
      <td style="padding:5px 0;font-size:${fuerte ? '15px' : '13px'};color:${fuerte ? TEXTO : SUAVE};${fuerte ? 'font-weight:600;' : ''}">${etiqueta}</td>
      <td style="padding:5px 0;font-size:${fuerte ? '17px' : '13px'};color:${fuerte ? VERDE : SUAVE};text-align:right;white-space:nowrap;${fuerte ? 'font-weight:600;' : ''}">${valor}</td>
    </tr>`;

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px;">
      ${pedido.descuento > 0 ? linea('Subtotal', precio(pedido.subtotal)) : ''}
      ${pedido.descuento > 0 ? linea('Descuento', `-${precio(pedido.descuento)}`) : ''}
      ${linea('Envío', 'Se cotiza según el destino')}
      ${linea('Total sin envío', precio(pedido.total), true)}
    </table>`;
};

const comprobante = (pedido: PedidoPublico) =>
  pedido.comprobante.tipo === 'factura'
    ? `Factura a ${escapar(pedido.comprobante.razonSocial ?? '')} · RUC ${escapar(pedido.comprobante.ruc ?? '')}`
    : 'Boleta';

interface Datos {
  pedido: PedidoPublico;
  nombre: string;
  correo: string;
  sitio: string;
  telefono: string;
}

export const correoDelPedido = ({ pedido, nombre, correo, sitio, telefono }: Datos): string => `<!DOCTYPE html>
<html lang="es">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tu pedido ${escapar(pedido.codigo)}</title></head>
<body style="margin:0;padding:0;background:#f4f7f6;font-family:Arial,Helvetica,sans-serif;">
  <!-- Resumen que algunos clientes ensenan junto al asunto, sin abrirlo -->
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">Tu pedido ${escapar(pedido.codigo)} quedó registrado por ${precio(pedido.total)}.</div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f7f6;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden;">

        <tr><td style="background:${VERDE_OSCURO};padding:16px 22px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
            <td><img src="${sitio}/logo-correo.png" width="92" alt="Hycon" style="display:block;width:92px;height:auto;"></td>
            <td style="text-align:right;font-size:12px;color:#b6ccc6;letter-spacing:.08em;">${escapar(pedido.codigo)}</td>
          </tr></table>
        </td></tr>

        <tr><td style="background:${VERDE};padding:30px 22px;text-align:center;">
          <p style="margin:0;font-size:14px;color:#d9ebe6;">Registramos tu pedido</p>
          <p style="margin:8px 0 0;font-size:26px;font-weight:700;color:#ffffff;">Pendiente de pago</p>
          <p style="margin:10px 0 0;font-size:13px;color:#d9ebe6;line-height:1.5;">
            Te escribimos al ${escapar(telefono)} por WhatsApp<br>para coordinar el pago y el envío.
          </p>
        </td></tr>

        <tr><td style="padding:24px 22px;">
          <p style="margin:0 0 4px;font-size:16px;font-weight:600;color:${TEXTO};">Hola ${escapar(nombre)},</p>
          <p style="margin:0 0 18px;font-size:14px;color:${SUAVE};line-height:1.6;">
            Este es el resumen de tu compra. Guárdalo: es la constancia de lo que pediste.
          </p>

          <p style="margin:0 0 2px;font-size:13px;font-weight:600;color:${TEXTO};">Resumen de tu compra</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            ${pedido.items.map(fila).join('')}
          </table>
          ${totales(pedido)}

          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:18px;background:#f6faf9;border:1px solid ${BORDE};border-radius:10px;">
            <tr><td style="padding:14px 16px;font-size:13px;color:${SUAVE};line-height:1.6;">
              <strong style="color:${TEXTO};">Comprobante:</strong> ${comprobante(pedido)}<br>
              <strong style="color:${TEXTO};">Precios:</strong> incluyen IGV<br>
              <strong style="color:${TEXTO};">Envío:</strong> te decimos cuánto cuesta antes de cobrarte. No se te cobra nada hasta que lo aceptes.
            </td></tr>
          </table>

          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:22px;">
            <tr><td align="center">
              <a href="${sitio}/historial-de-compras" style="display:inline-block;background:${VERDE};color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;padding:14px 32px;border-radius:9px;">Ver detalle y estado</a>
            </td></tr>
          </table>
        </td></tr>

        <tr><td style="background:#fafcfb;border-top:1px solid ${BORDE};padding:20px 22px;text-align:center;font-size:12px;color:${SUAVE};line-height:1.7;">
          ¿Algo no cuadra? Responde a este correo y lo vemos.<br><br>
          Te enviamos este correo porque ${escapar(correo)} tiene una cuenta en Hycon.<br>
          <a href="${sitio}/politica-de-privacidad" style="color:${VERDE};">Política de Privacidad</a> ·
          <a href="${sitio}/terminos-y-condiciones" style="color:${VERDE};">Términos y condiciones</a> ·
          <a href="${sitio}/libro-de-reclamaciones" style="color:${VERDE};">Libro de Reclamaciones</a>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
