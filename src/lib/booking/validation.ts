import type { CustomerDetails } from "@/types/booking";

export interface ValidationErrors {
  fullName?: string;
  phone?: string;
  bkashTrxId?: string;
  paymentScreenshotName?: string;
}

function normalizePhone(phone: string): string {
  return phone.replace(/[\s\-()]/g, "");
}

export function validateCustomer(d: CustomerDetails): ValidationErrors {
  const errors: ValidationErrors = {};

  const name = d.fullName.trim();
  if (!name) errors.fullName = "Full name is required.";
  else if (name.length < 3) errors.fullName = "Enter your full name (min 3 characters).";
  else if (name.length > 80) errors.fullName = "Name is too long (max 80 characters).";

  const phone = normalizePhone(d.phone.trim());
  if (!phone) {
    errors.phone = "Phone number is required.";
  } else if (!/^(01[3-9]\d{8}|\+8801[3-9]\d{8})$/.test(phone)) {
    errors.phone = "Enter a valid Bangladeshi mobile number (e.g. 01XXXXXXXXX).";
  }

  const trx = d.bkashTrxId.trim();
  if (!trx) {
    errors.bkashTrxId = "bKash TrxID is required.";
  } else if (!/^[A-Za-z0-9]{6,20}$/.test(trx)) {
    errors.bkashTrxId = "Enter a valid bKash TrxID (6–20 letters or numbers).";
  }

  if (!d.paymentScreenshotName.trim()) {
    errors.paymentScreenshotName = "Upload your bKash payment screenshot.";
  }

  return errors;
}

export function isValid(errors: ValidationErrors): boolean {
  return Object.keys(errors).length === 0;
}
