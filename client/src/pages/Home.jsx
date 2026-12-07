import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Code2, Plus, ArrowRight, Sparkles, Users, Zap } from 'lucide-react';

export default function Home() {
  const navigate = useNavigate();
  const [roomId, setRoomId] = useState('');
  const [username, setUsername] = useState('');

  const handleGenerateRoomId = () => {
    const id = crypto.randomUUID().slice(0, 8).toUpperCase();
    setRoomId(id);
    toast.success('Generated a new Room ID');
  };

  const handleJoinRoom = (e) => {
    e.preventDefault();

    const cleanRoomId = roomId.trim();
    const cleanUsername = username.trim();

    if (!cleanRoomId || !cleanUsername) {
      toast.error('Please enter both a Room ID and your username.');
      return;
    }

    navigate(`/room/${cleanRoomId}`, {
      state: { username: cleanUsername },
    });
  };

  return (
    <div className="min-h-screen bg-surface text-gray-100 flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-panel border border-border rounded-2xl p-8 shadow-2xl">
        {/* Brand Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-brand/15 border border-brand/30 flex items-center justify-center text-brand">
            <Code2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">PairCode</h1>
            <p className="text-xs text-gray-400">AI-Powered Real-Time Collaborative Editor</p>
          </div>
        </div>

        {/* Join / Create Form */}
        <form onSubmit={handleJoinRoom} className="space-y-4">
          <div>
            <label htmlFor="roomId" className="block text-xs font-medium text-gray-300 mb-1.5">
              Room ID
            </label>
            <div className="flex gap-2">
              <input
                id="roomId"
                type="text"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                placeholder="e.g. A1B2C3D4"
                className="flex-1 bg-surface border border-border rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand transition-colors"
              />
              <button
                type="button"
                onClick={handleGenerateRoomId}
                className="px-3.5 py-2.5 rounded-lg bg-surface border border-border hover:border-brand text-xs font-medium text-gray-200 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Generate new Room ID"
              >
                <Plus className="w-4 h-4 text-brand" />
                New
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="username" className="block text-xs font-medium text-gray-300 mb-1.5">
              Display Name
            </label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your name"
              className="w-full bg-surface border border-border rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand transition-colors"
            />
          </div>

          <button
            type="submit"
            className="w-full mt-2 bg-brand hover:bg-brand-hover text-white font-medium text-sm py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            Join Coding Room
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Feature Highlights */}
        <div className="mt-7 pt-6 border-t border-border grid grid-cols-3 gap-2 text-center">
          <div className="flex flex-col items-center gap-1">
            <Zap className="w-4 h-4 text-brand" />
            <span className="text-[11px] text-gray-400">Live Sync</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <Sparkles className="w-4 h-4 text-brand" />
            <span className="text-[11px] text-gray-400">Shared AI</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <Users className="w-4 h-4 text-brand" />
            <span className="text-[11px] text-gray-400">Live Presence</span>
          </div>
        </div>
      </div>
    </div>
  );
}