import {
  Binary,
  Building2,
  Calendar,
  CalendarDays,
  Calculator,
  CaseSensitive,
  Hash,
  Heading,
  ImagePlus,
  IndianRupee,
  MapPin,
  Minus,
  Phone,
  Receipt,
  Signature,
  Sigma,
  Square,
  Table2,
  TextCursorInput,
  Type,
  User,
} from 'lucide-react';
import { makeElement } from '../../utils/design';
import { defaultCalc } from '../../utils/calc';

// Everything the left "Add to your bill" panel offers.
// Each item has:
//   label:    clear, everyday name shown on the button
//   summary:  short helper line shown right under the name
//   tooltip:  plain-English explanation shown on hover
//   example:  concrete example shown in the hover card

const fit = (design, width) => Math.min(width, design.page.width - 32);
const blank = (props) => (design) => makeElement('blank', { ...props, width: fit(design, props.width ?? 200) });

export const ADD_GROUPS = [
  {
    title: 'Items, Math & Totals',
    hint: 'Charge for items or let the bill calculate totals automatically.',
    items: [
      {
        id: 'items',
        label: 'Items & Charges Table',
        summary: 'List of items with Qty × Rate = Amount',
        tooltip: 'A table for the things you are billing. It calculates Quantity × Rate = Amount for each row automatically and grows longer as you add more items.',
        example: 'Example: 2 × ₹240 = ₹480, or monthly Rent + Water + Electricity',
        icon: Table2,
        single: 'items',
        make: (design) => makeElement('items', { width: fit(design, 499), fontSize: design.page.width < 300 ? 8 : 11 }),
      },
      {
        id: 'totals',
        label: 'Subtotal, Tax & Grand Total',
        summary: 'Adds up the items table, GST & discount',
        tooltip: 'Automatically adds up your Items Table, applies GST/tax percentages or a discount if you want, and shows the final Total.',
        example: 'Example: Subtotal + CGST + SGST − Discount = Total',
        icon: Sigma,
        single: 'totals',
        needs: 'items',
        make: (design) => makeElement('totals', { width: fit(design, 220), fontSize: design.page.width < 300 ? 8 : 11 }),
      },
      {
        id: 'calc',
        label: 'Smart Math Box (Auto-Total)',
        summary: 'Calculates Unit Price × Units, sums, or %',
        tooltip: 'Works out math automatically from other boxes on the page — multiply Unit Price × No. of Units, add boxes together, subtract a discount, or calculate a percentage.',
        example: 'Example: Unit Price (₹120) × Units (3) = ₹360.00',
        icon: Calculator,
        make: (design) =>
          makeElement('blank', {
            kind: 'calc',
            label: 'Total',
            format: 'amount',
            bold: true,
            width: fit(design, 140),
            height: 18,
            calc: defaultCalc(design),
          }),
      },
      {
        id: 'words',
        label: 'Amount in Words',
        summary: 'Writes the final total in English words',
        tooltip: 'Automatically writes out the bill’s final total in words so you never have to type it by hand.',
        example: 'Example: “In words: Rupees Five Thousand Only”',
        icon: CaseSensitive,
        make: (design) => makeElement('words', { width: fit(design, 420) }),
      },
    ],
  },
  {
    title: 'Boxes to Fill In on Each Bill',
    hint: 'Empty boxes on the template that you type into when making a bill.',
    items: [
      {
        id: 'amount',
        label: 'Money Box (₹)',
        summary: 'Type a price, fee, or unit rate',
        tooltip: 'A box for any rupee/money amount you type on a bill — such as a single fee, rent amount, or unit price for a Smart Math Box.',
        example: 'Example: ₹1,250.00',
        icon: IndianRupee,
        make: blank({ kind: 'amount', label: 'Amount', bold: true, width: 140, height: 18 }),
      },
      {
        id: 'number',
        label: 'Number / Units Box',
        summary: 'Type quantity, units, hours, or days',
        tooltip: 'A box for any plain number on a bill — like number of units, hours worked, days, weight, or meter reading. Can be multiplied in a Smart Math Box.',
        example: 'Example: 4 units, 12 hours, or 350 kWh',
        icon: Binary,
        make: blank({ kind: 'number', label: 'Units', width: 100, height: 16 }),
      },
      {
        id: 'blank',
        label: 'Short Answer Box',
        summary: 'Type any words or note on each bill',
        tooltip: 'A general fill-in box where you can type anything when making a bill — like payment mode (Cash / UPI), room number, or a short remark.',
        example: 'Example: “Paid by UPI” or “Flat 2B”',
        icon: TextCursorInput,
        make: blank({ label: 'Write here', height: 16 }),
      },
      {
        id: 'billNumber',
        label: 'Bill Number (Automatic)',
        summary: 'Numbers each saved bill in order',
        tooltip: 'Filled in automatically when you save a bill (INV-0001, INV-0002…) so your bill book never has duplicate or missing numbers.',
        example: 'Example: INV-0007 or RENT-0012',
        icon: Hash,
        role: 'billNumber',
        make: blank({ role: 'billNumber', label: 'Bill no.', bold: true, width: 120, height: 16 }),
      },
      {
        id: 'billDate',
        label: 'Bill Date',
        summary: 'Starts with today’s date automatically',
        tooltip: 'Automatically puts today’s date on every new bill. Click it on the bill if you want to pick a different date from the calendar.',
        example: 'Example: 15 Nov 2026',
        icon: CalendarDays,
        role: 'billDate',
        make: blank({ role: 'billDate', kind: 'date', label: 'Date', width: 120, height: 16 }),
      },
      {
        id: 'month',
        label: 'Billing Month',
        summary: 'Pick a month (great for rent or fees)',
        tooltip: 'Lets you choose a month and year from a simple list when making a bill — ideal for monthly rent, maintenance, or tuition bills.',
        example: 'Example: November 2026',
        icon: Calendar,
        make: blank({ kind: 'month', label: 'Month', width: 140, height: 16 }),
      },
    ],
  },
  {
    title: 'Customer Details',
    hint: 'Remembers your customers automatically for next time.',
    items: [
      {
        id: 'customerName',
        label: 'Customer Name',
        summary: 'Who the bill is for (suggests regulars)',
        tooltip: 'Type the customer’s name on the bill, or pick a saved customer to automatically fill in their phone number and last bill’s amounts.',
        example: 'Example: Anil Das',
        icon: User,
        role: 'customerName',
        make: blank({ role: 'customerName', label: 'Customer name', fontSize: 14, bold: true, autoFit: true, width: 260, height: 20 }),
      },
      {
        id: 'customerPhone',
        label: 'Customer Phone',
        summary: 'Phone number for WhatsApp sharing',
        tooltip: 'The customer’s phone number. Saved with the customer and used to send their bill directly on WhatsApp in one tap.',
        example: 'Example: +91 98765 43210',
        icon: Phone,
        role: 'customerPhone',
        make: blank({ role: 'customerPhone', kind: 'phone', label: 'Phone', height: 16 }),
      },
      {
        id: 'customerAddress',
        label: 'Customer Address',
        summary: 'Flat, shop, or delivery address',
        tooltip: 'A multi-line box for the customer’s address or flat number. Remembered automatically when you save the bill.',
        example: 'Example: Flat 302, Green Park, Guwahati',
        icon: MapPin,
        role: 'customerAddress',
        make: blank({ role: 'customerAddress', kind: 'multiline', label: 'Address', width: 260, height: 30 }),
      },
    ],
  },
  {
    title: 'Your Business Info',
    hint: 'Pulled automatically from your Settings page.',
    items: [
      {
        id: 'businessName',
        label: 'Your Business Name',
        summary: 'Your shop, company, or landlord name',
        tooltip: 'Prints your business name from Settings. Change it once in Settings and every template updates automatically.',
        example: 'Example: Sharma Hardware & Electricals',
        icon: Building2,
        make: (design) => makeElement('text', { source: 'business.name', text: '', fontSize: 18, bold: true, autoFit: true, width: fit(design, 300), height: 24 }),
      },
      {
        id: 'logo',
        label: 'Your Business Logo',
        summary: 'Shows your uploaded logo picture',
        tooltip: 'Places your business logo from Settings on the bill.',
        example: 'Tip: Upload or change your logo anytime in Settings',
        icon: ImagePlus,
        make: () => makeElement('image', { source: 'business.logo', width: 72, height: 72 }),
      },
      {
        id: 'businessAddress',
        label: 'Your Business Address',
        summary: 'Your shop or office address',
        tooltip: 'Prints your business address from Settings. Left blank if you haven’t set an address yet.',
        icon: MapPin,
        make: (design) => makeElement('text', { source: 'business.address', text: '', fontSize: 9.5, color: '#71717a', width: fit(design, 260), height: 26 }),
      },
      {
        id: 'businessPhone',
        label: 'Your Phone Number',
        summary: 'Your contact number on the bill',
        tooltip: 'Prints “Phone: …” with your phone number from Settings so customers can reach you.',
        icon: Phone,
        make: (design) => makeElement('text', { source: 'business.phone', text: 'Phone: ', fontSize: 9.5, color: '#71717a', width: fit(design, 200), height: 13 }),
      },
      {
        id: 'businessTaxId',
        label: 'Your GSTIN / Tax No.',
        summary: 'Your GST or registration number',
        tooltip: 'Prints “GSTIN: …” with your tax number from Settings. Prints nothing at all if you don’t use GST.',
        icon: Receipt,
        make: (design) => makeElement('text', { source: 'business.taxId', text: 'GSTIN: ', fontSize: 9.5, color: '#71717a', width: fit(design, 200), height: 13 }),
      },
      {
        id: 'signature',
        label: 'Your Signature',
        summary: 'Places your signature on every bill',
        tooltip: 'Shows your saved signature on every bill automatically. You can also replace or hide it on individual bills.',
        icon: Signature,
        single: 'signature',
        make: () => makeElement('image', { source: 'business.signature', width: 150, height: 50 }),
      },
    ],
  },
  {
    title: 'Titles, Notes & Shapes',
    hint: 'Fixed words, divider lines, boxes, and extra pictures.',
    items: [
      {
        id: 'heading',
        label: 'Big Title / Heading',
        summary: 'Large bold title (e.g. INVOICE)',
        tooltip: 'Large bold text that stays the same on every bill — use it for titles like “INVOICE”, “RENT BILL”, or “PAYMENT RECEIPT”.',
        example: 'Tip: Double-click it on the page to type your title',
        icon: Heading,
        make: (design) => makeElement('text', { text: 'Heading', fontSize: 20, bold: true, width: fit(design, 260), height: 26 }),
      },
      {
        id: 'text',
        label: 'Fixed Note / Label',
        summary: 'Words printed on every bill',
        tooltip: 'Regular text that stays the same on every bill — use it for labels (“Billed To”, “Unit Price”), bank details, or “Thank you!”.',
        example: 'Example: “Thank you for your business!”',
        icon: Type,
        make: (design) => makeElement('text', { text: 'Your text', fontSize: 11, width: fit(design, 220), height: 16 }),
      },
      {
        id: 'line',
        label: 'Divider Line',
        summary: 'Line to separate sections neatly',
        tooltip: 'A straight line to separate the header, items, or signature. Can be solid, dashed, or dotted.',
        icon: Minus,
        make: (design) => makeElement('line', { width: fit(design, 200) }),
      },
      {
        id: 'rect',
        label: 'Highlight Box / Border',
        summary: 'Shaded background box or frame',
        tooltip: 'A coloured rectangle or border frame — great for highlighting the total amount or putting a border around a receipt.',
        icon: Square,
        make: () => makeElement('rect'),
      },
      {
        id: 'picture',
        label: 'Picture / QR Code',
        summary: 'Upload a UPI QR code, stamp, or image',
        tooltip: 'Upload any picture from your phone or computer — such as a UPI payment QR code, a company stamp, or an icon.',
        icon: ImagePlus,
        picture: true,
      },
    ],
  },
];

export const ADD_ITEMS = Object.fromEntries(ADD_GROUPS.flatMap((group) => group.items).map((item) => [item.id, item]));

// Why an item can't be added right now, or null.
export const unavailable = (item, design) => {
  const has = (test) => design.elements.some(test);
  if (item.role && has((element) => element.role === item.role)) return 'Already on this bill';
  if (item.single === 'signature') {
    if (has((element) => element.source === 'business.signature')) return 'Already on this bill';
  } else if (item.single && has((element) => element.type === item.single)) return 'Already on this bill';
  if (item.needs && !has((element) => element.type === item.needs)) return 'Add an Items Table first';
  return null;
};

export const ADD_MIME = 'application/x-invoice-add';
