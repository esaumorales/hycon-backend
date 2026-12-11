/**
 * Contenido real del blog. Las publicaciones sembradas decian "Articulo de
 * demostracion" en el cuerpo, asi que se reescriben con contenido propio y el
 * resto se despublica: seis articulos de verdad valen mas que dieciocho de relleno.
 */
export interface PublicacionReal {
  /** Slug con el que quedo sembrada; es la clave para encontrarla */
  slugDemo: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
}

/** Las publicaciones de relleno se reconocen por este prefijo en el slug */
export const PREFIJO_DEMO = 'demo-';

export const PUBLICACIONES_REALES: PublicacionReal[] = [
  {
    slugDemo: 'demo-como-organizar-una-zona-de-preparacion-de-pedidos',
    slug: 'como-organizar-una-zona-de-preparacion-de-pedidos',
    title: 'Cómo organizar una zona de preparación de pedidos',
    excerpt:
      'Una mesa, tres zonas y los insumos a la mano: así se reduce el tiempo de preparación sin comprar nada nuevo.',
    content: `<p>La mayoría de los retrasos en el despacho no vienen del almacén, sino de la mesa donde se arman los pedidos. Si el operario tiene que caminar a buscar cinta, volver por una caja y después ir por la etiqueta, cada pedido suma minutos que no se recuperan.</p>
<h2>Divide la mesa en tres zonas</h2>
<p>La distribución que mejor funciona en operaciones pequeñas es la más simple: entrada, armado y salida.</p>
<ul>
<li><strong>Entrada.</strong> A la izquierda, los productos que vienen del almacén en un contenedor de picking, con la lista del pedido encima.</li>
<li><strong>Armado.</strong> En el centro, el espacio libre de trabajo. Nada se guarda aquí: se usa y se despeja.</li>
<li><strong>Salida.</strong> A la derecha, el paquete cerrado y rotulado, listo para que lo recoja la agencia.</li>
</ul>
<p>Si trabajas con operarios zurdos, invierte el sentido. Lo que importa es que el paquete avance siempre en una dirección y no cruce la mesa dos veces.</p>
<h2>Los insumos, al alcance del brazo</h2>
<p>Cinta, etiquetas, plástico de burbuja y papel kraft van en el borde posterior de la mesa o en un estante a la altura del pecho. La regla práctica: si hay que dar un paso para alcanzar algo que se usa en todos los pedidos, está mal ubicado.</p>
<p>Las cajas son la excepción, porque ocupan volumen. Déjalas debajo de la mesa o en un estante contiguo, ordenadas por tamaño y con el tamaño rotulado en el canto visible.</p>
<h2>Un lugar fijo para lo que sale mal</h2>
<p>Reserva una bandeja para los pedidos detenidos: falta stock, la dirección está incompleta, el producto llegó con falla. Sin ese lugar, el pedido problemático se queda en el centro de la mesa y bloquea el flujo del resto.</p>
<h2>Revisa la distribución después de la primera semana</h2>
<p>Monta la zona, trabájala unos días y fíjate en qué paso el operario improvisa. Ahí está el error de diseño, y casi siempre se corrige moviendo un estante, no comprando equipo.</p>`,
  },
  {
    slugDemo: 'demo-una-lista-de-revision-para-despachar-sin-olvidos',
    slug: 'lista-de-revision-para-despachar-sin-olvidos',
    title: 'Una lista de revisión para despachar sin olvidos',
    excerpt:
      'Seis puntos que se revisan antes de cerrar la caja y evitan la mayoría de los reclamos posteriores.',
    content: `<p>Un reclamo por un pedido mal despachado cuesta mucho más que el pedido: hay que atender al cliente, pagar un segundo envío y, con frecuencia, perder la venta. La forma más barata de evitarlo es revisar seis puntos antes de pasar la cinta.</p>
<h2>Antes de cerrar la caja</h2>
<ul>
<li><strong>Cantidades.</strong> Cuenta contra la lista, no de memoria. Dos unidades del mismo artículo son el error más frecuente.</li>
<li><strong>Producto correcto.</strong> Verifica el modelo o la talla, no solo el nombre. Las variantes de un mismo producto son la segunda causa de devolución.</li>
<li><strong>Estado.</strong> Mira el producto antes de envolverlo. Un golpe de almacén se detecta aquí o lo detecta el cliente.</li>
<li><strong>Protección.</strong> Sacude la caja cerrada: si el contenido se mueve, falta relleno.</li>
<li><strong>Documentación.</strong> Comprobante y guía adentro o pegados según corresponda, y la dirección completa con referencia y teléfono.</li>
<li><strong>Rótulo.</strong> Una sola etiqueta visible. Dos etiquetas de envíos distintos en la misma caja es como se pierde un paquete.</li>
</ul>
<h2>Que la lista esté a la vista</h2>
<p>Una lista guardada en un cajón no se usa. Imprímela, pégala en la pared frente a la mesa de embalaje y déjala en letra grande. El objetivo no es que el operario la lea cada vez, sino que la tenga presente las primeras semanas hasta que el orden se vuelva costumbre.</p>
<h2>Registra lo que se escapa</h2>
<p>Cuando un pedido sale con error, anota qué pasó en una hoja al lado de la mesa: fecha, pedido y qué falló. Al mes tendrás claro si el problema es de conteo, de variantes o de dirección, y podrás corregir el punto que de verdad falla en lugar de repetir la charla completa.</p>
<h2>Revisa dos veces solo lo que lo amerita</h2>
<p>La doble revisión completa de cada pedido es caro y se abandona en la primera campaña. Aplícala solo a pedidos de alto valor, a envíos a provincia y a clientes que ya reclamaron una vez.</p>`,
  },
  {
    slugDemo: 'demo-que-revisar-al-elegir-una-caja-de-envio',
    slug: 'que-revisar-al-elegir-una-caja-de-envio',
    title: 'Qué revisar al elegir una caja de envío',
    excerpt:
      'Tamaño, resistencia y espacio de relleno: tres criterios que deciden si el producto llega entero y cuánto pagas de flete.',
    content: `<p>La caja parece el detalle menor del despacho y es el que más afecta dos costos a la vez: lo que pagas de flete y lo que pierdes en roturas. Vale la pena elegirla con criterio en lugar de usar la que quedó del pedido anterior.</p>
<h2>El tamaño define el flete</h2>
<p>Las agencias cobran por peso o por volumen, el que resulte mayor. Una caja grande con un producto pequeño adentro se paga como si estuviera llena. Tener tres o cuatro tamaños de caja y usar el que corresponde baja la factura de envíos más que cualquier negociación de tarifa.</p>
<p>Al revés también tiene costo: una caja justa obliga a forzar el producto y no deja margen para el relleno.</p>
<h2>La resistencia depende del recorrido</h2>
<p>Para entrega local en el mismo día, una caja de cartón corrugado simple alcanza. Para provincia, donde el paquete se apila, se transborda y viaja horas, conviene cartón reforzado: el refuerzo evita que las paredes cedan con el peso de lo que le ponen encima.</p>
<h2>Deja espacio para proteger</h2>
<p>Calcula entre dos y tres centímetros libres alrededor del producto para el material de protección. Ese espacio es lo que absorbe los golpes; sin él, el plástico de burbuja no cumple ninguna función porque queda comprimido contra la pared.</p>
<h2>Prueba antes de comprar volumen</h2>
<p>Antes de encargar mil cajas de un formato, arma diez pedidos reales con ese formato y mándalos. Vas a descubrir en una semana si el tamaño calza con lo que vendes de verdad, y es una prueba mucho más barata que un almacén lleno de cajas del tamaño equivocado.</p>
<h2>Rotula el tamaño en el canto</h2>
<p>Guarda las cajas con la medida escrita en el canto visible. El operario elige la correcta sin desarmar la pila, y el criterio de "la caja justa" se cumple sin que haya que recordarlo.</p>`,
  },
  {
    slugDemo: 'demo-inventarios-como-empezar-con-conteos-ciclicos',
    slug: 'inventarios-como-empezar-con-conteos-ciclicos',
    title: 'Inventarios: cómo empezar con conteos cíclicos',
    excerpt:
      'Contar una parte pequeña cada semana funciona mejor que parar la operación dos días al año para contar todo.',
    content: `<p>El inventario anual tiene un problema de fondo: cuando descubres la diferencia, llevas once meses tomando decisiones con datos equivocados. El conteo cíclico cambia el enfoque. En lugar de contar todo una vez, cuentas una parte pequeña todas las semanas, sin parar la operación.</p>
<h2>Empieza por lo que más se mueve</h2>
<p>No todos los artículos merecen la misma atención. Ordena tu catálogo por rotación y separa el grupo que concentra la mayor parte de las salidas: en la mayoría de operaciones son pocos artículos. Ese grupo se cuenta cada semana. El resto, una vez al mes o al trimestre.</p>
<p>La razón es simple: el artículo que entra y sale todos los días es el que acumula errores, y es también el que más cuesta cuando falta.</p>
<h2>Fija el día y el responsable</h2>
<p>El conteo cíclico se abandona cuando depende de que alguien tenga tiempo. Fija un día y una hora, antes de abrir o después de cerrar, y asígnalo a una persona. Veinte minutos a la semana son suficientes para una operación pequeña.</p>
<h2>Cuenta a ciegas</h2>
<p>Entrega la lista de ubicaciones sin la cantidad que dice el sistema. Si el operario ve el número esperado, lo confirma sin contar, y el conteo deja de medir algo. La cantidad del sistema se compara después, en la hoja.</p>
<h2>Investiga la diferencia, no solo la corrijas</h2>
<p>Cuando aparece un descuadre, ajustar el número y seguir no resuelve nada: la misma diferencia vuelve el mes siguiente. Busca la causa, que casi siempre es una de cuatro: una salida no registrada, una recepción mal contada, dos artículos parecidos confundidos, o una ubicación mal rotulada.</p>
<h2>Mide si estás mejorando</h2>
<p>Anota cada semana cuántas ubicaciones contaste y en cuántas había diferencia. Ese porcentaje es tu indicador. Si baja mes a mes, el sistema funciona. Si no baja, el problema no es el conteo: es el registro de movimientos.</p>`,
  },
  {
    slugDemo: 'demo-un-escritorio-ordenado-para-trabajar-mejor',
    slug: 'como-ordenar-el-escritorio-de-trabajo',
    title: 'Un escritorio ordenado para trabajar mejor',
    excerpt:
      'La altura de la pantalla, la distancia del mouse y la posición de los documentos deciden cómo termina tu espalda al final del día.',
    content: `<p>Las molestias de cuello, hombro y muñeca en trabajo de oficina no vienen de una mala postura puntual, sino de mantener ocho horas una postura que el escritorio obliga. Casi siempre se corrigen ajustando el puesto, no al trabajador.</p>
<h2>La pantalla, a la altura de los ojos</h2>
<p>El borde superior del monitor debe quedar a la altura de los ojos o un poco por debajo, y la pantalla a la distancia de un brazo extendido. Con una laptop sobre la mesa esto es imposible: el cuello trabaja flexionado todo el día. Un soporte de laptop con teclado externo resuelve el problema por completo.</p>
<p>Si usas dos pantallas, alinéalas a la misma altura. Una más baja que la otra obliga a girar y bajar la cabeza cada vez.</p>
<h2>Los codos a noventa grados</h2>
<p>Ajusta la altura del asiento hasta que los codos queden en ángulo recto con el teclado y los hombros relajados. Si al hacerlo los pies no llegan al piso, hace falta un reposapiés: las piernas colgando pasan el peso al borde del asiento y cortan la circulación.</p>
<h2>El mouse, cerca del cuerpo</h2>
<p>Cuanto más lejos esté el mouse, más abierto trabaja el hombro. Un teclado compacto, sin el bloque numérico, acerca el mouse varios centímetros y quita esa tensión. La muñeca debe quedar recta y apoyada, no doblada sobre el canto del escritorio.</p>
<h2>La luz, de costado</h2>
<p>La ventana detrás de la pantalla produce contraluz y la ventana al frente produce reflejo. Lo mejor es la luz entrando de costado. Para leer documentos en papel, una lámpara articulada dirigida al papel evita la diferencia brusca de brillo que fatiga la vista.</p>
<h2>Levántate cada hora</h2>
<p>Ningún ajuste sustituye al movimiento. Dos minutos de pie cada hora hacen más por la espalda que la silla más cara del mercado. Si tienes escritorio regulable, alterna: una hora sentado, media hora de pie.</p>`,
  },
  {
    slugDemo: 'demo-materiales-basicos-para-una-estacion-de-embalaje',
    slug: 'materiales-basicos-para-una-estacion-de-embalaje',
    title: 'Materiales básicos para una estación de embalaje',
    excerpt:
      'La lista mínima para empezar a despachar: qué comprar primero, qué puede esperar y qué no sirve de nada sin lo demás.',
    content: `<p>Equipar una estación de embalaje desde cero se puede hacer por orden de prioridad, y conviene hacerlo así: comprar todo de golpe suele terminar en insumos del tamaño equivocado.</p>
<h2>Lo que necesitas desde el primer día</h2>
<ul>
<li><strong>Cajas en dos o tres tamaños.</strong> No más al principio. Vas a descubrir en el primer mes cuáles usas de verdad.</li>
<li><strong>Cinta de embalaje y dispensador.</strong> El dispensador no es un lujo: cierra la caja de una pasada y gasta menos cinta que la aplicación a mano.</li>
<li><strong>Material de protección.</strong> Plástico de burbuja si vendes frágil, papel kraft si solo necesitas rellenar el espacio libre.</li>
<li><strong>Etiquetas.</strong> Del tamaño que use tu impresora, o adhesivas para rotular a mano si todavía no imprimes.</li>
<li><strong>Tijera o cortador y un plumón indeleble.</strong> Los dos se pierden; ten dos de cada uno.</li>
</ul>
<h2>Lo que puede esperar</h2>
<p>La <strong>balanza digital</strong> se vuelve necesaria cuando el flete empieza a variar y quieres cotizar sin sorpresas. La <strong>impresora térmica de etiquetas</strong> se justifica a partir de varios envíos diarios: por debajo de eso, rotular a mano es más rápido que mantener la impresora. El <strong>lector de códigos de barras</strong> tiene sentido cuando ya registras movimientos en un sistema.</p>
<h2>Lo que no sirve solo</h2>
<p>El plástico de burbuja en una caja sin espacio libre no protege nada, porque queda comprimido contra la pared. El dispensador de cinta con cinta de mala calidad se traba y termina en el cajón. La impresora de etiquetas sin un flujo que genere la guía automáticamente agrega un paso en lugar de quitarlo.</p>
<h2>Compra poco y repón seguido</h2>
<p>En el primer mes, compra cantidades chicas aunque el precio unitario sea peor. Vas a cambiar de formato al menos una vez, y es mucho más barato cambiar con veinte cajas en el estante que con quinientas.</p>`,
  },
];
