/**
 * Plazo legal para responder una hoja del Libro de Reclamaciones.
 *
 * La Ley 31435 (marzo de 2022) lo fijo en quince dias habiles improrrogables;
 * antes eran treinta dias calendario prorrogables. Se cuenta en dias habiles,
 * asi que un reclamo del viernes no vence antes que uno del lunes siguiente.
 */
export const DIAS_HABILES_RESPUESTA = 15;

const esFinDeSemana = (fecha: Date): boolean => fecha.getDay() === 0 || fecha.getDay() === 6;

/**
 * Suma dias habiles saltando sabados y domingos. No conoce los feriados: el
 * plazo que calcula es el mas corto posible, nunca uno mas largo del que toca.
 */
export const sumarDiasHabiles = (desde: Date, dias: number): Date => {
  const fecha = new Date(desde.getTime());
  let restantes = dias;

  while (restantes > 0) {
    fecha.setDate(fecha.getDate() + 1);
    if (!esFinDeSemana(fecha)) restantes -= 1;
  }

  return fecha;
};

/** Hasta cuando hay para responder un reclamo presentado en esa fecha. */
export const vencimiento = (presentado: Date): Date =>
  sumarDiasHabiles(presentado, DIAS_HABILES_RESPUESTA);
