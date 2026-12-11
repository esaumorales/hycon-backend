import { z } from 'zod';
import { env } from '../../core/config/env';
import { correo } from '../../core/correo/correo.service';
import { prisma } from '../../core/database/prisma';
import { listarConTotal } from '../../core/database/consultas';
import { AppError } from '../../core/errors/AppError';
import { aPaginacion } from '../catalog/catalog.mapper';
import type { Listado, ConsultaListado } from '../catalog/catalog.service';
import type { PaginaDe } from '../catalog/catalog.types';
import { vencimiento } from './reclamos.plazo';
import { crearAvisoReclamos, type AvisoReclamos } from './reclamos.correo';

const telefonoValido = /^[\d+()\s-]+$/;
const documentoValido = /^[A-Za-z0-9-]+$/;

const apoderadoSchema = z.object({
  nombre: z.string().trim().min(2, 'Escribe el nombre del apoderado').max(160),
  documento: z
    .string()
    .trim()
    .min(6, 'El documento es demasiado corto')
    .max(20)
    .regex(documentoValido, 'El documento solo admite letras, numeros y guiones'),
  telefono: z.string().trim().min(6).max(30).regex(telefonoValido, 'El telefono no es valido'),
  correo: z.string().trim().toLowerCase().email('El correo no tiene un formato valido').max(150),
  domicilio: z.string().trim().min(5, 'Escribe el domicilio').max(250),
});

export const reclamoSchema = z
  .object({
    // ---- Identificacion del consumidor ----
    nombre: z.string().trim().min(2, 'Escribe tu nombre completo').max(160),
    tipoDocumento: z.enum(['DNI', 'CE', 'Pasaporte', 'RUC']),
    numeroDocumento: z
      .string()
      .trim()
      .min(6, 'El documento es demasiado corto')
      .max(20)
      .regex(documentoValido, 'El documento solo admite letras, numeros y guiones'),
    correo: z.string().trim().toLowerCase().email('El correo no tiene un formato valido').max(150),
    telefono: z
      .string()
      .trim()
      .min(6, 'El telefono es demasiado corto')
      .max(30)
      .regex(telefonoValido, 'El telefono solo admite numeros y los signos + ( ) -'),
    domicilio: z.string().trim().min(5, 'Escribe tu domicilio').max(250),
    respuestaPor: z.enum(['correo', 'domicilio']).default('correo'),

    // ---- Apoderado, obligatorio si el reclamante es menor de edad ----
    menorDeEdad: z.boolean().default(false),
    apoderado: apoderadoSchema.optional(),

    // ---- Bien contratado ----
    tipoBien: z.enum(['producto', 'servicio']),
    descripcionBien: z.string().trim().min(3, 'Di que producto o servicio es').max(500),
    montoReclamado: z.number().nonnegative('El monto no puede ser negativo').max(999999.99).optional(),
    codigoPedido: z.string().trim().max(40).optional(),

    // ---- Detalle ----
    tipo: z.enum(['reclamo', 'queja']),
    detalle: z.string().trim().min(10, 'Cuentanos que paso con algo mas de detalle').max(3000),
    pedido: z.string().trim().min(5, 'Dinos que esperas que hagamos').max(1500),

    // Sustituye a la firma: el reglamento pide un mecanismo que acredite que el
    // consumidor esta conforme con lo que escribio
    conformidad: z.literal(true, { message: 'Confirma que los datos son correctos' }),
  })
  .superRefine((datos, ctx) => {
    if (datos.menorDeEdad && !datos.apoderado) {
      ctx.addIssue({
        code: 'custom',
        path: ['apoderado'],
        message: 'Si el reclamante es menor de edad hacen falta los datos del apoderado',
      });
    }
  });

export type ReclamoInput = z.infer<typeof reclamoSchema>;

export const respuestaSchema = z.object({
  respuesta: z.string().trim().min(10, 'La respuesta es demasiado corta').max(5000),
});

export type RespuestaInput = z.infer<typeof respuestaSchema>;

