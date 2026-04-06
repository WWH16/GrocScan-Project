// api.js — replace your existing file with this
//
// BASE_URL options:
//   Android emulator → http://10.0.2.2:8000/api
//   iOS simulator    → http://127.0.0.1:8000/api
//   Physical device  → http://YOUR_PC_LAN_IP:8000/api  (find via ipconfig)

// home url
//const BASE_URL = "http://192.168.254.109:8000/api";

//BPR url
const BASE_URL = "http://192.168.68.59:8000/api";

// const BASE_URL = 'http://127.0.0.1:8000/api';
// const BASE_URL = 'http://192.168.1.XX:8000/api';

const headers = { "Content-Type": "application/json" };

async function request(method, path, body) {
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (res.status === 204) return null;
    const data = await res.json();
    if (!res.ok) throw new Error(JSON.stringify(data));
    return data;
  } catch (err) {
    console.error(`[API] ${method} ${path}`, err.message);
    throw err;
  }
}

export const api = {
  health: () => request("GET", "/health/"),

  /**
   * GET /api/products/lookup/?barcode=XXXX
   * Returns:
   *   { found: true,  product: { barcode, name, brand, image_url } }
   *   { found: false, message: "...", barcode: "..." }
   */
  lookupBarcode: (barcode) =>
    request("GET", `/products/lookup/?barcode=${barcode}`),

  getTrips: () => request("GET", "/trips/"),
  getTrip: (id) => request("GET", `/trips/${id}/`),
  saveTrip: (data) => request("POST", "/trips/", data),
  deleteTrip: (id) => request("DELETE", `/trips/${id}/`),
  getStats: () => request("GET", "/trips/stats/"),
};
