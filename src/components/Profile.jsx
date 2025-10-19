import React, { useState, useEffect } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { signOut, updateProfile as updateFirebaseProfile, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from "firebase/auth";
import { auth, db } from "../firebase";
import { updateUserProfile, updateOnlineStatus } from "../features/usersSlice";
import { doc, updateDoc } from "firebase/firestore";
import { toast } from 'react-hot-toast';
import { IoClose, IoCheckmark } from "react-icons/io5";
import { MdEdit, MdAdminPanelSettings } from "react-icons/md";
import { FaKey, FaEye, FaEyeSlash, FaSignOutAlt } from "react-icons/fa";

function Profile({ click, currentUser, hasAdminRights, onOpenAdminPanel }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [isEditingName, setIsEditingName] = useState(false);
  const [newName, setNewName] = useState(currentUser?.displayName || "");
  const [showOnlineStatus, setShowOnlineStatus] = useState(false);
  const [userStatus, setUserStatus] = useState(currentUser?.status || "");
  
  // Password change states
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Initialize state from currentUser
  useEffect(() => {
    if (currentUser) {
      setShowOnlineStatus(currentUser.showOnlineStatus !== false);
      setNewName(currentUser.displayName || "");
      setUserStatus(currentUser.status || "");
    }
  }, [currentUser]);

  const handleLogout = async () => {
    try {
      if (currentUser?.uid) {
        await dispatch(updateOnlineStatus({ 
          uid: currentUser.uid, 
          online: false,
          showOnlineStatus: false
        }));
      }
      await signOut(auth);
      toast.success('Logged out successfully');
      navigate("/login");
    } catch (error) {
      toast.error('Failed to logout');
      console.error(error);
    }
  };

  const handleUpdateName = async () => {
    if (!newName.trim()) {
      toast.error('Name cannot be empty');
      return;
    }
    
    if (newName === currentUser?.displayName) {
      setIsEditingName(false);
      return;
    }

    try {
      console.log("Starting name update process");
      console.log("Current user from props:", currentUser);
      console.log("Auth current user:", auth.currentUser);
      console.log("New name:", newName);
      
      // Validate inputs
      if (!auth.currentUser) {
        const errorMsg = "No authenticated user found";
        console.error(errorMsg);
        toast.error('Authentication error: Please log in again');
        return;
      }
      
      if (!currentUser || !currentUser.uid) {
        const errorMsg = "User data is incomplete";
        console.error(errorMsg, { currentUser });
        toast.error('User data error: Missing user information');
        return;
      }
      
      // Ensure the UID matches between auth and currentUser
      if (auth.currentUser.uid !== currentUser.uid) {
        const errorMsg = "User ID mismatch between auth and current user";
        console.error(errorMsg, { 
          authUid: auth.currentUser.uid, 
          currentUserUid: currentUser.uid 
        });
        toast.error('Authentication error: User ID mismatch');
        return;
      }
      
      // Update Firebase Authentication profile
      console.log("Updating Firebase Auth profile for user:", auth.currentUser.uid);
      // Create a new object instead of trying to modify the existing one
      const updatedProfile = {
        displayName: newName,
        photoURL: auth.currentUser.photoURL
      };
      await updateFirebaseProfile(auth.currentUser, updatedProfile);
      console.log("Firebase Auth profile updated successfully");

      // Update Firestore user document
      console.log("Updating Firestore user document for UID:", currentUser.uid);
      const result = await dispatch(updateUserProfile({
        uid: currentUser.uid,
        displayName: newName
      })).unwrap();
      
      console.log("Firestore user document updated:", result);
      toast.success('Name updated successfully');
      setIsEditingName(false);
    } catch (error) {
      console.error("Name update error:", error);
      console.error("Error name:", error.name);
      console.error("Error message:", error.message);
      console.error("Error code:", error.code);
      console.error("Stack trace:", error.stack);
      
      // Handle the enhanced error object
      let errorMessage = 'Failed to update name';
      let errorSuggestion = '';
      
      if (typeof error === 'object' && error !== null) {
        if (error.message) {
          errorMessage = error.message;
        }
        if (error.code) {
          errorMessage += ' (Code: ' + error.code + ')';
        }
        if (error.suggestion) {
          errorSuggestion = error.suggestion;
        }
      } else if (error.message) {
        errorMessage += ': ' + error.message;
      }
      
      toast.error(errorMessage);
      if (errorSuggestion) {
        toast(errorSuggestion, {
          duration: 6000,
          icon: 'ℹ️'
        });
      }
      
      console.error("Current user:", auth.currentUser);
      console.error("New name:", newName);
    }
  };

  const handleToggleOnlineStatus = async () => {
    const newStatus = !showOnlineStatus;
    setShowOnlineStatus(newStatus);

    try {
      await dispatch(updateOnlineStatus({
        uid: currentUser.uid,
        online: currentUser.online,
        showOnlineStatus: newStatus
      })).unwrap();

      toast.success(newStatus ? 'Online status visible' : 'Online status hidden');
    } catch (error) {
      toast.error('Failed to update status visibility');
      setShowOnlineStatus(!newStatus);
    }
  };

  const handleStatusUpdate = async () => {
    if (!currentUser?.uid || !userStatus.trim()) return;
    
    try {
      const userRef = doc(db, "users", currentUser.uid);
      await updateDoc(userRef, {
        status: userStatus.trim()
      });
      toast.success('Status updated successfully!');
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error('Failed to update status');
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error('Please fill all password fields');
      return;
    }

    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }

    if (currentPassword === newPassword) {
      toast.error('New password must be different from current password');
      return;
    }

    try {
      const credential = EmailAuthProvider.credential(
        currentUser.email,
        currentPassword
      );
      await reauthenticateWithCredential(auth.currentUser, credential);
      await updatePassword(auth.currentUser, newPassword);

      toast.success('Password changed successfully!');
      setIsChangingPassword(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      console.error('Password change error:', error);
      if (error.code === 'auth/wrong-password') {
        toast.error('Current password is incorrect');
      } else {
        toast.error('Failed to change password');
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => click.setIsClicked(false)}>
      <div className="bg-gradient-to-br from-white via-purple-50/30 to-blue-50/30 rounded-2xl shadow-2xl w-full max-w-md max-h-[80vh] overflow-hidden flex flex-col border border-purple-200/50" onClick={(e) => e.stopPropagation()}>
        {/* Header - ULTRA COMPACT */}
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-4 py-2.5 flex items-center justify-between flex-shrink-0">
          <h2 className="text-sm font-bold">Profile Settings</h2>
          <button 
            onClick={() => click.setIsClicked(false)}
            className="hover:bg-white/20 p-1 rounded-full transition-all"
          >
            <IoClose className="text-lg" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto custom-scroll p-4">
          <div className="space-y-2.5">
            {/* Profile Picture - COMPACT */}
            <div className="flex items-center gap-3 pb-2.5 border-b border-purple-100">
              <div className="relative">
                <img
                  src={currentUser?.photoURL}
                  alt="Profile"
                  className="w-14 h-14 rounded-full border-2 border-purple-300 shadow-md"
                />
                {/* Online status - Green if online, Yellow if offline */}
                <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${
                  currentUser?.online ? 'bg-green-400' : 'bg-yellow-400'
                }`}></div>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-sm text-gray-900 truncate">{currentUser?.displayName}</h3>
                <p className="text-[11px] text-gray-500 truncate">{currentUser?.email}</p>
              </div>
            </div>

            {/* Username Edit - COMPACT INLINE */}
            <div className="flex items-center gap-1.5">
              {isEditingName ? (
                <>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="flex-1 px-2 py-1 text-xs border border-purple-300 rounded-md focus:ring-1 focus:ring-purple-500 outline-none"
                    autoFocus
                  />
                  <button onClick={handleUpdateName} className="bg-purple-600 hover:bg-purple-700 p-1 rounded-md text-white">
                    <IoCheckmark className="text-sm" />
                  </button>
                  <button onClick={() => { setIsEditingName(false); setNewName(currentUser?.displayName); }} className="bg-gray-300 hover:bg-gray-400 p-1 rounded-md">
                    <IoClose className="text-sm" />
                  </button>
                </>
              ) : (
                <>
                  <div className="flex-1 px-2 py-1 bg-purple-50 rounded-md text-xs font-medium text-gray-800 truncate">
                    {currentUser?.displayName}
                  </div>
                  <button onClick={() => setIsEditingName(true)} className="bg-purple-600 hover:bg-purple-700 p-1 rounded-md text-white" title="Edit name">
                    <MdEdit className="text-sm" />
                  </button>
                </>
              )}
            </div>

            {/* Status - COMPACT */}
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={userStatus}
                onChange={(e) => setUserStatus(e.target.value)}
                placeholder="Set status..."
                className="flex-1 px-2 py-1 text-xs border border-purple-200 rounded-md focus:ring-1 focus:ring-purple-500 outline-none"
              />
              <button onClick={handleStatusUpdate} className="bg-purple-600 hover:bg-purple-700 px-2.5 py-1 rounded-md text-white text-[11px] font-semibold whitespace-nowrap">
                Update
              </button>
            </div>

            {/* Online Status Toggle - COMPACT */}
            <div className="flex items-center justify-between px-2 py-1.5 bg-purple-50/50 rounded-md">
              <div className="flex-1">
                <p className="text-[11px] font-semibold text-gray-800">Show Online Status</p>
                <p className="text-[9px] text-gray-500">Visible to others</p>
              </div>
              <button
                onClick={handleToggleOnlineStatus}
                className={`relative inline-flex h-4 w-8 items-center rounded-full transition-all ${
                  showOnlineStatus ? 'bg-purple-600' : 'bg-gray-300'
                }`}
              >
                <span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                  showOnlineStatus ? 'translate-x-4' : 'translate-x-0.5'
                }`}/>
              </button>
            </div>

            {/* Admin Panel Button - COMPACT & PROMINENT */}
            {hasAdminRights && (
              <button
                onClick={() => {
                  click.setIsClicked(false);
                  onOpenAdminPanel();
                }}
                className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold py-2 rounded-md transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 text-xs"
              >
                <MdAdminPanelSettings className="text-sm" />
                Admin Dashboard
              </button>
            )}

            {/* Change Password - ULTRA COMPACT */}
            {!isChangingPassword ? (
              <button
                onClick={() => setIsChangingPassword(true)}
                className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-1.5 rounded-md text-[11px] flex items-center justify-center gap-1.5"
              >
                <FaKey className="text-[10px]" />
                Change Password
              </button>
            ) : (
              <div className="space-y-1.5 p-2 bg-gray-50 rounded-md border border-gray-200">
                <div className="relative">
                  <input
                    type={showCurrentPassword ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Current password"
                    className="w-full px-2 py-1 pr-7 text-[11px] border border-gray-200 rounded-md focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500"
                  >
                    {showCurrentPassword ? <FaEyeSlash className="text-[10px]" /> : <FaEye className="text-[10px]" />}
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password (min 6)"
                    className="w-full px-2 py-1 pr-7 text-[11px] border border-gray-200 rounded-md focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500"
                  >
                    {showNewPassword ? <FaEyeSlash className="text-[10px]" /> : <FaEye className="text-[10px]" />}
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm password"
                    className="w-full px-2 py-1 pr-7 text-[11px] border border-gray-200 rounded-md focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500"
                  >
                    {showConfirmPassword ? <FaEyeSlash className="text-[10px]" /> : <FaEye className="text-[10px]" />}
                  </button>
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={handleChangePassword}
                    className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-semibold py-1 rounded-md text-[11px]"
                  >
                    Update
                  </button>
                  <button
                    onClick={() => {
                      setIsChangingPassword(false);
                      setCurrentPassword('');
                      setNewPassword('');
                      setConfirmPassword('');
                    }}
                    className="px-2.5 bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold rounded-md text-[11px]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Logout Button - COMPACT */}
            <button
              onClick={handleLogout}
              className="w-full bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-bold py-2 rounded-md transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-1.5 text-xs"
            >
              <FaSignOutAlt className="text-sm" />
              Logout
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default React.memo(Profile);
