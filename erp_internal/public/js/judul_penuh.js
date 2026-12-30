// Any text cut off for lack of room (a "..." or a hard edge: a column header, a list or table cell, a filled-in
// field) shows whole in a small box on hover (Abel 2026-11-27, 2026-12-30). Our own box and not the browser's
// `title`: that one comes late, and Frappe puts other hints in it ("Filter based on ..."). Those are taken off
// while the box is open and put back after. Nothing runs while the page draws.

const JEDA = 150; // ms: moving across a table must not flicker
let sumber = null; // the cut element under the mouse
let kotak = null;
let jam = 0;
let judul = []; // [element, its own title]

const lebih = (el) => el.scrollWidth > el.clientWidth + 1;

// The whole text of `el` when part of it cannot be seen, else "".
function terpotong(el) {
	if (el.matches("input")) {
		if (/password|checkbox|radio/.test(el.type) || el === document.activeElement || !lebih(el)) return "";
		return (el.value || el.placeholder).trim();
	}
	const gaya = getComputedStyle(el);
	const baris = gaya.webkitLineClamp !== "none" && el.scrollHeight > el.clientHeight + 1;
	// Without "..." only a single line that cannot wrap: a scrolling table is cut too, but is not a text
	const satu = /hidden|clip/.test(gaya.overflowX) && gaya.whiteSpace.startsWith("nowrap") && el.clientHeight < 60;
	if (!baris && !(lebih(el) && (gaya.textOverflow === "ellipsis" || satu))) return "";
	return el.innerText.trim();
}

function lepasJudul(dari) {
	for (let x = dari; x; x = x.parentElement) {
		if (!x.hasAttribute("title")) continue;
		judul.push([x, x.getAttribute("title")]);
		x.removeAttribute("title");
	}
}

function tutup() {
	clearTimeout(jam);
	kotak?.remove();
	for (const [el, teks] of judul) if (!el.hasAttribute("title")) el.setAttribute("title", teks);
	judul = [];
	kotak = sumber = null;
}

function buka(teks) {
	if (!sumber.isConnected) return tutup();
	kotak = document.createElement("div");
	kotak.className = "erp-teks-penuh";
	kotak.setAttribute("role", "tooltip");
	kotak.textContent = teks;
	document.body.append(kotak);
	const a = sumber.getBoundingClientRect();
	const b = kotak.getBoundingClientRect();
	const bawah = a.bottom + 4 + b.height <= innerHeight;
	kotak.style.left = `${Math.max(8, Math.min(a.left, innerWidth - b.width - 8))}px`;
	kotak.style.top = `${bawah ? a.bottom + 4 : Math.max(8, a.top - b.height - 4)}px`;
}

document.addEventListener(
	"mouseover",
	(e) => {
		let el = e.target;
		let teks = "";
		for (; el instanceof Element && el !== document.body; el = el.parentElement) {
			if (el === sumber) return lepasJudul(e.target);
			if ((teks = terpotong(el))) break;
		}
		tutup();
		if (!teks) return;
		sumber = el;
		lepasJudul(e.target);
		jam = setTimeout(buka, JEDA, teks);
	},
	{ passive: true },
);
document.documentElement.addEventListener("mouseleave", tutup);
for (const apa of ["mousedown", "keydown", "scroll"]) document.addEventListener(apa, tutup, { capture: true, passive: true });
