"use server";

import { revalidatePath } from "next/cache";

import { sendPaymentProofReceivedEmail } from "@/features/notifications/triggers";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db/prisma";
import { getRequestMeta, writeAuditLog } from "@/lib/security";
import {
  paymentProofPath,
  STORAGE_BUCKETS,
  uploadObject,
} from "@/lib/storage/service";

/**
 * Payment-proof upload (dedicated FormData action - files can't use the
 * JSON wrapper). Proofs go to the PRIVATE payment-proofs bucket; only the
 * storagePath is persisted and reads mint signed URLs (queries.ts).
 * Server-action body limit is 6MB (next.config) - cap files at 5MB.
 */

const MAX_PROOF_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;

export interface UploadProofResult {
  success: boolean;
  proofId?: string;
  error?: string;
}

export async function uploadPaymentProofAction(
  formData: FormData,
): Promise<UploadProofResult> {
  try {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: "Please log in to continue." };
    if (!user.emailVerified) {
      return { success: false, error: "Please verify your email before uploading a proof." };
    }

    const orderId = String(formData.get("orderId") ?? "");
    const transactionRefRaw = String(formData.get("transactionRef") ?? "").trim();
    const file = formData.get("file");

    if (!orderId) return { success: false, error: "Missing order reference." };
    if (!(file instanceof File) || file.size === 0) {
      return { success: false, error: "Please choose a screenshot or photo of your payment." };
    }
    if (!(ALLOWED_TYPES as readonly string[]).includes(file.type)) {
      return { success: false, error: "Proof must be a JPEG, PNG, WebP, or GIF image." };
    }
    if (file.size > MAX_PROOF_BYTES) {
      return { success: false, error: "Proof image must be 5 MB or smaller." };
    }
    if (transactionRefRaw.length > 100) {
      return { success: false, error: "Transaction reference is too long." };
    }

    const order = (await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, orderNumber: true, userId: true, paymentStatus: true },
    })) as unknown as {
      id: string;
      orderNumber: string;
      userId: string;
      paymentStatus: string;
    } | null;

    if (!order) return { success: false, error: "Order not found." };
    if (order.userId !== user.id && user.role !== "ADMIN") {
      return { success: false, error: "You don't have access to this order." };
    }
    if (order.paymentStatus === "PAID") {
      return { success: false, error: "This order is already marked as paid." };
    }

    const storagePath = paymentProofPath(orderId, file.name);
    const body = Buffer.from(await file.arrayBuffer());
    await uploadObject(STORAGE_BUCKETS.paymentProofs, storagePath, body, file.type);

    const proof = (await prisma.paymentProof.create({
      data: {
        orderId,
        storagePath,
        fileName: file.name.slice(0, 255),
        contentType: file.type,
        fileSize: file.size,
        transactionRef: transactionRefRaw || null,
        status: "PENDING",
      },
      select: { id: true },
    })) as unknown as { id: string };

    // Acknowledge receipt right away. Email is best-effort and must not
    // fail the upload; the proof is marked only after a successful send.
    try {
      const customer = (await prisma.user.findUnique({
        where: { id: order.userId },
        select: { fullName: true, email: true },
      })) as { fullName: string; email: string } | null;
      if (customer) {
        const delivered = await sendPaymentProofReceivedEmail(
          { id: order.id, orderNumber: order.orderNumber },
          customer,
          file.name,
        );
        if (delivered.success) {
          await prisma.paymentProof.update({
            where: { id: proof.id },
            data: { receiptEmailSentAt: new Date() },
          });
        }
      }
    } catch (emailError) {
      console.error("[payments] proof received email failed:", emailError);
    }

    const meta = await getRequestMeta();
    await writeAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "payments.proof.upload",
      entity: "PaymentProof",
      entityId: proof.id,
      after: { orderId, fileName: file.name, fileSize: file.size },
      ...meta,
    });

    revalidatePath(`/order/confirmation/${orderId}`);
    return { success: true, proofId: proof.id };
  } catch (error) {
    console.error("[payments] proof upload failed:", error);
    return { success: false, error: "We couldn't upload your proof. Please try again." };
  }
}
