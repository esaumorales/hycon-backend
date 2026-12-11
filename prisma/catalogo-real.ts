import { prisma } from '../src/core/database/prisma';
import { destinoActual } from '../src/core/database/destino';
import { catalogoReal } from '../src/modules/catalogo/catalogo.service';

/**
 * Convierte el catalogo de demostracion en uno real. Se corre a mano al
 * desplegar; la logica y sus pruebas viven en src/modules/catalogo.
 */
console.log(`Base de datos: ${destinoActual()}\n`);

catalogoReal()
  .then((resumen) => {
    console.log(`Productos actualizados: ${resumen.productosActualizados}`);
    console.log(`Productos retirados: ${resumen.productosRetirados}`);
    console.log(`Publicaciones reescritas: ${resumen.publicacionesReescritas}`);
    console.log(`Publicaciones despublicadas: ${resumen.publicacionesDesactivadas}`);
    console.log(`Fotos de referencia agregadas: ${resumen.imagenesAgregadas.length}`);
    console.log(`Cursos desactivados: ${resumen.cursosDesactivados.length}`);
    for (const baja of resumen.cursosDesactivados) console.log(`  - ${baja.name} (${baja.motivo})`);

    if (resumen.productosSinEncontrar.length > 0) {
      console.log('\nNo estaban en la base y no se crearon:');
      for (const nombre of resumen.productosSinEncontrar) console.log(`  - ${nombre}`);
    }
  })
  .catch((fallo) => {
    console.error('No se pudo aplicar el catálogo real', fallo);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
