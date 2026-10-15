import React, { useState } from "react";
import { Mail, Phone, MapPin, Send, Facebook, Instagram, Youtube } from "lucide-react";
import toast from "react-hot-toast";
import api from "../api";

const Contact = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const loadingToast = toast.loading("বার্তা পাঠানো হচ্ছে...");

    try {
      await api.post("/api/tickets", formData);
      toast.success("আপনার বার্তা সফলভাবে পৌঁছেছে! ✅", { id: loadingToast });
      setFormData({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      if (err.response?.status === 409) {
        toast.error(err.response.data.message, { id: loadingToast, duration: 5000 });
      } else {
        const message = err.response?.data?.message || "সার্ভারের সাথে সংযোগ হচ্ছে না!";
        toast.error(message, { id: loadingToast });
      }
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <div className="bg-[#FBF4EC] min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-14">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#022043]">
            আমাদের সাথে যোগাযোগ করুন
          </h2>
          <div className="mx-auto mt-3 h-1 w-16 rounded-full bg-[#FC6701]" />
          <p className="mt-5 text-base text-gray-600 max-w-2xl mx-auto">
            আপনার কোনো প্রশ্ন বা মতামত থাকলে আমাদের জানান। আমাদের টিম দ্রুত আপনার সাথে যোগাযোগ করবে।
          </p>
        </div>

        {/* Main Card */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-0 bg-white rounded-2xl shadow-lg overflow-hidden border border-[#F3E6DA]">
          {/* Contact Form */}
          <div className="p-8 sm:p-10">
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    আপনার নাম
                  </label>
                  <input
                    type="text"
                    name="name"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-[#FBF4EC]/50 focus:ring-2 focus:ring-[#FC6701] focus:border-transparent outline-none transition-all"
                    placeholder="নাম লিখুন"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    ইমেইল ঠিকানা
                  </label>
                  <input
                    type="email"
                    name="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-[#FBF4EC]/50 focus:ring-2 focus:ring-[#FC6701] focus:border-transparent outline-none transition-all"
                    placeholder="Email@example.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  বিষয় (Subject)
                </label>
                <input
                  type="text"
                  name="subject"
                  required
                  value={formData.subject}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-[#FBF4EC]/50 focus:ring-2 focus:ring-[#FC6701] focus:border-transparent outline-none transition-all"
                  placeholder="কী বিষয়ে জানতে চান?"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  বার্তা
                </label>
                <textarea
                  name="message"
                  required
                  rows="5"
                  value={formData.message}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-[#FBF4EC]/50 focus:ring-2 focus:ring-[#FC6701] focus:border-transparent outline-none transition-all resize-none"
                  placeholder="আপনার বার্তাটি এখানে লিখুন..."
                />
              </div>

              <button
                type="submit"
                className="w-full bg-[#FC6701] hover:bg-[#e05a00] text-white font-semibold py-3.5 rounded-xl flex items-center justify-center gap-2 active:scale-[0.98] transition-all shadow-md"
              >
                মেসেজ পাঠান <Send size={18} />
              </button>
            </form>
          </div>

          {/* Contact Information */}
          <div className="bg-[#022043] p-8 sm:p-10 text-white flex flex-col justify-between">
            <div>
              <h3 className="text-xl font-bold mb-8">যোগাযোগের তথ্য</h3>

              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="bg-white/10 p-3 rounded-xl shrink-0">
                    <Phone size={20} className="text-[#FC6701]" />
                  </div>
                  <div>
                    <p className="text-gray-300 text-sm">কল করুন</p>
                    <p className="font-semibold mt-0.5">+8801304895262</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="bg-white/10 p-3 rounded-xl shrink-0">
                    <Mail size={20} className="text-[#FC6701]" />
                  </div>
                  <div>
                    <p className="text-gray-300 text-sm">ইমেইল করুন</p>
                    <p className="font-semibold mt-0.5">info@wowkartbd.com</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="bg-white/10 p-3 rounded-xl shrink-0">
                    <MapPin size={20} className="text-[#FC6701]" />
                  </div>
                  <div>
                    <p className="text-gray-300 text-sm">অফিস ঠিকানা</p>
                    <p className="font-semibold mt-0.5 leading-relaxed">
                      151/2, South Madartek, Sabujbagh, Dhaka
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Social Icons */}
            <div className="mt-12">
              <p className="text-gray-400 mb-4 uppercase tracking-widest text-xs font-semibold">
                Follow Us
              </p>
              <div className="flex gap-3">
                <a
                  href="https://www.facebook.com/profile.php?id=61592334600989"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#FC6701] flex items-center justify-center transition-colors"
                >
                  <Facebook size={18} />
                </a>
                <a
                  href="https://www.instagram.com/wowkartbd/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#FC6701] flex items-center justify-center transition-colors"
                >
                  <Instagram size={18} />
                </a>
                <a
                  href="https://www.youtube.com/@WowKartbd"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#FC6701] flex items-center justify-center transition-colors"
                >
                  <Youtube size={18} />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;