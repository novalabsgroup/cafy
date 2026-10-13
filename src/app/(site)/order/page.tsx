import type { Metadata } from "next";
import { OrderSummaryView } from "@/components/cart/order-summary";

export const metadata: Metadata = {
  title: "ملخص الطلب",
  robots: { index: false, follow: false },
};

export default function OrderPage() {
  return (
    <div className="px-4 pt-24 pb-16 sm:px-6 lg:pt-28 print:p-0">
      <h1 className="sr-only">ملخص الطلب</h1>
      <OrderSummaryView />
    </div>
  );
}
