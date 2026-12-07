import { useLocation, useNavigate, useParams } from 'react-router-dom';

export default function EditorPage() {
  const { roomId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const username = location.state?.username || 'Guest';

  return (
    <div className="min-h-screen bg-surface text-gray-100 flex flex-col items-center justify-center gap-4">
      <h2 className="text-xl font-semibold text-white">
        Room: <span className="text-brand">{roomId}</span>
      </h2>
      <p className="text-sm text-gray-400">Joined as {username}</p>
      <button
        onClick={() => navigate('/')}
        className="px-4 py-2 rounded-lg bg-panel border border-border hover:border-brand text-sm cursor-pointer"
      >
        Back to Home
      </button>
    </div>
  );
}