import React from 'react';
import { IoCheckmark, IoCheckmarkDone } from 'react-icons/io5';

function ReadReceipt({ readBy = [], senderId, currentUserId, delivered = false }) {
  // Don't show for received messages
  if (senderId !== currentUserId) return null;

  const isRead = readBy && readBy.length > 1; // More than just sender
  const isSent = readBy && readBy.length >= 1;

  if (isRead) {
    // Blue double check (read by recipient)
    return <IoCheckmarkDone className="text-blue-400 text-sm ml-1" />;
  } else if (delivered || isSent) {
    // Gray double check (delivered but not read)
    return <IoCheckmarkDone className="text-gray-400 text-sm ml-1" />;
  } else {
    // Single gray check (sent but not delivered)
    return <IoCheckmark className="text-gray-400 text-sm ml-1" />;
  }
}

export default ReadReceipt;
