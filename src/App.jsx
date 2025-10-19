import React, { useEffect } from 'react'
import { useSelector, useDispatch } from "react-redux";
import { Toaster } from 'react-hot-toast';

import { fetchUsers } from './features/usersSlice';
import { fetchUserChats } from './features/chatsSlice';
import { setCurrentUser } from './features/usersSlice';
import CryptoJS from 'crypto-js';

import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "./firebase";
import { collection, onSnapshot, query, where, doc as firestoreDoc, getDocs, updateDoc, serverTimestamp, setDoc, addDoc } from "firebase/firestore";

import Navigation from "./routes/Navigation";
import './App.css'

function App() {
  const dispatch = useDispatch();
  const { currentUser } = useSelector((state) => state.users);
  
  // Initial fetch of users and chats
  useEffect(() => {
    dispatch(fetchUsers());
    if (currentUser?.uid) {
      dispatch(fetchUserChats(currentUser.uid));
    }
  }, [dispatch, currentUser?.uid]);

  // Set up real-time listener for admin chats
  useEffect(() => {
    if (!currentUser?.uid) return;

    const adminChatId = `admin_chat_${currentUser.uid}`;
    
    // Listen to the admin chat document
    const unsubscribe = onSnapshot(
      firestoreDoc(db, "chats", adminChatId),
      (docSnapshot) => {
        if (docSnapshot.exists()) {
          console.log("🔔 Admin chat updated, refreshing chats...");
          // Refresh all chats when admin chat changes
          dispatch(fetchUserChats(currentUser.uid));
        }
      },
      (error) => {
        // Silently handle - chat might not exist yet
        console.log("Admin chat not found (this is normal if no admin messages)");
      }
    );

    return () => unsubscribe();
  }, [currentUser?.uid, dispatch]);

  // Listen to auth state changes and merge with Firestore data
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // Fetch user's full data from Firestore to include roles
        try {
          const userDoc = await getDocs(
            query(collection(db, "users"), where("uid", "==", firebaseUser.uid))
          );
          
          if (!userDoc.empty) {
            const userData = userDoc.docs[0].data();
            const userDocRef = firestoreDoc(db, "users", firebaseUser.uid);
            
            // Check if this is first login
            const isFirstLogin = !userData.lastLoginAt;
            
            // Update online status and last login
            await updateDoc(userDocRef, {
              online: true,
              lastLoginAt: serverTimestamp(),
              lastSeen: serverTimestamp()
            });
            
            // Send welcome message for new users on first login
            if (isFirstLogin) {
              await sendWelcomeMessage(firebaseUser.uid, userData.displayName || "User");
            }
            
            // Set up offline detection
            window.addEventListener('beforeunload', async () => {
              await updateDoc(userDocRef, {
                online: false,
                lastSeen: serverTimestamp()
              });
            });
            
            // Merge Firebase Auth user with Firestore data
            const mergedUser = {
              ...firebaseUser,
              ...userData,
              photoURL: userData.photoURL || firebaseUser.photoURL,
              displayName: userData.displayName || firebaseUser.displayName
            };
            dispatch(setCurrentUser(mergedUser));
          } else {
            dispatch(setCurrentUser(firebaseUser));
          }
        } catch (error) {
          console.error("Error fetching user data:", error);
          dispatch(setCurrentUser(firebaseUser));
        }
      } else {
        dispatch(setCurrentUser(null));
      }
    });
    return () => unsubscribe();
  }, [dispatch]);

  // Function to send welcome message to new users
  const sendWelcomeMessage = async (userId, userName) => {
    try {
      const chatId = `admin_chat_${userId}`;
      
      const welcomeMessage = `🎉 Welcome to VartaApp, ${userName}!

We're thrilled to have you join our community! 💬

✨ Here's what you can do with VartaApp:

📱 Connect Instantly
   • Start conversations with anyone in your network
   • Send messages and photos effortlessly
   • See when your friends are online

🔒 Your Privacy Matters
   • Your chats are secure and private
   • Control your online status visibility
   • Manage your profile settings anytime

💡 Quick Tips to Get Started:
   1. Update your profile picture and status
   2. Search for friends and start chatting
   3. Customize your preferences in Settings

🔗 Share the Experience
Love VartaApp? Share this with others and help our community grow!

🎯 Need Help?
For any questions or assistance, please connect with our developer, Satendra Goswami:
🔗 Instagram: https://www.instagram.com/satendragoswamii

We're always eager to help!

💙 Thank you for choosing VartaApp. Let's stay connected!

Best regards,
The VartaApp Team`;
      
      // Create welcome chat
      await setDoc(firestoreDoc(db, "chats", chatId), {
        type: "admin_welcome",
        members: ["admin", userId],
        createdAt: new Date(),
        lastMessage: "Welcome to VartaApp!",
        updatedAt: new Date()
      }, { merge: true });

      // Add welcome message
      await addDoc(collection(db, "chats", chatId, "messages"), {
        senderId: "admin",
        senderName: "🎊 VartaApp Welcome Team",
        message: welcomeMessage,
        createdAt: new Date(),
        readBy: ["admin"],
        delivered: true,
        isWelcome: true
      });
      
      console.log("✅ Welcome message sent successfully to", userName);
    } catch (error) {
      console.error("Error sending welcome message:", error);
    }
  };

  // Real-time listener for current user's role updates
  useEffect(() => {
    if (!currentUser?.uid) return;

    // Listen to the current user's document for role changes
    const userDocRef = firestoreDoc(db, "users", currentUser.uid);
    const unsubscribe = onSnapshot(
      userDocRef,
      (docSnapshot) => {
        if (docSnapshot.exists()) {
          const userData = docSnapshot.data();
          console.log("🔄 User data updated, refreshing permissions...");
          
          // Merge updated Firestore data with current user
          const updatedUser = {
            ...currentUser,
            ...userData,
            photoURL: userData.photoURL || currentUser.photoURL,
            displayName: userData.displayName || currentUser.displayName
          };
          dispatch(setCurrentUser(updatedUser));
          
          // Also refresh chats to show admin notifications
          dispatch(fetchUserChats(currentUser.uid));
        }
      },
      (error) => {
        console.error("Error listening to user updates:", error);
      }
    );

    return () => unsubscribe();
  }, [currentUser?.uid, dispatch]);

  return (
    <>
      <Toaster 
        position="top-center"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#363636',
            color: '#fff',
          },
          success: {
            iconTheme: {
              primary: '#25D366',
              secondary: '#fff',
            },
          },
        }}
      />
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
        <Navigation />
      </div>
    </>
  );
}

export default App;
