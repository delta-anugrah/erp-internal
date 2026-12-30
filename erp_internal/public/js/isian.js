// Every field says what it wants (Abel 2026-12-30): a dropdown looks like one, can be searched, and an empty field says
// what to do. Frappe's searchable dropdown for link fields is `enable_combobox_link_field` (setup.PENGATURAN_SISTEM);
// this file adds its arrow, puts the same dropdown on Select fields, and fills in the placeholders.

frappe.provide("erp_internal");

// ---- placeholders ----

const CONTOH = {
	Item: { item_code: "EMBER-16L", item_name: "Ember 16 Liter" },
	Customer: { customer_name: "Toko Makmur" },
	Supplier: { supplier_name: "PT Sumber Plastik" },
	User: { email: "budi@contoh.com", first_name: "Budi", mobile_no: "081234567890" },
};
const PILIH = ["Link", "Dynamic Link", "Autocomplete", "Select", "Table MultiSelect", "MultiSelect", "MultiSelectPills"];
const ANGKA = ["Int", "Float", "Currency", "Percent"];
const TULIS = ["Data", "Small Text", "Text", "Long Text"];

function petunjuk({ df }) {
	if (df.placeholder || !df.label) return null; // its own words win
	const contoh = CONTOH[df.parent]?.[df.fieldname];
	if (contoh) return __("Example: {0}", [contoh]);
	const label = __(df.label, null, df.parent);
	if (PILIH.includes(df.fieldtype)) return __("Select {0}...", [label]);
	if (ANGKA.includes(df.fieldtype)) return __("Enter a number");
	if (df.fieldtype === "Date") return __("Pick a date");
	if (df.fieldtype === "Datetime") return __("Pick a date and time");
	if (df.fieldtype === "Time") return __("Pick a time");
	if (TULIS.includes(df.fieldtype)) return __("Enter {0}", [label]);
	return null;
}

const { ControlSelect, ControlLinkCombobox } = frappe.ui.form;

// Another app replaces `ControlData` after Frappe's other fields were built on the first one, so patching the current one
// alone leaves dates, numbers and links without words: patch the base each field really has.
const dasar = new Set();
for (const [nama, Kelas] of Object.entries(frappe.ui.form)) {
	if (!nama.startsWith("Control") || typeof Kelas !== "function") continue;
	let punya = null;
	for (let p = Kelas.prototype; p; p = Object.getPrototypeOf(p)) {
		if (Object.hasOwn(p, "set_input_attributes")) punya = p;
	}
	if (punya) dasar.add(punya);
}
for (const p of dasar) {
	const asli = p.set_input_attributes;
	p.set_input_attributes = function (...args) {
		asli.apply(this, args);
		const teks = petunjuk(this);
		if (teks) this.$input?.attr("placeholder", teks);
	};
}

// ---- date fields ----

// Frappe ships no Indonesian calendar and asks for the language stored on the user, which is empty for the site's default.
const nama_waktu = (jenis, n, opsi) =>
	[...Array(n)].map((_, i) =>
		new Intl.DateTimeFormat("id", { [jenis]: opsi }).format(jenis === "month" ? new Date(2026, i, 1) : new Date(2026, 1, 1 + i)),
	);
if ($.fn.datepicker) {
	$.fn.datepicker.language.id = {
		days: nama_waktu("weekday", 7, "long"),
		daysShort: nama_waktu("weekday", 7, "short"),
		daysMin: nama_waktu("weekday", 7, "short"),
		months: nama_waktu("month", 12, "long"),
		monthsShort: nama_waktu("month", 12, "short"),
		today: "Hari ini",
		clear: "Kosongkan",
		dateFormat: "dd-mm-yyyy",
		timeFormat: "hh:ii",
		firstDay: 1,
	};
	const opsi_tanggal = frappe.ui.form.ControlDate.prototype.set_date_options;
	frappe.ui.form.ControlDate.prototype.set_date_options = function (...args) {
		opsi_tanggal.apply(this, args);
		if (frappe.boot.lang in $.fn.datepicker.language) this.datepicker_options.language = frappe.boot.lang;
	};
}

// ---- link fields ----

// New ones of these come from setup, with their warehouse or whole-number rule: made in passing they are duplicates.
const TANPA_BUAT = ["Item Group", "UOM"];

