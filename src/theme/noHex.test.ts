import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '../..');
// Legacy files awaiting restyle. Entries may only be removed, never added for new code.
// The root components/ dir is legacy code that is being replaced by src/components.
export const LEGACY_PENDING: string[] = [
  'app/(tabs)/buy.tsx',
  'app/(tabs)/explore.tsx',
  'app/(tabs)/index.tsx',
  'app/(tabs)/insurance.tsx',
  'app/(tabs)/parts.tsx',
  'app/(tabs)/profile.tsx',
  'app/(tabs)/rider-home.tsx',
  'app/(tabs)/sell.tsx',
  'app/admin/add-part.tsx',
  'app/admin/dashboard.tsx',
  'app/admin/edit-part/[id].tsx',
  'app/admin/index.tsx',
  'app/admin/manage-bikes.tsx',
  'app/admin/manage-parts.tsx',
  'app/admin/manage-users.tsx',
  'app/bike/[id].tsx',
  'app/forgot-password.tsx',
  'app/login.tsx',
  'app/part/[id].tsx',
  'app/reset-password.tsx',
  'app/signup.tsx',
  'app/verify-otp.tsx',
  'components/BikeCard.tsx',
  'components/BikeForm.tsx',
  'components/EditorialHero.tsx',
  'components/LoadingOverlay.tsx',
  'components/PartCard.tsx',
  'components/PartForm.tsx',
  'components/PremiumHeader.tsx',
  'components/SearchBar.tsx',
  'components/UserForm.tsx',
  'components/themed-text.tsx',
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
