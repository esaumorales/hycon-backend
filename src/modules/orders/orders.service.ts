import { prisma } from '../../core/database/prisma';
import { env } from '../../core/config/env';
import { correo } from '../../core/correo/correo.service';
import { crearAvisoPedidos, type AvisoPedido } from './orders.correo';

// El numero que se le da al cliente para coordinar; el mismo que sale en la web
const TELEFONO_CONTACTO = '987 704 197';
import { listarConTotal } from '../../core/database/consultas';
import { estadoDeDevolucion, explicarDevolucion } from '../devoluciones/devoluciones.regla';
import { AppError } from '../../core/errors/AppError';
import { aPaginacion } from '../catalog/catalog.mapper';
import type { Listado } from '../catalog/catalog.service';
import type { PaginaDe } from '../catalog/catalog.types';
import { ESTADOS_PAGO } from './orders.schema';
import type { CobroInput } from './orders.schema';
import type { MetodoPago, MisPedidosQuery, PedidoInput } from './orders.schema';
import type {
  ArticuloCobrable,
  LineaNueva,
  PedidoBase,
  PedidoNuevo,
  PedidoPublico,
} from './orders.types';

// Lo que la base necesita para listar las compras de una cuenta
export interface ConsultaPedidos extends Omit<MisPedidosQuery, 'pagina' | 'porPagina'> {
  saltar: number;
  tomar: number;
}

export interface DependenciasPedidos {
  buscarProductos(uuids: string[]): Promise<ArticuloCobrable[]>;
  buscarCursos(uuids: string[]): Promise<ArticuloCobrable[]>;
  crear(datos: PedidoNuevo): Promise<PedidoBase>;
  buscarCliente(userId: number): Promise<{ nombre: string; correo: string } | null>;
  listarDelUsuario(userId: number, consulta: ConsultaPedidos): Promise<PaginaDe<PedidoBase>>;
  /** Avance y certificados del usuario en los cursos que compro */
  avanceDeCursos(
    userId: number,
    courseIds: number[]
  ): Promise<Map<number, { leccionesVistas: number; certificadoEmitido: boolean }>>;
  // Marca el cobro de un pedido. Devuelve null si ese pedido no existe.
  marcarCobro(uuid: string, datos: MarcaDeCobro): Promise<PedidoBase | null>;
}

export interface MarcaDeCobro {
  estado: (typeof ESTADOS_PAGO)[number];
  // Quien lo marco y con que comprobante, para que un cobro a mano deje rastro
  anotacion: string;
}

const aNumero = (valor: { toString(): string }): number => Number(valor.toString());

// Dos decimales: sumar centimos en coma flotante arrastra errores (19.90 por 3)
const redondear = (valor: number): number => Math.round(valor * 100) / 100;

const seleccionPedido = {
  uuid: true,
  subtotal: true,
  discount: true,
  total: true,
  paymentStatus: true,
  receiptType: true,
  taxId: true,
  businessName: true,
  createdAt: true,
  items: {
    select: {
      itemType: true,
      quantity: true,
      price: true,
      // Una miniatura por linea para el correo; la marcada manda, si no la primera
      product: {
        select: {
          name: true,
          images: { select: { imageUrl: true }, orderBy: { isThumbnail: 'desc' }, take: 1 },
        },
      },
      course: { select: { courseId: true, name: true, thumbnailUrl: true } },
    },
  },
  payments: { select: { provider: true }, take: 1 },
} as const;

const seleccionArticulo = {
  uuid: true,
  name: true,
  price: true,
  discountPrice: true,
  status: true,
} as const;

