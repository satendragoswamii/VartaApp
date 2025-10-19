# 🔒 Firebase Storage Security Rules for VartaApp

## 📝 **Apply These Rules in Firebase Console**

### **Step 1: Go to Firebase Console**
1. Visit: https://console.firebase.google.com/
2. Select your project: **vartaapp-72d4b**
3. Click on **Build** → **Storage**
4. Click on **Rules** tab

---

### **Step 2: Copy and Paste These Rules**

```javascript
rules_version = '2';

service firebase.storage {
  match /b/{bucket}/o {
    
    // ==========================
    // CHAT FILES STORAGE
    // ==========================
    match /chat-files/{userId}/{fileName} {
      // Allow authenticated users to read any file
      allow read: if request.auth != null;
      
      // Allow users to upload files to their own folder
      allow write: if request.auth != null 
                   && request.auth.uid == userId  // User can only write to their own folder
                   && request.resource.size < 10 * 1024 * 1024  // Max 10MB file size
                   && request.resource.contentType.matches(
                        'image/.*|' +                           // All image types
                        'video/.*|' +                           // All video types
                        'application/pdf|' +                    // PDF files
                        'application/msword|' +                 // DOC files
                        'application/vnd.openxmlformats-officedocument.wordprocessingml.document|' + // DOCX
                        'application/vnd.ms-excel|' +           // XLS files
                        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'  // XLSX
                      );
      
      // Allow users to delete their own files
      allow delete: if request.auth != null 
                    && request.auth.uid == userId;
    }
    
    // ==========================
    // ADMIN ACCESS (Optional)
    // ==========================
    // Super admin can access all files
    match /{allPaths=**} {
      allow read, write: if request.auth != null 
                         && request.auth.token.email == 'satendragoshwamii@gmail.com';
    }
  }
}
```

---

### **Step 3: Click "Publish"**

After pasting the rules, click the **Publish** button in the Firebase Console.

---

## 🛡️ **Security Features Explained**

### **1. Authentication Required**
```javascript
allow read: if request.auth != null;
```
- Only logged-in users can read files
- Prevents public access to uploaded files

---

### **2. User Folder Isolation**
```javascript
allow write: if request.auth.uid == userId
```
- Users can only upload to their own folder
- Prevents users from uploading to other users' folders
- Path structure: `/chat-files/{userId}/{fileName}`

---

### **3. File Size Limit (10MB)**
```javascript
request.resource.size < 10 * 1024 * 1024
```
- Prevents large file uploads
- Saves storage costs
- Improves upload speed

**To change limit:**
- For 5MB: `5 * 1024 * 1024`
- For 20MB: `20 * 1024 * 1024`
- For 50MB: `50 * 1024 * 1024`

---

### **4. File Type Validation**
```javascript
request.resource.contentType.matches('image/.*|video/.*|...')
```

**Allowed types:**
- ✅ **Images**: All formats (JPEG, PNG, GIF, WebP, etc.)
- ✅ **Videos**: All formats (MP4, MOV, WebM, etc.)
- ✅ **PDF**: PDF documents
- ✅ **Word**: DOC, DOCX files
- ✅ **Excel**: XLS, XLSX files

**To add more types:**
```javascript
'application/vnd.ms-powerpoint|'  // PPT
'application/vnd.openxmlformats-officedocument.presentationml.presentation|'  // PPTX
'text/plain|'  // TXT files
'application/zip|'  // ZIP files
```

---

### **5. Delete Permission**
```javascript
allow delete: if request.auth.uid == userId;
```
- Users can delete their own uploaded files
- Useful for file management features

---

### **6. Super Admin Access**
```javascript
allow read, write: if request.auth.token.email == 'satendragoshwamii@gmail.com';
```
- Super admin can access all files
- Useful for moderation and support
- Change email to your admin email

---

## 🔐 **Production-Ready Security Rules (More Strict)**

For production, use these **more secure** rules:

```javascript
rules_version = '2';

service firebase.storage {
  match /b/{bucket}/o {
    
    // Helper function to check if user is authenticated
    function isAuthenticated() {
      return request.auth != null;
    }
    
    // Helper function to check if user owns the file
    function isOwner(userId) {
      return request.auth.uid == userId;
    }
    
    // Helper function to check file size
    function isValidSize() {
      return request.resource.size < 10 * 1024 * 1024; // 10MB
    }
    
    // Helper function to check file type
    function isValidFileType() {
      return request.resource.contentType.matches(
        'image/(jpeg|png|gif|webp)|' +
        'video/(mp4|quicktime|webm)|' +
        'application/(pdf|msword|vnd.openxmlformats-officedocument.wordprocessingml.document|vnd.ms-excel|vnd.openxmlformats-officedocument.spreadsheetml.sheet)'
      );
    }
    
    // Helper function to check if user is super admin
    function isSuperAdmin() {
      return request.auth.token.email == 'satendragoshwamii@gmail.com';
    }
    
    // Helper function to sanitize filename
    function hasValidFileName() {
      return resource.name.matches('[0-9]+_[a-zA-Z0-9._-]+');
    }
    
    // Chat files rules
    match /chat-files/{userId}/{fileName} {
      // Read: Allow authenticated users
      allow read: if isAuthenticated();
      
      // Write: Allow only file owner with valid file
      allow write: if isAuthenticated() 
                   && isOwner(userId)
                   && isValidSize()
                   && isValidFileType();
      
      // Delete: Allow only file owner or super admin
      allow delete: if isAuthenticated() 
                    && (isOwner(userId) || isSuperAdmin());
    }
    
    // Super admin access to all files
    match /{allPaths=**} {
      allow read, write: if isSuperAdmin();
    }
  }
}
```

