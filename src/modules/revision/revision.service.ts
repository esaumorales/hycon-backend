import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { prisma } from '../../core/database/prisma';
import { RONDAS_BCRYPT } from '../auth/auth.service';

/**
 * Deja la tienda lista para una revision externa, como la de la pasarela de
 * pago: retira los registros de relleno y crea una cuenta con una compra ya
 * pagada, porque comprar exige iniciar sesion y sin cuenta el revisor no ve
 * nada.
 *
 * Se puede correr las veces que haga falta. Eso importa: quien lo ejecuta no
 * sabe si ya se corrio antes, y un segundo pedido pagado para la misma cuenta
 * ensuciaria justo lo que se quiere ensenar.
 */

/** Nombres que son claramente relleno y no deben verse en la tienda. */
export const NOMBRES_DE_RELLENO = ['ejemplo'];

export const CORREO_REVISION_POR_DEFECTO = 'revision@hycon.lat';

export interface ArticuloCurso {
  courseId: number;
  name: string;
  price: unknown;
}

export interface ArticuloProducto {
  productId: number;
  name: string;
  price: unknown;
}

export interface DependenciasRevision {
  hashear(clave: string): Promise<string>;
  idDelRolCliente(): Promise<number | null>;
  guardarUsuario(correo: string, passwordHash: string): Promise<{ userId: number; email: string }>;
  pedidoPagadoDe(userId: number): Promise<{ uuid: string } | null>;
  articulosConImagen(): Promise<{ curso: ArticuloCurso | null; producto: ArticuloProducto } | null>;
  /** Devuelve null si otra corrida simultanea se adelanto y ya lo creo */
  crearPedidoPagado(datos: {
    userId: number;
    curso: ArticuloCurso | null;
    producto: ArticuloProducto;
    total: number;
  }): Promise<{ uuid: string } | null>;
  retirarRelleno(nombres: string[]): Promise<number>;
}

/** Clave legible pero no adivinable. Se entrega una vez y no se guarda. */
export const generarClave = (): string => `Revision-${randomBytes(6).toString('base64url')}`;

export interface ResultadoRevision {
  correo: string;
  clave: string;
  pedido: string;
  // false cuando ya existia: la segunda corrida no crea otro
  pedidoCreado: boolean;
  compra: { curso: string | null; producto: string; total: number } | null;
  retirados: number;
}

export const crearPreparacionRevision = (
  deps: DependenciasRevision,
  clavePara: () => string = generarClave
) => ({
  async ejecutar(correo = CORREO_REVISION_POR_DEFECTO): Promise<ResultadoRevision> {
    const retirados = await deps.retirarRelleno(NOMBRES_DE_RELLENO);

    const clave = clavePara();
    const usuario = await deps.guardarUsuario(correo, await deps.hashear(clave));

    const existente = await deps.pedidoPagadoDe(usuario.userId);
    if (existente) {
      return {
        correo: usuario.email,
        clave,
        pedido: existente.uuid,
        pedidoCreado: false,
        compra: null,
        retirados,
      };
    }

    const articulos = await deps.articulosConImagen();
    if (!articulos) {
      throw new Error('Hace falta al menos un producto activo y con imagen');
    }

    // El curso es opcional: mientras no haya ninguno con contenido propio, el
    // pedido de revision lleva solo producto, que es lo que si se puede entregar
    const { curso, producto } = articulos;
    const total = Number(producto.price) + (curso ? Number(curso.price) : 0);
    const pedido = await deps.crearPedidoPagado({ userId: usuario.userId, curso, producto, total });

    // Dos corridas a la vez: la base deja pasar una sola y aqui se recoge la
    // que gano, en vez de dejar dos pedidos pagados para la misma cuenta
    if (!pedido) {
      const existente = await deps.pedidoPagadoDe(usuario.userId);
      if (!existente) throw new Error('El pedido de revision no se pudo crear ni encontrar');

      return {
        correo: usuario.email,
        clave,
        pedido: existente.uuid,
        pedidoCreado: false,
        compra: null,
        retirados,
      };
    }

    return {
      correo: usuario.email,
      clave,
      pedido: pedido.uuid,
      pedidoCreado: true,
      compra: { curso: curso?.name ?? null, producto: producto.name, total },
      retirados,
    };
  },
});


