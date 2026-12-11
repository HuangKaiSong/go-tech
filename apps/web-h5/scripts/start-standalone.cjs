const {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync
} = require('node:fs');
const path = require('node:path');
const { checkBuildCss } = require('./check-build-css.cjs');
const { preparePageBlockDirectory } = require('../lib/page-block-directory.cjs');

const appRoot = path.resolve(__dirname, '..');
const buildRoot = path.join(appRoot, '.next');
const standalone = path.join(buildRoot, 'standalone');
const appPath = 'apps/web-h5';
const buildIdFile = path.join(buildRoot, 'BUILD_ID');

function prepareTranslations(bundledTranslations) {
  const directory = path.join(appRoot, 'data/translations');
  for (const source of [bundledTranslations, path.join(appRoot, 'translations')]) {
    if (existsSync(source)) cpSync(source, directory, { recursive: true, force: false });
  }
  mkdirSync(directory, { recursive: true });
  return directory;
}

function prepareRelease() {
  if (!existsSync(buildIdFile) || !existsSync(path.join(standalone, appPath, 'server.js'))) {
    throw new Error('Standalone build not found. Run pnpm build:h5 before starting H5.');
  }
  const buildId = readFileSync(buildIdFile, 'utf8').trim();
  if (!/^[\w-]+$/.test(buildId)) throw new Error('Invalid H5 build ID. Rebuild before starting H5.');

  // Keep each running instance outside the output directory cleaned by `next build`.
  const releases = path.join(appRoot, '.h5-standalone');
  const release = path.join(releases, buildId);
  const server = path.join(release, appPath, 'server.js');
  if (existsSync(server)) return server;

  mkdirSync(releases, { recursive: true, mode: 0o700 });
  const staging = mkdtempSync(path.join(releases, '.staging-'));
  try {
    const releaseApp = path.join(staging, appPath);
    cpSync(standalone, staging, { recursive: true, verbatimSymlinks: true });

    // Next.js does not include these assets in standalone output by default.
    const publicRoot = path.join(appRoot, 'public');
    if (existsSync(publicRoot)) {
      cpSync(publicRoot, path.join(releaseApp, 'public'), {
        recursive: true,
        filter: source => source !== path.join(publicRoot, 'page-blocks')
      });
    }
    const staticRoot = path.join(releaseApp, '.next/static');
    cpSync(path.join(buildRoot, 'static'), staticRoot, { recursive: true });
    checkBuildCss(staticRoot);

    if (
      readFileSync(path.join(releaseApp, '.next/BUILD_ID'), 'utf8').trim() !== buildId ||
      readFileSync(buildIdFile, 'utf8').trim() !== buildId
    ) {
      throw new Error('H5 build changed while preparing the release. Retry after the build completes.');
    }

    // Keep the default translation directory writable and shared between releases.
    // H5_TRANSLATIONS_DIR still takes precedence in the application when set.
    const translations = path.join(releaseApp, 'translations');
    const translationStorage = prepareTranslations(translations);
    rmSync(translations, { recursive: true, force: true });
    symlinkSync(translationStorage, translations, 'dir');

    try {
      renameSync(staging, release);
    } catch (error) {
      if (!['EEXIST', 'ENOTEMPTY'].includes(error.code) || !existsSync(server)) throw error;
    }
    return server;
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

const serverPath = prepareRelease();
if (process.argv[2] === '--prepare') {
  console.log('H5 standalone release prepared.');
} else {
  // Resolve before server.js changes cwd. Preserve editor saves from the previous deployment.
  preparePageBlockDirectory(appRoot);
  process.env.H5_RUNTIME_CONFIG_SQLITE_PATH ||= path.join(appRoot, 'data/runtime-config/config.sqlite');
  process.env.PORT ??= '3200';
  process.env.HOSTNAME = '0.0.0.0';
  require(serverPath);
}
