// 🧾 Parcel এর সাথে দেওয়ার invoice — নতুন window এ খুলে print
// একসাথে কয়েকটা order দিলে প্রতিটা আলাদা page এ
const SHOP = {
  name: import.meta.env.VITE_SHOP_NAME || "WowkartBD",
  phone: import.meta.env.VITE_SHOP_PHONE || "",
  website: import.meta.env.VITE_SHOP_WEBSITE || "www.wowkartbd.com",
  address: import.meta.env.VITE_SHOP_ADDRESS || "",
};

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const tk = (n) => `৳${Number(n || 0).toLocaleString("en-IN")}`;

const invoiceHtml = (o) => {
  const info = o.deliveryInfo || {};
  const id = String(o._id).slice(-8).toUpperCase();
  const subtotal = o.subtotal ?? (o.items || []).reduce((s, i) => s + i.price * (i.quantity || 1), 0);
  const due = o.isPaid ? 0 : o.totalAmount;
  const address = [info.buildingNo, info.address, info.landmark, info.area, info.city, info.region].filter(Boolean).join(", ");

  return `
<section class="inv">
  <header>
    <div>
      <h1>${esc(SHOP.name)}</h1>
      <p>${[SHOP.website, SHOP.phone, SHOP.address].filter(Boolean).map(esc).join(" · ")}</p>
    </div>
    <div class="right">
      <h2>INVOICE</h2>
      <p><b>#${esc(id)}</b></p>
      <p>${new Date(o.createdAt).toLocaleDateString("en-GB")}</p>
      ${o.tracking_code ? `<p>Tracking: <b>${esc(o.tracking_code)}</b></p>` : ""}
    </div>
  </header>

  <div class="to">
    <p class="label">প্রাপক</p>
    <p class="name">${esc(info.fullName)}</p>
    <p class="phone">${esc(info.phoneNumber)}</p>
    <p>${esc(address)}</p>
  </div>

  <table>
    <thead><tr><th>#</th><th>Product</th><th class="c">Qty</th><th class="r">দাম</th><th class="r">মোট</th></tr></thead>
    <tbody>
      ${(o.items || [])
        .map(
          (i, n) => `<tr>
        <td>${n + 1}</td>
        <td>${esc(i.title)}${i.variantLabel || i.selectedColor ? `<br><small>${[i.variantLabel, i.selectedColor].filter(Boolean).map(esc).join(" · ")}</small>` : ""}</td>
        <td class="c">${esc(i.quantity || 1)}</td>
        <td class="r">${tk(i.price)}</td>
        <td class="r">${tk(i.price * (i.quantity || 1))}</td>
      </tr>`
        )
        .join("")}
    </tbody>
  </table>

  <div class="totals">
    <p><span>Subtotal</span><span>${tk(subtotal)}</span></p>
    <p><span>ডেলিভারি চার্জ</span><span>${o.deliveryFee ? tk(o.deliveryFee) : "ফ্রি"}</span></p>
    ${o.discount ? `<p><span>Coupon ছাড় ${o.coupon?.code ? `(${esc(o.coupon.code)})` : ""}</span><span>-${tk(o.discount)}</span></p>` : ""}
    <p class="grand"><span>মোট</span><span>${tk(o.totalAmount)}</span></p>
    <p class="due ${due ? "" : "paid"}"><span>${due ? "ক্যাশ অন ডেলিভারি — নিতে হবে" : "পরিশোধিত (Online)"}</span><span>${tk(due)}</span></p>
  </div>

  <footer>আমাদের থেকে কেনার জন্য ধন্যবাদ! কোনো সমস্যা হলে ${esc(SHOP.phone || SHOP.website)} এ যোগাযোগ করুন।</footer>
</section>`;
};

export function printInvoices(orders) {
  const list = (Array.isArray(orders) ? orders : [orders]).filter(Boolean);
  if (!list.length) return;

  const w = window.open("", "_blank", "width=820,height=1000");
  if (!w) {
    alert("Popup বন্ধ আছে — browser এ এই site এর popup চালু করুন");
    return;
  }

  w.document.write(`<!doctype html><html lang="bn"><head><meta charset="utf-8">
<title>Invoice ${list.length === 1 ? "#" + String(list[0]._id).slice(-8).toUpperCase() : `(${list.length})`}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: "Noto Sans Bengali", "Hind Siliguri", system-ui, sans-serif; color: #111; margin: 0; padding: 24px; font-size: 13px; }
  .inv { max-width: 720px; margin: 0 auto 32px; padding-bottom: 24px; page-break-after: always; }
  .inv:last-child { page-break-after: auto; }
  header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111; padding-bottom: 12px; }
  h1 { margin: 0; font-size: 22px; } h2 { margin: 0; font-size: 18px; letter-spacing: 2px; }
  header p { margin: 2px 0; color: #444; } .right { text-align: right; }
  .to { margin: 16px 0; padding: 12px; border: 1px solid #ccc; border-radius: 8px; }
  .to p { margin: 2px 0; } .label { font-size: 11px; color: #666; } .name { font-size: 16px; font-weight: 700; } .phone { font-size: 15px; font-weight: 700; }
  table { width: 100%; border-collapse: collapse; }
  th, td { padding: 8px 6px; border-bottom: 1px solid #ddd; text-align: left; vertical-align: top; }
  th { background: #f3f3f3; font-size: 12px; } small { color: #555; }
  .c { text-align: center; } .r { text-align: right; white-space: nowrap; }
  .totals { margin-left: auto; width: 300px; margin-top: 12px; }
  .totals p { display: flex; justify-content: space-between; margin: 4px 0; }
  .grand { font-size: 15px; font-weight: 700; border-top: 1px solid #111; padding-top: 6px; }
  .due { font-size: 16px; font-weight: 800; border: 2px solid #111; padding: 8px; border-radius: 6px; }
  .due.paid { border-style: dashed; }
  footer { margin-top: 24px; font-size: 11px; color: #555; text-align: center; }
  @media print { body { padding: 0; } .noprint { display: none; } }
  .noprint { text-align: center; margin-bottom: 16px; }
  .noprint button { font-size: 14px; padding: 8px 20px; cursor: pointer; }
</style></head><body>
<div class="noprint"><button onclick="window.print()">🖨️ Print</button></div>
${list.map(invoiceHtml).join("")}
<script>window.onload = () => setTimeout(() => window.print(), 300);<\/script>
</body></html>`);
  w.document.close();
}
