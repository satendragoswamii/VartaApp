import React, { useState, useMemo } from "react";
import { RiMore2Fill, RiPencilFill } from "react-icons/ri";
import { MdDelete, MdContentCopy } from "react-icons/md";
import MessageTime from "./MessageTime";
import ReadReceipt from "./ReadReceipt";
import FileMessage from "./FileMessage";

function Message({ msg, currentUser, onEdit, onDelete }) {
  const [showMenu, setShowMenu] = useState(false);
  const isSender = msg.senderId === currentUser.uid;

  // Check if message can be edited (within 5 minutes)
  const canEdit = useMemo(() => {
    if (!isSender || msg.edited) return false;
    
    const messageTime = msg.createdAt?.toDate?.() || new Date(msg.createdAt);
    const now = new Date();
    const diffMinutes = (now - messageTime) / (1000 * 60);
    
    return diffMinutes <= 5;
  }, [msg.createdAt, msg.edited, isSender]);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(msg.message);
    setShowMenu(false);
  };

  // Check if we're on mobile
  const isMobile = window.innerWidth < 768;

  return (
    <div
      className={`relative flex flex-col w-full ${
        isSender ? "items-end" : "items-start"
      }`}
    >
      {/* Same design for both mobile and PC */}
      <div
        className={`max-w-[85%] md:max-w-[75%] px-3 py-2 rounded-lg shadow-sm relative group ${
          isSender
            ? "bg-[#DCF8C6] text-gray-900 rounded-tr-none"
            : "bg-white text-gray-900 rounded-tl-none border border-gray-200"
        }`}
      >
        {/* Check if message is a file */}
        {msg.messageType === 'file' && msg.fileData ? (
          <div className="flex flex-col gap-2">
            <FileMessage fileData={msg.fileData} isOwnMessage={isSender} />
            
            {/* Time and Status for file messages */}
            <div className="flex items-center gap-1 justify-end">
              {msg.edited && (
                <span className="text-[10px] text-gray-500">edited</span>
              )}
              <MessageTime timestamp={msg.createdAt} isSmall={true} />
              <ReadReceipt 
                readBy={msg.readBy} 
                senderId={msg.senderId} 
                currentUserId={currentUser.uid}
                delivered={msg.delivered}
              />
            </div>
          </div>
        ) : (
          /* Text Message */
          <div className="flex flex-col sm:flex-row sm:items-end gap-2">
            <p className="text-sm break-words whitespace-pre-wrap pr-2">
              {msg.message}
            </p>
            
            {/* Time and Status - Stacked on mobile, inline on larger screens */}
            <div className="flex items-center gap-1 flex-shrink-0 sm:self-end pb-0.5">
              {msg.edited && (
                <span className="text-[10px] text-gray-500">edited</span>
              )}
              <MessageTime timestamp={msg.createdAt} isSmall={true} />
              <ReadReceipt 
                readBy={msg.readBy} 
                senderId={msg.senderId} 
                currentUserId={currentUser.uid}
                delivered={msg.delivered}
              />
            </div>
          </div>
        )}

        {/* Options button - Shows on hover/focus for accessibility */}
        {isSender && (
          <button
            onClick={() => setShowMenu((prev) => !prev)}
            className="absolute -right-8 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 group-focus:opacity-100 transition-opacity bg-white rounded-full p-1.5 shadow-md hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label="Message options"
          >
            <RiMore2Fill className="text-gray-600 text-sm" />
          </button>
        )}
      </div>

      {/* Dropdown menu */}
      {showMenu && (
        <>
          {/* Backdrop to close menu */}
          <div 
            className="fixed inset-0 z-10" 
            onClick={() => setShowMenu(false)}
            aria-hidden="true"
          />
          
          <div className="absolute top-full mt-1 bg-white rounded-lg shadow-lg border border-gray-200 text-sm right-0 w-36 z-20 overflow-hidden">
            <button
              onClick={copyToClipboard}
              className="flex items-center gap-3 w-full px-4 py-2.5 hover:bg-gray-50 text-gray-700 transition-colors focus:outline-none focus:bg-gray-100"
            >
              <MdContentCopy className="text-base" /> 
              <span>Copy</span>
            </button>
            {canEdit && (
              <button
                onClick={() => {
                  setShowMenu(false);
                  onEdit(msg.id, msg.message);
                }}
                className="flex items-center gap-3 w-full px-4 py-2.5 hover:bg-gray-50 text-gray-700 transition-colors focus:outline-none focus:bg-gray-100"
              >
                <RiPencilFill className="text-base" /> 
                <span>Edit</span>
              </button>
            )}
            {!canEdit && isSender && (
              <div className="px-4 py-2.5 text-gray-400 text-xs italic">
                Edit time expired
              </div>
            )}
            <button
              onClick={() => {
                setShowMenu(false);
                onDelete(msg.id);
              }}
              className="flex items-center gap-3 w-full px-4 py-2.5 hover:bg-gray-50 text-red-600 transition-colors focus:outline-none focus:bg-gray-100"
            >
              <MdDelete className="text-base" /> 
              <span>Delete</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default Message;