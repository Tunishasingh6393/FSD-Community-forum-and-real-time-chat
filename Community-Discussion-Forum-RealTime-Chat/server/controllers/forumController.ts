import { Request, Response } from 'express';
import { db } from '../config/db';
import { Post, Comment } from '../../client/src/types';
import { AuthenticatedRequest } from '../middleware/auth';

export const getCategories = (req: Request, res: Response) => {
  res.json(db.getCategories());
};

export const getTags = (req: Request, res: Response) => {
  res.json(db.getTags());
};

export const getPosts = (req: Request, res: Response) => {
  const { categoryId, tag, search } = req.query;
  let posts = [...db.getPosts()];

  if (categoryId) {
    posts = posts.filter(p => p.categoryId === categoryId);
  }
  if (tag) {
    posts = posts.filter(p => p.tags.includes(tag.toString().toLowerCase()));
  }
  if (search) {
    const q = search.toString().toLowerCase();
    posts = posts.filter(p => p.title.toLowerCase().includes(q) || p.contentMd.toLowerCase().includes(q));
  }

  // Sort by score or timestamp descending
  posts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  res.json(posts);
};

export const createPost = (req: AuthenticatedRequest, res: Response) => {
  const { title, contentMd, categoryId, tags } = req.body;
  if (!title || !contentMd || !categoryId) {
    res.status(400).json({ error: 'Title, category, and content markdown are required' });
    return;
  }

  const category = db.getCategories().find(c => c.id === categoryId);
  if (!category) {
    res.status(400).json({ error: 'Selected community category does not exist' });
    return;
  }

  const user = db.getUsers().find(u => u.id === req.user!.id)!;

  // Process unique tags input
  const processTags: string[] = [];
  if (Array.isArray(tags)) {
    tags.forEach(t => {
      const clean = t.toString().trim().toLowerCase().replace(/#/g, '');
      if (clean && !processTags.includes(clean)) {
        processTags.push(clean);
        // Dynamically add code tag to seed tags if missing
        const existingTag = db.getTags().find(tg => tg.name === clean);
        if (!existingTag) {
          db.getTags().push({ id: 'tag_' + Math.random().toString(36).slice(2, 7), name: clean });
        }
      }
    });
  }

  const newPost: Post = {
    id: 'post_' + Math.random().toString(36).slice(2, 11),
    authorId: user.id,
    authorName: user.name,
    authorAvatar: user.avatarUrl,
    categoryId: category.id,
    categoryName: category.name,
    title: title.trim(),
    contentMd: contentMd,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    score: 1,
    votes: {
      [user.id]: 'UP'
    },
    tags: processTags,
    commentCount: 0
  };

  db.addPost(newPost);
  res.status(201).json(newPost);
};

export const votePost = (req: AuthenticatedRequest, res: Response) => {
  const { direction } = req.body; // 'UP' | 'DOWN' | null
  const postId = req.params.id;
  const userId = req.user!.id;

  if (direction !== 'UP' && direction !== 'DOWN' && direction !== null) {
    res.status(400).json({ error: 'Vote must be UP, DOWN, or null (remove vote)' });
    return;
  }

  const post = db.getPosts().find(p => p.id === postId);
  if (!post) {
    res.status(404).json({ error: 'Post not found' });
    return;
  }

  if (!direction) {
    delete post.votes[userId];
  } else {
    post.votes[userId] = direction;
  }

  let score = 0;
  Object.values(post.votes).forEach(v => {
    if (v === 'UP') score += 1;
    if (v === 'DOWN') score -= 1;
  });

  post.score = score;
  db.updatePost(post);

  res.json({ score, votes: post.votes });
};

export const deletePost = (req: AuthenticatedRequest, res: Response) => {
  const post = db.getPosts().find(p => p.id === req.params.id);
  if (!post) {
    res.status(404).json({ error: 'Post not found' });
    return;
  }

  if (post.authorId !== req.user!.id && req.user!.role !== 'ADMIN' && req.user!.role !== 'MOD') {
    res.status(403).json({ error: 'Permission denied. Unauthorized deletion action.' });
    return;
  }

  db.deletePost(req.params.id);
  res.json({ success: true, message: 'Discussion post deleted successfully' });
};

export const getComments = (req: Request, res: Response) => {
  const comments = db.getComments().filter(c => c.postId === req.params.postId);
  res.json(comments);
};

export const createComment = (req: AuthenticatedRequest, res: Response) => {
  const { contentMd, parentId } = req.body;
  const postId = req.params.postId;

  if (!contentMd) {
    res.status(400).json({ error: 'Comment body cannot be blank' });
    return;
  }

  const post = db.getPosts().find(p => p.id === postId);
  if (!post) {
    res.status(404).json({ error: 'Post target not found' });
    return;
  }

  const user = db.getUsers().find(u => u.id === req.user!.id)!;

  const newComment: Comment = {
    id: 'comm_' + Math.random().toString(36).slice(2, 11),
    postId: postId,
    authorId: user.id,
    authorName: user.name,
    authorAvatar: user.avatarUrl,
    contentMd: contentMd,
    parentId: parentId || null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    score: 1,
    votes: {
      [user.id]: 'UP'
    }
  };

  db.addComment(newComment);

  // Push notifications
  if (parentId) {
    const parentComment = db.getComments().find(c => c.id === parentId);
    if (parentComment && parentComment.authorId !== user.id) {
      db.addNotification({
        id: 'not_' + Math.random().toString(36).slice(2, 11),
        userId: parentComment.authorId,
        type: 'REPLY',
        title: 'New Reply to Your Comment',
        content: `${user.name} replied thread: "${contentMd.slice(0, 40)}${contentMd.length > 40 ? '...' : ''}"`,
        seen: false,
        linkUrl: `/discussion/${postId}`,
        createdAt: new Date().toISOString()
      });
    }
  } else if (post.authorId !== user.id) {
    // Original thread author notification
    db.addNotification({
      id: 'not_' + Math.random().toString(36).slice(2, 11),
      userId: post.authorId,
      type: 'REPLY',
      title: 'New Comment on Your Thread',
      content: `${user.name} commented: "${contentMd.slice(0, 40)}${contentMd.length > 40 ? '...' : ''}"`,
      seen: false,
      linkUrl: `/discussion/${postId}`,
      createdAt: new Date().toISOString()
    });
  }

  res.status(201).json(newComment);
};

export const voteComment = (req: AuthenticatedRequest, res: Response) => {
  const { direction } = req.body;
  const commId = req.params.id;
  const userId = req.user!.id;

  if (direction !== 'UP' && direction !== 'DOWN' && direction !== null) {
    res.status(400).json({ error: 'Vote must be UP, DOWN, or null' });
    return;
  }

  const comment = db.getComments().find(c => c.id === commId);
  if (!comment) {
    res.status(404).json({ error: 'Comment not found' });
    return;
  }

  if (!direction) {
    delete comment.votes[userId];
  } else {
    comment.votes[userId] = direction;
  }

  let score = 0;
  Object.values(comment.votes).forEach(v => {
    if (v === 'UP') score += 1;
    if (v === 'DOWN') score -= 1;
  });

  comment.score = score;
  db.updateComment(comment);

  res.json({ score, votes: comment.votes });
};

export const deleteComment = (req: AuthenticatedRequest, res: Response) => {
  const comment = db.getComments().find(c => c.id === req.params.id);
  if (!comment) {
    res.status(404).json({ error: 'Comment not found' });
    return;
  }

  if (comment.authorId !== req.user!.id && req.user!.role !== 'ADMIN' && req.user!.role !== 'MOD') {
    res.status(403).json({ error: 'Unauthorized comment deletion' });
    return;
  }

  db.deleteComment(req.params.id);
  res.json({ success: true, message: 'Comment deleted successfully' });
};
