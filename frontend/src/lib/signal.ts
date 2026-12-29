export const BANDS = 60;

export type ParsedSignal = { values: number[]; error: string | null };

/** Reads numbers separated by commas, spaces, semicolons or new lines. */
export function parseSignal(text: string): ParsedSignal {
  const parts = text.split(/[\s,;]+/).filter(Boolean);
  // A row copied straight from the dataset ends in its R/M label.
  if (parts.length === BANDS + 1 && /^[rm]$/i.test(parts[BANDS])) parts.pop();

  const values = parts.map(Number);
  const bad = values.findIndex((v) => !Number.isFinite(v));
  if (bad >= 0) return { values: [], error: `Value ${bad + 1} ("${parts[bad].slice(0, 20)}") is not a number.` };
  if (values.length !== BANDS) return { values, error: `Need ${BANDS} values, found ${values.length}.` };
  return { values, error: null };
}

export const formatSignal = (values: number[]) => values.map((v) => Number(v.toFixed(4))).join(", ");
