import { describe, expect, it, vi } from 'vitest';
import { codigoDePedido, crearServicioPedidos, type DependenciasPedidos } from './orders.service';
import type { ArticuloCobrable, PedidoBase, PedidoNuevo } from './orders.types';
import type { MisPedidosQuery, PedidoInput } from './orders.schema';
import { textoParaElCliente } from './orders.correo';

const UUID_CAJA = '7b73989c-0719-4c06-bd1e-8c7ae193a432';
const UUID_SILLA = '01a0e08a-6cf7-726e-bf81-60859ae9882b';
const UUID_CURSO = 'b7b299d8-ee8f-4bea-a618-0a5f8261136f';

// Caja con oferta: 25.90 de lista, 19.90 cobrados
const caja: ArticuloCobrable = {
  uuid: UUID_CAJA,
  id: 3,
  nombre: 'Caja de carton',
  precio: 25.9,
  precioOferta: 19.9,
  status: 'active',
  stock: 5,
};

const silla: ArticuloCobrable = {
  uuid: UUID_SILLA,
  id: 4,
  nombre: 'Silla ergonomica',
  precio: 100,
  precioOferta: null,
  status: 'active',
  stock: 10,
};

const curso: ArticuloCobrable = {
  uuid: UUID_CURSO,
  id: 2,
  nombre: 'Logistica de ultima milla',
  precio: 199,
  precioOferta: 149,
  status: 'active',
  stock: null,
};

const pedidoEnBase = (datos: PedidoNuevo): PedidoBase => ({
  uuid: '0192f0aa-1111-7000-8000-5f3ad2c91e77',
  subtotal: { toString: () => datos.subtotal.toFixed(2) },
  discount: { toString: () => datos.descuento.toFixed(2) },
  total: { toString: () => datos.total.toFixed(2) },
  paymentStatus: datos.estadoPago,
  receiptType: datos.comprobante.tipo,
  taxId: datos.comprobante.ruc ?? null,
  businessName: datos.comprobante.razonSocial ?? null,
  createdAt: new Date('2026-10-07T12:00:00.000Z'),
  items: datos.lineas.map((linea) => ({
    itemType: linea.tipo === 'producto' ? 'product' : 'course',
    quantity: linea.cantidad,
    price: { toString: () => linea.precio.toFixed(2) },
    product: linea.productId ? { name: 'Caja de carton' } : null,
    course: linea.courseId ? { courseId: linea.courseId, name: 'Logistica de ultima milla', thumbnailUrl: null } : null,
  })),
  payments: [{ provider: datos.metodoPago }],
});

const crearDeps = (cambios: Partial<DependenciasPedidos> = {}): DependenciasPedidos => ({
  buscarProductos: vi.fn().mockResolvedValue([caja, silla]),
  buscarCursos: vi.fn().mockResolvedValue([curso]),
  crear: vi.fn().mockImplementation(async (datos: PedidoNuevo) => pedidoEnBase(datos)),
  buscarCliente: vi.fn().mockResolvedValue({ nombre: 'Ana Quispe', correo: 'ana@empresa.com' }),
  listarDelUsuario: vi.fn().mockResolvedValue({ filas: [], total: 0 }),
  avanceDeCursos: vi.fn().mockResolvedValue(new Map()),
  marcarCobro: vi.fn().mockResolvedValue({ uuid: 'p-1', paymentStatus: 'pagado', subtotal: 10, discount: 0, total: 10, receiptType: 'boleta', taxId: null, businessName: null, createdAt: new Date('2026-11-29T00:00:00.000Z'), items: [], payments: [] }),
  ...cambios,
});

const pedido = (
  items: PedidoInput['items'],
  metodoPago: PedidoInput['metodoPago'] = 'tarjeta',
  comprobante: PedidoInput['comprobante'] = { tipo: 'boleta' }
) => ({
  metodoPago,
  items,
  comprobante,
});

/** Aviso de mentira que apunta lo que se mando, para poder comprobarlo. */
const crearAviso = () => {
  const enviados: { codigo: string; correo: string; texto: string }[] = [];
  return {
    enviados,
    aviso: {
      nuevo: vi.fn(async (pedidoPublico, cliente) => {
        enviados.push({
          codigo: pedidoPublico.codigo,
          correo: cliente.correo,
          texto: textoParaElCliente(pedidoPublico, cliente.nombre),
        });
      }),
    },
  };
};

