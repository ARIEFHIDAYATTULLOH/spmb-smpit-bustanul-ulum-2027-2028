
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const apiRoot = path.join(root, 'src/app/api');
const files = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      walk(full);
    } else if (entry.name === 'route.ts') {
      files.push(full);
    }
  }
}

walk(apiRoot);

const adminRoutes = files.filter((file) =>
  file.includes(`${path.sep}admin${path.sep}`)
);

const report = adminRoutes.map((file) => {
  const source = fs.readFileSync(file, 'utf8');

  const hasAuthorizeApiModule =
    /\bauthorizeApiModule\s*\(/.test(source);

  const hasRequireModulePermission =
    /\brequireModulePermission\s*\(/.test(source);

  return {
    file: path.relative(root, file),
    hasModuleGuard: hasAuthorizeApiModule || hasRequireModulePermission,
    guardType: hasAuthorizeApiModule
      ? 'authorizeApiModule'
      : hasRequireModulePermission
        ? 'requireModulePermission'
        : null,
  };
});

const missing = report.filter((route) => !route.hasModuleGuard);

const result = {
  generatedAt: new Date().toISOString(),
  totalApiRoutes: files.length,
  adminRoutes: adminRoutes.length,
  adminRoutesWithModuleGuard: report.filter(
    (route) => route.hasModuleGuard
  ).length,
  adminRoutesMissingModuleGuard: missing.map(
    (route) => route.file
  ),
  guardTypes: {
    authorizeApiModule: report.filter(
      (route) => route.guardType === 'authorizeApiModule'
    ).length,
    requireModulePermission: report.filter(
      (route) => route.guardType === 'requireModulePermission'
    ).length,
  },
  note: 'Static source coverage only. Runtime authorization, permission data, and object-level access must be tested against an isolated database.',
};

console.log(JSON.stringify(result, null, 2));

if (missing.length) {
  process.exitCode = 2;
}
