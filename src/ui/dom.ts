/** Build elements without ever treating data as HTML. */
type Child = Node | string | false | undefined;

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Record<string, string> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) node.setAttribute(name, value);
  node.append(...children.filter((child): child is Node | string => Boolean(child)));
  return node;
}

export function link(href: string, text: string) {
  const external = href.startsWith("http");
  return el("a", external ? { href, target: "_blank", rel: "noopener" } : { href }, text);
}
