import React, { useMemo } from "react";
import { useSelector } from "react-redux";

import Chats from "./Chats";

export default function ChatContainer({ currentUser, selectedUser }) {
  const { chats } = useSelector((state) => state.chats);

  // ✅ Find the chat between these two users (if it exists)
  const chatData = useMemo(() => {
    if (selectedUser.groupId) {
      return chats.find(chat => chat.id === selectedUser.groupId && chat.members?.includes(currentUser.uid)) || null;
    }
    // Handle admin chats specially
    if (selectedUser.uid === "admin") {
      const adminChatId = `admin_chat_${currentUser.uid}`;
      const adminChat = chats.find(chat => chat.id === adminChatId);
      return adminChat || null;
    }
    
    // First look for private chat
    const privateChat = chats.find(
      (chat) =>
        chat.members.includes(currentUser.uid) &&
        chat.members.includes(selectedUser.uid) &&
        chat.type === "direct"
    );

    // If not found, look for group chat by groupName
    const groupChat = chats.find(
      (chat) => chat.groupName?.includes(selectedUser.displayName) && chat.type === "group"
    );

    return privateChat || groupChat || null; // always return chat object or null
  }, [chats, currentUser.uid, selectedUser.uid, selectedUser.displayName]);

  // ✅ Decide what to render:
  if (!selectedUser?.uid) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center bg-[#F8F9FA] border-l border-gray-200">
        <div className="flex flex-col items-center text-center px-8">
          <div className="w-64 h-64 mb-8 opacity-20">
            <svg viewBox="0 0 303 172" width="360" preserveAspectRatio="xMidYMid meet">
              <path fill="currentColor" fillOpacity="0.05" d="M229.5 183.5h-88.6c-7.4 0-13.4-6-13.4-13.4V58.9c0-7.4 6-13.4 13.4-13.4h88.6c7.4 0 13.4 6 13.4 13.4v111.2c0 7.4-6 13.4-13.4 13.4z"></path>
            </svg>
          </div>
          <h2 className="text-3xl font-light text-gray-700 mb-2">VartaApp Web</h2>
          <p className="text-sm text-gray-500 max-w-md">
            Send and receive messages without keeping your phone online.
            <br />
            Select a chat to start messaging.
          </p>
        </div>
      </div>
    );
  }

  return (
    <Chats
      currentUser={currentUser}
      selectedUser={selectedUser}
      chatData={chatData} // ✅ Pass chat object only if it exists
    />
  );
}