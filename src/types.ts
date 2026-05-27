/**
 * Shared Type Definitions for Community Discussion Forum with Real-Time Chat
 */

export type Role = 'MEMBER' | 'MOD' | 'ADMIN';
export type VoteType = 'UP' | 'DOWN';
export type RoomType = 'CHANNEL' | 'DM';
export type MsgType = 'TEXT' | 'IMAGE';

export interface User {
  id: string;
  email: string;
  password?: string; // Excluded in public profiles
  name: string;
  avatarUrl: string;
  role: Role;
  bio?: string;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  desc: string;
  color: string; // Tailwind color classes for tag rendering
}

export interface Tag {
  id: string;
  name: string;
}

export interface Post {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  categoryId: string;
  categoryName: string;
  title: string;
  contentMd: string;
  createdAt: string;
  updatedAt: string;
  score: number;
  votes: Record<string, VoteType>; // maps userId => VoteType
  tags: string[];
  commentCount: number;
}

export interface Comment {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  contentMd: string;
  parentId: string | null; // null for top-level, string representing parent comment ID for threaded replies
  createdAt: string;
  updatedAt: string;
  score: number;
  votes: Record<string, VoteType>; // maps userId => VoteType
}

export interface Room {
  id: string;
  type: RoomType;
  name: string; // Channel name or DM user combination
  slug?: string;
  desc?: string;
  isPrivate?: boolean;
  memberIds: string[];
}

export interface Message {
  id: string;
  roomId: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  type: MsgType;
  text: string;
  fileUrl?: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: 'MENTION' | 'REPLY' | 'VOTE' | 'DM' | 'SYSTEM';
  title: string;
  content: string;
  seen: boolean;
  linkUrl: string;
  createdAt: string;
}

export interface Flag {
  id: string;
  targetType: 'POST' | 'COMMENT';
  targetId: string;
  reporterId: string;
  reporterName: string;
  targetContent: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
}
