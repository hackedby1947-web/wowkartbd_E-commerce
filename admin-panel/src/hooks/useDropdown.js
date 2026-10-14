// import { useState, useEffect } from "react";

// export default function useDropdown() {
//   const [openId, setOpenId] = useState(null);

//   const toggle = (id) => {
//     setOpenId((prev) => (prev === id ? null : id));
//   };

//   const close = () => setOpenId(null);

//   useEffect(() => {
//     const handleEsc = (e) => {
//       if (e.key === "Escape") close();
//     };

//     document.addEventListener("keydown", handleEsc);
//     return () => document.removeEventListener("keydown", handleEsc);
//   }, []);

//   return { openId, toggle, close };
// }


import { useState, useEffect, useRef } from "react";

export default function useDropdown() {

  const [openId, setOpenId] = useState(null);
  const dropdownRef = useRef(null);

  const toggle = (id) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  const close = () => setOpenId(null);

  useEffect(() => {

    const handleEsc = (e) => {
      if (e.key === "Escape") close();
    };

    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        close();
      }
    };

    document.addEventListener("keydown", handleEsc);
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("keydown", handleEsc);
      document.removeEventListener("mousedown", handleClickOutside);
    };

  }, []);

  return { openId, toggle, close, dropdownRef };
}