export const dependenciasReales: DependenciasPedidos = {
  async buscarProductos(uuids) {
    const filas = await prisma.product.findMany({
      where: { uuid: { in: uuids } },
      select: { ...seleccionArticulo, productId: true, stock: true },
    });
    return filas.map((fila) => ({
      uuid: fila.uuid,
      id: fila.productId,
      nombre: fila.name,
      precio: aNumero(fila.price),
      precioOferta: fila.discountPrice === null ? null : aNumero(fila.discountPrice),
      status: fila.status,
      stock: fila.stock,
    }));
  },

  async buscarCursos(uuids) {
    const filas = await prisma.course.findMany({
      where: { uuid: { in: uuids } },
      select: { ...seleccionArticulo, courseId: true },
    });
    return filas.map((fila) => ({
      uuid: fila.uuid,
      id: fila.courseId,
      nombre: fila.name,
      precio: aNumero(fila.price),
      precioOferta: fila.discountPrice === null ? null : aNumero(fila.discountPrice),
      status: fila.status,
      stock: null,
    }));
  },

  async marcarCobro(uuid, { estado, anotacion }) {
    const pedido = await prisma.order.findUnique({ where: { uuid }, select: { orderId: true } });
    if (!pedido) return null;

    // El pedido y su cobro cuentan lo mismo o no cuentan nada
    const [actualizado] = await prisma.$transaction([
      prisma.order.update({
        where: { orderId: pedido.orderId },
        data: { paymentStatus: estado },
        select: seleccionPedido,
      }),
      prisma.payment.updateMany({
        where: { orderId: pedido.orderId },
        data: { status: estado, transactionId: anotacion },
      }),
    ]);

    return actualizado as unknown as PedidoBase;
  },

  buscarCliente: async (userId) => {
    const usuario = await prisma.user.findUnique({
      where: { userId },
      select: { name: true, lastname: true, email: true },
    });
    return usuario ? { nombre: `${usuario.name} ${usuario.lastname}`.trim(), correo: usuario.email } : null;
  },

  crear: ({ userId, metodoPago, estadoPago, subtotal, descuento, total, lineas, comprobante }) =>
    prisma.order.create({
      data: {
        userId,
        subtotal,
        discount: descuento,
        total,
        paymentStatus: estadoPago,
        receiptType: comprobante.tipo,
        taxId: comprobante.ruc ?? null,
        businessName: comprobante.razonSocial ?? null,
        items: {
          create: lineas.map((linea) => ({
            itemType: linea.tipo === 'producto' ? 'product' : 'course',
            productId: linea.productId,
            courseId: linea.courseId,
            quantity: linea.cantidad,
            price: linea.precio,
          })),
        },
        // El cobro se guarda aparte, como en cualquier pasarela: un pedido, un pago
        payments: { create: [{ provider: metodoPago, amount: total, status: estadoPago }] },
      },
      select: seleccionPedido,
    }),

  async avanceDeCursos(userId, courseIds) {
    const [vistas, certificados] = await Promise.all([
      prisma.lessonProgress.groupBy({
        by: ['lessonId'],
        where: { userId, lesson: { courseId: { in: courseIds } } },
        _count: { lessonId: true },
      }),
      prisma.certificate.findMany({
        where: { userId, courseId: { in: courseIds } },
        select: { courseId: true },
      }),
    ]);

    // groupBy devuelve lecciones, no cursos: hace falta saber de que curso es cada una
    const lecciones = await prisma.lesson.findMany({
      where: { lessonId: { in: vistas.map((fila) => fila.lessonId) } },
      select: { lessonId: true, courseId: true },
    });
    const cursoDeLaLeccion = new Map(lecciones.map((leccion) => [leccion.lessonId, leccion.courseId]));

    const avance = new Map(
      courseIds.map((courseId) => [courseId, { leccionesVistas: 0, certificadoEmitido: false }])
    );
    for (const fila of vistas) {
      const courseId = cursoDeLaLeccion.get(fila.lessonId);
      const suyo = courseId === undefined ? undefined : avance.get(courseId);
      if (suyo) suyo.leccionesVistas += 1;
    }
    for (const { courseId } of certificados) {
      const suyo = avance.get(courseId);
      if (suyo) suyo.certificadoEmitido = true;
    }

    return avance;
  },

  listarDelUsuario: (userId, { saltar, tomar, buscar, estado, orden, desde, hasta }) => {
    const where = {
      userId,
      ...(estado !== 'todos' ? { paymentStatus: estado } : {}),
      ...(desde || hasta
        ? {
            createdAt: {
              ...(desde ? { gte: new Date(`${desde}T00:00:00.000Z`) } : {}),
              // El dia "hasta" entra entero
              ...(hasta ? { lte: new Date(`${hasta}T23:59:59.999Z`) } : {}),
            },
          }
        : {}),
      // Se busca por lo que el cliente recuerda: el nombre del articulo
      ...(buscar
        ? {
            items: {
              some: {
                OR: [
                  { product: { name: { contains: buscar, mode: 'insensitive' as const } } },
                  { course: { name: { contains: buscar, mode: 'insensitive' as const } } },
                ],
              },
            },
          }
        : {}),
    };

    return listarConTotal(
      () =>
        prisma.order.findMany({
          where,
          select: seleccionPedido,
          orderBy: { createdAt: orden === 'antiguos' ? 'asc' : 'desc' },
          skip: saltar,
          take: tomar,
        }),
      () => prisma.order.count({ where })
    );
  },
};

