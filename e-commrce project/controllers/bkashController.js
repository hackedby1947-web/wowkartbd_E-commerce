import axios from "axios";
import dotenv from "dotenv";
import Order from "../models/Order.js";

// .env আগেই config/env.js এ load হয়েছে

const config = {
  baseURL: process.env.BKASH_BASE_URL,
  appKey: process.env.BKASH_APP_KEY,
  appSecret: process.env.BKASH_APP_SECRET,
  username: process.env.BKASH_USERNAME,
  password: process.env.BKASH_PASSWORD,
  callbackURL: process.env.BKASH_CALLBACK_URL,
  frontendURL: process.env.FRONTEND_URL,
};

let idToken = "";

const grantToken = async () => {
  const response = await axios.post(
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

  idToken = response.data.id_token;
};

export const initBkashPayment = async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (!idToken) {
      await grantToken();
    }

    const response = await axios.post(
      `${config.baseURL}/tokenized/checkout/create`,
      {
        mode: "0011",
        payerReference: order.userEmail || "guest",
        callbackURL: `${config.callbackURL}/${order._id}`,
        amount: order.totalAmount,
        currency: "BDT",
        intent: "sale",
        merchantInvoiceNumber: order._id.toString(),
      },
      {
        headers: {
          authorization: idToken,
          "x-app-key": config.appKey,
          "Content-Type": "application/json",
        },
      }
    );

    if (response.data?.bkashURL) {
      return res.json({ url: response.data.bkashURL });
    }

    return res.status(400).json({
      message: "bKash session failed",
      data: response.data,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.response?.data || error.message,
    });
  }
};

export const bkashCallback = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { paymentID, status } = req.query;

    if (status !== "success") {
      return res.redirect(`${config.frontendURL}/payment-fail`);
    }

    const executeResponse = await axios.post(
      `${config.baseURL}/tokenized/checkout/execute`,
      { paymentID },
      {
        headers: {
          authorization: idToken,
          "x-app-key": config.appKey,
          "Content-Type": "application/json",
        },
      }
    );

    const payload = executeResponse.data;

    const updatedOrder = await Order.findByIdAndUpdate(
      orderId,
      {
        paymentStatus: "Paid",
        isPaid: true,
        paidAt: new Date(),
        paymentMethod: "bKash",
        paymentDetails: {
          trxID: payload.trxID,
          paymentID: payload.paymentID,
        },
      },
      { new: true }
    );

    if (global.io) {
      global.io.to("admins").emit("order-updated", updatedOrder);
    }

    return res.redirect(`${config.frontendURL}/order-success/${orderId}`);
  } catch (error) {
    return res.redirect(`${config.frontendURL}/payment-error`);
  }
};

export const bkashFail = async (req, res) => {
  return res.redirect(`${config.frontendURL}/payment-fail`);
};

export const bkashCancel = async (req, res) => {
  return res.redirect(`${config.frontendURL}/payment-cancel`);
};