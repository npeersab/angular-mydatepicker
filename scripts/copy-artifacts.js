/**
 * Copy files to 'dist/angular-mydatepicker' folder.
 */
const fs = require('fs');
const path = require('path');
const artifacts = ['LICENSE', 'FONT-LICENSE', 'CSS-ANIMATION-LICENSE', 'CHANGELOG.md', 'README.md'];

artifacts.forEach(file => {
  let from = path.resolve(__dirname, '..', './', file);
  let to = path.resolve(__dirname, '..', 'dist/angular-mydatepicker/', file);

  fs.readFile(from, 'utf-8', (err, data) => {
    if (err) {
      return;
    }

    fs.writeFile(to, data, (err) => {
      if (err) {
        return;
      }
    });
    console.log('File "' + file + '" copied to "dist/angular-mydatepicker" folder.')
  });
});

// ng-packagr (9+) injects a `prepublishOnly` guard into the built package.json
// that blocks publishing Ivy-compiled packages (Angular 8/9 transition guidance
// for View Engine compatibility). This package declares peerDependencies on
// Angular ^10.0.0, so Ivy-only output is intentional - strip the guard.
const pkgPath = path.resolve(__dirname, '..', 'dist/angular-mydatepicker/package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
if (pkg.scripts && pkg.scripts.prepublishOnly) {
  delete pkg.scripts.prepublishOnly;
  if (Object.keys(pkg.scripts).length === 0) {
    delete pkg.scripts;
  }
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
  console.log('Removed ng-packagr Ivy publish guard from dist package.json.');
}