// El codigo sale del final del uuid: su cabecera es la hora de creacion y dos
// pedidos del mismo rato compartirian codigo
export const codigoDePedido = (uuid: string): string => `PED-${uuid.slice(-6).toUpperCase()}`;

export const aPedidoPublico = (pedido: PedidoBase): PedidoPublico => ({
  uuid: pedido.uuid,
  codigo: codigoDePedido(pedido.uuid),
  estadoPago: pedido.paymentStatus,
  metodoPago: pedido.payments[0]?.provider ?? 'desconocido',
  subtotal: aNumero(pedido.subtotal),
  descuento: aNumero(pedido.discount),
  total: aNumero(pedido.total),
  createdAt: pedido.createdAt.toISOString(),
  comprobante: { tipo: pedido.receiptType, ruc: pedido.taxId, razonSocial: pedido.businessName },
  items: pedido.items.map((linea) => ({
    tipo: linea.itemType === 'product' ? 'producto' : 'curso',
    nombre: linea.product?.name ?? linea.course?.name ?? 'Articulo retirado',
    imagen: linea.product?.images?.[0]?.imageUrl ?? linea.course?.thumbnailUrl ?? null,
    cantidad: linea.quantity,
    precio: aNumero(linea.price),
    total: redondear(aNumero(linea.price) * linea.quantity),
    devolucion: null,
  })),
});

/**
 * Le dice a cada linea de curso si todavia admite devolucion. Va aparte de
 * aPedidoPublico porque necesita consultar el avance y los certificados, y la
 * conversion a forma publica no toca la base.
 */
export const conDevoluciones = (
  pedido: PedidoPublico,
  base: PedidoBase,
  avance: Map<number, { leccionesVistas: number; certificadoEmitido: boolean }>,
  ahora: Date
): PedidoPublico => ({
  ...pedido,
  items: pedido.items.map((linea, indice) => {
    const curso = base.items[indice]?.course;
    if (!curso) return linea;

    const suyo = avance.get(curso.courseId) ?? { leccionesVistas: 0, certificadoEmitido: false };
    const estado = estadoDeDevolucion({ compradoEl: base.createdAt, ...suyo }, ahora);

    return {
      ...linea,
      devolucion: {
        devolvible: estado.devolvible,
        motivo: estado.motivo,
        explicacion: explicarDevolucion(estado),
      },
    };
  }),
});

/**
 * Todo pedido nace pendiente de cobro, elija lo que elija el navegador. Antes el
 * metodo decidia el estado: decir "tarjeta" bastaba para quedar pagado sin que
 * entrara un sol. Solo el servidor puede marcarlo pagado, cuando la pasarela se
 * lo confirme a el, nunca cuando se lo diga el cliente.
 */
const ESTADO_INICIAL = 'pendiente';

