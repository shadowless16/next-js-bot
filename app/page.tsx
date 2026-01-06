
'use client';

import { useState, useEffect } from 'react';

interface Post {
  _id: string;
  pillar: string;
  content: string;
  platform: string;
  timestamp: string;
}

export default function Dashboard() {
  const [history, setHistory] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState<'feed' | 'create'>('create');
  const [status, setStatus] = useState<string>('');

  const fetchHistory = async () => {
    try {
      const res = await fetch('/api/history');
      const data = await res.json();
      if (data.success) {
        setHistory(data.posts);
      }
    } catch (error) {
      console.error('Failed to load history', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleManualPost = async (pillar: string, platform: string) => {
    setProcessing(true);
    setStatus(`Posting to ${platform}...`);
    
    // Demo key insertion
    const DEMO_KEY = 'my-secret-key-123'; 

    try {
      const res = await fetch(`/api/test-post?pillar=${pillar}&platform=${platform}&key=${DEMO_KEY}`);
      const data = await res.json();
      
      if (data.success) {
        setStatus('✅ Success!');
        fetchHistory();
      } else {
        setStatus(`❌ Error: ${data.error}`);
      }
    } catch (error) {
      setStatus('❌ Network Error');
    } finally {
      setProcessing(false);
      setTimeout(() => setStatus(''), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white pb-20 font-sans">
      {/* Mobile Top Bar */}
      <div className="sticky top-0 z-50 bg-black/80 backdrop-blur-md border-b border-white/10 p-4 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold bg-linear-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
            Bot Admin
          </h1>
          <p className="text-[10px] text-gray-400">Next.js • Online</p>
        </div>
        <div className="h-8 w-8 rounded-full bg-linear-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-xs font-bold">
          AD
        </div>
      </div>

      {/* Main Content Area */}
      <main className="p-4 space-y-6">
        
        {/* Status Banner */}
        {status && (
          <div className="fixed top-20 left-4 right-4 z-50 animate-in slide-in-from-top-4 fade-in duration-300">
            <div className="bg-gray-800 border border-white/10 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center justify-center text-sm font-medium">
              {status}
            </div>
          </div>
        )}

        {activeTab === 'create' && (
          <div className="space-y-6 animate-in slide-in-from-right-4 fade-in duration-300">
             {/* Quick Stats Carousel */}
             <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar">
                <div className="min-w-[140px] bg-gray-900/50 p-4 rounded-2xl border border-white/5">
                   <div className="text-gray-400 text-xs mb-1">Total Posts</div>
                   <div className="text-2xl font-bold">{history.length}</div>
                </div>
                <div className="min-w-[140px] bg-gray-900/50 p-4 rounded-2xl border border-white/5">
                   <div className="text-gray-400 text-xs mb-1">Next Run</div>
                   <div className="text-2xl font-bold text-green-400">14:00</div>
                </div>
             </div>

             {/* Action Grid */}
             <div>
               <h2 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Twitter Actions</h2>
               <div className="grid grid-cols-2 gap-3">
                  <MobileButton 
                    label="Value Bomb" 
                    icon="💣" 
                    onClick={() => handleManualPost('value_bombs', 'twitter')} 
                    disabled={processing}
                    color="from-blue-600 to-blue-400"
                  />
                  <MobileButton 
                    label="Build Public" 
                    icon="🔨" 
                    onClick={() => handleManualPost('build_in_public', 'twitter')} 
                    disabled={processing}
                    color="from-blue-600 to-blue-400"
                  />
                  <MobileButton 
                    label="Engagement" 
                    icon="🎣" 
                    onClick={() => handleManualPost('engagement_hooks', 'twitter')} 
                    disabled={processing}
                    color="from-blue-600 to-blue-400" 
                  />
                  <MobileButton 
                    label="Real Talk" 
                    icon="🗣️" 
                    onClick={() => handleManualPost('real_talk', 'twitter')} 
                    disabled={processing}
                    color="from-blue-600 to-blue-400"
                  />
               </div>
             </div>

             <div>
               <h2 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">LinkedIn Actions</h2>
               <div className="grid grid-cols-2 gap-3">
                  <MobileButton 
                    label="Learning" 
                    icon="🎓" 
                    onClick={() => handleManualPost('learning_journey', 'linkedin')} 
                    disabled={processing}
                    color="from-blue-800 to-blue-600"
                  />
                  <MobileButton 
                    label="Build Public" 
                    icon="🚀" 
                    onClick={() => handleManualPost('build_in_public', 'linkedin')} 
                    disabled={processing}
                     color="from-blue-800 to-blue-600"
                  />
               </div>
             </div>
          </div>
        )}

        {activeTab === 'feed' && (
          <div className="space-y-4 animate-in slide-in-from-left-4 fade-in duration-300">
            <div className="flex justify-between items-center mb-2">
               <h2 className="text-lg font-bold">Recent Activity</h2>
               <button onClick={fetchHistory} className="text-xs text-blue-400 p-2">Refresh</button>
            </div>
            
            {loading ? (
               <div className="text-center py-10 text-gray-500">Loading feed...</div>
            ) : (
              history.map((post) => (
                <div key={post._id} className="bg-gray-900 border border-white/5 p-4 rounded-2xl space-y-3">
                   <div className="flex justify-between items-start">
                      <div className="flex items-center gap-2">
                         <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${
                           post.platform === 'twitter' ? 'bg-sky-500/20 text-sky-400' : 'bg-blue-600/20 text-blue-400'
                         }`}>
                           {post.platform.toUpperCase()}
                         </span>
                         <span className="text-[10px] text-gray-500">{new Date(post.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                      </div>
                   </div>
                   <p className="text-sm text-gray-300 leading-relaxed font-light">
                     {post.content}
                   </p>
                </div>
              ))
            )}
          </div>
        )}

      </main>

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-black/90 backdrop-blur-xl border-t border-white/10 h-16 flex justify-around items-center z-40 pb-safe">
        <NavButton 
          active={activeTab === 'create'} 
          onClick={() => setActiveTab('create')} 
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>}
          label="Actions"
        />
        <NavButton 
          active={activeTab === 'feed'} 
          onClick={() => setActiveTab('feed')} 
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" /></svg>}
          label="History"
        />
      </div>
    </div>
  );
}

function MobileButton({ label, icon, onClick, disabled, color }: any) {
  return (
    <button 
      onClick={onClick}
      disabled={disabled}
      className={`relative overflow-hidden group p-4 rounded-2xl bg-linear-to-br ${color} transition-all active:scale-95 disabled:opacity-50`}
    >
       <div className="relative z-10 flex flex-col items-center gap-2">
         <span className="text-2xl">{icon}</span>
         <span className="text-xs font-bold text-white tracking-wide">{label}</span>
       </div>
       <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
    </button>
  );
}

function NavButton({ active, onClick, icon, label }: any) {
  return (
    <button onClick={onClick} className={`flex flex-col items-center space-y-1 transition-colors ${active ? 'text-white' : 'text-gray-600'}`}>
       {icon}
       <span className="text-[10px] font-medium">{label}</span>
    </button>
  );
}
