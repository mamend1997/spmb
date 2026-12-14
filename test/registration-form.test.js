const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const formHtml = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const serverJs = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
const themeCss = fs.readFileSync(path.join(__dirname, '..', 'assets', 'spmb-theme.css'), 'utf8');

test('all four registration steps expose clickable navigation buttons', function () {
  const targets = Array.from(formHtml.matchAll(
    /<button\b(?=[^>]*\btype="button")(?=[^>]*\bdata-step-target="(\d+)")[^>]*>/g
  )).map(function (match) { return Number(match[1]); });
  assert.deepEqual(targets, [1, 2, 3, 4]);
  assert.match(formHtml, /setActiveStep\(Number\(button\.dataset\.stepTarget\), true\);/);
  assert.match(formHtml, /saveFormDraft\(\);/);
});

test('registration checks every step before displaying the confirmation', function () {
  assert.match(formHtml, /function validateAllSteps\(\)[\s\S]*?stepNumber <= formSteps\.length/);
  assert.match(formHtml, /if \(!validateAllSteps\(\)\) return;\s*showRegistrationConfirmation\(\);/);
});

test('successful registration offers a printable biodata with configured fields and school letterhead', function () {
  assert.match(formHtml, /id="print-biodata"/);
  assert.match(formHtml, /id="biodata-letterhead"/);
  assert.match(formHtml, /id="biodata-groups"/);
  assert.match(formHtml, /id="biodata-print-location-date"/);
  assert.match(formHtml, /id="biodata-signature-name"/);
  assert.match(formHtml, /id="biodata-documents-section"/);
  assert.match(formHtml, /id="biodata-document-rows"/);
  assert.match(formHtml, /documentData\.hasFile \? 'Ada' : 'Tidak Ada'/);
  assert.match(formHtml, /renderRegistrationBiodata\(result\.registrationData\)/);
  assert.match(formHtml, /printRegistrationDocument\('biodata'/);
  assert.match(serverJs, /function makeRegistrationData\(applicant, config\)[\s\S]*?documents: documents/);
  assert.match(serverJs, /hasFile: uploadedDocuments\.has\(document\.key\)/);
});

test('registration step one includes conditional recommendation fields and a custom date picker', function () {
  assert.match(serverJs, /key: 'recommendation'.*options: \['Media Sosial', 'Teman', 'Alumni', 'Guru', 'Lain-lain'\]/);
  assert.match(serverJs, /key: 'friendName'.*custom: true/);
  assert.match(serverJs, /key: 'alumniName'.*custom: true/);
  assert.match(serverJs, /key: 'teacherName'.*custom: true/);
  assert.match(serverJs, /key: 'otherRecommendation'.*custom: true/);
  assert.match(formHtml, /function updateRecommendationFields\(\)[\s\S]*?Teman: 'custom-friendName'/);
  assert.match(formHtml, /id="birthDate" name="birthDate" type="text"[\s\S]*?data-custom-date/);
  assert.match(formHtml, /function createCustomDatePicker/);
  assert.match(formHtml, /class="date-picker-panel"/);
});

test('registration dropdowns use an accessible custom component with keyboard support', function () {
  assert.match(formHtml, /function enhanceCustomDropdown\(select\)/);
  assert.match(formHtml, /function refreshCustomDropdown\(select\)/);
  assert.match(formHtml, /aria-haspopup', 'listbox'/);
  assert.match(formHtml, /event\.key === 'Enter' \|\| event\.key === ' '/);
  assert.match(formHtml, /event\.key === 'Escape'/);
  assert.match(formHtml, /panel\.className = 'custom-dropdown-panel'/);
  assert.match(formHtml, /document\.querySelectorAll\('#spmb-form select'\)/);
  assert.match(formHtml, /fieldParents\[4\]\.querySelectorAll\('\.file-input'\)[\s\S]*?enhanceCustomDropdowns\(\)/);
});

test('public popups use bounce animation with reduced-motion fallback', function () {
  assert.match(themeCss, /#modal:not\(\.hidden\) > div \{/);
  assert.match(themeCss, /@keyframes popup-bounce-in/);
  assert.match(themeCss, /@media \(prefers-reduced-motion: reduce\)/);
});

test('birth date picker supports month and year selection without scrolling the page', function () {
  assert.match(formHtml, /monthSelect\.setAttribute\('aria-label', 'Pilih bulan'\)/);
  assert.match(formHtml, /yearSelect\.setAttribute\('aria-label', 'Pilih tahun'\)/);
  assert.match(formHtml, /for \(let year = minimumYear; year <= maximumYear; year \+= 1\)/);
  assert.match(formHtml, /event\.preventDefault\(\);\s*event\.stopPropagation\(\);/);
  assert.match(formHtml, /previous\.addEventListener\('click', function \(event\)/);
  assert.match(formHtml, /next\.addEventListener\('click', function \(event\)/);
  assert.match(formHtml, /button\.addEventListener\('click', function \(event\)/);
  assert.match(formHtml, /input\.addEventListener\('input', formatDateInput\)/);
  assert.match(formHtml, /input\.addEventListener\('focus', function \(\)/);
  assert.match(formHtml, /let digits = input\.value\.replace\(\/\\D\/g, ''\)/);
  assert.match(formHtml, /input\.setSelectionRange\(formatted\.length, formatted\.length\)/);
  assert.match(formHtml, /if \(year < 2005 \|\| year > 2015/);
  assert.match(formHtml, /if \(digits\.length >= 2 && Number\(digits\.slice\(0, 2\)\) > 31\)/);
  assert.match(formHtml, /if \(digits\.length >= 4 && Number\(digits\.slice\(2, 4\)\) > 12\)/);
  assert.match(formHtml, /formatted\.length === 10 && !completeIso/);
});

test('help card stays inside the form area so it shares the form width', function () {
  assert.match(formHtml, /<section id="formulir" class="form-area">[\s\S]*?<section id="help-card"[\s\S]*?<\/section>\s*<\/section>/);
  assert.match(formHtml, /id="help-card" class="[^"]*w-full/);
  assert.match(formHtml, /id="form-card" class="[^"]*rounded-xl/);
});

test('registration page omits requested instructional helper text', function () {
  const removedText = [
    'Pastikan seluruh data telah diperiksa sebelum dikirim.',
    'Periksa status wajib atau opsional pada setiap berkas.',
    'Format PDF/JPG/PNG, maksimal 2 MB per berkas.',
    'Nama berkas yang dipilih ditampilkan di bawah kolom.',
    'Berkas disimpan privat dan perlu dipilih ulang jika halaman dimuat kembali.',
    'Isian tersimpan sementara di browser ini dan dipulihkan saat halaman dimuat ulang.',
    'Berkas perlu dipilih kembali.',
    'Lengkapi data ayah, ibu, serta alamat domisili.',
    'Hanya angka (tepat 16 digit)',
    'Hanya angka (10–14 digit, boleh diawali 0)',
    'Wajib menyertakan simbol @ dan domain yang valid',
    'Informasi biaya ditetapkan oleh panitia.'
  ];
  removedText.forEach(function (text) {
    assert.doesNotMatch(formHtml, new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  });

});

test('registration page hides requested header and intro text', function () {
  assert.doesNotMatch(formHtml, /Isi data dengan lengkap dan benar\. Anda dapat melanjutkan pengisian secara bertahap\./);
  assert.doesNotMatch(formHtml, /id="page-title"/);
  assert.doesNotMatch(formHtml, /id="academic-year"/);
  assert.doesNotMatch(formHtml, /Silahkan isi seluruh data diri calon peserta didik baru/);
});

test('registration card omits the empty legacy header block', function () {
  assert.doesNotMatch(formHtml, /<div class="border-b border-slate-100 px-5 py-5 sm:px-6 sm:py-6">/);
  assert.match(formHtml, /<section id="form-card"[^>]*>[\s\S]*?<form id="spmb-form"/);
});

test('registration title moves into the form box and uploads allow only JPG/PNG up to 1 MB', function () {
  assert.match(formHtml, /<div class="mb-4 rounded-xl border border-orange-100 bg-orange-50 px-4 py-3 text-center">[\s\S]*?<h2[^>]*>Formulir Pendaftaran SPMB<\/h2>/);
  assert.doesNotMatch(formHtml, /<div class="form-area-heading no-print">/);
  assert.match(formHtml, /const allowed = \['image\/jpeg', 'image\/png'\]/);
  assert.match(formHtml, /const maxKB = 1024/);
  assert.match(formHtml, /input\.accept = '\.jpg,.jpeg,.png,image\/jpeg,image\/png'/);
  assert.match(formHtml, /input\.dataset\.maxKb = '1024'/);
  assert.doesNotMatch(formHtml, /Hanya angka \(tepat 10 digit\)/);
  assert.doesNotMatch(formHtml, /Hubungi panitia penerima siswa baru SMK PGRI Cikoneng melalui WhatsApp\./);
  assert.match(serverJs, /const extensions = \['jpg', 'jpeg', 'png'\]/);
  assert.match(serverJs, /const maxKB = 1024/);
});

test('form card allows dropdown panels to overlap the help card without clipping', function () {
  const themeCss = fs.readFileSync(path.join(__dirname, '..', 'assets', 'spmb-theme.css'), 'utf8');
  assert.match(themeCss, /#form-card \{[\s\S]*?overflow: visible;/);
  assert.match(themeCss, /#form-card \{[\s\S]*?z-index: 2;/);
  assert.match(themeCss, /#help-card \{[\s\S]*?z-index: 1;/);
});

test('saved configs automatically receive recommendation fields added by this release', function () {
  assert.match(serverJs, /recommendationKeys[\s\S]*?initialConfig\.formFields\.filter[\s\S]*?configuredKeys/);
  assert.match(serverJs, /fields\.push\(structuredClone\(field\)\)/);
});
