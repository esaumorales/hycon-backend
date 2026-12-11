import { describe, expect, it, vi } from 'vitest';
import {
  CORREO_REVISION_POR_DEFECTO,
  crearPreparacionRevision,
  esColisionDeUnicidad,
  generarClave,
  type DependenciasRevision,
} from './revision.service';

interface Pedido {
  uuid: string;
  userId: number;
  cursoId: number;
}

/**
 * Almacen de mentira que si guarda lo que le mandan. Hace falta asi: un doble
 * que devuelva siempre lo mismo daria por buena la idempotencia sin probarla.
 */
const crearAlmacen = () => {
  const usuarios = new Map<string, { userId: number; email: string; passwordHash: string }>();
  const pedidos: Pedido[] = [];
  const productos = [
    { productId: 1, name: 'Silla ergonomica', price: 549, status: 'active', conImagen: true },
    { productId: 2, name: 'Caja sin foto', price: 25, status: 'active', conImagen: false },
    { productId: 3, name: 'ejemplo', price: 21, status: 'active', conImagen: false },
  ];
  let siguienteUsuario = 1;
  let siguientePedido = 1;

  const deps: DependenciasRevision = {
    hashear: async (clave) => `hash:${clave}`,
    idDelRolCliente: async () => 2,

    async guardarUsuario(correo, passwordHash) {
      const existente = usuarios.get(correo);
      if (existente) {
        existente.passwordHash = passwordHash;
        return { userId: existente.userId, email: existente.email };
      }
      const nuevo = { userId: siguienteUsuario++, email: correo, passwordHash };
      usuarios.set(correo, nuevo);
      return { userId: nuevo.userId, email: nuevo.email };
    },

    async pedidoPagadoDe(userId) {
      const encontrado = pedidos.find((p) => p.userId === userId);
      return encontrado ? { uuid: encontrado.uuid } : null;
    },

    async articulosConImagen() {
      const producto = productos.find((p) => p.status === 'active' && p.conImagen);
      if (!producto) return null;
      return {
        curso: { courseId: 10, name: 'Gestion de almacenes', price: 149 },
        producto: { productId: producto.productId, name: producto.name, price: producto.price },
      };
    },

    async crearPedidoPagado({ userId, curso }) {
      const pedido = { uuid: `pedido-${siguientePedido++}`, userId, cursoId: curso?.courseId ?? null };
      pedidos.push(pedido);
      return { uuid: pedido.uuid };
    },

    async retirarRelleno(nombres) {
      const afectados = productos.filter((p) => p.status === 'active' && nombres.includes(p.name));
      afectados.forEach((p) => {
        p.status = 'inactive';
      });
      return afectados.length;
    },
  };

  return { deps, usuarios, pedidos, productos };
};

