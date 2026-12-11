import { describe, expect, it, vi } from 'vitest';
import {
  codigoDeHoja,
  crearServicioReclamos,
  reclamoSchema,
  type DependenciasReclamos,
  type ReclamoBase,
} from './reclamos.service';

const guardado = (datos: Partial<ReclamoBase> = {}): ReclamoBase => ({
  complaintId: 42,
  uuid: '0192f0aa-1111-7000-8000-5f3ad2c91e77',
  fullName: 'Ana Quispe',
  documentType: 'DNI',
  documentNumber: '70123456',
  email: 'ana@correo.com',
  phone: '902665565',
  address: 'Av. Siempre Viva 123, Arequipa',
  replyBy: 'correo',
  isMinor: false,
  guardianName: null,
  guardianDocument: null,
  guardianPhone: null,
  guardianEmail: null,
  guardianAddress: null,
  itemKind: 'producto',
  itemDescription: 'Silla ergonomica',
  claimedAmount: { toString: () => '350.00' },
  orderCode: null,
  kind: 'reclamo',
  detail: 'Llego con una pata rota y nadie contesta.',
  request: 'Quiero el cambio del producto.',
  status: 'pendiente',
  answer: null,
  answeredAt: null,
  dueAt: new Date('2026-12-31T10:00:00.000Z'),
  createdAt: new Date('2026-12-10T10:00:00.000Z'),
  ...datos,
});

const crearDeps = (): DependenciasReclamos => ({
  crear: vi.fn(async () => guardado()),
  listar: vi.fn().mockResolvedValue({ filas: [], total: 0 }),
  responder: vi.fn(async () =>
    guardado({ status: 'respondido', answer: 'Lo cambiamos', answeredAt: new Date() })
  ),
});

const avisoVacio = () => ({ nuevo: vi.fn(), respondido: vi.fn() });

const datos = {
  nombre: 'Ana Quispe',
  tipoDocumento: 'DNI' as const,
  numeroDocumento: '70123456',
  correo: 'ana@correo.com',
  telefono: '902665565',
  domicilio: 'Av. Siempre Viva 123, Arequipa',
  respuestaPor: 'correo' as const,
  menorDeEdad: false,
  tipoBien: 'producto' as const,
  descripcionBien: 'Silla ergonomica',
  tipo: 'reclamo' as const,
  detalle: 'Llego con una pata rota y nadie contesta.',
  pedido: 'Quiero el cambio del producto.',
  conformidad: true as const,
};

describe('campos que exige el Anexo I', () => {
  it('acepta una hoja completa', () => {
    expect(reclamoSchema.safeParse(datos).success).toBe(true);
  });

  it.each([
    'nombre',
    'numeroDocumento',
    'correo',
    'telefono',
    'domicilio',
    'descripcionBien',
    'detalle',
    'pedido',
  ])('sin %s la hoja no se admite', (campo) => {
    const incompleta: Record<string, unknown> = { ...datos };
    delete incompleta[campo];

    expect(reclamoSchema.safeParse(incompleta).success).toBe(false);
  });

  it('sin la conformidad no se admite, porque sustituye a la firma', () => {
    expect(reclamoSchema.safeParse({ ...datos, conformidad: false }).success).toBe(false);
  });

  it('un menor de edad necesita los datos del apoderado', () => {
    const sinApoderado = reclamoSchema.safeParse({ ...datos, menorDeEdad: true });

    expect(sinApoderado.success).toBe(false);

    const conApoderado = reclamoSchema.safeParse({
      ...datos,
      menorDeEdad: true,
      apoderado: {
        nombre: 'Rosa Quispe',
        documento: '40123456',
        telefono: '902665566',
        correo: 'rosa@correo.com',
        domicilio: 'Av. Siempre Viva 123, Arequipa',
      },
    });
    expect(conApoderado.success).toBe(true);
  });

  it('distingue reclamo de queja y producto de servicio', () => {
    expect(reclamoSchema.safeParse({ ...datos, tipo: 'denuncia' }).success).toBe(false);
    expect(reclamoSchema.safeParse({ ...datos, tipoBien: 'otro' }).success).toBe(false);
    expect(reclamoSchema.safeParse({ ...datos, tipo: 'queja' }).success).toBe(true);
    expect(reclamoSchema.safeParse({ ...datos, tipoBien: 'servicio' }).success).toBe(true);
  });

  it('el detalle de una linea no basta', () => {
    expect(reclamoSchema.safeParse({ ...datos, detalle: 'malo' }).success).toBe(false);
  });
});