describe('pedidos: crear', () => {
  it('cobra el precio de la base, no el que manda el navegador', async () => {
    const deps = crearDeps();
    const servicio = crearServicioPedidos(deps);

    const resultado = await servicio.crear(
      // El cliente podria mandar cualquier precio: aqui ni se mira
      pedido([{ tipo: 'producto', uuid: UUID_CAJA, cantidad: 2, precio: 1 } as never]),
      4
    );

    expect(resultado.subtotal).toBe(51.8);
    expect(resultado.descuento).toBe(12);
    expect(resultado.total).toBe(39.8);
    expect(resultado.items[0]).toMatchObject({ cantidad: 2, precio: 19.9, total: 39.8 });
  });

  it('suma productos y cursos en el mismo pedido', async () => {
    const servicio = crearServicioPedidos(crearDeps());

    const resultado = await servicio.crear(
      pedido([
        { tipo: 'producto', uuid: UUID_SILLA, cantidad: 1 },
        { tipo: 'curso', uuid: UUID_CURSO, cantidad: 1 },
      ]),
      4
    );

    // 100 sin oferta + 199 con 50 de descuento
    expect(resultado.subtotal).toBe(299);
    expect(resultado.descuento).toBe(50);
    expect(resultado.total).toBe(249);
    expect(resultado.items).toHaveLength(2);
  });

  it('guarda el pedido con el usuario de la sesion y el metodo de pago', async () => {
    const deps = crearDeps();
    const servicio = crearServicioPedidos(deps);

    await servicio.crear(pedido([{ tipo: 'producto', uuid: UUID_CAJA, cantidad: 1 }], 'yape'), 7);

    expect(deps.crear).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 7, metodoPago: 'yape' })
    );
  });

  // Decir "tarjeta" bastaba para quedar pagado sin que entrara un sol. El estado
  // del cobro no lo decide quien compra, lo confirma el servidor.
  it.each(['tarjeta', 'yape', 'whatsapp'] as const)(
    'pagando con %s el pedido nace pendiente de cobro',
    async (metodo) => {
      const deps = crearDeps();
      const servicio = crearServicioPedidos(deps);

      const resultado = await servicio.crear(
        pedido([{ tipo: 'producto', uuid: UUID_CAJA, cantidad: 1 }], metodo),
        4
      );

      expect(resultado.estadoPago).toBe('pendiente');
      expect(deps.crear).toHaveBeenCalledWith(
        expect.objectContaining({ estadoPago: 'pendiente' })
      );
    }
  );

  it('no deja comprar mas unidades de las que hay', async () => {
    const servicio = crearServicioPedidos(crearDeps());

    await expect(
      servicio.crear(pedido([{ tipo: 'producto', uuid: UUID_CAJA, cantidad: 6 }]), 4)
    ).rejects.toMatchObject({ statusCode: 409, message: expect.stringContaining('Solo quedan 5') });
  });

  it('rechaza lo que ya no esta publicado', async () => {
    const servicio = crearServicioPedidos(
      crearDeps({ buscarProductos: vi.fn().mockResolvedValue([{ ...caja, status: 'inactive' }]) })
    );

    await expect(
      servicio.crear(pedido([{ tipo: 'producto', uuid: UUID_CAJA, cantidad: 1 }]), 4)
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it('rechaza un articulo que ya no existe', async () => {
    const servicio = crearServicioPedidos(crearDeps({ buscarProductos: vi.fn().mockResolvedValue([]) }));

    await expect(
      servicio.crear(pedido([{ tipo: 'producto', uuid: UUID_CAJA, cantidad: 1 }]), 4)
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it('un curso es una sola inscripcion', async () => {
    const servicio = crearServicioPedidos(crearDeps());

    await expect(
      servicio.crear(pedido([{ tipo: 'curso', uuid: UUID_CURSO, cantidad: 2 }]), 4)
    ).rejects.toMatchObject({ statusCode: 422 });
  });

  it('rechaza el mismo articulo repetido en dos lineas', async () => {
    const servicio = crearServicioPedidos(crearDeps());

    await expect(
      servicio.crear(
        pedido([
          { tipo: 'producto', uuid: UUID_CAJA, cantidad: 1 },
          { tipo: 'producto', uuid: UUID_CAJA, cantidad: 1 },
        ]),
        4
      )
    ).rejects.toMatchObject({ statusCode: 422 });
  });

  it('sin sesion no se puede comprar', async () => {
    const deps = crearDeps();
    const servicio = crearServicioPedidos(deps);

    await expect(
      servicio.crear(pedido([{ tipo: 'producto', uuid: UUID_CAJA, cantidad: 1 }]), 0)
    ).rejects.toMatchObject({ statusCode: 401 });
    expect(deps.crear).not.toHaveBeenCalled();
  });

  it('no pide al catalogo lo que no hace falta', async () => {
    const deps = crearDeps();
    const servicio = crearServicioPedidos(deps);

    await servicio.crear(pedido([{ tipo: 'producto', uuid: UUID_CAJA, cantidad: 1 }]), 4);

    expect(deps.buscarProductos).toHaveBeenCalledWith([UUID_CAJA]);
    expect(deps.buscarCursos).not.toHaveBeenCalled();
  });
});

// La consulta tal como llega del esquema, con todo en su valor por defecto
const consultaMisCompras = (cambios: Partial<MisPedidosQuery> = {}): MisPedidosQuery => ({
  buscar: undefined,
  estado: 'todos',
  orden: 'recientes',
  desde: undefined,
  hasta: undefined,
  pagina: 1,
  porPagina: 6,
  ...cambios,
});

describe('pedidos: mis compras', () => {
  it('pide solo los pedidos del usuario de la sesion', async () => {
    const deps = crearDeps();
    const servicio = crearServicioPedidos(deps);

    await servicio.listarMios(7, consultaMisCompras({ pagina: 2 }));

    expect(deps.listarDelUsuario).toHaveBeenCalledWith(7, {
      buscar: undefined,
      estado: 'todos',
      orden: 'recientes',
      desde: undefined,
      hasta: undefined,
      saltar: 6,
      tomar: 6,
    });
  });

  // Los filtros se resuelven en la base: la pagina no se recorta despues
  it('traslada los filtros a la consulta de la base', async () => {
    const deps = crearDeps();

    await crearServicioPedidos(deps).listarMios(
      7,
      consultaMisCompras({
        buscar: 'ergonomia',
        estado: 'pendiente',
        orden: 'antiguos',
        desde: '2026-01-01',
        hasta: '2026-06-30',
        pagina: 3,
        porPagina: 12,
      })
    );

    expect(deps.listarDelUsuario).toHaveBeenCalledWith(7, {
      buscar: 'ergonomia',
      estado: 'pendiente',
      orden: 'antiguos',
      desde: '2026-01-01',
      hasta: '2026-06-30',
      saltar: 24,
      tomar: 12,
    });
  });

  it('la paginacion sale del total que informa la base', async () => {
    const servicio = crearServicioPedidos(
      crearDeps({ listarDelUsuario: vi.fn().mockResolvedValue({ filas: [], total: 25 }) })
    );

    const { paginacion } = await servicio.listarMios(7, consultaMisCompras({ porPagina: 6 }));

    expect(paginacion).toMatchObject({ pagina: 1, porPagina: 6, total: 25, totalPaginas: 5 });
  });

  it('devuelve cada compra con su codigo corto y su detalle', async () => {
    const guardado = pedidoEnBase({
      userId: 4,
      metodoPago: 'tarjeta',
      estadoPago: 'pagado',
      subtotal: 51.8,
      descuento: 12,
      total: 39.8,
      lineas: [{ tipo: 'producto', productId: 3, courseId: null, cantidad: 2, precio: 19.9 }],
      comprobante: { tipo: 'boleta' },
    });
    const servicio = crearServicioPedidos(
      crearDeps({ listarDelUsuario: vi.fn().mockResolvedValue({ filas: [guardado], total: 1 }) })
    );

    const { elementos, paginacion } = await servicio.listarMios(4, consultaMisCompras());

    expect(elementos[0]).toMatchObject({
      codigo: 'PED-C91E77',
      metodoPago: 'tarjeta',
      estadoPago: 'pagado',
      total: 39.8,
    });
    expect(elementos[0].items[0]).toMatchObject({ nombre: 'Caja de carton', cantidad: 2 });
    expect(paginacion.totalPaginas).toBe(1);
  });
});


describe('codigo del pedido', () => {
  it('sale del final del uuid, no de la hora de creacion', () => {
    // Dos pedidos creados en el mismo rato comparten cabecera en un uuid v7
    const primero = codigoDePedido('01a1187d-6ef3-735b-9d52-7a79a28c66b3');
    const segundo = codigoDePedido('01a1187d-9aaa-735b-9d52-111111111111');

    expect(primero).toBe('PED-8C66B3');
    expect(segundo).toBe('PED-111111');
    expect(primero).not.toBe(segundo);
  });
});

describe('marcar el cobro a mano', () => {
  // Es la unica forma de dar por cobrado algo que se pago por WhatsApp
  it('marca el pedido como pagado y deja anotado que admin lo hizo', async () => {
    const deps = crearDeps();

    await crearServicioPedidos(deps).marcarCobro('p-1', { estado: 'pagado' }, 9);

    expect(deps.marcarCobro).toHaveBeenCalledWith('p-1', {
      estado: 'pagado',
      anotacion: 'admin:9',
    });
  });

  it('guarda la referencia del comprobante cuando la dan', async () => {
    const deps = crearDeps();

    await crearServicioPedidos(deps).marcarCobro(
      'p-1',
      { estado: 'pagado', referencia: 'yape 0098' },
      9
    );

    expect(deps.marcarCobro).toHaveBeenCalledWith('p-1', {
      estado: 'pagado',
      anotacion: 'admin:9 ref:yape 0098',
    });
  });

  // Una marca equivocada regala el curso: tiene que poder deshacerse
  it('tambien puede devolver un pedido a pendiente', async () => {
    const deps = crearDeps();

    await crearServicioPedidos(deps).marcarCobro('p-1', { estado: 'pendiente' }, 9);

    expect(deps.marcarCobro).toHaveBeenCalledWith(
      'p-1',
      expect.objectContaining({ estado: 'pendiente' })
    );
  });

  it('un pedido que no existe es un 404, no un error interno', async () => {
    const deps = crearDeps({ marcarCobro: vi.fn().mockResolvedValue(null) });

    const intento = crearServicioPedidos(deps).marcarCobro('no-existe', { estado: 'pagado' }, 9);

    await expect(intento).rejects.toMatchObject({ statusCode: 404 });
  });
});


describe('constancia del pedido', () => {
  it('manda al cliente su pedido por correo', async () => {
    const { aviso, enviados } = crearAviso();
    const servicio = crearServicioPedidos(crearDeps(), aviso);

    const creado = await servicio.crear(pedido([{ tipo: 'producto', uuid: UUID_CAJA, cantidad: 2 }]), 4);

    expect(enviados).toHaveLength(1);
    expect(enviados[0].correo).toBe('ana@empresa.com');
    expect(enviados[0].codigo).toBe(creado.codigo);
  });

  it('la constancia dice que falta el envio y que no se cobra sin aceptarlo', async () => {
    const { aviso, enviados } = crearAviso();
    const servicio = crearServicioPedidos(crearDeps(), aviso);

    await servicio.crear(pedido([{ tipo: 'producto', uuid: UUID_CAJA, cantidad: 1 }]), 4);

    expect(enviados[0].texto).toMatch(/envio todavia no esta incluido/i);
    expect(enviados[0].texto).toMatch(/no se te cobra hasta que lo aceptes/i);
  });

  it('un correo caido no tumba el pedido', async () => {
    const aviso = { nuevo: vi.fn().mockRejectedValue(new Error('Resend fuera de servicio')) };
    const servicio = crearServicioPedidos(crearDeps(), aviso);

    const creado = await servicio.crear(pedido([{ tipo: 'producto', uuid: UUID_CAJA, cantidad: 1 }]), 4);

    expect(creado.codigo).toMatch(/^PED-/);
  });

  it('guarda la factura con el RUC y la razon social', async () => {
    const deps = crearDeps();
    const servicio = crearServicioPedidos(deps, crearAviso().aviso);

    const creado = await servicio.crear(
      pedido([{ tipo: 'producto', uuid: UUID_CAJA, cantidad: 1 }], 'whatsapp', {
        tipo: 'factura',
        ruc: '20601234567',
        razonSocial: 'Minera del Sur SAC',
      }),
      4
    );

    expect(creado.comprobante).toEqual({
      tipo: 'factura',
      ruc: '20601234567',
      razonSocial: 'Minera del Sur SAC',
    });
  });
});

describe('devolucion de los cursos comprados', () => {
  const consulta = { pagina: 1, porPagina: 10 } as MisPedidosQuery;

  const compraDeCurso = (compradoEl: Date): PedidoBase => ({
    ...pedidoEnBase({
      userId: 7,
      subtotal: 199,
      descuento: 0,
      total: 199,
      estadoPago: 'pagado',
      metodoPago: 'whatsapp',
      comprobante: { tipo: 'boleta' },
      lineas: [{ tipo: 'curso', courseId: 31, cantidad: 1, precio: 199 }],
    } as PedidoNuevo),
    createdAt: compradoEl,
  });

  const listar = async (
    compradoEl: Date,
    avance: { leccionesVistas: number; certificadoEmitido: boolean }
  ) => {
    const deps = crearDeps({
      listarDelUsuario: vi.fn().mockResolvedValue({ filas: [compraDeCurso(compradoEl)], total: 1 }),
      avanceDeCursos: vi.fn().mockResolvedValue(new Map([[31, avance]])),
    });
    const listado = await crearServicioPedidos(deps).listarMios(7, consulta);
    return { linea: listado.elementos[0].items[0], deps };
  };

  const haceDias = (dias: number) => new Date(Date.now() - dias * 86_400_000);

  it('dice que el curso recien comprado y sin empezar si se puede devolver', async () => {
    const { linea } = await listar(haceDias(1), { leccionesVistas: 0, certificadoEmitido: false });

    expect(linea.devolucion?.devolvible).toBe(true);
    expect(linea.devolucion?.explicacion).toContain('6 días más');
  });

  it('lo cierra en cuanto el cliente vio una parte', async () => {
    const { linea } = await listar(haceDias(1), { leccionesVistas: 1, certificadoEmitido: false });

    expect(linea.devolucion?.devolvible).toBe(false);
    expect(linea.devolucion?.motivo).toBe('contenido visto');
  });

  it('lo cierra tambien cuando ya emitio el certificado', async () => {
    const { linea } = await listar(haceDias(2), { leccionesVistas: 0, certificadoEmitido: true });

    expect(linea.devolucion?.motivo).toBe('certificado emitido');
  });

  it('lo cierra al pasar el plazo publicado', async () => {
    const { linea } = await listar(haceDias(30), { leccionesVistas: 0, certificadoEmitido: false });

    expect(linea.devolucion?.motivo).toBe('plazo vencido');
  });

  it('solo pregunta por el avance de los cursos que hay en el historial', async () => {
    const { deps } = await listar(haceDias(1), { leccionesVistas: 0, certificadoEmitido: false });

    expect(deps.avanceDeCursos).toHaveBeenCalledWith(7, [31]);
  });

  it('no consulta el avance si el historial no tiene ningun curso', async () => {
    const deps = crearDeps({
      listarDelUsuario: vi.fn().mockResolvedValue({
        filas: [
          pedidoEnBase({
            userId: 7,
            subtotal: 12.9,
            descuento: 0,
            total: 12.9,
            estadoPago: 'pendiente',
            metodoPago: 'whatsapp',
            comprobante: { tipo: 'boleta' },
            lineas: [{ tipo: 'producto', productId: 3, cantidad: 1, precio: 12.9 }],
          } as PedidoNuevo),
        ],
        total: 1,
      }),
    });

    const listado = await crearServicioPedidos(deps).listarMios(7, consulta);

    expect(deps.avanceDeCursos).not.toHaveBeenCalled();
    // Un producto no tiene regla de devolucion por avance: no se le inventa una
    expect(listado.elementos[0].items[0].devolucion).toBeNull();
  });
});
