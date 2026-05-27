import React, { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { User, Room, Message } from '../src/types';
import { 
  Hash, 
  MessageCircle, 
  Send, 
  Plus, 
  Layers, 
  X, 
  Image, 
  Circle, 
  Clock
} from 'lucide-react';

interface ChatSectionProps {
  currentUser: User;
  token: string;
}

export default function ChatSection({ currentUser, token }: ChatSectionProps) {
  // Sockets instance ref
  const socketRef = useRef<Socket | null>(null);

  // Lists state
  const [rooms, setRooms] = useState<Room[]>([]);
  const [activeRoom, setActiveRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<{ id: string; name: string; avatarUrl: string }[]>([]);

  // Input states
  const [typedMessage, setTypedMessage] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [showImageInput, setShowImageInput] = useState(false);

  // Typing state
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isTypingEmitRef = useRef(false);

  // New room/channel modal workflow
  const [isCreatingChannel, setIsCreatingChannel] = useState(false);
  const [newChannelName, setNewChannelName] = useState('');
  const [newChannelDesc, setNewChannelDesc] = useState('');

  // Auto scroll ref element
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  // Phase 1: On mount, load community profiles and standard rooms
  useEffect(() => {
    // 1. Fetch other registered members
    fetch('/api/users', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(r => r.json())
      .then(setAllUsers)
      .catch(console.error);

    // 2. Fetch accessible rooms (channels + active DMs)
    fetchRoomsListAndJoinDefault();
  }, []);

  // Phase 2: Handle Socket.IO connection and hooks setup
  useEffect(() => {
    // Establish client socket node
    const socket = io({
      auth: { token: `Bearer ${token}` },
      reconnectionDelay: 1500,
      reconnectionAttempts: 10
    });

    socketRef.current = socket;

    // Listen to network status alerts
    socket.on('connect', () => {
      console.log('[SOCKET CONNECTED]', socket.id);
    });

    // Handle presence updates from server room list
    socket.on('sys:presence', (list: { id: string; name: string; avatarUrl: string }[]) => {
      setOnlineUsers(list);
    });

    // Listen to live message events
    socket.on('message:new', (msg: Message) => {
      // Append message only if it belongs to currently active room
      setMessages(prev => {
        // Prevent double matching due to race syncs
        if (prev.some(m => m.id === msg.id)) return prev;
        
        if (msg.roomId === activeRoom?.id) {
          return [...prev, msg];
        }
        return prev;
      });
      // Trigger scroll
      scrollToBottom();
    });

    // Listen to live typing indicators
    socket.on('typing:status', ({ roomId, users }: { roomId: string; users: string[] }) => {
      if (roomId === activeRoom?.id) {
        // Exclude the current user from typing lists
        const otherTypers = users.filter(name => name !== currentUser.name);
        setTypingUsers(otherTypers);
      }
    });

    // Clean up
    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, [activeRoom]);

  // Phase 3: Synchronize feed and active channels join when room changes
  useEffect(() => {
    if (!activeRoom) return;

    // Load static message history from disk first
    fetch(`/api/rooms/${activeRoom.id}/messages`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(r => r.json())
      .then(msgs => {
        setMessages(msgs);
        scrollToBottom();
      })
      .catch(console.error);

    // Tell the websocket we are subscribing to this channel
    if (socketRef.current) {
      socketRef.current.emit('room:join', activeRoom.id);
    }

    // Reset typing states
    setTypingUsers([]);
    setTypedMessage('');
    setShowImageInput(false);
    setImageUrl('');
    isTypingEmitRef.current = false;

    return () => {
      if (socketRef.current && activeRoom) {
        socketRef.current.emit('room:leave', activeRoom.id);
      }
    };
  }, [activeRoom]);

  const fetchRoomsListAndJoinDefault = (targetSelectRoomId?: string) => {
    fetch('/api/rooms', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(r => r.json())
      .then((roomsList: Room[]) => {
        setRooms(roomsList);
        
        if (targetSelectRoomId) {
          const matched = roomsList.find(r => r.id === targetSelectRoomId);
          if (matched) {
            setActiveRoom(matched);
            return;
          }
        }

        // Default: If no active room is select, choose general channel, or any channel
        if (!activeRoom && roomsList.length > 0) {
          const general = roomsList.find(r => r.slug === 'general') || roomsList[0];
          setActiveRoom(general);
        }
      })
      .catch(console.error);
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 150);
  };

  // Setup typing emits whenever member keys inputs
  const handleMessageTypingState = (textValue: string) => {
    setTypedMessage(textValue);
    if (!activeRoom || !socketRef.current) return;

    // If text was erased, cease typing emit
    if (!textValue.trim()) {
      if (isTypingEmitRef.current) {
        socketRef.current.emit('typing:update', { roomId: activeRoom.id, isTyping: false });
        isTypingEmitRef.current = false;
      }
      return;
    }

    // If not already emitting typing state, trigger socket
    if (!isTypingEmitRef.current) {
      socketRef.current.emit('typing:update', { roomId: activeRoom.id, isTyping: true });
      isTypingEmitRef.current = true;
    }

    // Debounce the typing state restoration to false
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    
    typingTimeoutRef.current = setTimeout(() => {
      if (socketRef.current && activeRoom) {
        socketRef.current.emit('typing:update', { roomId: activeRoom.id, isTyping: false });
      }
      isTypingEmitRef.current = false;
    }, 3000);
  };

  // Submit/Send action
  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom || !socketRef.current) return;

    const hasText = typedMessage.trim();
    const hasImage = imageUrl.trim();

    if (!hasText && !hasImage) return;

    // Send payload directly via socket connection
    socketRef.current.emit('message:send', {
      roomId: activeRoom.id,
      text: hasText ? typedMessage : 'Sent an image attachment',
      type: hasImage ? 'IMAGE' : 'TEXT',
      fileUrl: hasImage ? imageUrl : undefined
    });

    // Clear and reset typing indicators immediately
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    socketRef.current.emit('typing:update', { roomId: activeRoom.id, isTyping: false });
    isTypingEmitRef.current = false;

    setTypedMessage('');
    setImageUrl('');
    setShowImageInput(false);
    scrollToBottom();
  };

  // Initiate direct message channel selection
  const handleInitiateDM = (targetUser: User) => {
    fetch('/api/rooms', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        type: 'DM',
        targetUserId: targetUser.id
      })
    })
      .then(async r => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error);
        return data;
      })
      .then((dmRoom: Room) => {
        // Change room name layout to simply match recipient directly for prettier UI
        const customNamedRoom = {
          ...dmRoom,
          name: targetUser.name // Override visual title from Express backend preset
        };
        setActiveRoom(customNamedRoom);
        fetchRoomsListAndJoinDefault(dmRoom.id);
      })
      .catch(err => alert(err.message));
  };

  // Submit custom public channel
  const handleCreateChannel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChannelName.trim()) return;

    fetch('/api/rooms', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        type: 'CHANNEL',
        name: newChannelName,
        desc: newChannelDesc
      })
    })
      .then(async r => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error);
        return data;
      })
      .then((newChan: Room) => {
        setIsCreatingChannel(false);
        setNewChannelName('');
        setNewChannelDesc('');
        setActiveRoom(newChan);
        fetchRoomsListAndJoinDefault(newChan.id);
      })
      .catch(err => alert(err.message));
  };

  // Filter channels vs DMs
  const channels = rooms.filter(r => r.type === 'CHANNEL');
  const dms = rooms.filter(r => r.type === 'DM');

  return (
    <div className="flex-1 flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-900 font-sans">
      
      {/* 1. Chats Exploration Left Side panel */}
      <div className="w-64 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col h-full shrink-0">
        
        {/* Horizontal controls */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 shrink-0 flex items-center justify-between">
          <span className="text-xs font-mono font-extrabold uppercase tracking-widest text-slate-400">
            Chat Channels
          </span>
          <button 
            onClick={() => setIsCreatingChannel(true)}
            id="btn-create-channel-modal"
            className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-indigo-600 transition cursor-pointer"
            title="Create Custom Channel"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Channels listing section */}
        <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
          
          {/* Public Channels List */}
          <div className="space-y-1">
            <span className="px-2 pb-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Public Rooms ({channels.length})
            </span>
            {channels.map(chan => {
              const worksActive = activeRoom?.id === chan.id;
              return (
                <button
                  key={chan.id}
                  onClick={() => setActiveRoom(chan)}
                  id={`room-btn-${chan.id}`}
                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer truncate transition ${
                    worksActive 
                      ? 'bg-indigo-50 dark:bg-indigo-950/45 text-indigo-700 dark:text-indigo-400 border border-indigo-100/40 dark:border-indigo-900/40' 
                      : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-900'
                  }`}
                >
                  <Hash className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  <span className="truncate">{chan.slug || chan.name}</span>
                </button>
              );
            })}
          </div>

          {/* Direct Messaging Conversations */}
          <div className="space-y-1">
            <span className="px-2 pb-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Direct Messages ({dms.length})
            </span>
            {dms.map(pDm => {
              const worksActive = activeRoom?.id === pDm.id;
              return (
                <button
                  key={pDm.id}
                  onClick={() => setActiveRoom(pDm)}
                  id={`room-btn-${pDm.id}`}
                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer truncate transition ${
                    worksActive 
                      ? 'bg-indigo-50 dark:bg-indigo-950/45 text-indigo-700 dark:text-indigo-400 border border-indigo-100/40 dark:border-indigo-900/40' 
                      : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-900'
                  }`}
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  <span className="truncate">{pDm.name}</span>
                </button>
              );
            })}
            {dms.length === 0 && (
              <span className="px-2.5 py-1 text-[10px] text-slate-400 italic block">No active DM rooms yet</span>
            )}
          </div>

          {/* Quick Member DM triggers */}
          <div className="space-y-1 pt-2 border-t border-slate-100 dark:border-slate-900">
            <span className="px-2 pb-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Start DM Conversation
            </span>
            <div className="max-h-36 overflow-y-auto space-y-1 px-1">
              {allUsers.filter(u => u.id !== currentUser.id).map(u => (
                <button
                  key={u.id}
                  onClick={() => handleInitiateDM(u)}
                  id={`dm-initiate-${u.id}`}
                  className="w-full flex items-center justify-between text-left px-2 py-1 hover:bg-slate-100 dark:hover:bg-slate-900 rounded text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  <div className="flex items-center gap-1.5 truncate">
                    <img src={u.avatarUrl} alt="" className="w-4 h-4 rounded-full object-cover shrink-0" referrerPolicy="no-referrer" />
                    <span className="truncate font-medium">{u.name}</span>
                  </div>
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* Dynamic Online status presence list footer */}
        <div className="p-3 bg-slate-50 dark:bg-slate-900/30 border-t border-slate-200 dark:border-slate-800">
          <div className="text-[10px] uppercase font-mono font-bold text-slate-400 mb-2 flex items-center gap-1">
            <Circle className="w-2.5 h-2.5 fill-emerald-500 text-emerald-500 animate-pulse" /> Live Online User Presence ({onlineUsers.length})
          </div>
          <div className="flex flex-wrap gap-1.5">
            {onlineUsers.map(userItem => (
              <div 
                key={userItem.id} 
                className="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 rounded text-[9px] font-bold text-slate-600 dark:text-slate-300 border border-slate-200/50 dark:border-slate-700 select-none transition"
                title={`${userItem.name} is currently connected.`}
              >
                <img src={userItem.avatarUrl} alt="" className="w-3 h-3 rounded-full object-cover" referrerPolicy="no-referrer" />
                <span className="truncate max-w-[70px]">{userItem.name.split(' ')[0]}</span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* 2. Chat Feed Area */}
      {activeRoom ? (
        <div className="flex-1 flex flex-col h-full bg-slate-50 dark:bg-slate-900 overflow-hidden">
          
          {/* Active room header details */}
          <div className="bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex items-center justify-between shrink-0">
            <div>
              <div className="flex items-center gap-1 text-sm font-bold text-slate-900 dark:text-slate-100">
                {activeRoom.type === 'CHANNEL' ? '#' : '@'}
                {activeRoom.name || activeRoom.slug}
              </div>
              <p className="text-[10px] text-slate-400 tracking-wide mt-0.5 font-sans leading-none">
                {activeRoom.desc || 'Private bidirectional encryption message tunnel.'}
              </p>
            </div>

            <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400 bg-slate-50 dark:bg-slate-900 px-2.5 py-1 rounded border border-slate-150 dark:border-slate-800">
              <Clock className="w-3 h-3 text-slate-300" /> WebSockets Connected
            </div>
          </div>

          {/* Messages lists container */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
            
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 py-20">
                <MessageCircle className="w-10 h-10 text-slate-300 dark:text-slate-800 mb-2 animate-bounce" />
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">There are no messages in this room yet.</p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">Send the first packet to greet other participants!</p>
              </div>
            ) : (
              <div className="space-y-3 font-sans">
                {messages.map(msg => {
                  const isOwn = msg.authorId === currentUser.id;
                  
                  return (
                    <div 
                      key={msg.id} 
                      className={`flex gap-3 max-w-[85%] ${isOwn ? 'ml-auto flex-row-reverse' : ''}`}
                    >
                      {/* Avatar */}
                      <img 
                        src={msg.authorAvatar} 
                        alt="" 
                        className="w-8 h-8 rounded-full object-cover mt-0.5 border border-slate-200 dark:border-slate-800" 
                        referrerPolicy="no-referrer"
                      />

                      {/* Content Balloon */}
                      <div>
                        {/* Sender metadata */}
                        <div className={`flex items-center gap-2 mb-1 text-[10px] text-slate-400 ${isOwn ? 'justify-end' : ''}`}>
                          <span className="font-bold text-slate-700 dark:text-slate-300">{msg.authorName}</span>
                          <span className="text-slate-300">•</span>
                          <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>

                        <div className={`p-3 rounded-2xl text-xs relative ${
                          isOwn 
                            ? 'bg-indigo-600 text-white rounded-tr-none' 
                            : 'bg-white dark:bg-slate-950 border border-slate-200/65 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-tl-none shadow-xs'
                        }`}>
                          {msg.type === 'IMAGE' && msg.fileUrl && (
                            <div className="mb-2 max-w-sm rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800">
                              <img 
                                src={msg.fileUrl} 
                                alt="Attachment" 
                                className="max-h-48 object-cover w-full h-full"
                                referrerPolicy="no-referrer"
                              />
                            </div>
                          )}
                          <p className="leading-normal whitespace-pre-wrap">{msg.text}</p>
                        </div>
                      </div>

                    </div>
                  );
                })}
                <div ref={feedEndRef} />
              </div>
            )}
          </div>

          {/* Typing Indicator Status Bar bubble wrapper */}
          {typingUsers.length > 0 && (
            <div className="px-6 py-1.5 bg-slate-100/50 dark:bg-slate-900/30 text-[10px] text-slate-400 italic flex items-center gap-1.5 shrink-0 font-sans">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
              </span>
              <span>{typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...</span>
            </div>
          )}

          {/* Chat Form bar inputs */}
          <div className="bg-white dark:bg-slate-955 p-4 border-t border-slate-200 dark:border-slate-800 shrink-0 space-y-2">
            
            {showImageInput && (
              <div className="flex gap-2 p-2 bg-slate-50 dark:bg-slate-900 rounded-lg border border-indigo-100 dark:border-indigo-950 font-sans">
                <input 
                  type="text"
                  className="flex-1 px-2.5 py-1.5 bg-white dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 text-[10px] text-slate-800 dark:text-slate-205 placeholder-slate-400 focus:outline-none placeholder-slate-450"
                  placeholder="Paste Unsplash or external image URL link (e.g. http://site.com/image.jpg)..."
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                />
                <button 
                  type="button"
                  onClick={() => setShowImageInput(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <form onSubmit={handleSendMessage} className="flex gap-2">
              <button 
                type="button" 
                onClick={() => setShowImageInput(!showImageInput)}
                className={`p-2.5 rounded-lg border transition cursor-pointer shrink-0 ${
                  showImageInput 
                    ? 'bg-indigo-50 border-indigo-400 text-indigo-600' 
                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-400 dark:bg-slate-900 dark:border-slate-800'
                }`}
                title="Add Image Attachment"
              >
                <Image className="w-4 h-4" />
              </button>

              <input 
                type="text"
                className="flex-1 px-4 py-2 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-600 placeholder-slate-400"
                placeholder={showImageInput ? "Describe your image file to send..." : `Message ${activeRoom.type === 'CHANNEL' ? '#' : '@'}${activeRoom.name || activeRoom.slug}...`}
                value={typedMessage}
                onChange={(e) => handleMessageTypingState(e.target.value)}
              />

              <button 
                type="submit"
                id="btn-chat-send"
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 shadow-xs cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </form>
          </div>

        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-400 font-sans">
          <Layers className="w-12 h-12 text-slate-350 mb-3 animate-pulse" />
          <p className="font-bold">No conversation workspace active</p>
          <p className="text-xs text-slate-400 mt-1">Select a channel or DM room in the left bar to connect.</p>
        </div>
      )}

      {/* CREATE PUBLIC CHANNEL MODAL */}
      {isCreatingChannel && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 relative animate-in zoom-in-95 duration-150 font-sans">
            <button 
              onClick={() => setIsCreatingChannel(false)}
              className="absolute right-4 top-4 p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5 mb-2">
              <Hash className="w-5 h-5 text-indigo-600" /> Create Custom Chat Room
            </h3>
            <p className="text-[10px] text-slate-550 mb-4 leading-normal">
              Establish a new public chat namespace. Other connected students can instantly see and join this room!
            </p>

            <form onSubmit={handleCreateChannel} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-705 dark:text-slate-300 mb-1 font-mono uppercase">
                  Room Name *
                </label>
                <input 
                  type="text"
                  required
                  placeholder="e.g., job-seekers, system-design"
                  className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-205 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-slate-100 placeholder-slate-405 focus:outline-none"
                  value={newChannelName}
                  onChange={(e) => setNewChannelName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1 font-mono uppercase">
                  Description
                </label>
                <textarea 
                  rows={2}
                  placeholder="Review interview questions or practice DSA together."
                  className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-slate-100 placeholder-slate-405 focus:outline-none"
                  value={newChannelDesc}
                  onChange={(e) => setNewChannelDesc(e.target.value)}
                />
              </div>

              <button 
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg py-2 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                Create Room
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
