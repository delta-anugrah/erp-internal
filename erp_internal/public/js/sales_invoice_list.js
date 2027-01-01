// "Print Tanda Terima" on the Sales Invoice list: one receipt for the ticked invoices, two copies on a page, as the
// factory's Admin makes it in Excel (2026-12-30). ERPNext's own list settings stay.
{
	const s = (frappe.listview_settings["Sales Invoice"] ??= {});
	const asli = s.onload;
	s.onload = function (listview) {
		asli?.call(this, listview);
		listview.page.add_action_item(__("Print Tanda Terima"), async () => {
			const faktur = JSON.stringify(listview.get_checked_items(true));
			// The window opens inside the click, or the browser blocks it as a pop-up.
			const w = window.open("", "_blank");
			if (!w) return frappe.msgprint(__("Allow pop-ups for this site to print."));
			try {
				const { message } = await frappe.call({
					method: "erp_internal.cetak.tanda_terima",
					type: "GET",
					args: { faktur },
				});
				w.document.write(message);
				w.document.close();
				w.focus();
				w.print();
			} catch {
				w.close(); // frappe.call has shown the reason
			}
		});
	};
}
