export function canReplace(oW: number, oH: number, cW: number, cH: number): boolean {
  if (!(oW > 0) || !(oH > 0) || !(cW > 0) || !(cH > 0)) return false;
  if (!(Math.max(oW, oH) > Math.max(cW, cH))) return false;
  return Math.abs(cW * oH - cH * oW) <= Math.max(oW, oH);
}
