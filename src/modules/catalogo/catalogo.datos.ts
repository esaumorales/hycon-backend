/**
 * Catalogo real de la tienda. Reemplaza los registros de demostracion, que se
 * delataban solos: marca "Hycon Demo", modelos "DEMO-030" y precios en
 * progresion aritmetica.
 *
 * Los precios son referenciales de mercado peruano y el cliente los confirma
 * antes de vender. El codigo de modelo es interno, por familia de producto.
 */
export interface ProductoReal {
  /** Nombre tal como esta guardado: es la clave para encontrarlo */
  name: string;
  sku: string;
  price: number;
  discountPrice: number | null;
  stock: number;
  description: string;
  /** Solo para los que se crearon a mano sin foto: se les pone una de referencia */
  imagenSiFalta?: string;
}

/** Mercaderia sin marca propia: es lo que es, y no se le inventa un fabricante */
export const MARCA_GENERICA = 'Genérico';

const ERGONOMIA: ProductoReal[] = [
  {
    name: 'Silla ergonómica de malla',
    sku: 'ERG-001',
    price: 549,
    discountPrice: 479,
    stock: 8,
    description:
      'Silla de oficina con respaldo de malla transpirable, apoyacabezas y apoyabrazos. La altura del asiento y la inclinación del respaldo se regulan para acompañar la postura durante la jornada. Recomendada para puestos de trabajo de ocho horas frente a pantalla.',
  },
  {
    name: 'Escritorio de altura ajustable',
    sku: 'ERG-002',
    price: 899,
    discountPrice: 799,
    stock: 5,
    description:
      'Escritorio con estructura regulable para trabajar sentado o de pie y alternar entre las dos posiciones durante el día. Soporta el peso de dos monitores, teclado y accesorios de escritorio. Alternar la postura reduce la carga sobre la espalda en puestos administrativos.',
  },
  {
    name: 'Soporte ajustable para laptop',
    sku: 'ERG-003',
    price: 119,
    discountPrice: 99,
    stock: 15,
    description:
      'Base para elevar la laptop hasta la altura de los ojos y evitar trabajar con el cuello flexionado. Deja espacio libre debajo para un teclado externo y permite que el equipo ventile mejor. Se plega para llevarla entre oficinas.',
  },
  {
    name: 'Reposapiés ajustable de oficina',
    sku: 'ERG-004',
    price: 89,
    discountPrice: null,
    stock: 12,
    description:
      'Reposapiés con inclinación regulable para apoyar los pies cuando la silla queda alta respecto al escritorio. Mantiene las rodillas en ángulo recto y quita presión de la parte posterior de los muslos. Superficie antideslizante.',
  },
  {
    name: 'Soporte de monitor regulable',
    sku: 'ERG-005',
    price: 129,
    discountPrice: 109,
    stock: 10,
    description:
      'Brazo para fijar el monitor al borde del escritorio y ajustar su altura, giro e inclinación. Libera la superficie que ocupaba la base original y permite dejar la pantalla a la distancia de un brazo, como recomienda la revisión ergonómica de un puesto.',
  },
  {
    name: 'Soporte doble para monitores',
    sku: 'ERG-006',
    price: 199,
    discountPrice: null,
    stock: 6,
    description:
      'Soporte de dos brazos independientes para trabajar con dos pantallas alineadas a la misma altura. Pensado para puestos de monitoreo, atención al cliente o control de despachos, donde hay que mirar dos sistemas a la vez.',
  },
  {
    name: 'Mouse ergonómico vertical',
    sku: 'ERG-007',
    price: 99,
    discountPrice: null,
    stock: 14,
    description:
      'Mouse de agarre vertical: la mano queda de lado, en posición neutra, en lugar de girada sobre la mesa. Es la alternativa habitual cuando aparecen molestias en la muñeca o el antebrazo por uso prolongado del mouse tradicional.',
  },
  {
    name: 'Teclado compacto de oficina',
    sku: 'ERG-008',
    price: 89,
    discountPrice: null,
    stock: 14,
    description:
      'Teclado de formato reducido, sin teclado numérico separado. Al ocupar menos ancho, el mouse queda más cerca del cuerpo y el hombro trabaja menos abierto. Recomendado junto con un soporte de laptop.',
  },
  {
    name: 'Lámpara de escritorio articulada',
    sku: 'ERG-009',
    price: 79,
    discountPrice: 69,
    stock: 10,
    description:
      'Lámpara de brazo articulado para dirigir la luz al documento sin que dé contra la pantalla. Evita el reflejo en el monitor y la diferencia brusca de iluminación entre el papel y el escritorio, una de las causas de fatiga visual en oficina.',
  },
  {
    name: 'Cojín lumbar para oficina',
    sku: 'ERG-010',
    price: 69,
    discountPrice: null,
    stock: 20,
    description:
      'Cojín de apoyo para la zona lumbar, con sujeción a la silla. Rellena el hueco entre la espalda y el respaldo para que la curva natural de la columna no se pierda al sentarse. Opción rápida cuando no se puede cambiar la silla.',
  },
  {
    name: 'Alfombrilla con apoyo de muñeca',
    sku: 'ERG-011',
    price: 34.9,
    discountPrice: null,
    stock: 25,
    description:
      'Alfombrilla para mouse con apoyo acolchado al borde, para que la muñeca descanse en lugar de quedar apoyada sobre el canto del escritorio. Base antideslizante.',
  },
  {
    name: 'Organizador de cables de escritorio',
    sku: 'ERG-012',
    price: 29.9,
    discountPrice: null,
    stock: 30,
    description:
      'Juego de canaletas y sujetadores para recoger los cables de monitor, cargador y periféricos por debajo del escritorio. Deja la superficie libre y evita tirones cuando se mueve la silla.',
  },
  {
    name: 'Mesa auxiliar de trabajo',
    sku: 'ERG-013',
    price: 279,
    discountPrice: 249,
    stock: 6,
    description:
      'Mesa complementaria para ampliar el área de trabajo, apoyar impresora o armar un punto de revisión de documentos. Estructura metálica y superficie laminada, de limpieza fácil.',
  },
];

