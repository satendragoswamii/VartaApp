import React from "react";
import { useDispatch } from "react-redux";
import { selectUser } from '../features/usersSlice';
import { useNavigate } from "react-router-dom";
import { ChatTime } from "./MessageTime";

function User({ user, lastMessage, unreadCount = 0 }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { displayName, email, photoURL, online, status } = user;

  const HandleClick = (user) => {
    dispatch(selectUser(user));
    // On mobile, we want to show the chat directly
    // On desktop, we use routing
    if (window.innerWidth < 768) {
      // For mobile, we don't need to navigate as the Home component will show the chat
      // when selectedUser is set
    } else {
      navigate("/chats");
    }
  }

  // Format the last message for better display
  const formatLastMessage = (message) => {
    if (!message) return "Tap to start chat";
    if (message.length > 30) {
      return message.substring(0, 30) + "...";
    }
    return message;
  };

  return (
    <div 
      className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 cursor-pointer transition-all border-b border-gray-100"
      onClick={() => HandleClick(user)} 
      key={user.uid}
    >
      {/* User Avatar */}
      <div className="relative flex-shrink-0">
        <img
          src={photoURL || "https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y"}
          alt={displayName}
          className="w-12 h-12 rounded-full object-cover border border-gray-200"
        />
        {/* Online indicator - smaller size for mobile */}
        {online && (
          <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
        )}
      </div>

      {/* User Info */}
      <div className="flex flex-col flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-base font-semibold text-gray-900 truncate">
            {displayName}
          </h3>
          {lastMessage?.createdAt && (
            <span className="text-xs text-gray-500 ml-2 flex-shrink-0">
              <ChatTime timestamp={lastMessage.createdAt} />
            </span>
          )}
        </div>
        
        {/* Last message */}
        <p className="text-sm text-gray-500 truncate">
          {formatLastMessage(lastMessage?.message)}
        </p>
      </div>

      {/* Unread badge */}
      {unreadCount > 0 && (
        <div className="flex items-center flex-shrink-0 ml-2">
          <div className="min-w-[20px] h-5 bg-green-500 rounded-full flex items-center justify-center px-1.5">
            <span className="text-xs text-white font-medium">{unreadCount > 9 ? '9+' : unreadCount}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default User;