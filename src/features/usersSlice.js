import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getDocs, setDoc, collection, doc, updateDoc } from "firebase/firestore";
import { db } from "../firebase";

export const fetchUsers = createAsyncThunk("fetchusers", async () => {
    const querySnapshot = await getDocs(collection(db, "users"));
    const usersList = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
    }));

    return usersList;
})

export const addUser = createAsyncThunk(
    "users/addUser",
    async ({ uid, displayName, email, photoURL }, { rejectWithValue }) => {
        try {
            await setDoc(doc(db, "users", uid), {
                uid,
                displayName,
                email,
                photoURL,
                status: "", // Personal status message
                online: true,
                lastSeen: new Date(),
                showOnlineStatus: true, // User preference to show/hide online status
                contacts: [], // Array of user IDs
                createdAt: new Date()
            });

            // return the user object so Redux can update state immediately
            return { uid, displayName, email, photoURL, status: "", online: true, showOnlineStatus: true, contacts: [] };
        } catch (error) {
            return rejectWithValue(error.message);
        }
    }
);

// Update user profile (username, photo, status)
export const updateUserProfile = createAsyncThunk(
    "users/updateProfile",
    async ({ uid, displayName, photoURL, status }, { rejectWithValue }) => {
        try {
            console.log("Starting updateUserProfile thunk");
            console.log("Parameters:", { uid, displayName, photoURL, status });
            
            // Validate inputs
            if (!uid) {
                const errorMsg = "User ID is required";
                console.error(errorMsg);
                return rejectWithValue({ message: errorMsg, code: 'missing-uid' });
            }
            
            // Ensure we have at least one field to update
            const hasDisplayName = displayName !== undefined;
            const hasPhotoURL = photoURL !== undefined;
            const hasStatus = status !== undefined;
            
            if (!hasDisplayName && !hasPhotoURL && !hasStatus) {
                const errorMsg = "At least one field (displayName, photoURL, or status) must be provided for update";
                console.warn(errorMsg);
                return rejectWithValue({ message: errorMsg, code: 'no-fields-to-update' });
            }
            
            const updateData = {};
            if (hasDisplayName) updateData.displayName = displayName;
            if (hasPhotoURL) updateData.photoURL = photoURL;
            if (hasStatus) updateData.status = status;
            
            console.log("Update data to send to Firestore:", updateData);
            
            const userDocRef = doc(db, "users", uid);
            console.log("Document reference:", userDocRef.path);
            
            // Perform the update
            console.log("Attempting to update document...");
            const result = await updateDoc(userDocRef, updateData);
            console.log("User profile updated successfully in Firestore:", result);
            
            return { uid, ...updateData };
        } catch (error) {
            console.error("Error in updateUserProfile thunk:");
            console.error("Error name:", error.name);
            console.error("Error message:", error.message);
            console.error("Error code:", error.code);
            console.error("Stack trace:", error.stack);
            console.error("User ID:", uid);
            console.error("Update data:", { displayName, photoURL, status });
            
            // More detailed error message
            let errorInfo = {
                message: 'Failed to update user profile',
                code: error.code || 'unknown-error'
            };
            
            // Handle common Firebase errors
            if (error.code) {
                switch (error.code) {
                    case 'permission-denied':
                        errorInfo.message = 'Permission denied: Cannot update user profile. This is likely due to Firestore security rules.';
                        errorInfo.suggestion = 'Please check your Firestore security rules to ensure users can update their own profiles.';
                        break;
                    case 'not-found':
                        errorInfo.message = 'User profile not found';
                        errorInfo.suggestion = 'The user profile document does not exist in Firestore.';
                        break;
                    case 'invalid-argument':
                        errorInfo.message = 'Invalid data provided for profile update';
                        errorInfo.suggestion = 'Check that the data being sent to Firestore is valid.';
                        break;
                    default:
                        errorInfo.message += ' (Code: ' + error.code + ')';
                }
            }
            
            if (error.message && !error.code) {
                errorInfo.message += ': ' + error.message;
            }
            
            return rejectWithValue(errorInfo);
        }
    }
);

