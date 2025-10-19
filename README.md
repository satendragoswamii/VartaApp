# 💬 VartaApp - Modern Chat Application

![GitHub repo size](https://img.shields.io/github/repo-size/satendravoice/vartaapp?color=blue)
![GitHub stars](https://img.shields.io/github/stars/satendravoice/vartaapp?style=social)
![GitHub forks](https://img.shields.io/github/forks/satendravoice/vartaapp?style=social)

🚀 A **stunning, professional** real-time chat application with **WhatsApp-inspired features** and a **unique gradient design**. Built with **React 19 + Firebase + Redux Toolkit**.

---

## ✨ Key Features

### 🎨 **Modern Professional UI**
* **Stunning Gradient Sidebar** – Beautiful purple/blue gradient with glassmorphism effects
* **Editable Status Messages** – Set your personal status visible to all users ⭐ NEW
* **Unread Message Badges** – Individual badges on each chat showing unread count ⭐ NEW
* **Glassmorphism Design** – Transparent cards with backdrop blur throughout
* **Custom Animations** – Smooth transitions and hover effects everywhere
* **Beautiful Welcome Screen** – Animated gradient icon when no chat is selected

### 💬 **Chat Features**
* 🔐 **Secure Authentication** – Email/Password + Google Sign-In
* ⚡ **Real-Time Messaging** – Instant updates with Firestore `onSnapshot`
* ✓✓ **Read Receipts** – ✓ sent, ✓✓ delivered, blue ✓✓ read
* ⌨️ **Typing Indicators** – See when someone is typing
* 😊 **Emoji Picker** – Full emoji support
* ⏰ **Message Timestamps** – Formatted time display
* ✏️ **Edit Messages** – 5-minute edit window
* 🗑️ **Delete Messages** – Remove your own messages
* 👥 **Group Chats** – Create and manage groups

### 👤 **User Features**
* 📝 **Edit Username** – Change display name anytime
* 🖼️ **Gravatar Avatars** – Profile pictures from email
* 🟢 **Online/Offline Status** – Real-time presence
* 🔒 **Privacy Controls** – Show/hide online status
* 📱 **Fully Responsive** – Perfect on mobile and desktop

---

## 🛠️ Tech Stack

* **Frontend:** React 19, Vite, React Router DOM
* **Styling:** Tailwind CSS with custom gradient themes
* **State Management:** Redux Toolkit
* **Backend:** Firebase Authentication, Firestore (real-time database)
* **Libraries:**
  * `emoji-picker-react` - Emoji selection
  * `date-fns` - Date formatting
  * `react-hot-toast` - Notifications
  * `react-icons` - Icon library
  * `crypto-js` - Gravatar MD5 hashing
  * `formik` + `yup` - Form validation

---

## 🎨 Design Highlights

### **Gradient Sidebar**
* Purple (#9333EA) → Blue (#2563EB) → Indigo (#4F46E5)
* Glassmorphism effects with backdrop blur
* Decorative animated background circles
* Custom scrollbar with smooth transitions

### **Modern Components**
* **Profile Header** - Large avatar, editable status, online indicator
* **Chat List** - Glassmorphism cards with unread badges
* **Search Bar** - Transparent with backdrop blur
* **Welcome Screen** - Animated gradient icon
* **Profile Modal** - Gradient theme throughout

### **Animations & Effects**
* Smooth 0.3s transitions on all interactions
* Hover effects on buttons and cards
* Slide-in animations for messages
* Pulsing gradient backgrounds

---

## ⚡ Installation & Setup

```bash
# Clone the repository
git clone https://github.com/satendravoice/vartaapp.git

# Navigate into the folder
cd vartaapp

# Install dependencies
npm install

# Start the development server
npm run dev
```

---

## 🏃‍♂️ How to Use

1. **Sign Up / Log In:**
   * Create account with email/password or use Google Sign-In
   * Avatar generated automatically via Gravatar

2. **Set Your Status:**
   * Click your status in the profile header to edit
   * Write anything you want - it's visible to all users

3. **Start Chatting:**
   * Search for users in the search bar
   * Click on any user to open a chat
   * Messages update in real-time

4. **Create Group Chats:**
   * Click the group icon in the header
   * Add members and start chatting

5. **Manage Your Profile:**
   * Click your avatar to open settings
   * Edit username, update profile picture
   * Toggle online status visibility

6. **Message Features:**
   * Type and press Enter to send
   * Click emoji icon for emoji picker
   * Edit messages within 5 minutes
   * Delete your own messages anytime
   * See read receipts and typing indicators

---

## 🎨 UI Features

### **Gradient Sidebar (420px)**
* **Profile Header:**
  * Large 64x64px avatar with online indicator
  * Editable personal status message ⭐
  * User name and email display
  * Smooth glassmorphism input when editing

* **Chat Section:**
  * "Chats" label with icon
  * New group and notification buttons
  * Unread count badge on notification icon

* **Chat List:**
  * Glassmorphism cards with backdrop blur
  * 56x56px avatars with online dots
  * Last message preview
  * Timestamps
  * Individual unread badges ⭐
  * Smooth hover glow effects

* **Search Bar:**
  * Transparent with backdrop blur
  * White text on gradient
  * Clear button

### **Chat Area**
* **Welcome Screen (No Chat Selected):**
  * Animated gradient icon
  * "VartaApp Web" gradient heading
  * Professional description
  * End-to-end encryption badge

* **Active Chat:**
  * WhatsApp-style message bubbles
  * Timestamps and read receipts
  * Typing indicators
  * Emoji picker
  * Modern input box

### **Profile Settings Modal**
* Gradient header (purple to blue)
* Glowing profile picture
* Gradient input fields
* Gradient buttons and toggle switch
* Enhanced shadows and rounded corners

### **Design Elements:**
* Smooth hover effects on all interactions
* Professional color scheme (Purple/Blue gradients)
* Custom scrollbar with transparency
* Icon integration throughout
* Fully responsive (desktop + mobile)

---

## 🔧 Configuration

Make sure to set up your Firebase credentials in the `.env` file:

```env
VITE_API_KEY="your-api-key"
VITE_AUTH_DOMAIN="your-auth-domain"
VITE_PROJECT_ID="your-project-id"
VITE_STORAGE_BUCKET="your-storage-bucket"
VITE_MESSAGING_SENDER_ID="your-sender-id"
VITE_APP_ID="your-app-id"
VITE_MEASUREMENT_ID="your-measurement-id" # Optional
```

---

## 📝 License

MIT License - feel free to use this project for learning or personal projects!

---

## 👨‍💻 Author

**Satendra Goswami** - Full Stack Developer

- 🐛 GitHub: [@satendravoice](https://github.com/satendravoice)
- 📧 Email: satendragoshwamii@gmail.com
- 📸 Instagram: [@satendragoswamii](https://www.instagram.com/satendragoswamii)

**VartaApp** - Built with ❤️ using React, Firebase & modern design principles

---

## 🙏 Acknowledgments

- Firebase for amazing backend services
- React team for the awesome framework
- Tailwind CSS for utility-first styling
- Redux Toolkit for state management
- The open-source community

---

## 📸 Screenshots

*Coming soon - Beautiful gradient UI with glassmorphism effects!*

---

## 🚀 Future Enhancements

- [ ] Voice messages
- [ ] File sharing
- [ ] Video calls
- [ ] Message reactions
- [ ] Pinned messages
- [ ] Dark mode
- [ ] Message search
- [ ] User blocking

---

**VartaApp © 2025 | Where conversations come alive!** 🎉
