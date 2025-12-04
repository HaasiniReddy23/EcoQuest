import React, { useState, useEffect, useMemo, useRef } from 'react';

import { 
  Camera, 
  MapPin, 
  Users, 
  Trophy, 
  Info, 
  Home, 
  Leaf, 
  Trash2, 
  ArrowRight, 
  ArrowLeft,
  Award,
  Calendar,
  CheckCircle,
  User,
  Plus,
  Activity,
  LogOut,
  Download,
  Share2,
  Star,
  Heart,
  Sparkles,
  Cloud
} from 'lucide-react';
import html2canvas from 'html2canvas';
import MapComponent from './MapComponent';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInAnonymously, 
  onAuthStateChanged,
  updateProfile,
  signInWithCustomToken
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  onSnapshot, 
  doc, 
  updateDoc, 
  setDoc, 
  getDoc,
  increment,
  serverTimestamp,
  query,
  orderBy,
  limit
} from 'firebase/firestore';

// --- Firebase Configuration & Init ---
const firebaseConfig = {
  apiKey: "AIzaSyDnnkxPCwBy1ph_HOmY_Y0XBwU8KrAFHHo",
  authDomain: "ecoquest-716e8.firebaseapp.com",
  projectId: "ecoquest-716e8",
  storageBucket: "ecoquest-716e8.firebasestorage.app",
  messagingSenderId: "526836132106",
  appId: "1:526836132106:web:bf593022973c711b06f2f3",
  measurementId: "G-6YRE2SP4VV"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
// const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
const appId = 'ecoquest-app';

// --- Confetti Component ---
const Confetti = ({ active }) => {
  if (!active) return null;
  return (
    <div className="fixed inset-0 pointer-events-none z-[120] overflow-hidden">
      {[...Array(50)].map((_, i) => (
        <div
          key={i}
          className="absolute animate-confetti"
          style={{
            left: `${Math.random() * 100}%`,
            top: `-20px`,
            backgroundColor: ['#FFD700', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4'][Math.floor(Math.random() * 5)],
            width: `${Math.random() * 10 + 5}px`,
            height: `${Math.random() * 10 + 5}px`,
            animationDelay: `${Math.random() * 2}s`,
            animationDuration: `${Math.random() * 3 + 2}s`,
            borderRadius: Math.random() > 0.5 ? '50%' : '2px',
          }}
        />
      ))}
    </div>
  );
};

// --- Components ---

// 1. Navigation Button (Jelly Effect)
const NavButton = ({ label, icon: Icon, active, onClick, colorClass }) => (
  <button
    onClick={onClick}
    className={`
      flex flex-col items-center justify-center p-2 rounded-2xl transition-all duration-500 transform relative overflow-hidden group
      ${active ? 'scale-110 -translate-y-4 shadow-xl ring-4 ring-white/80' : 'opacity-80 hover:opacity-100 hover:-translate-y-1'}
      ${colorClass}
      min-w-[75px] h-[75px] md:w-24 md:h-24
    `}
  >
    {active && <div className="absolute inset-0 bg-white/20 animate-pulse rounded-2xl"></div>}
    <div className={`transition-transform duration-300 ${active ? 'animate-bounce-custom' : 'group-hover:rotate-12'}`}>
      <Icon className={`w-7 h-7 md:w-9 md:h-9 mb-1 ${active ? 'text-slate-900 drop-shadow-sm' : 'text-slate-700'}`} strokeWidth={2.5} />
    </div>
    <span className={`text-[10px] md:text-xs font-black uppercase tracking-wider ${active ? 'text-slate-900' : 'text-slate-700'}`}>{label}</span>
    
    {/* Active Indicator Dot */}
    {active && <div className="absolute -bottom-2 w-1.5 h-1.5 bg-slate-900 rounded-full"></div>}
  </button>
);

// 2. Content Card (Glassmorphism & Soft Shadows)
const Card = ({ children, className = "", noPadding = false }) => (
  <div className={`
    bg-white/90 backdrop-blur-sm rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] 
    border-2 border-white/50 hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all duration-300
    ${noPadding ? '' : 'p-6 md:p-8'} ${className}
  `}>
    {children}
  </div>
);

// 3. Cute Title
const GameTitle = ({ children, size = "text-3xl", color="text-slate-800" }) => (
  <h2 className={`${size} font-black ${color} tracking-tight font-sans mb-4 drop-shadow-sm flex items-center gap-2`}>
    {children}
  </h2>
);

// 4. Modal (Bouncy Entry)
const Modal = ({ isOpen, onClose, children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md animate-fade-in">
      <div className="bg-white rounded-[2.5rem] p-6 w-full max-w-sm shadow-2xl border-4 border-white relative animate-pop-in">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 w-10 h-10 bg-slate-100 hover:bg-slate-200 rounded-full flex items-center justify-center transition-colors text-slate-500"
        >
          <Plus className="rotate-45" size={24} strokeWidth={3} />
        </button>
        {children}
      </div>
    </div>
  );
};


const CertificateModal = ({ isOpen, onClose, userName, type, date }) => {
  const certificateRef = useRef(null);

  if (!isOpen) return null;

  const isCleaning = type === 'clean';
  const title = isCleaning ? "Super Cleaner!" : "Report Hero!";
  const colorTheme = isCleaning ? "from-yellow-300 to-orange-300" : "from-blue-300 to-indigo-300";
  const icon = isCleaning ? <Star size={64} className="text-white drop-shadow-md animate-spin-slow" fill="currentColor" /> : <Leaf size={64} className="text-white drop-shadow-md animate-bounce" fill="currentColor" />;

  // Download certificate as image
  const handleDownload = async () => {
    try {
      const certificateElement = certificateRef.current;
      if (!certificateElement) return;

      // Capture the certificate as canvas
      const canvas = await html2canvas(certificateElement, {
        backgroundColor: '#ffffff',
        scale: 2,
        logging: false,
      });

      // Convert to blob and download
      canvas.toBlob((blob) => {
        if (!blob) return;
        
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `EcoQuest-Certificate-${userName.replace(/\s/g, '-')}-${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        
        // Clean up immediately
        setTimeout(() => {
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
        }, 100);
        
        alert('Certificate downloaded! Check your Downloads folder 📥');
      });

    } catch (error) {
      console.error('Download error:', error);
      alert('Oops! Could not download certificate. Try again!');
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-lg animate-fade-in">
      <div className="relative w-full max-w-md transform transition-all scale-100 animate-pop-in">
        
        {/* Confetti Explosion behind */}
        <div className="absolute -inset-10 bg-gradient-to-r from-pink-500 via-red-500 to-yellow-500 opacity-20 blur-3xl rounded-full animate-pulse"></div>

        {/* Certificate Container - This gets captured */}
        <div ref={certificateRef} className={`bg-gradient-to-br ${colorTheme} p-1 rounded-[3rem] shadow-2xl`}>
            <div className="bg-white rounded-[2.8rem] p-8 text-center relative overflow-hidden border-4 border-white/50">
                
                {/* Decorative BG Elements */}
                <div className="absolute top-[-20px] left-[-20px] w-24 h-24 bg-yellow-200 rounded-full opacity-50"></div>
                <div className="absolute bottom-[-20px] right-[-20px] w-32 h-32 bg-blue-100 rounded-full opacity-50"></div>

                <div className="relative z-10">
                    <div className="w-24 h-24 mx-auto mb-4 bg-gradient-to-tr from-white/40 to-white/10 rounded-full flex items-center justify-center shadow-inner">
                        {icon}
                    </div>
                    
                    <h2 className="font-black text-3xl md:text-4xl text-slate-800 mb-2 tracking-tight">
                        {title}
                    </h2>
                    
                    <p className="text-slate-500 font-medium mb-1 uppercase tracking-widest text-xs">Awarded To</p>
                    <h3 className="font-black text-3xl text-indigo-600 mb-4 transform -rotate-2 inline-block bg-indigo-50 px-4 py-1 rounded-xl border-2 border-indigo-100 border-dashed">
                        {userName || "Eco Friend"}
                    </h3>
                    
                    <p className="text-slate-600 font-medium leading-relaxed mb-8 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                        {isCleaning 
                         ? "For being an absolute superstar and cleaning up our planet! You rock! 🎸" 
                         : "For your sharp eyes and helping hand in spotting waste! Nature thanks you! 🌿"}
                    </p>

                    <div className="flex items-center justify-between text-xs text-slate-400 font-bold uppercase tracking-wider mb-6">
                         <span>{date}</span>
                         <span className="flex items-center gap-1"><Heart size={12} className="text-red-400" fill="currentColor"/> EcoQuest</span>
                    </div>
                </div>
            </div>
        </div>

        {/* Action Buttons - Outside the ref so they don't get captured */}
        <div className="flex gap-3 mt-4 px-1 relative z-[120]">
            <button 
                onClick={() => {
                  console.log('Close clicked');
                  onClose();
                }}
                onTouchEnd={() => onClose()}
                className="flex-1 bg-white text-slate-600 font-bold py-3 rounded-2xl hover:bg-slate-100 transition-colors shadow-lg hover:shadow-xl active:scale-95"
            >
                Close
            </button>
            <button 
                onClick={async () => {
                  await handleDownload();
                  setTimeout(() => {
                    onClose();
                  }, 2000);
                }}
                className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold py-3 rounded-2xl hover:from-indigo-700 hover:to-purple-700 transition-all active:scale-95 flex items-center justify-center gap-2 shadow-lg hover:shadow-xl"
            >
                <Download size={18} strokeWidth={3} /> Save
            </button>
        </div>
      </div>
    </div>
  );
};



// --- Pages ---

const HomePage = ({ totalReports, activeUsersCount }) => (
  <div className="flex flex-col items-center justify-center space-y-8 animate-fade-in text-center max-w-4xl mx-auto pt-8">
    
    {/* Hero Section */}
    <div className="relative group">
       {/* Bouncing Sun behind */}
       <div className="absolute -top-20 -right-20 w-40 h-40 bg-yellow-300 rounded-full blur-2xl opacity-60 animate-pulse"></div>
       
       <div className="relative z-10 animate-float">
          <div className="w-48 h-48 mx-auto bg-gradient-to-br from-indigo-500 to-purple-600 rounded-[3rem] rotate-3 flex items-center justify-center border-[6px] border-white shadow-[0_20px_50px_rgba(79,70,229,0.3)]">
             <Leaf size={80} className="text-white drop-shadow-md" fill="rgba(255,255,255,0.2)" />
          </div>
          {/* Decorative Elements around Logo */}
          <div className="absolute -top-4 -right-4 w-12 h-12 bg-green-400 rounded-full border-4 border-white animate-bounce-custom"></div>
          <div className="absolute bottom-4 -left-6 w-16 h-16 bg-yellow-400 rounded-full border-4 border-white animate-bounce-delayed flex items-center justify-center">
             <Star className="text-white" fill="currentColor" size={24}/>
          </div>
       </div>
    </div>

    <div className="space-y-4 relative z-10">
      <h1 className="text-5xl md:text-7xl font-black text-slate-900 tracking-tighter drop-shadow-sm">
        ECO<span className="text-transparent bg-clip-text bg-gradient-to-r from-green-500 to-emerald-400">QUEST</span>
      </h1>
      <p className="text-xl md:text-2xl font-bold text-slate-600 max-w-lg mx-auto leading-relaxed">
         Join the cutest adventure to <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded-lg transform -rotate-1 inline-block border border-green-200">clean up</span> the world!
      </p>
      
      <div className="flex gap-4 justify-center mt-6">
        <div className="bg-white/80 backdrop-blur-sm px-6 py-3 rounded-2xl shadow-sm border border-white flex items-center gap-3 transform hover:scale-105 transition-transform">
          <div className="bg-green-100 p-2 rounded-xl"><Trash2 size={20} className="text-green-600" /></div>
          <div className="text-left">
            <p className="text-[10px] uppercase font-bold text-slate-400">Cleaned</p>
            <p className="font-black text-slate-800 text-lg leading-none">{totalReports || 0}</p>
          </div>
        </div>
        <div className="bg-white/80 backdrop-blur-sm px-6 py-3 rounded-2xl shadow-sm border border-white flex items-center gap-3 transform hover:scale-105 transition-transform">
          <div className="bg-blue-100 p-2 rounded-xl"><Users size={20} className="text-blue-600" /></div>
          <div className="text-left">
             <p className="text-[10px] uppercase font-bold text-slate-400">Heroes</p>
             <p className="font-black text-slate-800 text-lg leading-none">{activeUsersCount || 0}</p>
          </div>
        </div>
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full mt-8 px-4">
      {[
        { icon: Camera, color: "blue", title: "Snap It", desc: "Found trash? Take a pic!" },
        { icon: Users, color: "green", title: "Squad Up", desc: "Join friends & clean up." },
        { icon: Trophy, color: "yellow", title: "Win Big", desc: "Earn stickers & XP." },
      ].map((item, i) => (
        <div key={i} className={`bg-white rounded-[2rem] p-6 shadow-lg border-b-8 border-${item.color}-100 hover:-translate-y-2 transition-transform duration-300 flex flex-col items-center group`}>
          <div className={`bg-${item.color}-100 p-4 rounded-full mb-3 group-hover:scale-110 transition-transform duration-300`}>
             <item.icon className={`text-${item.color}-500`} size={32} strokeWidth={2.5} />
          </div>
          <span className={`font-black text-${item.color}-900 text-xl`}>{item.title}</span>
          <p className="text-slate-500 font-medium text-sm mt-1">{item.desc}</p>
        </div>
      ))}
    </div>
  </div>
);

const GamePage = ({ users, currentUserData }) => {
  const sortedUsers = useMemo(() => {
    return [...users].sort((a, b) => (b.xp || 0) - (a.xp || 0)).slice(0, 10);
  }, [users]);

  const myBadges = useMemo(() => {
    const badges = [];
    const reports = currentUserData?.reportsCount || 0;
    const events = currentUserData?.eventsJoined || 0;

    if (reports >= 1) badges.push({ icon: Leaf, color: "bg-green-100 text-green-600", label: "Seedling" });
    if (events >= 1) badges.push({ icon: Users, color: "bg-blue-100 text-blue-600", label: "Friendly" });
    if (reports >= 5) badges.push({ icon: Camera, color: "bg-purple-100 text-purple-600", label: "Scout" });
    if (reports >= 10) badges.push({ icon: Trash2, color: "bg-red-100 text-red-600", label: "Cleaner" });
    if (reports >= 20) badges.push({ icon: MapPin, color: "bg-yellow-100 text-yellow-600", label: "Explorer" });
    
    while (badges.length < 6) {
      badges.push({ icon: CheckCircle, color: "bg-slate-100 text-slate-300", label: "Locked" });
    }
    return badges;
  }, [currentUserData]);

  return (
    <div className="space-y-8 w-full max-w-4xl mx-auto animate-fade-in pt-4">
      <div className="text-center">
        <div className="inline-block bg-white/50 backdrop-blur-md px-6 py-2 rounded-full border border-white/50 shadow-sm mb-4">
             <span className="text-slate-600 font-bold">LEVEL {Math.floor((currentUserData?.xp || 0) / 500) + 1}</span>
        </div>
        <GameTitle size="text-5xl" color="text-indigo-900">Leaderboard</GameTitle>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Leaderboard Card */}
        <Card className="relative overflow-hidden border-b-8 border-indigo-100">
          <div className="absolute top-0 right-0 p-8 opacity-10">
             <Trophy size={120} />
          </div>
          <div className="flex items-center gap-3 mb-6 relative z-10">
             <div className="bg-yellow-100 p-2 rounded-xl"><Trophy className="text-yellow-600" fill="currentColor" /></div>
             <h3 className="text-xl font-black text-slate-800">Top Cleaners</h3>
          </div>
          
          <div className="space-y-3 relative z-10">
            {sortedUsers.map((user, idx) => (
              <div key={user.uid} className={`
                 flex items-center justify-between p-4 rounded-2xl border-2 transition-all hover:scale-[1.02]
                 ${user.uid === currentUserData?.uid 
                    ? 'bg-indigo-50 border-indigo-200 shadow-md' 
                    : 'bg-white border-slate-100 hover:border-indigo-100'}
              `}>
                <div className="flex items-center gap-4">
                  <div className={`
                    w-10 h-10 rounded-full flex items-center justify-center font-black text-white shadow-sm
                    ${idx === 0 ? 'bg-yellow-400' : idx === 1 ? 'bg-slate-300' : idx === 2 ? 'bg-orange-300' : 'bg-slate-200 text-slate-500'}
                  `}>
                    {idx + 1}
                  </div>
                  <div>
                    <span className="font-bold text-slate-700 block text-sm">{user.displayName || 'Anonymous'}</span>
                    {idx === 0 && <span className="text-[10px] bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full font-bold">CHAMPION</span>}
                  </div>
                </div>
                <span className="font-black text-indigo-600 bg-indigo-50 px-3 py-1 rounded-lg">{user.xp || 0} XP</span>
              </div>
            ))}
            {sortedUsers.length === 0 && <p className="text-slate-400 text-center py-4">No players yet!</p>}
          </div>
        </Card>

        {/* Sticker Collection */}
        <Card className="border-b-8 border-purple-100">
          <div className="flex items-center gap-3 mb-6">
             <div className="bg-purple-100 p-2 rounded-xl"><Award className="text-purple-600" fill="currentColor"/></div>
             <h3 className="text-xl font-black text-slate-800">Sticker Book</h3>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {myBadges.map((badge, idx) => (
              <div key={idx} className="flex flex-col items-center gap-2 group">
                <div className={`
                    w-20 h-20 rounded-full flex items-center justify-center ${badge.color} 
                    border-[6px] border-white shadow-lg transform transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6
                `}>
                  <badge.icon size={32} strokeWidth={2.5} />
                </div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-white px-2 py-1 rounded-full shadow-sm">
                    {badge.label}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Weekly Mission - Floating Island Style */}
      <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-[2.5rem] p-8 shadow-2xl text-white relative overflow-hidden transform hover:scale-[1.01] transition-transform">
        {/* Background Patterns */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
        
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-6">
                <div className="bg-white/20 p-4 rounded-2xl backdrop-blur-sm border border-white/20">
                    <Sparkles size={32} className="animate-pulse text-yellow-300" />
                </div>
                <div>
                    <h3 className="text-2xl font-black mb-1">Weekly Quest</h3>
                    <p className="text-indigo-100 font-medium">Submit 5 reports to unlock a mystery sticker!</p>
                </div>
            </div>
            <div className="bg-white/20 rounded-2xl px-6 py-3 backdrop-blur-md border border-white/20 text-center min-w-[120px]">
                 <span className="block text-4xl font-black drop-shadow-md">{Math.min(currentUserData?.reportsCount || 0, 5)}/5</span>
                 <span className="text-[10px] font-bold uppercase tracking-widest opacity-80">Progress</span>
            </div>
        </div>
      </div>
    </div>
  );
};

// const ToolsPage = ({ user, userData, onReport, onJoinEvent, events }) => {
//   const [showCamera, setShowCamera] = useState(false);
//   const [reportLoc, setReportLoc] = useState('');
//   const [isCleaned, setIsCleaned] = useState(false);
//   const [showEventModal, setShowEventModal] = useState(false);
//   // Updated state to include time and description
//   const [newEvent, setNewEvent] = useState({ title: '', location: '', date: '', time: '', description: '' });
//   const [certData, setCertData] = useState(null);
//   const [showConfetti, setShowConfetti] = useState(false);

//   const handleReportSubmit = () => {
//     if (!reportLoc.trim()) return;
//     onReport(reportLoc, isCleaned);
    
//     setShowConfetti(true);
//     setTimeout(() => setShowConfetti(false), 5000);

//     setCertData({
//         type: isCleaned ? 'clean' : 'report',
//         userName: userData?.displayName || "Eco Warrior",
//         date: new Date().toLocaleDateString()
//     });

//     setReportLoc('');
//     setIsCleaned(false);
//     setShowCamera(false);
//   };

//   const handleCreateEvent = () => {
//       // Added validation for new fields
//       if(!newEvent.title || !newEvent.location || !newEvent.date || !newEvent.time) return;
//       onJoinEvent(newEvent);
//       setNewEvent({ title: '', location: '', date: '', time: '', description: '' });
//       setShowEventModal(false);
//   }

//   return (
//     <div className="w-full max-w-md mx-auto animate-fade-in pb-24">
//       <Confetti active={showConfetti} />
      
//       {/* ... existing code ... */}
//       <CertificateModal 
//         isOpen={!!certData} 
//         onClose={() => setCertData(null)}
//         userName={certData?.userName}
//         type={certData?.type}
//         date={certData?.date}
//       />

//       <div className="text-center mb-6">
//         <GameTitle>Action Tools</GameTitle>
//       </div>

//       {/* Reporting Tool */}
//       <Card className="mb-6 relative overflow-hidden group border-b-8 border-indigo-100 p-0" noPadding>
//         {/* ... existing code ... */}
        
//         {/* Cute Header */}
//         <div className="bg-indigo-50 p-4 flex items-center justify-between border-b border-indigo-100">
//             <div className="flex items-center gap-2">
//                 <div className="w-3 h-3 rounded-full bg-red-400"></div>
//                 <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
//                 <div className="w-3 h-3 rounded-full bg-green-400"></div>
//             </div>
//             <span className="text-xs font-bold text-indigo-300 uppercase tracking-widest">EcoCam 3000</span>
//         </div>

//         <div className="relative aspect-[4/5] bg-slate-900 group">
//           {showCamera ? (
//              <div className="absolute inset-0 bg-slate-800 flex flex-col items-center justify-center p-6 animate-fade-in">
//                 <Leaf className="text-green-400 mb-4 animate-bounce" size={40} />
//                 <h3 className="text-white font-black text-xl mb-6">Describe the Mess!</h3>
                
//                 <input 
//                   type="text" 
//                   placeholder="e.g., 5 plastic bottles..."
//                   className="w-full p-4 rounded-2xl mb-4 bg-slate-700 text-white placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-green-400/50 font-medium transition-all"
//                   value={reportLoc}
//                   onChange={(e) => setReportLoc(e.target.value)}
//                 />
                
//                 <div 
//                     className={`w-full mb-6 flex items-center gap-4 p-4 rounded-2xl border-2 transition-all cursor-pointer ${isCleaned ? 'bg-green-500/20 border-green-500' : 'bg-slate-700 border-slate-600'}`}
//                     onClick={() => setIsCleaned(!isCleaned)}
//                 >
//                     <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-colors ${isCleaned ? 'bg-green-500 border-green-500' : 'border-slate-400'}`}>
//                         {isCleaned && <CheckCircle size={16} className="text-white" />}
//                     </div>
//                     <label className="text-white text-sm font-bold cursor-pointer select-none">
//                         I cleaned it up! <span className="text-yellow-400 ml-1">✨</span>
//                     </label>
//                 </div>

//                 <div className="flex gap-3 w-full mt-auto">
//                     <button 
//                         onClick={() => setShowCamera(false)}
//                         className="flex-1 bg-slate-600 hover:bg-slate-500 text-white font-bold py-3 rounded-2xl transition-colors"
//                     >
//                         Back
//                     </button>
//                     <button 
//                         onClick={handleReportSubmit}
//                         className="flex-1 bg-green-500 hover:bg-green-400 text-white font-bold py-3 rounded-2xl shadow-lg shadow-green-500/30 transform active:scale-95 transition-all"
//                     >
//                         Send!
//                     </button>
//                 </div>
//              </div>
//           ) : (
//             <>
//                 <img 
//                     src="https://images.unsplash.com/photo-1530587191325-3fdbfd2d626c?auto=format&fit=crop&q=80&w=600&h=800" 
//                     alt="Camera View" 
//                     className="opacity-60 object-cover w-full h-full transition-opacity duration-500 group-hover:opacity-40"
//                 />
//                 <div className="absolute inset-0 flex flex-col items-center justify-center text-white p-6 text-center">
//                     <div className="w-20 h-20 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center mb-4 animate-pulse ring-4 ring-white/10">
//                         <Camera size={40} className="text-white drop-shadow-md" />
//                     </div>
//                     <h3 className="text-2xl font-black mb-2">Tap to Scan</h3>
//                     <p className="text-sm opacity-80 font-medium">Earn 100 XP instantly!</p>
//                 </div>
                
//                 {/* GPS Tag */}
//                 <div className="absolute bottom-6 left-6 right-6 bg-black/40 backdrop-blur-md p-4 rounded-2xl text-white border border-white/10 flex items-center justify-between">
//                     <div>
//                         <div className="flex items-center gap-2 mb-1">
//                             <MapPin size={14} className="text-red-400 animate-bounce" />
//                             <span className="font-bold text-sm">Hyderabad</span>
//                         </div>
//                         <p className="opacity-60 text-xs font-mono">Lat 17.5099°</p>
//                     </div>
//                     <div className="w-2 h-2 bg-green-500 rounded-full animate-ping"></div>
//                 </div>
//             </>
//           )}
//         </div>

//         <button 
//           onClick={() => setShowCamera(true)}
//           disabled={showCamera}
//           className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-black py-5 text-lg shadow-lg active:shadow-none active:translate-y-1 transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed rounded-none"
//         >
//           <Camera strokeWidth={3} /> START REPORT
//         </button>
//       </Card>

//       <div className="grid grid-cols-2 gap-4 mb-6">
//         <button 
//             onClick={() => setShowEventModal(true)}
//             className="bg-yellow-400 hover:bg-yellow-300 text-yellow-900 font-black p-4 rounded-[2rem] shadow-[0_6px_0_rgb(202,138,4)] active:shadow-none active:translate-y-[6px] transition-all flex flex-col items-center justify-center h-40 group relative overflow-hidden"
//         >
//           <div className="absolute top-[-20%] right-[-20%] w-24 h-24 bg-white/20 rounded-full blur-xl group-hover:scale-150 transition-transform"></div>
//           <Calendar className="mb-3 w-10 h-10 group-hover:rotate-12 transition-transform" strokeWidth={2.5} />
//           <span className="text-lg">New Drive</span>
//         </button>
//         <button className="bg-green-500 hover:bg-green-400 text-white font-black p-4 rounded-[2rem] shadow-[0_6px_0_rgb(21,128,61)] active:shadow-none active:translate-y-[6px] transition-all flex flex-col items-center justify-center h-40 group relative overflow-hidden">
//           <div className="absolute bottom-[-20%] left-[-20%] w-24 h-24 bg-white/20 rounded-full blur-xl group-hover:scale-150 transition-transform"></div>
//           <MapPin className="mb-3 w-10 h-10 group-hover:-translate-y-2 transition-transform" strokeWidth={2.5} />
//           <span className="text-lg">Map</span>
//         </button>
//       </div>

//       <div className="space-y-4">
//         <div className="flex items-center justify-between px-2">
//             <h3 className="font-black text-slate-700 text-xl">Nearby Squads</h3>
//             <span className="bg-red-100 text-red-600 text-xs font-bold px-2 py-1 rounded-lg animate-pulse">LIVE</span>
//         </div>
        
//         {events.map(ev => (
//             <div key={ev.id} className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex justify-between items-center transform hover:scale-[1.02] transition-transform">
//                 <div className="flex items-center gap-4">
//                     <div className="bg-orange-100 p-3 rounded-2xl">
//                         <Users className="text-orange-500" size={20} />
//                     </div>
//                     <div>
//                         <h4 className="font-bold text-slate-800 text-lg">{ev.title}</h4>
//                         <div className="flex flex-col gap-1">
//                             <p className="text-xs text-slate-500 font-bold flex items-center gap-1 uppercase tracking-wide"><MapPin size={10}/> {ev.location}</p>
//                             {(ev.date || ev.time) && (
//                                 <p className="text-xs text-indigo-500 font-bold flex items-center gap-1 uppercase tracking-wide">
//                                     <Calendar size={10}/> {ev.date} @ {ev.time}
//                                 </p>
//                             )}
//                         </div>
//                     </div>
//                 </div>
//                 <button className="text-sm font-black bg-slate-900 text-white px-5 py-2 rounded-xl shadow-lg shadow-slate-200 hover:bg-slate-700 transition-colors">
//                     Join
//                 </button>
//             </div>
//         ))}
//         {events.length === 0 && (
//             <div className="text-center py-10 opacity-50">
//                 <Leaf className="mx-auto mb-2 text-slate-400" size={40} />
//                 <p className="font-bold text-slate-500">No events yet. Start one!</p>
//             </div>
//         )}
//       </div>

//       <Modal isOpen={showEventModal} onClose={() => setShowEventModal(false)}>
//          <h3 className="text-2xl font-black mb-6 text-slate-800 text-center">Host a Cleanup!</h3>
//          <div className="space-y-4">
//              {/* Title */}
//              <div className="bg-slate-50 p-4 rounded-2xl border-2 border-slate-100 focus-within:border-indigo-400 transition-colors">
//                  <label className="text-xs font-bold text-slate-400 uppercase ml-1 block mb-1">Event Name</label>
//                  <input 
//                     className="w-full bg-transparent font-bold text-lg text-slate-800 focus:outline-none" 
//                     placeholder="e.g. Park Rescue"
//                     value={newEvent.title}
//                     onChange={e => setNewEvent({...newEvent, title: e.target.value})}
//                  />
//              </div>
             
//              {/* Location */}
//              <div className="bg-slate-50 p-4 rounded-2xl border-2 border-slate-100 focus-within:border-indigo-400 transition-colors">
//                  <label className="text-xs font-bold text-slate-400 uppercase ml-1 block mb-1">Location</label>
//                  <input 
//                     className="w-full bg-transparent font-bold text-lg text-slate-800 focus:outline-none" 
//                     placeholder="e.g. Central Park"
//                     value={newEvent.location}
//                     onChange={e => setNewEvent({...newEvent, location: e.target.value})}
//                  />
//              </div>

//              {/* Date & Time Row */}
//              <div className="flex gap-4">
//                  <div className="flex-1 bg-slate-50 p-4 rounded-2xl border-2 border-slate-100 focus-within:border-indigo-400 transition-colors">
//                      <label className="text-xs font-bold text-slate-400 uppercase ml-1 block mb-1">Date</label>
//                      <input 
//                         type="date"
//                         className="w-full bg-transparent font-bold text-slate-800 focus:outline-none" 
//                         value={newEvent.date}
//                         onChange={e => setNewEvent({...newEvent, date: e.target.value})}
//                      />
//                  </div>
//                  <div className="flex-1 bg-slate-50 p-4 rounded-2xl border-2 border-slate-100 focus-within:border-indigo-400 transition-colors">
//                      <label className="text-xs font-bold text-slate-400 uppercase ml-1 block mb-1">Time</label>
//                      <input 
//                         type="time"
//                         className="w-full bg-transparent font-bold text-slate-800 focus:outline-none" 
//                         value={newEvent.time}
//                         onChange={e => setNewEvent({...newEvent, time: e.target.value})}
//                      />
//                  </div>
//              </div>

//              {/* Extra Details */}
//              <div className="bg-slate-50 p-4 rounded-2xl border-2 border-slate-100 focus-within:border-indigo-400 transition-colors">
//                  <label className="text-xs font-bold text-slate-400 uppercase ml-1 block mb-1">Specs & Instructions</label>
//                  <textarea 
//                     className="w-full bg-transparent font-bold text-sm text-slate-800 focus:outline-none resize-none" 
//                     placeholder="e.g. Bring gloves, meet at North Gate, plastic waste only..."
//                     rows={2}
//                     value={newEvent.description}
//                     onChange={e => setNewEvent({...newEvent, description: e.target.value})}
//                  />
//              </div>

//              <button 
//                 onClick={handleCreateEvent}
//                 className="w-full bg-indigo-600 text-white font-black text-lg py-4 rounded-2xl shadow-xl shadow-indigo-200 hover:bg-indigo-700 transform active:scale-95 transition-all"
//              >
//                 Create Event
//              </button>
//          </div>
//       </Modal>
//     </div>
//   );
// };


const ToolsPage = ({ user, userData, onReport, onJoinEvent, events }) => {
  const [showCamera, setShowCamera] = useState(false);
  const [reportLoc, setReportLoc] = useState('');
  const [isCleaned, setIsCleaned] = useState(false);
  const [showEventModal, setShowEventModal] = useState(false);
  const [newEvent, setNewEvent] = useState({ title: '', location: '', date: '', time: '', description: '' });
  const [certData, setCertData] = useState(null);
  const [showConfetti, setShowConfetti] = useState(false);
  
  // NEW: Camera states
  const [stream, setStream] = useState(null);
  const [capturedImage, setCapturedImage] = useState(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  
  // NEW: Map state
  const [showMap, setShowMap] = useState(false);

  // NEW: Start camera function
const startCamera = async () => {
  try {
    const mediaStream = await navigator.mediaDevices.getUserMedia({ 
      video: { 
        facingMode: 'environment',
        width: { ideal: 1280 },
        height: { ideal: 720 }
      } 
    });
    setStream(mediaStream);
    setShowCamera(true);
    
    // Wait for next frame to ensure video element is rendered
    setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play().catch(err => {
          console.log('Video play error:', err);
        });
      }
    }, 100);
  } catch (err) {
    alert('Camera access denied! Please allow camera permissions in your browser settings.');
    console.error('Camera error:', err);
  }
};

  // NEW: Capture photo function
  const capturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (video && canvas) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext('2d').drawImage(video, 0, 0);
      const imageData = canvas.toDataURL('image/jpeg');
      setCapturedImage(imageData);
    }
  };

  // NEW: Stop camera function
  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setShowCamera(false);
    setCapturedImage(null);
  };

  const handleReportSubmit = () => {
    if (!reportLoc.trim()) return;
    onReport(reportLoc, isCleaned);
    
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 5000);

    setCertData({
        type: isCleaned ? 'clean' : 'report',
        userName: userData?.displayName || "Eco Warrior",
        date: new Date().toLocaleDateString()
    });

    setReportLoc('');
    setIsCleaned(false);
    stopCamera();
  };

  const handleCreateEvent = () => {
      if(!newEvent.title || !newEvent.location || !newEvent.date || !newEvent.time) return;
      onJoinEvent(newEvent);
      setNewEvent({ title: '', location: '', date: '', time: '', description: '' });
      setShowEventModal(false);
  }

  return (
    <div className="w-full max-w-md mx-auto animate-fade-in pb-24">
      <Confetti active={showConfetti} />
      
      <CertificateModal 
        isOpen={!!certData} 
        onClose={() => setCertData(null)}
        userName={certData?.userName}
        type={certData?.type}
        date={certData?.date}
      />

      <div className="text-center mb-6">
        <GameTitle>Action Tools</GameTitle>
      </div>

      {/* ========== UPDATED CAMERA CARD ========== */}
      <Card className="mb-6 relative overflow-hidden group border-b-8 border-indigo-100 p-0" noPadding>
        
        <div className="bg-indigo-50 p-4 flex items-center justify-between border-b border-indigo-100">
            <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-red-400"></div>
                <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                <div className="w-3 h-3 rounded-full bg-green-400"></div>
            </div>
            <span className="text-xs font-bold text-indigo-300 uppercase tracking-widest">EcoCam 3000</span>
        </div>

        <div className="relative aspect-[4/5] bg-slate-900 group">
{showCamera ? (
   <div className="absolute inset-0 bg-slate-800 flex flex-col items-center justify-center p-6 animate-fade-in overflow-y-auto">
      
      {!capturedImage ? (
        <>
          <div className="relative w-full mb-4">
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline
              muted
              className="w-full h-64 object-cover rounded-2xl bg-slate-700"
            />
            <canvas ref={canvasRef} style={{ display: 'none' }} />
          </div>
          
          <button
            onClick={capturePhoto}
            className="bg-white text-indigo-600 font-bold py-3 px-8 rounded-full mb-4 hover:bg-indigo-50 transition-colors flex items-center gap-2 shadow-lg"
          >
            <Camera size={20} /> Capture Photo
          </button>
        </>
      ) : (
        <>
          <div className="relative w-full mb-4">
            <img 
              src={capturedImage} 
              alt="Captured" 
              className="w-full h-64 object-cover rounded-2xl" 
            />
          </div>
          
          <button
            onClick={() => setCapturedImage(null)}
            className="bg-yellow-400 text-yellow-900 font-bold py-2 px-6 rounded-full mb-4 hover:bg-yellow-300 transition-colors"
          >
            Retake Photo
          </button>
        </>
      )}

      <h3 className="text-white font-black text-xl mb-4">Describe the Mess!</h3>
      
      <input 
        type="text" 
        placeholder="e.g., 5 plastic bottles..."
        className="w-full p-4 rounded-2xl mb-4 bg-slate-700 text-white placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-green-400/50 font-medium transition-all"
        value={reportLoc}
        onChange={(e) => setReportLoc(e.target.value)}
      />
      
      <div 
          className={`w-full mb-4 flex items-center gap-4 p-4 rounded-2xl border-2 transition-all cursor-pointer ${isCleaned ? 'bg-green-500/20 border-green-500' : 'bg-slate-700 border-slate-600'}`}
          onClick={() => setIsCleaned(!isCleaned)}
      >
          <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-colors ${isCleaned ? 'bg-green-500 border-green-500' : 'border-slate-400'}`}>
              {isCleaned && <CheckCircle size={16} className="text-white" />}
          </div>
          <label className="text-white text-sm font-bold cursor-pointer select-none">
              I cleaned it up! <span className="text-yellow-400 ml-1">✨</span>
          </label>
      </div>

      <div className="flex gap-3 w-full">
          <button 
              onClick={stopCamera}
              className="flex-1 bg-slate-600 hover:bg-slate-500 text-white font-bold py-3 rounded-2xl transition-colors"
          >
              Cancel
          </button>
          <button 
              onClick={handleReportSubmit}
              disabled={!capturedImage || !reportLoc.trim()}
              className="flex-1 bg-green-500 hover:bg-green-400 text-white font-bold py-3 rounded-2xl shadow-lg shadow-green-500/30 transform active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
              Send Report!
          </button>
      </div>
   </div>
) : (

<>
    <img 
        src="https://images.unsplash.com/photo-1530587191325-3fdbfd2d626c?auto=format&fit=crop&q=80&w=600&h=800" 
        alt="Camera View" 
        className="opacity-60 object-cover w-full h-full transition-opacity duration-500 group-hover:opacity-40"
    />
    <div 
        onClick={startCamera}
        className="absolute inset-0 flex flex-col items-center justify-center text-white p-6 text-center cursor-pointer"
    >

                    <div className="w-20 h-20 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center mb-4 animate-pulse ring-4 ring-white/10">
                        <Camera size={40} className="text-white drop-shadow-md" />
                    </div>
                    <h3 className="text-2xl font-black mb-2">Tap to Scan</h3>
                    <p className="text-sm opacity-80 font-medium">Earn 100 XP instantly!</p>
                </div>
                
                <div className="absolute bottom-6 left-6 right-6 bg-black/40 backdrop-blur-md p-4 rounded-2xl text-white border border-white/10 flex items-center justify-between">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <MapPin size={14} className="text-red-400 animate-bounce" />
                            <span className="font-bold text-sm">Your Location</span>
                        </div>
                        <p className="opacity-60 text-xs font-mono">Ready to scan</p>
                    </div>
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-ping"></div>
                </div>
            </>
          )}
        </div>

        <button 
          onClick={startCamera}
          disabled={showCamera}
          className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-black py-5 text-lg shadow-lg active:shadow-none active:translate-y-1 transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed rounded-none"
        >
          <Camera strokeWidth={3} /> {showCamera ? 'CAMERA ACTIVE' : 'START CAMERA'}
        </button>
      </Card>

      {/* ========== ACTION BUTTONS (NEW DRIVE & MAP) ========== */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        {/* New Drive Button */}
        <button 
            onClick={() => setShowEventModal(true)}
            className="bg-yellow-400 hover:bg-yellow-300 text-yellow-900 font-black p-4 rounded-[2rem] shadow-[0_6px_0_rgb(202,138,4)] active:shadow-none active:translate-y-[6px] transition-all flex flex-col items-center justify-center h-40 group relative overflow-hidden"
        >
          <div className="absolute top-[-20%] right-[-20%] w-24 h-24 bg-white/20 rounded-full blur-xl group-hover:scale-150 transition-transform"></div>
          <Calendar className="mb-3 w-10 h-10 group-hover:rotate-12 transition-transform" strokeWidth={2.5} />
          <span className="text-lg">New Drive</span>
        </button>

        {/* ⭐⭐⭐ MAP BUTTON - CHANGE THIS ONE ⭐⭐⭐ */}
        <button 
          onClick={() => setShowMap(true)}
          className="bg-green-500 hover:bg-green-400 text-white font-black p-4 rounded-[2rem] shadow-[0_6px_0_rgb(21,128,61)] active:shadow-none active:translate-y-[6px] transition-all flex flex-col items-center justify-center h-40 group relative overflow-hidden"
        >
          <div className="absolute bottom-[-20%] left-[-20%] w-24 h-24 bg-white/20 rounded-full blur-xl group-hover:scale-150 transition-transform"></div>
          <MapPin className="mb-3 w-10 h-10 group-hover:-translate-y-2 transition-transform" strokeWidth={2.5} />
          <span className="text-lg">Map</span>
        </button>
      </div>

      {/* ========== NEARBY SQUADS LIST ========== */}
      <div className="space-y-4">
        <div className="flex items-center justify-between px-2">
            <h3 className="font-black text-slate-700 text-xl">Nearby Squads</h3>
            <span className="bg-red-100 text-red-600 text-xs font-bold px-2 py-1 rounded-lg animate-pulse">LIVE</span>
        </div>
        
        {events.map(ev => (
            <div key={ev.id} className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex justify-between items-center transform hover:scale-[1.02] transition-transform">
                <div className="flex items-center gap-4">
                    <div className="bg-orange-100 p-3 rounded-2xl">
                        <Users className="text-orange-500" size={20} />
                    </div>
                    <div>
                        <h4 className="font-bold text-slate-800 text-lg">{ev.title}</h4>
                        <div className="flex flex-col gap-1">
                            <p className="text-xs text-slate-500 font-bold flex items-center gap-1 uppercase tracking-wide"><MapPin size={10}/> {ev.location}</p>
                            {(ev.date || ev.time) && (
                                <p className="text-xs text-indigo-500 font-bold flex items-center gap-1 uppercase tracking-wide">
                                    <Calendar size={10}/> {ev.date} @ {ev.time}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
                <button className="text-sm font-black bg-slate-900 text-white px-5 py-2 rounded-xl shadow-lg shadow-slate-200 hover:bg-slate-700 transition-colors">
                    Join
                </button>
            </div>
        ))}
        {events.length === 0 && (
            <div className="text-center py-10 opacity-50">
                <Leaf className="mx-auto mb-2 text-slate-400" size={40} />
                <p className="font-bold text-slate-500">No events yet. Start one!</p>
            </div>
        )}
      </div>

      {/* ========== EVENT MODAL ========== */}
      <Modal isOpen={showEventModal} onClose={() => setShowEventModal(false)}>
         <h3 className="text-2xl font-black mb-6 text-slate-800 text-center">Host a Cleanup!</h3>
         <div className="space-y-4">
             <div className="bg-slate-50 p-4 rounded-2xl border-2 border-slate-100 focus-within:border-indigo-400 transition-colors">
                 <label className="text-xs font-bold text-slate-400 uppercase ml-1 block mb-1">Event Name</label>
                 <input 
                    className="w-full bg-transparent font-bold text-lg text-slate-800 focus:outline-none" 
                    placeholder="e.g. Park Rescue"
                    value={newEvent.title}
                    onChange={e => setNewEvent({...newEvent, title: e.target.value})}
                 />
             </div>
             
             <div className="bg-slate-50 p-4 rounded-2xl border-2 border-slate-100 focus-within:border-indigo-400 transition-colors">
                 <label className="text-xs font-bold text-slate-400 uppercase ml-1 block mb-1">Location</label>
                 <input 
                    className="w-full bg-transparent font-bold text-lg text-slate-800 focus:outline-none" 
                    placeholder="e.g. Central Park"
                    value={newEvent.location}
                    onChange={e => setNewEvent({...newEvent, location: e.target.value})}
                 />
             </div>

             <div className="flex gap-4">
                 <div className="flex-1 bg-slate-50 p-4 rounded-2xl border-2 border-slate-100 focus-within:border-indigo-400 transition-colors">
                     <label className="text-xs font-bold text-slate-400 uppercase ml-1 block mb-1">Date</label>
                     <input 
                        type="date"
                        className="w-full bg-transparent font-bold text-slate-800 focus:outline-none" 
                        value={newEvent.date}
                        onChange={e => setNewEvent({...newEvent, date: e.target.value})}
                     />
                 </div>
                 <div className="flex-1 bg-slate-50 p-4 rounded-2xl border-2 border-slate-100 focus-within:border-indigo-400 transition-colors">
                     <label className="text-xs font-bold text-slate-400 uppercase ml-1 block mb-1">Time</label>
                     <input 
                        type="time"
                        className="w-full bg-transparent font-bold text-slate-800 focus:outline-none" 
                        value={newEvent.time}
                        onChange={e => setNewEvent({...newEvent, time: e.target.value})}
                     />
                 </div>
             </div>

             <div className="bg-slate-50 p-4 rounded-2xl border-2 border-slate-100 focus-within:border-indigo-400 transition-colors">
                 <label className="text-xs font-bold text-slate-400 uppercase ml-1 block mb-1">Specs & Instructions</label>
                 <textarea 
                    className="w-full bg-transparent font-bold text-sm text-slate-800 focus:outline-none resize-none" 
                    placeholder="e.g. Bring gloves, meet at North Gate, plastic waste only..."
                    rows={2}
                    value={newEvent.description}
                    onChange={e => setNewEvent({...newEvent, description: e.target.value})}
                 />
             </div>

             <button 
                onClick={handleCreateEvent}
                className="w-full bg-indigo-600 text-white font-black text-lg py-4 rounded-2xl shadow-xl shadow-indigo-200 hover:bg-indigo-700 transform active:scale-95 transition-all"
             >
                Create Event
             </button>
         </div>
      </Modal>

      {/* ========== MAP COMPONENT ========== */}
      {showMap && <MapComponent onClose={() => setShowMap(false)} reports={[]} />}
    </div>
  );
};








const FactsPage = () => (
  <div className="space-y-8 w-full max-w-4xl mx-auto animate-fade-in pt-6">
    <div className="text-center">
      <GameTitle size="text-4xl">Eco Facts</GameTitle>
      <p className="text-slate-600 font-medium">Why we do what we do</p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* SDG 3 */}
      <Card className="border-b-8 border-green-200 hover:-translate-y-2 transition-transform duration-300">
        <div className="flex flex-col items-center text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4 ring-4 ring-green-50">
             <Heart className="text-green-500 fill-current" size={32} />
          </div>
          <h3 className="font-black text-xl text-slate-800 mb-2">Good Health</h3>
          <p className="text-sm text-slate-500 leading-relaxed font-medium">
            Less trash = less pollution = healthier humans! Cleaning up stops diseases from spreading.
          </p>
        </div>
      </Card>

      {/* SDG 13 */}
      <Card className="border-b-8 border-emerald-200 hover:-translate-y-2 transition-transform duration-300">
        <div className="flex flex-col items-center text-center">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-4 ring-4 ring-emerald-50">
             <Cloud className="text-emerald-500 fill-current" size={32} />
          </div>
          <h3 className="font-black text-xl text-slate-800 mb-2">Climate Action</h3>
          <p className="text-sm text-slate-500 leading-relaxed font-medium">
            Recycling saves energy! Every bottle you recycle helps lower the carbon footprint.
          </p>
        </div>
      </Card>

      {/* SDG 15 */}
      <Card className="border-b-8 border-lime-200 hover:-translate-y-2 transition-transform duration-300">
        <div className="flex flex-col items-center text-center">
          <div className="w-16 h-16 bg-lime-100 rounded-full flex items-center justify-center mb-4 ring-4 ring-lime-50">
             <Leaf className="text-lime-600 fill-current" size={32} />
          </div>
          <h3 className="font-black text-xl text-slate-800 mb-2">Life on Land</h3>
          <p className="text-sm text-slate-500 leading-relaxed font-medium">
            Protect our fuzzy friends! Cleaning litter keeps animal habitats safe and green.
          </p>
        </div>
      </Card>
    </div>
  </div>
);

const ProfilePage = ({ user, userData, onUpdateName }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [newName, setNewName] = useState(userData?.displayName || '');

  const handleSave = () => {
    onUpdateName(newName);
    setIsEditing(false);
  };

  return (
    <div className="w-full max-w-md mx-auto animate-fade-in pb-24">
      <div className="text-center mb-6">
        <GameTitle>My Identity</GameTitle>
      </div>

      <Card className="text-center border-b-8 border-indigo-100 relative overflow-hidden">
         {/* Background Decor */}
         <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-indigo-50 to-white"></div>
         
         <div className="relative z-10">
            <div className="w-32 h-32 bg-white rounded-full mx-auto mb-4 flex items-center justify-center border-[6px] border-indigo-100 shadow-xl p-2">
                <div className="w-full h-full bg-indigo-500 rounded-full flex items-center justify-center overflow-hidden">
                    <User size={64} className="text-white" />
                </div>
            </div>
            
            {isEditing ? (
                <div className="flex gap-2 mb-4 justify-center">
                    <input 
                        className="w-40 border-2 border-indigo-200 rounded-xl px-3 py-1 text-center font-bold bg-indigo-50 focus:outline-none focus:border-indigo-400"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        autoFocus
                    />
                    <button onClick={handleSave} className="bg-green-500 text-white px-4 rounded-xl font-bold hover:bg-green-600 transition-colors">Save</button>
                </div>
            ) : (
                <div onClick={() => setIsEditing(true)} className="group cursor-pointer inline-flex items-center gap-2 mb-2 justify-center hover:bg-slate-50 px-4 py-2 rounded-xl transition-colors">
                    <h2 className="text-3xl font-black text-slate-800">{userData?.displayName || "Anonymous"}</h2>
                    <span className="opacity-0 group-hover:opacity-100 text-xs bg-slate-200 text-slate-600 px-2 py-1 rounded-lg font-bold transition-opacity">Edit</span>
                </div>
            )}
            
            <p className="text-slate-400 font-bold tracking-widest text-xs uppercase mb-8">Level {Math.floor((userData?.xp || 0) / 500) + 1} Eco-Warrior</p>

            <div className="grid grid-cols-2 gap-4 mb-8">
                <div className="bg-indigo-50 p-5 rounded-[2rem] border-2 border-indigo-100">
                    <div className="text-4xl font-black text-indigo-600 mb-1">{userData?.xp || 0}</div>
                    <div className="text-[10px] uppercase font-bold text-indigo-300 tracking-wider">Total XP</div>
                </div>
                <div className="bg-green-50 p-5 rounded-[2rem] border-2 border-green-100">
                    <div className="text-4xl font-black text-green-600 mb-1">{userData?.reportsCount || 0}</div>
                    <div className="text-[10px] uppercase font-bold text-green-300 tracking-wider">Cleanups</div>
                </div>
            </div>
         </div>
      </Card>
      
      <div className="mt-6 bg-yellow-50 p-6 rounded-[2rem] border-4 border-yellow-100 border-dashed text-center">
        <h4 className="font-black text-yellow-800 mb-4 flex items-center justify-center gap-2 text-lg">
             Next Rewards
        </h4>
        <div className="flex justify-between items-center text-sm font-bold text-yellow-700/60 px-4">
             <div className="flex flex-col items-center gap-2">
                 <div className="w-12 h-12 bg-yellow-200 rounded-full flex items-center justify-center text-yellow-600"><Star size={20} fill="currentColor"/></div>
                 <span>500 XP</span>
             </div>
             <div className="h-1 flex-1 bg-yellow-200 mx-4 rounded-full"></div>
             <div className="flex flex-col items-center gap-2 opacity-50">
                 <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center border-2 border-yellow-200"><Award size={20}/></div>
                 <span>1000 XP</span>
             </div>
        </div>
      </div>
    </div>
  );
};

// --- Main App ---

export default function EcoQuestApp() {
  const [activeTab, setActiveTab] = useState('home');
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [events, setEvents] = useState([]);
  const [totalReports, setTotalReports] = useState(0);

  // 1. Auth Init
  useEffect(() => {
    const initAuth = async () => {
      await signInAnonymously(auth);
    };
    initAuth();

    
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const userRef = doc(db, 'artifacts', appId, 'users', currentUser.uid);
        getDoc(userRef).then((snap) => {
            if (!snap.exists()) {
                setDoc(userRef, {
                    displayName: `EcoHero-${currentUser.uid.substr(0,4)}`,
                    xp: 0,
                    reportsCount: 0,
                    eventsJoined: 0,
                    createdAt: serverTimestamp()
                });
            }
        });
      }
    });
    return () => unsubscribe();
  }, []);

  // 2. Data Listeners
  useEffect(() => {
    if (!user) return;

    const userUnsub = onSnapshot(doc(db, 'artifacts', appId, 'users', user.uid), (doc) => {
        setUserData({ uid: user.uid, ...doc.data() });
    }, (err) => console.log("User err", err));

    const allUsersQuery = query(collection(db, 'artifacts', appId, 'users'));
    const allUsersUnsub = onSnapshot(allUsersQuery, (snapshot) => {
        const users = snapshot.docs.map(d => ({ uid: d.id, ...d.data() }));
        setAllUsers(users);
    }, (err) => console.log("All Users err", err));

    const eventsQuery = query(collection(db, 'artifacts', appId, 'public', 'data', 'events'));
    const eventsUnsub = onSnapshot(eventsQuery, (snapshot) => {
        const evs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        setEvents(evs);
    }, (err) => console.log("Events err", err));
    
    const reportsQuery = query(collection(db, 'artifacts', appId, 'public', 'data', 'reports'));
    const reportsUnsub = onSnapshot(reportsQuery, (snapshot) => {
        setTotalReports(snapshot.size);
    }, (err) => console.log("Reports err", err));

    return () => {
        userUnsub();
        allUsersUnsub();
        eventsUnsub();
        reportsUnsub();
    };
  }, [user]);

  // Actions
  const handleReport = async (description, isCleaned) => {
      if (!user) return;
      try {
          await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'reports'), {
              userId: user.uid,
              userName: userData?.displayName || 'Anonymous',
              description,
              isCleaned,
              timestamp: serverTimestamp(),
              location: "Hyderabad" 
          });
          
          const xpGain = isCleaned ? 200 : 100;
          await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid), {
              xp: increment(xpGain),
              reportsCount: increment(1)
          });
      } catch (e) {
          console.error("Report failed", e);
      }
  };

  const handleCreateEvent = async (eventData) => {
      if (!user) return;
      try {
          await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'events'), {
              ...eventData,
              createdBy: user.uid,
              createdAt: serverTimestamp()
          });
           await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid), {
            xp: increment(200),
            eventsJoined: increment(1)
        });
      } catch (e) { console.error(e); }
  }

  const handleUpdateName = async (name) => {
      if (!user) return;
      await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid), {
          displayName: name
      });
  }

  // Render
  const renderContent = () => {
    switch (activeTab) {
      case 'home': return <HomePage totalReports={totalReports} activeUsersCount={allUsers.length} />;
      case 'game': return <GamePage users={allUsers} currentUserData={userData} />;
      case 'tools': return <ToolsPage user={user} userData={userData} onReport={handleReport} onJoinEvent={handleCreateEvent} events={events} />;
      case 'facts': return <FactsPage />;
      case 'profile': return <ProfilePage user={user} userData={userData} onUpdateName={handleUpdateName} />;
      default: return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen bg-sky-300 font-sans text-slate-900 selection:bg-purple-300 selection:text-purple-900 overflow-hidden relative flex flex-col">
      
      {/* --- Alive Background --- */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        {/* Sky Gradient */}
        <div className="absolute top-0 left-0 right-0 h-full bg-gradient-to-b from-[#87CEEB] via-[#B0E0E6] to-[#E0F7FA]"></div>
        
        {/* Animated Clouds (using CSS animation defined below) */}
        <div className="absolute top-10 -left-20 text-white opacity-80 animate-cloud-move" style={{ animationDuration: '60s' }}>
            <Cloud size={100} fill="white" />
        </div>
        <div className="absolute top-32 -right-20 text-white opacity-60 animate-cloud-move-reverse" style={{ animationDuration: '45s' }}>
            <Cloud size={80} fill="white" />
        </div>
        <div className="absolute top-1/4 left-1/4 text-white opacity-40 animate-float-slow">
             <Cloud size={60} fill="white" />
        </div>

        {/* Rolling Hills / Ground */}
        <div className="absolute bottom-[-100px] left-[-20%] right-[-20%] h-[50%] bg-[#A3D977] rounded-[100%] border-t-[20px] border-[#8BC34A] transform rotate-2"></div>
        <div className="absolute bottom-[-120px] left-[-20%] right-[-20%] h-[40%] bg-[#8BC34A] rounded-[100%] border-t-[20px] border-[#7CB342] transform -rotate-1 opacity-80"></div>
        
        {/* Decorative Plants (CSS) */}
        <div className="absolute bottom-32 left-10 w-4 h-8 bg-green-600 rounded-t-full origin-bottom animate-sway"></div>
        <div className="absolute bottom-36 left-12 w-4 h-12 bg-green-500 rounded-t-full origin-bottom animate-sway" style={{ animationDelay: '0.5s' }}></div>
        
        <div className="absolute bottom-32 right-20 w-4 h-10 bg-green-600 rounded-t-full origin-bottom animate-sway" style={{ animationDelay: '1s' }}></div>
        <div className="absolute bottom-40 right-24 w-6 h-6 bg-yellow-300 rounded-full animate-bounce-custom"></div> {/* Flower */}
      </div>

      {/* Main Content Area */}
      <main className="relative z-10 flex-grow overflow-y-auto pb-40 px-4 scrollbar-hide">
        {renderContent()}
      </main>

      {/* --- Jelly Dock Navigation --- */}
      <div className="fixed bottom-6 left-0 right-0 z-50 flex justify-center pointer-events-none px-4">
        <div className="pointer-events-auto bg-white/90 backdrop-blur-xl rounded-[2.5rem] p-3 shadow-[0_20px_50px_rgba(0,0,0,0.1)] border border-white/40 flex items-center gap-1 md:gap-3 overflow-x-auto max-w-full mx-2 ring-4 ring-white/30">
          
          <NavButton 
            label="Home" 
            icon={Home} 
            active={activeTab === 'home'} 
            onClick={() => setActiveTab('home')}
            colorClass="bg-yellow-100 hover:bg-yellow-200"
          />
          <NavButton 
            label="Game" 
            icon={Trophy} 
            active={activeTab === 'game'} 
            onClick={() => setActiveTab('game')}
            colorClass="bg-orange-100 hover:bg-orange-200"
          />
          <NavButton 
            label="Action" 
            icon={Camera} 
            active={activeTab === 'tools'} 
            onClick={() => setActiveTab('tools')}
            colorClass="bg-red-100 hover:bg-red-200"
          />
          <NavButton 
            label="Facts" 
            icon={Leaf} 
            active={activeTab === 'facts'} 
            onClick={() => setActiveTab('facts')}
            colorClass="bg-emerald-100 hover:bg-emerald-200"
          />
          <NavButton 
            label="Me" 
            icon={User} 
            active={activeTab === 'profile'} 
            onClick={() => setActiveTab('profile')}
            colorClass="bg-purple-100 hover:bg-purple-200"
          />

        </div>
      </div>

      {/* --- Animations --- */}
      <style>{`
        @keyframes float { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-10px); } }
        @keyframes float-slow { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-20px); } }
        @keyframes sway { 0%, 100% { transform: rotate(-5deg); } 50% { transform: rotate(5deg); } }
        @keyframes bounce-custom { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
        @keyframes pop-in { 0% { opacity: 0; transform: scale(0.8); } 70% { transform: scale(1.05); } 100% { opacity: 1; transform: scale(1); } }
        @keyframes cloud-move { from { transform: translateX(-100px); } to { transform: translateX(100vw); } }
        @keyframes cloud-move-reverse { from { transform: translateX(100px); } to { transform: translateX(-100vw); } }
        @keyframes confetti { 0% { transform: translateY(0) rotate(0deg); opacity: 1; } 100% { transform: translateY(100vh) rotate(720deg); opacity: 0; } }
        
        .animate-float { animation: float 3s ease-in-out infinite; }
        .animate-float-slow { animation: float-slow 6s ease-in-out infinite; }
        .animate-sway { animation: sway 3s ease-in-out infinite; }
        .animate-bounce-custom { animation: bounce-custom 2s infinite; }
        .animate-bounce-delayed { animation: bounce-custom 2s infinite 1s; }
        .animate-pop-in { animation: pop-in 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards; }
        .animate-cloud-move { animation: cloud-move linear infinite; }
        .animate-cloud-move-reverse { animation: cloud-move-reverse linear infinite; }
        .animate-confetti { animation: confetti linear forwards; }
        
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}