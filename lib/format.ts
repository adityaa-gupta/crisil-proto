const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function formatAsOf(asOf: string): string {
  const [year, month] = asOf.split("-").map(Number);
  return `${MONTH_NAMES[month - 1]} ${year}`;
}
