import { describe, expect, it } from 'vitest';
import {
  DIAS_PARA_DEVOLVER,
  estadoDeDevolucion,
  explicarDevolucion,
  type CompraDeCurso,
} from './devoluciones.regla';

const AHORA = new Date('2026-12-11T10:00:00Z');
const haceDias = (dias: number) => new Date(AHORA.getTime() - dias * 86_400_000);

const compra = (cambios: Partial<CompraDeCurso> = {}): CompraDeCurso => ({
  compradoEl: haceDias(1),
  leccionesVistas: 0,
  certificadoEmitido: false,
  ...cambios,
});

describe('devolución de un curso', () => {
  it('se puede devolver recién comprado y sin ver nada', () => {
    const estado = estadoDeDevolucion(compra(), AHORA);

    expect(estado.devolvible).toBe(true);
    expect(estado.motivo).toBeNull();
    expect(estado.diasRestantes).toBe(DIAS_PARA_DEVOLVER - 1);
  });

  it('deja de poder devolverse en cuanto se ve una sola parte', () => {
    const estado = estadoDeDevolucion(compra({ leccionesVistas: 1 }), AHORA);

    expect(estado.devolvible).toBe(false);
    expect(estado.motivo).toBe('contenido visto');
  });

  it('el certificado la cierra aunque no se haya visto ninguna lección', () => {
    const estado = estadoDeDevolucion(compra({ certificadoEmitido: true }), AHORA);

    expect(estado.motivo).toBe('certificado emitido');
  });

  it('el certificado manda sobre el contenido visto, porque no caduca', () => {
    const estado = estadoDeDevolucion(
      compra({ leccionesVistas: 9, certificadoEmitido: true }),
      AHORA
    );

    expect(estado.motivo).toBe('certificado emitido');
  });

  it('el último día de plazo todavía admite devolución', () => {
    const estado = estadoDeDevolucion(compra({ compradoEl: haceDias(DIAS_PARA_DEVOLVER - 1) }), AHORA);

    expect(estado.devolvible).toBe(true);
    expect(estado.diasRestantes).toBe(1);
  });

  it('al cumplirse los siete días ya no admite devolución', () => {
    const estado = estadoDeDevolucion(compra({ compradoEl: haceDias(DIAS_PARA_DEVOLVER) }), AHORA);

    expect(estado.devolvible).toBe(false);
    expect(estado.motivo).toBe('plazo vencido');
    expect(estado.diasRestantes).toBe(0);
  });

  it('no inventa días restantes cuando ya pasó el plazo de sobra', () => {
    const estado = estadoDeDevolucion(compra({ compradoEl: haceDias(90) }), AHORA);

    expect(estado.diasRestantes).toBe(0);
  });
});

describe('cómo se le explica al cliente', () => {
  it('dice cuántos días le quedan, en singular cuando queda uno', () => {
    const estado = estadoDeDevolucion(compra({ compradoEl: haceDias(DIAS_PARA_DEVOLVER - 1) }), AHORA);

    expect(explicarDevolucion(estado)).toContain('1 día más');
    expect(explicarDevolucion(estado)).not.toContain('1 días');
  });

  it('usa el plural cuando quedan varios', () => {
    expect(explicarDevolucion(estadoDeDevolucion(compra(), AHORA))).toContain('6 días más');
  });

  it('explica el motivo sin tecnicismos cuando ya no se puede', () => {
    const visto = estadoDeDevolucion(compra({ leccionesVistas: 2 }), AHORA);
    const certificado = estadoDeDevolucion(compra({ certificadoEmitido: true }), AHORA);
    const vencido = estadoDeDevolucion(compra({ compradoEl: haceDias(30) }), AHORA);

    expect(explicarDevolucion(visto)).toBe('Ya empezaste a ver este curso, así que no admite devolución.');
    expect(explicarDevolucion(certificado)).toContain('certificado');
    expect(explicarDevolucion(vencido)).toContain('7 días');
  });
});
