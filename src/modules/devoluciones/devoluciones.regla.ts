/**
 * Cuando un curso comprado admite devolucion.
 *
 * La regla es la que esta publicada en la pagina de Devoluciones y hasta ahora
 * la aplicaba una persona a mano: se puede devolver mientras no se haya visto
 * ninguna parte y dentro de los 7 dias siguientes a la compra; ver contenido o
 * emitir el certificado la cierran.
 *
 * Queda fuera a proposito el caso de "el curso no funciona como se anuncio",
 * que da derecho a reembolso aunque se haya empezado: eso no se puede deducir
 * de los datos y lo resuelve el equipo.
 */
export const DIAS_PARA_DEVOLVER = 7;

export type MotivoSinDevolucion = 'contenido visto' | 'certificado emitido' | 'plazo vencido';

export interface CompraDeCurso {
  compradoEl: Date;
  leccionesVistas: number;
  certificadoEmitido: boolean;
}

export interface EstadoDevolucion {
  devolvible: boolean;
  motivo: MotivoSinDevolucion | null;
  /** Dias que quedan de plazo; 0 cuando ya vencio */
  diasRestantes: number;
}

/** Dias completos transcurridos entre dos momentos */
export const diasTranscurridos = (desde: Date, hasta: Date): number =>
  Math.floor((hasta.getTime() - desde.getTime()) / 86_400_000);

export const estadoDeDevolucion = (compra: CompraDeCurso, ahora: Date): EstadoDevolucion => {
  const transcurridos = diasTranscurridos(compra.compradoEl, ahora);
  const diasRestantes = Math.max(0, DIAS_PARA_DEVOLVER - transcurridos);

  // El orden importa: se informa el motivo mas definitivo, porque el
  // certificado cierra la devolucion para siempre y el plazo solo con el tiempo
  if (compra.certificadoEmitido) {
    return { devolvible: false, motivo: 'certificado emitido', diasRestantes: 0 };
  }
  if (compra.leccionesVistas > 0) {
    return { devolvible: false, motivo: 'contenido visto', diasRestantes: 0 };
  }
  if (diasRestantes === 0) {
    return { devolvible: false, motivo: 'plazo vencido', diasRestantes: 0 };
  }

  return { devolvible: true, motivo: null, diasRestantes };
};

/** Lo que se le dice al cliente, con sus palabras, no con las del sistema */
export const explicarDevolucion = (estado: EstadoDevolucion): string => {
  if (estado.devolvible) {
    const dias = estado.diasRestantes;
    return `Puedes pedir la devolución durante ${dias} ${dias === 1 ? 'día' : 'días'} más, mientras no veas ninguna parte.`;
  }

  switch (estado.motivo) {
    case 'contenido visto':
      return 'Ya empezaste a ver este curso, así que no admite devolución.';
    case 'certificado emitido':
      return 'Emitiste el certificado de este curso, así que no admite devolución.';
    default:
      return `Pasaron más de ${DIAS_PARA_DEVOLVER} días desde la compra, así que no admite devolución.`;
  }
};
