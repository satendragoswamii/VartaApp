import React, { useState } from 'react';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage } from '../firebase';
import { FaFileUpload, FaImage, FaFilePdf, FaFileWord, FaFileVideo } from 'react-icons/fa';
import { toast } from 'react-hot-toast';

const ALLOWED_TYPES = {
  'image/jpeg': { icon: FaImage, color: 'text-blue-500', label: 'JPEG Image' },
  'image/png': { icon: FaImage, color: 'text-blue-500', label: 'PNG Image' },
  'image/gif': { icon: FaImage, color: 'text-blue-500', label: 'GIF Image' },
  'image/webp': { icon: FaImage, color: 'text-blue-500', label: 'WebP Image' },
  'video/mp4': { icon: FaFileVideo, color: 'text-purple-500', label: 'MP4 Video' },
  'video/quicktime': { icon: FaFileVideo, color: 'text-purple-500', label: 'MOV Video' },
  'video/webm': { icon: FaFileVideo, color: 'text-purple-500', label: 'WebM Video' },
  'application/pdf': { icon: FaFilePdf, color: 'text-red-500', label: 'PDF Document' },
  'application/msword': { icon: FaFileWord, color: 'text-blue-600', label: 'Word Document' },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { icon: FaFileWord, color: 'text-blue-600', label: 'Word Document' },
  'application/vnd.ms-excel': { icon: FaFileWord, color: 'text-green-600', label: 'Excel Spreadsheet' },
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': { icon: FaFileWord, color: 'text-green-600', label: 'Excel Spreadsheet' },
};

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

function FileUploader({ onFileUploaded, currentUser, disabled = false }) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [fileName, setFileName] = useState('');

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    if (!ALLOWED_TYPES[file.type]) {
      toast.error('❌ File type not supported!\n\nAllowed types:\n• Images (JPEG, PNG, GIF, WebP)\n• Videos (MP4, MOV, WebM)\n• Documents (PDF, Word, Excel)', {
        duration: 4000,
      });
      e.target.value = ''; // Reset input
      return;
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
      toast.error(`❌ File too large: ${sizeMB}MB\n\nMaximum allowed size: 10MB`, {
        duration: 4000,
      });
      e.target.value = ''; // Reset input
      return;
    }

    uploadFile(file);
    e.target.value = ''; // Reset input for next upload
  };

  const uploadFile = async (file) => {
    setUploading(true);
    setProgress(0);
    setFileName(file.name);

    try {
      // Create unique file path with timestamp
      const timestamp = Date.now();
      const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const fileName = `${timestamp}_${sanitizedName}`;
      const storageRef = ref(storage, `chat-files/${currentUser.uid}/${fileName}`);

      // Upload file with progress tracking
      const uploadTask = uploadBytesResumable(storageRef, file);

      uploadTask.on(
        'state_changed',
        (snapshot) => {
          // Track upload progress
          const progressPercent = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setProgress(Math.round(progressPercent));
        },
        (error) => {
          // Handle upload errors
          console.error('Upload error:', error);
          
          let errorMessage = 'Failed to upload file';
          if (error.code === 'storage/unauthorized') {
            errorMessage = 'You do not have permission to upload files';
          } else if (error.code === 'storage/canceled') {
            errorMessage = 'Upload was cancelled';
          } else if (error.code === 'storage/quota-exceeded') {
            errorMessage = 'Storage quota exceeded';
          }
          
          toast.error(`❌ ${errorMessage}`);
          setUploading(false);
          setProgress(0);
          setFileName('');
        },
        async () => {
          // Upload completed successfully
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          
          // Return file metadata to parent component
          onFileUploaded({
            url: downloadURL,
            name: file.name,
            type: file.type,
            size: file.size,
            uploadedBy: currentUser.uid,
            uploadedAt: new Date(),
            storagePath: `chat-files/${currentUser.uid}/${fileName}`
          });

          toast.success('✅ File uploaded successfully!', {
            icon: '📎',
            duration: 2000,
          });
          
          setUploading(false);
          setProgress(0);
          setFileName('');
        }
      );
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('❌ Failed to upload file');
      setUploading(false);
      setProgress(0);
      setFileName('');
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className="relative">
      <input
        type="file"
        id="file-upload"
        className="hidden"
        onChange={handleFileSelect}
        accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx"
        disabled={uploading || disabled}
      />
      
      <label
        htmlFor="file-upload"
        className={`cursor-pointer text-gray-500 hover:text-gray-700 p-2 hover:bg-gray-200 rounded-full transition ${
          (uploading || disabled) ? 'opacity-50 cursor-not-allowed' : ''
        }`}
        title="Upload file"
      >
        <FaFileUpload className="text-2xl" />
      </label>

      {uploading && (
        <div className="absolute bottom-14 left-0 bg-white shadow-2xl rounded-xl p-4 min-w-[280px] border-2 border-purple-200 z-50 animate-slideUp">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex-shrink-0 bg-purple-100 p-2 rounded-lg">
              <FaFileUpload className="text-purple-600 text-lg animate-pulse" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-gray-800 truncate">{fileName}</p>
              <p className="text-[10px] text-gray-500">Uploading... {progress}%</p>
            </div>
          </div>
          
          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
            <div
              className="bg-gradient-to-r from-purple-500 to-blue-500 h-2 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          
          {progress > 0 && (
            <p className="text-[10px] text-gray-400 mt-2 text-center">
              {progress < 100 ? 'Please wait...' : 'Processing...'}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default FileUploader;
