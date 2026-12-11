import { describe, expect, it } from 'vitest';
import { crearCatalogoReal, type DependenciasCatalogo } from './catalogo.service';
import { MARCA_GENERICA, PRODUCTOS_REALES, VIDEOS_AJENOS } from './catalogo.datos';
import { PUBLICACIONES_REALES } from './catalogo.blog';

interface ProductoGuardado {
  name: string;
  brand: string | null;
  model: string | null;
  price: number;
  stock: number;
  description: string;
  status: string;
  imagen: string | null;
}

/**
 * Almacen de mentira que si guarda lo que le mandan. Hace falta asi: un doble
 * que devuelva siempre lo mismo daria por buena la idempotencia sin probarla.
 */
const crearAlmacen = () => {
  const productos: ProductoGuardado[] = [
    ...PRODUCTOS_REALES.map((producto) => ({
      name: producto.name,
      brand: 'Hycon Demo',
      model: 'DEMO-001',
      price: 29,
      stock: 12,
      description: 'Producto de demostración para el catálogo Hycon.',
      status: 'active',
      imagen: producto.imagenSiFalta ? null : 'https://images.unsplash.com/foto',
    })),
    {
      name: 'ejemplo',
      brand: null,
      model: null,
      price: 21,
      stock: 1,
      description: '',
      status: 'active',
      imagen: null,
    },
  ];

  const cursos = [
    { courseId: 1, name: 'Con video propio', status: 'active', videoUrl: 'https://youtu.be/abc12345678', lecciones: 4 },
    { courseId: 2, name: 'Sin nada', status: 'active', videoUrl: null, lecciones: 0 },
    { courseId: 3, name: 'Tampoco tiene', status: 'active', videoUrl: null, lecciones: 0 },
    { courseId: 4, name: 'Con video ajeno', status: 'active', videoUrl: `https://www.youtube.com/watch?v=${VIDEOS_AJENOS[0]}`, lecciones: 2 },
    { courseId: 5, name: 'Ejemplo', status: 'active', videoUrl: 'https://youtu.be/propio00001', lecciones: 1 },
  ];

  const publicaciones = [
    ...PUBLICACIONES_REALES.map((publicacion) => ({
      slug: publicacion.slugDemo,
      title: publicacion.title,
      excerpt: '',
      content: '<p>Artículo de demostración.</p>',
      status: 'active',
    })),
    { slug: 'demo-otra-de-relleno', title: 'Otra', excerpt: '', content: '', status: 'active' },
    { slug: 'demo-y-una-mas', title: 'Y una más', excerpt: '', content: '', status: 'active' },
  ];

  const deps: DependenciasCatalogo = {
    actualizarProducto: async (nombre, datos) => {
      const encontrados = productos.filter((producto) => producto.name === nombre);
      for (const producto of encontrados) Object.assign(producto, datos);
      return encontrados.length;
    },

    desactivarProductos: async (nombres) => {
      const bajas = productos.filter(
        (producto) =>
          nombres.some((nombre) => nombre.toLowerCase() === producto.name.toLowerCase()) &&
          producto.status === 'active'
      );
      for (const producto of bajas) producto.status = 'inactive';
      return bajas.length;
    },

    cursosActivos: async () =>
      cursos
        .filter((curso) => curso.status === 'active')
        .map(({ courseId, name, videoUrl, lecciones }) => ({ courseId, name, videoUrl, lecciones })),

    desactivarCursos: async (ids) => {
      const bajas = cursos.filter((curso) => ids.includes(curso.courseId));
      for (const curso of bajas) curso.status = 'inactive';
      return bajas.length;
    },

    productosSinImagen: async (nombres) =>
      productos.filter((producto) => nombres.includes(producto.name) && !producto.imagen).map((p) => p.name),

    agregarImagen: async (nombre, url) => {
      const producto = productos.find((candidato) => candidato.name === nombre);
      if (producto) producto.imagen = url;
    },

    actualizarPublicacion: async (slugDemo, datos) => {
      const encontradas = publicaciones.filter(
        (publicacion) => publicacion.slug === slugDemo || publicacion.slug === datos.slug
      );
      for (const publicacion of encontradas) Object.assign(publicacion, datos);
      return encontradas.length;
    },

    desactivarPublicacionesDemo: async (conservados) => {
      const bajas = publicaciones.filter(
        (publicacion) =>
          publicacion.slug.startsWith('demo-') &&
          !conservados.includes(publicacion.slug) &&
          publicacion.status === 'active'
      );
      for (const publicacion of bajas) publicacion.status = 'inactive';
      return bajas.length;
    },
  };

  return { deps, productos, cursos, publicaciones };
};

