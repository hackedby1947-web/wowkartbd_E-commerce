import React from "react";

const PrivacyPolicy = () => {
  const lastUpdated = "October 21, 2026";

  return (
    <div className="bg-[#FBF4EC] min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto bg-white shadow-lg rounded-2xl overflow-hidden border border-[#F3E6DA]">
        {/* Header */}
        <div className="bg-[#022043] py-10 px-8 text-center">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Privacy Policy
          </h1>
          <p className="mt-2 text-gray-300 italic">Last Updated: {lastUpdated}</p>
        </div>

        <div className="p-8 sm:p-12 text-gray-700 leading-relaxed space-y-8">
          <section>
            <h2 className="text-xl sm:text-2xl font-bold text-[#022043] border-b-2 border-[#FC6701] pb-2 mb-4">
              1. Introduction
            </h2>
            <p>
              Welcome to <strong>WowkartBD</strong>. We value your privacy and are
              committed to protecting your personal data. This policy explains how
              we collect, use, and safeguard your information when you visit our
              website.
            </p>
          </section>

          <section>
            <h2 className="text-xl sm:text-2xl font-bold text-[#022043] border-b-2 border-[#FC6701] pb-2 mb-4">
              2. Information We Collect
            </h2>
            <p className="mb-3">
              We collect several types of information to provide and improve our
              service to you:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                <strong>Personal Data:</strong> Name, email address, phone number,
                and shipping address when you place an order.
              </li>
              <li>
                <strong>Usage Data:</strong> Information on how you access and use
                the website.
              </li>
              <li>
                <strong>Cookies:</strong> We use cookies to track activity and hold
                certain information to enhance your experience.
              </li>
              <li>
                <strong>Checkout Information:</strong> If you enter your name and phone
                number on the checkout page but do not complete the order, we may save
                this information along with the products in your cart, so that we can
                contact you to help complete your order. <em>(চেকআউটে নাম ও ফোন নম্বর
                দিয়ে অর্ডার শেষ না করলে, অর্ডার সম্পন্ন করতে সাহায্যের জন্য আমরা আপনার সাথে
                যোগাযোগ করতে পারি।)</em>
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl sm:text-2xl font-bold text-[#022043] border-b-2 border-[#FC6701] pb-2 mb-4">
              3. How We Use Your Information
            </h2>
            <p className="mb-3">
              WowkartBD uses the collected data for various purposes:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>To process and deliver your orders (electronic products, kitchen appliances, etc.).</li>
              <li>To provide customer support.</li>
              <li>To notify you about changes to our services or special offers.</li>
              <li>To monitor the usage of our website and prevent technical issues.</li>
              <li>To send order updates by SMS (order received, confirmed, delivered).</li>
              <li>To prevent fake orders, we may check a phone number&apos;s delivery history with our courier partners.</li>
              <li>To show relevant advertisements and measure their performance (see section 6).</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl sm:text-2xl font-bold text-[#022043] border-b-2 border-[#FC6701] pb-2 mb-4">
              4. Data Protection & Security
            </h2>
            <p>
              The security of your data is important to us. While no method of
              transmission over the Internet is 100% secure, we strive to use
              commercially acceptable means to protect your Personal Data,
              including secure hosting and encrypted payment integrations.
            </p>
          </section>

          <section>
            <h2 className="text-xl sm:text-2xl font-bold text-[#022043] border-b-2 border-[#FC6701] pb-2 mb-4">
              5. Third-Party Services
            </h2>
            <p>
              We may employ third-party companies (like courier services for
              delivery) to facilitate our service. These third parties have access
              to your Personal Data only to perform these tasks on our behalf and
              are obligated not to disclose it for any other purpose.
            </p>
            <p className="mt-3">
              These include courier services (such as Steadfast), SMS providers,
              payment services (such as bKash) and fraud-check services.
            </p>
          </section>

          <section>
            <h2 className="text-xl sm:text-2xl font-bold text-[#022043] border-b-2 border-[#FC6701] pb-2 mb-4">
              6. Advertising &amp; Analytics (Meta / Facebook, Google)
            </h2>
            <p className="mb-3">
              We use the Meta Pixel, Meta Conversions API and Google Analytics to
              understand how our website is used and to show our ads to people who may
              be interested in our products.
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                When you browse or place an order, information such as the products you
                viewed or bought, order value, and your phone number, name, email and city
                may be shared with Meta. Contact details are converted into a secure,
                unreadable code (hashed) before they are sent.
              </li>
              <li>
                We may upload our customer list (in hashed form) to Meta to show ads to
                existing customers or to find people similar to them.
              </li>
              <li>
                Meta and Google process this information under their own privacy policies.
                You can manage your ad preferences in your Facebook/Instagram settings.
              </li>
              <li>
                If you do not want your information to be used for advertising, contact us
                and we will remove you from our advertising lists.
              </li>
            </ul>
            <p className="mt-3 text-sm italic">
              (আমরা Facebook ও Google এর মাধ্যমে বিজ্ঞাপন দেখাই। আপনার ফোন নম্বর, নাম ও অর্ডারের তথ্য
              গোপন code আকারে Facebook এ পাঠানো হতে পারে। না চাইলে আমাদের জানান, আমরা মুছে দেব।)
            </p>
          </section>

          <section className="bg-[#FBF4EC] p-6 rounded-xl border-l-4 border-[#FC6701]">
            <h2 className="text-xl font-bold text-[#022043] mb-2">Contact Us</h2>
            <p>If you have any questions about this Privacy Policy, please contact us:</p>
            <p className="mt-2 font-medium">Email: info@wowkartbd.com</p>
            <p className="font-medium">Phone: +8801304895262</p>
            <p>
              Website:{" "}
              <a
                href="https://wowkartbd.com"
                className="text-[#FC6701] hover:underline"
              >
                wowkartbd.com
              </a>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;