// src/hooks/useVisitorTracker.js
//
// ⚠️ আগে এই hook প্রতিটি visitor এর জন্য socket connect করত এবং প্রতি page change এ
// /api/visitors/leave এ request পাঠাত — কিন্তু backend এ এই route বা "visitor_join"
// handler কোনোটাই নেই। ফলে প্রতি page এ একটা 404 request + অপ্রয়োজনীয় socket connection
// হচ্ছিল, যা website কে ধীর করছিল।
//
// Backend এ visitor tracking বানালে নিচের পুরনো code আবার চালু করতে পারো।
// Live chat (Message.jsx) নিজেই দরকার হলে socket connect করে, তাই chat এ কোনো সমস্যা হবে না।

export default function useVisitorTracker() {
  // intentionally empty
}
