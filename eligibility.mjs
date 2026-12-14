export const minimumFDV = 35_000_000
export function eligible({ath,supply}) {
  return Number.isFinite(ath) && ath>0 && Number.isFinite(supply) && supply>0 && ath*supply>minimumFDV
}