// Update online status
export const updateOnlineStatus = createAsyncThunk(
    "users/updateOnlineStatus",
    async ({ uid, online, showOnlineStatus }, { rejectWithValue }) => {
        try {
            const updateData = {
                online,
                lastSeen: new Date()
            };
            if (showOnlineStatus !== undefined) {
                updateData.showOnlineStatus = showOnlineStatus;
            }

            await updateDoc(doc(db, "users", uid), updateData);
            return { uid, ...updateData };
        } catch (error) {
            return rejectWithValue(error.message);
        }
    }
);

// Add contact
export const addContact = createAsyncThunk(
    "users/addContact",
    async ({ currentUserId, contactUserId }, { rejectWithValue }) => {
        try {
            // Get current user's contacts
            const userRef = doc(db, "users", currentUserId);
            const contactRef = doc(db, "users", contactUserId);

            // Add to each other's contacts
            await updateDoc(userRef, {
                contacts: [...(await getDocs(userRef)).data()?.contacts || [], contactUserId]
            });

            return { currentUserId, contactUserId };
        } catch (error) {
            return rejectWithValue(error.message);
        }
    }
);

const initialState = {
    users: [],
    currentUser: {},
    selectedUser: {},
    status: "Pending...",
    error: null
}

const userSlice = createSlice({
    name: "users",
    initialState,
    reducers: {
        setCurrentUser: (state, action) => {
            state.currentUser = action.payload;
        },

        selectUser: (state, action) => {
            state.selectedUser = action.payload;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchUsers.pending, (state) => {
                state.status = "Pending...";
            })
            .addCase(fetchUsers.fulfilled, (state, action) => {
                state.status = "Sucess";
                state.users = action.payload;
            })
            .addCase(fetchUsers.rejected, (state, action) => {
                state.status = "failed";
                state.error = action.payload;
            });

        builder
            .addCase(addUser.pending, (state) => {
                state.status = "Adding user...";
            })
            .addCase(addUser.fulfilled, (state, action) => {
                state.status = "User added";
                state.users.push(action.payload);
            })
            .addCase(addUser.rejected, (state, action) => {
                state.status = "failed";
                state.error = action.payload;
            });

        // Update profile
        builder
            .addCase(updateUserProfile.fulfilled, (state, action) => {
                const { uid, displayName, photoURL, status } = action.payload;
                console.log("updateUserProfile fulfilled:", action.payload);
                const userIndex = state.users.findIndex(u => u.uid === uid);
                if (userIndex !== -1) {
                    if (displayName !== undefined) state.users[userIndex].displayName = displayName;
                    if (photoURL !== undefined) state.users[userIndex].photoURL = photoURL;
                    if (status !== undefined) state.users[userIndex].status = status;
                }
                // Update current user if it's them
                if (state.currentUser && state.currentUser.uid === uid) {
                    if (displayName !== undefined) state.currentUser.displayName = displayName;
                    if (photoURL !== undefined) state.currentUser.photoURL = photoURL;
                    if (status !== undefined) state.currentUser.status = status;
                }
            })
            .addCase(updateUserProfile.rejected, (state, action) => {
                console.error("updateUserProfile rejected:");
                console.error("Action payload:", action.payload);
                console.error("Action error:", action.error);
                
                // Handle enhanced error object
                if (action.payload && typeof action.payload === 'object') {
                    state.error = action.payload.message || action.payload.code || 'Failed to update profile';
                } else {
                    state.error = action.payload || action.error.message || 'Failed to update profile';
                }
            });

        // Update online status
        builder
            .addCase(updateOnlineStatus.fulfilled, (state, action) => {
                const { uid, online, showOnlineStatus, lastSeen } = action.payload;
                const userIndex = state.users.findIndex(u => u.uid === uid);
                if (userIndex !== -1) {
                    state.users[userIndex].online = online;
                    state.users[userIndex].lastSeen = lastSeen;
                    if (showOnlineStatus !== undefined) {
                        state.users[userIndex].showOnlineStatus = showOnlineStatus;
                    }
                }
            });
    },
})

export default userSlice.reducer;
export const { setCurrentUser, selectUser } = userSlice.actions;