import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

// Las rutas se prueban sin base de datos: el servicio se sustituye
vi.mock('./reclamos.service', async (original) => {
  const real = await original<typeof import('./reclamos.service')>();
  return {
    ...real,
    reclamosService: { crear: vi.fn(), listar: vi.fn(), responder: vi.fn() },
  };
});

import { app } from '../../app';
import { firmarToken } from '../../core/utils/jwt';
import { reclamosService } from './reclamos.service';

const admin = `Bearer ${firmarToken({ userId: 1, email: 'info@hycon.lat', rol: 'ADMIN' })}`;
const cliente = `Bearer ${firmarToken({ userId: 7, email: 'ana@hycon.com', rol: 'CLIENTE' })}`;

const cuerpo = {
  nombre: 'Ana Quispe',
  tipoDocumento: 'DNI',
  numeroDocumento: '70123456',
  correo: 'ana@correo.com',
  telefono: '902665565',
  domicilio: 'Av. Siempre Viva 123, Arequipa',
  respuestaPor: 'correo',
  menorDeEdad: false,
  tipoBien: 'producto',
  descripcionBien: 'Silla ergonomica',
  tipo: 'reclamo',
  detalle: 'Llego con una pata rota y nadie contesta.',
  pedido: 'Quiero el cambio del producto.',
  conformidad: true,
};

describe('/api/v1/reclamos', () => {
  beforeEach(() => {
    vi.mocked(reclamosService.crear).mockResolvedValue({
      codigo: 'LR-000042',
      venceEn: '2026-12-31T10:00:00.000Z',
    } as never);
    vi.mocked(reclamosService.listar).mockResolvedValue({
      elementos: [],
      paginacion: { pagina: 1, porPagina: 6, total: 0, totalPaginas: 1 },
    } as never);
    vi.mocked(reclamosService.responder).mockResolvedValue({ codigo: 'LR-000042' } as never);
  });

  it('cualquiera puede registrar una hoja sin tener cuenta', async () => {
    const respuesta = await request(app).post('/api/v1/reclamos').send(cuerpo);

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.data.reclamo.codigo).toBe('LR-000042');
  });

  it('una hoja incompleta se rechaza antes de llegar al servicio', async () => {
    const { detalle, ...incompleta } = cuerpo;

    const respuesta = await request(app).post('/api/v1/reclamos').send(incompleta);

    expect(respuesta.status).toBe(422);
    expect(reclamosService.crear).not.toHaveBeenCalled();
  });

  it('sin marcar la conformidad no se registra', async () => {
    const respuesta = await request(app)
      .post('/api/v1/reclamos')
      .send({ ...cuerpo, conformidad: false });

    expect(respuesta.status).toBe(422);
    expect(reclamosService.crear).not.toHaveBeenCalled();
  });

  it('el listado es solo del panel', async () => {
    expect((await request(app).get('/api/v1/reclamos')).status).toBe(401);
    expect((await request(app).get('/api/v1/reclamos').set('Authorization', cliente)).status).toBe(
      403
    );
    expect((await request(app).get('/api/v1/reclamos').set('Authorization', admin)).status).toBe(
      200
    );
  });

  it('solo un ADMIN puede responder una hoja', async () => {
    const url = '/api/v1/reclamos/0192f0aa-1111-7000-8000-5f3ad2c91e77/respuesta';
    const respuesta = { respuesta: 'Lo cambiamos esta semana' };

    expect((await request(app).put(url).send(respuesta)).status).toBe(401);
    expect((await request(app).put(url).set('Authorization', cliente).send(respuesta)).status).toBe(
      403
    );
    expect((await request(app).put(url).set('Authorization', admin).send(respuesta)).status).toBe(
      200
    );
  });
});
