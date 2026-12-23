import './tasks.service';
export { router, paths } from './controller';
import './repeat.service';
import { route } from './controller';
import { todo } from './todo.service';
import { query } from './schema';
import { sendSuccess } from '../../common/responses/api-response';
route('get', '/todo', async (req, res) => {
  sendSuccess(req, res, await todo(query.parse(req.query)));
});

import './notes.service';
import './reminders.service';
import '../voice-assistant/execute';

import '../profile/account.routes';