describe('numeracion correlativa', () => {
  it('sale de la secuencia de la base, con el mismo ancho siempre', () => {
    expect(codigoDeHoja(1)).toBe('LR-000001');
    expect(codigoDeHoja(42)).toBe('LR-000042');
    expect(codigoDeHoja(123456)).toBe('LR-123456');
  });
});

describe('registrar una hoja', () => {
  it('calcula el vencimiento a quince dias habiles de hoy', async () => {
    const deps = crearDeps();
    const servicio = crearServicioReclamos(
      deps,
      avisoVacio(),
      () => new Date('2026-12-10T10:00:00.000Z')
    );

    await servicio.crear(datos);

    expect(deps.crear).toHaveBeenCalledWith(
      expect.objectContaining({ dueAt: new Date('2026-12-31T10:00:00.000Z') })
    );
  });

  it('guarda el apoderado solo cuando el reclamante es menor', async () => {
    const deps = crearDeps();
    const servicio = crearServicioReclamos(deps, avisoVacio());
    const apoderado = {
      nombre: 'Rosa Quispe',
      documento: '40123456',
      telefono: '902665566',
      correo: 'rosa@correo.com',
      domicilio: 'Av. Siempre Viva 123, Arequipa',
    };

    await servicio.crear({ ...datos, menorDeEdad: false, apoderado });

    expect(deps.crear).toHaveBeenCalledWith(expect.objectContaining({ guardianName: null }));
  });

  it('devuelve el codigo correlativo al consumidor', async () => {
    const reclamo = await crearServicioReclamos(crearDeps(), avisoVacio()).crear(datos);

    expect(reclamo.codigo).toBe('LR-000042');
    expect(reclamo.estado).toBe('pendiente');
  });

  it('la hoja queda registrada aunque el aviso falle', async () => {
    const aviso = { nuevo: vi.fn().mockRejectedValue(new Error('Resend caido')), respondido: vi.fn() };
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const reclamo = await crearServicioReclamos(crearDeps(), aviso).crear(datos);

    expect(reclamo.codigo).toBe('LR-000042');
  });

  it('avisa al equipo y manda la copia al consumidor', async () => {
    const aviso = avisoVacio();

    await crearServicioReclamos(crearDeps(), aviso).crear(datos);

    expect(aviso.nuevo).toHaveBeenCalledWith(expect.objectContaining({ codigo: 'LR-000042' }));
  });
});

describe('responder una hoja', () => {
  it('guarda la respuesta y se la manda al consumidor', async () => {
    const deps = crearDeps();
    const aviso = avisoVacio();

    const reclamo = await crearServicioReclamos(deps, aviso).responder('uuid-1', {
      respuesta: 'Lo cambiamos esta semana',
    });

    expect(deps.responder).toHaveBeenCalledWith('uuid-1', 'Lo cambiamos esta semana');
    expect(reclamo.estado).toBe('respondido');
    expect(aviso.respondido).toHaveBeenCalled();
  });

  it('un uuid que no existe da 404', async () => {
    const deps = { ...crearDeps(), responder: vi.fn().mockResolvedValue(null) };

    await expect(
      crearServicioReclamos(deps, avisoVacio()).responder('no-existe', { respuesta: 'cualquiera' })
    ).rejects.toMatchObject({ statusCode: 404 });
  });
});
