import { describe, expect, it, vi } from 'vitest';

// El acceso al contenido de pago se decide en una sola condicion de consulta:
// que el pedido del usuario este cobrado. Estas pruebas vigilan esa condicion
// en los tres sitios donde se consulta, porque antes ninguno la miraba y crear
// un pedido equivalia a tener el curso.
const prisma = vi.hoisted(() => ({
  orderItem: { findFirst: vi.fn().mockResolvedValue(null), findMany: vi.fn().mockResolvedValue([]) },
  lesson: { findMany: vi.fn().mockResolvedValue([]) },
  lessonProgress: { findMany: vi.fn().mockResolvedValue([]), groupBy: vi.fn().mockResolvedValue([]) },
  certificate: { findMany: vi.fn().mockResolvedValue([]), findFirst: vi.fn().mockResolvedValue(null) },
  course: { findUnique: vi.fn().mockResolvedValue(null) },
}));

vi.mock('../../core/database/prisma', () => ({ prisma }));

const { dependenciasReales: depsLecciones } = await import('../catalog/lecciones.service');
const { dependenciasReales: depsCertificados } = await import('./certificados.service');
const { dependenciasReales: depsLms } = await import('./lms.service');

const condicionDe = (llamada: { where?: unknown }) => JSON.stringify(llamada.where ?? {});

describe('el acceso al contenido de pago exige el cobro', () => {
  it('ver las lecciones de un curso solo cuenta si el pedido esta pagado', async () => {
    await depsLecciones.comproElCurso(7, 3);

    const [{ where }] = prisma.orderItem.findFirst.mock.calls.at(-1) as [{ where: Record<string, unknown> }];
    expect(where).toMatchObject({ courseId: 3, order: { userId: 7, paymentStatus: 'pagado' } });
  });

  it('emitir el certificado solo cuenta si el pedido esta pagado', async () => {
    await depsCertificados.comproElCurso(7, 3);

    const [{ where }] = prisma.orderItem.findFirst.mock.calls.at(-1) as [{ where: Record<string, unknown> }];
    expect(where).toMatchObject({ courseId: 3, order: { userId: 7, paymentStatus: 'pagado' } });
  });

  it('mis cursos solo lista los pedidos pagados', async () => {
    await depsLms.cursosComprados(7);

    const [{ where }] = prisma.orderItem.findMany.mock.calls.at(-1) as [{ where: Record<string, unknown> }];
    expect(where).toMatchObject({ itemType: 'course', order: { userId: 7, paymentStatus: 'pagado' } });
  });

  // Si alguien quita el filtro, estas tres caen a la vez
  it('ninguna de las tres consulta solo por la existencia del pedido', () => {
    const llamadas = [
      ...prisma.orderItem.findFirst.mock.calls,
      ...prisma.orderItem.findMany.mock.calls,
    ] as { where?: unknown }[][];

    for (const [llamada] of llamadas) {
      expect(condicionDe(llamada)).toContain('pagado');
    }
  });
});
