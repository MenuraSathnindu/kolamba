/** Looks up an element that index.html is required to contain. */
export function requireElement<T extends Element>(selector: string, type: new () => T): T {
  const element = document.querySelector(selector);
  if (!(element instanceof type)) {
    throw new Error(`index.html is missing ${selector}`);
  }
  return element;
}
