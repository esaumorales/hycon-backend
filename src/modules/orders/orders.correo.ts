import type { Correo } from '../../core/correo/correo.service';
import { correoDelPedido } from './orders.plantilla';
import type { PedidoPublico } from './orders.types';

const precio = (valor: number) => `S/ ${valor.toFixed(2)}`;

const detalle = (pedido: PedidoPublico) =>
  pedido.items
    .map((linea) => `- ${linea.nombre} x${linea.cantidad}: ${precio(linea.total)}`)
    .join('\n');

const comprobante = (pedido: PedidoPublico) =>
  pedido.comprobante.tipo === 'factura'
    ? `Factura a ${pedido.comprobante.razonSocial} (RUC ${pedido.comprobante.ruc})`
    : 'Boleta';

/**
 * La constancia del pedido. INDECOPI pide que el consumidor se quede con algo
 * por escrito de lo que contrato, y hasta ahora no se le mandaba nada.
 */
export const textoParaElCliente = (pedido: PedidoPublico, nombre: string) =>
  [
    `Hola ${nombre},`,
    '',
    `Registramos tu pedido ${pedido.codigo}.`,
    '',
    'Esto es lo que pediste:',
    detalle(pedido),
    '',
    pedido.descuento > 0 ? `Subtotal:  ${precio(pedido.subtotal)}` : '',
    pedido.descuento > 0 ? `Descuento: -${precio(pedido.descuento)}` : '',
    `Total de los articulos: ${precio(pedido.total)}`,
    `Comprobante: ${comprobante(pedido)}`,
    '',
    'El envio todavia no esta incluido: se cotiza segun donde vaya y te decimos',
    'cuanto es antes de cobrarte nada. No se te cobra hasta que lo aceptes.',
    '',
    'Te escribimos por WhatsApp para coordinar el pago y la entrega.',
    '',
    'Si algo de este pedido no cuadra, responde a este correo.',
  ]
    .filter((linea) => linea !== '')
    .join('\n');

/** Lo que recibe el equipo para preparar el pedido. */
export const textoParaElEquipo = (pedido: PedidoPublico, nombre: string, correoCliente: string) =>
  [
    `Pedido nuevo ${pedido.codigo}`,
    '',
    `Cliente: ${nombre}`,
    `Correo:  ${correoCliente}`,
    `Comprobante: ${comprobante(pedido)}`,
    '',
    detalle(pedido),
    '',
    `Total sin envio: ${precio(pedido.total)}`,
  ].join('\n');

export interface AvisoPedido {
  nuevo(pedido: PedidoPublico, cliente: { nombre: string; correo: string }): Promise<void>;
}

/** Nunca lanza: un correo caido no puede tumbar un pedido ya guardado. */
export const crearAvisoPedidos = (
  correo: Correo,
  destinoEquipo: string,
  sitio: string,
  telefono: string
): AvisoPedido => ({
  async nuevo(pedido, cliente) {
    if (!correo.configurado || !destinoEquipo) {
      console.warn(`[pedidos] ${pedido.codigo} guardado, pero no hay correo configurado`);
      return;
    }

    await Promise.all([
      correo.enviar({
        para: cliente.correo,
        asunto: `Tu pedido ${pedido.codigo} en Hycon`,
        texto: textoParaElCliente(pedido, cliente.nombre),
        html: correoDelPedido({ pedido, nombre: cliente.nombre, correo: cliente.correo, sitio, telefono }),
        responderA: destinoEquipo,
      }),
      correo.enviar({
        para: destinoEquipo,
        asunto: `Pedido nuevo ${pedido.codigo} - ${cliente.nombre}`,
        texto: textoParaElEquipo(pedido, cliente.nombre, cliente.correo),
        responderA: cliente.correo,
      }),
    ]);
  },
});
