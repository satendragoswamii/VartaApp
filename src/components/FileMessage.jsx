import React from 'react';
import { FaDownload, FaImage, FaFilePdf, FaFileWord, FaFileVideo, FaFile, FaFileExcel } from 'react-icons/fa';

const FILE_ICONS = {
  'image': FaImage,
  'video': FaFileVideo,
  'pdf': FaFilePdf,
  'word': FaFileWord,
  'excel': FaFileExcel,
  'default': FaFile
};

const FILE_COLORS = {
  'image': 'bg-blue-50 text-blue-600 border-blue-200',
  'video': 'bg-purple-50 text-purple-600 border-purple-200',
  'pdf': 'bg-red-50 text-red-600 border-red-200',
  'word': 'bg-blue-50 text-blue-700 border-blue-200',
  'excel': 'bg-green-50 text-green-600 border-green-200',
  'default': 'bg-gray-50 text-gray-600 border-gray-200'
};

function FileMessage({ fileData, isOwnMessage }) {
  const getFileType = (type) => {
    if (!type) return 'default';
    if (type.startsWith('image/')) return 'image';
    if (type.startsWith('video/')) return 'video';
    if (type === 'application/pdf') return 'pdf';
    if (type.includes('word') || type.includes('document')) return 'word';
    if (type.includes('excel') || type.includes('spreadsheet')) return 'excel';
    return 'default';
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return 'Unknown size';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const fileType = getFileType(fileData.type);
  const FileIcon = FILE_ICONS[fileType];
  const fileColor = FILE_COLORS[fileType];

  // If it's an image, show preview with click to view full size
  if (fileType === 'image') {
    return (
      <div className="max-w-xs sm:max-w-sm">
        <div className="relative group">
          <img
            src={fileData.url}
            alt={fileData.name}
            className="rounded-lg max-h-80 w-full object-cover cursor-pointer hover:opacity-95 transition shadow-md"
            onClick={() => window.open(fileData.url, '_blank')}
            loading="lazy"
          />
          {/* Overlay on hover */}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-all rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100">
            <div className="bg-white/90 backdrop-blur-sm px-4 py-2 rounded-full shadow-lg">
              <p className="text-xs font-semibold text-gray-800">Click to view full size</p>
            </div>
          </div>
        </div>
        <p className="text-xs text-gray-500 mt-2 truncate px-1">{fileData.name}</p>
        <div className="flex items-center gap-2 mt-1 px-1">
          <span className="text-[10px] text-gray-400">{formatFileSize(fileData.size)}</span>
          <a
            href={fileData.url}
            download={fileData.name}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[10px] text-blue-500 hover:text-blue-700 font-medium flex items-center gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            <FaDownload className="text-[9px]" />
            Download
          </a>
        </div>
      </div>
    );
  }

  // If it's a video, show video player
  if (fileType === 'video') {
    return (
      <div className="max-w-xs sm:max-w-sm">
        <video
          src={fileData.url}
          controls
          className="rounded-lg max-h-80 w-full shadow-md bg-black"
          preload="metadata"
        >
          Your browser does not support the video tag.
        </video>
        <p className="text-xs text-gray-500 mt-2 truncate px-1">{fileData.name}</p>
        <div className="flex items-center gap-2 mt-1 px-1">
          <span className="text-[10px] text-gray-400">{formatFileSize(fileData.size)}</span>
          <a
            href={fileData.url}
            download={fileData.name}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[10px] text-blue-500 hover:text-blue-700 font-medium flex items-center gap-1"
          >
            <FaDownload className="text-[9px]" />
            Download
          </a>
        </div>
      </div>
    );
  }

  // For other files (PDF, Word, Excel), show download card
  return (
    <div className={`flex items-center gap-3 p-3 rounded-lg border-2 ${fileColor} max-w-xs sm:max-w-sm shadow-sm hover:shadow-md transition-all`}>
      <div className="flex-shrink-0 bg-white/50 p-2.5 rounded-lg">
        <FileIcon className="text-2xl" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold truncate">{fileData.name}</p>
        <p className="text-xs opacity-70 mt-0.5">{formatFileSize(fileData.size)}</p>
        <div className="flex items-center gap-2 mt-1.5">
          <span className="text-[10px] opacity-60 font-medium uppercase tracking-wider">
            {fileType === 'pdf' ? 'PDF' : fileType === 'word' ? 'Word' : fileType === 'excel' ? 'Excel' : 'File'}
          </span>
        </div>
      </div>
      <a
        href={fileData.url}
        download={fileData.name}
        target="_blank"
        rel="noopener noreferrer"
        className="flex-shrink-0 p-2.5 hover:bg-white/70 rounded-lg transition-all group"
        title="Download file"
      >
        <FaDownload className="text-lg group-hover:scale-110 transition-transform" />
      </a>
    </div>
  );
}

export default FileMessage;
