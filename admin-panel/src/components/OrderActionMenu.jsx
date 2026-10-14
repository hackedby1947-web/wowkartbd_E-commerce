export default function OrderActionMenu({ order, updateStatus }) {

  return (
    <div className="absolute right-6 mt-2 w-36 bg-white border border-gray-100 rounded-xl shadow-lg z-20">

      {order.status === "pending" && (
        <>
          <button
            onClick={() => updateStatus(order._id, "processing")}
            className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
          >
            Processing
          </button>

          <button
            onClick={() => updateStatus(order._id, "cancelled")}
            className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50"
          >
            Cancel
          </button>
        </>
      )}

      {order.status === "processing" && (
        <>
          <button
            onClick={() => updateStatus(order._id, "shipped")}
            className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
          >
            Shipped
          </button>

          <button
            onClick={() => updateStatus(order._id, "cancelled")}
            className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50"
          >
            Cancel
          </button>
        </>
      )}

      {order.status === "shipped" && (
        <>
          <button
            onClick={() => updateStatus(order._id, "delivered")}
            className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
          >
            Delivered
          </button>

          <button
            onClick={() => updateStatus(order._id, "cancelled")}
            className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50"
          >
            Cancel
          </button>
        </>
      )}

      {order.status === "cancelled" && (
        <button
          onClick={() => updateStatus(order._id, "pending")}
          className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
        >
          Restart
        </button>
      )}

      {order.status === "delivered" && (
        <p className="text-xs text-center text-gray-400 py-2">
          No actions
        </p>
      )}

    </div>
  );
}