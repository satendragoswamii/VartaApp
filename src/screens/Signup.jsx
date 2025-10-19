import React, { useState } from "react";
import { useFormik } from "formik";
import { object, string } from "yup";
import { NavLink, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { FaUser, FaEnvelope, FaLock, FaEye, FaEyeSlash, FaComments } from "react-icons/fa";
import CryptoJS from "crypto-js";

import { addUser } from "../features/usersSlice";

import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { auth } from "../firebase";

const schema = object({
    username: string().required("Username is required"),
    email: string().required("Email is required").email("Invalid email"),
    password: string().required("Password is required").min(8, "At least 8 characters"),
});

function Signup() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [avatarPreview, setAvatarPreview] = useState(null);
    const formik = useFormik({
        initialValues: {
            username: "",
            email: "",
            password: "",
        },
        validationSchema: schema,
        onSubmit: async (values) => {
            setIsLoading(true);
            try {
                const userCredential = await createUserWithEmailAndPassword(
                    auth,
                    values.email,
                    values.password
                );

                // Generate Gravatar URL from email
                const emailHash = CryptoJS.MD5(values.email.toLowerCase().trim()).toString();
                const gravatarUrl = `https://www.gravatar.com/avatar/${emailHash}?d=identicon&s=200`;

                await updateProfile(userCredential.user, {
                    displayName: values.username,
                    photoURL: gravatarUrl
                });

                // ✅ Dispatch Redux thunk instead of calling setDoc here
                dispatch(addUser({
                    uid: userCredential.user.uid,
                    displayName: values.username,
                    email: values.email,
                    photoURL: gravatarUrl
                }));

                navigate("/");
            } catch (error) {
                console.error("❌ Error signing up:", error.message);
            } finally {
                setIsLoading(false);
            }

            formik.resetForm();
        },
    });

    const { errors, values, touched, handleChange, handleBlur } = formik;

    // Update avatar preview when email changes
    const handleEmailChange = (e) => {
        handleChange(e);
        if (e.target.value && e.target.value.includes('@')) {
            const emailHash = CryptoJS.MD5(e.target.value.toLowerCase().trim()).toString();
            setAvatarPreview(`https://www.gravatar.com/avatar/${emailHash}?d=identicon&s=200`);
        }
    };

    return (
        <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 p-4">
            {/* Animated Background Orbs */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-white/10 rounded-full blur-3xl animate-pulse"></div>
                <div className="absolute bottom-1/4 left-1/4 w-96 h-96 bg-pink-300/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
            </div>

            {/* Signup Card */}
            <div className="relative w-full max-w-md">
                {/* Glass Effect Card */}
                <div className="bg-white/95 backdrop-blur-xl shadow-2xl rounded-3xl p-8 md:p-10 border border-white/20 max-h-[90vh] overflow-y-auto">
                    {/* Logo & Title */}
                    <div className="flex flex-col items-center mb-6">
                        <div className="w-20 h-20 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg transform hover:scale-105 transition-transform duration-300">
                            <FaComments className="text-white text-4xl" />
                        </div>
                        <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-2">
                            Join VartaApp
                        </h1>
                        <p className="text-gray-500 text-sm">Create your account to start chatting</p>
                    </div>

                    <form className="space-y-4" onSubmit={formik.handleSubmit}>
                        {/* Username Input */}
                        <div className="relative">
                            <label className="text-sm font-semibold text-gray-700 mb-2 block">
                                Username
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                    <FaUser className="text-gray-400" />
                                </div>
                                <input
                                    className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all duration-200 hover:bg-gray-100"
                                    type="text"
                                    name="username"
                                    placeholder="Choose a username"
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    value={values.username}
                                />
                            </div>
                            {touched.username && errors.username && (
                                <p className="text-red-500 text-xs mt-1.5 ml-1 flex items-center gap-1">
                                    <span>⚠</span> {errors.username}
                                </p>
                            )}
                        </div>

                        {/* Email Input */}
                        <div className="relative">
                            <label className="text-sm font-semibold text-gray-700 mb-2 block">
                                Email Address
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                    <FaEnvelope className="text-gray-400" />
                                </div>
                                <input
                                    className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all duration-200 hover:bg-gray-100"
                                    type="email"
                                    name="email"
                                    placeholder="you@example.com"
                                    onChange={handleEmailChange}
                                    onBlur={handleBlur}
                                    value={values.email}
                                />
                            </div>
                            {touched.email && errors.email && (
                                <p className="text-red-500 text-xs mt-1.5 ml-1 flex items-center gap-1">
                                    <span>⚠</span> {errors.email}
                                </p>
                            )}
                        </div>

                        {/* Password Input */}
                        <div className="relative">
                            <label className="text-sm font-semibold text-gray-700 mb-2 block">
                                Password
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                    <FaLock className="text-gray-400" />
                                </div>
                                <input
                                    className="w-full pl-12 pr-12 py-3.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all duration-200 hover:bg-gray-100"
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    placeholder="••••••••"
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    value={values.password}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                                >
                                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                                </button>
                            </div>
                            {touched.password && errors.password && (
                                <p className="text-red-500 text-xs mt-1.5 ml-1 flex items-center gap-1">
                                    <span>⚠</span> {errors.password}
                                </p>
                            )}
                        </div>

                        {/* Avatar Preview */}
                        {avatarPreview && (
                            <div className="flex flex-col items-center p-4 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl border border-indigo-200">
                                <p className="text-sm font-semibold text-gray-700 mb-3">Your Avatar Preview</p>
                                <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-lg ring-2 ring-indigo-200">
                                    <img
                                        src={avatarPreview}
                                        alt="Avatar preview"
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                <p className="text-xs text-gray-500 mt-3 text-center">
                                    Powered by Gravatar - Your avatar is linked to your email
                                </p>
                            </div>
                        )}

                        {/* Sign Up Button */}
                        <button
                            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold rounded-xl py-3.5 mt-6 transform transition-all duration-200 hover:scale-[1.02] hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2"
                            type="submit"
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <>
                                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    <span>Creating account...</span>
                                </>
                            ) : (
                                "Create Account"
                            )}
                        </button>

                        {/* Divider */}
                        <div className="relative my-6">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-gray-200"></div>
                            </div>
                            <div className="relative flex justify-center text-sm">
                                <span className="px-4 bg-white text-gray-500">Already have an account?</span>
                            </div>
                        </div>

                        {/* Login Link */}
                        <NavLink
                            to="/login"
                            className="block text-center text-indigo-600 hover:text-indigo-700 font-semibold text-sm transition-colors duration-200 hover:underline"
                        >
                            Sign in instead
                        </NavLink>
                    </form>
                </div>

                {/* Footer Text */}
                <p className="text-center text-white/80 text-xs mt-6">
                    By creating an account, you agree to our Terms of Service and Privacy Policy
                </p>
            </div>
        </div>
    );
}

export default Signup;