/** Prisma marca con P2002 la violacion de un indice unico */
export const esColisionDeUnicidad = (fallo: unknown): boolean =>
  typeof fallo === 'object' && fallo !== null && (fallo as { code?: string }).code === 'P2002';

// El acceso al curso sale del pedido pagado, no de la tabla de matriculas:
// nadie la lee. Crear una fila ahi solo anadiria ruido
const crearPedidoEnTransaccion = ({
  userId,
  curso,
  producto,
  total,
}: {
  userId: number;
  curso: ArticuloCurso | null;
  producto: ArticuloProducto;
  total: number;
}) =>
  prisma.$transaction(async (tx) => {
    const pedido = await tx.order.create({
      data: {
        userId,
        subtotal: total,
        discount: 0,
        total,
        paymentStatus: 'pagado',
        items: {
          create: [
            ...(curso
              ? [{ itemType: 'course', courseId: curso.courseId, quantity: 1, price: curso.price as never }]
              : []),
            { itemType: 'product', productId: producto.productId, quantity: 1, price: producto.price as never },
          ],
        },
        payments: {
          create: {
            provider: 'revision',
            transactionId: 'cuenta-de-revision',
            amount: total,
            status: 'pagado',
          },
        },
      },
      select: { uuid: true },
    });

    return { uuid: pedido.uuid };
  });

export const dependenciasReales: DependenciasRevision = {
  hashear: (clave) => bcrypt.hash(clave, RONDAS_BCRYPT),

  async idDelRolCliente() {
    const rol = await prisma.role.findFirst({ where: { name: 'CLIENTE' } });
    return rol?.roleId ?? null;
  },

  async guardarUsuario(correo, passwordHash) {
    const roleId = await this.idDelRolCliente();
    if (roleId === null) throw new Error('Falta el rol CLIENTE: siembra los roles antes');

    return prisma.user.upsert({
      where: { email: correo },
      // Si ya existe se le repone la clave, para poder volver a entregarla
      update: { passwordHash, failedLoginAttempts: 0, lockedUntil: null },
      create: {
        roleId,
        name: 'Cuenta',
        lastname: 'de revision',
        email: correo,
        passwordHash,
      },
      select: { userId: true, email: true },
    });
  },

  pedidoPagadoDe: (userId) =>
    prisma.order.findFirst({
      where: { userId, paymentStatus: 'pagado' },
      select: { uuid: true },
    }),

  async articulosConImagen() {
    // Con imagen a proposito: quien revisa abre la ficha, y una sin foto deja
    // peor impresion que no ensenarla
    const curso = await prisma.course.findFirst({
      where: { status: 'active', thumbnailUrl: { not: null }, OR: [{ videoUrl: { not: null } }, { lessons: { some: {} } }] },
      select: { courseId: true, name: true, price: true },
      orderBy: { courseId: 'asc' },
    });
    const producto = await prisma.product.findFirst({
      where: { status: 'active', images: { some: {} } },
      select: { productId: true, name: true, price: true },
      orderBy: { productId: 'asc' },
    });
    return producto ? { curso, producto } : null;
  },

  async crearPedidoPagado({ userId, curso, producto, total }) {
    try {
      return await crearPedidoEnTransaccion({ userId, curso, producto, total });
    } catch (fallo) {
      // P2002: el indice parcial de payments freno una corrida simultanea
      if (esColisionDeUnicidad(fallo)) return null;
      throw fallo;
    }
  },

  async retirarRelleno(nombres) {
    const { count } = await prisma.product.updateMany({
      where: { status: 'active', name: { in: nombres } },
      data: { status: 'inactive' },
    });
    return count;
  },
};

export const preparacionRevision = crearPreparacionRevision(dependenciasReales);
