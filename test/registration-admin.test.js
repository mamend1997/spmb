const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const adminHtml = fs.readFileSync(path.join(__dirname, '..', 'Admin.html'), 'utf8');
const googleAppsScript = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
const indexHtml = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const portalHtml = fs.readFileSync(path.join(__dirname, '..', 'portal.html'), 'utf8');
const serverJs = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');

test('admin login can show or hide the password without the extra description', function () {
  assert.doesNotMatch(adminHtml, /Masuk untuk mengatur pendaftaran dan melihat rekap calon siswa\./);
  assert.match(adminHtml, /id="login-password-toggle"[^>]*aria-label="Tampilkan password"/);
  assert.match(adminHtml, /loginPassword\.type = passwordVisible \? 'text' : 'password';/);
  assert.match(adminHtml, /aria-pressed', String\(passwordVisible\)/);
});

test('admin can add applicants through the edit-protected registration flow', function () {
  assert.match(adminHtml, /id="add-applicant-button"[^>]*data-permission-action="edit"/);
  assert.match(adminHtml, /id="admin-registration-fields"/);
  assert.match(adminHtml, /id="admin-registration-documents"/);
  assert.match(adminHtml, /api\/admin\/applications/);
  assert.match(serverJs, /app\.post\('\/api\/admin\/applications', requireAdmin, requirePermission\('applications', 'edit'\)/);
});

test('admin can toggle and persist cash re-enrollment payments', function () {
  assert.match(adminHtml, /id="detail-payment-cash-toggle" type="checkbox"/);
  assert.match(adminHtml, /\/payment\/cash[\s\S]*?cashPaid: cashPaid/);
  assert.match(serverJs, /payment_method TEXT NOT NULL DEFAULT ''/);
  assert.match(serverJs, /app\.patch\('\/api\/admin\/applications\/:registrationNumber\/payment\/cash'/);
  assert.match(serverJs, /payment_method = \?, payment_note = ''/);
  assert.match(serverJs, /paymentMethod: applicant\.payment_method/);
  assert.match(serverJs, /paymentMethod: cashPaid \? 'Tunai' : ''/);
  assert.match(serverJs, /payment_method !== 'Tunai'/);
  assert.match(googleAppsScript, /'Metode Pembayaran Daftar Ulang': data\.paymentMethod/);
});

test('cash confirmation completes enrollment and replaces proof actions with a clear status', function () {
  assert.match(adminHtml, /id="detail-payment-proof-actions"/);
  assert.match(adminHtml, /id="detail-payment-action-help"/);
  assert.match(adminHtml, /detail-payment-proof-actions'\)\.hidden = paymentVerified/);
  assert.match(adminHtml, /detail-payment-revision'\)\.hidden = !paymentProof/);
  assert.match(adminHtml, /detail-payment-approve'\)\.disabled = !paymentProof/);
  assert.match(adminHtml, /Pembayaran cash sudah dikonfirmasi/);
  assert.match(serverJs, /applicant\.payment_status === 'Pembayaran Terverifikasi'[\s\S]*?perubahan metode pembayaran tidak dapat dilakukan melalui pemeriksaan bukti/);
});

test('student can cancel pending Kasera payments and select cash without marking it paid', function () {
  assert.match(portalHtml, /id="kasera-cancel-button"/);
  assert.match(portalHtml, /id="cash-payment-select-button"/);
  assert.match(portalHtml, /id="cash-payment-cancel-button"/);
  assert.match(portalHtml, /\/api\/portal\/payment\/kasera\/cancel/);
  assert.match(portalHtml, /\/api\/portal\/payment\/cash/);
  assert.match(portalHtml, /Ini belum dianggap lunas; daftar ulang selesai setelah panitia menerima dan mengonfirmasi pembayaran/);
  assert.match(serverJs, /app\.post\('\/api\/portal\/payment\/kasera\/cancel', requirePortal/);
  assert.match(serverJs, /UPDATE kasera_transactions SET status = 'cancelled'[\s\S]*?status = 'pending'/);
  assert.match(serverJs, /app\.patch\('\/api\/portal\/payment\/cash', requirePortal/);
  assert.match(serverJs, /'Menunggu Pembayaran Tunai'/);
  assert.match(serverJs, /paymentStatus: paymentDetails\.payment_status,[\s\S]*?paymentMethod: paymentDetails\.payment_method/);
});

test('portal separates document verification, payment, and unpaid cash selection states', function () {
  assert.match(portalHtml, /Status verifikasi data\/dokumen, hasil seleksi, dan pembayaran ditampilkan pada tahap masing-masing/);
  assert.match(portalHtml, /Verifikasi data & dokumen: '\s*\+ application\.documentStatus/);
  assert.match(portalHtml, /Bayar tunai dipilih — belum lunas/);
  assert.match(portalHtml, /Tunai sudah dibayar — daftar ulang selesai/);
  assert.match(portalHtml, /Panitia telah mengonfirmasi pembayaran tunai/);
  assert.match(portalHtml, /Ini tidak membatalkan pembayaran yang sudah berhasil dan tidak mengembalikan dana/);
  assert.match(portalHtml, /Batalkan tagihan Kasera yang belum dibayar/);
  assert.match(serverJs, /registrationPrintTitleLines: config\.registrationPrintTitleLines/);
  assert.match(serverJs, /physicalDocumentKeys: JSON\.parse\(applicant\.physical_documents_json/);
});

test('reenrollment discounts and early-bird quota apply only to the first wave', function () {
  assert.match(serverJs, /function getFirstRegistrationWave\(waves\)/);
  assert.match(serverJs, /if \(!isFirstWave\) wave\.reenrollmentDiscountPercent = 0/);
  assert.match(serverJs, /invalidateNonFirstWaveDiscount[\s\S]*?earlyBirdDiscountPercent = 0;[\s\S]*?waveDiscountPercent = 0;/);
  assert.match(serverJs, /WHERE academic_year = \? AND wave = \? AND id <= \?/);
  assert.match(serverJs, /WHERE academic_year = \? AND wave = \?/);
  assert.match(indexHtml, /isFirstWave && Number\(earlyBird\.earlyBirdCount\)/);
  assert.match(indexHtml, /Harga setelah potongan/);
  assert.match(adminHtml, /reenrollmentDiscount\.disabled = !isFirstWave/);
});

test('public registration waves share one outer panel and one registration action', function () {
  assert.match(indexHtml, /<div class="wave-info-shell">[\s\S]*?id="registration-wave-list"[\s\S]*?id="registration-wave-cta-container"/);
  assert.match(indexHtml, /const hasOpenWave = waves\.some/);
  assert.match(indexHtml, /registration-wave-cta-container'\)\.replaceChildren\(callToAction\)/);
  assert.doesNotMatch(indexHtml, /card\.appendChild\(callToAction\)/);
});

test('public FAQ opens with reduced-motion-aware animation', function () {
  assert.match(indexHtml, /answerWrapper\.className = 'faq-answer'/);
  assert.match(indexHtml, /answerWrapper\.appendChild\(answer\)/);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'assets', 'spmb-theme.css'), 'utf8'),
    /\.faq-item\[open\] > \.faq-answer[\s\S]*?grid-template-rows: 1fr/);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'assets', 'spmb-theme.css'), 'utf8'),
    /prefers-reduced-motion: reduce[\s\S]*?\.faq-item > \.faq-answer \{ transition: none; \}/);
});

test('public applicant search uses a centered compact responsive layout', function () {
  const searchHtml = fs.readFileSync(path.join(__dirname, '..', 'search.html'), 'utf8');
  assert.match(searchHtml, /\.search-main \{ width: min\(760px, calc\(100% - 32px\)\)/);
  assert.match(searchHtml, /\.search-input \{ box-sizing: border-box; width: 100%/);
  assert.match(searchHtml, /\.search-help \{/);
  assert.match(searchHtml, /@media \(max-width: 560px\)[\s\S]*?\.result-grid \{ grid-template-columns: 1fr; \}/);
  assert.match(searchHtml, /status === 'berkas terverifikasi'[\s\S]*?tone = 'success'/);
  assert.match(searchHtml, /status === 'cadangan'[\s\S]*?tone = 'warning'/);
  assert.match(searchHtml, /status === 'tidak diterima'[\s\S]*?tone = 'danger'/);
  assert.match(searchHtml, /\.status-badge\.status-progress \{ background: #2563eb; \}/);
  assert.match(searchHtml, /\.status-badge\.status-danger \{ background: #dc2626; \}/);
});

test('student can print biodata using the admin registration-summary layout', function () {
  assert.match(portalHtml, /id="print-biodata-button"/);
  assert.match(portalHtml, /id="print-applicant-summary"/);
  assert.match(portalHtml, /function renderPortalPrintSummary\(application\)/);
  assert.match(portalHtml, /application\.fields \|\| \[\][\s\S]*?print-summary-groups/);
  assert.match(portalHtml, /id="print-summary-documents-section"/);
  assert.match(portalHtml, /body\.dataset\.printTarget = 'biodata'/);
  assert.match(portalHtml, /body\[data-print-target="biodata"\] > :not\(#print-applicant-summary\) \{ display: none !important; \}/);
  assert.match(portalHtml, /print-summary-manual-letterhead/);
  assert.match(portalHtml, /document\.getElementById\('print-biodata-button'\)\.addEventListener\('click', printPortalBiodata\)/);
});

test('manual registration may omit required uploads without weakening public registration', function () {
  assert.match(serverJs, /createApplicantRegistration\(request\.body, \{ allowMissingDocuments: true \}\)/);
  assert.match(serverJs, /options && options\.allowMissingDocuments === true/);
  assert.match(serverJs, /if \(!allowMissingRequired && document\.required && !uploads\[document\.key\]\)/);
  assert.match(serverJs, /const result = createApplicantRegistration\(request\.body\);/);
});

test('admin can mark documents physically received when adding an applicant without uploading them', function () {
  assert.match(adminHtml, /data-admin-registration-physical-key/);
  assert.match(adminHtml, /payload\.physicalDocumentKeys = Array\.from\(form\.querySelectorAll\('\[data-admin-registration-physical-key\]:checked'\)\)/);
  assert.match(serverJs, /sanitizeApplicablePhysicalDocumentKeys\(body\.physicalDocumentKeys, currentConfig, payload\.wave, payload\.registrationPath\)/);
  assert.match(serverJs, /physicalDocumentsJson: JSON\.stringify\(physicalDocumentKeys\)/);
  assert.match(serverJs, /physical_documents_json[\s\S]*?@physicalDocumentsJson/);
  assert.match(serverJs, /options && options\.allowMissingDocuments === true\s*\? sanitizeApplicablePhysicalDocumentKeys/);
});

test('physically received documents are included in review and verification status', function () {
  assert.match(adminHtml, /const physicalDocumentKeys = new Set\(applicant\.physical_document_keys \|\| \[\]\)/);
  assert.match(adminHtml, /physicalDocumentKeys\.forEach\(function \(key\) \{ uploadedDocumentKeys\.add\(key\); \}\)/);
  assert.match(adminHtml, /reviewingApplicant\.physical_document_keys \|\| \[\]\)\.forEach\(function \(key\) \{ applicantFiles\.add\(key\); \}\)/);
  assert.match(serverJs, /const physicalDocuments = new Set\(JSON\.parse\(applicant\.physical_documents_json \|\| '\[\]'\)\)/);
  assert.match(serverJs, /physicalDocuments\.has\(document\.key\)/);
  assert.match(serverJs, /physicallyReceivedDocuments\.has\(itemKey\)/);
});

test('applicant registration date includes local registration time', function () {
  assert.match(adminHtml, /new Intl\.DateTimeFormat\('id-ID', \{[\s\S]*hour: '2-digit',[\s\S]*minute: '2-digit',[\s\S]*timeZone: 'Asia\/Jakarta'/);
});

test('WhatsApp Gateway uses a separate settings page from the registration form', function () {
  const settingsForm = adminHtml.match(/<form id="settings-form">([\s\S]*?)<\/form>/);
  assert.ok(settingsForm);
  assert.doesNotMatch(settingsForm[1], /whatsappGateway|whatsapp-enabled/);
  assert.match(adminHtml, /data-page-target="whatsapp-page" data-permission-menu="whatsapp"/);
  assert.match(adminHtml, /<section id="whatsapp-page" class="card section admin-page"/);
  assert.match(adminHtml, /<form id="whatsapp-settings-form" class="settings-grid">/);
  assert.match(adminHtml, /function adminPageFromPath\(pathname\)[\s\S]*?masterEntry === 'whatsapp'\) return \{ pageId: 'whatsapp-page' \}/);
});

test('custom WhatsApp webhook payload supports phone-based gateways', function () {
  assert.match(serverJs, /body: JSON\.stringify\(\{\s*event: eventName,\s*to: recipient,\s*phone: recipient,\s*message: message,/);
});

test('school letterhead supports a reusable image and five-line manual design', function () {
  assert.match(adminHtml, /id="registration-letterhead-file"/);
  assert.match(adminHtml, /data-asset="registrationLetterhead"/);
  assert.match(adminHtml, /id="registration-letterhead-mode"/);
  assert.match(adminHtml, /id="registration-letterhead-logo-file"/);
  assert.match(adminHtml, /data-asset="registrationLetterheadLogo"/);
  assert.match(adminHtml, /function getRegistrationLetterheadLines\(\)/);
  assert.match(serverJs, /registrationLetterheadUrl: String\(input\.registrationLetterheadUrl \|\| ''\)\.trim\(\)/);
  assert.match(serverJs, /registrationLetterhead: \{ key: 'registrationLetterheadUrl'/);
  assert.match(serverJs, /registrationLetterheadLogo: \{ key: 'registrationLetterheadLogoUrl'/);
  assert.match(serverJs, /sanitizeRegistrationLetterheadLines\(input\.registrationLetterheadLines\)/);
  assert.match(serverJs, /registrationLetterheadLines: config\.registrationLetterheadLines/);
  assert.match(adminHtml, /id="registration-print-title-line-1"/);
  assert.match(adminHtml, /id="print-summary-title"/);
  assert.match(indexHtml, /id="biodata-print-title"/);
  assert.match(serverJs, /'SISTEM PENERIMAAN MURID BARU \(SPMB\)'/);
  assert.match(serverJs, /'TAHUN PELAJARAN 2027\/2028'/);
  assert.match(serverJs, /sanitizeRegistrationPrintTitleLines\(input\.registrationPrintTitleLines\)/);
  assert.match(adminHtml, /print-summary-manual-letterhead/);
  assert.match(indexHtml, /biodata-manual-letterhead/);
});

test('form-field editor groups additions and ordering by the same four student steps', function () {
  assert.match(adminHtml, /id="form-field-steps"/);
  assert.match(adminHtml, /Tambah Field Tahap ' \+ stepNumber/);
  assert.match(adminHtml, /dataset\.formFieldStepContainer/);
  assert.match(adminHtml, /\['Berkas', 'Data tambahan yang tampil sebelum unggahan berkas'\]/);
  assert.match(adminHtml, /stepOrders\[step\] = \(stepOrders\[step\] \|\| 0\) \+ 1/);
  assert.match(indexHtml, /const fieldParents = \{\};[\s\S]*?\[1, 2, 3, 4\]/);
  assert.match(indexHtml, /rows\.filter\(function \(entry\) \{ return entry\.step === stepNumber; \}\)[\s\S]*?appendChild\(entry\.row\)/);
});

test('admin print packet contains one card page followed by the biodata summary and signature', function () {
  assert.match(adminHtml, /id="print-applicant-summary"/);
  assert.match(adminHtml, /id="print-summary-letterhead-image"/);
  assert.match(adminHtml, /id="print-summary-groups"/);
  assert.match(adminHtml, /id="print-summary-documents-section"/);
  assert.match(adminHtml, /class="print-summary-table print-summary-documents-table">\s*<colgroup><col><col><\/colgroup>/);
  assert.match(adminHtml, /uploadedDocumentKeys\.has\(documentConfig\.key\) \? 'Ada' : 'Tidak Ada'/);
  assert.match(adminHtml, /id="print-summary-signature-name"/);
  assert.match(adminHtml, /break-after: page; page-break-after: always/);
  assert.match(adminHtml, /position: static !important; inset: auto !important/);
  assert.match(adminHtml, /print-card-heading h2 \{ font-size: 20pt; line-height: 1\.2; \}/);
  assert.match(adminHtml, /print-card-grid strong \{ font-size: 14pt; line-height: 1\.35; \}/);
  assert.match(adminHtml, /print-card-number strong \{ font-size: 24pt; \}/);
  assert.match(serverJs, /registrationLetterheadUrl: config\.registrationLetterheadUrl/);
  assert.match(serverJs, /academic_year: applicant\.academic_year/);
});

test('authorized admins can open the applicant edit form from the list and detail page', function () {
  assert.match(adminHtml, /Koreksi Data/);
  assert.match(adminHtml, /Koreksi data pendaftar[\s\S]*?openEditDialog\(applicant\)/);
  assert.match(adminHtml, /detail-edit-button[\s\S]*?openEditDialog\(reviewingApplicant\)/);
  assert.match(adminHtml, /method: 'PUT'[\s\S]*?JSON\.stringify\(payload\)/);
  assert.match(serverJs, /app\.put\('\/api\/admin\/applications\/:registrationNumber', requireAdmin, requirePermission\('applications', 'edit'\)/);
});

test('student photo upload is part of step four rather than step two', function () {
  const stepTwo = indexHtml.match(/<section id="form-step-2"[\s\S]*?<\/section>/);
  const stepFour = indexHtml.match(/<section id="form-step-4"[\s\S]*?<\/section>/);
  assert.ok(stepTwo);
  assert.ok(stepFour);
  assert.doesNotMatch(stepTwo[0], /id="studentPhoto"/);
  assert.match(stepFour[0], /id="studentPhoto" data-upload-key="studentPhoto"/);
});

test('account deletion uses a custom confirmation dialog instead of a browser prompt', function () {
  assert.match(adminHtml, /id="account-delete-confirm-dialog"/);
  assert.match(adminHtml, /accountDeleteDialog\.showModal\(\)/);
  assert.match(adminHtml, /accountDeleteInput\.value !== 'HAPUS'/);
  assert.doesNotMatch(adminHtml, /const confirmation = prompt\([\s\S]*?Akun/);
});

test('applicant filters use a compact toggle panel, custom dropdowns, and two-month date range', function () {
  assert.match(adminHtml, /id="application-count" hidden/);
  assert.match(adminHtml, /id="application-filter-toggle"[^>]*aria-controls="application-filter-panel"/);
  assert.match(adminHtml, /id="application-filter-panel" class="application-filter-panel" hidden/);
  assert.match(adminHtml, /id="application-filter-reset"/);
  assert.match(adminHtml, /function enhanceAdminApplicationSelect\(select\)/);
  assert.match(adminHtml, /function initializeAdminDateRange\(options\)/);
  assert.match(adminHtml, /renderMonth\(new Date\(visibleMonth\.getFullYear\(\), visibleMonth\.getMonth\(\) \+ 1, 1\)\)/);
  assert.match(adminHtml, /application-date-range-summary/);
  assert.match(adminHtml, /application-date-range-actions/);
  assert.match(adminHtml, /application-filter-grid/);
});

test('trash page supports selection, icon actions, permanent-delete confirmation, and 30-day retention', function () {
  assert.match(adminHtml, /id="select-all-trash"/);
  assert.match(adminHtml, /data-trash-select/);
  assert.match(adminHtml, /id="trash-selection-bar"/);
  assert.match(adminHtml, /id="trash-delete-confirm-dialog"/);
  assert.match(adminHtml, /aria-label', 'Pulihkan pendaftar ' \+ applicant\.student_name/);
  assert.match(adminHtml, /aria-label', 'Hapus permanen pendaftar ' \+ applicant\.student_name/);
  assert.doesNotMatch(adminHtml, /Pendaftar yang dihapus dari daftar aktif dapat dipulihkan di sini\./);
  assert.doesNotMatch(adminHtml, /id="reload-trash-button"/);
  assert.match(serverJs, /app\.delete\('\/api\/admin\/trash\/:registrationNumber'/);
  assert.match(serverJs, /app\.delete\('\/api\/admin\/trash'/);
  assert.match(serverJs, /30 \* 24 \* 60 \* 60 \* 1000/);
  assert.match(serverJs, /setInterval\(runTrashRetention, 24 \* 60 \* 60 \* 1000\)/);
});

test('admin filters use high-contrast colors and bounce animation for popups', function () {
  assert.match(adminHtml, /\.application-filter-primary button \{[^}]*background: #ea580c;[^}]*color: #fff;/);
  assert.match(adminHtml, /\.application-select-trigger \{[^}]*background: #fff !important;[^}]*color: #1f2937 !important;/);
  assert.match(adminHtml, /\.application-select-option \{[^}]*background: #fff;[^}]*color: #1f2937;/);
  assert.match(adminHtml, /\.section \.application-date-range-day\.in-range \{[^}]*color: #1e40af;[^}]*background: #dbeafe;/);
  assert.match(adminHtml, /\.section \.application-date-range-day\.range-start,[\s\S]*?color: #fff;[^}]*background: #2563eb;/);
  assert.match(adminHtml, /dialog\[open\] \{ animation: popup-bounce-in/);
  assert.match(adminHtml, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(adminHtml, /#applications-page \.application-select-option,[\s\S]*?background-image: none !important;/);
});

test('sidebar collapse control sits beside the Dashboard label', function () {
  assert.match(adminHtml, /<div class="sidebar-dashboard-row">[\s\S]*?<button type="button" class="active" data-page-target="dashboard-page"[\s\S]*?<button id="sidebar-collapse-toggle"/);
  assert.match(adminHtml, /\.sidebar-dashboard-row \{ display: flex;/);
  assert.match(adminHtml, /\.sidebar-dashboard-row > \[data-page-target="dashboard-page"\] \{ flex: 1 1 auto;/);
  assert.match(adminHtml, /\.sidebar-collapsed \.sidebar-collapse-toggle \{ order: -1; \}/);
});

test('profile menu uses solid neutral actions and profile dialogs omit helper descriptions', function () {
  assert.match(adminHtml, /\.profile-menu button \{[^}]*background: #fff;/);
  assert.match(adminHtml, /\.profile-menu button:hover \{[^}]*background: #dbeafe;/);
  assert.match(adminHtml, /#profile-menu #edit-profile-button,[\s\S]*?#change-password-button:hover \{ color: #fff; \}/);
  assert.doesNotMatch(adminHtml, /Perbarui nama dan foto yang ditampilkan pada akun admin\./);
  assert.doesNotMatch(adminHtml, /Gunakan password minimal 12 karakter\./);
});

test('admin logout uses a custom confirmation dialog and login password eye has no colored background', function () {
  assert.match(adminHtml, /id="admin-logout-confirm-dialog"/);
  assert.match(adminHtml, /adminLogoutDialog\.showModal\(\)/);
  assert.match(adminHtml, /api\('\/api\/admin\/logout', \{ method: 'POST' \}\)/);
  assert.match(adminHtml, /#login-card \.login-password-toggle \{[^}]*background: transparent !important;[^}]*transition: none !important;[^}]*transform: translateY\(-50%\) !important;/);
  assert.match(adminHtml, /#login-card \.login-password-toggle:hover,[\s\S]*?#login-card \.login-password-toggle:active \{[^}]*background: transparent !important;[^}]*transform: translateY\(-50%\) !important;/);
});

test('admin session loading uses a 0 to 100 percent progress bar', function () {
  assert.match(adminHtml, /id="admin-loading-percent">0%<\/strong>/);
  assert.match(adminHtml, /role="progressbar" aria-label="Memuat sesi admin"/);
  assert.match(adminHtml, /function setAdminLoadingProgress\(value\)/);
  assert.match(adminHtml, /setAdminLoadingProgress\(100\)/);
  assert.match(adminHtml, /startAdminLoadingProgress\(\)/);
});

test('activity log has clear history deletion, compact filters, and shared two-month date range', function () {
  assert.doesNotMatch(adminHtml, /Riwayat perubahan yang dilakukan melalui akun admin, tanpa menyimpan isi data formulir\./);
  assert.doesNotMatch(adminHtml, /id="reload-activity-button"/);
  assert.match(adminHtml, /id="delete-all-activity-button"/);
  assert.match(adminHtml, /id="activity-delete-confirm-dialog"/);
  assert.match(adminHtml, /id="activity-date-range-trigger"/);
  assert.match(adminHtml, /initializeAdminDateRange\(\{\s*prefix: 'activity'/);
  assert.match(adminHtml, /activity-filter-grid/);
  assert.match(serverJs, /app\.delete\('\/api\/admin\/activity-log'/);
  assert.match(serverJs, /DELETE FROM admin_activity_log/);
  assert.match(serverJs, /request\.method === 'DELETE' && requestPath === '\/api\/admin\/activity-log'/);
});

test('contact person and WhatsApp gateway settings use clean labels, numeric phone input, and custom provider dropdown', function () {
  assert.doesNotMatch(adminHtml, /Klik Tambah Contact Person, isi nama dan nomor WhatsApp/);
  assert.doesNotMatch(adminHtml, /for="contact-label"/);
  assert.match(adminHtml, /phone\.pattern = '\[0-9\]\*'/);
  assert.match(adminHtml, /phone\.value = String\(contact\.phone \|\| ''\)\.replace\(\/\\D\/g, ''\)/);
  assert.match(adminHtml, /whatsappTestPhone\.addEventListener\('keydown'/);
  assert.match(adminHtml, /id="whatsapp-test-phone" type="tel" inputmode="numeric"/);
  assert.match(adminHtml, /whatsappTestPhone\.value = whatsappTestPhone\.value\.replace\(\/\\D\/g, ''\)/);
  assert.doesNotMatch(adminHtml, /Kelola penyedia, token, dan notifikasi WhatsApp/);
  assert.doesNotMatch(adminHtml, /Pilih Fonnte untuk mengirim langsung lewat API/);
  assert.doesNotMatch(adminHtml, /Token sudah tersimpan\. Kosongkan kolom/);
  assert.doesNotMatch(adminHtml, /Tes memakai penyedia dan token yang sudah disimpan/);
  assert.doesNotMatch(adminHtml, /Nomor tujuan dipilih berurutan/);
  assert.doesNotMatch(adminHtml, /Untuk webhook kustom/);
  assert.match(adminHtml, /'whatsapp-provider'/);
  assert.match(adminHtml, /#whatsapp-settings-form \{ gap: 16px 14px/);
  assert.match(adminHtml, /application-filter-primary button \{[^}]*background: #ea580c;[^}]*color: #fff;/);
  assert.match(serverJs, /label === 'Contact Person SPMB' \? 'Contact Person'/);
});

test('master-data descriptions are removed and applicant selected dropdown options use soft blue', function () {
  const removedText = [
    'Promo ini berlaku untuk pendaftar pertama pada tahun ajaran aktif.',
    'Maksimal 6 foto.',
    'Atur nama tahap, keterangan, tanggal, status, dan urutan tampil.',
    'Jawaban ditampilkan pada beranda.',
    'Bagian ini tidak ditampilkan di beranda sampai ada informasi yang diisi.',
    'Kelola dokumen yang ditampilkan pada halaman Dokumen publik',
    'Pilih gambar kop lama atau susun kop',
    'Baris tahun pelajaran bawaan',
    'Ukuran isi cetak menggunakan 14 pt',
    'ID tujuan disimpan di server.',
    'Apps Script harus dijalankan sebagai pemilik',
    'Kosongkan untuk memakai SPREADSHEET_ID',
    'Berkas siswa disalin ke folder privat',
    'Kelola akun admin dan hak akses menu',
    'Pemilik selalu memiliki akses penuh.'
  ];
  removedText.forEach(function (text) {
    assert.doesNotMatch(adminHtml, new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  });

  test('applicant page hides empty applicant and sync status text', function () {
    assert.match(adminHtml, /id="sync-banner" class="sync-banner" role="status" hidden/);
    assert.match(adminHtml, /id="applications-status" class="status-line" role="status" hidden/);
    assert.doesNotMatch(adminHtml, /setStatus\('applications-status', 'Belum ada data pendaftar\.'/);
    assert.doesNotMatch(adminHtml, /Belum ada data pendaftar\./);
    assert.doesNotMatch(adminHtml, /Sheets belum terhubung: atur URL Apps Script dan token di Railway/);
    assert.doesNotMatch(adminHtml, /Drive belum aktif: cek URL\/token Apps Script di Railway dan Folder ID di Master Data → Google Drive & Sheets/);
  });
  assert.doesNotMatch(adminHtml, /id="reload-users-button"/);
  assert.match(adminHtml, /\.application-select-option\.is-selected \{[^}]*color: #1d4ed8;[^}]*background: #dbeafe;/);
});

test('date range pickers use a neutral blue calendar palette across admin modules', function () {
  const dateRangeStyles = adminHtml.slice(
    adminHtml.indexOf('.application-date-range-trigger { display: flex'),
    adminHtml.indexOf('.filters .filter-date')
  );
  assert.match(dateRangeStyles, /\.section \.application-date-range-day\.in-range \{[^}]*background: #dbeafe;/);
  assert.match(dateRangeStyles, /\.section \.application-date-range-day\.range-start,[\s\S]*?background: #2563eb;/);
  assert.match(dateRangeStyles, /#application-date-range-apply,[\s\S]*?#activity-date-range-apply \{[^}]*background: #2563eb;/);
  assert.doesNotMatch(dateRangeStyles, /#(?:ea580c|fb923c|f97316|f43f5e|fff7ed|ffedd5|fed7aa|c2410c|9a3412)\b/i);
});

test('backup, file manager, and old archive sections omit requested descriptive text', function () {
  assert.doesNotMatch(adminHtml, /Snapshot mencakup database, dokumen pendaftar, dan file publik sekolah\./);
  assert.doesNotMatch(adminHtml, /Kelola dokumen unggahan pendaftar yang tersimpan di Railway\./);
  assert.doesNotMatch(adminHtml, /Hapus dokumen di tabel ini hanya menghapus file lokal Railway/);
  assert.doesNotMatch(adminHtml, /Menghapus satu arsip berarti menghapus seluruh snapshot tersebut/);
  assert.doesNotMatch(adminHtml, /Backup terbaru dilindungi agar selalu tersisa satu snapshot/);
  assert.doesNotMatch(adminHtml, /backup tersedia\./);
  assert.doesNotMatch(adminHtml, /file ditemukan\./);
  assert.doesNotMatch(adminHtml, /berkas pendaftar tercatat/);
  assert.doesNotMatch(adminHtml, /Backup otomatis berjalan setiap 24 jam/);
  assert.match(adminHtml, /<h2>Backup Data<\/h2>/);
  assert.match(adminHtml, /id="create-backup-button"/);
  assert.match(adminHtml, /<h2>Manajer File<\/h2>/);
  assert.match(adminHtml, /id="file-manager-search"/);
  assert.match(adminHtml, /<h3>Arsip Backup Lama<\/h3>/);
  assert.match(adminHtml, /#backups-page \.section-heading > button,[\s\S]*?width: 100%;/);
});

test('numeric custom fields with choices render as dropdowns and reject nonnumeric values', function () {
  assert.match(indexHtml, /field\.type === 'select' \|\| \(field\.type === 'number' && field\.options\.length > 0\)/);
  assert.match(adminHtml, /field\.type === 'select' \|\| \(field\.type === 'number' && field\.options\.length > 0\)/);
  assert.ok(serverJs.includes('return !/^\\d+$/.test(option);'));
  assert.ok(serverJs.includes("field.type === 'number' && !/^\\d+$/.test(value)"));
});

test('new and edited applicants use every active configured field, including custom data', function () {
  assert.match(adminHtml, /function renderAdminRegistrationFields\(\)[\s\S]*?siteConfig\.formFields \|\| \[\]\)\.filter\(function \(field\) \{ return field\.active; \}\)/);
  assert.match(adminHtml, /function buildEditForm\(applicant\)[\s\S]*?config\.formFields \|\| \[\]\)\.filter\(function \(field\) \{ return field\.active; \}\)/);
  assert.match(adminHtml, /dataset\.editFieldCustom[\s\S]*?payload\.customData\[key\] = control\.value/);
  assert.match(serverJs, /validateApplicantUpdate\(request\.body, existing, \{ includeCustomData: true \}\)/);
  assert.match(serverJs, /custom_data_json = @customDataJson/);
});

test('student and admin biodata print use readable multi-page A4 layout', function () {
  assert.match(adminHtml, /#print-applicant-summary \{[^}]*font-size: 16pt/);
  assert.match(adminHtml, /#print-applicant-summary \.print-summary-table \{[^}]*font-size: 16pt/);
  assert.match(indexHtml, /#print-biodata \{ font-size: 16pt; \}/);
  assert.match(indexHtml, /#print-biodata \.biodata-table \{[^}]*font-size: 16pt/);
  assert.match(indexHtml, /biodata-meta-item \{[^}]*border: 1px solid/);
  assert.match(adminHtml, /print-summary-meta-item \{[^}]*border: 1px solid/);
  assert.match(indexHtml, /biodata-documents-table col:last-child \{ width: 40%; \}/);
  assert.match(adminHtml, /print-summary-documents-table col:last-child \{ width: 40%; \}/);
  assert.match(indexHtml, /class="biodata-documents-table">\s*<colgroup><col><col><\/colgroup>/);
  assert.match(indexHtml, /biodata-table \{ width: 92%; max-width: 100%; margin: 0 auto; table-layout: fixed/);
  assert.match(adminHtml, /print-summary-table \{ width: 92%; max-width: 100%; margin: 0 auto; table-layout: fixed/);
  assert.match(indexHtml, /biodata-signature-location-date \{ display: block; min-width: 90mm; white-space: nowrap; \}/);
  assert.match(adminHtml, /print-summary-signature-date \{ display: block; min-width: 90mm; white-space: nowrap; \}/);
  assert.match(indexHtml, /@page \{ size: A4 portrait; margin: 15mm; \}/);
  assert.match(indexHtml, /biodata-section \{ break-inside: auto; page-break-inside: auto; \}/);
  assert.match(indexHtml, /biodata-section\[data-print-group="Data Orang Tua\/Wali"\] \{ break-before: page; page-break-before: always; \}/);
  assert.match(indexHtml, /biodata-table tr \{ break-inside: avoid; page-break-inside: avoid; \}/);
  assert.match(indexHtml, /biodata-heading p \{ margin: 2px 0; line-height: 1\.25; \}/);
  assert.match(indexHtml, /biodata-signature \{ width: 90mm !important; margin-top: 12px; line-height: 1\.25; \}/);
  assert.match(adminHtml, /@page \{ size: A4 portrait; margin: 12mm; \}/);
  assert.match(adminHtml, /print-summary-section \{ break-inside: auto; page-break-inside: auto; \}/);
  assert.match(adminHtml, /print-summary-section\[data-print-group="Data Orang Tua\/Wali"\] \{ break-before: page; page-break-before: always; \}/);
  assert.match(adminHtml, /print-summary-table tr \{ break-inside: avoid; page-break-inside: avoid; \}/);
});

test('school NPSN prints immediately after the previous-school field', function () {
  assert.match(indexHtml, /field\.key === 'schoolOrigin' \|\| \/npsn\/i\.test\(field\.key \+ ' ' \+ field\.label\)/);
  assert.match(adminHtml, /field\.key === 'schoolOrigin' \|\| \/npsn\/i\.test\(field\.key \+ ' ' \+ field\.label\)/);
  assert.match(indexHtml, /field\.key === 'schoolOrigin' \? 0 : \/npsn\/i\.test\(field\.key \+ ' ' \+ field\.label\) \? 1 : 2/);
  assert.match(adminHtml, /field\.key === 'schoolOrigin' \? 0 : \/npsn\/i\.test\(field\.key \+ ' ' \+ field\.label\) \? 1 : 2/);
});

test('admin can mark physically received documents and print them as present', function () {
  assert.match(adminHtml, /id="edit-documents"/);
  assert.match(adminHtml, /data-physical-document-key/);
  assert.match(adminHtml, /payload\.physicalDocumentKeys =/);
  assert.match(adminHtml, /physical_document_keys \|\| \[\]\)\.forEach\(function \(key\) \{ uploadedDocumentKeys\.add\(key\); \}\)/);
  assert.match(serverJs, /physical_documents_json TEXT NOT NULL DEFAULT '\[\]'/);
  assert.match(serverJs, /sanitizePhysicalDocumentKeys\(/);
  assert.match(serverJs, /physical_documents_json = @physicalDocumentsJson/);
  assert.match(adminHtml, /print-summary-signature \{[^}]*margin: 8mm 0 0 auto/);
  assert.match(adminHtml, /Mode kop biodata/);
  assert.match(adminHtml, /id="master-documents"[^>]*>Dokumen Sekolah/);
});

test('admin can upload replacement documents from the applicant edit form', function () {
  assert.match(adminHtml, /function renderEditDocuments\(applicant, config\)/);
  assert.match(adminHtml, /data-edit-document-upload/);
  assert.match(adminHtml, /payload\.uploads\[input\.dataset\.editDocumentUpload\] = upload/);
  assert.match(adminHtml, /Sudah diterima secara fisik/);
  assert.match(serverJs, /const uploads = request\.body && request\.body\.uploads !== undefined \? request\.body\.uploads : \{\}/);
  assert.match(serverJs, /decodeUpload\(uploads\[key\], key, definition\)/);
  assert.match(serverJs, /ON CONFLICT\(applicant_id, field_key\) DO UPDATE SET[\s\S]*queueDriveSync\(existing\.id, item\.key\)/);
  assert.match(serverJs, /reviews\[item\.key\] = \{ status: 'pending', note: '', updatedAt: now \}/);
});

test('admin can cancel document and field revision requests', function () {
  assert.match(adminHtml, /button\.textContent = 'Batalkan Revisi'/);
  assert.match(adminHtml, /cancelApplicantRevisions\(applicant, items, button\)/);
  assert.match(adminHtml, /updateApplicantReview\(applicant, item\.key, item\.type, 'pending', ''\)/);
  assert.match(adminHtml, /appendCancelRevisionButton\(revisionNotice, applicant, \[\{ key: config\.key, type: 'document' \}\]\)/);
  assert.match(adminHtml, /appendCancelRevisionButton\(studentRevisionNotice, applicant, studentRevisionFields\.map/);
  assert.match(adminHtml, /appendCancelRevisionButton\(parentRevisionNotice, applicant, parentRevisionFields\.map/);
});

test('edit icons use a white stroke and stay compact beside registration numbers', function () {
  assert.match(adminHtml, /\.registration-number-edit \{[^}]*width: 20px;[^}]*color: #fff !important/);
  assert.match(adminHtml, /\.registration-number-edit svg \{[^}]*stroke: #fff/);
  assert.match(adminHtml, /\.action-icon\.action-edit \{[^}]*color: #fff/);
});

test('numeric form fields strip non-digit characters as the user types', function () {
  assert.match(indexHtml, /function bindDigitsOnlyInput\(control\)[\s\S]*?previousValue\.replace\(\/\\D\/g, ''\)/);
  assert.match(adminHtml, /function bindDigitsOnlyInput\(control\)[\s\S]*?previousValue\.replace\(\/\\D\/g, ''\)/);
});

test('student WhatsApp field displays the +62 dialing prefix', function () {
  assert.ok(indexHtml.includes('>+62</span><input class="field-control digit-field rounded-l-none" id="studentPhone"'));
  assert.match(indexHtml, /id="studentPhone"[^>]*pattern="\[0-9\]\{10,14\}"/);
});
