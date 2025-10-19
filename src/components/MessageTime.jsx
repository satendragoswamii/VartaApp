import React from 'react';
import { format, isToday, isYesterday, formatDistanceToNow } from 'date-fns';

function MessageTime({ timestamp, isSmall = false }) {
  if (!timestamp) return null;

  // Convert Firestore timestamp to Date
  const date = timestamp?.toDate?.() || new Date(timestamp);

  // Format time
  const timeStr = format(date, 'HH:mm');

  const className = isSmall 
    ? "text-[10px] text-gray-500 ml-1" 
    : "text-xs text-gray-400";

  return (
    <span className={className}>
      {timeStr}
    </span>
  );
}

export function ChatTime({ timestamp }) {
  if (!timestamp) return '';

  const date = timestamp?.toDate?.() || new Date(timestamp);

  if (isToday(date)) {
    return format(date, 'HH:mm');
  } else if (isYesterday(date)) {
    return 'Yesterday';
  } else {
    return format(date, 'dd/MM/yyyy');
  }
}

export default MessageTime;