if (ControlLinkCombobox) {
	const buat = ControlLinkCombobox.prototype.make_input;
	ControlLinkCombobox.prototype.make_input = function (...args) {
		if (this.$input) return;
		buat.apply(this, args);
		this.combobox.set_chevron(true);
		this.combobox.set_chevron = () => {}; // Frappe hides the arrow again on every refresh
	};
	// "Difilter dengan: Grup dinonaktifkan" at the bottom of the list says nothing to a user
	ControlLinkCombobox.prototype.get_filter_chips = () => [];
	// A chosen price list shows its currency, "Harga Pola 2026 (IDR)" (Abel 2026-12-30); the value stays the bare name.
	const mata_uang = {};
	const tampilkan = ControlLinkCombobox.prototype.show_selected;
	ControlLinkCombobox.prototype.show_selected = function (value, text) {
		tampilkan.call(this, value, text);
		if (!value || this.get_link_doctype() !== "Price List" || !frappe.model.can_read("Price List")) return;
		mata_uang[value] ??= frappe.db.get_value("Price List", value, "currency").then((r) => r.message?.currency);
		mata_uang[value].then(
			(kode) => {
				if (kode && this.combobox?.get_value() === value) tampilkan.call(this, value, `${text || value} (${kode})`);
			},
			() => delete mata_uang[value],
		);
	};
	const kaki = ControlLinkCombobox.prototype.get_footer_rows;
	ControlLinkCombobox.prototype.get_footer_rows = function (...args) {
		return TANPA_BUAT.includes(this.get_link_doctype()) ? [] : kaki.apply(this, args);
	};
}

// A list for several values stays open while picking and may lie over Save: it gets a button that closes it.
if (frappe.ui.MultiCombobox) {
	const buka = frappe.ui.MultiCombobox.prototype.open;
	frappe.ui.MultiCombobox.prototype.open = function (...args) {
		if (this.panel) return;
		buka.apply(this, args);
		if (!this.panel) return;
		const selesai = frappe.ui.button({
			label: __("Done"),
			variant: "solid",
			size: "xs",
			attrs: { tabindex: "-1" },
			onclick: () => this.close("owner"),
		})[0];
		selesai.addEventListener("pointerdown", (e) => e.preventDefault()); // the focus stays in the search box
		this.status_text.classList.add("flex-1");
		this.status_el.append(selesai);
	};
}

// ---- select fields ----

// Puts the searchable dropdown over a native <select>, which stays in the page, out of sight: its value, options and
// `change` event keep working for the code around it.
erp_internal.dropdown = function (select, { label = "", placeholder = "" } = {}) {
	const kosong = () => [...select.options].find((o) => o.value === "");
	const dropdown = new frappe.ui.Combobox({
		options: () =>
			[...select.options]
				.filter((o) => o.value !== "" || o.text.trim())
				.map((o) => ({ label: o.text, value: o.value, disabled: o.disabled })),
		before_open: () => !select.disabled,
		on_change: (nilai) => {
			if (nilai === null && !kosong()) return samakan(); // nothing to clear to
			select.value = nilai ?? "";
			select.dispatchEvent(new Event("change", { bubbles: true })); // jQuery.trigger misses addEventListener
		},
	});
	const tombol_hapus = dropdown.update_clear_button;
	dropdown.update_clear_button = function () {
		tombol_hapus.call(this);
		if (!kosong()) this.clear_btn.hidden = true;
	};
	function samakan() {
		const pilihan = select.selectedOptions[0];
		dropdown.opts.placeholder = kosong()?.text.trim() || placeholder || __("Select");
		dropdown.set_value(pilihan?.value ?? null, { label: pilihan?.text });
		if (label) dropdown.trigger_el.setAttribute("aria-label", `${label}: ${dropdown.value_el.textContent}`);
	}
	select.classList.add("erp-pilih-asli");
	select.tabIndex = -1;
	select.addEventListener("focus", () => dropdown.focus());
	select.after(dropdown.trigger_el);
	// Frappe's own signal (new options, or a value set by code), and a change made on the native field
	$(select).on("select-change change", samakan);
	samakan();
	return dropdown;
};

const buat_select = ControlSelect.prototype.make_input;
ControlSelect.prototype.make_input = function (...args) {
	if (this.$input) return;
	buat_select.apply(this, args);
	if (this.in_grid()) return; // a table cell moves its focus by the native field
	this.erp_dropdown = erp_internal.dropdown(this.$input.get(0), {
		label: __(this.df.label, null, this.df.parent),
		placeholder: this.df.placeholder ? __(this.df.placeholder) : petunjuk(this),
	});
};

const segarkan = ControlSelect.prototype.refresh_input;
ControlSelect.prototype.refresh_input = function (...args) {
	segarkan.apply(this, args);
	this.erp_dropdown?.set_disabled(this.$input.prop("disabled"));
};
