import { NextResponse } from "next/server";

import { formatPrice, moneyToNumber } from "@/features/catalog/pricing";
import prisma from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

type Row = Record<string, unknown>;

export interface SearchSuggestion {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  priceLabel: string;
}

/**
 * Live search suggestions for the header search box. Matches ACTIVE
 * products by name, slug, or short description (case-insensitive).
 * Always answers 200 with a list so the search box degrades quietly.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 120);

  if (q.length < 2) {
    return NextResponse.json({ suggestions: [] satisfies SearchSuggestion[] });
  }

  try {
    const rows = (await prisma.product.findMany({
      where: {
        status: "ACTIVE",
        deletedAt: null,
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { slug: { contains: q, mode: "insensitive" } },
          { shortDescription: { contains: q, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        name: true,
        slug: true,
        basePrice: true,
        images: {
          where: { deletedAt: null },
          orderBy: [{ isDefault: "desc" }, { sortOrder: "asc" }],
          take: 1,
          select: { url: true },
        },
        variants: {
          where: { deletedAt: null },
          select: { price: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 6,
    })) as unknown as Row[];

    const suggestions: SearchSuggestion[] = rows.map((row) => {
      const basePrice = moneyToNumber(row.basePrice);
      const variants = (row.variants as Row[] | undefined) ?? [];
      const prices = variants.map((variant) =>
        variant.price === null || variant.price === undefined
          ? basePrice
          : moneyToNumber(variant.price),
      );
      const minPrice = prices.length > 0 ? Math.min(...prices) : basePrice;
      const images = (row.images as Row[] | undefined) ?? [];
      return {
        id: String(row.id),
        name: String(row.name ?? ""),
        slug: String(row.slug ?? ""),
        imageUrl: (images[0]?.url as string | undefined) ?? null,
        priceLabel: formatPrice(minPrice),
      };
    });

    return NextResponse.json(
      { suggestions },
      { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } },
    );
  } catch (error) {
    console.error("[search:suggestions] query failed:", error);
    return NextResponse.json({ suggestions: [] satisfies SearchSuggestion[] });
  }
}
