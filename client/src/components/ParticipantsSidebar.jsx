import { Copy, LogOut, Users, Wifi, WifiOff, RefreshCw, Code2 } from 'lucide-react';
import toast from 'react-hot-toast';

const getInitials = (name = '') => {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
};

export default function ParticipantsSidebar({
  roomId,
  participants,
  currentUsername,
  connectionStatus,
  onLeaveRoom,
}) {
  const handleCopyRoomId = async () => {
    try {
      await navigator.clipboard.writeText(roomId);
      toast.success('Room ID copied to clipboard');
    } catch {
      toast.error('Failed to copy Room ID');
    }
  };

  const statusConfig = {
    connected: {
      label: 'Connected',
      color: 'text-emerald-400',
      dot: 'bg-emerald-400',
      Icon: Wifi,
    },
    reconnecting: {
      label: 'Reconnecting...',
      color: 'text-amber-400',
      dot: 'bg-amber-400 animate-pulse',
      Icon: RefreshCw,
    },
    disconnected: {
      label: 'Disconnected',
      color: 'text-rose-400',
      dot: 'bg-rose-400',
      Icon: WifiOff,
    },
  };

  const status = statusConfig[connectionStatus] || statusConfig.disconnected;
  const StatusIcon = status.Icon;

  return (
    <aside className="w-64 shrink-0 bg-panel border-r border-border flex flex-col justify-between h-full">
      <div className="flex flex-col min-h-0 flex-1">
        {/* Brand & Room ID */}
        <div className="p-4 border-b border-border space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand/15 border border-brand/30 flex items-center justify-center text-brand">
              <Code2 className="w-4 h-4" />
            </div>
            <span className="font-bold text-white tracking-tight">PairCode</span>
          </div>

          <div className="bg-surface border border-border rounded-lg px-3 py-2 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-gray-400">Room ID</p>
              <p className="text-xs font-mono text-white truncate">{roomId}</p>
            </div>
            <button
              onClick={handleCopyRoomId}
              className="p-1.5 rounded-md hover:bg-panel text-gray-400 hover:text-brand transition-colors cursor-pointer"
              title="Copy Room ID"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Connection Status */}
          <div className="flex items-center gap-2 text-xs">
            <span className={`w-2 h-2 rounded-full ${status.dot}`} />
            <StatusIcon className={`w-3.5 h-3.5 ${status.color}`} />
            <span className={status.color}>{status.label}</span>
          </div>
        </div>

        {/* Active Participants List */}
        <div className="p-4 flex-1 overflow-y-auto">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-gray-300">
              <Users className="w-3.5 h-3.5 text-brand" />
              <span>Participants</span>
            </div>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-surface border border-border text-gray-300">
              {participants.length}
            </span>
          </div>

          <ul className="space-y-2">
            {participants.map((user) => {
              const isMe = user.username === currentUsername;
              return (
                <li
                  key={user.socketId}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg bg-surface/60 border border-border/60"
                >
                  <div className="w-7 h-7 rounded-full bg-brand/20 border border-brand/40 text-brand text-xs font-semibold flex items-center justify-center shrink-0">
                    {getInitials(user.username)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-gray-100 truncate">
                      {user.username}
                      {isMe && <span className="ml-1.5 text-[10px] text-brand">(You)</span>}
                    </p>
                  </div>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Leave Room */}
      <div className="p-4 border-t border-border">
        <button
          onClick={onLeaveRoom}
          className="w-full py-2 px-3 rounded-lg bg-surface hover:bg-rose-500/10 border border-border hover:border-rose-500/40 text-gray-300 hover:text-rose-400 text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Leave Room
        </button>
      </div>
    </aside>
  );
}