import express, { Application } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './core/config/env';

// Import Middlewares
import { errorHandler } from './core/middlewares/error.middleware';
import { AppError } from './core/errors/AppError';

// Import OpenAPI Spec and Scalar
import { apiReference } from '@scalar/express-api-reference';
import { openApiSpec } from './core/config/openapi';

// Import Modular Routes
import { authRoutes } from './modules/auth/auth.routes';
import { catalogRoutes } from './modules/catalog/catalog.routes';
import { cartRoutes } from './modules/cart/cart.routes';
import { orderRoutes } from './modules/orders/orders.routes';
import { paymentRoutes } from './modules/payments/payments.routes';
import { lmsRoutes } from './modules/lms/lms.routes';
import { ergoRoutes } from './modules/ergo/ergo.routes';
import { uploadRoutes } from './modules/uploads/uploads.routes';
import { mediaRoutes } from './modules/media/media.routes';
import { postsRoutes } from './modules/posts/posts.routes';
import { cotizacionesRoutes } from './modules/cotizaciones/cotizaciones.routes';
import { reclamosRoutes } from './modules/reclamos/reclamos.routes';
import { RUTA_PUBLICA_UPLOADS } from './modules/uploads/uploads.service';

const app: Application = express();

// Detras de un proxy (Nginx, balanceador) la IP real llega en X-Forwarded-For.
// Solo se confia en el numero de saltos configurado, para que nadie la falsifique.
app.set('trust proxy', env.TRUST_PROXY);
// No anunciar que el servidor es Express
app.disable('x-powered-by');

// Security Middlewares
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:", "https://*"],
        connectSrc: ["'self'", "https://cdn.jsdelivr.net", "https://api.scalar.com"],
      },
    },
  })
);
// Solo se aceptan peticiones desde los origenes declarados en CORS_ORIGINS.
// Se permiten las peticiones sin origen (curl, Postman, health checks).
app.use(
  cors({
    origin: (origen, callback) => {
      if (!origen || env.CORS_ORIGINS.includes(origen)) {
        return callback(null, true);
      }
      return callback(new AppError('Origen no permitido', 403));
    },
    credentials: true,
  })
);

// Registro de peticiones: en produccion el formato estandar, con fecha y agente
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Body Parser Middleware
// Limite de tamano: un cuerpo gigante no debe poder agotar la memoria
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));

// API Routes Registration
const API_PREFIX = '/api/v1';

/**
 * Documentacion de la API (Scalar). Fuera de produccion unicamente: publicarla
 * seria regalar el mapa de todo lo que acepta el servidor. Se puede abrir en un
 * despliegue concreto poniendo API_DOCS=true.
 */
if (env.API_DOCS) {
  app.use(
    '/docs-secrets-a1b2c3d4e5f6',
    apiReference({
      spec: {
        content: openApiSpec,
      },
    })
  );
}

// Sonda de salud para comprobar que el servidor responde. En produccion no
// cuenta nada de la instalacion: solo que esta en pie.
app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    estado: 'ok',
    ...(env.NODE_ENV === 'production' ? {} : { entorno: env.NODE_ENV }),
  });
});

// Imagenes subidas desde el panel. Helmet marca por defecto los recursos como
// same-origin, y el frontend vive en otro puerto: sin esta cabecera el navegador
// descargaria la imagen pero se negaria a pintarla.
app.use(
  RUTA_PUBLICA_UPLOADS,
  (_req, res, next) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
  },
  express.static(env.UPLOADS_DIR, { index: false, maxAge: '7d' })
);

app.use(`${API_PREFIX}/auth`, authRoutes);
app.use(`${API_PREFIX}/uploads`, uploadRoutes);
app.use(`${API_PREFIX}/media`, mediaRoutes);
app.use(`${API_PREFIX}/catalog`, catalogRoutes);
app.use(`${API_PREFIX}/posts`, postsRoutes);
app.use(`${API_PREFIX}/cart`, cartRoutes);
app.use(`${API_PREFIX}/orders`, orderRoutes);
app.use(`${API_PREFIX}/cotizaciones`, cotizacionesRoutes);
app.use(`${API_PREFIX}/reclamos`, reclamosRoutes);
app.use(`${API_PREFIX}/payments`, paymentRoutes);
app.use(`${API_PREFIX}/lms`, lmsRoutes);
app.use(`${API_PREFIX}/ergo`, ergoRoutes);

// Una direccion que no existe tambien se contesta como el resto de la API:
// antes salia el HTML por defecto de Express, que delata el framework
app.use((_req, res) => {
  res.status(404).json({ success: false, error: 'La direccion solicitada no existe' });
});

// Global Error Handler
app.use(errorHandler);

export { app };
