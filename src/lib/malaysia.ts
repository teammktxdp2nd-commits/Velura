import { z } from "zod";

export const MALAYSIA_ORDER_PREFIX = "MY-";
export const MALAYSIA_ORDER_PATTERN = `${MALAYSIA_ORDER_PREFIX}%`;
export const MALAYSIA_BRA_CODES = new Set(["AL62", "AL04", "BR01", "BR05", "BR11", "BR55", "BR68", "BR81", "BR88", "BR95", "BR99", "DG03", "DG31"]);
export const MALAYSIA_ORDERABLE_CODES = new Set([...MALAYSIA_BRA_CODES].filter((code) => code !== "BR99"));

export function normalizeMalaysiaPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  const phone = "+" + (digits.startsWith("0") ? "60" + digits.slice(1) : digits);
  return /^\+60[1-9]\d{7,9}$/.test(phone) ? phone : null;
}

export const malaysiaOrderSchema = z.object({
  requestId: z.uuid(),
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(9).max(22).refine((value) => normalizeMalaysiaPhone(value) !== null).transform((value) => normalizeMalaysiaPhone(value)!),
  state: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(80),
  postcode: z.string().trim().regex(/^\d{5}$/),
  address: z.string().trim().min(5).max(250),
  note: z.string().trim().max(500).optional(),
  lines: z.array(z.object({
    id: z.string().min(1).max(100),
    count: z.number().int().min(1).max(20),
    unitSen: z.number().int().positive().max(10000000),
  })).min(1).max(30),
});

export function isMalaysiaOrder(code: string) {
  return code.startsWith(MALAYSIA_ORDER_PREFIX);
}
