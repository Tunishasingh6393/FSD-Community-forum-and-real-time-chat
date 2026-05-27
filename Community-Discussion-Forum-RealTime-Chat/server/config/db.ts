/**
 * Server database layer managing JSON persistence with seeded data.
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { User, Category, Tag, Post, Comment, Room, Message, Notification, Flag } from '../../client/src/types';

// Database State Structure
export interface DbState {
  users: User[];
  categories: Category[];
  tags: Tag[];
  posts: Post[];
  comments: Comment[];
  rooms: Room[];
  messages: Message[];
  notifications: Notification[];
  flags: Flag[];
}

const DB_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'db.json');

// Helper function to hash passwords safely
export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password + '_salt_1298!').digest('hex');
}

// Initial seed data
const SEED_USERS: User[] = [
  {
    id: 'user_admin',
    email: 'admin@community.com',
    password: hashPassword('admin123'),
    name: 'Sarah Connor (Admin)',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80',
    role: 'ADMIN',
    bio: 'Lead moderator and administrator. Ping me for site feedback or policy discussions.',
    createdAt: new Date('2026-01-10T10:00:00Z').toISOString()
  },
  {
    id: 'user_mod',
    email: 'mod@community.com',
    password: hashPassword('mod123'),
    name: 'Marcus Wright (Mod)',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80',
    role: 'MOD',
    bio: 'Committed to keeping the forums helpful and friendly! Reach out if you need content reviews.',
    createdAt: new Date('2026-02-15T12:00:00Z').toISOString()
  },
  {
    id: 'user_alice',
    email: 'alice@community.com',
    password: hashPassword('alice123'),
    name: 'Alice Developer',
    avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=120&auto=format&fit=crop&q=80',
    role: 'MEMBER',
    bio: 'Fullstack Software Engineer | React, Node.js & WebSockets fanatic. Building microservices.',
    createdAt: new Date('2026-03-01T14:30:00Z').toISOString()
  },
  {
    id: 'user_bob',
    email: 'bob@community.com',
    password: hashPassword('bob123'),
    name: 'Bob Designer',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop&q=80',
    role: 'MEMBER',
    bio: 'UI/UX Visual Designer. Love creating clean bento-box layouts, minimal interfaces, and Tailwind patterns.',
    createdAt: new Date('2026-03-05T09:15:00Z').toISOString()
  }
];

const SEED_CATEGORIES: Category[] = [
  {
    id: 'cat_general',
    name: 'General Discussion',
    slug: 'general',
    desc: 'The center stage! Introduce yourself, chat about off-topic items, and connect with the community.',
    color: 'bg-emerald-100 text-emerald-800 border-emerald-250 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/50'
  },
  {
    id: 'cat_tech',
    name: 'Software & Technology',
    slug: 'technology',
    desc: 'Discuss frontend frameworks, backend microservices, DB architectures, and modern engineering practices.',
    color: 'bg-blue-105 text-blue-800 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900/50'
  },
  {
    id: 'cat_showcase',
    name: 'Project Showcases',
    slug: 'showcases',
    desc: 'Share your side projects, startup ideas, code repositories, design mockups, and gather feedback.',
    color: 'bg-purple-105 text-purple-800 border-purple-200 dark:bg-purple-950/40 dark:text-purple-400 dark:border-purple-900/50'
  }
];

const SEED_POSTS: Post[] = [
  {
    id: 'post_1',
    authorId: 'user_alice',
    authorName: 'Alice Developer',
    authorAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=120&auto=format&fit=crop&q=80',
    categoryId: 'cat_tech',
    categoryName: 'Software & Technology',
    title: 'Why I Prefer Server-Sent Events (SSE) or WebSockets vs Long-Polling',
    contentMd: `When scaling real-time notification feeds, choosing the right transport protocol is critical. Here's a brief review of options:\n\n1. **Long Polling**: Inefficient. Opens/closes connections constantly, overloading Express servers and clogging nginx routing tables.\n2. **SSE (Server-Sent Events)**: Amazing for simple unidirectional broadcast strings. Supported out of the box in browsers, handles reconnections natively.\n3. **WebSockets (Socket.io)**: King of bidirectional channels. Best when clients need to stream state, trigger writing-indicators, or DM multiple parties concurrently with minimal packet overhead.\n\nWhat are your thoughts or challenges with scaling WebSocket rooms under horizontal Redis PubSub adaptors?`,
    createdAt: new Date('2026-05-25T11:00:00Z').toISOString(),
    updatedAt: new Date('2026-05-25T11:00:00Z').toISOString(),
    score: 8,
    votes: {
      'user_alice': 'UP',
      'user_bob': 'UP',
      'user_admin': 'UP',
      'user_mod': 'UP'
    },
    tags: ['websockets', 'architecture', 'node'],
    commentCount: 2
  },
  {
    id: 'post_2',
    authorId: 'user_bob',
    authorName: 'Bob Designer',
    authorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop&q=80',
    categoryId: 'cat_showcase',
    categoryName: 'Project Showcases',
    title: 'Showcase: Minimalist Bento Grid Analytics Dashboard built with Tailwind v4',
    contentMd: `Hey everyone! I just completed my first layout design experiment using Tailwind CSS v4's new container features and @tailwindcss/vite compiler. \n\nKey design elements:\n* Strict 8px baseline rhythm\n* High contrast typography: JetBrains Mono for metrics, Inter for titles\n* Smooth CSS spring-action transitions for cards\n* Safe off-white dark-adaptive shades\n\nI would love your feedback on the dark-mode layout contrast. Check the screenshots and live preview. Does it feel too flat, or just right?`,
    createdAt: new Date('2026-05-26T15:20:00Z').toISOString(),
    updatedAt: new Date('2026-05-26T15:20:00Z').toISOString(),
    score: 5,
    votes: {
      'user_bob': 'UP',
      'user_alice': 'UP'
    },
    tags: ['design', 'tailwind', 'frontend'],
    commentCount: 1
  }
];

const SEED_COMMENTS: Comment[] = [
  {
    id: 'comm_1',
    postId: 'post_1',
    authorId: 'user_bob',
    authorName: 'Bob Designer',
    authorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop&q=80',
    contentMd: `For 90% of dashboard projects, unidirectional feeds (like simple notifications) could easily survive on SSE, but building features like live typing-bubbles, cursors, or multiplayer canvas sync without WebSockets is a nightmare. Excellent technical breakdown!`,
    parentId: null,
    createdAt: new Date('2026-05-25T12:15:00Z').toISOString(),
    updatedAt: new Date('2026-05-25T12:15:00Z').toISOString(),
    score: 2,
    votes: {
      'user_bob': 'UP',
      'user_alice': 'UP'
    }
  },
  {
    id: 'comm_2',
    postId: 'post_1',
    authorId: 'user_alice',
    authorName: 'Alice Developer',
    authorAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=120&auto=format&fit=crop&q=80',
    contentMd: `Spot on! For gaming or high-collaborative tools, the back-and-forth overhead reduction makes full-duplex WebSockets unmatched.`,
    parentId: 'comm_1',
    createdAt: new Date('2026-05-25T13:00:00Z').toISOString(),
    updatedAt: new Date('2026-05-25T13:00:00Z').toISOString(),
    score: 1,
    votes: {
      'user_alice': 'UP'
    }
  },
  {
    id: 'comm_3',
    postId: 'post_2',
    authorId: 'user_admin',
    authorName: 'Sarah Connor (Admin)',
    authorAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80',
    contentMd: `This is incredibly polished. The high-contrast metrics stand out beautiful. Thanks for adding detailed README instructions as well!`,
    parentId: null,
    createdAt: new Date('2026-05-26T18:00:00Z').toISOString(),
    updatedAt: new Date('2026-05-26T18:00:00Z').toISOString(),
    score: 2,
    votes: {
      'user_admin': 'UP',
      'user_bob': 'UP'
    }
  }
];

const SEED_ROOMS: Room[] = [
  {
    id: 'room_general',
    type: 'CHANNEL',
    name: 'general',
    slug: 'general',
    desc: 'Public channel for general chit-chat and greetings.',
    memberIds: ['user_admin', 'user_mod', 'user_alice', 'user_bob']
  },
  {
    id: 'room_help',
    type: 'CHANNEL',
    name: 'dev-support',
    slug: 'dev-support',
    desc: 'Ask questions about JavaScript / TypeScript, web builds, and project deployment.',
    memberIds: ['user_admin', 'user_mod', 'user_alice']
  }
];

const SEED_MESSAGES: Message[] = [
  {
    id: 'msg_1',
    roomId: 'room_general',
    authorId: 'user_alice',
    authorName: 'Alice Developer',
    authorAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=120&auto=format&fit=crop&q=80',
    type: 'TEXT',
    text: 'Hey everyone! Welcome to our brand-new community hub. Test any feature here!',
    createdAt: new Date('2026-05-27T10:00:00Z').toISOString()
  },
  {
    id: 'msg_2',
    roomId: 'room_general',
    authorId: 'user_bob',
    authorName: 'Bob Designer',
    authorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop&q=80',
    type: 'TEXT',
    text: 'Wow, the real-time websocket connection works perfectly fine! Let’s add more threads.',
    createdAt: new Date('2026-05-27T10:05:00Z').toISOString()
  }
];

class Database {
  private state: DbState = {
    users: [],
    categories: [],
    tags: [],
    posts: [],
    comments: [],
    rooms: [],
    messages: [],
    notifications: [],
    flags: []
  };

  constructor() {
    this.init();
  }

  private init() {
    try {
      if (!fs.existsSync(DB_DIR)) {
        fs.mkdirSync(DB_DIR, { recursive: true });
      }

      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        this.state = JSON.parse(raw);
        console.log('[DATABASE] Loaded existing state from disk.');
      } else {
        console.log('[DATABASE] DB file not found. Seeding initial data.');
        this.state = {
          users: [...SEED_USERS],
          categories: [...SEED_CATEGORIES],
          tags: [
            { id: 'tag_ws', name: 'websockets' },
            { id: 'tag_arch', name: 'architecture' },
            { id: 'tag_design', name: 'design' },
            { id: 'tag_tw', name: 'tailwind' },
            { id: 'tag_node', name: 'node' },
            { id: 'tag_front', name: 'frontend' }
          ],
          posts: [...SEED_POSTS],
          comments: [...SEED_COMMENTS],
          rooms: [...SEED_ROOMS],
          messages: [...SEED_MESSAGES],
          notifications: [
            {
              id: 'not_1',
              userId: 'user_alice',
              type: 'REPLY',
              title: 'New Reply Received',
              content: 'Bob Designer replied to your post on "SSE vs WebSockets"',
              seen: false,
              linkUrl: '/discussion/post_1',
              createdAt: new Date('2026-05-25T12:15:00Z').toISOString()
            }
          ],
          flags: [
            {
              id: 'flag_1',
              targetType: 'POST',
              targetId: 'post_2',
              reporterId: 'user_alice',
              reporterName: 'Alice Developer',
              targetContent: 'Minimalist Bento Grid Analytics Dashboard...',
              reason: 'This is in showcase, maybe the poster should include GitHub links.',
              status: 'PENDING',
              createdAt: new Date('2026-05-26T20:00:00Z').toISOString()
            }
          ]
        };
        this.save();
      }
    } catch (err) {
      console.error('[DATABASE] Error initializing database, using in-memory state.', err);
    }
  }

  public save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.state, null, 2), 'utf-8');
    } catch (err) {
      console.error('[DATABASE] Failed to write database state to disk.', err);
    }
  }

  // State Getters
  public getUsers(): User[] { return this.state.users; }
  public getCategories(): Category[] { return this.state.categories; }
  public getTags(): Tag[] { return this.state.tags; }
  public getPosts(): Post[] { return this.state.posts; }
  public getComments(): Comment[] { return this.state.comments; }
  public getRooms(): Room[] { return this.state.rooms; }
  public getMessages(): Message[] { return this.state.messages; }
  public getNotifications(): Notification[] { return this.state.notifications; }
  public getFlags(): Flag[] { return this.state.flags; }

  // Setters (Modifying State)
  public addUser(user: User) { this.state.users.push(user); this.save(); }
  public addPost(post: Post) { this.state.posts.push(post); this.save(); }
  public updatePost(post: Post) {
    const idx = this.state.posts.findIndex(p => p.id === post.id);
    if (idx !== -1) {
      this.state.posts[idx] = post;
      this.save();
    }
  }
  public addComment(comment: Comment) { 
    this.state.comments.push(comment); 
    // Update comment counter in post
    const post = this.state.posts.find(p => p.id === comment.postId);
    if (post) {
      post.commentCount = (post.commentCount || 0) + 1;
      this.updatePost(post);
    }
    this.save(); 
  }
  public updateComment(comment: Comment) {
    const idx = this.state.comments.findIndex(c => c.id === comment.id);
    if (idx !== -1) {
      this.state.comments[idx] = comment;
      this.save();
    }
  }
  public addRoom(room: Room) { this.state.rooms.push(room); this.save(); }
  public addMessage(message: Message) { this.state.messages.push(message); this.save(); }
  public addNotification(notif: Notification) { this.state.notifications.push(notif); this.save(); }
  public markNotificationsAsSeen(userId: string) {
    this.state.notifications.forEach(n => {
      if (n.userId === userId) n.seen = true;
    });
    this.save();
  }
  public addFlag(flag: Flag) { this.state.flags.push(flag); this.save(); }
  public updateFlag(flag: Flag) {
    const idx = this.state.flags.findIndex(f => f.id === flag.id);
    if (idx !== -1) {
      this.state.flags[idx] = flag;
      this.save();
    }
  }

  // Delete Actions
  public deletePost(postId: string) {
    this.state.posts = this.state.posts.filter(p => p.id !== postId);
    this.state.comments = this.state.comments.filter(c => c.postId !== postId);
    this.state.flags = this.state.flags.filter(f => !(f.targetType === 'POST' && f.targetId === postId));
    this.save();
  }

  public deleteComment(commentId: string) {
    const comment = this.state.comments.find(c => c.id === commentId);
    if (comment) {
      this.state.comments = this.state.comments.filter(c => c.id !== commentId);
      // Decrement comment count
      const post = this.state.posts.find(p => p.id === comment.postId);
      if (post) {
        post.commentCount = Math.max(0, (post.commentCount || 0) - 1);
        this.updatePost(post);
      }
    }
    this.save();
  }

  // Special utilities for resets (easy testing for students)
  public resetDatabase() {
    if (fs.existsSync(DB_FILE)) {
      fs.unlinkSync(DB_FILE);
    }
    this.init();
  }
}

export const db = new Database();
