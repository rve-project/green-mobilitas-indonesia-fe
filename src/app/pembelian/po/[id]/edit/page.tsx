"use client";

import { useParams } from "next/navigation";
import { PurchaseOrderForm } from "@/components/pembelian/PurchaseOrderForm";

export default function EditPurchaseOrderPage() {
  const { id } = useParams<{ id: string }>();
  return <PurchaseOrderForm mode="edit" purchaseOrderId={id} />;
}
