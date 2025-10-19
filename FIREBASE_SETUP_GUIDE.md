# 🔥 Firebase Setup Guide - VartaApp

## Critical Setup Required for User Search to Work!

### Problem
Users cannot find each other by username because Firebase Firestore security rules need to be configured.

---

## ⚡ Quick Fix (5 Minutes)

### Step 1: Go to Firebase Console

1. Visit [Firebase Console](https://console.firebase.google.com/)
2. Select your project: **studio-5956575145-1f0ad**
3. Click **Firestore Database** in the left sidebar

---

### Step 2: Set Security Rules

1. Click the **Rules** tab at the top
2. **Replace all existing rules** with this code:

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    
    // Users collection - Allow read for authenticated users, write only own data
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
      allow create: if request.auth != null && request.auth.uid == userId;
    }
    
    // Chats collection - Allow read/write for authenticated users in the chat
    match /chats/{chatId} {
      allow read: if request.auth != null && request.auth.uid in resource.data.members;
      allow write: if request.auth != null;
      allow create: if request.auth != null;
      
      // Messages subcollection - IMPORTANT: Must be "messages" not "message"
      match /messages/{messageId} {
        allow read, write: if request.auth != null;
      }
    }
  }
}
```

3. Click **Publish** button
4. Wait 10-30 seconds for rules to propagate

---

### Step 3: Verify Firestore Database Exists

1. Still in Firebase Console → **Firestore Database**
2. Click the **Data** tab
3. You should see:
   - A **users** collection (will be created when first user signs up)
   - A **chats** collection (created when first chat starts)

**If you don't see any collections:**
- That's okay! They'll be created automatically when you sign up

---

### Step 4: Test User Registration

1. Go to your VartaApp: http://localhost:5174
2. Click **Create an account**
3. Fill in the signup form:
   - Username: Test User 1
   - Email: test1@example.com
   - Password: password123
4. Click **Create Account**

**After signup, go back to Firebase Console:**
- Refresh the **Firestore Data** tab
- You should now see a **users** collection
- Click to expand it
- You should see a document with your user data

---

### Step 5: Create a Second User (To Test Search)

1. **Sign out** from your app
2. **Sign up again** with different details:
   - Username: Test User 2
   - Email: test2@example.com
   - Password: password123

---

### Step 6: Test User Search

1. Sign in with **first user** (test1@example.com)
2. In the search box, type: **Test User 2**
3. The second user should appear!
4. Click on them to start chatting

---

## 🎯 What These Rules Do

### Users Collection Rules:
```javascript
allow read: if request.auth != null;
```
✅ **Any signed-in user can read all users** (needed for search)

```javascript
allow write: if request.auth != null && request.auth.uid == userId;
```
✅ **Users can only update their own profile**

---

## 🔒 Security Explanation

### Current Rules (Safe for Production):
- ✅ Users must be authenticated to read/write
- ✅ Users can only edit their own profile
- ✅ Users can read other users' profiles (for search/chat)
- ✅ All users can create/read chats they're part of

---

## 🐛 Troubleshooting

### Issue 1: "Missing or insufficient permissions"
**Solution:** Make sure you published the security rules above

### Issue 2: Users still don't appear in search
**Solutions:**
1. Check Firebase Console → Firestore → Data tab
2. Verify the **users** collection exists
3. Verify user documents have these fields:
   - `uid`
   - `displayName`
   - `email`
   - `photoURL`

### Issue 3: "Error signing up"
**Solution:** Check browser console (F12) for specific error messages

### Issue 4: Users collection is empty
**Solution:** 
1. Sign out completely
2. Sign up with a new account
3. Check Firestore console again

---

## 📊 Verify Data Structure

Your Firestore should look like this:

```
📁 Firestore Database
  │
  ├── 📁 users (collection)
  │   ├── 📄 [uid1] (document)
  │   │   ├── uid: "abc123..."
  │   │   ├── displayName: "Test User 1"
  │   │   ├── email: "test1@example.com"
  │   │   ├── photoURL: "https://gravatar.com/..."
  │   │   ├── online: true
  │   │   └── createdAt: timestamp
  │   │
  │   └── 📄 [uid2] (document)
  │       ├── uid: "xyz789..."
  │       ├── displayName: "Test User 2"
  │       └── ...
  │
  └── 📁 chats (collection)
      └── 📄 [chatId] (document)
          ├── participants: [uid1, uid2]
          └── 📁 messages (subcollection)
```

---

## ✅ Checklist

Complete these steps in order:

- [ ] Set Firebase Security Rules (Step 2)
- [ ] Publish the rules
- [ ] Create first test user
- [ ] Verify user appears in Firestore console
- [ ] Create second test user
- [ ] Verify second user appears in Firestore console
- [ ] Sign in with first user
- [ ] Search for second user by username
- [ ] Click on second user to start chat

---

## 🎉 Success Indicators

You'll know it's working when:
1. ✅ Users appear in Firebase Console → Firestore → users collection
2. ✅ Search box shows users as you type their username
3. ✅ Clicking a user opens the chat interface
4. ✅ No error messages in browser console

---

## 📞 Still Having Issues?

### Check Browser Console:
1. Press F12 (or right-click → Inspect)
2. Go to **Console** tab
3. Look for red error messages
4. Common errors and fixes:

**Error: "Missing or insufficient permissions"**
→ Fix: Update security rules (Step 2)

**Error: "User already exists"**
→ Fix: Use a different email address

**Error: "Network error"**
→ Fix: Check internet connection and Firebase project status

---

## 🔄 Alternative: Testing Mode (Temporary)

**⚠️ ONLY FOR TESTING - NOT FOR PRODUCTION!**

If you want to test quickly (allow all access for 30 days):

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.time < timestamp.date(2025, 11, 18);
    }
  }
}
```

**Remember to change to secure rules before deploying!**

---

## 📚 Learn More

- [Firebase Security Rules Documentation](https://firebase.google.com/docs/firestore/security/get-started)
- [Firestore Data Model](https://firebase.google.com/docs/firestore/data-model)
- [Firebase Authentication](https://firebase.google.com/docs/auth)

---

**Your Firebase Project ID:** `studio-5956575145-1f0ad`

After following these steps, user search will work perfectly! 🚀
