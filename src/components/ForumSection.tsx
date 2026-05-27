import React, { useState, useEffect } from 'react';
import { User, Post, Comment, Category, Tag } from '../types';
import { 
  Plus, 
  Search, 
  MessageSquare, 
  ArrowUp, 
  ArrowDown, 
  MessageCircle, 
  Calendar, 
  X, 
  Send,
  Flag,
  Sparkles,
  RefreshCw,
  AlertTriangle,
  User as UserIcon,
  Tag as TagIcon,
  Clock
} from 'lucide-react';

interface ForumSectionProps {
  currentUser: User;
  token: string;
}

export default function ForumSection({ currentUser, token }: ForumSectionProps) {
  // Forums States
  const [posts, setPosts] = useState<Post[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Active selected thread view
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newCommentText, setNewCommentText] = useState('');
  const [replyToCommId, setReplyToCommId] = useState<string | null>(null);

  // New post workflow states
  const [isCreatingPost, setIsCreatingPost] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostCatId, setNewPostCatId] = useState('');
  const [newPostContent, setNewPostContent] = useState('');
  const [newPostTags, setNewPostTags] = useState('');

  // AI Assistant states inside the forum thread
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState<string | null>(null);

  // Moderate reporting modal states
  const [reportingItem, setReportingItem] = useState<{ type: 'POST' | 'COMMENT'; id: string } | null>(null);
  const [reportReason, setReportReason] = useState('');
  
  // Generic logs
  const [statusMsg, setStatusMsg] = useState<{ text: string; error: boolean } | null>(null);

  // Load Categories, Tags and Posts on mount
  useEffect(() => {
    fetch('/api/categories')
      .then(r => r.json())
      .then(setCategories)
      .catch(console.error);

    fetch('/api/tags')
      .then(r => r.json())
      .then(setTags)
      .catch(console.error);

    loadPostsList();
  }, [activeCategory, activeTag]);

  // Load or filter posts
  const loadPostsList = () => {
    let url = `/api/posts?`;
    if (activeCategory) url += `categoryId=${activeCategory}&`;
    if (activeTag) url += `tag=${activeTag}&`;
    if (searchQuery.trim()) url += `search=${encodeURIComponent(searchQuery)}&`;

    fetch(url)
      .then(r => r.json())
      .then(setPosts)
      .catch(console.error);
  };

  // Helper trigger to load all comments of selected post
  const loadCommentsList = (postId: string) => {
    fetch(`/api/posts/${postId}/comments`)
      .then(r => r.json())
      .then(setComments)
      .catch(console.error);
  };

  const handlePostVote = (pId: string, direction: 'UP' | 'DOWN') => {
    const post = posts.find(p => p.id === pId);
    if (!post) return;

    // Optimistic Update
    const previousVotes = { ...post.votes };
    const currentVote = post.votes[currentUser.id];
    let newVote: 'UP' | 'DOWN' | null = direction;
    if (currentVote === direction) {
      newVote = null; // undo vote
    }

    const updatedVotes = { ...post.votes };
    if (!newVote) {
      delete updatedVotes[currentUser.id];
    } else {
      updatedVotes[currentUser.id] = newVote;
    }

    // Calc score
    let score = 0;
    Object.values(updatedVotes).forEach(v => {
      if (v === 'UP') score += 1;
      if (v === 'DOWN') score -= 1;
    });

    const refreshedPost = { ...post, score, votes: updatedVotes };
    setPosts(posts.map(p => p.id === pId ? refreshedPost : p));
    if (selectedPost && selectedPost.id === pId) {
      setSelectedPost(refreshedPost);
    }

    // Send to REST API to persist
    fetch(`/api/posts/${pId}/vote`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ direction: newVote })
    })
      .then(res => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then(data => {
        // Re-align server calculation if different
        const aligned = { ...refreshedPost, score: data.score, votes: data.votes };
        setPosts(posts.map(p => p.id === pId ? aligned : p));
        if (selectedPost && selectedPost.id === pId) {
          setSelectedPost(aligned);
        }
      })
      .catch(() => {
        // Fallback on error
        const rolledBackPost = { ...post, votes: previousVotes };
        let rolledScore = 0;
        Object.values(previousVotes).forEach(v => {
          if (v === 'UP') rolledScore += 1;
          if (v === 'DOWN') rolledScore -= 1;
        });
        rolledBackPost.score = rolledScore;
        setPosts(posts.map(p => p.id === pId ? rolledBackPost : p));
      });
  };

  const handleCommentVote = (cId: string, direction: 'UP' | 'DOWN') => {
    const comment = comments.find(c => c.id === cId);
    if (!comment) return;

    const previousVotes = { ...comment.votes };
    const currentVote = comment.votes[currentUser.id];
    let newVote: 'UP' | 'DOWN' | null = direction;
    if (currentVote === direction) newVote = null;

    const updatedVotes = { ...comment.votes };
    if (!newVote) {
      delete updatedVotes[currentUser.id];
    } else {
      updatedVotes[currentUser.id] = newVote;
    }

    let score = 0;
    Object.values(updatedVotes).forEach(v => {
      if (v === 'UP') score += 1;
      if (v === 'DOWN') score -= 1;
    });

    const refreshedComment = { ...comment, score, votes: updatedVotes };
    setComments(comments.map(c => c.id === cId ? refreshedComment : c));

    // Send API
    fetch(`/api/comments/${cId}/vote`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ direction: newVote })
    })
      .then(res => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then(data => {
        const aligned = { ...refreshedComment, score: data.score, votes: data.votes };
        setComments(comments.map(c => c.id === cId ? aligned : c));
      })
      .catch(() => {
        const rolledBack = { ...comment, votes: previousVotes };
        let rolledScore = 0;
        Object.values(previousVotes).forEach(v => {
          if (v === 'UP') rolledScore += 1;
          if (v === 'DOWN') rolledScore -= 1;
        });
        rolledBack.score = rolledScore;
        setComments(comments.map(c => c.id === cId ? rolledBack : c));
      });
  };

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPostTitle || !newPostContent || !newPostCatId) return;

    setStatusMsg(null);

    // Parse tag names
    const parsedTags = newPostTags
      .split(',')
      .map(t => t.trim())
      .filter(t => t.length > 0);

    fetch('/api/posts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        title: newPostTitle,
        contentMd: newPostContent,
        categoryId: newPostCatId,
        tags: parsedTags
      })
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to submit post');
        return data;
      })
      .then(newPost => {
        setPosts([newPost, ...posts]);
        setIsCreatingPost(false);
        setNewPostTitle('');
        setNewPostContent('');
        setNewPostTags('');
        setStatusMsg({ text: 'Discussion thread successfully posted!', error: false });
        setTimeout(() => setStatusMsg(null), 3500);
      })
      .catch(err => {
        setStatusMsg({ text: err.message, error: true });
      });
  };

  const handleDeletePost = (postId: string) => {
    if (!window.confirm('Are your sure you want to permanently delete this discussion thread?')) return;

    fetch(`/api/posts/${postId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => {
        if (!res.ok) throw new Error('Deletion request failed');
        setPosts(posts.filter(p => p.id !== postId));
        setSelectedPost(null);
        setStatusMsg({ text: 'Post deleted.', error: false });
        setTimeout(() => setStatusMsg(null), 3000);
      })
      .catch(err => alert(err.message));
  };

  const handleDeleteComment = (cId: string) => {
    if (!window.confirm('Delete comment permanently?')) return;

    fetch(`/api/comments/${cId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => {
        if (!res.ok) throw new Error('Deletion failed');
        setComments(comments.filter(c => c.id !== cId));
        if (selectedPost) {
          const updated = { ...selectedPost, commentCount: Math.max(0, selectedPost.commentCount - 1) };
          setSelectedPost(updated);
          setPosts(posts.map(p => p.id === selectedPost.id ? updated : p));
        }
      })
      .catch(err => alert(err.message));
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommentText.trim() || !selectedPost) return;

    fetch(`/api/posts/${selectedPost.id}/comments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        contentMd: newCommentText,
        parentId: replyToCommId
      })
    })
      .then(async (res) => {
        if (!res.ok) {
          const errData = await res.json();
          throw new Error(errData.error || 'Failed to submit comment');
        }
        return res.json();
      })
      .then(newComm => {
        setComments([...comments, newComm]);
        setNewCommentText('');
        setReplyToCommId(null);

        // Update counts
        const updated = { ...selectedPost, commentCount: selectedPost.commentCount + 1 };
        setSelectedPost(updated);
        setPosts(posts.map(p => p.id === selectedPost.id ? updated : p));
      })
      .catch(err => {
        alert(err.message);
      });
  };

  // Automated Gemini AI response in the thread
  const handleAskAiAdvisor = () => {
    if (!selectedPost) return;
    setIsAiLoading(true);
    setAiResponse(null);

    fetch('/api/ai/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: `Review this forum discussion thread titled "${selectedPost.title}" and formulate a professional, supportive, expert answer or suggestion summarizing architectural best practices or code solutions.`,
        threadContext: `Post Title: ${selectedPost.title}\nPost Body: ${selectedPost.contentMd}\nComments size: ${comments.length}`
      })
    })
      .then(r => {
        if (!r.ok) throw new Error('API down');
        return r.json();
      })
      .then(data => {
        setAiResponse(data.reply);
      })
      .catch(() => {
        setAiResponse("AI services are sleeping. Configure GEMINI_API_KEY to retrieve instant live code recommendations.");
      })
      .finally(() => {
        setIsAiLoading(false);
      });
  };

  // Submit moderate content flag
  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingItem || !reportReason.trim()) return;

    fetch('/api/moderation/flag', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        targetType: reportingItem.type,
        targetId: reportingItem.id,
        reason: reportReason
      })
    })
      .then(async res => {
        if (!res.ok) throw new Error();
        setReportingItem(null);
        setReportReason('');
        setStatusMsg({ text: 'Thank you. Content flagged and loaded to MOD triage queue.', error: false });
        setTimeout(() => setStatusMsg(null), 3000);
      })
      .catch(() => alert('Reporting submission failed'));
  };

  // Recursive Thread Comments Renderer
  const renderCommentsBranch = (parentId: string | null, depth = 0) => {
    const branchList = comments.filter(c => c.parentId === parentId);
    if (branchList.length === 0) return null;

    return (
      <div className={`space-y-4 ${depth > 0 ? 'border-l border-slate-200 dark:border-slate-800 pl-4 mt-2 ml-1' : ''}`}>
        {branchList.map(comm => {
          const hasVotedUp = comm.votes[currentUser.id] === 'UP';
          const hasVotedDown = comm.votes[currentUser.id] === 'DOWN';
          const isOwner = comm.authorId === currentUser.id || currentUser.role === 'ADMIN' || currentUser.role === 'MOD';

          return (
            <div key={comm.id} className="bg-slate-50 dark:bg-slate-900/60 p-3.5 rounded-lg border border-slate-100 dark:border-slate-800 text-xs">
              
              {/* Header profile */}
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <img 
                    src={comm.authorAvatar} 
                    alt={comm.authorName} 
                    className="w-5 h-5 rounded-full object-cover" 
                    referrerPolicy="no-referrer"
                  />
                  <span className="font-bold text-slate-800 dark:text-slate-200">{comm.authorName}</span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {new Date(comm.createdAt).toLocaleDateString()}
                  </span>
                </div>
                
                {/* Voting & moderation headers */}
                <div className="flex items-center gap-1">
                  <button 
                    onClick={() => handleCommentVote(comm.id, 'UP')}
                    className={`p-1 rounded transition ${hasVotedUp ? 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/20' : 'text-slate-400 hover:bg-slate-200/50'}`}
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <span className="font-mono text-[11px] font-bold px-1 text-slate-700 dark:text-slate-300">
                    {comm.score}
                  </span>
                  <button 
                    onClick={() => handleCommentVote(comm.id, 'DOWN')}
                    className={`p-1 rounded transition ${hasVotedDown ? 'text-red-600 bg-red-50 dark:bg-red-950/20' : 'text-slate-400 hover:bg-slate-200/50'}`}
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Text content */}
              <p className="text-slate-700 dark:text-slate-300 font-sans leading-relaxed whitespace-pre-wrap pl-1 mb-2">
                {comm.contentMd}
              </p>

              {/* Footer controllers */}
              <div className="flex items-center gap-3 border-t border-slate-150/40 dark:border-slate-800/40 pt-2 text-[10px]">
                <button
                  type="button" 
                  onClick={() => setReplyToCommId(replyToCommId === comm.id ? null : comm.id)}
                  className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <MessageCircle className="w-3 h-3" />
                  <span>Reply Branch</span>
                </button>

                <button 
                  type="button"
                  onClick={() => setReportingItem({ type: 'COMMENT', id: comm.id })}
                  className="text-slate-400 hover:text-amber-500 font-medium flex items-center gap-1 cursor-pointer ml-auto"
                >
                  <Flag className="w-3 h-3" />
                  <span>Flag</span>
                </button>

                {isOwner && (
                  <button 
                    type="button"
                    onClick={() => handleDeleteComment(comm.id)}
                    className="text-red-400 hover:text-red-600 font-medium flex items-center gap-1 cursor-pointer"
                  >
                    Delete
                  </button>
                )}
              </div>

              {/* Dynamic local reply box inline editor */}
              {replyToCommId === comm.id && (
                <form onSubmit={handleAddComment} className="mt-3 bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-950 p-2.5 rounded-lg flex gap-2">
                  <input 
                    type="text"
                    required
                    className="flex-1 px-3 py-1.5 bg-slate-50 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none"
                    placeholder={`Replying directly to ${comm.authorName}...`}
                    value={newCommentText}
                    onChange={(e) => setNewCommentText(e.target.value)}
                  />
                  <button 
                    type="submit"
                    className="px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Send className="w-3 h-3" />
                    <span>Send</span>
                  </button>
                </form>
              )}

              {/* Recursive nested comments on this branch */}
              {renderCommentsBranch(comm.id, depth + 1)}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-white dark:bg-slate-950 font-sans">
      
      {/* Search Header Bar */}
      <div className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex items-center justify-between shrink-0">
        <div className="relative w-80">
          <Search className="w-4 h-4 absolute left-3 top-3.5 text-slate-400" />
          <input 
            type="text"
            className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-600 text-slate-800 dark:text-slate-100 placeholder-slate-400"
            placeholder="Search discussion topics or tags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadPostsList()}
          />
        </div>

        <button 
          onClick={() => {
            setIsCreatingPost(true);
            setNewPostCatId(categories[0]?.id || '');
          }}
          id="btn-trigger-new-post"
          className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Discussion</span>
        </button>
      </div>

      {/* Categories Horizontal Banner */}
      <div className="px-6 py-3 bg-slate-50/50 dark:bg-slate-900/40 border-b border-slate-200/50 dark:border-slate-800/60 flex flex-wrap gap-2 items-center shrink-0">
        <button
          onClick={() => { setActiveCategory(null); setActiveTag(null); }}
          className={`px-3 py-1 text-[11px] font-bold rounded-full transition cursor-pointer ${
            !activeCategory && !activeTag 
              ? 'bg-slate-800 text-white dark:bg-slate-100 dark:text-slate-900' 
              : 'bg-slate-200/70 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-750'
          }`}
        >
          🌍 All Feed
        </button>
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => { setActiveCategory(cat.id); setActiveTag(null); }}
            className={`px-3 py-1 text-[11px] font-bold rounded-full border transition cursor-pointer ${
              activeCategory === cat.id
                ? 'bg-indigo-600 text-white border-indigo-500'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-850'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {statusMsg && (
        <div className={`mx-6 mt-4 p-3.5 rounded-lg text-xs flex items-center gap-2 border ${
          statusMsg.error 
            ? 'bg-red-50 border-red-200 text-red-700 dark:bg-red-950/30 dark:border-red-900/50 dark:text-red-400' 
            : 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/30 dark:border-emerald-900/50 dark:text-emerald-400'
        }`}>
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Main split grid panel: listing vs active details */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Posts List Section */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-xs font-extrabold font-mono tracking-wider text-slate-400 uppercase">
              {activeCategory ? 'Category Filtered Threads' : activeTag ? `Tag: #${activeTag}` : 'Recent Community Threads'} ({posts.length})
            </h3>
            <button 
              onClick={loadPostsList}
              className="p-1.5 hover:bg-slate-100 rounded dark:hover:bg-slate-900 text-slate-400 hover:text-slate-700 transition"
              title="Refresh discussion list"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          {posts.length === 0 ? (
            <div className="text-center py-20 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
              <MessageSquare className="w-8 h-8 text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">No discussion threads found.</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Be the first to introduce a topic!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {posts.map(p => {
                const hasVotedUp = p.votes[currentUser.id] === 'UP';
                const hasVotedDown = p.votes[currentUser.id] === 'DOWN';

                return (
                  <div 
                    key={p.id}
                    className={`flex items-start gap-4 p-4 min-h-[105px] border rounded-xl hover:shadow-sm transition ${
                      selectedPost?.id === p.id 
                        ? 'bg-slate-50/70 border-indigo-600 dark:bg-slate-900/40 dark:border-indigo-600' 
                        : 'bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-850'
                    }`}
                  >
                    {/* Votes panel column */}
                    <div className="flex flex-col items-center shrink-0 bg-slate-55 dark:bg-slate-800/40 px-2 py-1.5 rounded-lg border border-slate-100 dark:border-slate-800/50">
                      <button 
                        onClick={() => handlePostVote(p.id, 'UP')}
                        id={`vote-up-post-${p.id}`}
                        className={`p-1 rounded hover:bg-indigo-50 dark:hover:bg-indigo-950/20 transition ${
                          hasVotedUp ? 'text-indigo-600 scale-110' : 'text-slate-400'
                        }`}
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300 py-0.5">
                        {p.score}
                      </span>
                      <button 
                        onClick={() => handlePostVote(p.id, 'DOWN')}
                        id={`vote-down-post-${p.id}`}
                        className={`p-1 rounded hover:bg-red-50 dark:hover:bg-red-950/20 transition ${
                          hasVotedDown ? 'text-red-600 scale-110' : 'text-slate-400'
                        }`}
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Metadata Content */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between h-full">
                      <div>
                        {/* Categories header */}
                        <div className="flex items-center gap-2 mb-1.5 text-[10px] text-slate-400">
                          <span className="font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                            {p.categoryName}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-300" />
                            {new Date(p.createdAt).toLocaleDateString()}
                          </span>
                        </div>

                        {/* Title click activates detail panel */}
                        <button
                          onClick={() => {
                            setSelectedPost(p);
                            loadCommentsList(p.id);
                            setReplyToCommId(null);
                            setAiResponse(null);
                          }}
                          id={`post-title-${p.id}`}
                          className="font-bold text-sm text-slate-900 dark:text-slate-100 hover:text-indigo-650 dark:hover:text-indigo-400 hover:underline transition text-left block leading-tight mb-2 cursor-pointer"
                        >
                          {p.title}
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[10px]">
                        {/* Profile User */}
                        <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                          <img 
                            src={p.authorAvatar} 
                            alt={p.authorName} 
                            className="w-4.5 h-4.5 rounded-full object-cover shrink-0"
                            referrerPolicy="no-referrer"
                          />
                          <span className="font-bold">{p.authorName}</span>
                        </div>

                        {/* Tags list */}
                        {p.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 items-center">
                            {p.tags.map((tg, idx) => (
                              <button
                                key={idx}
                                onClick={() => setActiveTag(activeTag === tg ? null : tg)}
                                className={`px-2 py-0.5 border rounded-md text-[9px] font-mono font-semibold transition cursor-pointer ${
                                  activeTag === tg 
                                    ? 'bg-indigo-600 text-white border-indigo-500' 
                                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-500 dark:bg-slate-900 dark:border-slate-800'
                                }`}
                              >
                                #{tg}
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Comments count */}
                        <div className="flex items-center gap-1 text-slate-400">
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span className="font-bold font-mono">{p.commentCount} comments</span>
                        </div>
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Thread Detail Panel Drawer */}
        {selectedPost && (
          <div className="w-[450px] border-l border-slate-200 dark:border-slate-850 bg-white dark:bg-slate-950 flex flex-col h-full shrink-0 overflow-hidden">
            
            {/* Drawer Header */}
            <div className="px-5 py-4 bg-slate-55 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-850 flex items-center justify-between shrink-0">
              <div className="font-mono text-[10px] text-indigo-500 font-bold uppercase tracking-wide flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> Post conversation details
              </div>
              <button 
                onClick={() => setSelectedPost(null)}
                className="p-1 hover:bg-slate-150 rounded dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Container */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              
              {/* Core Original Thread Content */}
              <div className="bg-slate-55 dark:bg-slate-900/30 p-4 rounded-xl border border-slate-200/60 dark:border-slate-850">
                <div className="flex items-center gap-2 text-[10px] text-slate-400 mb-2">
                  <span className="bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900 px-2 py-0.5 rounded font-bold uppercase">
                    {selectedPost.categoryName}
                  </span>
                  <span>•</span>
                  <span>{new Date(selectedPost.createdAt).toLocaleDateString()}</span>
                </div>

                <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100 leading-tight mb-3">
                  {selectedPost.title}
                </h2>

                <div className="flex items-center gap-2 mb-4 text-xs font-semibold bg-white dark:bg-slate-905 p-2 rounded-lg border border-slate-100 dark:border-slate-850">
                  <img src={selectedPost.authorAvatar} alt={selectedPost.authorName} className="w-6 h-6 rounded-full object-cover" referrerPolicy="no-referrer" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-slate-800 dark:text-slate-200 truncate">{selectedPost.authorName}</div>
                    <div className="text-[9px] text-slate-400">Contributor</div>
                  </div>
                </div>

                {/* Markdown body wrapper */}
                <p className="text-xs text-slate-700 dark:text-slate-350 leading-relaxed font-sans whitespace-pre-wrap pb-4">
                  {selectedPost.contentMd}
                </p>

                {/* Core Original Thread Actions bar */}
                <div className="border-t border-slate-200/55 dark:border-slate-800 pt-3 flex items-center justify-between text-[10px]">
                  <button 
                    onClick={() => setReportingItem({ type: 'POST', id: selectedPost.id })}
                    className="text-slate-400 hover:text-amber-500 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>Report Post</span>
                  </button>

                  <div className="flex items-center gap-2 font-mono font-bold text-slate-400">
                    <span>Votes Score:</span>
                    <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-indigo-600 dark:text-indigo-400">
                      {selectedPost.score}
                    </span>
                  </div>

                  {selectedPost.authorId === currentUser.id && (
                    <button 
                      onClick={() => handleDeletePost(selectedPost.id)}
                      className="text-red-400 hover:text-red-600 font-bold"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>

              {/* Ask Gemini Advisor Integration Block */}
              <div className="bg-gradient-to-br from-indigo-50/50 to-purple-50/50 dark:from-slate-900/60 dark:to-indigo-950/20 p-4 rounded-xl border border-indigo-100 dark:border-indigo-950/50 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400 animate-pulse" />
                    <h3 className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                      Gemini Copilot Reviewer
                    </h3>
                  </div>
                  <button
                    onClick={handleAskAiAdvisor}
                    disabled={isAiLoading}
                    className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-[10px] font-bold transition flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                  >
                    {isAiLoading ? <RefreshCw className="w-3 h-3 animate-spin" /> : 'Get Live AI Advice'}
                  </button>
                </div>

                <p className="text-[10px] text-slate-500 dark:text-indigo-200/70 leading-relaxed font-sans mt-1">
                  Click to summon Gemini to summarize guidelines, audit the code blocks in this thread, or suggest modular design recipes instantly!
                </p>

                {aiResponse && (
                  <div className="bg-white dark:bg-slate-900/90 p-3.5 rounded-lg border border-indigo-100 dark:border-indigo-900/60 text-[11px] text-slate-705 dark:text-slate-300 font-sans leading-relaxed whitespace-pre-wrap max-h-60 overflow-y-auto">
                    {aiResponse}
                  </div>
                )}
              </div>

              {/* Comment Thread listing */}
              <div className="space-y-3">
                <h4 className="text-[11px] font-extrabold font-mono text-slate-400 uppercase tracking-widest pt-2">
                  Thread Responses ({comments.length})
                </h4>

                {/* Primary top branch recursive comment entries */}
                {comments.filter(c => c.parentId === null).length === 0 ? (
                  <p className="text-center py-6 text-xs text-slate-400 font-sans">
                    No replies yet. Start the discussion below!
                  </p>
                ) : (
                  <div className="space-y-4">
                    {renderCommentsBranch(null)}
                  </div>
                )}
              </div>

            </div>

            {/* Bottom Input to submit comments */}
            <div className="bg-slate-55 dark:bg-slate-900 p-4 border-t border-slate-200 dark:border-slate-800 shrink-0">
              <form onSubmit={handleAddComment} className="flex gap-2">
                <input 
                  type="text"
                  required
                  className="flex-1 px-3 py-2 bg-white dark:bg-slate-805 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-600"
                  placeholder="Post a helpful comment answer..."
                  value={newCommentText}
                  onChange={(e) => {
                    setNewCommentText(e.target.value);
                    if (!e.target.value) setReplyToCommId(null);
                  }}
                />
                <button 
                  type="submit"
                  id="submit-comment-btn"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </div>

          </div>
        )}

      </div>

      {/* CREATE NEW DISCUSSION THREAD MODAL */}
      {isCreatingPost && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 relative">
            <button 
              onClick={() => setIsCreatingPost(false)}
              className="absolute right-4 top-4 p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-400 hover:text-slate-600 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 mb-2">
              <MessageSquare className="w-5 h-5 text-indigo-600" /> Let's Start a Community Discussion
            </h2>
            <p className="text-[11px] text-slate-500 mb-4 font-sans">
              Write title tags, select one workspace category, and specify code questions in markdown blocks.
            </p>

            <form onSubmit={handleCreatePost} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1 font-mono uppercase tracking-wide">
                  Topic Title *
                </label>
                <input 
                  type="text"
                  required
                  placeholder="e.g., How to configure multiple Socket.IO rooms horizontally via Redis?"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-600"
                  value={newPostTitle}
                  onChange={(e) => setNewPostTitle(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1 font-mono uppercase tracking-wide">
                    Workspace Category *
                  </label>
                  <select
                    required
                    className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-slate-100 focus:outline-none"
                    value={newPostCatId}
                    onChange={(e) => setNewPostCatId(e.target.value)}
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1 font-mono uppercase tracking-wide">
                    Tags (comma separated)
                  </label>
                  <input 
                    type="text"
                    placeholder="react, sse, logic"
                    className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none"
                    value={newPostTags}
                    onChange={(e) => setNewPostTags(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1 font-mono uppercase tracking-wide">
                  Topic Description (Markdown Supported) *
                </label>
                <textarea 
                  required
                  rows={6}
                  placeholder="Describe your issue, explain your code challenges, or showcase screenshots mockups link..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-600 font-sans"
                  value={newPostContent}
                  onChange={(e) => setNewPostContent(e.target.value)}
                />
              </div>

              <button 
                type="submit"
                id="submit-post-btn"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg py-2.5 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Submit Forum Discussion</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* SUBMIT REPORT MODAL (MODERATION FLOW) */}
      {reportingItem && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-805 shadow-2xl p-5 relative">
            <button 
              onClick={() => setReportingItem(null)}
              className="absolute right-4 top-4 p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 transition"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5 mb-2">
              <Flag className="w-4.5 h-4.5 text-amber-500 shrink-0" />
              <span>Report Content To Staff</span>
            </h3>
            <p className="text-[10px] text-slate-500 mb-4 leading-normal">
              Flagged items will instantly populate the Moderator Queue so Sarah or Marcus can review the guidelines match.
            </p>

            <form onSubmit={handleSubmitReport} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1 font-mono uppercase">
                  Specify Violation Reason *
                </label>
                <textarea 
                  required
                  rows={3}
                  className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none"
                  placeholder="e.g., Harassment, toxic language, spam links, or inaccurate off-topic code."
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                />
              </div>

              <button 
                type="submit"
                className="w-full bg-amber-500 hover:bg-amber-600 text-white rounded-lg py-2 text-xs font-semibold"
              >
                Submit Flag Request
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
