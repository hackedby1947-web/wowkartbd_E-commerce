// import { Navigate } from "react-router-dom";

// const ProtectedRoute = ({ children }) => {
//   const token = localStorage.getItem("token");

//   if (!token) {
//     return <Navigate to="/login" replace />;
//   }

//   return children;
// };

// export default ProtectedRoute;

import { Navigate } from "react-router-dom";

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem("token");

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // ✅ আগে check করি, JSX try/catch এর বাইরে
  let isExpired = false;
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    const now = Math.floor(new Date().getTime() / 1000);
    isExpired = payload.exp < now;
  } catch {
    isExpired = true;
  }

  // ✅ JSX try/catch এর বাইরে
  if (isExpired) {
    localStorage.removeItem("token");
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;