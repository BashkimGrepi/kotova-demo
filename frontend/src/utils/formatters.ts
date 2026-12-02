

const percentageFormatter = new Intl.NumberFormat("en-GB", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

export function formatPercentage(value: number): string {
  return `${percentageFormatter.format(value)}%`;
}
