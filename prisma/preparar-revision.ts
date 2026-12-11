import { prisma } from '../src/core/database/prisma';
import { destinoActual } from '../src/core/database/destino';
import { preparacionRevision } from '../src/modules/revision/revision.service';

/**
 * Lanzador del preparado para una revision externa. La logica vive en
 * src/modules/revision para que la cubran las pruebas; aqui solo se ejecuta y
 * se imprime el resultado.
 *
 *   pnpm tsx prisma/preparar-revision.ts
 */
const principal = async () => {
  const r = await preparacionRevision.ejecutar(process.env.CORREO_REVISION);

  console.log('\nCuenta de revision lista');
  console.log(`  correo : ${r.correo}`);
  console.log(`  acceso : ${r.clave}`);
  console.log(`  pedido : ${r.pedido} ${r.pedidoCreado ? '(creado)' : '(ya existia, no se duplica)'}`);
  if (r.compra) {
    // El curso puede faltar: mientras no haya ninguno con contenido propio, el
    // pedido lleva solo producto
    const comprado = [r.compra.curso, r.compra.producto].filter(Boolean).join(' y ');
    console.log(`  compro : ${comprado} por S/ ${r.compra.total}`);
  }
  console.log(`  retirados del escaparate: ${r.retirados}`);
  console.log('\nApunta el acceso: no queda guardado en ningun sitio.\n');
};

principal()
  .catch((fallo) => {
    console.error('No se pudo preparar la revision:', fallo);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