const EMBALAJE: ProductoReal[] = [
  {
    name: 'Caja de cartón para envíos',
    sku: 'EMB-001',
    price: 12.9,
    discountPrice: 10.9,
    stock: 80,
    description:
      'Caja de cartón corrugado para preparar pedidos de tienda en línea. Resiste el manipuleo de agencia y admite relleno de protección alrededor del producto. Se vende por unidad y hay descuento por volumen: escríbenos para cotizar cantidades mayores.',
  },
  {
    name: 'Caja de carton reforzada 40x40',
    sku: 'EMB-002',
    price: 14.9,
    discountPrice: null,
    stock: 60,
    imagenSiFalta:
      'https://images.unsplash.com/photo-1624137527136-66e631bdaa0e?auto=format&fit=crop&w=1200&q=80&ixlib=rb-4.1.0',
    description:
      'Caja de 40x40 cm en cartón corrugado reforzado, para artículos de mayor peso o envíos a provincia. El refuerzo evita que las paredes cedan cuando se apilan varias cajas en el camión.',
  },
  {
    name: 'Cinta de embalaje transparente',
    sku: 'EMB-003',
    price: 8.9,
    discountPrice: null,
    stock: 120,
    description:
      'Cinta adhesiva transparente para cerrar cajas en la preparación de pedidos. Se aplica a mano o con dispensador. Confirmamos ancho y metraje disponible al coordinar el pedido.',
  },
  {
    name: 'Dispensador de cinta de embalaje',
    sku: 'EMB-004',
    price: 34.9,
    discountPrice: null,
    stock: 20,
    description:
      'Dispensador manual con mango y cuchilla para cerrar cajas de una pasada. Acelera el embalaje cuando se despachan varios pedidos seguidos y gasta menos cinta que la aplicación a mano.',
  },
  {
    name: 'Film stretch para paletizado',
    sku: 'EMB-005',
    price: 49.9,
    discountPrice: null,
    stock: 30,
    description:
      'Film plástico extensible para envolver carga sobre parihuela y que llegue como salió. Sujeta las cajas entre sí y las protege del polvo durante el transporte. Confirmamos ancho y calibre al cotizar.',
  },
  {
    name: 'Sobres acolchados para ecommerce',
    sku: 'EMB-006',
    price: 39.9,
    discountPrice: null,
    stock: 40,
    description:
      'Sobres con interior acolchado para enviar artículos pequeños que no justifican una caja: accesorios, repuestos, documentos con relieve. Se venden por paquete; dinos la cantidad y el tamaño que necesitas.',
  },
  {
    name: 'Etiquetas adhesivas para despacho',
    sku: 'EMB-007',
    price: 24.9,
    discountPrice: null,
    stock: 50,
    description:
      'Etiquetas en rollo para pegar la guía o la dirección sobre la caja. Compatibles con impresión térmica y con rotulado a mano. Indícanos la medida que usa tu impresora al pedirlas.',
  },
  {
    name: 'Bolsas de seguridad para envíos',
    sku: 'EMB-008',
    price: 34.9,
    discountPrice: null,
    stock: 45,
    description:
      'Bolsas plásticas con cierre adhesivo inviolable: una vez cerradas no se pueden abrir sin que quede la marca. Útiles para despachos donde hay que poder demostrar que el paquete llegó intacto.',
  },
  {
    name: 'Separadores de cartón corrugado',
    sku: 'EMB-009',
    price: 18.9,
    discountPrice: null,
    stock: 60,
    description:
      'Planchas y separadores de cartón para dividir el interior de una caja y que los productos no se golpeen entre sí. Sirven también como refuerzo en la base y la tapa.',
  },
  {
    name: 'Papel kraft para protección',
    sku: 'EMB-010',
    price: 29.9,
    discountPrice: null,
    stock: 35,
    description:
      'Rollo de papel kraft para rellenar el espacio libre de la caja y envolver piezas sueltas. Alternativa reciclable al plástico de burbuja en productos que no son frágiles.',
  },
  {
    name: 'Rollo de plástico burbuja',
    sku: 'EMB-011',
    price: 44.9,
    discountPrice: 39.9,
    stock: 30,
    description:
      'Plástico de burbuja en rollo para envolver artículos frágiles antes de encajarlos. Amortigua los golpes del transporte y es lo que reduce más las roturas en productos de vidrio, cerámica o electrónica.',
  },
];

