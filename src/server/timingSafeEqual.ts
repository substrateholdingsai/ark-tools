export function timingSafeEqual(a: string, b: string): boolean {
  const LEN = 64;
  const paddedA = a.padEnd(LEN, '\0').slice(0, LEN);
  const paddedB = b.padEnd(LEN, '\0').slice(0, LEN);
  let diff = 0;
  for (let i = 0; i < LEN; i++) {
    diff |= paddedA.charCodeAt(i) ^ paddedB.charCodeAt(i);
  }
  // Comparación de longitud en tiempo constante (sin retorno temprano): si
  // las longitudes difieren, forzamos diff != 0 mediante XOR acumulado.
  diff |= a.length ^ b.length;
  return diff === 0;
}
