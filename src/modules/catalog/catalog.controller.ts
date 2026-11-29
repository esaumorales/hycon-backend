import { AppError } from '../../core/errors/AppError';
import type { Request } from 'express';
import { leerUuid, manejar, obtenerUsuarioId as obtenerOwnerId } from '../../core/utils/controlador';
import { catalogService } from './catalog.service';
import { AGENCIAS_ENVIO } from './catalog.constants';
import { listadoQuerySchema } from './catalog.schema';
import { leccionesService } from './lecciones.service';
import type { CursoInput, ProductoInput } from './catalog.schema';
import type { LeccionInput, OrdenLeccionesInput } from './lecciones.schema';

// Los parametros invalidos de la URL no rompen la peticion: caen a su valor por defecto
const leerListado = (req: Request) => {
  const resultado = listadoQuerySchema.safeParse(req.query);
  if (!resultado.success) throw new AppError(resultado.error.issues[0].message, 400);

  // Lo oculto es solo para el panel. El estado lo pedia cualquiera por la URL, asi
  // que un visitante veia los productos y cursos retirados del catalogo.
  const esAdmin = req.usuario?.rol === 'ADMIN';
  return { ...resultado.data, estado: esAdmin ? resultado.data.estado : 'active' };
};

export const listarAgencias = manejar(async (_req, res) => {
  res.status(200).json({ success: true, data: { agencias: AGENCIAS_ENVIO } });
});

export const listarProductos = manejar(async (req, res) => {
  const { elementos, paginacion } = await catalogService.listarProductos(leerListado(req));
  res.status(200).json({ success: true, data: { productos: elementos, paginacion } });
});

// Opciones de los desplegables de filtro del catalogo
export const listarAtributosProductos = manejar(async (_req, res) => {
  const atributos = await catalogService.atributosProductos();
  res.status(200).json({ success: true, data: { atributos } });
});

export const obtenerProducto = manejar(async (req, res) => {
  const producto = await catalogService.obtenerProducto(leerUuid(req));
  res.status(200).json({ success: true, data: { producto } });
});

export const crearProducto = manejar(async (req, res) => {
  const producto = await catalogService.crearProducto(
    req.body as ProductoInput,
    obtenerOwnerId(req)
  );
  res.status(201).json({ success: true, data: { producto } });
});

export const actualizarProducto = manejar(async (req, res) => {
  const producto = await catalogService.actualizarProducto(leerUuid(req), req.body as ProductoInput);
  res.status(200).json({ success: true, data: { producto } });
});

export const eliminarProducto = manejar(async (req, res) => {
  await catalogService.eliminarProducto(leerUuid(req));
  res.status(204).end();
});

export const listarCursos = manejar(async (req, res) => {
  const { elementos, paginacion } = await catalogService.listarCursos(leerListado(req));
  res.status(200).json({ success: true, data: { cursos: elementos, paginacion } });
});

export const obtenerCurso = manejar(async (req, res) => {
  const curso = await catalogService.obtenerCurso(leerUuid(req));
  res.status(200).json({ success: true, data: { curso } });
});

export const crearCurso = manejar(async (req, res) => {
  const curso = await catalogService.crearCurso(req.body as CursoInput, obtenerOwnerId(req));
  res.status(201).json({ success: true, data: { curso } });
});

export const actualizarCurso = manejar(async (req, res) => {
  const curso = await catalogService.actualizarCurso(leerUuid(req), req.body as CursoInput);
  res.status(200).json({ success: true, data: { curso } });
});

export const eliminarCurso = manejar(async (req, res) => {
  await catalogService.eliminarCurso(leerUuid(req));
  res.status(204).end();
});

export const listarLecciones = manejar(async (req, res) => {
  // Si viene con sesion se le muestran los videos que ya compro
  const temario = await leccionesService.listarPublicas(leerUuid(req), req.usuario?.userId);
  res.status(200).json({ success: true, data: { temario } });
});

export const listarLeccionesAdmin = manejar(async (req, res) => {
  const temario = await leccionesService.listarParaAdmin(leerUuid(req));
  res.status(200).json({ success: true, data: { temario } });
});

export const crearLeccion = manejar(async (req, res) => {
  const leccion = await leccionesService.crear(leerUuid(req), req.body as LeccionInput);
  res.status(201).json({ success: true, data: { leccion } });
});

export const actualizarLeccion = manejar(async (req, res) => {
  const leccion = await leccionesService.actualizar(
    leerUuid(req),
    String(req.params.leccionUuid ?? ''),
    req.body as LeccionInput
  );
  res.status(200).json({ success: true, data: { leccion } });
});

export const eliminarLeccion = manejar(async (req, res) => {
  await leccionesService.eliminar(leerUuid(req), String(req.params.leccionUuid ?? ''));
  res.status(204).end();
});

export const reordenarLecciones = manejar(async (req, res) => {
  const { orden } = req.body as OrdenLeccionesInput;
  const temario = await leccionesService.reordenar(leerUuid(req), orden);
  res.status(200).json({ success: true, data: { temario } });
});
