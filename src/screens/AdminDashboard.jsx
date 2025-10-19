import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { collection, getDocs, doc, updateDoc, deleteDoc, setDoc, addDoc, query, orderBy, onSnapshot } from "firebase/firestore";
import { db, auth } from "../firebase";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { FaUsers, FaEdit, FaTrash, FaKey, FaSignOutAlt, FaEnvelope, FaUser, FaLock, FaPlus, FaBroadcastTower, FaComments, FaPaperPlane, FaEye, FaFileUpload, FaDownload, FaSearch, FaTimes, FaUserShield, FaCrown, FaCheck, FaBell, FaChartLine, FaArrowLeft, FaUserCircle, FaChevronDown } from "react-icons/fa";
import { BsChatDots } from "react-icons/bs";
import CryptoJS from "crypto-js";

function AdminDashboard({ isPopup = false, onClose = null }) {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({ displayName: "", email: "" });
  const [changingPassword, setChangingPassword] = useState(false);
  const [newAdminPassword, setNewAdminPassword] = useState("");
  
  // New features state
  const [creatingUser, setCreatingUser] = useState(false);
  const [newUserForm, setNewUserForm] = useState({ displayName: "", email: "", password: "" });
  const [broadcasting, setBroadcasting] = useState(false);
  const [broadcastForm, setBroadcastForm] = useState({ message: "", targetUser: "all" });
  const [chattingWith, setChattingWith] = useState(null);
  const [chatMessage, setChatMessage] = useState("");
  
  // New advanced features
  const [viewingPassword, setViewingPassword] = useState(null);
  const [settingPassword, setSettingPassword] = useState(null);
  const [newPasswordForm, setNewPasswordForm] = useState({ password: "", confirmPassword: "" });
  const [viewingChats, setViewingChats] = useState(false);
  const [allChats, setAllChats] = useState([]);
  const [selectedChatMessages, setSelectedChatMessages] = useState([]);
  const [selectedUserForChats, setSelectedUserForChats] = useState(null); // NEW: Selected user to view their chats
  const [selectedConversation, setSelectedConversation] = useState(null); // NEW: Selected conversation to read messages
  const [uploadingCSV, setUploadingCSV] = useState(false);
  const [csvProgress, setCsvProgress] = useState({ current: 0, total: 0 });
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all"); // all, online, offline
  
  // RBAC Features
  const [managingRoles, setManagingRoles] = useState(null);
  const [roleForm, setRoleForm] = useState({
    canCreateUsers: false,
    canEditUsers: false,
    canDeleteUsers: false,
    canViewChats: false,
    canBroadcast: false,
    canManageRoles: false,
    isSubAdmin: false
  });
  const [currentAdminRole, setCurrentAdminRole] = useState("super_admin"); // Track current user's role
  const [showAccountDropdown, setShowAccountDropdown] = useState(false);
  const [currentAdminInfo, setCurrentAdminInfo] = useState({ email: "", displayName: "" });

  // Check admin authentication
  useEffect(() => {
    const isAdmin = localStorage.getItem("adminAuth");
    const adminEmail = localStorage.getItem("adminEmail");
    
    console.log("🔐 Admin Auth Check:");
    console.log("  - isAdmin:", isAdmin);
    console.log("  - adminEmail:", adminEmail);
    
    // Allow access if either admin login OR user has admin rights
    if (!isAdmin && !adminEmail) {
      // Check if current user from Redux has admin rights
      const checkUserAdminRights = async () => {
        try {
          const usersSnapshot = await getDocs(collection(db, "users"));
          const currentUserDoc = usersSnapshot.docs.find(d => d.data().uid === auth.currentUser?.uid);
          
          if (currentUserDoc?.data()?.roles) {
            const roles = currentUserDoc.data().roles;
            const hasAnyAdminRight = roles.isSubAdmin || roles.canCreateUsers || 
                                    roles.canEditUsers || roles.canDeleteUsers || 
                                    roles.canViewChats || roles.canBroadcast || 
                                    roles.canManageRoles;
            
            if (hasAnyAdminRight) {
              // Set admin auth to allow access
              localStorage.setItem("adminAuth", "true");
              localStorage.setItem("adminEmail", currentUserDoc.data().email);
              setCurrentAdminRole("sub_admin");
              console.log("✅ User has admin rights - set as sub_admin");
              return;
            }
          }
        } catch (error) {
          console.error("Error checking user rights:", error);
        }
        
        // No admin rights found, redirect to login
        console.log("⚠️ No admin rights found - redirecting to login");
        navigate("/login");
      };
      
      checkUserAdminRights();
      return;
    }
    
    // Check if user has admin/sub-admin role
    const checkAdminRole = async () => {
      if (adminEmail) {
        console.log("🔍 Checking admin role for:", adminEmail);
        const usersSnapshot = await getDocs(collection(db, "users"));
        const currentUser = usersSnapshot.docs.find(d => d.data().email === adminEmail);
        
        const isActualSuperAdmin = adminEmail.toLowerCase() === "satendragoshwamii@gmail.com";
        console.log("👑 Is Super Admin?", isActualSuperAdmin);
        
        if (currentUser && currentUser.data().roles) {
          // IMPORTANT: User is only "super_admin" if they are the actual super admin email
          // Otherwise, they are "sub_admin" with specific permissions
          setCurrentAdminRole(isActualSuperAdmin ? "super_admin" : "sub_admin");
          setCurrentAdminInfo({
            email: currentUser.data().email,
            displayName: currentUser.data().displayName || "Admin",
            photoURL: currentUser.data().photoURL
          });
          console.log("✅ Set role to:", isActualSuperAdmin ? "super_admin" : "sub_admin");
          console.log("👤 Admin info:", currentUser.data().email, currentUser.data().displayName);
        } else {
          // Super admin without user account (default super admin)
          setCurrentAdminRole(isActualSuperAdmin ? "super_admin" : "sub_admin");
          setCurrentAdminInfo({
            email: adminEmail,
            displayName: isActualSuperAdmin ? "Super Admin" : "Admin",
            photoURL: `https://www.gravatar.com/avatar/${CryptoJS.MD5(adminEmail.toLowerCase()).toString()}?d=mp&s=200`
          });
          console.log("✅ No user doc found - Set role to:", isActualSuperAdmin ? "super_admin" : "sub_admin");
          console.log("👤 Admin info (no doc):", adminEmail);
        }
      }
    };
    
    checkAdminRole();
  }, [navigate]);

  // Fetch all users
  useEffect(() => {
    fetchUsers();
    fetchAllChats();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const querySnapshot = await getDocs(collection(db, "users"));
      const usersData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      console.log("✅ Fetched users from Firestore:", usersData.length, "users");
      console.log("📋 User data sample:", usersData.slice(0, 3));
      setUsers(usersData);
    } catch (error) {
      console.error("❌ Error fetching users:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAllChats = async () => {
    try {
      const chatsSnapshot = await getDocs(collection(db, "chats"));
      const chatsData = [];
      
      for (const chatDoc of chatsSnapshot.docs) {
        const messagesSnapshot = await getDocs(
          query(
            collection(db, "chats", chatDoc.id, "messages"),
            orderBy("createdAt", "desc")
          )
        );
        
        const messages = messagesSnapshot.docs.map(msg => ({
          id: msg.id,
          ...msg.data()
        }));
        
        if (messages.length > 0) {
          chatsData.push({
            chatId: chatDoc.id,
            chatData: chatDoc.data(),
            messages: messages
          });
        }
      }
      
      setAllChats(chatsData);
    } catch (error) {
      console.error("Error fetching chats:", error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("adminAuth");
    localStorage.removeItem("adminEmail");
    if (isPopup && onClose) {
      onClose();
    } else {
      navigate("/login");
    }
  };

  const handleEditUser = (user) => {
    if (!hasPermission('canEditUsers')) {
      alert('❌ Access Denied: You do not have permission to edit users.');
      return;
    }
    setEditingUser(user);
    setEditForm({
      displayName: user.displayName || "",
      email: user.email || ""
    });
  };

  const handleUpdateUser = async () => {
    if (!editingUser) return;

    if (!hasPermission('canEditUsers')) {
      alert('❌ Access Denied: You do not have permission to edit users.');
      setEditingUser(null);
      return;
    }

    try {
      const userRef = doc(db, "users", editingUser.uid);
      await updateDoc(userRef, {
        displayName: editForm.displayName,
        email: editForm.email
      });

      // Update local state
      setUsers(users.map(u => 
        u.uid === editingUser.uid 
          ? { ...u, displayName: editForm.displayName, email: editForm.email }
          : u
      ));

      setEditingUser(null);
      alert("User updated successfully!");
    } catch (error) {
      console.error("Error updating user:", error);
      alert("Failed to update user: " + error.message);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!hasPermission('canDeleteUsers')) {
      alert('❌ Access Denied: You do not have permission to delete users.');
      return;
    }
    
    if (!window.confirm("Are you sure you want to delete this user?")) return;

    try {
      await deleteDoc(doc(db, "users", userId));
      setUsers(users.filter(u => u.uid !== userId));
      alert("User deleted successfully!");
    } catch (error) {
      console.error("Error deleting user:", error);
      alert("Failed to delete user: " + error.message);
    }
  };

  const handleChangeAdminPassword = () => {
    if (!newAdminPassword || newAdminPassword.length < 8) {
      alert("Password must be at least 8 characters long");
      return;
    }

    // Update admin password in localStorage (simple approach)
    localStorage.setItem("adminPassword", newAdminPassword);
    alert("Admin password changed successfully! Please remember your new password.");
    setChangingPassword(false);
    setNewAdminPassword("");
  };

  // Create new user
  const handleCreateUser = async () => {
    if (!hasPermission('canCreateUsers')) {
      alert('❌ Access Denied: You do not have permission to create users.');
      setCreatingUser(false);
      return;
    }

    if (!newUserForm.displayName || !newUserForm.email || !newUserForm.password) {
      alert("Please fill all fields");
      return;
    }

    if (newUserForm.password.length < 6) {
      alert("Password must be at least 6 characters");
      return;
    }

    try {
      // Encrypt password for storage
      const encryptedPassword = CryptoJS.AES.encrypt(
        newUserForm.password,
        "vartaapp-secret-key-2025"
      ).toString();

      // Create user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        newUserForm.email,
        newUserForm.password
      );

      // Generate Gravatar
      const emailHash = CryptoJS.MD5(newUserForm.email.toLowerCase().trim()).toString();
      const gravatarUrl = `https://www.gravatar.com/avatar/${emailHash}?d=identicon&s=200`;

      // Add to Firestore
      await setDoc(doc(db, "users", userCredential.user.uid), {
        uid: userCredential.user.uid,
        displayName: newUserForm.displayName,
        email: newUserForm.email,
        password: encryptedPassword,
        photoURL: gravatarUrl,
        status: "",
        online: false,
        lastSeen: new Date(),
        showOnlineStatus: true,
        contacts: [],
        createdAt: new Date(),
        createdBy: localStorage.getItem('adminEmail') || 'admin', // Track who created this user
        // DO NOT set lastLoginAt so welcome message will be sent on first login
      });

      alert("User created successfully and synced with Firebase!");
      fetchUsers();
      setCreatingUser(false);
      setNewUserForm({ displayName: "", email: "", password: "" });
    } catch (error) {
      console.error("Error creating user:", error);
      alert("Failed to create user: " + error.message);
    }
  };

  // Broadcast message
  const handleBroadcastMessage = async () => {
    if (!hasPermission('canBroadcast')) {
      alert('❌ Access Denied: You do not have permission to broadcast messages.');
      setBroadcasting(false);
      return;
    }

    if (!broadcastForm.message.trim()) {
      alert("⚠️ Please enter a message");
      return;
    }

    try {
      const adminEmail = localStorage.getItem("adminEmail");

      if (broadcastForm.targetUser === "all") {
        // Send to all users
        const promises = users.map(async (user) => {
          const chatId = `admin_chat_${user.uid}`;
          
          // Create/update chat document with proper members
          await setDoc(doc(db, "chats", chatId), {
            type: "admin_broadcast",
            members: ["admin", user.uid],
            createdAt: new Date(),
            lastMessage: broadcastForm.message,
            updatedAt: new Date()
          }, { merge: true });

          // Add message
          await addDoc(collection(db, "chats", chatId, "messages"), {
            senderId: "admin",
            senderName: `Admin (${adminEmail})`,
            message: "[BROADCAST] " + broadcastForm.message,
            createdAt: new Date(),
            readBy: ["admin"],
            delivered: true,
            isBroadcast: true
          });
        });

        await Promise.all(promises);
        alert(`✅ Broadcast sent to ${users.length} users!`);
      } else {
        // Send to specific user
        const chatId = `admin_chat_${broadcastForm.targetUser}`;
        
        await setDoc(doc(db, "chats", chatId), {
          type: "admin_direct",
          members: ["admin", broadcastForm.targetUser],
          createdAt: new Date(),
          lastMessage: broadcastForm.message,
          updatedAt: new Date()
        }, { merge: true });

        await addDoc(collection(db, "chats", chatId, "messages"), {
          senderId: "admin",
          senderName: `Admin (${adminEmail})`,
          message: broadcastForm.message,
          createdAt: new Date(),
          readBy: ["admin"],
          delivered: true
        });

        const user = users.find(u => u.uid === broadcastForm.targetUser);
        alert(`✅ Message sent to ${user?.displayName || 'user'}!`);
      }

      setBroadcasting(false);
      setBroadcastForm({ message: "", targetUser: "all" });
    } catch (error) {
      console.error("Error broadcasting message:", error);
      alert("❌ Failed to send message: " + error.message);
    }
  };

  // Chat with user
  const handleChatWithUser = async (user) => {
    setChattingWith(user);
  };

  const handleSendChatMessage = async () => {
    if (!chatMessage.trim() || !chattingWith) return;

    try {
      const adminEmail = localStorage.getItem("adminEmail");
      const chatId = `admin_chat_${chattingWith.uid}`;
      
      // Check if chat exists, if not create it with REAL member UIDs
      await setDoc(doc(db, "chats", chatId), {
        type: "admin_direct",
        members: ["admin", chattingWith.uid], // admin as string identifier + user UID
        createdAt: new Date(),
        lastMessage: chatMessage,
        updatedAt: new Date()
      }, { merge: true });

      // Add message with admin email as sender name
      await addDoc(collection(db, "chats", chatId, "messages"), {
        senderId: "admin",
        senderName: `Admin (${adminEmail})`,
        message: chatMessage,
        createdAt: new Date(),
        readBy: ["admin"],
        delivered: true
      });

      alert("✅ Message sent to user!");
      setChatMessage("");
      setChattingWith(null);
      fetchAllChats(); // Refresh chats
    } catch (error) {
      console.error("Error sending chat message:", error);
      alert("❌ Failed to send message: " + error.message);
    }
  };

  // View user password (decrypt)
  const handleViewPassword = (user) => {
    if (!hasPermission('canEditUsers') && currentAdminRole !== 'super_admin') {
      alert('❌ Access Denied: You do not have permission to view passwords.');
      return;
    }

    if (user.password) {
      try {
        const decrypted = CryptoJS.AES.decrypt(
          user.password,
          "vartaapp-secret-key-2025"
        ).toString(CryptoJS.enc.Utf8);
        
        if (decrypted) {
          setViewingPassword({ user, password: decrypted });
        } else {
          alert("Password is encrypted but cannot be decrypted. User may need to reset password.");
        }
      } catch (error) {
        alert("Unable to decrypt password. User may need to reset password.");
      }
    } else {
      alert(`Password not stored for this user.

This user either:
1. Registered before password storage was implemented
2. Used Google Sign-In

You can set a new password for this user using the 'Set Password' button.`);
    }
  };

  // Set/Change password for any user
  const handleSetPassword = (user) => {
    if (!hasPermission('canEditUsers') && currentAdminRole !== 'super_admin') {
      alert('❌ Access Denied: You do not have permission to set passwords.');
      return;
    }

    setSettingPassword(user);
    setNewPasswordForm({ password: "", confirmPassword: "" });
  };

  const handleUpdateUserPassword = async () => {
    if (!settingPassword) return;

    if (!hasPermission('canEditUsers') && currentAdminRole !== 'super_admin') {
      alert('❌ Access Denied: You do not have permission to update passwords.');
      setSettingPassword(null);
      return;
    }

    if (!newPasswordForm.password || !newPasswordForm.confirmPassword) {
      alert("Please fill all fields");
      return;
    }

    if (newPasswordForm.password.length < 6) {
      alert("Password must be at least 6 characters");
      return;
    }

    if (newPasswordForm.password !== newPasswordForm.confirmPassword) {
      alert("Passwords do not match");
      return;
    }

    try {
      // Encrypt password
      const encryptedPassword = CryptoJS.AES.encrypt(
        newPasswordForm.password,
        "vartaapp-secret-key-2025"
      ).toString();

      // Update in Firestore
      const userRef = doc(db, "users", settingPassword.uid);
      await updateDoc(userRef, {
        password: encryptedPassword,
        passwordUpdatedAt: new Date(),
        passwordUpdatedBy: "admin"
      });

      // Note: We cannot update Firebase Auth password directly
      // User will need to use "Forgot Password" if they can't login
      
      alert(`✅ Password updated successfully!

Password has been stored in database.

Note: If user cannot login with new password, they should use 'Forgot Password' feature.

New Password: ${newPasswordForm.password}`);
      
      fetchUsers(); // Refresh user list
      setSettingPassword(null);
      setNewPasswordForm({ password: "", confirmPassword: "" });
    } catch (error) {
      console.error("Error updating password:", error);
      alert("❌ Failed to update password: " + error.message);
    }
  };

  // View chat between users
  const handleViewUserChats = (chatData) => {
    setSelectedChatMessages(chatData.messages);
  };

  // CSV Upload Handler
  const handleCSVUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const text = e.target.result;
        const lines = text.split('\n');
        const headers = lines[0].split(',').map(h => h.trim());
        
        // Validate headers
        if (!headers.includes('displayName') || !headers.includes('email') || !headers.includes('password')) {
          alert('CSV must have headers: displayName, email, password');
          return;
        }

        const users = [];
        for (let i = 1; i < lines.length; i++) {
          if (lines[i].trim()) {
            const values = lines[i].split(',').map(v => v.trim());
            const user = {
              displayName: values[headers.indexOf('displayName')],
              email: values[headers.indexOf('email')],
              password: values[headers.indexOf('password')]
            };
            if (user.email && user.password) {
              users.push(user);
            }
          }
        }

        if (users.length === 0) {
          alert('No valid users found in CSV');
          return;
        }

        // Check permission-based limit for CSV upload
        const MAX_CSV_USERS = currentAdminRole === 'super_admin' ? Infinity : 10;
        if (users.length > MAX_CSV_USERS) {
          alert(`❌ Permission Limit: You can only upload up to ${MAX_CSV_USERS} users at a time via CSV.

Current file contains: ${users.length} users
Allowed: ${MAX_CSV_USERS} users

Please split your CSV file or contact Super Admin for bulk uploads.`);
          return;
        }

        setUploadingCSV(true);
        setCsvProgress({ current: 0, total: users.length });

        // Create users one by one
        for (let i = 0; i < users.length; i++) {
          const user = users[i];
          try {
            // Encrypt password
            const encryptedPassword = CryptoJS.AES.encrypt(
              user.password,
              "vartaapp-secret-key-2025"
            ).toString();

            // Create in Firebase Auth
            const userCredential = await createUserWithEmailAndPassword(
              auth,
              user.email,
              user.password
            );

            // Generate Gravatar
            const emailHash = CryptoJS.MD5(user.email.toLowerCase().trim()).toString();
            const gravatarUrl = `https://www.gravatar.com/avatar/${emailHash}?d=identicon&s=200`;

            // Add to Firestore
            await setDoc(doc(db, "users", userCredential.user.uid), {
              uid: userCredential.user.uid,
              displayName: user.displayName,
              email: user.email,
              password: encryptedPassword,
              photoURL: gravatarUrl,
              status: "",
              online: false,
              lastSeen: new Date(),
              showOnlineStatus: true,
              contacts: [],
              createdAt: new Date(),
              createdBy: localStorage.getItem('adminEmail') || 'admin_csv', // Track who created via CSV
              // DO NOT set lastLoginAt so welcome message will be sent on first login
            });

            setCsvProgress({ current: i + 1, total: users.length });
          } catch (error) {
            console.error(`Error creating user ${user.email}:`, error);
          }
        }

        alert(`Successfully created ${users.length} users from CSV!`);
        fetchUsers();
        setUploadingCSV(false);
        event.target.value = ''; // Reset file input
      } catch (error) {
        console.error('Error processing CSV:', error);
        alert('Failed to process CSV: ' + error.message);
        setUploadingCSV(false);
      }
    };
    reader.readAsText(file);
  };

  // Download sample CSV
  const downloadSampleCSV = () => {
    const csv = 'displayName,email,password\nJohn Doe,john@example.com,password123\nJane Smith,jane@example.com,password456';
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample_users.csv';
    a.click();
  };

  // ========== RBAC FUNCTIONS ==========
  
  // Handle managing user roles
  const handleManageRoles = (user) => {
    if (!hasPermission('canManageRoles')) {
      alert('❌ Access Denied: You do not have permission to manage user roles.');
      return;
    }

    if (!canManageUserRole(user)) {
      alert("❌ Access Denied: You cannot manage this user's roles.\n\nReasons:\n- You cannot modify your own roles\n- Only Super Admin can manage other Sub-Admins");
      return;
    }

    setManagingRoles(user);
    setRoleForm({
      canCreateUsers: user.roles?.canCreateUsers || false,
      canEditUsers: user.roles?.canEditUsers || false,
      canDeleteUsers: user.roles?.canDeleteUsers || false,
      canViewChats: user.roles?.canViewChats || false,
      canBroadcast: user.roles?.canBroadcast || false,
      canManageRoles: user.roles?.canManageRoles || false,
      isSubAdmin: user.roles?.isSubAdmin || false
    });
  };

  // Send automatic notification when roles are assigned
  const sendRoleNotification = async (userId, userName, assignedRoles) => {
    try {
      const chatId = `admin_chat_${userId}`;
      
      // Build notification message
      const permissions = [];
      if (assignedRoles.isSubAdmin) permissions.push("👑 Sub-Admin Access");
      if (assignedRoles.canCreateUsers) permissions.push("✅ Create Users");
      if (assignedRoles.canEditUsers) permissions.push("✅ Edit Users");
      if (assignedRoles.canDeleteUsers) permissions.push("✅ Delete Users");
      if (assignedRoles.canViewChats) permissions.push("✅ View All Chats");
      if (assignedRoles.canBroadcast) permissions.push("✅ Broadcast Messages");
      if (assignedRoles.canManageRoles) permissions.push("✅ Manage User Roles");
      
      const notificationMessage = `🎉 Congratulations, ${userName}!

💼 You have been granted special administrative privileges by the Super Admin.

✅ Your New Permissions:
${permissions.map(p => `  ${p}`).join('\n')}

🚀 You can now access the Admin Dashboard and manage VartaApp according to your assigned rights.

🔑 How to access:
1. Logout from your current session
2. Login again and select "Admin Login"
3. Use your existing email and password
4. You'll see the Admin Dashboard with your permissions

💡 Use your new powers responsibly to help manage and grow our VartaApp community!

Best regards,
VartaApp Administration Team`;
      
      // Create notification chat with proper members
      await setDoc(doc(db, "chats", chatId), {
        type: "system_notification",
        members: ["admin", userId],
        createdAt: new Date(),
        lastMessage: "You've received new admin privileges!",
        updatedAt: new Date()
      }, { merge: true });

      // Add notification message
      await addDoc(collection(db, "chats", chatId, "messages"), {
        senderId: "admin",
        senderName: "📢 VartaApp System",
        message: notificationMessage,
        createdAt: new Date(),
        readBy: ["admin"],
        delivered: true,
        isNotification: true
      });
      
      console.log("✅ Role notification sent successfully to", userName);
    } catch (error) {
      console.error("Error sending role notification:", error);
    }
  };

  // Update user roles
  const handleUpdateRoles = async () => {
    if (!managingRoles) return;

    // Validate if current admin can manage this user
    if (!canManageUserRole(managingRoles)) {
      alert("❌ Access Denied: You cannot manage this user's roles.\n\nReasons:\n• You cannot modify your own roles\n• Only Super Admin can manage other Sub-Admins");
      return;
    }

    // Validate permission grants
    const validation = validatePermissionGrant(roleForm);
    if (!validation.valid) {
      alert(`❌ Access Denied: ${validation.message}`);
      return;
    }

    try {
      const userRef = doc(db, "users", managingRoles.uid);
      
      // Get current roles to check if this is granting NEW permissions
      const oldRoles = managingRoles.roles || {};
      const newRoles = roleForm;
      
      // Check if ANY new permission is being added (not removed)
      const hasNewPermissions = Object.keys(newRoles).some(key => 
        newRoles[key] === true && oldRoles[key] !== true
      );
      
      // Update user roles in Firestore
      await updateDoc(userRef, {
        roles: roleForm,
        updatedAt: new Date(),
        updatedBy: localStorage.getItem("adminEmail")
      });

      // ONLY send notification if NEW permissions were granted
      if (hasNewPermissions) {
        await sendRoleNotification(managingRoles.uid, managingRoles.displayName, roleForm);
      }

      // Update local state
      setUsers(users.map(u => 
        u.uid === managingRoles.uid 
          ? { ...u, roles: roleForm }
          : u
      ));

      setManagingRoles(null);
      if (hasNewPermissions) {
        alert("✅ User roles updated successfully! An automatic notification has been sent to the user.");
      } else {
        alert("✅ User roles updated successfully!");
      }
    } catch (error) {
      console.error("Error updating roles:", error);
      alert("❌ Failed to update roles: " + error.message);
    }
  };

  // Check if current admin has permission
  const hasPermission = (permission) => {
    if (currentAdminRole === "super_admin") return true;
    const currentUser = users.find(u => u.email === localStorage.getItem("adminEmail"));
    return currentUser?.roles?.[permission] || false;
  };

  // Prevent sub-admins from promoting themselves or granting permissions they don't have
  const canManageUserRole = (targetUser) => {
    // Super admin can manage anyone
    if (currentAdminRole === "super_admin") return true;
    
    // Sub-admin cannot manage themselves
    const currentUserEmail = localStorage.getItem("adminEmail");
    if (targetUser.email === currentUserEmail) return false;
    
    // Sub-admin cannot manage other sub-admins or super admins
    if (targetUser.roles?.isSubAdmin) return false;
    
    // Sub-admin can only manage regular users with canManageRoles permission
    return hasPermission('canManageRoles');
  };

  // Check if sub-admin is trying to grant permissions they don't have
  const validatePermissionGrant = (permissionsToGrant) => {
    if (currentAdminRole === "super_admin") return { valid: true };
    
    // Get current admin's permissions
    const currentUser = users.find(u => u.email === localStorage.getItem("adminEmail"));
    const adminPerms = currentUser?.roles || {};
    
    // Sub-admin cannot grant sub-admin status
    if (permissionsToGrant.isSubAdmin) {
      return { valid: false, message: "Only Super Admin can grant Sub-Admin status" };
    }
    
    // Check each permission being granted
    for (const [perm, value] of Object.entries(permissionsToGrant)) {
      if (value === true && !adminPerms[perm] && perm !== 'isSubAdmin') {
        return { valid: false, message: `You cannot grant '${perm}' permission as you don't have it yourself` };
      }
    }
    
    return { valid: true };
  };

  // Filtered users - Sub-admins can only see users they created
  const filteredUsers = users.filter(user => {
    const matchesSearch = user.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || 
                         (filterStatus === 'online' && user.lastLoginAt && user.online) ||
                         (filterStatus === 'offline' && (!user.lastLoginAt || !user.online));
    
    // Super admin can see all users
    if (currentAdminRole === 'super_admin') {
      return matchesSearch && matchesStatus;
    }
    
    // Sub-admins can ONLY see users they created
    const adminEmail = localStorage.getItem('adminEmail');
    const createdByCurrentAdmin = user.createdBy === 'admin' || 
                                   user.createdBy === 'admin_csv' || 
                                   user.createdBy === adminEmail;
    
    return matchesSearch && matchesStatus && createdByCurrentAdmin;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-md">
      {/* Cream-Themed VISIBLE Particle Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-60">
        {/* Colorful visible particles - brighter and more visible */}
        {[...Array(25)].map((_, i) => (
          <div
            key={`particle-${i}`}
            className="absolute rounded-full blur-sm"
            style={{
              width: Math.random() * 6 + 3 + 'px',
              height: Math.random() * 6 + 3 + 'px',
              background: `rgba(${140 + Math.random() * 80}, ${100 + Math.random() * 100}, ${200 + Math.random() * 55}, ${0.8 + Math.random() * 0.2})`,
              top: Math.random() * 100 + '%',
              left: Math.random() * 100 + '%',
              animation: `float ${Math.random() * 20 + 15}s infinite ease-in-out`,
              animationDelay: Math.random() * 5 + 's',
              boxShadow: '0 0 15px currentColor'
            }}
          />
        ))}
        {/* Dust particles - more visible */}
        {[...Array(35)].map((_, i) => (
          <div
            key={`small-particle-${i}`}
            className="absolute rounded-full"
            style={{
              width: Math.random() * 4 + 2 + 'px',
              height: Math.random() * 4 + 2 + 'px',
              background: `rgba(${147 + Math.random() * 50}, ${100 + Math.random() * 80}, ${200 + Math.random() * 40}, ${0.7 + Math.random() * 0.3})`,
              top: Math.random() * 100 + '%',
              left: Math.random() * 100 + '%',
              animation: `float ${Math.random() * 25 + 20}s infinite ease-in-out`,
              animationDelay: Math.random() * 5 + 's',
              boxShadow: '0 0 8px currentColor'
            }}
          />
        ))}
      </div>

      {/* Fixed Popup Container - STRONG SHADOW for visibility */}
      <div className="relative w-full max-w-[1280px] h-[92vh] bg-gradient-to-br from-[#F5F1E8] via-[#FAF8F3] to-[#FFF9F0] rounded-2xl shadow-[0_30px_80px_rgba(0,0,0,0.35),_0_15px_30px_rgba(147,51,234,0.25)] overflow-hidden flex flex-col border-2 border-purple-200/60">
        {/* Animated Background - subtle overlay */}
        <div className="absolute inset-0 opacity-5 pointer-events-none">
        {/* Floating icons */}
        {[...Array(5)].map((_, i) => (
          <div
            key={`admin-icon-${i}`}
            className="absolute animate-float"
            style={{
              top: Math.random() * 100 + '%',
              left: Math.random() * 100 + '%',
              animationDelay: Math.random() * 5 + 's'
            }}
          >
            <svg className="w-8 h-8 text-purple-300" fill="currentColor" viewBox="0 0 24 24">
              <path d="M20,2H4A2,2 0 0,0 2,4V22L6,18H20A2,2 0 0,0 22,16V4A2,2 0 0,0 20,2Z"/>
            </svg>
          </div>
        ))}
        {/* Particles */}
        {[...Array(15)].map((_, i) => (
          <div
            key={`admin-particle-${i}`}
            className="absolute rounded-full bg-purple-200"
            style={{
              width: Math.random() * 4 + 1 + 'px',
              height: Math.random() * 4 + 1 + 'px',
              top: Math.random() * 100 + '%',
              left: Math.random() * 100 + '%',
              animation: `float ${Math.random() * 10 + 5}s infinite ease-in-out`,
              animationDelay: Math.random() * 5 + 's'
            }}
          />
        ))}
      </div>
        {/* NO Close button - This is the main admin screen */}
      
        {/* STICKY Professional Modern Header - ULTRA COMPACT */}
        <div className="bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 shadow-xl relative z-20 flex-shrink-0 sticky top-0">
          <div className="px-4 py-2">
            <div className="flex items-center justify-between gap-3">
              {/* Logo & Title Section - ULTRA COMPACT */}
              <div className="flex items-center gap-2">
                <div className="relative">
                  <div className="relative bg-white/20 backdrop-blur-md p-2 rounded-lg border border-white/30">
                    {currentAdminRole === "super_admin" ? (
                      <FaCrown className="text-lg text-yellow-300" />
                    ) : (
                      <FaUserShield className="text-lg text-white" />
                    )}
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h1 className="text-base font-bold text-white tracking-tight">
                      {currentAdminRole === "super_admin" ? "Super Admin" : "Sub-Admin"} Dashboard
                    </h1>
                    {currentAdminRole === "super_admin" && (
                      <span className="px-1.5 py-0.5 bg-yellow-400/30 border border-yellow-300/50 rounded-full text-[10px] font-bold text-yellow-100">
                        MASTER
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-white/90 font-medium">VartaApp Management Portal</p>
                </div>
            </div>

              {/* Action Buttons Grid - ULTRA COMPACT */}
              <div className="flex flex-wrap items-center gap-1.5">
                {/* Back to Chat Button */}
                <button
                  onClick={onClose || (() => navigate("/"))}
                  className="group flex items-center gap-1 bg-green-500/80 hover:bg-green-600 backdrop-blur-md px-2 py-1.5 rounded-md transition-all duration-200 hover:scale-105 shadow-sm border border-green-400/30 text-xs"
                  title="Back to Chat"
                >
                  <BsChatDots className="text-xs" />
                  <span className="font-semibold">Chat</span>
                </button>
              
                {hasPermission('canCreateUsers') && (
                  <>
                    <button
                      onClick={() => setCreatingUser(true)}
                      className="group flex items-center gap-1 bg-white/10 hover:bg-white/20 backdrop-blur-md px-2 py-1.5 rounded-md transition-all duration-200 hover:scale-105 shadow-sm border border-white/20 text-xs"
                    >
                      <FaPlus className="text-xs" />
                      <span className="font-semibold">Create</span>
                    </button>
                    
                    <label className="group flex items-center gap-1 bg-white/10 hover:bg-white/20 backdrop-blur-md px-2 py-1.5 rounded-md transition-all duration-200 hover:scale-105 shadow-sm border border-white/20 cursor-pointer text-xs">
                      <FaFileUpload className="text-xs" />
                      <span className="font-semibold">CSV</span>
                      <input
                        type="file"
                        accept=".csv"
                        onChange={handleCSVUpload}
                        className="hidden"
                        disabled={uploadingCSV}
                      />
                    </label>
                    
                    <button
                      onClick={downloadSampleCSV}
                      className="group flex items-center gap-1 bg-white/10 hover:bg-white/20 backdrop-blur-md px-2 py-1.5 rounded-md transition-all duration-200 hover:scale-105 shadow-sm border border-white/20 text-xs"
                      title="Download Sample CSV"
                    >
                      <FaDownload className="text-xs" />
                      <span className="font-semibold">Sample</span>
                    </button>
                  </>
                )}

                {hasPermission('canBroadcast') && (
                  <button
                    onClick={() => setBroadcasting(true)}
                    className="group flex items-center gap-1 bg-white/10 hover:bg-white/20 backdrop-blur-md px-2 py-1.5 rounded-md transition-all duration-200 hover:scale-105 shadow-sm border border-white/20 text-xs"
                  >
                    <FaBroadcastTower className="text-xs" />
                    <span className="font-semibold">Broadcast</span>
                  </button>
                )}
                
                {hasPermission('canViewChats') && (
                  <button
                    onClick={() => setViewingChats(true)}
                    className="group flex items-center gap-1 bg-white/10 hover:bg-white/20 backdrop-blur-md px-2 py-1.5 rounded-md transition-all duration-200 hover:scale-105 shadow-sm border border-white/20 text-xs"
                  >
                    <FaComments className="text-xs" />
                    <span className="font-semibold">Read Chats</span>
                  </button>
                )}

                <button
                  onClick={() => setChangingPassword(true)}
                  className="group flex items-center gap-1 bg-white/10 hover:bg-white/20 backdrop-blur-md px-2 py-1.5 rounded-md transition-all duration-200 hover:scale-105 shadow-sm border border-white/20 text-xs"
                >
                  <FaKey className="text-xs" />
                  <span className="font-semibold">Password</span>
                </button>

                {/* Account Dropdown - ULTRA COMPACT */}
                <div className="relative">
                  <button
                    onClick={() => setShowAccountDropdown(!showAccountDropdown)}
                    className="group flex items-center gap-1 bg-white/10 hover:bg-white/20 backdrop-blur-md px-2 py-1.5 rounded-md transition-all duration-200 hover:scale-105 shadow-sm border border-white/20 text-xs"
                  >
                    <img 
                      src={currentAdminInfo.photoURL} 
                      alt={currentAdminInfo.displayName}
                      className="w-5 h-5 rounded-full border border-white/50"
                    />
                    <span className="font-semibold max-w-[80px] truncate">{currentAdminInfo.displayName}</span>
                    <FaChevronDown className={`text-[10px] transition-transform duration-200 ${showAccountDropdown ? 'rotate-180' : ''}`} />
                  </button>

                {/* Dropdown Menu */}
                {showAccountDropdown && (
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-2xl overflow-hidden z-50 border border-gray-100">
                    {/* User Info Section */}
                    <div className="px-4 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white">
                      <div className="flex items-center gap-3">
                        <img 
                          src={currentAdminInfo.photoURL} 
                          alt={currentAdminInfo.displayName}
                          className="w-12 h-12 rounded-full border-2 border-white/50 shadow-lg"
                        />
                        <div>
                          <p className="font-bold text-sm">{currentAdminInfo.displayName}</p>
                          <p className="text-xs text-white/80">{currentAdminInfo.email}</p>
                        </div>
                      </div>
                    </div>

                    {/* Role Badge */}
                    <div className="px-4 py-2 bg-gray-50 border-b border-gray-100">
                      <div className="flex items-center gap-2">
                        {currentAdminRole === "super_admin" ? (
                          <>
                            <FaCrown className="text-yellow-500" />
                            <span className="text-xs font-bold text-gray-700">Super Administrator</span>
                          </>
                        ) : (
                          <>
                            <FaUserShield className="text-purple-500" />
                            <span className="text-xs font-bold text-gray-700">Sub-Admin</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Logout Button */}
                    <button
                      onClick={() => {
                        setShowAccountDropdown(false);
                        handleLogout();
                      }}
                      className="w-full px-4 py-3 flex items-center gap-3 hover:bg-red-50 transition-colors text-left text-red-600 hover:text-red-700 font-semibold"
                    >
                      <FaSignOutAlt className="text-lg" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
            </div>
          </div>
        </div>

        {/* Scrollable Main Content - Flex grow to fill space */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {/* CSV Upload Progress */}
        {uploadingCSV && (
          <div className="mb-6 bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="font-semibold text-gray-700">Uploading Users from CSV...</span>
              <span className="text-sm text-gray-600">{csvProgress.current} / {csvProgress.total}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
              <div 
                className="bg-gradient-to-r from-purple-600 to-blue-600 h-3 transition-all duration-300 rounded-full"
                style={{ width: `${(csvProgress.current / csvProgress.total) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Enhanced Stats Cards - COMPACT */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
          {/* Total Users Card */}
          <div className="group relative bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 rounded-xl shadow-xl p-4 text-white overflow-hidden transform hover:scale-105 transition-all duration-300">
            <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div className="relative z-10 flex items-center justify-between">
              <div>
                <p className="text-white/80 text-xs font-semibold tracking-wide">Total Users</p>
                <p className="text-3xl font-extrabold mt-1 drop-shadow-lg">{users.length}</p>
                <p className="text-xs text-white/70 mt-1">Registered</p>
              </div>
              <FaUsers className="text-4xl text-white/30 group-hover:text-white/50 transition-colors" />
            </div>
          </div>

          {/* Online Users Card */}
          <div className="group relative bg-gradient-to-br from-green-400 via-emerald-500 to-teal-500 rounded-xl shadow-xl p-4 text-white overflow-hidden transform hover:scale-105 transition-all duration-300">
            <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div className="relative z-10 flex items-center justify-between">
              <div>
                <p className="text-white/80 text-xs font-semibold tracking-wide">Online Now</p>
                <p className="text-3xl font-extrabold mt-1 drop-shadow-lg">{users.filter(u => u.online).length}</p>
                <p className="text-xs text-white/70 mt-1">Active</p>
              </div>
              <div className="w-12 h-12 bg-green-300/30 rounded-full animate-pulse flex items-center justify-center">
                <div className="w-6 h-6 bg-white rounded-full"></div>
              </div>
            </div>
          </div>

          {/* Sub-Admins Card */}
          <div className="group relative bg-gradient-to-br from-amber-400 via-orange-500 to-red-500 rounded-xl shadow-xl p-4 text-white overflow-hidden transform hover:scale-105 transition-all duration-300">
            <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div className="relative z-10 flex items-center justify-between">
              <div>
                <p className="text-white/80 text-xs font-semibold tracking-wide">Sub-Admins</p>
                <p className="text-3xl font-extrabold mt-1 drop-shadow-lg">{users.filter(u => u.roles?.isSubAdmin).length}</p>
                <p className="text-xs text-white/70 mt-1">Privileged</p>
              </div>
              <FaUserShield className="text-4xl text-white/30 group-hover:text-white/50 transition-colors" />
            </div>
          </div>

          {/* Total Chats Card */}
          <div className="group relative bg-gradient-to-br from-blue-400 via-cyan-500 to-sky-500 rounded-xl shadow-xl p-4 text-white overflow-hidden transform hover:scale-105 transition-all duration-300">
            <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div className="relative z-10 flex items-center justify-between">
              <div>
                <p className="text-white/80 text-xs font-semibold tracking-wide">Total Chats</p>
                <p className="text-3xl font-extrabold mt-1 drop-shadow-lg">{allChats.length}</p>
                <p className="text-xs text-white/70 mt-1">Conversations</p>
              </div>
              <FaComments className="text-4xl text-white/30 group-hover:text-white/50 transition-colors" />
            </div>
          </div>
        </div>

        {/* Modern Search and Filter Bar - COMPACT */}
        <div className="bg-white/80 backdrop-blur-lg rounded-xl shadow-lg p-4 mb-4 border border-white">
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="flex-1 relative group">
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 group-focus-within:text-purple-600 transition-colors text-sm" />
              <input
                type="text"
                placeholder="🔍 Search users by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border-2 border-gray-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all text-gray-700 placeholder-gray-400 text-sm"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setFilterStatus('all')}
                className={`px-4 py-2.5 rounded-lg font-bold text-xs transition-all duration-300 transform hover:scale-105 ${
                  filterStatus === 'all' 
                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md' 
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                All Users
              </button>
              <button
                onClick={() => setFilterStatus('online')}
                className={`px-4 py-2.5 rounded-lg font-bold text-xs transition-all duration-300 transform hover:scale-105 ${
                  filterStatus === 'online' 
                    ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white shadow-md' 
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                ● Online
              </button>
              <button
                onClick={() => setFilterStatus('offline')}
                className={`px-4 py-2.5 rounded-lg font-bold text-xs transition-all duration-300 transform hover:scale-105 ${
                  filterStatus === 'offline' 
                    ? 'bg-gradient-to-r from-gray-500 to-slate-600 text-white shadow-md' 
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                ○ Offline
              </button>
            </div>
          </div>
        </div>

        {/* Professional Users Table - COMPACT */}
        <div className="bg-white/90 backdrop-blur-sm rounded-xl shadow-xl overflow-hidden border border-gray-100">
          <div className="px-4 py-4 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-white drop-shadow-lg">
                👥 Registered Users ({filteredUsers.length})
              </h2>
              <div className="bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full">
                <span className="text-white font-semibold text-xs">Showing {filteredUsers.length} of {users.length}</span>
              </div>
            </div>
          </div>
          
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 bg-gradient-to-br from-purple-50 to-pink-50">
              <div className="relative mb-4">
                <div className="animate-spin rounded-full h-20 w-20 border-t-4 border-b-4 border-purple-600"></div>
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                  <FaUsers className="text-3xl text-purple-600" />
                </div>
              </div>
              <p className="text-purple-600 font-semibold text-lg">Loading users...</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-gray-50 via-purple-50 to-pink-50 border-b-2 border-purple-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      👤 User
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      ✉️ Email
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      🔑 Password
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      🎭 Role
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      🟢 Status
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      ⚙️ Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {filteredUsers.map((user) => (
                    <tr key={user.uid} className="hover:bg-gradient-to-r hover:from-purple-50/50 hover:via-pink-50/50 hover:to-blue-50/50 transition-all duration-300 group">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="relative">
                            <img
                              src={user.photoURL}
                              alt={user.displayName}
                              className="w-10 h-10 rounded-full ring-2 ring-purple-200 group-hover:ring-purple-400 transition-all shadow-md"
                            />
                            {/* Show online indicator ONLY if user has logged in AND is currently online */}
                            {user.lastLoginAt && user.online && (
                              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 rounded-full border-2 border-white animate-pulse"></div>
                            )}
                            {user.roles?.isSubAdmin && (
                              <div className="absolute -top-1 -right-1 bg-gradient-to-r from-amber-400 to-orange-500 rounded-full p-0.5">
                                <FaCrown className="text-white text-xs" />
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="font-bold text-gray-900 text-sm">{user.displayName}</p>
                            <p className="text-xs text-gray-500 truncate max-w-[150px]">{user.status || "No status"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="text-sm text-gray-900 font-medium">{user.email}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {(hasPermission('canEditUsers') || currentAdminRole === 'super_admin') && (
                            <>
                              <button
                                onClick={() => handleViewPassword(user)}
                                className="flex items-center gap-1.5 text-purple-600 hover:text-white hover:bg-purple-600 font-semibold px-3 py-1.5 rounded-lg transition-all shadow-sm hover:shadow-md text-xs"
                                title="View password"
                              >
                                <FaEye className="text-xs" />
                                View
                              </button>
                              <button
                                onClick={() => handleSetPassword(user)}
                                className="flex items-center gap-1.5 text-blue-600 hover:text-white hover:bg-blue-600 font-semibold px-3 py-1.5 rounded-lg transition-all shadow-sm hover:shadow-md text-xs"
                                title="Set/Change password"
                              >
                                <FaKey className="text-xs" />
                                Set
                              </button>
                            </>
                          )}
                          {!hasPermission('canEditUsers') && currentAdminRole !== 'super_admin' && (
                            <span className="text-xs text-gray-400 italic">No access</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {user.roles?.isSubAdmin ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-md">
                            <FaCrown className="text-xs" />
                            Sub-Admin
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-gradient-to-r from-gray-400 to-gray-500 text-white shadow-sm">
                            <FaUser className="text-xs" />
                            User
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {/* Show online ONLY if user has logged in at least once */}
                        <span className={`px-3 py-1 rounded-full text-xs font-bold shadow-md inline-block ${
                          user.lastLoginAt && user.online 
                            ? "bg-gradient-to-r from-green-400 to-emerald-500 text-white" 
                            : "bg-gradient-to-r from-gray-400 to-slate-500 text-white"
                        }`}>
                          {user.lastLoginAt && user.online ? "● Online" : "○ Offline"}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {hasPermission('canManageRoles') && canManageUserRole(user) && (
                            <button
                              onClick={() => handleManageRoles(user)}
                              className="text-amber-600 hover:text-white hover:bg-amber-600 p-2 rounded-lg transition-all shadow-sm hover:shadow-md group"
                              title="Manage roles"
                            >
                              <FaUserShield className="text-sm group-hover:scale-110 transition-transform" />
                            </button>
                          )}
                          {/* Chat with user - REMOVED for sub-admins, only super admin can use this */}
                          {currentAdminRole === 'super_admin' && (
                            <button
                              onClick={() => handleChatWithUser(user)}
                              className="text-green-600 hover:text-white hover:bg-green-600 p-2 rounded-lg transition-all shadow-sm hover:shadow-md group"
                              title="Chat with user"
                            >
                              <FaComments className="text-sm group-hover:scale-110 transition-transform" />
                            </button>
                          )}
                          {hasPermission('canEditUsers') && (
                            <button
                              onClick={() => handleEditUser(user)}
                              className="text-blue-600 hover:text-white hover:bg-blue-600 p-2 rounded-lg transition-all shadow-sm hover:shadow-md group"
                              title="Edit user"
                            >
                              <FaEdit className="text-sm group-hover:scale-110 transition-transform" />
                            </button>
                          )}
                          {hasPermission('canDeleteUsers') && (
                            <button
                              onClick={() => handleDeleteUser(user.uid)}
                              className="text-red-600 hover:text-white hover:bg-red-600 p-2 rounded-lg transition-all shadow-sm hover:shadow-md group"
                              title="Delete user"
                            >
                              <FaTrash className="text-sm group-hover:scale-110 transition-transform" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 transform scale-100 animate-fadeIn">
            <h3 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent mb-6">
              Edit User
            </h3>
            
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  <FaUser className="inline mr-2 text-purple-600" />
                  Display Name
                </label>
                <input
                  type="text"
                  value={editForm.displayName}
                  onChange={(e) => setEditForm({ ...editForm, displayName: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                />
              </div>
              
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  <FaEnvelope className="inline mr-2 text-purple-600" />
                  Email
                </label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-8">
              <button
                onClick={handleUpdateUser}
                className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold py-3 rounded-xl transition-all shadow-lg hover:shadow-xl"
              >
                Save Changes
              </button>
              <button
                onClick={() => setEditingUser(null)}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-3 rounded-xl transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {changingPassword && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8">
            <h3 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent mb-6">
              Change Admin Password
            </h3>
            
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  <FaLock className="inline mr-2 text-purple-600" />
                  New Password
                </label>
                <input
                  type="password"
                  value={newAdminPassword}
                  onChange={(e) => setNewAdminPassword(e.target.value)}
                  placeholder="Enter new password (min 8 characters)"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                />
                <p className="text-xs text-gray-500 mt-2 ml-1">Password must be at least 8 characters long</p>
              </div>
            </div>

            <div className="flex gap-3 mt-8">
              <button
                onClick={handleChangeAdminPassword}
                className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold py-3 rounded-xl transition-all shadow-lg hover:shadow-xl"
              >
                Change Password
              </button>
              <button
                onClick={() => {
                  setChangingPassword(false);
                  setNewAdminPassword("");
                }}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-3 rounded-xl transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create User Modal */}
      {creatingUser && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8">
            <h3 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent mb-6">
              Create New User
            </h3>
            
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  <FaUser className="inline mr-2 text-purple-600" />
                  Display Name
                </label>
                <input
                  type="text"
                  value={newUserForm.displayName}
                  onChange={(e) => setNewUserForm({ ...newUserForm, displayName: e.target.value })}
                  placeholder="Enter user's name"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                />
              </div>
              
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  <FaEnvelope className="inline mr-2 text-purple-600" />
                  Email
                </label>
                <input
                  type="email"
                  value={newUserForm.email}
                  onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                  placeholder="user@example.com"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  <FaLock className="inline mr-2 text-purple-600" />
                  Password
                </label>
                <input
                  type="password"
                  value={newUserForm.password}
                  onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                  placeholder="Min 6 characters"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-8">
              <button
                onClick={handleCreateUser}
                className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold py-3 rounded-xl transition-all shadow-lg hover:shadow-xl"
              >
                Create User
              </button>
              <button
                onClick={() => {
                  setCreatingUser(false);
                  setNewUserForm({ displayName: "", email: "", password: "" });
                }}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-3 rounded-xl transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Broadcast Message Modal */}
      {broadcasting && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8">
            <h3 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent mb-6">
              <FaBroadcastTower className="inline mr-2" />
              Broadcast Message
            </h3>
            
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Send To
                </label>
                <select
                  value={broadcastForm.targetUser}
                  onChange={(e) => setBroadcastForm({ ...broadcastForm, targetUser: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                >
                  <option value="all">🌐 All Users ({users.length})</option>
                  {users.map(user => (
                    <option key={user.uid} value={user.uid}>
                      {user.online ? '🟢' : '⚪'} {user.displayName} ({user.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Message
                </label>
                <textarea
                  value={broadcastForm.message}
                  onChange={(e) => setBroadcastForm({ ...broadcastForm, message: e.target.value })}
                  placeholder="Type your message here..."
                  rows={5}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none resize-none transition-all"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-8">
              <button
                onClick={handleBroadcastMessage}
                className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-xl"
              >
                <FaPaperPlane />
                Send Message
              </button>
              <button
                onClick={() => {
                  setBroadcasting(false);
                  setBroadcastForm({ message: "", targetUser: "all" });
                }}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-3 rounded-xl transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Chat with User Modal */}
      {chattingWith && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8">
            <h3 className="text-2xl font-bold bg-gradient-to-r from-green-600 to-blue-600 bg-clip-text text-transparent mb-6">
              <FaComments className="inline mr-2" />
              Chat with {chattingWith.displayName}
            </h3>
            
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Message
                </label>
                <textarea
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  placeholder="Type your message..."
                  rows={5}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none resize-none transition-all"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-8">
              <button
                onClick={handleSendChatMessage}
                className="flex-1 bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-xl"
              >
                <FaPaperPlane />
                Send
              </button>
              <button
                onClick={() => {
                  setChattingWith(null);
                  setChatMessage("");
                }}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-3 rounded-xl transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Password Modal */}
      {viewingPassword && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8">
            <h3 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent mb-6">
              <FaEye className="inline mr-2" />
              User Password
            </h3>
            
            <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-2xl p-6 mb-6">
              <div className="mb-4">
                <p className="text-sm font-semibold text-gray-600 mb-1">User Name</p>
                <p className="text-lg font-bold text-gray-900">{viewingPassword.user.displayName}</p>
              </div>
              <div className="mb-4">
                <p className="text-sm font-semibold text-gray-600 mb-1">Email</p>
                <p className="text-lg font-bold text-gray-900">{viewingPassword.user.email}</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-1">Password</p>
                <div className="bg-white rounded-xl p-4 border-2 border-purple-200">
                  <p className="text-xl font-mono font-bold text-purple-600">{viewingPassword.password}</p>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  handleSetPassword(viewingPassword.user);
                  setViewingPassword(null);
                }}
                className="flex-1 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-bold py-3 rounded-xl transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
              >
                <FaKey />
                Change Password
              </button>
              <button
                onClick={() => setViewingPassword(null)}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-3 rounded-xl transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Set/Change Password Modal */}
      {settingPassword && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8">
            <h3 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent mb-6">
              <FaKey className="inline mr-2" />
              Set/Change User Password
            </h3>
            
            <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-2xl p-6 mb-6">
              <div className="mb-4">
                <p className="text-sm font-semibold text-gray-600 mb-1">User Name</p>
                <p className="text-lg font-bold text-gray-900">{settingPassword.displayName}</p>
              </div>
              <div className="mb-4">
                <p className="text-sm font-semibold text-gray-600 mb-1">Email</p>
                <p className="text-lg font-bold text-gray-900">{settingPassword.email}</p>
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  <FaLock className="inline mr-2 text-blue-600" />
                  New Password
                </label>
                <input
                  type="password"
                  value={newPasswordForm.password}
                  onChange={(e) => setNewPasswordForm({ ...newPasswordForm, password: e.target.value })}
                  placeholder="Enter new password (min 6 characters)"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                />
              </div>
              
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  <FaLock className="inline mr-2 text-blue-600" />
                  Confirm Password
                </label>
                <input
                  type="password"
                  value={newPasswordForm.confirmPassword}
                  onChange={(e) => setNewPasswordForm({ ...newPasswordForm, confirmPassword: e.target.value })}
                  placeholder="Re-enter new password"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-8">
              <button
                onClick={handleUpdateUserPassword}
                className="flex-1 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-bold py-3 rounded-xl transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
              >
                <FaCheck />
                Update Password
              </button>
              <button
                onClick={() => {
                  setSettingPassword(null);
                  setNewPasswordForm({ password: "", confirmPassword: "" });
                }}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-3 rounded-xl transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View All Chats Modal - REDESIGNED with User Selection */}
      {viewingChats && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold">
                  <FaComments className="inline mr-2" />
                  Read User Chats
                </h3>
                <button
                  onClick={() => {
                    setViewingChats(false);
                    setSelectedUserForChats(null);
                    setSelectedConversation(null);
                    setSelectedChatMessages([]);
                  }}
                  className="text-white hover:bg-white/20 p-2 rounded-lg transition-all"
                >
                  <FaTimes className="text-2xl" />
                </button>
              </div>
              <p className="text-sm text-white/80 mt-2">
                {!selectedUserForChats && "Step 1: Select a user to view their chats"}
                {selectedUserForChats && !selectedConversation && "Step 2: Select a conversation to read messages"}
                {selectedUserForChats && selectedConversation && "Reading conversation messages"}
              </p>
            </div>
            
            <div className="flex-1 overflow-hidden flex">
              {/* Step 1: User List */}
              {!selectedUserForChats && (
                <div className="flex-1 overflow-y-auto p-6">
                  <h4 className="text-lg font-bold text-gray-700 mb-4">📋 Select a User:</h4>
                  {users.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                      <FaUsers className="text-6xl mx-auto mb-4 opacity-20" />
                      <p className="text-lg">No users found</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {users.map(user => {
                        const userChats = allChats.filter(chat => 
                          chat.chatData.members?.includes(user.uid)
                        );
                        return (
                          <div
                            key={user.uid}
                            onClick={() => setSelectedUserForChats(user)}
                            className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl p-4 border-2 border-purple-100 hover:border-purple-400 cursor-pointer transition-all hover:shadow-lg group"
                          >
                            <div className="flex items-center gap-3">
                              <img
                                src={user.photoURL}
                                alt={user.displayName}
                                className="w-14 h-14 rounded-full ring-2 ring-purple-200 group-hover:ring-purple-400 transition-all"
                              />
                              <div className="flex-1">
                                <p className="font-bold text-gray-900 text-lg">{user.displayName}</p>
                                <p className="text-sm text-gray-600">{user.email}</p>
                                <p className="text-xs text-purple-600 font-semibold mt-1">
                                  {userChats.length} conversation{userChats.length !== 1 ? 's' : ''}
                                </p>
                              </div>
                              <FaChevronDown className="text-purple-400 transform -rotate-90 group-hover:translate-x-1 transition-transform" />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Step 2: Conversation List for Selected User */}
              {selectedUserForChats && !selectedConversation && (
                <div className="flex-1 overflow-y-auto p-6">
                  <button
                    onClick={() => setSelectedUserForChats(null)}
                    className="mb-4 flex items-center gap-2 text-purple-600 hover:text-purple-700 font-semibold"
                  >
                    <FaArrowLeft /> Back to User List
                  </button>
                  
                  <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl p-4 mb-6 border-2 border-purple-200">
                    <div className="flex items-center gap-3">
                      <img
                        src={selectedUserForChats.photoURL}
                        alt={selectedUserForChats.displayName}
                        className="w-16 h-16 rounded-full ring-4 ring-white shadow-lg"
                      />
                      <div>
                        <h4 className="text-xl font-bold text-gray-900">{selectedUserForChats.displayName}</h4>
                        <p className="text-sm text-gray-600">{selectedUserForChats.email}</p>
                      </div>
                    </div>
                  </div>

                  <h4 className="text-lg font-bold text-gray-700 mb-4">💬 Select a Conversation:</h4>
                  {allChats.filter(chat => chat.chatData.members?.includes(selectedUserForChats.uid)).length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                      <FaComments className="text-6xl mx-auto mb-4 opacity-20" />
                      <p className="text-lg">No conversations found for this user</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {allChats
                        .filter(chat => chat.chatData.members?.includes(selectedUserForChats.uid))
                        .map((chat, index) => {
                          const otherMembers = users.filter(u => 
                            chat.chatData.members?.includes(u.uid) && u.uid !== selectedUserForChats.uid
                          );
                          return (
                            <div
                              key={index}
                              onClick={() => setSelectedConversation(chat)}
                              className="bg-white rounded-xl p-5 border-2 border-gray-200 hover:border-purple-400 cursor-pointer transition-all hover:shadow-lg group"
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  {otherMembers.length > 0 ? (
                                    <>
                                      <img
                                        src={otherMembers[0].photoURL}
                                        alt={otherMembers[0].displayName}
                                        className="w-12 h-12 rounded-full ring-2 ring-purple-200 group-hover:ring-purple-400 transition-all"
                                      />
                                      <div>
                                        <p className="font-bold text-gray-900">
                                          {otherMembers.map(u => u.displayName).join(', ')}
                                        </p>
                                        <p className="text-sm text-gray-600">
                                          {chat.messages.length} message{chat.messages.length !== 1 ? 's' : ''}
                                        </p>
                                      </div>
                                    </>
                                  ) : (
                                    <div>
                                      <p className="font-bold text-gray-900">Unknown Conversation</p>
                                      <p className="text-sm text-gray-600">
                                        {chat.messages.length} message{chat.messages.length !== 1 ? 's' : ''}
                                      </p>
                                    </div>
                                  )}
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-sm font-semibold">
                                    {chat.messages.length}
                                  </span>
                                  <FaChevronDown className="text-purple-400 transform -rotate-90 group-hover:translate-x-1 transition-transform" />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>
              )}

              {/* Step 3: Message View for Selected Conversation */}
              {selectedUserForChats && selectedConversation && (
                <div className="flex-1 overflow-y-auto p-6">
                  <button
                    onClick={() => setSelectedConversation(null)}
                    className="mb-4 flex items-center gap-2 text-purple-600 hover:text-purple-700 font-semibold"
                  >
                    <FaArrowLeft /> Back to Conversations
                  </button>
                  
                  <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl p-4 mb-6 border-2 border-purple-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <img
                          src={selectedUserForChats.photoURL}
                          alt={selectedUserForChats.displayName}
                          className="w-12 h-12 rounded-full ring-2 ring-white"
                        />
                        <span className="text-gray-500">↔</span>
                        {users.filter(u => 
                          selectedConversation.chatData.members?.includes(u.uid) && u.uid !== selectedUserForChats.uid
                        ).map(u => (
                          <div key={u.uid} className="flex items-center gap-2">
                            <img
                              src={u.photoURL}
                              alt={u.displayName}
                              className="w-12 h-12 rounded-full ring-2 ring-white"
                            />
                            <span className="font-bold text-gray-900">{u.displayName}</span>
                          </div>
                        ))}
                      </div>
                      <span className="bg-purple-600 text-white px-4 py-2 rounded-full text-sm font-bold">
                        {selectedConversation.messages.length} Messages
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {selectedConversation.messages.map((msg, msgIndex) => {
                      const sender = users.find(u => u.uid === msg.senderId);
                      const isSender = msg.senderId === selectedUserForChats.uid;
                      return (
                        <div
                          key={msgIndex}
                          className={`flex ${isSender ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[70%] rounded-2xl p-4 ${
                              isSender
                                ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white'
                                : 'bg-gray-100 text-gray-900'
                            }`}
                          >
                            <div className="flex items-center gap-2 mb-2">
                              <img
                                src={sender?.photoURL || 'https://www.gravatar.com/avatar/?d=mp&s=200'}
                                alt={sender?.displayName || 'Unknown'}
                                className="w-6 h-6 rounded-full"
                              />
                              <p className={`font-bold text-sm ${
                                isSender ? 'text-white/90' : 'text-purple-600'
                              }`}>
                                {msg.senderName || sender?.displayName || 'Unknown'}
                              </p>
                              <p className={`text-xs ${
                                isSender ? 'text-white/70' : 'text-gray-500'
                              }`}>
                                {msg.createdAt?.toDate?.()?.toLocaleString() || 'N/A'}
                              </p>
                            </div>
                            <p className="leading-relaxed">{msg.message}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========== MANAGE ROLES MODAL ========== */}
      {managingRoles && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl p-8 my-8">
            {/* Modal Header */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-3xl font-extrabold bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 bg-clip-text text-transparent">
                  <FaUserShield className="inline mr-3 text-amber-500" />
                  Manage User Roles & Permissions
                </h3>
                <button
                  onClick={() => setManagingRoles(null)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <FaTimes className="text-2xl" />
                </button>
              </div>
              
              {/* User Info Card */}
              <div className="bg-gradient-to-r from-purple-50 via-pink-50 to-blue-50 rounded-2xl p-4 border-2 border-purple-100">
                <div className="flex items-center gap-4">
                  <img
                    src={managingRoles.photoURL}
                    alt={managingRoles.displayName}
                    className="w-16 h-16 rounded-full ring-4 ring-white shadow-lg"
                  />
                  <div>
                    <h4 className="text-xl font-bold text-gray-900">{managingRoles.displayName}</h4>
                    <p className="text-sm text-gray-600">{managingRoles.email}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Permissions Grid */}
            <div className="space-y-4 mb-6">
              <h4 className="text-lg font-bold text-gray-700 mb-3">⚙️ Select Permissions:</h4>
              
              {/* Sub-Admin Toggle */}
              <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl p-4 border-2 border-amber-200">
                <label className="flex items-center justify-between cursor-pointer group">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-gradient-to-r from-amber-400 to-orange-500 rounded-lg">
                      <FaCrown className="text-white text-xl" />
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 text-lg">Sub-Admin Status</p>
                      <p className="text-sm text-gray-600">Grant full administrative access to this user</p>
                    </div>
                  </div>
                  <div className="relative">
                    <input
                      type="checkbox"
                      checked={roleForm.isSubAdmin}
                      onChange={(e) => setRoleForm({ ...roleForm, isSubAdmin: e.target.checked })}
                      className="sr-only"
                    />
                    <div className={`w-14 h-8 rounded-full transition-all duration-300 ${
                      roleForm.isSubAdmin ? 'bg-gradient-to-r from-amber-400 to-orange-500' : 'bg-gray-300'
                    }`}>
                      <div className={`w-6 h-6 bg-white rounded-full shadow-md transform transition-transform duration-300 mt-1 ${
                        roleForm.isSubAdmin ? 'translate-x-7' : 'translate-x-1'
                      }`}></div>
                    </div>
                  </div>
                </label>
              </div>

              {/* Individual Permissions */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Create Users */}
                <div className="bg-purple-50 rounded-xl p-4 border-2 border-purple-100 hover:border-purple-300 transition-all">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={roleForm.canCreateUsers}
                      onChange={(e) => setRoleForm({ ...roleForm, canCreateUsers: e.target.checked })}
                      className="mt-1 w-5 h-5 text-purple-600 rounded focus:ring-2 focus:ring-purple-500"
                    />
                    <div>
                      <p className="font-bold text-gray-900">Create Users</p>
                      <p className="text-xs text-gray-600">Can add new users & upload CSV</p>
                    </div>
                  </label>
                </div>

                {/* Edit Users */}
                <div className="bg-blue-50 rounded-xl p-4 border-2 border-blue-100 hover:border-blue-300 transition-all">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={roleForm.canEditUsers}
                      onChange={(e) => setRoleForm({ ...roleForm, canEditUsers: e.target.checked })}
                      className="mt-1 w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                    />
                    <div>
                      <p className="font-bold text-gray-900">Edit Users</p>
                      <p className="text-xs text-gray-600">Can modify user information</p>
                    </div>
                  </label>
                </div>

                {/* Delete Users */}
                <div className="bg-red-50 rounded-xl p-4 border-2 border-red-100 hover:border-red-300 transition-all">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={roleForm.canDeleteUsers}
                      onChange={(e) => setRoleForm({ ...roleForm, canDeleteUsers: e.target.checked })}
                      className="mt-1 w-5 h-5 text-red-600 rounded focus:ring-2 focus:ring-red-500"
                    />
                    <div>
                      <p className="font-bold text-gray-900">Delete Users</p>
                      <p className="text-xs text-gray-600">Can remove user accounts</p>
                    </div>
                  </label>
                </div>

                {/* View Chats */}
                <div className="bg-green-50 rounded-xl p-4 border-2 border-green-100 hover:border-green-300 transition-all">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={roleForm.canViewChats}
                      onChange={(e) => setRoleForm({ ...roleForm, canViewChats: e.target.checked })}
                      className="mt-1 w-5 h-5 text-green-600 rounded focus:ring-2 focus:ring-green-500"
                    />
                    <div>
                      <p className="font-bold text-gray-900">View All Chats</p>
                      <p className="text-xs text-gray-600">Can monitor conversations</p>
                    </div>
                  </label>
                </div>

                {/* Broadcast Messages */}
                <div className="bg-indigo-50 rounded-xl p-4 border-2 border-indigo-100 hover:border-indigo-300 transition-all">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={roleForm.canBroadcast}
                      onChange={(e) => setRoleForm({ ...roleForm, canBroadcast: e.target.checked })}
                      className="mt-1 w-5 h-5 text-indigo-600 rounded focus:ring-2 focus:ring-indigo-500"
                    />
                    <div>
                      <p className="font-bold text-gray-900">Broadcast Messages</p>
                      <p className="text-xs text-gray-600">Can send mass messages</p>
                    </div>
                  </label>
                </div>

                {/* Manage Roles */}
                <div className="bg-amber-50 rounded-xl p-4 border-2 border-amber-100 hover:border-amber-300 transition-all">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={roleForm.canManageRoles}
                      onChange={(e) => setRoleForm({ ...roleForm, canManageRoles: e.target.checked })}
                      className="mt-1 w-5 h-5 text-amber-600 rounded focus:ring-2 focus:ring-amber-500"
                    />
                    <div>
                      <p className="font-bold text-gray-900">Manage Roles</p>
                      <p className="text-xs text-gray-600">Can assign permissions to others</p>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            {/* Info Banner */}
            <div className="bg-blue-50 border-l-4 border-blue-500 rounded-lg p-4 mb-6">
              <div className="flex items-start gap-3">
                <FaBell className="text-blue-500 text-xl mt-1" />
                <div>
                  <p className="font-semibold text-blue-900">Automatic Notification</p>
                  <p className="text-sm text-blue-700">The user will receive an automatic message explaining their new permissions when you save these changes.</p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4">
              <button
                onClick={handleUpdateRoles}
                className="flex-1 bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 hover:from-amber-600 hover:via-orange-600 hover:to-red-600 text-white font-bold py-4 rounded-xl transition-all shadow-xl hover:shadow-2xl transform hover:scale-105 flex items-center justify-center gap-2"
              >
                <FaCheck className="text-xl" />
                Save Permissions
              </button>
              <button
                onClick={() => setManagingRoles(null)}
                className="px-8 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-4 rounded-xl transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}

export default AdminDashboard;
