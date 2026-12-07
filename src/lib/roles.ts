// Aturan hak akses — dipakai di server, client, dan middleware.

export const ROLES = ['super_admin', 'owner', 'manager', 'kasir'] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABEL: Record<Role, string> = {
  super_admin: 'Super Admin',
  owner: 'Owner',
  manager: 'Manager',
  kasir: 'Kasir',
};

const ALL: Role[] = [...ROLES];
const BACKOFFICE: Role[] = ['super_admin', 'owner', 'manager'];
const TOP: Role[] = ['super_admin', 'owner'];

export const PERMISSIONS = {
  pos: ALL,
  dashboard: BACKOFFICE,
  viewAllSales: BACKOFFICE,
  voidSale: BACKOFFICE,
  manageProducts: BACKOFFICE,
  manageUsers: TOP,
  settings: TOP,
  activity: TOP,
} satisfies Record<string, Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: Role | undefined | null, perm: Permission): boolean {
  return !!role && (PERMISSIONS[perm] as Role[]).includes(role);
}

export type NavItem = { href: string; label: string; perm: Permission };

export const NAV: NavItem[] = [
  { href: '/', label: 'kasir', perm: 'pos' },
  { href: '/dashboard', label: 'dashboard', perm: 'dashboard' },
  { href: '/transaksi', label: 'transaksi', perm: 'pos' },
  { href: '/produk', label: 'produk', perm: 'manageProducts' },
  { href: '/pengguna', label: 'pengguna', perm: 'manageUsers' },
  { href: '/pengaturan', label: 'pengaturan', perm: 'settings' },
  { href: '/aktivitas', label: 'aktivitas', perm: 'activity' },
];

export function navFor(role: Role): NavItem[] {
  return NAV.filter((n) => can(role, n.perm));
}

/** Halaman yang boleh dibuka role ini. */
export function canAccessPath(role: Role, pathname: string): boolean {
  const item = [...NAV]
    .sort((a, b) => b.href.length - a.href.length)
    .find((n) => (n.href === '/' ? pathname === '/' : pathname === n.href || pathname.startsWith(n.href + '/')));
  return item ? can(role, item.perm) : true;
}

export function homeFor(role: Role): string {
  return role === 'kasir' ? '/' : '/dashboard';
}

/** Role yang boleh dibuat / diubah oleh role tertentu. */
export function manageableRoles(role: Role): Role[] {
  if (role === 'super_admin') return [...ROLES];
  if (role === 'owner') return ['manager', 'kasir'];
  return [];
}
