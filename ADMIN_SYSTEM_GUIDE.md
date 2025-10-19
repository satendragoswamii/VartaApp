# 🔐 VartaApp Admin System Documentation

## Overview
VartaApp now includes a comprehensive admin dashboard for managing users and monitoring the platform.

---

## 🎯 Admin Features

### **1. Dual Login System**
- **User Login** - Regular users login to access chat
- **Admin Login** - Administrators login to access dashboard

### **2. Admin Dashboard**
Complete user management interface with:
- View all registered users
- Edit user details (username, email)
- Delete users
- Monitor online/offline status
- Change admin password
- Real-time statistics

---

## 🔑 Admin Credentials

### **Default Admin Login:**
- **Email**: `satendragoshwamii@gmail.com`
- **Password**: `12345678sg`

**⚠️ Important**: Change the default password immediately after first login!

---

## 📋 How to Use Admin Panel

### **Step 1: Login as Admin**
1. Go to login page: `http://localhost:5173/login`
2. Click the **"Admin Login"** tab
3. Enter admin credentials:
   - Email: `satendragoshwamii@gmail.com`
   - Password: `12345678sg` (or your custom password)
4. Click **"Sign In"**

### **Step 2: Access Dashboard**
After successful login, you'll be redirected to: `http://localhost:5173/admin`

### **Step 3: Manage Users**

#### **View All Users**
- Dashboard displays all registered users in a table
- Shows: Avatar, Name, Status, Email, Password (view button), Online status
- Total users, online users, offline users, and total chats statistics
- Search users by name or email
- Filter by status: All, Online, Offline

#### **View User Password**
1. Click the **"View"** button in Password column
2. Modal displays decrypted password
3. Shows: Username, Email, and Password
4. **Note**: Only works for users created by admin (passwords are AES-encrypted)

#### **View All User Chats**
1. Click **"View Chats"** button in header
2. See all active conversations between users
3. Click **"View Messages"** to expand chat history
4. See full conversation with timestamps and sender names
5. Monitor user activity and messages

#### **Create New User**
1. Click **"Create User"** button in header
2. Enter:
   - Display Name
   - Email Address
   - Password (minimum 6 characters)
3. Click **"Create User"**
4. User automatically synced with Firebase Auth and Firestore

#### **Bulk Upload Users (CSV)**
1. Click **"Sample CSV"** to download template
2. Fill CSV with format:
   ```csv
   displayName,email,password
   John Doe,john@example.com,password123
   Jane Smith,jane@example.com,password456
   ```
3. Click **"Upload CSV"** and select file
4. Watch progress bar as users are created
5. All users automatically synced with Firebase

#### **Broadcast Message**
1. Click **"Broadcast"** button in header
2. Select:
   - **All Users** - Send to everyone
   - **Specific User** - Send to one user
3. Type your message
4. Click **"Send Message"**
5. Message delivered instantly

#### **Chat with User**
1. Click the **Chat (green)** icon next to any user
2. Type your message
3. Click **"Send"**
4. Direct admin-to-user chat created

#### **Edit User**
1. Click the **Edit (pencil)** icon next to any user
2. Modify:
   - Display Name
   - Email Address
3. Click **"Save Changes"**

#### **Delete User**
1. Click the **Delete (trash)** icon next to any user
2. Confirm deletion in the popup
3. User will be permanently removed from database

#### **Change Admin Password**
1. Click **"Change Password"** button in header
2. Enter new password (minimum 8 characters)
3. Click **"Change Password"**
4. **Remember your new password!**

#### **Logout**
Click **"Logout"** button in header to exit admin panel

---

## 🛠️ Technical Implementation

### **Files Created/Modified:**

1. **`src/screens/AdminDashboard.jsx`** ⭐ NEW
   - Complete admin dashboard component
   - User management interface
   - Statistics display
   - Edit/Delete functionality

2. **`src/screens/Signin.jsx`** ✏️ MODIFIED
   - Added login type toggle (User/Admin)
   - Admin authentication logic
   - Session management

