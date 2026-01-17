const API_BASE = "http://localhost:8000";

// 🔴 CHANGE THIS ORDER ID EVERY TIME
const ORDER_ID = "order_m06tvjciyed";

const amountEl = document.getElementById("amount");
const statusEl = document.getElementById("status");
const methodEl = document.getElementById("method");

methodEl.addEventListener("change", () => {
  document.getElementById("upi-section").style.display =
    methodEl.value === "upi" ? "block" : "none";

  document.getElementById("card-section").style.display =
    methodEl.value === "card" ? "block" : "none";
});

// Load order details
async function loadOrder() {
  try {
    const res = await fetch(
      `${API_BASE}/api/v1/orders/${ORDER_ID}/public`
    );

    if (!res.ok) {
      throw new Error("Order not found");
    }

    const data = await res.json();

    amountEl.innerText = `Amount: ₹${data.amount / 100} ${data.currency}`;
  } catch (err) {
    console.error(err);
    amountEl.innerText = "❌ Invalid Order ID";
    statusEl.innerText = "Cannot load order";
  }
}

loadOrder();

async function pay() {
  statusEl.innerText = "Processing payment...";

  const method = methodEl.value;
  const body = { order_id: ORDER_ID, method };

  if (method === "upi") {
    body.vpa = document.getElementById("vpa").value;
  } else {
    body.card = {
      number: document.getElementById("card_number").value,
      expiry_month: document.getElementById("expiry_month").value,
      expiry_year: document.getElementById("expiry_year").value,
      cvv: document.getElementById("cvv").value,
      holder_name: document.getElementById("holder_name").value
    };
  }

  // ✅ CREATE PAYMENT (PUBLIC)
  const res = await fetch(`${API_BASE}/api/v1/payments/public`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  const payment = await res.json();

  pollPayment(payment.id);
}

async function pollPayment(paymentId) {
  const interval = setInterval(async () => {
    // ✅ POLL PUBLIC PAYMENT STATUS
    const res = await fetch(
      `${API_BASE}/api/v1/payments/${paymentId}/public`
    );

    const data = await res.json();

    if (data.status !== "processing") {
      clearInterval(interval);
      statusEl.innerText =
        data.status === "success"
          ? "✅ Payment Successful"
          : "❌ Payment Failed";
    }
  }, 1500);
}