export interface ReclamoBase {
  complaintId: number;
  uuid: string;
  fullName: string;
  documentType: string;
  documentNumber: string;
  email: string;
  phone: string;
  address: string;
  replyBy: string;
  isMinor: boolean;
  guardianName: string | null;
  guardianDocument: string | null;
  guardianPhone: string | null;
  guardianEmail: string | null;
  guardianAddress: string | null;
  itemKind: string;
  itemDescription: string;
  claimedAmount: { toString(): string } | null;
  orderCode: string | null;
  kind: string;
  detail: string;
  request: string;
  status: string;
  answer: string | null;
  answeredAt: Date | null;
  dueAt: Date;
  createdAt: Date;
}

export interface ReclamoPublico {
  uuid: string;
  // Numeracion correlativa visible, la que exige el reglamento
  codigo: string;
  nombre: string;
  tipoDocumento: string;
  numeroDocumento: string;
  correo: string;
  telefono: string;
  domicilio: string;
  respuestaPor: string;
  menorDeEdad: boolean;
  apoderado: {
    nombre: string;
    documento: string;
    telefono: string;
    correo: string;
    domicilio: string;
  } | null;
  tipoBien: string;
  descripcionBien: string;
  montoReclamado: number | null;
  codigoPedido: string | null;
  tipo: string;
  detalle: string;
  pedido: string;
  estado: string;
  respuesta: string | null;
  respondidoEn: string | null;
  venceEn: string;
  createdAt: string;
}

export interface DependenciasReclamos {
  crear(datos: {
    fullName: string;
    documentType: string;
    documentNumber: string;
    email: string;
    phone: string;
    address: string;
    replyBy: string;
    isMinor: boolean;
    guardianName: string | null;
    guardianDocument: string | null;
    guardianPhone: string | null;
    guardianEmail: string | null;
    guardianAddress: string | null;
    itemKind: string;
    itemDescription: string;
    claimedAmount: number | null;
    orderCode: string | null;
    kind: string;
    detail: string;
    request: string;
    dueAt: Date;
  }): Promise<ReclamoBase>;
  listar(consulta: ConsultaListado): Promise<PaginaDe<ReclamoBase>>;
  responder(uuid: string, respuesta: string): Promise<ReclamoBase | null>;
}

const seleccion = {
  complaintId: true,
  uuid: true,
  fullName: true,
  documentType: true,
  documentNumber: true,
  email: true,
  phone: true,
  address: true,
  replyBy: true,
  isMinor: true,
  guardianName: true,
  guardianDocument: true,
  guardianPhone: true,
  guardianEmail: true,
  guardianAddress: true,
  itemKind: true,
  itemDescription: true,
  claimedAmount: true,
  orderCode: true,
  kind: true,
  detail: true,
  request: true,
  status: true,
  answer: true,
  answeredAt: true,
  dueAt: true,
  createdAt: true,
} as const;

export const dependenciasReales: DependenciasReclamos = {
  crear: (datos) => prisma.complaint.create({ data: datos, select: seleccion }),

  listar: ({ saltar, tomar }) =>
    listarConTotal(
      () =>
        prisma.complaint.findMany({
          select: seleccion,
          orderBy: { createdAt: 'desc' },
          skip: saltar,
          take: tomar,
        }),
      () => prisma.complaint.count()
    ),

  async responder(uuid, respuesta) {
    const existe = await prisma.complaint.findUnique({ where: { uuid }, select: { uuid: true } });
    if (!existe) return null;

    return prisma.complaint.update({
      where: { uuid },
      data: { answer: respuesta, answeredAt: new Date(), status: 'respondido' },
      select: seleccion,
    });
  },
};

/** Numeracion correlativa de la hoja, a partir de la secuencia de la base. */
export const codigoDeHoja = (complaintId: number): string =>
  `LR-${String(complaintId).padStart(6, '0')}`;

