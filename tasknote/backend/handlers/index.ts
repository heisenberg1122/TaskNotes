import { DynamoRepository } from '../repositories/dynamo';
import { TaskNoteService } from '../services/tasknote';
import { createHandler } from './router';
// No development identity headers or mock repositories are included in this entry point.
export const handler = createHandler(new TaskNoteService(new DynamoRepository()));
