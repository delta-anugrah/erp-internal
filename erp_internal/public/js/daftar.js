// List pages, simpler (Abel 2026-12-30): every column header shows that it sorts, nobody here uses comments or likes, and
// the filter offers the few fields and conditions that are used. The quick filter boxes are setup.TATA_FORM `saring`.

const { ListView } = frappe.views;

// ---- sort by a click on any column ----

// The Status column is made of these; Item's is its place in the variants, so its order needs two fields.
function field_status({ doctype }) {
	if (doctype === "Item") return "variant_of";
	const ada = ["status", "disabled", "enabled"].find((f) => frappe.meta.has_field(doctype, f));
	return frappe.model.is_submittable(doctype) && ada !== "status" ? "docstatus" : ada;
}

const sql = frappe.ui.SortSelector.prototype.get_sql_string;
frappe.ui.SortSelector.prototype.get_sql_string = function () {
	const urutan = sql.call(this);
	if (this.doctype !== "Item" || this.sort_by !== "variant_of") return urutan;
	return `\`tabItem\`.\`has_variants\` ${this.sort_order}, ${urutan}`;
};

function tandai_urutan(list) {
	const kepala = list.$result?.find(".list-row-head");
	if (!kepala?.length) return;
	const status = field_status(list);
	if (status) kepala.find('[data-fieldname="status_field"] > span').attr("data-sort-by", status);
	kepala.find("[data-sort-by]").each((_, el) => {
		const arah = list.sort_by === el.dataset.sortBy ? list.sort_order : "";
		const label = (el.dataset.label ||= el.textContent.trim());
		const ikon = { asc: "arrow-up", desc: "arrow-down" }[arah] || "chevrons-up-down";
		const kata = { asc: __("sorted up"), desc: __("sorted down") }[arah];
		el.setAttribute("role", "button");
		el.setAttribute("tabindex", "0");
		el.setAttribute("title", __("Click to sort by {0}", [label]));
		el.setAttribute("aria-label", kata ? `${label}, ${kata}` : __("Click to sort by {0}", [label]));
		el.classList.toggle("erp-terurut", !!arah);
		$(el).html([
			$('<span class="ellipsis"></span>').text(label),
			`<span class="erp-urut" aria-hidden="true">${frappe.utils.icon(ikon, "xs")}</span>`,
		]);
	});
}

const gambar_kepala = ListView.prototype.render_header;
ListView.prototype.render_header = function (...args) {
	gambar_kepala.apply(this, args);
	tandai_urutan(this);
};
const ganti_urutan = ListView.prototype.on_sort_change;
ListView.prototype.on_sort_change = function (...args) {
	const hasil = ganti_urutan.apply(this, args);
	tandai_urutan(this);
	return hasil;
};
const siapkan = ListView.prototype.setup_sort_by;
ListView.prototype.setup_sort_by = function (...args) {
	siapkan.apply(this, args);
	this.$result.on("keydown", "[data-sort-by]", (e) => {
		if (e.key !== "Enter" && e.key !== " ") return;
		e.preventDefault();
		e.currentTarget.click();
	});
};

// ---- no comments, no likes ----

for (const nama of ["get_args", "get_meta_html"]) {
	const asli = ListView.prototype[nama];
	ListView.prototype[nama] = function (...args) {
		this.list_view_settings = { ...this.list_view_settings, disable_comment_count: 1 };
		return asli.apply(this, args);
	};
}
ListView.prototype.get_like_html = () => "";

// ---- a short filter ----

const TEKS = ["Data", "Small Text", "Text", "Long Text", "Text Editor", "Read Only", "Phone"];
const ANGKA = ["Int", "Float", "Currency", "Percent"];
const SYARAT = {
	...Object.fromEntries(TEKS.map((t) => [t, ["like", "=", "is"]])),
	...Object.fromEntries(ANGKA.map((t) => [t, ["=", ">=", "<="]])),
	Link: ["=", "!=", "in"],
	Select: ["=", "!=", "in"],
	Date: ["=", "Between", "Timespan", ">=", "<="],
	Datetime: ["Between", "Timespan", ">", "<"],
};

// The match-type button (= or ≈) of the name boxes is gone (CSS), so a "=" somebody chose before must not stay.
const kotak = ListView.prototype.setup_filter_area;
ListView.prototype.setup_filter_area = function (...args) {
	delete frappe.model.user_settings[this.doctype]?.[this.view_name]?.filter_conditions;
	return kotak.apply(this, args);
};