export const aReclamoPublico = (reclamo: ReclamoBase): ReclamoPublico => ({
  uuid: reclamo.uuid,
  codigo: codigoDeHoja(reclamo.complaintId),
  nombre: reclamo.fullName,
  tipoDocumento: reclamo.documentType,
  numeroDocumento: reclamo.documentNumber,
  correo: reclamo.email,
  telefono: reclamo.phone,
  domicilio: reclamo.address,
  respuestaPor: reclamo.replyBy,
  menorDeEdad: reclamo.isMinor,
  apoderado: reclamo.isMinor
    ? {
        nombre: reclamo.guardianName ?? '',
        documento: reclamo.guardianDocument ?? '',
        telefono: reclamo.guardianPhone ?? '',
        correo: reclamo.guardianEmail ?? '',
        domicilio: reclamo.guardianAddress ?? '',
      }
    : null,
  tipoBien: reclamo.itemKind,
  descripcionBien: reclamo.itemDescription,
  montoReclamado:
    reclamo.claimedAmount === null ? null : Number(reclamo.claimedAmount.toString()),
  codigoPedido: reclamo.orderCode,
  tipo: reclamo.kind,
  detalle: reclamo.detail,
  pedido: reclamo.request,
  estado: reclamo.status,
  respuesta: reclamo.answer,
  respondidoEn: reclamo.answeredAt?.toISOString() ?? null,
  venceEn: reclamo.dueAt.toISOString(),
  createdAt: reclamo.createdAt.toISOString(),
});

export const crearServicioReclamos = (
  deps: DependenciasReclamos,
  aviso: AvisoReclamos = crearAvisoReclamos(correo, env.CORREO.reclamos),
  ahora: () => Date = () => new Date()
) => ({
  async crear(datos: ReclamoInput): Promise<ReclamoPublico> {
    const apoderado = datos.menorDeEdad ? datos.apoderado : undefined;

    const guardado = await deps.crear({
      fullName: datos.nombre,
      documentType: datos.tipoDocumento,
      documentNumber: datos.numeroDocumento,
      email: datos.correo,
      phone: datos.telefono,
      address: datos.domicilio,
      replyBy: datos.respuestaPor,
      isMinor: datos.menorDeEdad,
      guardianName: apoderado?.nombre ?? null,
      guardianDocument: apoderado?.documento ?? null,
      guardianPhone: apoderado?.telefono ?? null,
      guardianEmail: apoderado?.correo ?? null,
      guardianAddress: apoderado?.domicilio ?? null,
      itemKind: datos.tipoBien,
      itemDescription: datos.descripcionBien,
      claimedAmount: datos.montoReclamado ?? null,
      orderCode: datos.codigoPedido ?? null,
      kind: datos.tipo,
      detail: datos.detalle,
      request: datos.pedido,
      dueAt: vencimiento(ahora()),
    });

    const publico = aReclamoPublico(guardado);
    // El aviso va aparte: la hoja ya esta registrada aunque el correo falle,
    // y perderla seria la infraccion, no el correo sin enviar
    try {
      await aviso.nuevo(publico);
    } catch (fallo) {
      console.error(`[reclamos] ${publico.codigo} registrado, pero el aviso fallo:`, fallo);
    }

    return publico;
  },

  async listar({
    pagina,
    porPagina,
  }: {
    pagina: number;
    porPagina: number;
  }): Promise<Listado<ReclamoPublico>> {
    const { filas, total } = await deps.listar({
      estado: 'todos',
      saltar: (pagina - 1) * porPagina,
      tomar: porPagina,
    });
    return {
      elementos: filas.map(aReclamoPublico),
      paginacion: aPaginacion(pagina, porPagina, total),
    };
  },

  async responder(uuid: string, { respuesta }: RespuestaInput): Promise<ReclamoPublico> {
    const actualizado = await deps.responder(uuid, respuesta);
    if (!actualizado) throw new AppError('Ese reclamo no existe', 404);

    const publico = aReclamoPublico(actualizado);
    try {
      await aviso.respondido(publico);
    } catch (fallo) {
      console.error(`[reclamos] ${publico.codigo} respondido, pero el aviso fallo:`, fallo);
    }

    return publico;
  },
});

export const reclamosService = crearServicioReclamos(dependenciasReales);