3. **`src/routes/Navigation.jsx`** ✏️ MODIFIED
   - Added `/admin` route
   - Admin dashboard routing

---

## 🔒 Security Features

### **Authentication**
- Admin credentials stored securely in localStorage
- Password can be changed by admin
- Session-based authentication
- Automatic redirect if not authenticated

### **Password Management**
- Default password: `12345678sg`
- Custom password stored in: `localStorage.getItem("adminPassword")`
- Minimum 8 characters required
- Can be changed from dashboard

### **Access Control**
- Admin routes protected
- Redirects to login if not authenticated
- Session persistence

---

## 📊 Dashboard Features

### **Statistics Cards**
- **Total Users**: Count of all registered users
- **Online Users**: Currently active users
- **Offline Users**: Inactive users

### **User Table Columns**
1. **User**: Avatar + Name + Status message
2. **Email**: User's email address
3. **Status**: Online/Offline badge
4. **Actions**: Edit & Delete buttons

### **Interactive Features**
- ✅ Real-time data from Firestore
- ✅ Search/filter capabilities
- ✅ Responsive design
- ✅ Loading states
- ✅ Error handling
- ✅ Confirmation dialogs

---

## 🎨 Design

### **Color Scheme**
- **Primary**: Indigo (#4F46E5) & Purple (#9333EA)
- **Success**: Green (#10B981)
- **Danger**: Red (#EF4444)
- **Neutral**: Gray (#6B7280)

### **Layout**
- **Header**: Gradient with logo, stats, and actions
- **Content**: Responsive table with user data
- **Modals**: Centered overlays for edit/password change

---

## 🔧 Configuration

### **Admin Email**
To change admin email, modify in `src/screens/Signin.jsx`:
```javascript
const adminEmail = "satendragoshwamii@gmail.com";
```

### **Default Password**
To change default password, modify in `src/screens/Signin.jsx`:
```javascript
const storedPassword = localStorage.getItem("adminPassword") || "12345678sg";
```

---

## 📱 Responsive Design

### **Desktop (≥768px)**
- Full table layout
- All columns visible
- Expanded statistics

### **Mobile (<768px)**
- Stacked cards layout
- Scrollable table
- Condensed information

---

## ⚠️ Important Notes

1. **Password Security**
   - Change default password immediately
   - Use strong passwords (8+ characters)
   - Don't share admin credentials

2. **User Deletion**
   - Deleting users is **permanent**
   - User data cannot be recovered
   - Always confirm before deleting

3. **Email Changes**
   - Changing user email doesn't update Firebase Auth
   - Only updates Firestore database
   - User may need to re-login

4. **Session Management**
   - Admin session stored in localStorage
   - Logout clears session
   - No automatic session expiry

---

## 🚀 Future Enhancements

Possible improvements:
- [ ] Role-based permissions
- [ ] Activity logs
- [ ] User search and filtering
- [ ] Bulk actions
- [ ] Export user data
- [ ] Email notifications
- [ ] Password reset emails
- [ ] Two-factor authentication
- [ ] Session timeout
- [ ] Audit trail

---

## 🐛 Troubleshooting

### **Can't Login as Admin**
- Check email is exactly: `satendragoshwamii@gmail.com` (with double 'i')
- Check password (default: `12345678sg`)
- Make sure you're on the "Admin Login" tab
- Clear browser cache and try again
- Check browser console for debug messages

### **Dashboard Not Loading**
- Check if `/admin` route is accessible
- Verify admin authentication in localStorage
- Check browser console for errors

### **Can't Edit Users**
- Check Firestore permissions
- Verify user document exists
- Check browser console for errors

### **Can't Delete Users**
- Confirm deletion dialog appears
- Check Firestore permissions
- Verify network connection

---

## 📞 Support

For issues or questions:
- Email: satendragoshwamii@gmail.com
- GitHub: @satendravoice

---

**VartaApp Admin System - Secure & Powerful User Management** 🔐

*Developed by [Satendra Goswami](https://www.instagram.com/satendragoswamii)*  
*VartaApp © 2025*
