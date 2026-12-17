import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { noteService } from '../services/note.service';
import { sendSuccess, getParam } from '../utils/response';

export class NoteController {
  async createSocialNote(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const note = await noteService.createSocialNote(req.userId!, req.body);
      sendSuccess(res, note, 'Social status published', 201);
    } catch (error) {
      next(error);
    }
  }

  async getSocialNotesFeed(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const feed = await noteService.getSocialNotesFeed(req.userId!);
      sendSuccess(res, feed);
    } catch (error) {
      next(error);
    }
  }

  async likeSocialNote(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = getParam(req.params.id);
      await noteService.likeSocialNote(req.userId!, id);
      sendSuccess(res, null, 'Status liked');
    } catch (error) {
      next(error);
    }
  }
}

export const noteController = new NoteController();