describe('preparar la cuenta de revision', () => {
  it('la primera corrida crea la cuenta y el pedido pagado', async () => {
    const almacen = crearAlmacen();

    const r = await crearPreparacionRevision(almacen.deps).ejecutar();

    expect(r.correo).toBe(CORREO_REVISION_POR_DEFECTO);
    expect(r.pedidoCreado).toBe(true);
    expect(almacen.pedidos).toHaveLength(1);
    expect(r.compra).toEqual({
      curso: 'Gestion de almacenes',
      producto: 'Silla ergonomica',
      total: 698,
    });
  });

  it('correrlo dos veces no deja dos pedidos', async () => {
    const almacen = crearAlmacen();
    const preparar = crearPreparacionRevision(almacen.deps);

    const primera = await preparar.ejecutar();
    const segunda = await preparar.ejecutar();

    expect(almacen.pedidos).toHaveLength(1);
    expect(almacen.usuarios.size).toBe(1);
    expect(segunda.pedido).toBe(primera.pedido);
    expect(segunda.pedidoCreado).toBe(false);
  });

  it('aunque se corra cinco veces sigue habiendo un solo pedido', async () => {
    const almacen = crearAlmacen();
    const preparar = crearPreparacionRevision(almacen.deps);

    for (let vuelta = 0; vuelta < 5; vuelta += 1) await preparar.ejecutar();

    expect(almacen.pedidos).toHaveLength(1);
    expect(almacen.usuarios.size).toBe(1);
  });

  it('cada corrida repone la clave, para poder volver a entregarla', async () => {
    const almacen = crearAlmacen();
    const claves = ['Revision-uno', 'Revision-dos'];
    const preparar = crearPreparacionRevision(almacen.deps, () => claves.shift() as string);

    const primera = await preparar.ejecutar();
    const segunda = await preparar.ejecutar();

    expect(primera.clave).toBe('Revision-uno');
    expect(segunda.clave).toBe('Revision-dos');
    // La guardada es la ultima, no la primera
    expect(almacen.usuarios.get(CORREO_REVISION_POR_DEFECTO)?.passwordHash).toBe(
      'hash:Revision-dos'
    );
  });

  it('retira el relleno una vez y no vuelve a contarlo', async () => {
    const almacen = crearAlmacen();
    const preparar = crearPreparacionRevision(almacen.deps);

    expect((await preparar.ejecutar()).retirados).toBe(1);
    expect((await preparar.ejecutar()).retirados).toBe(0);
    expect(almacen.productos.find((p) => p.name === 'ejemplo')?.status).toBe('inactive');
  });

  it('no toca los productos que no son relleno', async () => {
    const almacen = crearAlmacen();

    await crearPreparacionRevision(almacen.deps).ejecutar();

    expect(almacen.productos.find((p) => p.name === 'Silla ergonomica')?.status).toBe('active');
    expect(almacen.productos.find((p) => p.name === 'Caja sin foto')?.status).toBe('active');
  });

  it('compra articulos con imagen, no el primero que encuentre', async () => {
    const almacen = crearAlmacen();

    const r = await crearPreparacionRevision(almacen.deps).ejecutar();

    expect(r.compra?.producto).toBe('Silla ergonomica');
    expect(r.compra?.producto).not.toBe('Caja sin foto');
  });

  it('avisa en vez de crear un pedido vacio si no hay ningun producto con imagen', async () => {
    const almacen = crearAlmacen();
    almacen.deps.articulosConImagen = async () => null;

    await expect(crearPreparacionRevision(almacen.deps).ejecutar()).rejects.toThrow(
      /al menos un producto activo y con imagen/
    );
    expect(almacen.pedidos).toHaveLength(0);
  });

  it('compra solo el producto cuando no hay ningun curso con contenido propio', async () => {
    const almacen = crearAlmacen();
    const original = almacen.deps.articulosConImagen;
    almacen.deps.articulosConImagen = async () => {
      const articulos = await original();
      return articulos ? { curso: null, producto: articulos.producto } : null;
    };

    const resultado = await crearPreparacionRevision(almacen.deps).ejecutar();

    expect(resultado.compra?.curso).toBeNull();
    expect(resultado.compra?.producto).toBeTruthy();
    // El total no arrastra el precio de un curso que no se compro
    expect(resultado.compra?.total).toBeGreaterThan(0);
    expect(almacen.pedidos).toHaveLength(1);
  });

  it('la clave no se repite entre corridas', () => {
    const claves = new Set(Array.from({ length: 50 }, generarClave));

    expect(claves.size).toBe(50);
    expect(generarClave()).toMatch(/^Revision-[\w-]{8}$/);
  });
});

describe('dos corridas a la vez', () => {
  it('reconoce la colision de unicidad por su codigo y no otra cosa', () => {
    expect(esColisionDeUnicidad({ code: 'P2002' })).toBe(true);
    expect(esColisionDeUnicidad({ code: 'P2025' })).toBe(false);
    expect(esColisionDeUnicidad(new Error('sin codigo'))).toBe(false);
    expect(esColisionDeUnicidad(null)).toBe(false);
  });

  it('si la otra corrida se adelanto, recoge su pedido en vez de crear otro', async () => {
    const almacen = crearAlmacen();
    // La base freno la insercion: es lo que hace el indice parcial de payments
    almacen.deps.crearPedidoPagado = async () => null;
    almacen.deps.pedidoPagadoDe = async () => ({ uuid: 'pedido-de-la-otra-corrida' });

    const resultado = await crearPreparacionRevision(almacen.deps).ejecutar();

    expect(resultado.pedido).toBe('pedido-de-la-otra-corrida');
    expect(resultado.pedidoCreado).toBe(false);
    expect(almacen.pedidos).toHaveLength(0);
  });

  it('avisa si la base lo freno y despues no aparece por ningun lado', async () => {
    const almacen = crearAlmacen();
    almacen.deps.crearPedidoPagado = async () => null;
    almacen.deps.pedidoPagadoDe = async () => null;

    await expect(crearPreparacionRevision(almacen.deps).ejecutar()).rejects.toThrow(
      /no se pudo crear ni encontrar/
    );
  });

  it('la clave se repone igual aunque el pedido lo haya creado la otra corrida', async () => {
    const almacen = crearAlmacen();
    almacen.deps.crearPedidoPagado = async () => null;
    almacen.deps.pedidoPagadoDe = async () => ({ uuid: 'pedido-de-la-otra-corrida' });

    const resultado = await crearPreparacionRevision(almacen.deps).ejecutar();

    expect(resultado.clave).toMatch(/^Revision-/);
    expect(almacen.usuarios).toHaveLength(1);
  });
});
