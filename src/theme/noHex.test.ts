import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '../..');
// Legacy files awaiting restyle. Entries may only be removed, never added for new code.
// The root components/ dir is legacy code that is being replaced by src/components.
export const LEGACY_PENDING: string[] = [
  // Milestone B rewrites these (admin, sell, insurance, legacy forms); then delete the list.
  'app/(tabs)/insurance.tsx',
  'app/(tabs)/sell.tsx',
  'app/admin/add-part.tsx',
  'app/admin/dashboard.tsx',
  'app/admin/edit-part/[id].tsx',
  'app/admin/index.tsx',
  'app/admin/manage-bikes.tsx',
  'app/admin/manage-parts.tsx',
  'app/admin/manage-users.tsx',
  'components/BikeForm.tsx',
  'components/PartForm.tsx',
  'components/UserForm.tsx',
];

const SCAN_DIRS = ['app', 'components', 'src/components'];
const HEX = /#[0-9a-fA-F]{3,8}\b/;
const RGBA = /rgba\(/;

function walk(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(e.name) && !/\.test\.tsx?$/.test(e.name)) out.push(p);
  }
  return out;
}

describe('no colour literals outside tokens', () => {
  it('has no hex or rgba( in non-legacy files', () => {
    const offenders = SCAN_DIRS.flatMap((d) => walk(path.join(ROOT, d)))
      .map((f) => path.relative(ROOT, f).split(path.sep).join('/'))
      .filter((f) => !LEGACY_PENDING.includes(f))
      .filter((f) => {
        const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
        return HEX.test(src) || RGBA.test(src);
      });
    expect(offenders).toEqual([]);
  });
});
