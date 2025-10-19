import React, { useState } from "react";
import { useFormik } from "formik";
import { object, string } from "yup";
import { useNavigate, NavLink } from "react-router-dom";
import { FaEnvelope, FaLock, FaEye, FaEyeSlash, FaComments } from "react-icons/fa";

import { signInWithEmailAndPassword, signInWithPopup } from "firebase/auth";
import { auth, googleProvider, db } from "../firebase";
import { addUser } from "../features/usersSlice";
import { useDispatch } from "react-redux";
import { doc, getDoc } from "firebase/firestore";
import CryptoJS from "crypto-js";

const schema = object({
  email: string().required("Email is required").email("Invalid email"),
  password: string().required("Password is required"),
});

function Signin() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loginType, setLoginType] = useState("user"); // "user" or "admin"
  
  const formik = useFormik({
    initialValues: { email: "", password: "" },
    validationSchema: schema,
    onSubmit: async (values, { setSubmitting, setErrors }) => {
      setIsLoading(true);
      try {
        // Admin login check
        if (loginType === "admin") {
          const storedPassword = localStorage.getItem("adminPassword") || "12345678sg";
          const adminEmail = "satendragoshwamii@gmail.com";
          
          console.log("Admin Login Attempt:");
          console.log("Entered Email:", values.email);
          console.log("Expected Email:", adminEmail);
          console.log("Entered Password:", values.password);
          console.log("Expected Password:", storedPassword);
          
          if (values.email.trim().toLowerCase() === adminEmail.toLowerCase() && values.password === storedPassword) {
            // Store admin session
            localStorage.setItem("adminAuth", "true");
            localStorage.setItem("adminEmail", values.email);
            navigate("/admin");
          } else {
            setErrors({ general: "Invalid admin credentials. Please check email and password." });
          }
        } else {
          // Regular user login
          const userCredential = await signInWithEmailAndPassword(auth, values.email, values.password);
          console.log(userCredential.user);
          navigate("/");
        }
      } catch (error) {
        setErrors({ general: error.message });
      } finally {
        setSubmitting(false);
        setIsLoading(false);
      }
    },
  });

  const handleGoogleLogin = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;

      // Check if user exists in Firestore
      const userDoc = await getDoc(doc(db, "users", user.uid));

      if (!userDoc.exists()) {
        // New user - add to Firestore
        const emailHash = CryptoJS.MD5(user.email.toLowerCase().trim()).toString();
        const gravatarUrl = user.photoURL || `https://www.gravatar.com/avatar/${emailHash}?d=identicon&s=200`;

        dispatch(addUser({
          uid: user.uid,
          displayName: user.displayName || user.email.split('@')[0],
          email: user.email,
          photoURL: gravatarUrl
        }));
      }

      console.log("✅ Google user:", user);
      navigate("/");
    } catch (error) {
      console.error("❌ Google login error:", error.message);
      formik.setErrors({ general: error.message });
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-slate-900 via-purple-900 to-indigo-900 p-4 relative overflow-hidden">
      {/* Animated Background - matching main app */}
      <div className="absolute inset-0 opacity-10">
        {/* Floating chat icons */}
        {[...Array(6)].map((_, i) => (
          <div
            key={`icon-${i}`}
            className="absolute animate-float"
            style={{
              top: Math.random() * 100 + '%',
              left: Math.random() * 100 + '%',
              animationDelay: Math.random() * 5 + 's'
            }}
          >
            <svg className="w-10 h-10 text-purple-300" fill="currentColor" viewBox="0 0 24 24">
              <path d="M20,2H4A2,2 0 0,0 2,4V22L6,18H20A2,2 0 0,0 22,16V4A2,2 0 0,0 20,2Z"/>
            </svg>
          </div>
        ))}
        
        {/* Particles */}
        {[...Array(20)].map((_, i) => (
          <div
            key={`particle-${i}`}
            className="absolute rounded-full bg-white"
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

      {/* Login Card */}
      <div className="relative w-full max-w-md z-10">
        {/* Glass Effect Card with cream theme */}
        <div className="bg-gradient-to-br from-[#FAF8F3]/95 to-[#FFF9F0]/95 backdrop-blur-xl shadow-2xl rounded-3xl p-8 md:p-10 border-2 border-purple-200/30">
          {/* Logo & Title */}
          <div className="flex flex-col items-center mb-8">
            <div className="w-20 h-20 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg transform hover:scale-105 transition-transform duration-300">
              <FaComments className="text-white text-4xl" />
            </div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent mb-2">
              VartaApp
            </h1>
            <p className="text-gray-600 text-sm">Sign in to continue chatting</p>
          </div>

          <form onSubmit={formik.handleSubmit} className="space-y-5">
            {/* Login Type Toggle */}
            <div className="flex gap-2 p-1 bg-gray-100 rounded-xl">
              <button
                type="button"
                onClick={() => setLoginType("user")}
                className={`flex-1 py-2.5 rounded-lg font-semibold text-sm transition-all duration-200 ${
                  loginType === "user"
                    ? "bg-white text-indigo-600 shadow-md"
                    : "text-gray-600 hover:text-gray-800"
                }`}
              >
                User Login
              </button>
              <button
                type="button"
                onClick={() => setLoginType("admin")}
                className={`flex-1 py-2.5 rounded-lg font-semibold text-sm transition-all duration-200 ${
                  loginType === "admin"
                    ? "bg-white text-indigo-600 shadow-md"
                    : "text-gray-600 hover:text-gray-800"
                }`}
              >
                Admin Login
              </button>
            </div>

            {/* Google Sign In Button - Added for user login */}
            {loginType === "user" && (
              <button
                type="button"
                onClick={handleGoogleLogin}
                className="w-full bg-white border border-gray-300 text-gray-700 font-semibold rounded-xl py-3.5 mt-2 flex items-center justify-center gap-3 hover:bg-gray-50 transition-colors duration-200 shadow-sm"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Sign in with Google
              </button>
            )}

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
                  type="email"
                  className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all duration-200 hover:bg-gray-100"
                  placeholder="you@example.com"
                  {...formik.getFieldProps("email")}
                />
              </div>
              {formik.touched.email && formik.errors.email && (
                <p className="text-red-500 text-xs mt-1.5 ml-1 flex items-center gap-1">
                  <span>⚠</span> {formik.errors.email}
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
                  type={showPassword ? "text" : "password"}
                  className="w-full pl-12 pr-12 py-3.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all duration-200 hover:bg-gray-100"
                  placeholder="••••••••"
                  {...formik.getFieldProps("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
              {formik.touched.password && formik.errors.password && (
                <p className="text-red-500 text-xs mt-1.5 ml-1 flex items-center gap-1">
                  <span>⚠</span> {formik.errors.password}
                </p>
              )}
            </div>

            {/* General Error */}
            {formik.errors.general && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-start gap-2">
                <span className="text-red-500 text-sm">⚠</span>
                <p className="text-red-600 text-sm flex-1">{formik.errors.general}</p>
              </div>
            )}

            {/* Sign In Button */}
            <button
              type="submit"
              className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold rounded-xl py-3.5 mt-6 transform transition-all duration-200 hover:scale-[1.02] hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2"
              disabled={formik.isSubmitting || isLoading}
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Signing in...</span>
                </>
              ) : (
                "Sign In"
              )}
            </button>

            {/* Divider */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-white text-gray-500">New to VartaApp?</span>
              </div>
            </div>

            {/* Sign Up Link */}
            <NavLink
              to="/signup"
              className="block text-center text-purple-600 hover:text-purple-700 font-semibold text-sm transition-colors duration-200 hover:underline"
            >
              Create an account
            </NavLink>
          </form>
        </div>

        {/* Footer Text */}
        <p className="text-center text-white/90 text-xs mt-6 drop-shadow-lg">
          By signing in, you agree to our Terms of Service and Privacy Policy
        </p>
      </div>
    </div>
  );
}

export default Signin;
