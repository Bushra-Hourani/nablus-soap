export type SoapShape = 'rounded' | 'square' | 'round';
/** Shared geometry keeps the mold, finished bars and exported design in agreement. */
export function soapOutline(shape: string, width: number) {
  const height = shape === 'round' || shape === 'square' ? width : Math.round(width * 0.65);
  const radius = shape === 'round' ? width / 2 : shape === 'square' ? 5 : Math.round(width * 0.12);
  return {width, height, radius};
}
