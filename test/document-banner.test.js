const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const adminHtml = fs.readFileSync(path.join(__dirname, '..', 'Admin.html'), 'utf8');
const documentsHtml = fs.readFileSync(path.join(__dirname, '..', 'documents.html'), 'utf8');
const homeHtml = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const portalHtml = fs.readFileSync(path.join(__dirname, '..', 'portal.html'), 'utf8');
const searchHtml = fs.readFileSync(path.join(__dirname, '..', 'search.html'), 'utf8');
const serverJs = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');

test('homepage does not embed PDF previews', function () {
  assert.doesNotMatch(homeHtml, /document-preview|form-pdf-preview|scholarship-pdf-preview/);
});

test('school map iframe loads after the page load event', function () {
  assert.match(homeHtml, /mapFrame\.dataset\.mapSrc = embedUrl\.toString\(\);/);
  assert.match(homeHtml, /if \(document\.readyState === 'complete'\) loadSchoolMapFrame\(\);/);
  assert.match(homeHtml, /window\.addEventListener\('load', loadSchoolMapFrame, \{ once: true \}\);/);
  assert.doesNotMatch(homeHtml, /mapFrame\.src = embedUrl\.toString\(\);/);
});

test('all pages use a compact logo image', function () {
  const pages = [adminHtml, documentsHtml, homeHtml, portalHtml, searchHtml];
  pages.forEach(function (html) {
    assert.match(html, /\/assets\/logo-pgri-cikoneng-web\.png/);
    assert.doesNotMatch(html, /src="\/assets\/logo-pgri-cikoneng\.png"/);
  });
  const logoSize = fs.statSync(path.join(__dirname, '..', 'assets', 'logo-pgri-cikoneng-web.png')).size;
  assert.ok(logoSize < 20 * 1024, 'Compact logo should stay below 20 KB');
});

test('all pages load Google Fonts after the page load event', function () {
  const pages = [adminHtml, documentsHtml, homeHtml, portalHtml, searchHtml];
  pages.forEach(function (html) {
    assert.doesNotMatch(html, /<link[^>]+fonts\.googleapis\.com[^>]+rel="stylesheet"/);
    assert.match(html, /window\.addEventListener\('load', function \(\) \{\s+var fontStylesheet/);
  });
});

test('documents page displays the banner configured by an admin upload', function () {
  assert.match(documentsHtml, /id="documents-banner"[^>]*hidden/);
  assert.match(documentsHtml, /config\.documentsBannerUrl/);
  assert.match(adminHtml, /data-asset="documentsBanner"/);
  assert.match(serverJs, /documentsBanner: \{ key: 'documentsBannerUrl'.*permission: 'documents' \}/);
});

test('Contact Person WhatsApp has its own admin menu and settings permission', function () {
  assert.match(adminHtml, /data-master-anchor="contactPersons" data-permission-menu="contactPersons"/);
  assert.match(adminHtml, /id="contact-person-settings"[^>]*data-master-section="contactPersons"/);
  assert.match(serverJs, /contactPersons: \['contactLabel', 'contactPersons'\]/);
  assert.match(serverJs, /'contact-person-whatsapp'/);
});
