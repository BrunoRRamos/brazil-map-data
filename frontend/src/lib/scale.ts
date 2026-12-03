/**
 * Escala do mapa de calor: 5 classes por quintil, uma só matiz (azul) do claro ao escuro.
 * Passos 300→700 da rampa de referência; validados (--ordinal) contra o fundo claro
 * #f3f2ee: lightness monotônica, ΔL ≥ 0,06 entre classes e a classe mais clara a 2,15:1.
 *
 * Quintis em vez de escala linear: PIB e população são muito concentrados (SP ≈ 137× RR),
 * e numa escala linear quase todas as UFs cairiam na mesma cor.
 */
export const HEAT_RAMP = ["#6aabf1", "#338ced", "#2370cd", "#1757ac", "#0e3d7e"] as const;

/**
 * Opacidade do preenchimento no mapa; legenda e ranking usam a mesma. Opaco: os nomes de cidades
 * dos tiles do OSM não aparecem através das cores (o OSM padrão não tem versão sem rótulos).
 * Com o mapa de calor desligado, os estados ficam sem preenchimento e o OSM aparece inteiro.
 */
export const HEAT_FILL_OPACITY = 1;

export type HeatScale = {
  /** Limites internos entre as classes (4 valores para 5 classes). */
  breaks: number[];
  min: number;
  max: number;
  colorFor: (value: number) => string;
};

function quantile(sorted: number[], q: number): number {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

export function buildHeatScale(values: number[]): HeatScale | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const classes = HEAT_RAMP.length;
  const breaks = Array.from({ length: classes - 1 }, (_, i) => quantile(sorted, (i + 1) / classes));
  const classOf = (value: number) => {
    let i = 0;
    while (i < breaks.length && value > breaks[i]) i++;
    return i;
  };
  return {
    breaks,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    colorFor: (value) => HEAT_RAMP[classOf(value)],
  };
}
