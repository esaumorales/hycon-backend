import { prisma } from '../../core/database/prisma';
import {
  CURSOS_A_RETIRAR,
  MARCA_GENERICA,
  PRODUCTOS_A_RETIRAR,
  PRODUCTOS_REALES,
  VIDEOS_AJENOS,
  type ProductoReal,
} from './catalogo.datos';
import { PUBLICACIONES_REALES, PREFIJO_DEMO } from './catalogo.blog';

export interface CursoActivo {
  courseId: number;
  name: string;
  videoUrl: string | null;
  lecciones: number;
}

export interface BajaDeCurso {
  name: string;
  motivo: 'sin contenido' | 'video de terceros' | 'registro de relleno';
}

export interface DependenciasCatalogo {
  actualizarProducto: (nombre: string, datos: DatosProducto) => Promise<number>;
  desactivarProductos: (nombres: string[]) => Promise<number>;
  cursosActivos: () => Promise<CursoActivo[]>;
  desactivarCursos: (ids: number[]) => Promise<number>;
  productosSinImagen: (nombres: string[]) => Promise<string[]>;
  agregarImagen: (nombre: string, url: string) => Promise<void>;
  actualizarPublicacion: (slugDemo: string, datos: DatosPublicacion) => Promise<number>;
  desactivarPublicacionesDemo: (slugsConservados: string[]) => Promise<number>;
}

export interface DatosProducto {
  brand: string;
  model: string;
  price: number;
  discountPrice: number | null;
  stock: number;
  description: string;
}

export interface DatosPublicacion {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
}

/** Por que se baja un curso, o null si se queda */
export const motivoDeBaja = (curso: CursoActivo): BajaDeCurso['motivo'] | null => {
  if (CURSOS_A_RETIRAR.includes(curso.name.trim().toLowerCase())) return 'registro de relleno';
  if (VIDEOS_AJENOS.some((id) => curso.videoUrl?.includes(id))) return 'video de terceros';
  if (!curso.videoUrl && curso.lecciones === 0) return 'sin contenido';
  return null;
};

const aDatos = (producto: ProductoReal): DatosProducto => ({
  brand: MARCA_GENERICA,
  model: producto.sku,
  price: producto.price,
  discountPrice: producto.discountPrice,
  stock: producto.stock,
  description: producto.description,
});

export interface ResumenCatalogo {
  productosActualizados: number;
  productosSinEncontrar: string[];
  productosRetirados: number;
  cursosDesactivados: BajaDeCurso[];
  imagenesAgregadas: string[];
  publicacionesReescritas: number;
  publicacionesDesactivadas: number;
}

/**
 * Convierte el catalogo de demostracion en uno real.
 *
 * Es idempotente porque solo escribe valores finales: correrlo dos veces deja
 * exactamente el mismo catalogo, no una copia mas.
 */
export const crearCatalogoReal = (deps: DependenciasCatalogo) => async (): Promise<ResumenCatalogo> => {
  let productosActualizados = 0;
  const productosSinEncontrar: string[] = [];

  for (const producto of PRODUCTOS_REALES) {
    const tocados = await deps.actualizarProducto(producto.name, aDatos(producto));
    if (tocados > 0) productosActualizados += tocados;
    else productosSinEncontrar.push(producto.name);
  }

  const productosRetirados = await deps.desactivarProductos(PRODUCTOS_A_RETIRAR);

  // Un curso sin contenido se puede comprar y no entrega nada, y uno montado
  // sobre un video ajeno cobra por material de otros. Los dos se desactivan
  // hasta que haya contenido propio; el registro queda, no se borra
  const activos = await deps.cursosActivos();
  const bajas = activos
    .map((curso) => ({ curso, motivo: motivoDeBaja(curso) }))
    .filter((baja): baja is { curso: CursoActivo; motivo: BajaDeCurso['motivo'] } => baja.motivo !== null);
  if (bajas.length > 0) await deps.desactivarCursos(bajas.map(({ curso }) => curso.courseId));

  // Los productos creados a mano se quedaron sin foto, y la pasarela la exige
  const conFoto = PRODUCTOS_REALES.filter((producto) => producto.imagenSiFalta);
  const sinImagen = await deps.productosSinImagen(conFoto.map((producto) => producto.name));
  for (const nombre of sinImagen) {
    const producto = conFoto.find((candidato) => candidato.name === nombre);
    if (producto?.imagenSiFalta) await deps.agregarImagen(nombre, producto.imagenSiFalta);
  }

  let publicacionesReescritas = 0;
  for (const publicacion of PUBLICACIONES_REALES) {
    publicacionesReescritas += await deps.actualizarPublicacion(publicacion.slugDemo, {
      slug: publicacion.slug,
      title: publicacion.title,
      excerpt: publicacion.excerpt,
      content: publicacion.content,
    });
  }

  const publicacionesDesactivadas = await deps.desactivarPublicacionesDemo(
    PUBLICACIONES_REALES.map((publicacion) => publicacion.slug)
  );

  return {
    productosActualizados,
    productosSinEncontrar,
    productosRetirados,
    cursosDesactivados: bajas.map(({ curso, motivo }) => ({ name: curso.name, motivo })),
    imagenesAgregadas: sinImagen,
    publicacionesReescritas,
    publicacionesDesactivadas,
  };
};

const dependenciasReales: DependenciasCatalogo = {
  actualizarProducto: async (nombre, datos) => {
    const { count } = await prisma.product.updateMany({ where: { name: nombre }, data: datos });
    return count;
  },

  desactivarProductos: async (nombres) => {
    const { count } = await prisma.product.updateMany({
      where: { name: { in: nombres, mode: 'insensitive' }, status: 'active' },
      data: { status: 'inactive' },
    });
    return count;
  },

  cursosActivos: async () => {
    const cursos = await prisma.course.findMany({
      where: { status: 'active' },
      select: { courseId: true, name: true, videoUrl: true, _count: { select: { lessons: true } } },
      orderBy: { name: 'asc' },
    });
    return cursos.map(({ _count, ...curso }) => ({ ...curso, lecciones: _count.lessons }));
  },

  desactivarCursos: async (ids) => {
    const { count } = await prisma.course.updateMany({
      where: { courseId: { in: ids } },
      data: { status: 'inactive' },
    });
    return count;
  },

  productosSinImagen: async (nombres) => {
    const productos = await prisma.product.findMany({
      where: { name: { in: nombres }, images: { none: {} } },
      select: { name: true },
    });
    return productos.map((producto) => producto.name);
  },

  agregarImagen: async (nombre, url) => {
    const producto = await prisma.product.findFirst({
      where: { name: nombre },
      select: { productId: true },
    });
    if (!producto) return;
    await prisma.productImage.create({
      data: { productId: producto.productId, imageUrl: url, isThumbnail: true, sortOrder: 0 },
    });
  },

  actualizarPublicacion: async (slugDemo, datos) => {
    // Puede estar con el slug viejo o con el nuevo, si ya se corrio antes
    const { count } = await prisma.post.updateMany({
      where: { slug: { in: [slugDemo, datos.slug] } },
      data: datos,
    });
    return count;
  },

  desactivarPublicacionesDemo: async (slugsConservados) => {
    const { count } = await prisma.post.updateMany({
      where: {
        slug: { startsWith: PREFIJO_DEMO },
        NOT: { slug: { in: slugsConservados } },
        status: 'active',
      },
      data: { status: 'inactive' },
    });
    return count;
  },
};

export const catalogoReal = crearCatalogoReal(dependenciasReales);
