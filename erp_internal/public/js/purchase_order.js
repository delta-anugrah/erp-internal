// The short Purchase Order (beli.py): the PO number is proposed, and "PPN %" makes the tax row. The server does both again on save.
async function usul_nomor(frm) {
	const { doc } = frm;
	const punya_kita = () => !doc.erp_nomor || (frm.erp_usul?.name === doc.name && frm.erp_usul.nomor === doc.erp_nomor);
	if (!doc.__islocal || doc.amended_from || !doc.company || !punya_kita()) return;
	const nomor = await frappe.xcall("erp_internal.beli.usul_nomor", {
		company: doc.company,
		tanggal: doc.transaction_date || frappe.datetime.get_today(),
	});
	if (frm.doc !== doc || !punya_kita() || nomor === doc.erp_nomor) return;
	frm.erp_usul = { name: doc.name, nomor };
	frm.set_value("erp_nomor", nomor);
}

async function isi_ppn(frm) {
	const { doc } = frm;
	const persen = flt(doc.erp_ppn);
	const baris = await frappe.xcall("erp_internal.beli.baris_ppn", { company: doc.company, persen });
	if (frm.doc !== doc || flt(doc.erp_ppn) !== persen) return; // changed again meanwhile
	for (const t of (doc.taxes || []).filter((t) => t.account_head === baris.account_head && t.charge_type === baris.charge_type))
		frappe.model.clear_doc(t.doctype, t.name);
	if (persen) frm.add_child("taxes", baris);
	frm.refresh_field("taxes");
	frm.cscript.calculate_taxes_and_totals();
	frm.layout.refresh_dependency();
}

function isi_tanggal(frm) {
	// ERPNext empties it when the order's date changes; its own handler copies it to the lines, where it is out of sight.
	// A later date somebody picked comes back; otherwise it follows the order's date.
	const { name, docstatus, schedule_date, transaction_date } = frm.doc;
	if (docstatus !== 0 || !transaction_date) return;
	if (schedule_date) {
		frm.erp_butuh = { name, tanggal: schedule_date === transaction_date ? "" : schedule_date };
		return;
	}
	const pilihan = frm.erp_butuh?.name === name ? frm.erp_butuh.tanggal : "";
	frm.set_value("schedule_date", pilihan > transaction_date ? pilihan : transaction_date);
}

frappe.ui.form.on("Purchase Order", {
	refresh(frm) {
		isi_tanggal(frm);
		if (frm.is_new()) usul_nomor(frm);
	},
	company: usul_nomor,
	transaction_date: usul_nomor,
	schedule_date: isi_tanggal,
	erp_ppn: isi_ppn,
});
