import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { protect, restrictTo } from '../../core/middlewares/auth.middleware';
import { validate } from '../../core/middlewares/validate.middleware';
import { leerUuid, manejar } from '../../core/utils/controlador';
import { listadoQuerySchema } from '../catalog/catalog.schema';
import {
  reclamoSchema,
  reclamosService,
  respuestaSchema,
  type ReclamoInput,
  type RespuestaInput,
} from './reclamos.service';

/**
 * El libro es publico y no puede pedir cuenta: condicionar un reclamo a
 * registrarse seria negarlo. Se limita por IP solo para que no sirva de buzon
 * de spam, con margen de sobra para quien reclama de verdad.
 */
const limitePorIp = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      success: false,
      error: 'Ya registraste varias hojas. Espera un momento o escribenos directamente',
    });
  },
});

const crear = manejar(async (req, res) => {
  const reclamo = await reclamosService.crear(req.body as ReclamoInput);
  res.status(201).json({ success: true, data: { reclamo } });
});

const listar = manejar(async (req, res) => {
  const { pagina, porPagina } = listadoQuerySchema.parse(req.query);
  const { elementos, paginacion } = await reclamosService.listar({ pagina, porPagina });
  res.status(200).json({ success: true, data: { reclamos: elementos, paginacion } });
});

const responder = manejar(async (req, res) => {
  const reclamo = await reclamosService.responder(leerUuid(req), req.body as RespuestaInput);
  res.status(200).json({ success: true, data: { reclamo } });
});

const router = Router();

router.post('/', limitePorIp, validate(reclamoSchema), crear);
router.get('/', protect, restrictTo('ADMIN'), listar);
router.put('/:uuid/respuesta', protect, restrictTo('ADMIN'), validate(respuestaSchema), responder);

export { router as reclamosRoutes };
