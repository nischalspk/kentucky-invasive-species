/** Original line icons, one per lens, drawn on a 24 × 24 grid. */
const leaf = "M12 3c3 2 4 5 2.500 7.500-1 1.700-4 1.700-5 0C8 8 9 5 12 3Z";

const PATHS: Record<string, string> = {
  terrain: '<path d="M2 19 9 7l4 7 3-4 6 9Z"/><path d="M7 10.500l2 1.500 2-1"/>',
  all: '<path d="m7.500 3 4 2.300v4.600l-4 2.300-4-2.300V5.300ZM16.500 3l4 2.300v4.600l-4 2.300-4-2.300V5.300ZM12 12l4 2.300v4.600L12 21.200l-4-2.300v-4.600Z"/>',
  plants: '<path d="M12 21v-9M12 12C12 7 8 5 4 5c0 5 3 7 8 7ZM12 14c0-4 3-7 8-7 0 4-3 7-8 7ZM7 21h10"/>',
  insects: '<ellipse cx="12" cy="14" rx="4.500" ry="6"/><path d="M12 9v11M9.500 9a2.500 2.500 0 0 1 5 0M10 6 8 3M14 6l2-3M7.500 12 4 10M7.500 15H3M8.500 18 5 21M16.500 12 20 10M16.500 15H21M15.500 18l3.500 3"/>',
  animals: '<ellipse cx="6" cy="10" rx="1.800" ry="2.500"/><ellipse cx="10" cy="6" rx="1.800" ry="2.500"/><ellipse cx="14" cy="6" rx="1.800" ry="2.500"/><ellipse cx="18" cy="10" rx="1.800" ry="2.500"/><path d="M12 12c-3 0-6 4-5 7 1 2 3 .500 5 .500s4 1.500 5-.500c1-3-2-7-5-7Z"/>',
  aquatic: '<path d="M3 7c3-3 6 3 9 0s6 3 9 0M3 12c3-3 6 3 9 0s6 3 9 0M3 17c3-3 6 3 9 0s6 3 9 0"/>',
  kudzu: `<path d="${leaf}"/><path d="${leaf}" transform="rotate(-105 12 13)"/><path d="${leaf}" transform="rotate(105 12 13)"/><path d="M12 11v10"/>`,
  amur_honeysuckle: '<path d="M3 5c5 0 8 3 9 8M12 13C11 8 13 5 17 3c1 4-1 8-5 10"/><circle cx="9" cy="18" r="3"/><circle cx="16" cy="17" r="3"/>',
  callery_pear: '<path d="M12 9c-3-2-2-6 0-6s3 4 0 6Zm3 2c1-3 5-4 6-2s-3 4-6 2Zm-1 4c3 0 5 3 3.500 4.500S13 18 14 15Zm-4 0c1 3-1 6-2.500 4.500S7 15 10 15Zm-1-4c-3 2-7 0-6-2s5-1 6 2Z"/><circle cx="12" cy="12" r="2"/>',
  japanese_stiltgrass: '<path d="M12 21V6M12 12C9 11 7 8 7 4c3 1 5 4 5 8ZM12 9c3-1 5-3 5-6-3 1-5 3-5 6ZM12 17c4 0 7-2 8-6-4 0-7 2-8 6ZM12 18c-4 0-7-2-8-5 4 0 7 2 8 5Z"/>',
  emerald_ash_borer: '<path d="M12 8c3 0 4 2 4 6s-2 7-4 7-4-3-4-7 1-6 4-6Z"/><path d="M12 8v13M10 8c0-2 .500-3 2-3s2 1 2 3M10 5 8 2M14 5l2-3M8 11 4 9M8 14H3M9 18l-4 3M16 11l4-2M16 14h5M15 18l4 3"/>',
  hemlock_woolly_adelgid: '<path d="M4 21 20 4M8 17l-5-1M8 17l1 4M12 12l-6-2M12 12l2 7M16 8l-5-3M16 8l5 4"/><circle cx="10" cy="14.500" r="1.800" fill="currentColor"/><circle cx="14" cy="10" r="1.800" fill="currentColor"/><circle cx="7" cy="18" r="1.400" fill="currentColor"/>',
  spotted_lanternfly: '<path d="M12 7v13M12 8C9 3 4 3 3 6c0 5 4 9 9 8M12 8c3-5 8-5 9-2 0 5-4 9-9 8M12 7 10 3M12 7l2-4"/><circle cx="7" cy="8" r="1" fill="currentColor"/><circle cx="8.500" cy="11" r="1" fill="currentColor"/><circle cx="17" cy="8" r="1" fill="currentColor"/><circle cx="15.500" cy="11" r="1" fill="currentColor"/>',
  silver_carp: '<path d="M3 12c3-5 10-7 15-1l4-4v10l-4-4c-5 6-12 4-15-1Z"/><circle cx="7.500" cy="12.500" r="1" fill="currentColor"/><path d="M10 9c1.500 2 1.500 4 0 6"/>',
  zebra_mussel: '<path d="M4 20C3 11 9 4 20 3c1 10-5 18-16 17Z"/><path d="M6 14c3 0 5 2 5 5M8 9c5 0 8 3 8 8M13 5.500c4 .500 6 3 6.500 6"/>',
};

/** The icon for a lens; a species without its own uses its group’s. */
export function icon(id: string, group = ""): string {
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${PATHS[id] ?? PATHS[group] ?? ""}</svg>`;
}
