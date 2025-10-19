import React, { useState, useMemo, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { Outlet, useNavigate } from "react-router-dom";
import { updateDoc, doc } from "firebase/firestore";
import { db } from "../firebase";
import { selectUser } from "../features/usersSlice";

import { FiEdit3 } from "react-icons/fi";
import { BsChatDots } from "react-icons/bs";
import { FaCrown, FaUserShield, FaCog, FaPencilAlt } from "react-icons/fa";
import { MdAdminPanelSettings } from "react-icons/md";

import Sidebar from "../components/Sidebar";
import Chats from "../components/Chats";
import Profile from "../components/Profile";
import ChatContainer from "../components/ChatsContainer";
import GroupChatForm from "./GroupChatForm";
import AdminDashboard from "./AdminDashboard";

function Home() {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const [isClicked, setIsClicked] = useState(false);
    const [clicked, setClicked] = useState(false);
    const [showAdminDashboard, setShowAdminDashboard] = useState(false);
    const [userStatus, setUserStatus] = useState("");
    const [isEditingStatus, setIsEditingStatus] = useState(false);
    const currentUser = useSelector((state) => state.users.currentUser);
    const selectedUser = useSelector((state) => state.users.selectedUser);
    const { chats } = useSelector((state) => state.chats);
    const { users } = useSelector((state) => state.users);

    // Get current user's full data including roles from users array
    const currentUserData = useMemo(() => {
        if (!currentUser?.uid || !users) return currentUser;
        const userData = users.find(u => u.uid === currentUser.uid);
        return userData || currentUser;
    }, [currentUser, users]);

    // Check if user has any admin permissions
    const hasAdminRights = useMemo(() => {
        if (!currentUserData?.roles) return false;
        const roles = currentUserData.roles;
        return roles.isSubAdmin || 
               roles.canCreateUsers || 
               roles.canEditUsers || 
               roles.canDeleteUsers || 
               roles.canViewChats || 
               roles.canBroadcast || 
               roles.canManageRoles;
    }, [currentUserData]);

    // Navigate to admin panel (as popup)
    const goToAdminPanel = () => {
        setShowAdminDashboard(true);
    };

    // Calculate unread messages count
    const unreadCount = useMemo(() => {
        if (!currentUser?.uid || !chats) return 0;
        
        let count = 0;
        chats.forEach(chat => {
            chat.messages?.forEach(message => {
                // Count messages not sent by current user and not read by them
                if (message.senderId !== currentUser.uid && 
                    (!message.readBy || !message.readBy.includes(currentUser.uid))) {
                    count++;
                }
            });
        });
        return count;
    }, [chats, currentUser]);

    // Initialize user status from currentUser
    React.useEffect(() => {
        if (currentUser?.status) {
            setUserStatus(currentUser.status);
        }
    }, [currentUser]);

    // Handle status update
    const handleStatusUpdate = async () => {
        if (!currentUser?.uid || !userStatus.trim()) return;
        
        try {
            const userRef = doc(db, "users", currentUser.uid);
            await updateDoc(userRef, {
                status: userStatus.trim()
            });
            setIsEditingStatus(false);
        } catch (error) {
            console.error("Error updating status:", error);
        }
    };

    if (!currentUser) {
       navigate("/login");
    }
    
    // Particle network animation with connected dots - ENHANCED VISIBILITY
    useEffect(() => {
        const canvas = document.getElementById('particleCanvas');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        
        // Particle configuration - More visible
        const particles = [];
        const particleCount = 80; // Increased for better network effect
        const connectionDistance = 150;
        const particleSpeed = 0.4; // Slightly faster for more dynamic feel
        
        // Brighter, more vibrant colors for better visibility
        const colors = [
            'rgba(147, 51, 234, 0.9)',   // Purple - brighter
            'rgba(59, 130, 246, 0.9)',   // Blue - brighter
            'rgba(236, 72, 153, 0.9)',   // Pink - brighter
            'rgba(99, 102, 241, 0.9)',   // Indigo - brighter
            'rgba(168, 85, 247, 0.9)',   // Violet - brighter
            'rgba(244, 114, 182, 0.9)',  // Light pink
        ];
        
        // Create particles
        for (let i = 0; i < particleCount; i++) {
            particles.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                vx: (Math.random() - 0.5) * particleSpeed,
                vy: (Math.random() - 0.5) * particleSpeed,
                color: colors[Math.floor(Math.random() * colors.length)],
                radius: Math.random() * 2.5 + 1.5 // Larger particles
            });
        }
        
        let animationFrame;
        
        function animate() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            // Update and draw particles
            particles.forEach((particle, i) => {
                // Move particle
                particle.x += particle.vx;
                particle.y += particle.vy;
                
                // Bounce off edges
                if (particle.x < 0 || particle.x > canvas.width) particle.vx *= -1;
                if (particle.y < 0 || particle.y > canvas.height) particle.vy *= -1;
                
                // Draw particle with glow effect
                ctx.beginPath();
                ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
                ctx.fillStyle = particle.color;
                ctx.shadowBlur = 8;
                ctx.shadowColor = particle.color;
                ctx.fill();
                ctx.shadowBlur = 0; // Reset shadow
                
                // Draw connections with better visibility
                for (let j = i + 1; j < particles.length; j++) {
                    const dx = particles[j].x - particle.x;
                    const dy = particles[j].y - particle.y;
                    const distance = Math.sqrt(dx * dx + dy * dy);
                    
                    if (distance < connectionDistance) {
                        const opacity = (1 - distance / connectionDistance) * 0.5; // More visible lines
                        ctx.beginPath();
                        ctx.strokeStyle = `rgba(147, 51, 234, ${opacity})`;
                        ctx.lineWidth = 1; // Thicker lines
                        ctx.moveTo(particle.x, particle.y);
                        ctx.lineTo(particles[j].x, particles[j].y);
                        ctx.stroke();
                    }
                }
            });
            
            animationFrame = requestAnimationFrame(animate);
        }
        
        animate();
        
        // Handle window resize
        const handleResize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        };
        
        window.addEventListener('resize', handleResize);
        
        return () => {
            cancelAnimationFrame(animationFrame);
            window.removeEventListener('resize', handleResize);
        };
    }, []);

    return (
        <div className="w-full h-screen bg-gradient-to-br from-[#F5F1E8] via-[#FAF8F3] to-[#FFF9F0] flex flex-col relative overflow-hidden">
            {/* Connected Particle Network Background - VISIBLE with colorful dots */}
            <canvas id="particleCanvas" className="absolute inset-0 opacity-70 pointer-events-none" style={{zIndex: 0}} />
            
            {/* Floating Dust Particles - More visible and vibrant */}
            <div className="absolute inset-0 opacity-50 pointer-events-none" style={{zIndex: 1}}>
                {[...Array(20)].map((_, i) => (
                    <div
                        key={`dust-${i}`}
                        className="absolute rounded-full"
                        style={{
                            width: Math.random() * 5 + 3 + 'px',
                            height: Math.random() * 5 + 3 + 'px',
                            background: `rgba(${140 + Math.random() * 80}, ${100 + Math.random() * 100}, ${200 + Math.random() * 55}, ${0.7 + Math.random() * 0.3})`,
                            top: Math.random() * 100 + '%',
                            left: Math.random() * 100 + '%',
                            animation: `floatDust ${20 + Math.random() * 25}s infinite ease-in-out`,
                            animationDelay: Math.random() * 10 + 's',
                            filter: 'blur(0.5px)',
                            boxShadow: '0 0 12px currentColor'
                        }}
                    />
                ))}
            </div>
            
            {isClicked && (
                <Profile 
                    click={{ isClicked, setIsClicked }} 
                    currentUser={currentUser} 
                    hasAdminRights={hasAdminRights}
                    onOpenAdminPanel={goToAdminPanel}
                />
            )}
            {clicked && <GroupChatForm click={{ clicked, setClicked }} />}
            {showAdminDashboard && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-7xl max-h-[95vh] overflow-hidden">
                        <div className="h-full overflow-y-auto custom-scroll">
                            <AdminDashboard isPopup={true} onClose={() => setShowAdminDashboard(false)} />
                        </div>
                    </div>
                </div>
            )}
            
            {/* 🔹 Tablet-Sized Centered Chat Container - STRONG SHADOW for better visibility */}
            <div className="hidden md:flex flex-1 overflow-hidden shadow-[0_30px_80px_rgba(0,0,0,0.3),_0_15px_30px_rgba(147,51,234,0.2)] rounded-2xl max-w-5xl mx-auto w-full bg-white relative z-10 my-8 border-2 border-purple-200/60">
                {/* Left Panel - Chat Sidebar - Narrower */}
                <div className="w-80 flex flex-col bg-gradient-to-br from-slate-800 via-slate-900 to-gray-900 shadow-2xl relative overflow-hidden rounded-l-2xl">
                    {/* Decorative circles */}
                    <div className="absolute top-0 right-0 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
                    <div className="absolute bottom-0 left-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />
                    
                    {/* User Profile Header - COMPACT */}
                    <div className="relative z-10 px-6 py-4 border-b border-white/10 flex-shrink-0">
                        <div className="flex items-start gap-4">
                            {/* Profile Picture with Role Badge */}
                            <div className="relative group">
                                <img
                                    src={currentUser?.photoURL}
                                    alt="avatar"
                                    className="w-14 h-14 rounded-full object-cover border-3 border-white/30 shadow-xl cursor-pointer group-hover:border-white/50 transition-all"
                                    onClick={() => setIsClicked(true)}
                                />
                                {/* Online status indicator - Green if online, Yellow if offline */}
                                <div className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-slate-800 shadow-lg ${
                                    currentUserData?.online ? 'bg-green-400' : 'bg-yellow-400'
                                }`} />
                                
                                {/* Role Badge Overlay */}
                                {currentUserData?.roles?.isSubAdmin && (
                                    <div className="absolute -top-1 -right-1 bg-gradient-to-r from-amber-400 to-orange-500 rounded-full p-1 shadow-lg">
                                        <FaCrown className="text-white text-xs" />
                                    </div>
                                )}
                            </div>
                            
                            {/* User Info & Status */}
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                    <h2 className="text-lg font-bold text-white truncate">
                                        {currentUser?.displayName || "User"}
                                    </h2>
                                    {/* Role Badge */}
                                    {currentUserData?.roles?.isSubAdmin && (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-500/30 border border-amber-400/50 rounded-full text-xs font-bold text-amber-100">
                                            <FaCrown className="text-xs" />
                                            Admin
                                        </span>
                                    )}
                                </div>
                                <p className="text-xs text-white/70 mb-2 truncate">
                                    {currentUser?.email}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Chat Section Header */}
                    <div className="relative z-10 px-6 py-3 border-b border-white/10 flex-shrink-0">
                        <div className="flex items-center gap-3">
                            <BsChatDots className="text-white text-lg" />
                            <h3 className="text-base font-semibold text-white">Messages</h3>
                            {unreadCount > 0 && (
                                <span className="px-2 py-0.5 bg-purple-500 text-white text-xs font-bold rounded-full">
                                    {unreadCount}
                                </span>
                            )}
                        </div>
                    </div>
                    
                    {/* Sidebar Content - Chat List - FIXED SCROLLABLE */}
                    <div className="relative z-10 flex-1 overflow-y-auto custom-scroll">
                        <Sidebar />
                    </div>
                </div>

                {/* Right Panel - Chat Area - FIXED HEIGHT */}
                <div className="flex-1 flex flex-col bg-white overflow-hidden">
                    {!selectedUser.uid ? (
                        /* Modern Welcome Screen */
                        <div className="flex-1 flex flex-col justify-center items-center bg-gradient-to-br from-gray-50 to-white">
                            <div className="flex flex-col items-center text-center px-8 max-w-lg">
                                {/* Animated Icon */}
                                <div className="relative mb-12">
                                    <div className="absolute inset-0 bg-gradient-to-br from-purple-400 to-blue-500 rounded-full blur-3xl opacity-20 animate-pulse" />
                                    <div className="relative w-48 h-48 bg-gradient-to-br from-purple-100 to-blue-100 rounded-full flex items-center justify-center shadow-2xl">
                                        <svg viewBox="0 0 24 24" className="w-24 h-24 text-purple-600">
                                            <path fill="currentColor" d="M20,2H4A2,2 0 0,0 2,4V22L6,18H20A2,2 0 0,0 22,16V4A2,2 0 0,0 20,2M6,9H18V11H6M14,14H6V12H14M18,8H6V6H18"/>
                                        </svg>
                                    </div>
                                </div>
                                
                                <h2 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent mb-4">
                                    VartaApp Web
                                </h2>
                                <p className="text-lg text-gray-600 leading-relaxed mb-6">
                                    Send and receive messages seamlessly.
                                </p>
                                <p className="text-sm text-gray-500 leading-relaxed mb-8">
                                    Select a chat from the sidebar to start messaging.<br />
                                    Stay connected with your friends and family.
                                </p>
                                
                                <div className="flex items-center gap-2 text-sm text-gray-500">
                                    <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"/>
                                    </svg>
                                    <span className="font-medium">End-to-end encrypted</span>
                                </div>
                            </div>
                        </div>
                    ) : (
                        /* Chat Container - FIXED TO PREVENT OVERFLOW */
                        <div className="flex-1 flex flex-col relative overflow-hidden">
                            {/* Backdrop - click to deselect user */}
                            <div 
                                className="absolute inset-0 z-0" 
                                onClick={() => dispatch(selectUser({}))}
                            />
                            
                            {/* Chat content - CONSTRAINED */}
                            <div className="relative z-10 flex-1 flex flex-col overflow-hidden">
                                <ChatContainer currentUser={currentUser} selectedUser={selectedUser} />
                            </div>
                        </div>
                    )}
                    
                    {/* Footer */}
                    <div className="bg-gray-50 border-t border-gray-200 py-3 px-4 text-center">
                        <p className="text-xs text-gray-600">
                            VartaApp © {new Date().getFullYear()} | Developed By{' '}
                            <a 
                                href="https://www.instagram.com/satendragoswamii" 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-purple-600 hover:text-purple-700 font-semibold hover:underline transition"
                            >
                                Satendra Goswami
                            </a>
                        </p>
                    </div>
                </div>
            </div>

            {/* Mobile View - WHATSAPP STYLE MOBILE UI */}
            <div className="flex md:hidden flex-col h-screen bg-white">
                {selectedUser.uid ? (
                    <div className="flex-1 flex flex-col relative overflow-hidden">
                        {/* Fixed header for mobile chat - doesn't hide while typing */}
                        <div className="bg-[#008069] text-white p-4 flex items-center justify-between shadow-md flex-shrink-0">
                            <div className="flex items-center">
                                <button 
                                    onClick={() => dispatch(selectUser({}))}
                                    className="mr-4"
                                >
                                    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/>
                                    </svg>
                                </button>
                                <img 
                                    src={selectedUser?.photoURL} 
                                    alt="avatar" 
                                    className="w-10 h-10 rounded-full object-cover"
                                />
                                <div className="ml-4">
                                    <h3 className="font-semibold">{selectedUser?.displayName}</h3>
                                    <p className="text-xs text-white/80">online</p>
                                </div>
                            </div>
                            <div className="flex space-x-4">
                                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M17 4V2.5a.5.5 0 0 0-.5-.5h-1a.5.5 0 0 0-.5.5V4h-2V2.5a.5.5 0 0 0-.5-.5h-1a.5.5 0 0 0-.5.5V4h-2V2.5a.5.5 0 0 0-.5-.5h-1a.5.5 0 0 0-.5.5V4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-1zm-1 14H4V8h14v10z"/>
                                </svg>
                            </div>
                        </div>
                        <ChatContainer currentUser={currentUser} selectedUser={selectedUser} />
                    </div>
                ) : (
                    <div className="flex flex-col h-full">
                        {/* WhatsApp-style header for mobile with profile settings */}
                        <div className="bg-[#008069] text-white p-4 flex items-center justify-between shadow-md">
                            <div className="flex items-center">
                                <img 
                                    src={currentUser?.photoURL} 
                                    alt="avatar" 
                                    className="w-10 h-10 rounded-full object-cover"
                                    onClick={() => setIsClicked(true)}
                                />
                                <h1 className="text-xl font-semibold ml-4">VartaApp</h1>
                            </div>
                            <div className="flex space-x-4">
                                <button onClick={() => setIsClicked(true)}>
                                    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                                    </svg>
                                </button>
                                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                                </svg>
                            </div>
                        </div>
                        <Sidebar />
                    </div>
                )}
            </div>
        </div>
    );
}

export default React.memo(Home);