const ALMACEN: ProductoReal[] = [
  {
    name: 'Caja organizadora de almacén',
    sku: 'ALM-001',
    price: 39.9,
    discountPrice: null,
    stock: 40,
    description:
      'Caja plástica con tapa para guardar insumos y repuestos en estante. Se apila y permite rotular el contenido, de modo que el inventario se revisa sin abrir cada caja.',
  },
  {
    name: 'Contenedor apilable de picking',
    sku: 'ALM-002',
    price: 42.9,
    discountPrice: null,
    stock: 35,
    description:
      'Contenedor plástico abierto para separar los artículos de cada pedido durante la preparación. Se apila vacío para ahorrar espacio y aguanta el uso diario en zona de despacho.',
  },
  {
    name: 'Estante modular para inventario',
    sku: 'ALM-003',
    price: 389,
    discountPrice: 349,
    stock: 8,
    description:
      'Estante metálico de niveles regulables para ordenar mercadería por zonas. Se arma sin soldadura y se amplía en altura o a lo largo según crezca el almacén. Capacidad de carga y medidas, al cotizar.',
  },
  {
    name: 'Carro de carga plegable',
    sku: 'ALM-004',
    price: 229,
    discountPrice: null,
    stock: 10,
    description:
      'Carro de cuatro ruedas con plataforma plegable para mover cajas dentro del almacén o hasta el vehículo de reparto. Plegado ocupa poco y evita el traslado de peso a pulso, que es donde se producen las lesiones de espalda.',
  },
  {
    name: 'Portapapeles para despacho',
    sku: 'ALM-005',
    price: 14.9,
    discountPrice: null,
    stock: 40,
    description:
      'Tablero con pinza para llevar la hoja de ruta o la lista de picking en la mano y firmar las entregas de pie. Resistente al uso en zona de carga.',
  },
];

