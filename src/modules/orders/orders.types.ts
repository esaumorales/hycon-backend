import type { DecimalCompatible } from '../catalog/catalog.types';

// Lo minimo del catalogo que hace falta para cobrar: el precio sale de aqui,
// nunca de lo que mande el navegador
export interface ArticuloCobrable {
  uuid: string;
  id: number;
  nombre: string;
  precio: number;
  precioOferta: number | null;
  status: string;
  // null en los cursos: no tienen unidades
  stock: number | null;
}

export interface LineaNueva {
  tipo: 'producto' | 'curso';
  productId: number | null;
  courseId: number | null;
  cantidad: number;
  precio: number;
}

export interface PedidoNuevo {
  userId: number;
  metodoPago: string;
  estadoPago: string;
  subtotal: number;
  descuento: number;
  total: number;
  lineas: LineaNueva[];
  comprobante: { tipo: string; ruc?: string; razonSocial?: string };
}

export interface LineaBase {
  itemType: string;
  quantity: number;
  price: DecimalCompatible;
  product: { name: string; images: { imageUrl: string }[] } | null;
  course: { courseId: number; name: string; thumbnailUrl: string | null } | null;
}

export interface PedidoBase {
  uuid: string;
  subtotal: DecimalCompatible;
  discount: DecimalCompatible;
  total: DecimalCompatible;
  paymentStatus: string;
  receiptType: string;
  taxId: string | null;
  businessName: string | null;
  createdAt: Date;
  items: LineaBase[];
  payments: Array<{ provider: string }>;
}

// Forma que se expone por la API
/** Si la linea admite devolucion. Solo los cursos la traen; los productos, null */
export interface DevolucionDeLinea {
  devolvible: boolean;
  motivo: string | null;
  explicacion: string;
}

export interface LineaPublica {
  tipo: string;
  nombre: string;
  imagen: string | null;
  cantidad: number;
  precio: number;
  total: number;
  devolucion: DevolucionDeLinea | null;
}

export interface PedidoPublico {
  uuid: string;
  // Codigo corto para que el cliente lo mencione al escribirnos
  codigo: string;
  estadoPago: string;
  metodoPago: string;
  subtotal: number;
  descuento: number;
  total: number;
  createdAt: string;
  comprobante: { tipo: string; ruc: string | null; razonSocial: string | null };
  items: LineaPublica[];
}
