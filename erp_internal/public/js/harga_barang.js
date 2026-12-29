// The New Item Price dialog fills the item's unit, as the full form does. ERPNext's `add_fetch` needs a form, so in the
// dialog the unit stayed empty and Save refused it.
frappe.provide("frappe.ui.form");

frappe.ui.form.ItemPriceQuickEntryForm = class extends frappe.ui.form.QuickEntryForm {
	render_dialog() {
		super.render_dialog();
		const barang = this.fields_dict.item_code;
		if (!barang || !this.fields_dict.uom) return;
		const isi = async () => {
			const kode = barang.get_value();
			if (!kode || kode === this.erp_barang) return;
			this.erp_barang = kode;
			const { message } = await frappe.db.get_value("Item", kode, "stock_uom");
			if (message?.stock_uom && barang.get_value() === kode) this.set_value("uom", message.stock_uom);
		};
		barang.df.onchange = isi;
		isi(); // opened from an item: the code is already there
	}
};
