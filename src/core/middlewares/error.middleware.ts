import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError, ErrorDemasiadosIntentos } from '../errors/AppError';
import { comoAppError, SEGUNDOS_REINTENTO } from '../errors/errores-prisma';

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  // Express reconoce el manejador de errores por tener cuatro parametros
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
) => {
  if (err instanceof ErrorDemasiadosIntentos) {
    res.setHeader('Retry-After', String(err.reintentarEnSegundos));
    res.status(429).json({
      success: false,
      error: err.message,
      reintentarEnSegundos: err.reintentarEnSegundos,
    });
    return;
  }

  // Un fallo de base de datos se traduce aqui una sola vez, no en cada endpoint
  /**
   * Un filtro mal formado en la URL (?desde=2026-06-30&hasta=2026-01-01) es un
   * error de quien pregunta, no del servidor. El cuerpo lo valida antes el
   * middleware de validacion, que responde 422.
   */
  if (err instanceof ZodError) {
    const primero = err.issues[0];
    const campo = primero?.path.join('.');
    res.status(400).json({
      success: false,
      error: campo ? `${campo}: ${primero.message}` : (primero?.message ?? 'Consulta invalida'),
    });
    return;
  }

  const deLaBase = err instanceof AppError ? null : comoAppError(err);
  if (deLaBase) {
    console.error('Error de base de datos:', err);
    if (deLaBase.statusCode === 503) res.setHeader('Retry-After', String(SEGUNDOS_REINTENTO));
    res.status(deLaBase.statusCode).json({ success: false, error: deLaBase.message });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({ success: false, error: err.message });
    return;
  }

  /**
   * Lo que no estaba previsto se registra entero en el servidor y al cliente le
   * llega una sola frase. Antes, en desarrollo, salia el mensaje crudo del
   * driver: rutas del contenedor y trozos del codigo fuente para cualquiera que
   * llamara a la API. Un despliegue con la variable mal puesta lo publicaba.
   */
  console.error('Error no controlado:', err);
  res.status(500).json({
    success: false,
    error: 'Ocurrio un error interno. Intentalo mas tarde',
  });
};
