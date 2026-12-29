/**
 * Ref for a section menu that scrolls sideways on phones: brings the open section into view.
 * It moves only the menu, never the page.
 */
export function showActiveTab(menu: HTMLElement | null): void {
  const active = menu?.querySelector<HTMLElement>('[aria-current="page"]');
  if (!menu || !active || menu.scrollWidth <= menu.clientWidth) return;
  const offset = active.getBoundingClientRect().left - menu.getBoundingClientRect().left;
  menu.scrollLeft += offset - (menu.clientWidth - active.offsetWidth) / 2;
}
