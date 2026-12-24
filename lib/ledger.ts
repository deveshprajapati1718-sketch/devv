export type JournalLine = { accountCode: string; accountName: string; debit: number; credit: number; memo?: string };
export function validateJournal(lines: JournalLine[]) {
  if (lines.length < 2) return { ok: false, reason: "A journal needs at least two lines." };
  if (lines.some(x => !x.accountCode.trim() || !x.accountName.trim() || !Number.isSafeInteger(x.debit) || !Number.isSafeInteger(x.credit) || x.debit < 0 || x.credit < 0 || (x.debit > 0 && x.credit > 0) || (x.debit === 0 && x.credit === 0))) return { ok: false, reason: "Each line must have one positive debit or credit amount." };
  const debit = lines.reduce((n,x)=>n+x.debit,0); const credit=lines.reduce((n,x)=>n+x.credit,0);
  if (!Number.isSafeInteger(debit) || !Number.isSafeInteger(credit) || debit !== credit) return { ok: false, reason: "Total debits must equal total credits." };
  return { ok: true, debit, credit };
}
