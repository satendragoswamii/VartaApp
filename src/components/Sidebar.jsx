import React, { useState, useEffect } from 'react'
import { useSelector } from "react-redux";
import { LuSearch } from "react-icons/lu";
import { GrFormClose } from "react-icons/gr";
import User from './User';

function Sidebar({ showSearch = false }) {
    const [filter, setFilter] = useState("All Chats");
    const [query, setQuery] = useState("");
    const [result, setResult] = useState([]);
    const { users } = useSelector((state) => state.users);
    const { currentUser } = useSelector((state) => state.users);
    const { chats } = useSelector((state) => state.chats);

    // Get users with active chats (including admin chats) and their last messages
    const usersWithChats = React.useMemo(() => {
        if (!chats || !currentUser) return [];
        
        const chatUserMap = new Map(); // Map user ID to chat data
        
        chats.forEach(chat => {
            // Handle normal chats
            if (chat.members && chat.members.includes(currentUser.uid)) {
                chat.members.forEach(memberId => {
                    if (memberId !== currentUser.uid && memberId !== "admin") {
                        // Get last message from chat
                        const lastMessage = chat.messages && chat.messages.length > 0
                            ? chat.messages[chat.messages.length - 1]
                            : null;
                        
                        chatUserMap.set(memberId, {
                            lastMessage,
                            timestamp: lastMessage?.createdAt
                        });
                    }
                });
            }
            
            // Handle admin chats - show "Admin" as a contact
            if (chat.members && chat.members.includes("admin") && chat.members.includes(currentUser.uid)) {
                const lastMessage = chat.messages && chat.messages.length > 0
                    ? chat.messages[chat.messages.length - 1]
                    : null;
                    
                chatUserMap.set("admin", {
                    lastMessage,
                    timestamp: lastMessage?.createdAt
                });
            }
        });
        
        // Filter users and add their last messages
        const regularUsers = users
            .filter(user => user.uid !== currentUser.uid && chatUserMap.has(user.uid))
            .map(user => ({
                ...user,
                lastMessage: chatUserMap.get(user.uid).lastMessage,
                lastMessageTime: chatUserMap.get(user.uid).timestamp
            }));
        
        // If there are admin chats, add a virtual "Admin" user at the top
        if (chatUserMap.has("admin")) {
            const adminData = chatUserMap.get("admin");
            return [
                {
                    uid: "admin",
                    displayName: "🛡️ VartaApp Admin",
                    email: "admin@vartaapp.com",
                    photoURL: "https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&s=200",
                    status: "Official Admin Account",
                    online: true,
                    isAdmin: true,
                    lastMessage: adminData.lastMessage,
                    lastMessageTime: adminData.timestamp
                },
                ...regularUsers
            ];
        }
        
        // Sort by last message time (most recent first)
        return regularUsers.sort((a, b) => {
            const timeA = a.lastMessageTime?.toMillis?.() || 0;
            const timeB = b.lastMessageTime?.toMillis?.() || 0;
            return timeB - timeA;
        });
    }, [chats, users, currentUser]);

    useEffect(() => {
        const timer = setTimeout(() => {
            if (query) {
                // Search in all users
                const results = users.filter((user) => 
                    user.uid !== currentUser.uid &&
                    user.displayName.toLowerCase().includes(query.toLowerCase())
                );
                setResult(results);
            } else {
                setResult([]);
            }
        }, 500);

        return () => clearTimeout(timer);
    }, [query, users, currentUser])

    const groups = (chats || []).filter(chat => chat.type === "group" && chat.members?.includes(currentUser?.uid)).map(chat => ({
        uid: chat.id, groupId: chat.id, displayName: chat.groupName, photoURL: chat.groupPhotoURL,
        lastMessage: chat.messages?.at(-1)
    }));
    const contacts = (users || []).filter(user => user.uid !== currentUser?.uid);
    const mobileRows = filter === "Groups" ? groups : filter === "Contacts" || query ? contacts : usersWithChats;
    const matchingRows = mobileRows.filter(row => (row.displayName || "").toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="flex-1 flex flex-col bg-white h-full">
      {/* Search - Mobile friendly design */}
      <div className={(showSearch ? "" : "hidden md:block ") + "w-full py-3 px-4 bg-gray-50"}>
        <div className="w-full h-[42px] bg-white rounded-xl px-4 flex items-center gap-3 border border-gray-200 focus-within:border-green-500 transition-all shadow-sm">
          <div className="flex items-center">
            {query ? (
              <GrFormClose 
                className="text-xl text-gray-500 cursor-pointer hover:text-gray-700 transition" 
                onClick={() => {
                  setQuery("");
                  setResult([]);
                }} 
              />
            ) : (
              <LuSearch className="text-lg text-gray-400" />
            )}
          </div>
          <input 
            className="flex-1 outline-none text-sm text-gray-900 placeholder-gray-500 bg-transparent"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            type="text" 
            name="search-chats" 
            id="search-chats" 
            placeholder="Search or start new chat" 
          />
        </div>
      </div>

      <nav className="mobile-filters" aria-label="Conversation filters">
        {["All Chats", "Groups", "Contacts"].map(label => <button key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}>{label}</button>)}
      </nav>
      <div className="mobile-rows">
        {matchingRows.map(row => <User key={row.uid} user={row} lastMessage={row.lastMessage} />)}
        {!matchingRows.length && <p>{query ? "No matches" : filter === "Groups" ? "No group chats yet" : filter === "Contacts" ? "No contacts yet" : "No chats yet"}</p>}
      </div>
      <div className="hidden md:block flex-1 overflow-y-auto custom-scroll">
        {/* When searching - show search results */}
        {query && result.length === 0 && (
          <div className="p-6 text-center">
            <p className="text-sm text-gray-500 font-medium mb-1">No contacts found</p>
            <p className="text-xs text-gray-400">
              Try searching with a different name
            </p>
          </div>
        )}
        
        {/* When not searching - show only contacts/active chats */}
        {!query && usersWithChats.length === 0 && (
          <div className="p-6 text-center">
            <p className="text-sm text-gray-500 font-medium mb-1">No chats yet</p>
            <p className="text-xs text-gray-400">
              Search for users to start a conversation
            </p>
          </div>
        )}

        {/* Display users */}
        {query ? (
          /* Show search results */
          result.map((el) => (
            <User
              key={el.uid}
              user={el}
              lastMessage={null}
            />
          ))
        ) : (
          /* Show only users with active chats and their last messages */
          usersWithChats.map((el) => (
            <User
              key={el.uid}
              user={el}
              lastMessage={el.lastMessage}
            />
          ))
        )}
      </div>
    </div>
  )
}

export default React.memo(Sidebar);
