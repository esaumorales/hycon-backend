import type { Correo } from '../../core/correo/correo.service';
import { DIAS_HABILES_RESPUESTA } from './reclamos.plazo';
import type { ReclamoPublico } from './reclamos.service';

const fecha = (iso: string) =>
  new Date(iso).toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });

const monto = (valor: number | null) => (valor === null ? 'no indica' : `S/ ${valor.toFixed(2)}`);

/**
 * La hoja completa en texto. Es la copia que el reglamento permite pedir por
 * correo, asi que lleva todos los campos del Anexo I, no un resumen.
 */
export const hojaEnTexto = (reclamo: ReclamoPublico) =>
  [
    `Hoja de Reclamacion ${reclamo.codigo}`,
    `Fecha: ${fecha(reclamo.createdAt)}`,
    `Tipo: ${reclamo.tipo === 'queja' ? 'Queja' : 'Reclamo'}`,
    '',
    '1. Identificacion del consumidor',
    `   Nombre:    ${reclamo.nombre}`,
    `   Documento: ${reclamo.tipoDocumento} ${reclamo.numeroDocumento}`,
    `   Correo:    ${reclamo.correo}`,
    `   Telefono:  ${reclamo.telefono}`,
    `   Domicilio: ${reclamo.domicilio}`,
    `   Responder por: ${reclamo.respuestaPor === 'domicilio' ? 'carta al domicilio' : 'correo electronico'}`,
    ...(reclamo.apoderado
      ? [
          '',
          '   Menor de edad. Datos del padre o apoderado:',
          `   Nombre:    ${reclamo.apoderado.nombre}`,
          `   Documento: ${reclamo.apoderado.documento}`,
          `   Correo:    ${reclamo.apoderado.correo}`,
          `   Telefono:  ${reclamo.apoderado.telefono}`,
          `   Domicilio: ${reclamo.apoderado.domicilio}`,
        ]
      : []),
    '',
    '2. Identificacion del bien contratado',
    `   Tipo:        ${reclamo.tipoBien === 'servicio' ? 'Servicio' : 'Producto'}`,
    `   Descripcion: ${reclamo.descripcionBien}`,
    `   Monto reclamado: ${monto(reclamo.montoReclamado)}`,
    `   Pedido relacionado: ${reclamo.codigoPedido ?? 'no indica'}`,
    '',
    '3. Detalle',
    reclamo.detalle,
    '',
    '4. Pedido del consumidor',
    reclamo.pedido,
  ].join('\n');

/** Lo que recibe el equipo: la hoja entera y hasta cuando hay para responder. */
export const textoParaElEquipo = (reclamo: ReclamoPublico) =>
  [
    hojaEnTexto(reclamo),
    '',
    '---',
    `Plazo para responder: hasta el ${fecha(reclamo.venceEn)} (${DIAS_HABILES_RESPUESTA} dias habiles, improrrogables por Ley 31435).`,
  ].join('\n');

/** El acuse del consumidor: su copia de la hoja y el plazo que tenemos. */
export const textoParaElConsumidor = (reclamo: ReclamoPublico) =>
  [
    `Hola ${reclamo.nombre},`,
    '',
    `Registramos tu ${reclamo.tipo} con el codigo ${reclamo.codigo}. Esta es tu copia.`,
    `Te respondemos a mas tardar el ${fecha(reclamo.venceEn)}.`,
    '',
    hojaEnTexto(reclamo),
    '',
    'Guarda este correo: el codigo es tu constancia de haber presentado la hoja.',
    '',
    'Equipo Hycon',
  ].join('\n');

/** La respuesta formal al consumidor, que cierra el plazo legal. */
export const textoDeRespuesta = (reclamo: ReclamoPublico) =>
  [
    `Hola ${reclamo.nombre},`,
    '',
    `Esta es nuestra respuesta a tu ${reclamo.tipo} ${reclamo.codigo}, presentado el ${fecha(reclamo.createdAt)}.`,
    '',
    reclamo.respuesta ?? '',
    '',
    'Si no estas conforme, puedes acudir al Indecopi.',
    '',
    'Equipo Hycon',
  ].join('\n');

export interface AvisoReclamos {
  nuevo(reclamo: ReclamoPublico): Promise<void>;
  respondido(reclamo: ReclamoPublico): Promise<void>;
}

/**
 * Avisa al equipo y manda su copia al consumidor. No lanza nunca: una hoja
 * registrada no puede perderse porque el proveedor de correo falle.
 */
export const crearAvisoReclamos = (correo: Correo, destinoEquipo: string): AvisoReclamos => {
  const sinCorreo = (reclamo: ReclamoPublico, que: string) => {
    console.warn(`[reclamos] ${reclamo.codigo} ${que}, pero no hay correo configurado`);
  };

  return {
    async nuevo(reclamo) {
      if (!correo.configurado || !destinoEquipo) return sinCorreo(reclamo, 'registrado');

      await Promise.all([
        correo.enviar({
          para: destinoEquipo,
          asunto: `Libro de Reclamaciones ${reclamo.codigo} - vence el ${fecha(reclamo.venceEn)}`,
          texto: textoParaElEquipo(reclamo),
          responderA: reclamo.correo,
        }),
        correo.enviar({
          para: reclamo.correo,
          asunto: `Tu hoja de reclamacion ${reclamo.codigo}`,
          texto: textoParaElConsumidor(reclamo),
          responderA: destinoEquipo,
        }),
      ]);
    },

    async respondido(reclamo) {
      if (!correo.configurado || !destinoEquipo) return sinCorreo(reclamo, 'respondido');

      await correo.enviar({
        para: reclamo.correo,
        asunto: `Respuesta a tu ${reclamo.tipo} ${reclamo.codigo}`,
        texto: textoDeRespuesta(reclamo),
        responderA: destinoEquipo,
      });
    },
  };
};
