/**
 * Read the cascade in the target's own document (including preview frames).
 * For resolved lengths/colors pass the consuming longhand, e.g. "row-gap".
 * An unregistered custom property itself may still contain rem or light-dark().
 */
export function readEffectiveToken(target: Element, cssVar: string, property?: string): string {
  const view = target.ownerDocument.defaultView;
  if (!view || !target.isConnected) return "";
  const styles = view.getComputedStyle(target);
  if (!styles.getPropertyValue(cssVar).trim()) return "";
  return styles.getPropertyValue(property ?? cssVar).trim();
}
