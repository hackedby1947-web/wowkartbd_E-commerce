import axios from "axios";

const config = {
  baseURL: process.env.BKASH_BASE_URL,
  username: process.env.BKASH_USERNAME,
  password: process.env.BKASH_PASSWORD,
  appKey: process.env.BKASH_APP_KEY,
  appSecret: process.env.BKASH_APP_SECRET,
};

let idToken = "";

/* =======================
   1. GRANT TOKEN
======================= */
export const grantToken = async () => {
  try {
    const res = await axios.post(
      `${config.baseURL}/tokenized/checkout/token/grant`,
      {
        app_key: config.appKey,
        app_secret: config.appSecret,
      },
      {
        headers: {
          username: config.username,
          password: config.password,
          "Content-Type": "application/json",
        },
      }
    );

    idToken = res.data.id_token;

    if (!idToken) {
      throw new Error("bKash token not received");
    }

    return idToken;

  } catch (error) {
    console.log("TOKEN ERROR:", error.response?.data || error.message);
    throw error;
  }
};

/* =======================
   2. CREATE PAYMENT
======================= */
export const createPayment = async (amount, invoice, callbackURL) => {
  try {
    if (!idToken) await grantToken();

    const res = await axios.post(
      `${config.baseURL}/tokenized/checkout/create`,
      {
        mode: "0011",
        payerReference: invoice,
        callbackURL,
        amount,
        currency: "BDT",
        intent: "sale",
        merchantInvoiceNumber: invoice,
      },
      {
        headers: {
          authorization: idToken,
          "x-app-key": config.appKey,
        },
      }
    );

    return res.data;

  } catch (error) {
    console.log("CREATE PAYMENT ERROR:", error.response?.data || error.message);
    throw error;
  }
};

/* =======================
   3. EXECUTE PAYMENT
======================= */
export const executePayment = async (paymentID) => {
  try {
    const res = await axios.post(
      `${config.baseURL}/tokenized/checkout/execute`,
      { paymentID },
      {
        headers: {
          authorization: idToken,
          "x-app-key": config.appKey,
        },
      }
    );

    return res.data;

  } catch (error) {
    console.log("EXECUTE ERROR:", error.response?.data || error.message);
    throw error;
  }
};

/* =======================
   4. REFUND (optional)
======================= */
export const refundPayment = async (paymentID, amount, trxID, reason) => {
  try {
    const res = await axios.post(
      `${config.baseURL}/tokenized/checkout/payment/refund`,
      {
        paymentID,
        amount,
        trxID,
        sku: "refund",
        reason,
      },
      {
        headers: {
          authorization: idToken,
          "x-app-key": config.appKey,
        },
      }
    );

    return res.data;

  } catch (error) {
    console.log("REFUND ERROR:", error.response?.data || error.message);
    throw error;
  }
};