export const crearServicioPedidos = (
  deps: DependenciasPedidos,
  aviso: AvisoPedido = crearAvisoPedidos(correo, env.CORREO.avisos, env.SITIO_URL, TELEFONO_CONTACTO)
) => ({
  async crear(datos: PedidoInput, userId: number): Promise<PedidoPublico> {
    if (!userId) throw new AppError('Inicia sesion para completar la compra', 401);

    const distintos = new Set(datos.items.map((item) => item.uuid));
    if (distintos.size !== datos.items.length) {
      throw new AppError('El pedido repite un mismo articulo', 422);
    }

    const uuidsProducto = datos.items.filter((i) => i.tipo === 'producto').map((i) => i.uuid);
    const uuidsCurso = datos.items.filter((i) => i.tipo === 'curso').map((i) => i.uuid);

    const [productos, cursos] = await Promise.all([
      uuidsProducto.length > 0 ? deps.buscarProductos(uuidsProducto) : Promise.resolve([]),
      uuidsCurso.length > 0 ? deps.buscarCursos(uuidsCurso) : Promise.resolve([]),
    ]);
    const catalogo = new Map([...productos, ...cursos].map((articulo) => [articulo.uuid, articulo]));

    let subtotal = 0;
    let descuento = 0;
    const lineas: LineaNueva[] = [];

    for (const item of datos.items) {
      const articulo = catalogo.get(item.uuid);
      // El precio y la disponibilidad salen de la base: lo que mande el navegador no cuenta
      if (!articulo || articulo.status !== 'active') {
        throw new AppError('Un articulo del pedido ya no esta disponible', 409);
      }
      if (item.tipo === 'curso' && item.cantidad !== 1) {
        throw new AppError(`El curso "${articulo.nombre}" es una sola inscripcion`, 422);
      }
      if (articulo.stock !== null && item.cantidad > articulo.stock) {
        throw new AppError(`Solo quedan ${articulo.stock} unidades de "${articulo.nombre}"`, 409);
      }

      const precioFinal = articulo.precioOferta ?? articulo.precio;
      subtotal += articulo.precio * item.cantidad;
      descuento += (articulo.precio - precioFinal) * item.cantidad;
      lineas.push({
        tipo: item.tipo,
        productId: item.tipo === 'producto' ? articulo.id : null,
        courseId: item.tipo === 'curso' ? articulo.id : null,
        cantidad: item.cantidad,
        precio: precioFinal,
      });
    }

    const pedido = await deps.crear({
      userId,
      metodoPago: datos.metodoPago,
      estadoPago: ESTADO_INICIAL,
      subtotal: redondear(subtotal),
      descuento: redondear(descuento),
      total: redondear(subtotal - descuento),
      lineas,
      comprobante: datos.comprobante,
    });

    const publico = aPedidoPublico(pedido);

    // La constancia va aparte: si el correo falla, el pedido ya esta guardado
    try {
      const cliente = await deps.buscarCliente(userId);
      if (cliente) await aviso.nuevo(publico, cliente);
    } catch (fallo) {
      console.error(`[pedidos] ${publico.codigo} guardado, pero fallo el aviso`, fallo);
    }

    return publico;
  },

  async listarMios(userId: number, consulta: MisPedidosQuery): Promise<Listado<PedidoPublico>> {
    const { pagina, porPagina, ...filtros } = consulta;
    const { filas, total } = await deps.listarDelUsuario(userId, {
      ...filtros,
      saltar: (pagina - 1) * porPagina,
      tomar: porPagina,
    });
    // Si una compra de curso admite devolucion lo decide la regla publicada,
    // no una persona mirando el historial
    const cursos = [...new Set(filas.flatMap((fila) => fila.items.map((linea) => linea.course?.courseId).filter((id): id is number => typeof id === 'number')))];
    const avance = cursos.length > 0 ? await deps.avanceDeCursos(userId, cursos) : new Map();
    const ahora = new Date();

    return {
      elementos: filas.map((fila) => conDevoluciones(aPedidoPublico(fila), fila, avance, ahora)),
      paginacion: aPaginacion(pagina, porPagina, total),
    };
  },

  /**
   * Marca el cobro de un pedido a mano. Es la unica forma de dar por cobrado algo
   * que se pago fuera del sistema, por WhatsApp o transferencia, hasta que haya
   * pasarela. Queda anotado quien lo marco y con que comprobante.
   */
  async marcarCobro(uuid: string, datos: CobroInput, adminId: number): Promise<PedidoPublico> {
    const referencia = datos.referencia?.trim();
    const pedido = await deps.marcarCobro(uuid, {
      estado: datos.estado,
      anotacion: `admin:${adminId}${referencia ? ` ref:${referencia}` : ''}`,
    });
    if (!pedido) throw new AppError('Ese pedido no existe', 404);

    console.log(
      `[pedidos] ${uuid} marcado ${datos.estado} por el admin ${adminId}${referencia ? ` (${referencia})` : ''}`
    );
    return aPedidoPublico(pedido);
  },
});

export const ordersService = crearServicioPedidos(dependenciasReales);
