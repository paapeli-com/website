// Synthetic records for contract review. No customer session or staff credential is used.
export interface Attempt {
  paymentId: string;
  requestedCreditIRR: number;
  verifiedChargeIRR?: number;
  posting?: { postingId: string; creditedIRR: number };
}

export interface Match {
  workspaceId: string;
  workspaceName: string;
  personId: string;
  displayName: string;
}

export interface Summary {
  contact: { member: Match; phone?: string };
  balanceIRR: number | null;
  attempts: Attempt[];
}

export type LookupKey = "email" | "phone" | "workspaceId";

const email = "support-demo@example.com";
const phone = "+12025550123";
const member = {
  personId: "00000000-0000-4000-8000-000000000001",
  displayName: "کاربر نمونه",
};

const records: Summary[] = [
  {
    contact: { member: { ...member, workspaceId: "00000000-0000-4000-8000-000000000010", workspaceName: "کارخانه نمونه" }, phone },
    balanceIRR: 500000,
    attempts: [
      { paymentId: "00000000-0000-4000-8000-000000000031", requestedCreditIRR: 800000, verifiedChargeIRR: 880000 },
      {
        paymentId: "00000000-0000-4000-8000-000000000030",
        requestedCreditIRR: 500000,
        verifiedChargeIRR: 550000,
        posting: { postingId: "00000000-0000-4000-8000-000000000032", creditedIRR: 500000 },
      },
    ],
  },
  {
    contact: { member: { ...member, workspaceId: "00000000-0000-4000-8000-000000000020", workspaceName: "گلخانه نمونه" }, phone },
    balanceIRR: 0,
    attempts: [],
  },
  {
    contact: { member: { ...member, workspaceId: "00000000-0000-4000-8000-000000000040", workspaceName: "کارگاه نمونه" }, phone },
    balanceIRR: null,
    attempts: [],
  },
];

export const examples = { email, phone, workspaceId: records[0].contact.member.workspaceId };

export function searchSamples(key: LookupKey, value: string) {
  return records.filter(({ contact }) => {
    if (key === "workspaceId") return contact.member.workspaceId === value;
    if (key === "email") return email === value;
    return contact.phone === value;
  });
}
