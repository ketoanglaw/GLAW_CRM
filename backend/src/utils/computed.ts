import { decimalToNumber } from './helpers.js';

type PayrollFields = {
  baseSalary?: unknown;
  responsibilityAllowance?: unknown;
  travelAllowance?: unknown;
  salesCommission?: unknown;
  companyBonus?: unknown;
  holidayBonus?: unknown;
  socialInsurance?: unknown;
  revenuePenalty?: unknown;
  advance?: unknown;
  unpaidLeaveAmount?: unknown;
  personalIncomeTax?: unknown;
};

export function computePayroll(row: PayrollFields) {
  const gross =
    decimalToNumber(row.baseSalary) +
    decimalToNumber(row.responsibilityAllowance) +
    decimalToNumber(row.travelAllowance) +
    decimalToNumber(row.salesCommission) +
    decimalToNumber(row.companyBonus) +
    decimalToNumber(row.holidayBonus);
  const deductions =
    decimalToNumber(row.socialInsurance) +
    decimalToNumber(row.revenuePenalty) +
    decimalToNumber(row.advance) +
    decimalToNumber(row.unpaidLeaveAmount) +
    decimalToNumber(row.personalIncomeTax);
  return { grossIncome: gross, totalDeductions: deductions, netPay: gross - deductions };
}

export function computeUnpaidLeaveAmount(unpaidLeaveDays: number, baseSalary: number) {
  return unpaidLeaveDays * (baseSalary / 26);
}

export function computeVat(amount: number, vatRate: number) {
  return (amount * vatRate) / 100;
}

export function computeInvoiceTotals(amount: number, vatAmount: number, paymentsConfirmed: number) {
  const totalInvoice = amount + vatAmount;
  return { totalInvoice, remainingDebt: totalInvoice - paymentsConfirmed };
}