---

## 📊 **Testing Security Rules**

### **Test in Firebase Console**

1. Go to **Storage** → **Rules** tab
2. Click **Simulator** button
3. Test different scenarios:

**Test 1: Upload File (Should Pass)**
```
Operation: write
Path: /chat-files/USER_UID_HERE/1234567890_test.jpg
Authentication: Authenticated user with uid = USER_UID_HERE
File type: image/jpeg
File size: 5MB
```

**Test 2: Upload Large File (Should Fail)**
```
Operation: write
Path: /chat-files/USER_UID_HERE/1234567890_large.jpg
Authentication: Authenticated user with uid = USER_UID_HERE
File type: image/jpeg
File size: 15MB  // Exceeds 10MB limit
```

**Test 3: Upload to Another User's Folder (Should Fail)**
```
Operation: write
Path: /chat-files/OTHER_USER_UID/1234567890_test.jpg
Authentication: Authenticated user with uid = USER_UID_HERE
```

---

## 🚨 **Common Issues & Solutions**

### **Issue 1: "storage/unauthorized" Error**

**Cause**: User not authenticated or rules not published

**Solution**:
1. Ensure user is logged in
2. Check if rules are published in Firebase Console
3. Verify user's `uid` matches folder name

---

### **Issue 2: "storage/quota-exceeded" Error**

**Cause**: Storage limit reached (1GB on free plan)

**Solution**:
1. Upgrade to Blaze (pay-as-you-go) plan
2. Delete old unused files
3. Reduce file size limits

---

### **Issue 3: Files Upload But Can't Download**

**Cause**: Read permission not set

**Solution**:
Add read permission:
```javascript
allow read: if request.auth != null;
```

---

### **Issue 4: "storage/canceled" Error**

**Cause**: Upload canceled or network error

**Solution**:
1. Check internet connection
2. Retry upload
3. Check if file size exceeds limit

---

## 🎯 **Best Practices**

### **1. Always Validate on Client Side Too**
```javascript
// In FileUploader.jsx
const MAX_FILE_SIZE = 10 * 1024 * 1024;
if (file.size > MAX_FILE_SIZE) {
  toast.error('File too large');
  return;
}
```

### **2. Use Meaningful File Names**
```javascript
const timestamp = Date.now();
const fileName = `${timestamp}_${sanitizedName}`;
```

### **3. Store File Metadata in Firestore**
```javascript
{
  url: downloadURL,
  name: file.name,
  type: file.type,
  size: file.size,
  uploadedBy: currentUser.uid,
  uploadedAt: new Date()
}
```

### **4. Clean Up Deleted Files**
When user deletes a message with file, also delete from Storage:
```javascript
import { ref, deleteObject } from 'firebase/storage';

const fileRef = ref(storage, fileData.storagePath);
await deleteObject(fileRef);
```

---

## 📈 **Monitoring & Analytics**

### **View Usage in Firebase Console**

1. Go to **Storage** → **Usage** tab
2. Check:
   - Total storage used
   - Download bandwidth
   - Operations count

### **Set Up Alerts**

1. Go to **Storage** → **Usage**
2. Click **Set up alerts**
3. Configure alerts for:
   - Storage limit reached (e.g., 800MB of 1GB)
   - Unusual activity (spike in uploads)

---

## 🔄 **Upgrading to Blaze Plan**

### **When to Upgrade?**
- Free plan: 1GB storage, 10GB/month download
- Upgrade when you exceed these limits

### **How to Upgrade?**
1. Go to Firebase Console
2. Click **Upgrade** in top menu
3. Select **Blaze Plan** (pay-as-you-go)
4. Add payment method

### **Cost Estimation:**
- Storage: $0.026/GB per month (~$0.03 for 1GB)
- Download: $0.12/GB (~$1.20 for 10GB)
- Very affordable for small to medium apps!

---

## ✅ **Rules Applied Checklist**

- [ ] Opened Firebase Console
- [ ] Navigated to Storage → Rules
- [ ] Copied security rules
- [ ] Pasted rules in editor
- [ ] Clicked "Publish" button
- [ ] Tested file upload in app
- [ ] Tested file download in app
- [ ] Verified file size limits work
- [ ] Verified file type restrictions work
- [ ] Set up usage alerts

---

## 📞 **Need Help?**

If you encounter any issues:
1. Check browser console for error messages
2. Test rules in Firebase Console Simulator
3. Verify authentication is working
4. Check Firebase Storage usage limits

**Contact:**
- Developer: Satendra Goswami
- Instagram: @satendragoswamii

---

**Last Updated**: 2025-10-18
**Status**: ✅ Ready to Apply
