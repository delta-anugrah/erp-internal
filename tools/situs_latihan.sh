#!/usr/bin/env bash
# The local training site, http://latihan.localhost:8002: Samuel's items, machines and prices, no transactions.
#
#   tools/situs_latihan.sh buat    # make it once (some minutes) and keep a backup of the clean state
#   tools/situs_latihan.sh ulang   # back to the clean state; everything typed on it since is gone
#
# Works only on latihan.localhost. The accounts are the book's admin@example.com and operator@example.com, with
# the sample password of erp.localhost (its site config erp_sandi_contoh). No password is printed.
set -euo pipefail

ERP_BENCH="${ERP_BENCH:-$HOME/Desktop/Projects/pabrik-plastik/erp-internal-bench}"
SITUS=latihan.localhost
BERSIH="$ERP_BENCH/sites/$SITUS/private/bersih.sql.gz"

set -a
# shellcheck disable=SC1091
. "$ERP_BENCH/.env"
set +a
cd "$ERP_BENCH"

b() { bench --site "$SITUS" "$@"; }

buat() {
	[ ! -f "$BERSIH" ] || { echo "$SITUS exists: use 'ulang'"; exit 1; }
	[ -d "sites/$SITUS" ] || bench new-site "$SITUS" --db-host 127.0.0.1 --db-port 3308 --db-root-username root \
		--db-root-password "$DB_ROOT_PASSWORD" --admin-password "$ADMIN_PASSWORD" --mariadb-user-host-login-scope='%' \
		--install-app erpnext --install-app hrms --install-app erp_internal
	b set-config -p erp_produksi 1 # loads Samuel's data, refuses sample data
	b set-config -p erp_latihan 1
	b set-config erp_latihan_kunci "$(openssl rand -hex 32)" >/dev/null # signs the tickets of Training Mode
	local tahun
	tahun=$(date +%Y)
	b execute frappe.desk.page.setup_wizard.setup_wizard.setup_complete --kwargs "{\"args\": {
		\"language\": \"English\", \"country\": \"Indonesia\", \"timezone\": \"Asia/Jakarta\", \"currency\": \"IDR\",
		\"company_name\": \"PT Delta Anugrah\", \"company_abbr\": \"CPL\", \"chart_of_accounts\": \"Standard\",
		\"fy_start_date\": \"$tahun-01-01\", \"fy_end_date\": \"$tahun-12-31\", \"setup_demo\": 0}}"
	b migrate
	b execute erp_internal.wizard.lanjutkan
	ERP_AKUN=$(python3 -c '
import json
s = json.load(open("sites/erp.localhost/site_config.json"))["erp_sandi_contoh"]
print(json.dumps({"akun": [{"profil": p, "email": e, "sandi": s} for p, e in (
    ("Super Admin", "superadmin@example.com"), ("Admin", "admin@example.com"), ("Produksi", "operator@example.com"))]}))')
	export ERP_AKUN
	b execute erp_internal.akun.buat
	b clear-cache
	b backup --backup-path-db "$BERSIH"
	echo "Ready: http://$SITUS:8002"
}

ulang() {
	[ -f "$BERSIH" ] || { echo "No clean backup of $SITUS: use 'buat'" >&2; exit 1; }
	b restore "$BERSIH" --force --db-root-username root --db-root-password "$DB_ROOT_PASSWORD"
	b migrate # the code may be newer than the backup
	b clear-cache
	echo "Back to the start: http://$SITUS:8002"
}

case "${1:-}" in
	buat | ulang) "$1" ;;
	*) sed -n '2,8p' "$0"; exit 1 ;;
esac