const { Filter, FieldSelect } = frappe.ui;
const semua_syarat = Filter.prototype.get_condition_options;
Filter.prototype.get_condition_options = function () {
	const pilihan = semua_syarat.call(this);
	const df = this.field?.df;
	const boleh = SYARAT[df?.original_type || df?.fieldtype];
	if (!boleh) return pilihan;
	const label = boleh.map((c) => this.get_condition_label(c));
	return pilihan.filter((p) => p.selected || label.includes(p.label));
};
const pasang_syarat = Filter.prototype.set_condition;
Filter.prototype.set_condition = function (...args) {
	pasang_syarat.apply(this, args);
	// a tick box has one condition: nothing to choose
	this.$condition.prop("disabled", this.field?.df.original_type === "Check");
};

const semua_field = FieldSelect.prototype.get_combobox_options;
FieldSelect.prototype.get_combobox_options = function (query = "") {
	const hasil = semua_field.call(this, query);
	const meta = this.doctype && frappe.get_meta(this.doctype);
	if (query.trim() || !meta || this.options.length <= 12) return hasil;
	const inti = (o) => {
		const df = this.fields_by_name[o.doctype]?.[o.fieldname] || {};
		return (
			["name", "creation", "status", "disabled", meta.title_field, this.selected_fieldname].includes(o.fieldname) ||
			(!df.hidden && (df.in_list_view || df.in_standard_filter))
		);
	};
	const pendek = hasil.filter((o) => !o.group && inti(o));
	this.combobox.opts.search_placeholder = __("Search all fields...");
	if (this.combobox.input) this.combobox.input.placeholder = this.combobox.opts.search_placeholder;
	return pendek.length > 2 ? pendek : hasil;
};

// ---- reports: only the filters that are used, and sort by a click ----

// ERPNext's stock reports ask for much more (batches, projects, dimensions, a second unit).
const SARING_LAPORAN = {
	"Stock Balance": ["lini", "from_date", "to_date", "item_group", "item_code", "warehouse", "include_zero_stock_items"],
	"Stock Ledger": ["lini", "from_date", "to_date", "item_code", "warehouse", "item_group", "voucher_no"],
};
const { QueryReport } = frappe.views;
const saring_laporan = QueryReport.prototype.setup_filters;
QueryReport.prototype.setup_filters = function (...args) {
	const pakai = SARING_LAPORAN[this.report_name];
	const satu_pt = Object.keys(locals[":Company"] || {}).length === 1;
	for (const df of this.report_settings.filters || []) {
		if ((pakai && !pakai.includes(df.fieldname)) || (satu_pt && df.fieldname === "company")) df.hidden = 1;
	}
	const atur = this.report_settings.get_datatable_options;
	if (!atur?.erp) {
		this.report_settings.get_datatable_options = (o) => {
			const opsi = atur ? atur(o) : o;
			return { ...opsi, sortIndicator: { asc: "↑", desc: "↓", none: "↕" } };
		};
		this.report_settings.get_datatable_options.erp = true;
	}
	return saring_laporan.apply(this, args);
};

// Our own reports end in a Total row: a sort leaves it at the bottom.
const gambar_tabel = QueryReport.prototype.render_datatable;
QueryReport.prototype.render_datatable = function (...args) {
	const hasil = gambar_tabel.apply(this, args);
	const dm = this.datatable?.datamanager;
	if (!dm || dm.erp_total) return hasil;
	dm.erp_total = true;
	const urutkan = dm._sortRows;
	dm._sortRows = function (...a) {
		urutkan.apply(this, a);
		const total = this.rowViewOrder.filter((i) => this.data[i]?.total);
		if (!total.length) return;
		this.rowViewOrder = [...this.rowViewOrder.filter((i) => !this.data[i]?.total), ...total];
		const nomor = this.getColumnIndexById("_rowIndex");
		this.rowViewOrder.forEach((i, n) => Object.assign(this.rows[i][nomor], { content: `${n + 1}`, html: null }));
	};
	return hasil;
};

// A report's column sorts by a click on its header too, not only from the menu that shows on hover.
$(document).on("click", ".datatable .dt-cell--header .dt-cell__content", (e) => {
	if ($(e.target).closest(".dt-dropdown, .dt-cell__resize-handle").length) return;
	const sel = e.currentTarget.closest(".dt-cell--header");
	const tabel = [frappe.query_report?.datatable, window.cur_list?.datatable].find((t) => t?.wrapper?.contains(sel));
	if (!tabel || !sel.querySelector(".sort-indicator")) return;
	const kolom = +sel.dataset.colIndex;
	tabel.sortColumn(kolom, tabel.getColumn(kolom).sortOrder === "asc" ? "desc" : "asc");
});
