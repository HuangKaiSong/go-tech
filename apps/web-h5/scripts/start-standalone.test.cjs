const assert = require('node:assert/strict');
const { fork } = require('node:child_process');
const { once } = require('node:events');
const { copyFileSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

function write(root, file, content) {
  const destination = path.join(root, file);
  mkdirSync(path.dirname(destination), { recursive: true });
  writeFileSync(destination, content);
}

function writeBuild(root, buildId) {
  const app = path.join(root, '.next/standalone/apps/web-h5');
  write(root, '.next/BUILD_ID', buildId);
  write(app, '.next/BUILD_ID', buildId);
  write(app, '.next/server/page.js', buildId);
  symlinkSync('page.js', path.join(app, '.next/server/lazy-page.js'));
  write(app, 'translations/dynamic.json', buildId);
  write(
    app,
    'server.js',
    `const fs = require('node:fs');
process.chdir(__dirname);
process.on('message', file => {
  try { process.send(fs.readFileSync(file, 'utf8')); }
  catch (error) { process.send(error.code); }
});
process.send('ready');`
  );
  write(root, '.next/static/main.js', buildId);
  write(
    root,
    '.next/static/main.css',
    '.view-mode-stage{}.view-mode-frame{}.view-mode-scroll{}.view-mode-controls{}.view-mode-switcher{}' +
      '@container view (width > 1px){}:root{--whatsapp:142 70% 45%}'
  );
  write(root, 'public/logo.txt', buildId);
}

async function launch(root, context) {
  const server = fork(path.join(root, 'scripts/start-standalone.cjs'), [], {
    env: { PATH: process.env.PATH }
  });
  const closed = once(server, 'exit');
  context.after(async () => {
    server.kill();
    await closed;
  });
  const [ready] = await Promise.race([once(server, 'message'), closed]);
  assert.equal(ready, 'ready');
  return async file => {
    const response = once(server, 'message');
    server.send(file);
    const [contents] = await response;
    return contents;
  };
}

test('a new H5 build leaves the running release intact', { timeout: 10000 }, async context => {
  const root = mkdtempSync(path.join(tmpdir(), 'h5-standalone-test-'));
  for (const file of ['scripts/start-standalone.cjs', 'scripts/check-build-css.cjs', 'lib/page-block-directory.cjs']) {
    const target = path.join(root, file);
    mkdirSync(path.dirname(target), { recursive: true });
    copyFileSync(path.join(__dirname, '..', file), target);
  }

  try {
    writeBuild(root, 'first');
    const first = await launch(root, context);
    assert.equal(await first('.next/server/lazy-page.js'), 'first');

    rmSync(path.join(root, '.next'), { recursive: true });
    assert.equal(await first('.next/server/lazy-page.js'), 'first');
    assert.equal(await first('.next/static/main.js'), 'first');
    assert.equal(await first('public/logo.txt'), 'first');

    writeBuild(root, 'second');
    const second = await launch(root, context);
    assert.equal(await first('.next/static/main.js'), 'first');
    assert.equal(await second('.next/static/main.js'), 'second');
    assert.equal(await second('translations/dynamic.json'), 'first');
  } finally {
    context.after(() => rmSync(root, { recursive: true, force: true }));
  }
});
