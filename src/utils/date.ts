export function getLocalClientDate(date: Date = new Date()): string {
  return date.toLocaleDateString('en-CA');
}
