"use client";

import React, { useState, useEffect, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";

import PaymentIntro from "./_components/payment/paymentIntro";
import PaymentMethod from "./_components/payment/paymentMethod";
import PaymentSummary from "./_components/payment/paymentSummary";
import PaymentButton from "./_components/payment/paymentButton";
import PromoCode from "./_components/payment/promoCodeInput";
import Header from "../../components/common/header";

import { PaymentMethodEnum } from "../../types/paymentMethods";
import { getMagicLink } from "./_controllers/getMagicLink";
import axios from "axios";

interface LabOrderSummary {
  id: number;
  patientAmount: number | string;
  patientPayment: string;
  status: string;
  items: { testName: string; code: string | null; price: number | string }[];
}

const CONSULTATION_PRICES: Record<string, number> = {
  obesity: 89,
  sickleave: 49,
  psychiatric: 49,
  womensHealth: 450,
};

const PaymentClient: React.FC = () => {
  const router = useRouter();

  // Read query parameters in the client — must be before useState to use in initial state
  const searchParams = useSearchParams();
  const tokenUUIDFromQuery = searchParams.get("tokenUUID");
  const promoCodeFromQuery = searchParams.get("promoCode");
  const consultationType = searchParams.get("consultationType");
  const priceFromQuery = searchParams.get("price");
  const labOrderId = searchParams.get("labOrderId"); // B2C lab order paid by the patient

  // Capture initial values in refs so URL changes after mount have no effect
  const initialConsultationType = useRef(consultationType);
  const initialPriceFromQuery = useRef(priceFromQuery);

  const basePrice = initialPriceFromQuery.current
    ? Number(initialPriceFromQuery.current)
    : initialConsultationType.current && CONSULTATION_PRICES[initialConsultationType.current]
    ? CONSULTATION_PRICES[initialConsultationType.current]
    : 89;

  // Client-side states
  const [paymentMethod, setPaymentMethod] = useState(
    PaymentMethodEnum.ApplePay
  );
  const [discountedPrice, setDiscountedPrice] = useState(basePrice);
  const [promoCode, setPromoCode] = useState("");
  const [magicLinkLoading, setMagicLinkLoading] = useState(false);
  const [labOrder, setLabOrder] = useState<LabOrderSummary | null>(null);
  const [labOrderError, setLabOrderError] = useState<string | null>(null);

  // Lab order mode: the amount is the order's, no promo code, login required.
  useEffect(() => {
    if (!labOrderId) return;
    const token = localStorage.getItem("labass_token");
    if (!token) {
      router.push("/login");
      return;
    }
    axios
      .get(`${process.env.NEXT_PUBLIC_API_URL}/lab-orders/${labOrderId}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(({ data }) => {
        const order: LabOrderSummary = data.data;
        setLabOrder(order);
        setDiscountedPrice(Number(order.patientAmount));
        if (order.patientPayment !== "due") setLabOrderError("هذا الطلب لا يحتاج إلى دفع.");
        else if (order.status === "cancelled") setLabOrderError("هذا الطلب ملغي.");
      })
      .catch(() => setLabOrderError("تعذّر تحميل طلب التحاليل."));
  }, [labOrderId, router]);

  // Store the initial consultationType in localStorage — ref ensures URL changes never override it
  useEffect(() => {
    if (initialConsultationType.current) {
      localStorage.setItem("consultationType", initialConsultationType.current);
    } else {
      localStorage.removeItem("consultationType");
    }
  }, []);

  useEffect(() => {
    const applyMagicLinkPromo = async () => {
      if (tokenUUIDFromQuery && promoCodeFromQuery) {
        try {
          setMagicLinkLoading(true);
          const responseData = await getMagicLink(
            tokenUUIDFromQuery,
            promoCodeFromQuery
          );

          // If there's a token, store it => user is signed in
          if (responseData.tokenJWT) {
            localStorage.setItem("labass_token", responseData.tokenJWT);
            console.log("User auto-signed in via tokenJWT.");
          }

          // If discountedPrice is returned, set it
          if (responseData.discountedPrice) {
            setDiscountedPrice(responseData.discountedPrice);
            setPromoCode(promoCodeFromQuery);
            console.log(
              "Discount applied automatically:",
              responseData.message
            );
          } else if (responseData.error) {
            console.error("Magic link error:", responseData.error);
          }
        } catch (error) {
          console.error("Error applying magic link promo:", error);
        } finally {
          setMagicLinkLoading(false);
        }
      }
    };

    applyMagicLinkPromo();
  }, [tokenUUIDFromQuery, promoCodeFromQuery]);

  return (
    <div className="bg-gray-100 min-h-screen flex flex-col relative">
      <Header title="ادفع" showBackButton />

      <div className="pt-16 flex-grow overflow-auto">
        {labOrderId ? (
          <div className="mx-4 mt-4 rounded-2xl bg-white p-4 text-right" dir="rtl">
            <h2 className="text-base font-bold text-gray-900">طلب التحاليل رقم {labOrderId}</h2>
            <p className="mt-1 text-xs text-gray-500">طلبها طبيبك في لاباس. بعد الدفع يحدّد فريق لاباس المختبر ويتواصل معك.</p>
            {labOrderError && <p className="mt-3 rounded-lg bg-red-50 p-2 text-sm text-red-700">{labOrderError}</p>}
            <ul className="mt-3 divide-y text-sm">
              {(labOrder?.items ?? []).map((item, i) => (
                <li key={i} className="flex items-center justify-between py-2">
                  <span>{item.testName}{item.code ? <span className="text-gray-400"> · {item.code}</span> : null}</span>
                  <span className="font-mono">{Number(item.price).toLocaleString("ar-SA")} ريال</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <PaymentIntro />
        )}
        <PaymentMethod method={paymentMethod} setMethod={setPaymentMethod} />

        {!labOrderId && (
          <div className="my-4">
            <PromoCode
              setDiscountedPrice={setDiscountedPrice}
              setPromoCode={setPromoCode}
              selectedPaymentMethod={paymentMethod}
              basePrice={basePrice}
              consultationType={initialConsultationType.current}
            />
          </div>
        )}

        <PaymentSummary discountedPrice={discountedPrice} />
      </div>

      <div className="m-2 pb-4 sticky bottom-0">
        {labOrderId && (labOrderError || !labOrder) ? null : (
          <PaymentButton
            method={paymentMethod}
            discountedPrice={discountedPrice}
            promoCode={promoCode}
            labOrderId={labOrderId}
            consultationType={initialConsultationType.current}
          />
        )}
      </div>

      {/* Loading Overlay */}
      {magicLinkLoading && (
        <div className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center">
          <div className="flex flex-col items-center">
            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-white"></div>
            <p className="text-white mt-2">Applying Promo...</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentClient;
