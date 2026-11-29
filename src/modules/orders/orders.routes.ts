import { Router } from 'express';
import { protect, restrictTo } from '../../core/middlewares/auth.middleware';
import { validate } from '../../core/middlewares/validate.middleware';
import { manejar, leerUuid, obtenerUsuarioId } from '../../core/utils/controlador';
import {
  cobroSchema,
  misPedidosQuerySchema,
  pedidoSchema,
  type CobroInput,
  type PedidoInput,
} from './orders.schema';
import { ordersService } from './orders.service';

const crear = manejar(async (req, res) => {
  const pedido = await ordersService.crear(req.body as PedidoInput, obtenerUsuarioId(req));
  res.status(201).json({ success: true, data: { pedido } });
});

// Cada quien ve solo sus compras: el usuario sale del token, nunca de la URL
const listarMios = manejar(async (req, res) => {
  const consulta = misPedidosQuerySchema.parse(req.query);
  const { elementos, paginacion } = await ordersService.listarMios(
    obtenerUsuarioId(req),
    consulta
  );
  res.status(200).json({ success: true, data: { pedidos: elementos, paginacion } });
});

// Lo que se cobro fuera del sistema lo confirma un ADMIN, nunca quien compra
const marcarCobro = manejar(async (req, res) => {
  const pedido = await ordersService.marcarCobro(
    leerUuid(req),
    req.body as CobroInput,
    obtenerUsuarioId(req)
  );
  res.status(200).json({ success: true, data: { pedido } });
});

const router = Router();

router.get('/mios', protect, listarMios);
router.post('/', protect, validate(pedidoSchema), crear);
router.put('/:uuid/cobro', protect, restrictTo('ADMIN'), validate(cobroSchema), marcarCobro);

export { router as orderRoutes };
