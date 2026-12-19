import { execFileSync, spawnSync } from 'node:child_process';
import { join } from 'node:path';
import type { AppEnv } from '../common/validation/env.schema';

// Only the opt-in, per-user Windows development cluster is managed here.
export async function ensureLocalPostgres(env: AppEnv) {
  if (
    env.NODE_ENV !== 'development' ||
    process.platform !== 'win32' ||
    process.env.SMART_NOTE_LOCAL_PG !== '1'
  )
    return;
  const url = new URL(env.DATABASE_URL);
  if (
    url.hostname !== 'localhost' ||
    url.port !== '55432' ||
    url.pathname !== '/smart_note_assistant'
  )
    return;
  const home = process.env.LOCALAPPDATA;
  if (!home || !process.env.ProgramFiles) throw Error('Missing Windows user or program directory');
  const bin = join(process.env.ProgramFiles, 'PostgreSQL', '19', 'bin');
  const data = join(home, 'SmartNotePG19');
  const ready = () =>
    spawnSync(join(bin, 'pg_isready.exe'), ['-h', 'localhost', '-p', url.port, '-t', '2'], {
      windowsHide: true,
    });
  const probe = ready();
  if (probe.error) throw probe.error;
  if (probe.status === 0) return;
  const ctl = join(bin, 'pg_ctl.exe');
  if (
    probe.status === 2 &&
    spawnSync(ctl, ['status', '-D', data], { windowsHide: true }).status === 3
  ) {
    execFileSync(
      ctl,
      [
        'start',
        '-D',
        data,
        '-l',
        join(home, 'SmartNotePG19-server.log'),
        '-o',
        '-p 55432 -h localhost',
        '-w',
        '-t',
        '90',
      ],
      { windowsHide: true, stdio: 'inherit' },
    );
  }
  for (let i = 0; i < 90; i++) {
    if (ready().status === 0) return;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw Error('Local PostgreSQL did not become ready on localhost:55432');
}
