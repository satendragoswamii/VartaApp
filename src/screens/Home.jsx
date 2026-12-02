import React, { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";

import { FiFileText, FiUsers, FiMessageSquare, FiStar, FiImage, FiInfo, FiPlus, FiEdit3, FiSearch, FiMoreVertical } from "react-icons/fi";
import { BsChatDots } from "react-icons/bs";
import { FaCog } from "react-icons/fa";

import Sidebar from "../components/Sidebar";
import Profile from "../components/Profile";
import ChatContainer from "../components/ChatsContainer";
import GroupChatForm from "./GroupChatForm";
import AdminDashboard from "./AdminDashboard";

function Home() {
    const [showSearch, setShowSearch] = useState(false);
    const [isClicked, setIsClicked] = useState(false);
    const [clicked, setClicked] = useState(false);
    const [showAdminDashboard, setShowAdminDashboard] = useState(false);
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

    if (!currentUser?.uid) return <Navigate to="/login" replace />;

    const conversation = selectedUser?.uid && chats?.find(chat =>
        selectedUser.groupId ? chat.id === selectedUser.groupId :
        chat.type !== "group" && chat.members?.includes(currentUser.uid) && chat.members.includes(selectedUser.uid));
    const messages = conversation?.messages || [];
    const files = messages.map(message => message.fileData).filter(Boolean);

    return (
        <main className={selectedUser?.uid ? "varta-shell has-chat" : "varta-shell"}>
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
            
            <nav className="desk-rail" aria-label="Workspace">
                <BsChatDots className="rail-logo" aria-label="VartaApp" />
                <button aria-label="Search chats" onClick={() => document.getElementById("search-chats")?.focus()}><FiMessageSquare /></button>
                <button aria-label="Create group" onClick={() => setClicked(true)}><FiUsers /></button>
                <button aria-label="Profile settings" onClick={() => setIsClicked(true)}><FaCog /></button>
            </nav>
            <aside className="varta-inbox" aria-label="Conversations">
                <div className="desk-new"><button onClick={() => setClicked(true)}><FiPlus />Create New</button></div><header className="mobile-greeting">
                    <div><small>Hello,</small><h1>{currentUserData?.displayName || "Messages"}</h1></div>
                    <button aria-label="Search conversations" aria-expanded={showSearch} onClick={() => setShowSearch(!showSearch)}><FiSearch /></button>
                    <button aria-label="Open profile" onClick={() => setIsClicked(true)}><FiMoreVertical /></button>
                </header>
                <header className="varta-brandbar">
                    <strong><BsChatDots aria-hidden="true" /> VartaApp</strong>
                    <button onClick={() => setIsClicked(true)} aria-label="Open profile">
                        <FaCog aria-hidden="true" />
                    </button>
                </header>
                <div className="varta-list-title">
                    <h1>Chat {unreadCount > 0 && <small aria-label={unreadCount + " unread messages"}>{unreadCount}</small>}</h1>
                    <button onClick={() => setClicked(true)} aria-label="Create group chat" title="Create group chat"><FiEdit3 /></button>
                </div>
                <Sidebar showSearch={showSearch} />
                <button className="mobile-compose" onClick={() => setClicked(true)} aria-label="Create group chat"><BsChatDots /></button>
            </aside>
            <section className="varta-detail" aria-label="Conversation">
                {selectedUser?.uid ? <ChatContainer currentUser={currentUser} selectedUser={selectedUser} /> : (
                    <div className="varta-welcome">
                        <div className="varta-emblem" aria-hidden="true"><BsChatDots /></div>
                        <h2>Your conversations</h2>
                        <p>Open a chat or search for someone in Messages.</p>
                    </div>
                )}
            </section>
            <aside className="desk-profile">
                <button className="desk-identity" onClick={() => setIsClicked(true)}>
                    {currentUser.photoURL && <img src={currentUser.photoURL} alt="" />}
                    <strong>{currentUser.displayName}</strong><small>{currentUser.status}</small>
                </button>
                {[
                    ["Starred Messages", FiStar, messages.filter(m => m.starredBy?.includes(currentUser.uid)).map(m => m.text || m.message || "Message")],
                    ["Media", FiImage, files.filter(f => (f.type || "").startsWith("image/")).map(f => f.name || "Image")],
                    ["Files & Docs", FiFileText, files.map(f => f.name || f.fileName || "Attachment")],
                    ["Information", FiInfo, [selectedUser?.displayName, selectedUser?.status].filter(Boolean)]
                ].map(([title, Icon, items]) => <details key={title} open={title === "Files & Docs"}>
                    <summary><Icon />{title}{(title === "Media" || title === "Files & Docs") && " (" + items.length + ")"}</summary>
                    {items.length ? items.map((item,i) => <p key={i}>{item}</p>) : <p>No items in this conversation.</p>}
                </details>)}
            </aside>
        </main>
    );
}

export default React.memo(Home);
