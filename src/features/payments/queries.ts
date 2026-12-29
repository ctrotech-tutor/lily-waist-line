import "server-only";

import { unstable_cache } from "next/cache";

import { CACHE_TAGS } from "@/lib/cache/revalidate";
import prisma from "@/lib/db/prisma";
import { getSignedUrls, STORAGE_BUCKETS } from "@/lib/storage/service";

import type { PaymentMethodConfiguration, SupportedPaymentMethod } from "./policy";

export type PaymentConfigurationSummary = PaymentMethodConfiguration;

type Row = Record<string, unknown>;

function mapConfig(row: Row): PaymentConfigurationSummary {
  return {
    paymentMethod: String(row.paymentMethod) as SupportedPaymentMethod,
    enabled: Boolean(row.enabled),
    cashAppHandle: (row.cashAppHandle as string | null) ?? null,
    paypalEmail: (row.paypalEmail as string | null) ?? null,
    paypalHandle: (row.paypalHandle as string | null) ?? null,
  };
}

async function fetchPaymentConfigurations(): Promise<PaymentConfigurationSummary[]> {
  const rows = (await prisma.paymentConfiguration.findMany({
    orderBy: { paymentMethod: "asc" },
  })) as unknown as Row[];
  return rows.map(mapConfig);
}

/** All payment configurations (cached; revalidated by admin settings). */
export const getPaymentConfigurations = unstable_cache(
  async (): Promise<PaymentConfigurationSummary[]> => fetchPaymentConfigurations(),
  ["payment-configurations"],
  { tags: [CACHE_TAGS.paymentConfig], revalidate: 300 },
);

export interface PaymentProofSummary {
  id: string;
  storagePath: string;
  fileName: string;
  contentType: string;
  fileSize: number;
  transactionRef: string | null;
  status: string;
  rejectionReason: string | null;
  uploadedAt: string;
  signedUrl: string | null;
}

/** An order's payment proofs with freshly minted signed URLs (private bucket). */
export async function getOrderPaymentProofs(orderId: string): Promise<PaymentProofSummary[]> {
  const rows = (await prisma.paymentProof.findMany({
    where: { orderId },
    orderBy: { uploadedAt: "desc" },
  })) as unknown as Row[];

  if (rows.length === 0) return [];

  const signed = await getSignedUrls(
    STORAGE_BUCKETS.paymentProofs,
    rows.map((row) => String(row.storagePath)),
  ).catch(() => []);
  const urlByPath = new Map(signed.map((entry) => [entry.path, entry.signedUrl]));

  return rows.map((row) => ({
    id: String(row.id),
    storagePath: String(row.storagePath),
    fileName: String(row.fileName),
    contentType: String(row.contentType),
    fileSize: Number(row.fileSize ?? 0),
    transactionRef: (row.transactionRef as string | null) ?? null,
    status: String(row.status ?? "PENDING"),
    rejectionReason: (row.rejectionReason as string | null) ?? null,
    uploadedAt:
      row.uploadedAt instanceof Date ? row.uploadedAt.toISOString() : String(row.uploadedAt),
    signedUrl: urlByPath.get(String(row.storagePath)) ?? null,
  }));
}
