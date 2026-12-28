// Shared by the pages input_harian.bundle.js and jadwal_shift.bundle.js: calls with plain fetch and the CSRF token,
// never frappe.call, so a refusal is an Error the page shows in place, not a dialog; and a textContent element.
export const API = "/api/method/";

// The text of a failed call: the server's message without its HTML (frappe.bold).
function pesanGalat(j, status) {
	let teks = "";
	try {
		teks = JSON.parse(j._server_messages || "[]")
			.map((m) => JSON.parse(m).message)
			.join(" ");
	} catch (e) {
		teks = "";
	}
	teks = new DOMParser().parseFromString(teks, "text/html").body.textContent.trim();
	return teks || __("Not saved (HTTP {0}).", [status]);
}

export async function panggil(metode, params, tulis = false) {
	const isi = new URLSearchParams();
	for (const [k, v] of Object.entries(params)) if (v != null) isi.append(k, v);
	let r;
	try {
		r = tulis
			? await fetch(API + metode, {
					method: "POST",
					headers: {
						Accept: "application/json",
						"Content-Type": "application/x-www-form-urlencoded",
						"X-Frappe-CSRF-Token": frappe.csrf_token,
					},
					body: isi,
			  })
			: await fetch(`${API}${metode}?${isi}`, { headers: { Accept: "application/json" } });
	} catch (e) {
		throw new Error(__("No connection: try again."));
	}
	const j = await r.json().catch(() => ({}));
	if (!r.ok) throw Object.assign(new Error(pesanGalat(j, r.status)), { status: r.status });
	return j.message;
}

export function el(tag, kelas, teks) {
	const e = document.createElement(tag);
	if (kelas) e.className = kelas;
	if (teks != null) e.textContent = teks;
	return e;
}