const EQUIPOS: ProductoReal[] = [
  {
    name: 'Balanza digital de paquetería',
    sku: 'EQP-001',
    price: 189,
    discountPrice: 169,
    stock: 8,
    description:
      'Balanza digital para pesar el paquete antes de despacharlo y cotizar el envío con la agencia sin sorpresas. Pantalla con lectura en kilos y gramos, y función de tara para descontar la caja.',
  },
  {
    name: 'Lector de códigos de barras',
    sku: 'EQP-002',
    price: 169,
    discountPrice: null,
    stock: 10,
    description:
      'Lector de códigos de barras con conexión USB para registrar salidas y entradas sin teclear el código. Reduce el error de digitación, que es el que más descuadra un inventario.',
  },
  {
    name: 'Impresora térmica de etiquetas',
    sku: 'EQP-003',
    price: 429,
    discountPrice: 389,
    stock: 6,
    description:
      'Impresora térmica directa para etiquetas de despacho: no usa tinta ni tóner, solo papel térmico. Imprime la guía o el rótulo en segundos y es lo habitual en operaciones con varios envíos al día.',
  },
];

const INDUMENTARIA: ProductoReal[] = [
  {
    name: 'Guantes de trabajo para almacén',
    sku: 'IND-001',
    price: 12.9,
    discountPrice: null,
    stock: 60,
    description:
      'Guantes con palma recubierta para manipular cajas y parihuelas con mejor agarre y sin astillarse las manos. Se venden por par; consúltanos por tallas y cantidades para el equipo.',
  },
  {
    name: 'Chaleco reflectante de reparto',
    sku: 'IND-002',
    price: 24.9,
    discountPrice: null,
    stock: 40,
    description:
      'Chaleco con bandas reflectantes para el personal de reparto y de patio de maniobras. Hace visible al trabajador frente a vehículos en movimiento y es parte del equipo básico en zona de carga.',
  },
  {
    name: 'Mochila de reparto térmica',
    sku: 'IND-003',
    price: 139,
    discountPrice: 119,
    stock: 12,
    description:
      'Mochila con interior térmico para reparto en moto: mantiene la temperatura del pedido y protege el contenido de la lluvia. Estructura rígida para que la carga no se deforme en el trayecto.',
  },
];

export const PRODUCTOS_REALES: ProductoReal[] = [
  ...ERGONOMIA,
  ...EMBALAJE,
  ...ALMACEN,
  ...EQUIPOS,
  ...INDUMENTARIA,
];

/** Registros de relleno que no corresponden a nada que se venda */
export const PRODUCTOS_A_RETIRAR = ['ejemplo'];

/**
 * Videos que no son de la casa y estaban puestos como contenido de cursos de
 * pago. Un curso montado sobre uno de estos se desactiva: se estaba cobrando
 * por material de terceros.
 *
 * Q4Ykcwh5Osc es un tutorial de dropshipping del canal Adrian Saenz.
 * YXnjy5YlDwk es el videoclip oficial de Marc Anthony, "Vivir Mi Vida".
 * ywKNPTnK-Tg es un video de prueba del propio equipo.
 */
export const VIDEOS_AJENOS = ['Q4Ykcwh5Osc', 'YXnjy5YlDwk', 'ywKNPTnK-Tg'];

/** Cursos de relleno, reconocibles por el nombre */
export const CURSOS_A_RETIRAR = ['ejemplo', 'curso de prueba con video propio'];
