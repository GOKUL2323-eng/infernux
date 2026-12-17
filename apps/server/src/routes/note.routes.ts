import { Router } from 'express';
import { noteController } from '../controllers/note.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { validateBody } from '../middlewares/validate.middleware';
import { createSocialNoteSchema } from '@infernux/shared';

const router = Router();

router.use(authenticate);

// Social Notes (24-hour status notes)
router.post('/social', validateBody(createSocialNoteSchema), (req, res, next) =>
  noteController.createSocialNote(req, res, next)
);
router.get('/social/feed', (req, res, next) =>
  noteController.getSocialNotesFeed(req, res, next)
);
router.post('/social/:id/like', (req, res, next) =>
  noteController.likeSocialNote(req, res, next)
);

export default router;

