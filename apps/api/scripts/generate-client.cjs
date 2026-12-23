const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const { execFileSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');

const cwd = path.resolve(__dirname, '..');
const schema = path.join(cwd, 'prisma', 'schema.prisma');
function generate(file) {
  execFileSync(
    process.execPath,
    [
      path.join(
        path.dirname(require.resolve('prisma/package.json')),
        require('prisma/package.json').bin.prisma,
      ),
      'generate',
      '--schema',
      file,
    ],
    {
      cwd,
      stdio: 'inherit',
      windowsHide: true,
    },
  );
}

// On Windows the live development server can keep the native engine mapped.
// Generate beside the pnpm client. Never replace a mapped DLL or skip a version change.
function windowsGenerate() {
  const resolve = createRequire(require.resolve('@prisma/client')).resolve;
  let target;
  try {
    target = path.dirname(resolve('.prisma/client/default'));
  } catch {
    return generate(schema);
  }
  const engine = 'query_engine-windows.dll.node';
  const installed = path.join(target, engine);
  if (!fs.existsSync(installed)) return generate(schema);
  const stage = fs.mkdtempSync(path.join(path.dirname(target), 'generate-'));
  const tempSchema = path.join(path.dirname(schema), '.generate-' + randomUUID() + '.prisma');
  try {
    const source = fs.readFileSync(schema, 'utf8');
    const header = 'provider = "prisma-client-js"';
    if (!source.includes(header)) throw Error('Unknown client generator');
    fs.writeFileSync(
      tempSchema,
      source.replace(
        header,
        header + '\n  output = ' + JSON.stringify(stage.replaceAll('\\', '/')),
      ),
      { flag: 'wx' },
    );
    generate(tempSchema);
    if (!fs.readFileSync(installed).equals(fs.readFileSync(path.join(stage, engine)))) {
      throw Error(
        'Engine changed. Stop the local API processes and run prisma generate before restarting.',
      );
    }
    // Publish runtime dependencies before entry points. Keep the existing engine.
    const files = fs
      .readdirSync(stage, { recursive: true })
      .filter((name) => name !== engine && fs.statSync(path.join(stage, name)).isFile());
    files.sort((a, b) => Number(a === 'index.js') - Number(b === 'index.js'));
    for (const name of files) {
      const dest = path.join(target, name);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      const tmp = dest + '.' + randomUUID() + '.tmp';
      fs.copyFileSync(path.join(stage, name), tmp);
      fs.renameSync(tmp, dest);
    }
    console.log('Generated Prisma client. Existing Windows engine is identical.');
  } finally {
    fs.rmSync(tempSchema, { force: true });
    fs.rmSync(stage, { recursive: true, force: true });
  }
}
if (process.platform === 'win32') windowsGenerate();
else generate(schema);
