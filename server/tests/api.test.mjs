import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createApp, ensureDbReady } from '../src/app.js';
import { getDb, closeDb } from '../src/db/database.js';
import { config } from '../src/config.js';

const app = createApp();
await ensureDbReady();
const server = http.createServer(app);

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;

async function req(urlPath, { method = 'GET', body, token, cookie, headers = {} } = {}) {
  const h = { ...headers };
  if (token) h.Authorization = `Bearer ${token}`;
  if (cookie) h.Cookie = cookie;
  let payload = body;
  if (body && !(body instanceof FormData) && typeof body === 'object') {
    h['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(`${baseUrl}${urlPath}`, { method, headers: h, body: payload });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  return { status: res.status, json, text, headers: res.headers };
}

try {
  console.log('1. Checking all 25 required Turso/SQLite tables...');
  const db = getDb();
  const tables = (await db.all("SELECT name FROM sqlite_master WHERE type='table'")).map(
    (t) => t.name
  );
  const requiredTables = [
    'users',
    'admin_users',
    'customers',
    'products',
    'product_images',
    'categories',
    'frame_shapes',
    'product_variants',
    'lens_types',
    'lens_coatings',
    'prescriptions',
    'carts',
    'cart_items',
    'orders',
    'order_items',
    'addresses',
    'wishlists',
    'wishlist_items',
    'homepage_sections',
    'website_settings',
    'contact_messages',
    'newsletter_subscribers',
    'lens_replacement_requests',
    'uploaded_assets',
    'tryon_sessions',
  ];
  for (const t of requiredTables) {
    assert(tables.includes(t), `Missing required table: ${t}`);
  }
  console.log(`   OK: All ${requiredTables.length} required tables verified.`);

  console.log('2. Testing health, SEO robots.txt & sitemap.xml...');
  const health = await req('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.json.status, 'ok');
  const robots = await req('/robots.txt');
  assert.equal(robots.status, 200);
  assert(robots.text.includes('Sitemap:'));
  assert(robots.text.includes('Agentmap:'));
  const llms = await req('/llms.txt');
  assert.equal(llms.status, 200);
  assert(llms.text.includes('# EYEFINITY'));
  const ard = await req('/.well-known/ard.json');
  assert.equal(ard.status, 200);
  assert.equal(ard.json.specVersion, '1.0');
  assert(Array.isArray(ard.json.entries) && ard.json.entries.length >= 3);
  const sitemap = await req('/sitemap.xml');
  assert.equal(sitemap.status, 200);
  assert(sitemap.text.includes('/product/eyefinity-hustlr-classic-207671'));
  console.log('   OK: Health & SEO endpoints passed.');

  console.log('3. Testing homepage, 60-product catalog, unisex Men+Women overlap, tiers & 15 PDF lenses...');
  const home = await req('/api/catalog/homepage');
  assert.equal(home.status, 200);
  assert(home.json.featuredOptical.length >= 4);
  assert.equal(home.json.categories.length, 4);
  assert.equal(home.json.shapes.length, 5);
  assert.equal(home.json.lensTypes.length, 15);

  const allProds = await req('/api/catalog/products');
  assert.equal(allProds.status, 200);
  assert.equal(allProds.json.products.length, 60);

  // Verify Unisex product 241186 appears in BOTH Men's AND Women's Standard!
  const menStd = await req('/api/catalog/products?category=mens-eyeglasses&tier=Standard');
  assert.equal(menStd.status, 200);
  assert(menStd.json.products.some((p) => p.product_code === '241186'));
  assert(menStd.json.products.every((p) => p.price_cad === 139 && p.price_tier === 'Standard'));

  const womenStd = await req('/api/catalog/products?category=womens-eyeglasses&tier=Standard');
  assert.equal(womenStd.status, 200);
  assert(womenStd.json.products.some((p) => p.product_code === '241186'));
  assert(womenStd.json.products.every((p) => p.price_cad === 139 && p.price_tier === 'Standard'));

  const kidsProds = await req('/api/catalog/products?category=kids-eyeglasses');
  assert.equal(kidsProds.status, 200);
  assert.equal(kidsProds.json.products.length, 10);
  assert(kidsProds.json.products.every((p) => p.price_cad === 129));

  const rect = await req('/api/catalog/products?shape=rectangle');
  assert.equal(rect.status, 200);
  assert(rect.json.products.length >= 1);
  assert(rect.json.products.every((p) => p.shape_slug === 'rectangle'));

  // Verify First Product (207671)
  const detail = await req('/api/catalog/products/eyefinity-hustlr-classic-207671');
  assert.equal(detail.status, 200);
  assert.equal(detail.json.product.product_code, '207671');
  assert.equal(detail.json.product.price_cad, 139);
  assert.equal(detail.json.product.price_tier, 'Standard');
  assert(detail.json.product.variants.length >= 5);
  const byId = await req('/api/catalog/products?search=207671');
  assert.equal(byId.status, 200);
  assert(byId.json.products.some((p) => p.product_code === '207671'));
  console.log('   OK: Catalog, tiers, unisex overlap, PDF lenses & product details passed.');

  console.log('4. Testing customer registration, login, profile & address...');
  const testEmail = `qa_${Date.now()}@eyefinity-test.ca`;
  const reg = await req('/api/auth/register', {
    method: 'POST',
    body: {
      email: testEmail,
      password: 'TestPassword!2026',
      first_name: 'QA',
      last_name: 'Tester',
      phone: '416-555-0199',
    },
  });
  assert.equal(reg.status, 201);
  const custToken = reg.json.token;
  assert(custToken);

  const addr = await req('/api/auth/addresses', {
    method: 'POST',
    token: custToken,
    body: {
      recipient_name: 'QA Tester',
      line1: '100 King St W',
      city: 'Toronto',
      province: 'ON',
      postal_code: 'M5X 1A9',
      is_default: true,
    },
  });
  assert.equal(addr.status, 201);
  console.log('   OK: Customer auth & address persistence passed.');

  console.log('5. Testing prescription validation, private file upload & security...');
  const badRx = await req('/api/prescriptions/manual', {
    method: 'POST',
    token: custToken,
    body: {
      patient_name: 'QA Tester',
      od_sph: '-30.00', // out of range
      os_sph: '-2.00',
      pd_single: '63',
      prescription_date: '2026-01-15',
    },
  });
  assert.equal(badRx.status, 400);

  const goodRx = await req('/api/prescriptions/manual', {
    method: 'POST',
    token: custToken,
    body: {
      patient_name: 'QA Tester',
      od_sph: '-2.25',
      od_cyl: '-0.50',
      od_axis: '90',
      os_sph: '-2.00',
      pd_single: '63.0',
      prescription_date: '2026-01-15',
    },
  });
  assert.equal(goodRx.status, 201);

  // Test private PDF upload (valid %PDF- header)
  const pdfBlob = new Blob([Buffer.from('%PDF-1.4\n%Mock Rx Document\n%%EOF')], {
    type: 'application/pdf',
  });
  const form = new FormData();
  form.append('file', pdfBlob, 'my_rx.pdf');
  form.append('patient_name', 'QA Tester');
  const uploadedRx = await req('/api/prescriptions/upload', {
    method: 'POST',
    token: custToken,
    body: form,
  });
  assert.equal(uploadedRx.status, 201);
  const uploadedRxId = uploadedRx.json.prescription.id;

  // Test combined Manual OD/OS + Compulsory Prescription PDF upload
  const manualForm = new FormData();
  manualForm.append('file', pdfBlob, 'manual_verified_rx.pdf');
  manualForm.append('submission_method', 'manual');
  manualForm.append('patient_name', 'QA Manual Verified');
  manualForm.append('od_sph', '-1.75');
  manualForm.append('od_cyl', '-0.50');
  manualForm.append('od_axis', '95');
  manualForm.append('os_sph', '-1.50');
  manualForm.append('pd_single', '63.0');
  manualForm.append('prescription_date', '2026-12-30');
  const manualWithFile = await req('/api/prescriptions/upload', {
    method: 'POST',
    token: custToken,
    body: manualForm,
  });
  assert.equal(manualWithFile.status, 201);
  assert.equal(manualWithFile.json.prescription.submission_method, 'manual');
  assert.equal(manualWithFile.json.prescription.od_sph, '-1.75');
  assert.equal(manualWithFile.json.prescription.original_filename, 'manual_verified_rx.pdf');
  const manualWithFileId = manualWithFile.json.prescription.id;

  // Verify unauthenticated download is BLOCKED (403)
  const unauthDownload = await req(`/api/prescriptions/${uploadedRxId}/file`);
  assert.equal(unauthDownload.status, 403);

  // Verify owner download SUCCEEDS (200)
  const ownerDownload = await req(`/api/prescriptions/${uploadedRxId}/file`, {
    token: custToken,
  });
  assert.equal(ownerDownload.status, 200);
  assert(ownerDownload.text.startsWith('%PDF-'));
  console.log('   OK: Prescription validation & private vault access control passed.');

  console.log('6. Testing wishlist, configured cart item & checkout order creation...');
  const rowan = detail.json.product;
  const wl = await req('/api/wishlist/toggle', {
    method: 'POST',
    token: custToken,
    body: { product_id: rowan.id },
  });
  assert.equal(wl.status, 200);
  assert.equal(wl.json.action, 'added');

  const cartAdd = await req('/api/cart/items', {
    method: 'POST',
    token: custToken,
    body: {
      product_id: rowan.id,
      variant_id: rowan.variants[0].id,
      item_type: 'configured_eyewear',
      quantity: 1,
      lens_type_id: home.json.lensTypes[0].id,
      coating_codes: ['anti-reflective', 'high-index-167'],
      prescription_id: goodRx.json.prescription.id,
      configuration: { vision_need: 'Single-Vision Lenses', frame_source: 'new_frame' },
    },
  });
  assert.equal(cartAdd.status, 201);
  assert.equal(cartAdd.json.items.length, 1);
  assert.equal(cartAdd.json.items[0].prescription_id, goodRx.json.prescription.id);

  const payMethods = await req('/api/payments/methods');
  assert.equal(payMethods.status, 200);
  assert.equal(payMethods.json.cod_enabled, true);
  assert.equal(payMethods.json.online_payment_enabled, true);

  // Test 6A: Online Payment Checkout
  const checkout = await req('/api/orders', {
    method: 'POST',
    token: custToken,
    body: {
      customer_name: 'QA Tester',
      customer_email: testEmail,
      customer_phone: '416-555-0199',
      payment_method: 'online',
      shipping_address: {
        line1: '100 King St W',
        city: 'Toronto',
        province: 'ON',
        postal_code: 'M5X 1A9',
        country: 'Canada',
      },
    },
  });
  assert.equal(checkout.status, 201);
  assert.equal(checkout.json.order.payment_method, 'online');
  assert.equal(checkout.json.order.payment_status, 'pending_gateway_configuration');
  assert.equal(checkout.json.order.items.length, 1);

  // Test 6B: Add to Cart + Update Quantity + Cash on Delivery (COD) Checkout
  const codCartAdd = await req('/api/cart/items', {
    method: 'POST',
    token: custToken,
    body: {
      product_id: rowan.id,
      variant_id: rowan.variants[0].id,
      item_type: 'product',
      quantity: 1,
    },
  });
  assert.equal(codCartAdd.status, 201);
  const codItemId = codCartAdd.json.items[0].id;
  const codQtyUpd = await req(`/api/cart/items/${codItemId}`, {
    method: 'PATCH',
    token: custToken,
    body: { quantity: 2 },
  });
  assert.equal(codQtyUpd.status, 200);
  assert.equal(codQtyUpd.json.itemCount, 2);

  const codCheckout = await req('/api/orders', {
    method: 'POST',
    token: custToken,
    body: {
      customer_name: 'QA Tester',
      customer_email: testEmail,
      customer_phone: '416-555-0199',
      payment_method: 'cod',
      shipping_address: {
        line1: '100 King St W',
        city: 'Toronto',
        province: 'ON',
        postal_code: 'M5X 1A9',
        country: 'Canada',
      },
    },
  });
  assert.equal(codCheckout.status, 201);
  assert.equal(codCheckout.json.order.payment_method, 'cod');
  assert.equal(codCheckout.json.order.payment_provider, 'cash_on_delivery');
  assert.equal(codCheckout.json.order.payment_status, 'unpaid');
  assert.equal(codCheckout.json.order.order_status, 'in_optical_lab');
  console.log(`   OK: Online (${checkout.json.order.order_number}) & COD (${codCheckout.json.order.order_number}) orders created cleanly.`);

  console.log('7. Testing lens replacement, contact & newsletter...');
  const lr = await req('/api/lens-replacement', {
    method: 'POST',
    token: custToken,
    body: {
      customer_name: 'QA Tester',
      customer_email: testEmail,
      frame_brand: 'Moscot',
      frame_model: 'Lemtosh',
      frame_material: 'acetate',
      frame_type: 'full_rim',
      frame_condition: 'excellent',
      lens_type_id: home.json.lensTypes[0].id,
      coating_codes: ['anti-reflective'],
      prescription_id: uploadedRxId,
      acknowledged_inspection_policy: true,
    },
  });
  assert.equal(lr.status, 201);
  assert.equal(lr.json.request.compatibility_status, 'pending_lab_inspection');

  const nl = await req('/api/public/newsletter', {
    method: 'POST',
    body: { email: testEmail },
  });
  assert.equal(nl.status, 201);

  const ct = await req('/api/public/contact', {
    method: 'POST',
    body: {
      full_name: 'QA Tester',
      email: testEmail,
      subject: 'Fitting inquiry',
      message: 'Testing contact message persistence in SQLite.',
    },
  });
  assert.equal(ct.status, 201);
  console.log('   OK: Lens replacement, newsletter & contact passed.');

  console.log('8. Testing Admin auth, dashboard, product CRUD, order & settings update...');
  // Non-admin blocked from admin endpoints
  const forbiddenAdmin = await req('/api/admin/dashboard', { token: custToken });
  assert.equal(forbiddenAdmin.status, 403);

  const adminLogin = await req('/api/auth/login', {
    method: 'POST',
    body: { email: config.adminSeedEmail, password: config.adminSeedPassword },
  });
  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.json.token;

  // Regression check: GET /api/cart as admin with an existing guest session header must return 200
  const guestSid = 'qa_guest_session_token_regression_test_01';
  const guestCartRes = await req('/api/cart', { headers: { 'x-session-id': guestSid } });
  assert.equal(guestCartRes.status, 200);
  const adminCartRes = await req('/api/cart', {
    token: adminToken,
    headers: { 'x-session-id': guestSid },
  });
  assert.equal(adminCartRes.status, 200);

  const dash = await req('/api/admin/dashboard', { token: adminToken });
  assert.equal(dash.status, 200);
  assert(dash.json.stats.total_orders >= 1);

  // Admin can securely download customer's private prescription PDF
  const adminRxDownload = await req(`/api/prescriptions/${uploadedRxId}/file`, {
    token: adminToken,
  });
  assert.equal(adminRxDownload.status, 200);

  // Admin Image Upload Security & Persistence Test (valid PNG vs fake executable)
  const validPng = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  ]);
  const imgForm = new FormData();
  imgForm.append('image', new Blob([validPng], { type: 'image/png' }), 'qa_frame.png');
  const uploadedImg = await req('/api/admin/upload-image', {
    method: 'POST',
    token: adminToken,
    body: imgForm,
  });
  assert.equal(uploadedImg.status, 201);
  assert(
    uploadedImg.json.image_url.startsWith('/api/assets/prod_') ||
      uploadedImg.json.image_url.startsWith('/uploads/products/prod_')
  );
  const fetchedUploadedImg = await req(uploadedImg.json.image_url);
  assert.equal(fetchedUploadedImg.status, 200);

  // Reject spoofed non-image file
  const badImgForm = new FormData();
  badImgForm.append('image', new Blob([Buffer.from('<html>not an image</html>')], { type: 'image/png' }), 'fake.png');
  const rejectedImg = await req('/api/admin/upload-image', {
    method: 'POST',
    token: adminToken,
    body: badImgForm,
  });
  assert.equal(rejectedImg.status, 400);

  // Admin Product CRUD + Uploaded Image + Color Variants
  const sku = `EF-QA-${Date.now()}`;
  const createdProd = await req('/api/admin/products', {
    method: 'POST',
    token: adminToken,
    body: {
      sku,
      name: 'The QA Test Frame',
      category_id: home.json.categories[0].id,
      frame_shape_id: home.json.shapes[0].id,
      product_type: 'eyeglasses',
      price_cad: 145,
      lens_width_mm: 51,
      bridge_width_mm: 19,
      temple_length_mm: 145,
      primary_image_url: uploadedImg.json.image_url,
      variants: [
        { color_name: 'Obsidian', color_hex: '#111111', sku_suffix: 'OBS', is_default: true },
        { color_name: 'Emerald', color_hex: '#115E59', sku_suffix: 'EMR', is_default: false },
      ],
    },
  });
  assert.equal(createdProd.status, 201);
  const createdId = createdProd.json.product.id;
  assert.equal(createdProd.json.product.primary_image, uploadedImg.json.image_url);
  assert.equal(createdProd.json.product.variants.length, 2);

  // Update product price & variants dynamically
  const updatedProd = await req(`/api/admin/products/${createdId}`, {
    method: 'PUT',
    token: adminToken,
    body: {
      price_cad: 155,
      variants: [
        { color_name: 'Obsidian', color_hex: '#111111', sku_suffix: 'OBS', is_default: true },
        { color_name: 'Emerald', color_hex: '#115E59', sku_suffix: 'EMR', is_default: false },
        { color_name: 'Burgundy', color_hex: '#6B2430', sku_suffix: 'BRG', is_default: false },
      ],
    },
  });
  assert.equal(updatedProd.status, 200);
  assert.equal(updatedProd.json.product.price_cad, 155);
  assert.equal(updatedProd.json.product.variants.length, 3);

  // Test Admin Size Radio + Size Show/Hide (S/M/L/XL) + Color Show/Hide visibility toggle!
  const hideColorId = updatedProd.json.product.variants[2].id;
  const optPatch = await req(`/api/admin/products/${createdId}/options`, {
    method: 'PATCH',
    token: adminToken,
    body: {
      default_size: 'Large',
      available_sizes: ['Medium', 'Large', 'XL'],
      variant_visibility: [{ id: hideColorId, is_visible: false }],
    },
  });
  assert.equal(optPatch.status, 200);
  assert.equal(optPatch.json.product.default_size, 'Large');
  assert.deepEqual(optPatch.json.product.available_sizes, ['Medium', 'Large', 'XL']);
  // Verify public PDP sees only 2 visible colors and the exact 3 visible sizes
  const pubCheck = await req(`/api/catalog/products/${updatedProd.json.product.slug}`);
  assert.equal(pubCheck.status, 200);
  assert.equal(pubCheck.json.product.variants.length, 2);
  assert.deepEqual(pubCheck.json.product.available_sizes, ['Medium', 'Large', 'XL']);

  // Dynamic Homepage CMS & Store Settings & Order/Rx/LR Status Updates
  const origHero = home.json.sections.hero;
  const cmsUpd = await req('/api/admin/homepage-sections/hero', {
    method: 'PUT',
    token: adminToken,
    body: {
      title: 'SEE YOURSELF DIFFERENTLY.',
      eyebrow: origHero.eyebrow,
      subtitle: origHero.subtitle,
      content: origHero.content,
      is_visible: true,
    },
  });
  assert.equal(cmsUpd.status, 200);

  const catOrig = home.json.categories[0];
  const catUpd = await req(`/api/admin/categories/${catOrig.id}`, {
    method: 'PUT',
    token: adminToken,
    body: {
      name: catOrig.name,
      description: catOrig.description,
      badge_text: catOrig.badge_text,
      starting_price_cad: catOrig.starting_price_cad,
      image_url: catOrig.image_url,
    },
  });
  assert.equal(catUpd.status, 200);

  const ordUpd = await req(`/api/admin/orders/${checkout.json.order.id}`, {
    method: 'PATCH',
    token: adminToken,
    body: { order_status: 'in_optical_lab', admin_notes: 'Verified by QA' },
  });
  assert.equal(ordUpd.status, 200);
  assert.equal(ordUpd.json.order.order_status, 'in_optical_lab');

  const rxUpd = await req(`/api/admin/prescriptions/${uploadedRxId}`, {
    method: 'PATCH',
    token: adminToken,
    body: { status: 'verified', review_notes: 'Optometrist verified' },
  });
  assert.equal(rxUpd.status, 200);
  assert.equal(rxUpd.json.prescription.status, 'verified');

  const lrUpd = await req(`/api/admin/lens-replacements/${lr.json.request.id}`, {
    method: 'PATCH',
    token: adminToken,
    body: { compatibility_status: 'compatible', status: 'lab_inspection' },
  });
  assert.equal(lrUpd.status, 200);

  const msgUpd = await req(`/api/admin/contact-messages/${ct.json.id}`, {
    method: 'PATCH',
    token: adminToken,
    body: { status: 'resolved' },
  });
  assert.equal(msgUpd.status, 200);

  // Verify Admin SMTP config persistence, password masking, and zero public leak
  const prevSmtp = await req('/api/admin/smtp', { token: adminToken });
  assert.equal(prevSmtp.status, 200);
  const smtpSave = await req('/api/admin/smtp', {
    method: 'PUT',
    token: adminToken,
    body: {
      enabled: false,
      host: 'smtp.example.test',
      port: 587,
      secure: false,
      user: 'qa-smtp@eyefinity.ca',
      pass: 'SecretTestPass123!',
      from_name: 'EYEFINITY QA',
      from_email: 'qa-smtp@eyefinity.ca',
      admin_notify_email: 'owner@eyefinity.ca',
    },
  });
  assert.equal(smtpSave.status, 200);
  assert.equal(smtpSave.json.smtp.host, 'smtp.example.test');
  assert.equal(smtpSave.json.smtp.has_password, true);
  assert.equal(smtpSave.json.smtp.pass, undefined);
  const pubSettings = await req('/api/public/settings');
  assert.equal(pubSettings.status, 200);
  assert(!Object.keys(pubSettings.json.settings || {}).some((k) => k.startsWith('smtp_')));
  // Restore clean SMTP state
  await req('/api/admin/smtp', {
    method: 'PUT',
    token: adminToken,
    body: {
      enabled: prevSmtp.json.smtp.enabled,
      host: prevSmtp.json.smtp.host,
      port: prevSmtp.json.smtp.port,
      secure: prevSmtp.json.smtp.secure,
      user: prevSmtp.json.smtp.user,
      clear_password: !prevSmtp.json.smtp.has_password,
      from_name: prevSmtp.json.smtp.from_name,
      from_email: prevSmtp.json.smtp.from_email,
      admin_notify_email: prevSmtp.json.smtp.admin_notify_email,
    },
  });

  const deletedProd = await req(`/api/admin/products/${createdId}`, {
    method: 'DELETE',
    token: adminToken,
  });
  assert.equal(deletedProd.status, 200);

  // Clean up test uploaded product image (local disk & Turso uploaded_assets)
  try {
    fs.unlinkSync(path.join(config.publicUploadsDir, uploadedImg.json.filename));
  } catch {}
  await db.run('DELETE FROM uploaded_assets WHERE filename = ?', uploadedImg.json.filename);

  // Clean up QA test records so seeded DB stays clean
  await db.run(
    'DELETE FROM orders WHERE order_number IN (?, ?)',
    checkout.json.order.order_number,
    codCheckout.json.order.order_number
  );
  await db.run('DELETE FROM lens_replacement_requests WHERE id = ?', lr.json.request.id);
  await db.run(
    'DELETE FROM prescriptions WHERE id IN (?, ?, ?)',
    goodRx.json.prescription.id,
    uploadedRxId,
    manualWithFileId
  );
  await db.run('DELETE FROM newsletter_subscribers WHERE email = ?', testEmail);
  await db.run('DELETE FROM contact_messages WHERE email = ?', testEmail);
  await db.run('DELETE FROM users WHERE email = ?', testEmail);

  // Clean up test uploaded file in private vault
  for (const f of fs.readdirSync(config.privatePrescriptionsDir)) {
    if (f.startsWith('rx_') && f.endsWith('.pdf')) {
      try {
        fs.unlinkSync(path.join(config.privatePrescriptionsDir, f));
      } catch {}
    }
  }

  console.log('9. Testing Phone QR Virtual Try-On pairing, QR code & live selfie sync...');
  const qrCreate = await req('/api/tryon/sessions', {
    method: 'POST',
    body: { frameSlug: 'the-rowan-optical', variantId: 1 },
  });
  assert.equal(qrCreate.status, 201);
  assert(qrCreate.json.token.length >= 16);
  assert(qrCreate.json.qrDataUrl.startsWith('data:image/png;base64,'));
  assert(qrCreate.json.mobileUrl.includes(`phoneSession=${qrCreate.json.token}`));

  const qrToken = qrCreate.json.token;

  // Custom host QR regeneration
  const qrRegen = await req(`/api/tryon/qr?url=${encodeURIComponent('https://eyefinity.example.ca/virtual-try-on?phoneSession=' + qrToken)}`);
  assert.equal(qrRegen.status, 200);
  assert(qrRegen.json.qrDataUrl.startsWith('data:image/png;base64,'));

  // Phone opens scanned QR link
  const phoneConnect = await req(`/api/tryon/sessions/${qrToken}?client=phone&includePhoto=0`);
  assert.equal(phoneConnect.status, 200);
  assert.equal(phoneConnect.json.phoneConnected, true);
  assert.equal(phoneConnect.json.status, 'phone_connected');

  // Phone submits captured selfie photo (rejects non-image, accepts valid JPEG data URL)
  const badPhoto = await req(`/api/tryon/sessions/${qrToken}/photo`, {
    method: 'POST',
    body: { photoDataUrl: 'data:text/html;base64,PGh0bWw+PC9odG1sPg==' },
  });
  assert.equal(badPhoto.status, 400);

  const sampleSelfie = `data:image/jpeg;base64,${Buffer.alloc(240, 0xff).toString('base64')}`;
  const goodPhoto = await req(`/api/tryon/sessions/${qrToken}/photo`, {
    method: 'POST',
    body: { photoDataUrl: sampleSelfie, frameSlug: 'the-ellis-optical', variantId: 2 },
  });
  assert.equal(goodPhoto.status, 200);
  assert.equal(goodPhoto.json.status, 'photo_ready');

  // Phone selects another frame/color -> synced to session
  const selSync = await req(`/api/tryon/sessions/${qrToken}/selection`, {
    method: 'PATCH',
    body: { frameSlug: 'the-avery-optical', variantId: 3, source: 'phone' },
  });
  assert.equal(selSync.status, 200);
  assert.equal(selSync.json.frameSlug, 'the-avery-optical');

  // Desktop fetches synced selfie & selection
  const deskFetch = await req(`/api/tryon/sessions/${qrToken}`);
  assert.equal(deskFetch.status, 200);
  assert.equal(deskFetch.json.hasPhoto, true);
  assert.equal(deskFetch.json.photoDataUrl, sampleSelfie);
  assert.equal(deskFetch.json.frameSlug, 'the-avery-optical');

  // Clean up ephemeral RAM session
  const delSession = await req(`/api/tryon/sessions/${qrToken}`, { method: 'DELETE' });
  assert.equal(delSession.status, 200);
  const afterDel = await req(`/api/tryon/sessions/${qrToken}`);
  assert.equal(afterDel.status, 404);
  console.log('   OK: Phone QR pairing, selfie sync & ephemeral RAM cleanup passed.');

  console.log('\nALL BACKEND API & SQLITE TESTS PASSED (9/9 suites)!');
} finally {
  server.close();
  closeDb();
}
