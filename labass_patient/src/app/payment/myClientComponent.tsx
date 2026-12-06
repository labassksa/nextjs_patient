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
        <PaymentIntro />
        <PaymentMethod method={paymentMethod} setMethod={setPaymentMethod} />

        <div className="my-4">
          <PromoCode
            setDiscountedPrice={setDiscountedPrice}
            setPromoCode={setPromoCode}
            selectedPaymentMethod={paymentMethod}
            basePrice={basePrice}
          />
        </div>

        <PaymentSummary discountedPrice={discountedPrice} />
      </div>

      <div className="m-2 pb-4 sticky bottom-0">
        <PaymentButton
          method={paymentMethod}
          discountedPrice={discountedPrice}
          promoCode={promoCode}
        />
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