describe('catálogo real', () => {
  it('reemplaza la marca y el modelo de demostración en todos los productos', async () => {
    const almacen = crearAlmacen();
    await crearCatalogoReal(almacen.deps)();

    const reales = almacen.productos.filter((producto) => producto.name !== 'ejemplo');
    expect(reales.every((producto) => producto.brand === MARCA_GENERICA)).toBe(true);
    expect(reales.some((producto) => producto.model?.startsWith('DEMO'))).toBe(false);
  });

  it('no deja ninguna descripción que hable de demostración o de muestra', async () => {
    const almacen = crearAlmacen();
    await crearCatalogoReal(almacen.deps)();

    const sospechosas = almacen.productos.filter((producto) =>
      /demostraci|de muestra|por confirmar|ilustrativ/i.test(producto.description)
    );
    expect(sospechosas).toEqual([]);
  });

  it('informa de cada producto que no encontró en lugar de crearlo', async () => {
    const almacen = crearAlmacen();
    almacen.productos.splice(0, 1);

    const resumen = await crearCatalogoReal(almacen.deps)();

    expect(resumen.productosSinEncontrar).toEqual([PRODUCTOS_REALES[0].name]);
    expect(almacen.productos).toHaveLength(PRODUCTOS_REALES.length);
  });

  it('retira el relleno una vez y la segunda ya no cuenta nada', async () => {
    const almacen = crearAlmacen();
    const aplicar = crearCatalogoReal(almacen.deps);

    expect((await aplicar()).productosRetirados).toBe(1);
    expect((await aplicar()).productosRetirados).toBe(0);
    expect(almacen.productos.find((producto) => producto.name === 'ejemplo')?.status).toBe('inactive');
  });

  it('desactiva los cursos sin contenido, los de relleno y los de video ajeno', async () => {
    const almacen = crearAlmacen();
    const resumen = await crearCatalogoReal(almacen.deps)();

    expect(resumen.cursosDesactivados).toEqual([
      { name: 'Sin nada', motivo: 'sin contenido' },
      { name: 'Tampoco tiene', motivo: 'sin contenido' },
      { name: 'Con video ajeno', motivo: 'video de terceros' },
      { name: 'Ejemplo', motivo: 'registro de relleno' },
    ]);
  });

  it('deja en pie el curso con contenido propio', async () => {
    const almacen = crearAlmacen();
    await crearCatalogoReal(almacen.deps)();

    const enPie = almacen.cursos.filter((curso) => curso.status === 'active');
    expect(enPie.map((curso) => curso.name)).toEqual(['Con video propio']);
  });

  it('cobrar por un video de terceros no se queda publicado ni con lecciones propias', async () => {
    const almacen = crearAlmacen();
    await crearCatalogoReal(almacen.deps)();

    expect(almacen.cursos.find((curso) => curso.name === 'Con video ajeno')?.status).toBe('inactive');
  });

  it('le pone foto de referencia al producto que se creó sin ninguna', async () => {
    const almacen = crearAlmacen();
    const resumen = await crearCatalogoReal(almacen.deps)();

    expect(resumen.imagenesAgregadas).toEqual(['Caja de carton reforzada 40x40']);
    const caja = almacen.productos.find((producto) => producto.name === 'Caja de carton reforzada 40x40');
    expect(caja?.imagen).toBeTruthy();
  });

  it('no vuelve a agregar la foto si el producto ya la tiene', async () => {
    const almacen = crearAlmacen();
    const aplicar = crearCatalogoReal(almacen.deps);

    await aplicar();
    expect((await aplicar()).imagenesAgregadas).toEqual([]);
  });

  it('reescribe las publicaciones conservadas y despublica el resto', async () => {
    const almacen = crearAlmacen();
    const resumen = await crearCatalogoReal(almacen.deps)();

    expect(resumen.publicacionesReescritas).toBe(PUBLICACIONES_REALES.length);
    expect(resumen.publicacionesDesactivadas).toBe(2);

    const activas = almacen.publicaciones.filter((publicacion) => publicacion.status === 'active');
    expect(activas).toHaveLength(PUBLICACIONES_REALES.length);
    expect(activas.some((publicacion) => /demostraci/i.test(publicacion.content))).toBe(false);
    expect(activas.some((publicacion) => publicacion.slug.startsWith('demo-'))).toBe(false);
  });

  it('corrido cinco veces deja el mismo catálogo, no una copia más', async () => {
    const almacen = crearAlmacen();
    const aplicar = crearCatalogoReal(almacen.deps);

    for (let vuelta = 0; vuelta < 5; vuelta += 1) await aplicar();

    expect(almacen.productos).toHaveLength(PRODUCTOS_REALES.length + 1);
    expect(almacen.publicaciones).toHaveLength(PUBLICACIONES_REALES.length + 2);
    expect(almacen.productos.filter((producto) => producto.status === 'active')).toHaveLength(
      PRODUCTOS_REALES.length
    );
    expect(almacen.cursos.filter((curso) => curso.status === 'active')).toHaveLength(1);
    expect(almacen.productos.filter((producto) => producto.imagen)).toHaveLength(
      PRODUCTOS_REALES.length
    );
  });

  it('encuentra la publicación aunque ya tenga el slug nuevo de una corrida anterior', async () => {
    const almacen = crearAlmacen();
    const aplicar = crearCatalogoReal(almacen.deps);

    await aplicar();
    const segunda = await aplicar();

    expect(segunda.publicacionesReescritas).toBe(PUBLICACIONES_REALES.length);
  });
});

describe('datos del catálogo', () => {
  it('no repite el código de modelo entre productos', () => {
    const skus = PRODUCTOS_REALES.map((producto) => producto.sku);
    expect(new Set(skus).size).toBe(skus.length);
  });

  it('cubre el mínimo de cinco productos que pide la pasarela', () => {
    expect(PRODUCTOS_REALES.length).toBeGreaterThanOrEqual(5);
  });

  it('nunca pone un precio de oferta por encima del precio normal', () => {
    const invertidos = PRODUCTOS_REALES.filter(
      (producto) => producto.discountPrice !== null && producto.discountPrice >= producto.price
    );
    expect(invertidos).toEqual([]);
  });

  it('describe cada producto con algo más que una línea suelta', () => {
    const cortas = PRODUCTOS_REALES.filter((producto) => producto.description.length < 120);
    expect(cortas).toEqual([]);
  });

  it('deja todos los productos con stock para que se puedan pedir', () => {
    expect(PRODUCTOS_REALES.filter((producto) => producto.stock <= 0)).toEqual([]);
  });
});
