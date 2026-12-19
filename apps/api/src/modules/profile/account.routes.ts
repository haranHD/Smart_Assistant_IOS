import { z } from 'zod';
import { profileFormSchema, preferenceSchema } from '@smart-note/validation';
import { route } from '../planner/controller';
import { sendSuccess } from '../../common/responses/api-response';
import { loadAccount, saveAccount, profile, preferences } from './account.service';
const profilePatch = profileFormSchema.partial().refine((v) => Object.keys(v).length > 0);
const preferencePatch = preferenceSchema.partial().refine((v) => Object.keys(v).length > 0);
route('get', '/profile', async (req, res) => {
  sendSuccess(req, res, profile(await loadAccount()));
});
route('get', '/preferences', async (req, res) => {
  sendSuccess(req, res, preferences(await loadAccount()));
});
route(
  'patch',
  '/profile',
  async (req, res) => {
    const changes = profilePatch.parse(req.body);
    if (!changes.displayName && !(await loadAccount()).displayName)
      throw new z.ZodError([
        {
          code: 'custom',
          path: ['displayName'],
          message: 'A name is required to create a profile',
        },
      ]);
    sendSuccess(req, res, profile(await saveAccount(changes)));
  },
  profilePatch,
);
route(
  'patch',
  '/preferences',
  async (req, res) => {
    sendSuccess(req, res, preferences(await saveAccount(preferencePatch.parse(req.body))));
  },
  preferencePatch,
);
