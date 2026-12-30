// The training site (site config `erp_latihan`, erp_internal/latihan.py) says so on every desk screen.
$(() => {
	if (!frappe.boot?.erp_latihan) return;
	$('<div class="erp-latihan" role="note"></div>').text(__("TRAINING MODE")).appendTo(document.body);
});
