import { computeBill } from '../utils/bill.js';
import { blankDesign } from '../utils/design.js';

class DemoError extends Error {
  constructor(message, { status = 400, code = 'DEMO_ERROR', details } = {}) {
    super(message);
    this.name = 'DemoError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const nowIso = () => new Date().toISOString();
const clone = (value) => JSON.parse(JSON.stringify(value));
const PHONE_PATTERN = /^\+?[0-9][0-9 ()-]{4,18}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PICTURE_PATTERN = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const invalid = (field, message) => new DemoError('Validation failed', {
  code: 'VALIDATION_ERROR', details: [{ field, message }],
});
const formatNumber = ({ numberPrefix, numberPadding }, number) => `${numberPrefix}${String(number).padStart(numberPadding, '0')}`;
const invoiceCurrency = (invoice) => invoice.design?.settings?.currency ?? 'INR';
const amountFilter = (value) => value == null || value === '' ? null : Number(value);
const matchesAmount = (total, min, max) =>
  (min === null || (total != null && Number(total) >= min)) &&
  (max === null || (total != null && Number(total) <= max));

const templateSummary = (db, { lastIssuedNumber, ...template }) => {
  const invoices = db.invoices.filter((invoice) => invoice.templateId === template.id);
  const last = invoices.reduce((latest, invoice) => (!latest || invoice.createdAt > latest ? invoice.createdAt : latest), null);
  return {
    ...template,
    nextNumberLabel: formatNumber(template, template.nextNumber),
    invoiceCount: invoices.length,
    lastInvoiceAt: last,
  };
};

const customerSummary = (db, customer) => {
  const issued = db.invoices.filter((invoice) => invoice.customerId === customer.id && invoice.status === 'issued');
  const last = issued.reduce((latest, invoice) => (!latest || invoice.issueDate > latest ? invoice.issueDate : latest), null);
  return { ...customer, invoiceCount: issued.length, lastInvoiceDate: last };
};

const invoiceSummary = (invoice) => {
  const { design, business, values, requestId, ...summary } = invoice;
  return { ...summary, currency: invoiceCurrency(invoice) };
};

const invoiceDetail = ({ requestId, ...invoice }) => ({ ...invoice, currency: invoiceCurrency(invoice) });

const findTemplate = (db, id) => db.templates.find((template) => String(template.id) === String(id));
const findInvoice = (db, id) => db.invoices.find((invoice) => String(invoice.id) === String(id));
const findCustomer = (db, id) => db.customers.find((customer) => String(customer.id) === String(id));

const assertNameFree = (db, name, exceptId) => {
  if (db.templates.some((template) => template.id !== exceptId && template.name.toLowerCase() === name.toLowerCase())) {
    throw new DemoError(`You already have a template called ${name}.`, { status: 409, code: 'TEMPLATE_NAME_TAKEN' });
  }
};

const assertCustomerNameFree = (db, name, exceptId) => {
  if (db.customers.some((customer) => customer.id !== exceptId && customer.name.toLowerCase() === name.toLowerCase())) {
    throw new DemoError(`You already have a customer called ${name}.`, { status: 409, code: 'CUSTOMER_NAME_TAKEN' });
  }
};

const rememberCustomer = (db, { name, phone, address }) => {
  if (!name) return null;
  const known = db.customers.find((customer) => customer.name.toLowerCase() === name.toLowerCase());
  if (!known) {
    const customer = {
      id: db.nextId.customer++,
      name,
      phone: phone ?? null,
      email: null,
      address: address ?? null,
      notes: null,
      isActive: true,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    db.customers.push(customer);
    return customer.id;
  }
  if (phone && phone !== known.phone) known.phone = phone;
  if (address && address !== known.address) known.address = address;
  known.isActive = true;
  known.updatedAt = nowIso();
  return known.id;
};

const rememberItems = (db, items) => {
  const byDescription = new Map();
  for (const item of items) {
    if (item?.description) byDescription.set(item.description.toLowerCase(), item);
  }
  for (const item of byDescription.values()) {
    const known = db.savedItems.find((saved) => saved.description.toLowerCase() === item.description.toLowerCase());
    if (known) {
      if (item.rate !== null && item.rate !== undefined) known.rate = item.rate;
      known.useCount += 1;
      known.lastUsedAt = nowIso();
    } else {
      db.savedItems.push({
        id: db.nextId.savedItem++,
        description: item.description,
        rate: item.rate ?? null,
        useCount: 1,
        lastUsedAt: nowIso(),
      });
    }
  }
};

const validateBusiness = (input) => {
  const name = String(input?.name ?? '').trim();
  if (!name) throw new DemoError('Validation failed', { details: [{ field: 'name', message: 'Business name is required' }] });
  const details = [];
  for (const [field, limit] of Object.entries({ name: 150, phone: 20, email: 254, address: 500, taxId: 30 })) {
    if (String(input[field] ?? '').trim().length > limit) {
      details.push({ field, message: 'Use at most ' + limit + ' characters for ' + field + '.' });
    }
  }
  if (input.phone?.trim() && !PHONE_PATTERN.test(input.phone.trim())) {
    details.push({ field: 'phone', message: 'Enter a valid phone number.' });
  }
  if (input.email?.trim() && !EMAIL_PATTERN.test(input.email.trim())) {
    details.push({ field: 'email', message: 'Enter a valid email address.' });
  }
  for (const field of ['logo', 'signature']) {
    if (input[field] && (input[field].length > 2000000 || !PICTURE_PATTERN.test(input[field]))) {
      details.push({ field, message: 'Use a PNG, JPEG, WebP or GIF picture under 1.5 MB.' });
    }
  }
  if (details.length) throw new DemoError(details[0].message, { code: 'VALIDATION_ERROR', details });
  return {
    name,
    phone: input?.phone?.trim() || undefined,
    email: input?.email?.trim() || undefined,
    address: input?.address?.trim() || undefined,
    taxId: input?.taxId?.trim() || undefined,
    logo: input?.logo || undefined,
    signature: input?.signature || undefined,
  };
};

const customerFields = (input) => {
  const fields = {};
  for (const [field, limit] of Object.entries({ name: 150, phone: 20, email: 254, address: 500, notes: 500 })) {
    if (input[field] === undefined) continue;
    if (input[field] !== null && typeof input[field] !== 'string') throw invalid(field, 'Enter text.');
    const value = input[field]?.trim() || null;
    if (field === 'name' && value === null) throw invalid(field, 'Name is required.');
    if (value !== null && value.length > limit) throw invalid(field, `Use at most ${limit} characters.`);
    if (field === 'phone' && value && !PHONE_PATTERN.test(value)) throw invalid(field, 'Enter a valid phone number.');
    if (field === 'email' && value && !EMAIL_PATTERN.test(value)) throw invalid(field, 'Enter a valid email address.');
    fields[field] = value;
  }
  return fields;
};

const createInvoiceInDb = (db, { templateId, issueDate, values, requestId }) => {
  const template = findTemplate(db, templateId);
  if (!template) throw new DemoError('Template not found.', { status: 404, code: 'TEMPLATE_NOT_FOUND' });
  if (template.isArchived) {
    throw new DemoError(`${template.name} is archived. Restore it on the Templates page first.`, { status: 409, code: 'TEMPLATE_ARCHIVED' });
  }

  const number = template.nextNumber;
  const numberLabel = formatNumber(template, number);
  const design = clone(template.design);
  design.settings = { ...design.settings, calculationVersion: 2 };
  const bill = computeBill(design, values ?? {}, { numberLabel, issueDate: issueDate ?? new Date().toISOString().slice(0, 10) });
  if (bill.errors.length > 0) {
    throw new DemoError('Validation failed', { code: 'VALIDATION_ERROR', details: bill.errors });
  }

  const customerId = rememberCustomer(db, bill.customer);
  const createdAt = nowIso();
  const invoice = {
    id: db.nextId.invoice++,
    templateId: template.id,
    templateName: template.name,
    customerId,
    number,
    numberLabel,
    issueDate: bill.issueDate,
    customerName: bill.customer.name,
    customerPhone: bill.customer.phone,
    total: bill.total,
    status: 'issued',
    voidReason: null,
    voidedAt: null,
    shareToken: null,
    createdAt,
    updatedAt: createdAt,
    design,
    business: clone(db.user.business),
    values: bill.values,
    ...(requestId ? { requestId } : {}),
  };
  db.invoices.push(invoice);
  template.nextNumber = number + 1;
  template.updatedAt = createdAt;
  rememberItems(db, bill.items);
  return invoice;
};

const updateInvoiceInDb = (db, id, values) => {
  const invoice = findInvoice(db, id);
  if (!invoice) throw new DemoError('Bill not found.', { status: 404, code: 'INVOICE_NOT_FOUND' });
  if (invoice.status === 'void') {
    throw new DemoError(`${invoice.numberLabel} is cancelled, so it can't be changed.`, { status: 409, code: 'INVOICE_VOID' });
  }
  const bill = computeBill(invoice.design, values ?? {}, {
    numberLabel: invoice.numberLabel,
    issueDate: invoice.issueDate,
    calculationVersion: invoice.design.settings?.calculationVersion ?? 1,
  });
  if (bill.errors.length > 0) {
    throw new DemoError('Validation failed', { code: 'VALIDATION_ERROR', details: bill.errors });
  }
  invoice.customerId = rememberCustomer(db, bill.customer);
  invoice.issueDate = bill.issueDate;
  invoice.customerName = bill.customer.name;
  invoice.customerPhone = bill.customer.phone;
  invoice.total = bill.total;
  invoice.values = bill.values;
  invoice.updatedAt = nowIso();
  rememberItems(db, bill.items);
  return invoice;
};

const listInvoices = (db, params) => {
  const search = String(params.search ?? '').trim().toLowerCase();
  const status = params.status || null;
  const templateId = params.templateId || null;
  const customerId = params.customerId || null;
  const from = params.from || null;
  const to = params.to || null;
  const minTotal = amountFilter(params.minTotal);
  const maxTotal = amountFilter(params.maxTotal);
  const page = Math.max(1, Number(params.page) || 1);
  const pageSize = Math.min(200, Math.max(1, Number(params.pageSize) || 50));

  const matching = db.invoices
    .filter((invoice) => (status ? invoice.status === status : true))
    .filter((invoice) => (templateId ? String(invoice.templateId) === String(templateId) : true))
    .filter((invoice) => (customerId ? String(invoice.customerId) === String(customerId) : true))
    .filter((invoice) => !params.currency || invoiceCurrency(invoice) === params.currency)
    .filter((invoice) => (from ? invoice.issueDate >= from : true))
    .filter((invoice) => (to ? invoice.issueDate <= to : true))
    .filter((invoice) => matchesAmount(invoice.total, minTotal, maxTotal))
    .filter(
      (invoice) =>
        !search ||
        String(invoice.numberLabel).toLowerCase().includes(search) ||
        String(invoice.customerName ?? '').toLowerCase().includes(search)
    )
    .sort((a, b) => (a.issueDate === b.issueDate ? b.id - a.id : a.issueDate < b.issueDate ? 1 : -1));

  return {
    items: matching.slice((page - 1) * pageSize, page * pageSize).map(invoiceSummary),
    page,
    pageSize,
    total: matching.length,
  };
};

/**
 * The local stand-in for the backend. Returns the same `data` the real API would, and throws
 * DemoError for the same 400/404/409 cases.
 */
export const localRequestInDb = (db, markChanged, method, path, body = {}, params = {}) => {
  const route = String(path).replace(/\?.*$/, '').replace(/^\/+|\/+$/g, '');
  const segments = route ? route.split('/') : [];
  const verb = String(method).toUpperCase();

  if (segments[0] === 'business') {
    if (verb === 'GET') return clone(db.user.business);
    if (verb === 'PUT') {
      db.user.business = validateBusiness(body);
      markChanged();
      return clone(db.user.business);
    }
  }

  if (segments[0] === 'templates') {
    if (segments.length === 1 && verb === 'GET') {
      const archived = params.archived === undefined || params.archived === '' ? null : params.archived === true || params.archived === 'true';
      return db.templates
        .filter((template) => (archived === null ? true : template.isArchived === archived))
        .sort((a, b) => (a.isArchived === b.isArchived ? (a.updatedAt < b.updatedAt ? 1 : -1) : a.isArchived ? 1 : -1))
        .map((template) => templateSummary(db, template));
    }
    if (segments.length === 1 && verb === 'POST') {
      const name = String(body.name ?? '').trim();
      if (!name) throw new DemoError('Validation failed', { details: [{ field: 'name', message: 'Template name is required' }] });
      assertNameFree(db, name);
      const template = {
        id: db.nextId.template++,
        name,
        design: body.design ?? blankDesign({ width: 595, height: 842 }),
        numberPrefix: body.numberPrefix ?? 'INV-',
        numberPadding: body.numberPadding ?? 4,
        nextNumber: 1,
        isArchived: false,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      db.templates.push(template);
      markChanged();
      return templateSummary(db, template);
    }

    const template = findTemplate(db, segments[1]);
    if (!template) throw new DemoError('Template not found.', { status: 404, code: 'TEMPLATE_NOT_FOUND' });

    if (segments[2] === 'duplicate' && verb === 'POST') {
      const base = `${template.name.slice(0, 85)} (copy`;
      const taken = new Set(db.templates.map((item) => item.name.toLowerCase()));
      let name = `${base})`;
      for (let n = 2; taken.has(name.toLowerCase()); n += 1) name = `${base} ${n})`;
      const copy = {
        ...clone(template),
        id: db.nextId.template++,
        name,
        nextNumber: 1,
        lastIssuedNumber: 0,
        isArchived: false,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      db.templates.push(copy);
      markChanged();
      return templateSummary(db, copy);
    }

    if (verb === 'GET') return templateSummary(db, template);
    if (verb === 'DELETE') {
      if (db.invoices.some((invoice) => invoice.templateId === template.id)) {
        throw new DemoError('This template has invoices, so it can only be archived.', { status: 409, code: 'TEMPLATE_IN_USE' });
      }
      db.templates = db.templates.filter((item) => item.id !== template.id);
      markChanged();
      return { id: template.id, deleted: true };
    }
    if (verb === 'PUT' || verb === 'PATCH') {
      if (body.name !== undefined) {
        const name = String(body.name).trim();
        if (!name) throw new DemoError('Validation failed', { details: [{ field: 'name', message: 'Template name is required' }] });
        assertNameFree(db, name, template.id);
        template.name = name;
      }
      if (body.design !== undefined) template.design = body.design;
      if (body.numberPrefix !== undefined) template.numberPrefix = body.numberPrefix;
      if (body.numberPadding !== undefined) template.numberPadding = Number(body.numberPadding);
      if (body.isArchived !== undefined) template.isArchived = Boolean(body.isArchived);
      if (body.nextNumber !== undefined) {
        const maxUsed = db.invoices.filter((invoice) => invoice.templateId === template.id)
          .reduce((max, invoice) => Math.max(max, invoice.number), template.lastIssuedNumber ?? 0);
        if (Number(body.nextNumber) <= maxUsed) {
          throw new DemoError(`Number ${maxUsed} is already used. The next number must be ${maxUsed + 1} or more.`, {
            status: 409,
            code: 'NUMBER_ALREADY_USED',
          });
        }
        template.nextNumber = Number(body.nextNumber);
      }
      template.updatedAt = nowIso();
      markChanged();
      return templateSummary(db, template);
    }
  }

  if (segments[0] === 'customers') {
    if (segments.length === 1 && verb === 'GET') {
      const search = String(params.search ?? '').trim().toLowerCase();
      const active = params.active === undefined || params.active === '' ? null : params.active === true || params.active === 'true';
      return db.customers
        .filter((customer) => (active === null ? true : customer.isActive === active))
        .filter((customer) => !search || customer.name.toLowerCase().includes(search) || String(customer.phone ?? '').includes(search))
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((customer) => customerSummary(db, customer));
    }
    if (segments.length === 1 && verb === 'POST') {
      const { name, phone = null, email = null, address = null, notes = null } = customerFields(body);
      if (!name) throw invalid('name', 'Name is required.');
      assertCustomerNameFree(db, name);
      const customer = {
        id: db.nextId.customer++,
        name,
        phone,
        email,
        address,
        notes,
        isActive: true,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      db.customers.push(customer);
      markChanged();
      return customerSummary(db, customer);
    }
    const customer = findCustomer(db, segments[1]);
    if (!customer) throw new DemoError('Customer not found.', { status: 404, code: 'CUSTOMER_NOT_FOUND' });
    if (verb === 'PATCH') {
      const changes = customerFields(body);
      if (changes.name !== undefined) assertCustomerNameFree(db, changes.name, customer.id);
      Object.assign(customer, changes);
      if (body.isActive !== undefined) customer.isActive = Boolean(body.isActive);
      customer.updatedAt = nowIso();
      markChanged();
      return customerSummary(db, customer);
    }
  }

  if (segments[0] === 'invoices') {
    if (segments[1] === 'last-values' && verb === 'GET') {
      const latest = db.invoices
        .filter((invoice) => invoice.templateId === Number(params.templateId) && invoice.customerId === Number(params.customerId) && invoice.status === 'issued')
        .sort((a, b) => b.id - a.id)[0];
      return latest ? { id: latest.id, numberLabel: latest.numberLabel, issueDate: latest.issueDate, values: latest.values } : null;
    }
    if (segments[1] === 'summary' && verb === 'GET') {
      const from = params.from ?? '2000-01-01';
      const to = params.to ?? null;
      const minTotal = amountFilter(params.minTotal);
      const maxTotal = amountFilter(params.maxTotal);
      const issued = db.invoices.filter(
        (invoice) =>
          invoice.status === 'issued' &&
          invoice.issueDate >= from &&
          (!to || invoice.issueDate <= to) &&
          (!params.customerId || String(invoice.customerId) === String(params.customerId)) &&
          (!params.templateId || String(invoice.templateId) === String(params.templateId)) &&
          (!params.currency || invoiceCurrency(invoice) === params.currency) &&
          matchesAmount(invoice.total, minTotal, maxTotal)
      );
      const currencies = new Map();
      for (const invoice of issued) {
        const currency = invoiceCurrency(invoice);
        if (!currencies.has(currency)) currencies.set(currency, { currency, count: 0, cents: 0 });
        const group = currencies.get(currency);
        group.count += 1;
        group.cents += Math.round(Number(invoice.total) * 100);
      }
      const byCurrency = [...currencies.values()]
        .sort((a, b) => a.currency.localeCompare(b.currency))
        .map(({ currency, count, cents }) => ({ currency, count, total: cents / 100 }));
      return {
        count: issued.length,
        currency: byCurrency.length > 1 ? null : byCurrency[0]?.currency ?? params.currency ?? 'INR',
        total: byCurrency.length > 1 ? null : byCurrency[0]?.total ?? 0,
        byCurrency,
      };
    }
    if (segments.length === 1 && verb === 'GET') return listInvoices(db, params);
    if (segments.length === 1 && verb === 'POST') {
      let requestId;
      if (body.requestId !== undefined) {
        if (typeof body.requestId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.requestId)) {
          throw new DemoError('Invalid invoice save request.', { code: 'VALIDATION_ERROR', details: [{ field: 'requestId', message: 'Use a version 4 UUID.' }] });
        }
        requestId = body.requestId.toLowerCase();
        const prior = db.invoices.find((invoice) => invoice.requestId === requestId);
        if (prior) {
          const bill = computeBill(prior.design, body.values, {
            numberLabel: prior.numberLabel,
            issueDate: body.issueDate ?? prior.issueDate,
            calculationVersion: prior.design.settings?.calculationVersion ?? 1,
          });
          if (String(body.templateId) !== String(prior.templateId) || bill.errors.length || bill.issueDate !== prior.issueDate ||
            JSON.stringify(bill.values) !== JSON.stringify(prior.values)) {
            throw new DemoError('This save request was already used for a different bill.', { status: 409, code: 'REQUEST_ID_REUSED' });
          }
          return invoiceDetail(prior);
        }
      }
      const invoice = createInvoiceInDb(db, { ...body, requestId });
      markChanged();
      return invoiceDetail(invoice);
    }
    if (segments[2] === 'void' && verb === 'POST') {
      const invoice = findInvoice(db, segments[1]);
      if (!invoice) throw new DemoError('Bill not found.', { status: 404, code: 'INVOICE_NOT_FOUND' });
      if (invoice.status === 'void') throw new DemoError(`${invoice.numberLabel} is already cancelled.`, { status: 409, code: 'ALREADY_VOID' });
      invoice.status = 'void';
      invoice.voidReason = body.reason ?? null;
      invoice.voidedAt = nowIso();
      invoice.updatedAt = nowIso();
      markChanged();
      return invoiceDetail(invoice);
    }
    const invoice = findInvoice(db, segments[1]);
    if (!invoice) throw new DemoError('Bill not found.', { status: 404, code: 'INVOICE_NOT_FOUND' });
    if (verb === 'GET') return invoiceDetail(invoice);
    if (verb === 'PUT') {
      const updated = updateInvoiceInDb(db, invoice.id, body.values);
      markChanged();
      return invoiceDetail(updated);
    }
  }

  if (segments[0] === 'saved-items') {
    if (segments.length === 1 && verb === 'GET') {
      return [...db.savedItems].sort((a, b) => b.useCount - a.useCount || String(b.lastUsedAt).localeCompare(String(a.lastUsedAt)));
    }
    if (segments.length === 2 && verb === 'DELETE') {
      const item = db.savedItems.find((saved) => String(saved.id) === String(segments[1]));
      if (!item) throw new DemoError('Item not found.', { status: 404, code: 'ITEM_NOT_FOUND' });
      db.savedItems = db.savedItems.filter((saved) => saved.id !== item.id);
      markChanged();
      return { id: item.id, deleted: true };
    }
  }

  throw new DemoError('Not found.', { status: 404 });
};

export const localRequest = async ({ ensureDb, saveDb }, ...args) => {
  const db = await ensureDb();
  let changed = false;
  const value = localRequestInDb(db, () => { changed = true; }, ...args);
  if (changed) await saveDb(db);
  return value;
};

export { DemoError };
