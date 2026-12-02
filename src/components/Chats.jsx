import React, { useMemo, useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { formatDistanceToNow } from 'date-fns';

import { createChat, deleteMessage, sendMessage, updateMessage } from "../features/chatsSlice";
import { selectUser } from "../features/usersSlice";
import { collection, onSnapshot, query } from "firebase/firestore";
import { db } from "../firebase";

import { IoPaperPlane, IoArrowBackSharp, IoAttach, IoMic } from "react-icons/io5";
import Message from "./Message";

function Chats({ currentUser, selectedUser, chatData }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { users } = useSelector((state) => state.users);
  const [msg, setMsg] = useState({});
  const [text, setText] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [messages, setMessages] = useState([]);

  const selectedUserData = useMemo(() => {
    return users.find(u => u.uid === selectedUser?.uid) || selectedUser;
  }, [users, selectedUser]);

  const getOnlineStatus = () => {
    if (!selectedUserData) return '';
    
    if (selectedUserData.online) {
      return 'online';
    }
    
    if (selectedUserData.lastSeen) {
      const lastSeenDate = selectedUserData.lastSeen?.toDate?.() || new Date(selectedUserData.lastSeen);
      return `last seen ${formatDistanceToNow(lastSeenDate, { addSuffix: true })}`;
    }
    
    return '';
  };

  const handleClick = () => {
    if (!text.trim()) return; // avoid sending empty messages

    if (chatData) {
      if (isUpdating) {
        dispatch(updateMessage({ chatId: chatData.id, messageId: msg.id, newText: text }));
        setIsUpdating(false);
      } else {
        dispatch(sendMessage({ chatId: chatData.id, senderId: currentUser.uid, message: text }));
      }
    } else {
      dispatch(createChat({type: "direct",members: [currentUser.uid, selectedUser.uid]}))
        .unwrap()
        .then((newChat) => {
          dispatch(sendMessage({ chatId: newChat.id, senderId: currentUser.uid, message: text}));
        });
    }

    setText("");
  };

  const sortedMessages = useMemo(() => {
    const sorted = [...(messages || [])].sort((a, b) => {
      // Simplified sorting function
      const aTime = a.createdAt?.toMillis?.() || new Date(a.createdAt).getTime() || 0;
      const bTime = b.createdAt?.toMillis?.() || new Date(b.createdAt).getTime() || 0;
      return aTime - bTime;
    });
    
    return sorted;
  }, [messages]);

  useEffect(() => {
    // Reset state when switching users/chats
    setMessages(chatData?.messages || []);
    setText("");
    setIsUpdating(false);
    setMsg({});

    if (!chatData?.id) return; // no chat exists yet

    const q = query(collection(db, "chats", chatData.id, "messages"));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setMessages(msgs);
    });

    return () => unsubscribe(); // cleanup listener
  }, [chatData]);

  // Check if we're on mobile
  const isMobile = window.innerWidth < 768;

  return (
    <div className="varta-thread flex-1 flex flex-col relative overflow-hidden h-full">
      {/* Chat Header - Same design for both mobile and PC */}
      <div className="relative z-10 w-full flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-slate-800 via-slate-900 to-gray-900 text-white shadow-xl flex-shrink-0">
        <button aria-label="Back to messages" className="block md:hidden text-xl hover:bg-white/10 p-2 rounded-full transition" onClick={() => {
          // On mobile, go back to the chat list
          dispatch(selectUser({}));
          navigate("/");
        }}>
          <IoArrowBackSharp />
        </button>

        <div className="relative">
          <img src={selectedUser?.photoURL} alt="avatar" className="w-10 h-10 md:w-12 md:h-12 rounded-full object-cover border-2 border-white/30 shadow-lg" />
          {selectedUserData?.online && (
            <div className="absolute bottom-0 right-0 w-3 h-3 md:w-3.5 md:h-3.5 bg-green-400 rounded-full border-2 border-slate-900 shadow-lg" />
          )}
        </div>

        <div className="flex flex-col flex-1 min-w-0">
          <span className="text-base font-semibold truncate">
            {selectedUser?.displayName}
          </span>
          <span className="text-xs text-white/80 truncate">
            {getOnlineStatus()}
          </span>
        </div>
      </div>

      {/* Messages Area */}
      <div className="relative z-10 w-full flex-1 overflow-y-auto p-3 md:p-6 flex flex-col space-y-2 custom-scroll min-h-0">
        {sortedMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
            <div className="bg-white/80 backdrop-blur-sm px-4 py-3 md:px-6 md:py-4 rounded-xl shadow-md">
              <p className="text-sm md:text-base text-center">👋 Say hi to {selectedUser?.displayName}!</p>
            </div>
          </div>
        ) : (
          sortedMessages.map((msg) => (
            <Message
              key={msg.id}
              msg={msg}
              currentUser={currentUser}
              onEdit={(id, oldText) => {
                const newText = prompt("Edit your message:", oldText);
                if (newText && newText.trim()) {
                  dispatch(updateMessage({ chatId: chatData.id, messageId: id, newText }));
                }
              }}
              onDelete={(id) => {
                if (window.confirm("Delete this message?")) {
                  dispatch(deleteMessage({ chatId: chatData.id, messageId: id }));
                }
              }}
            />
          ))
        )}
      </div>

      {/* Input Area - Same design for both mobile and PC */}
      {selectedUser?.uid === "admin" ? (
        <div className="relative z-10 bg-blue-50 px-4 py-3 border-t-2 border-blue-200">
          <div className="flex items-center gap-3 text-blue-700">
            <div className="flex-shrink-0 bg-blue-100 p-2 rounded-full">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <p className="text-xs md:text-sm font-medium">
              📬 This is an official admin chat. You can view messages from VartaApp Admin here.
            </p>
          </div>
        </div>
      ) : (
        <div className="relative z-10 bg-[#F0F0F0] px-3 py-2 flex items-center gap-2">
          <input
            type="text"
            placeholder="Type a message"
            className="flex-1 bg-white rounded-full px-4 py-2.5 md:py-2 text-gray-800 outline-none placeholder-gray-400 text-sm shadow-sm"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleClick();
              }
            }}
          />
          <button
            aria-label="Send message" className="bg-[#137969] hover:bg-[#128C7E] p-2.5 md:p-3 rounded-full text-white shadow-md transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={handleClick}
            disabled={!text.trim()}
          >
            <IoPaperPlane className="text-base md:text-lg" />
          </button>
        </div>
      )}
    </div>
  );
}

export default React.memo(Chats);
