import mongoose from 'mongoose';
import { SocialNote, ISocialNoteDocument } from '../models/SocialNote';
import { Like } from '../models/Like';
import { Follow } from '../models/Follow';
import { User } from '../models/User';
import {
  CreateSocialNoteInput,
  SocialNote as SocialNoteDTO,
} from '@infernux/shared';

export class NoteService {
  // --- SOCIAL NOTES ---
  async createSocialNote(authorId: string, input: CreateSocialNoteInput): Promise<SocialNoteDTO> {
    // Delete any active social note for this user first (one active status note at a time)
    await SocialNote.deleteMany({ authorId, isExpired: false });

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    const note = new SocialNote({
      authorId,
      text: input.text,
      emoji: input.emoji,
      musicTrackId: input.musicTrackId,
      audience: input.audience || 'followers',
      expiresAt,
    });
    await note.save();

    const populated = await SocialNote.findById(note._id)
      .populate('authorId', 'username displayName avatarUrl isVerified')
      .populate('musicTrackId');

    const author = populated?.authorId as any;
    const track = populated?.musicTrackId as any;

    return {
      id: note._id.toString(),
      authorId,
      author: {
        id: authorId,
        username: author?.username || '',
        displayName: author?.displayName || '',
        avatarUrl: author?.avatarUrl,
        isVerified: author?.isVerified,
      },
      text: note.text,
      emoji: note.emoji,
      musicTrack: track
        ? {
            id: track._id.toString(),
            title: track.title,
            artist: track.artist,
            duration: track.duration,
            audioUrl: track.audioUrl,
            coverUrl: track.coverUrl,
          }
        : undefined,
      audience: note.audience,
      likesCount: 0,
      isLiked: false,
      expiresAt: note.expiresAt.toISOString(),
      createdAt: note.createdAt.toISOString(),
    };
  }

  async getSocialNotesFeed(userId: string): Promise<SocialNoteDTO[]> {
    const follows = await Follow.find({
      followerId: userId,
      status: 'accepted',
    });
    const followingIds = follows.map((f) => f.followingId);

    const eligibleAuthorIds = [new mongoose.Types.ObjectId(userId), ...followingIds];

    const notes = await SocialNote.find({
      authorId: { $in: eligibleAuthorIds },
      isExpired: false,
      expiresAt: { $gt: new Date() },
    })
      .populate('authorId', 'username displayName avatarUrl isVerified')
      .populate('musicTrackId')
      .sort({ createdAt: -1 });

    const noteIds = notes.map((n) => n._id);
    const userLikes = await Like.find({
      userId,
      targetType: 'social_note',
      targetId: { $in: noteIds },
    });
    const likedSet = new Set(userLikes.map((l) => l.targetId.toString()));

    return notes.map((n) => {
      const author = n.authorId as any;
      const track = n.musicTrackId as any;
      const nid = n._id.toString();

      return {
        id: nid,
        authorId: author ? author._id.toString() : '',
        author: {
          id: author ? author._id.toString() : '',
          username: author?.username || '',
          displayName: author?.displayName || '',
          avatarUrl: author?.avatarUrl,
          isVerified: author?.isVerified,
        },
        text: n.text,
        emoji: n.emoji,
        musicTrack: track
          ? {
              id: track._id.toString(),
              title: track.title,
              artist: track.artist,
              duration: track.duration,
              audioUrl: track.audioUrl,
              coverUrl: track.coverUrl,
            }
          : undefined,
        audience: n.audience,
        likesCount: n.likesCount,
        isLiked: likedSet.has(nid),
        expiresAt: n.expiresAt.toISOString(),
        createdAt: n.createdAt.toISOString(),
      };
    });
  }

  async likeSocialNote(userId: string, noteId: string): Promise<void> {
    const note = await SocialNote.findById(noteId);
    if (!note) throw new Error('Social note not found');

    const existingLike = await Like.findOne({
      userId,
      targetType: 'social_note',
      targetId: noteId,
    });

    if (existingLike) {
      await Like.findByIdAndDelete(existingLike._id);
      await SocialNote.findByIdAndUpdate(noteId, { $inc: { likesCount: -1 } });
    } else {
      await Like.create({
        userId,
        targetType: 'social_note',
        targetId: noteId,
      });
      await SocialNote.findByIdAndUpdate(noteId, { $inc: { likesCount: 1 } });
    }
  }
}

export const noteService = new NoteService();

