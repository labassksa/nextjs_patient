"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Script from "next/script";
import axios from "axios";
import { heldAppointmentPayload } from "@/utils/appointmentHold";

const CardDetailsContent: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();

  // States
  const [isScriptLoaded, setIsScriptLoaded] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // For 3D-Secure Iframe handling
  const [iframeSrc, setIframeSrc] = useState<string | null>(null);
  const [showIframe, setShowIframe] = useState<boolean>(false);

  // Retrieve query parameters
  const sessionId = searchParams.get("sessionId");
  const countryCode = searchParams.get("countryCode") || "SAU";
  const discountedPrice = searchParams.get("discountedPrice") || "0";
  const promoCode = searchParams.get("promoCode") || "";
  const consultationType = searchParams.get("consultationType");
  const bundleId = searchParams.get("bundleId");
  const subscriberType = searchParams.get("subscriberType");
  const isRecurring = searchParams.get("isRecurring") === "true";
  const labOrderId = searchParams.get("labOrderId"); // B2C lab order paid by the patient

  // Store consultationType in localStorage if it exists
  useEffect(() => {
    if (consultationType) {
      localStorage.setItem("consultationType", consultationType);
    }
  }, [consultationType]);

  // 1) Listen for 3D-Secure postMessage event from MyFatoorah's 3DS page
  useEffect(() => {
    const handle3DSMessage = async (event: MessageEvent) => {
      if (!event.data) return;
      try {
        const message = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        console.log("[3DSecure] Received message:", message);
        
        // Handle 3D-Secure completion
        if (message.sender === "MF-3DSecure") {
          const finalUrl = message.url;
          console.log("[3DSecure] Completed, finalUrl:", finalUrl);

          // Hide iframe
          setShowIframe(false);
          setIframeSrc(null);

          // Check success or error
          if (finalUrl.includes("/success")) {
            const tempBundleId = localStorage.getItem('temp_bundle_id');
            const tempLabOrderId = localStorage.getItem('temp_lab_order_id');
            if (tempLabOrderId) {
              localStorage.removeItem('temp_lab_order_id');
              router.push(`/labOrders?paid=${tempLabOrderId}`);
            } else if (tempBundleId) {
              localStorage.removeItem('temp_bundle_id');
              const isSubscriptionFlow = localStorage.getItem('temp_subscription_flow');
              if (isSubscriptionFlow) {
                localStorage.removeItem('temp_subscription_flow');
                localStorage.removeItem('vitamin_survey_answers');
                localStorage.removeItem('referralCode');
                router.push(`/subscription/success?subscriberType=${subscriberType || ""}`);
              } else {
                router.push("/orgPortal?bundlePaymentSuccess=true");
              }
            } else {
              const consultationId = localStorage.getItem('temp_consultation_id');
              const promoFromUrl = localStorage.getItem('temp_promo_from_url');
              router.push(`/cardDetails/success?consultationId=${consultationId}&promoFromUrl=${promoFromUrl}`);
            }
          } else {
            const isSubscriptionFlow = localStorage.getItem('temp_subscription_flow');
            localStorage.removeItem('temp_bundle_id');
            localStorage.removeItem('temp_subscription_flow');
            if (isSubscriptionFlow) {
              router.push("/subscription/error");
            } else {
              router.push("/cardDetails/error");
            }
          }
          return;
        }

        // Handle CardView messages
        if (message.sender === "CardView") {
          console.log("[CardView] Received message:", message);
          if (message.type === 1 && message.data?.IsSuccess) {
            console.log("[CardView] Card validation successful:", message.data);
            
            // Extract the new session ID from the validation response
            const newSessionId = message.data.Data.SessionId;
            if (!newSessionId) {
              console.error("[CardView] No SessionId in successful response");
              setIsSubmitting(false);
              router.push("/cardDetails/error");
              return;
            }

            // Proceed with execute-payment
            try {
              const token = localStorage.getItem("labass_token");
              if (!token) {
                console.error("No token found in localStorage.");
                setIsSubmitting(false);
                router.push("/cardDetails/error");
                return;
              }

              const apiUrl = process.env.NEXT_PUBLIC_API_URL;
              if (!apiUrl) {
                console.error("NEXT_PUBLIC_API_URL is not defined");
                setIsSubmitting(false);
                router.push("/cardDetails/error");
                return;
              }

              console.log("[Payment] Executing payment with sessionId:", newSessionId);

              // B2C lab order: the patient pays Labass for the tests the doctor requested
              if (labOrderId) {
                const { data } = await axios.post(
                  `${apiUrl}/lab-orders/${labOrderId}/execute-payment`,
                  {
                    SessionId: newSessionId,
                    CallBackUrl: "https://labass.sa/cardDetails/success",
                    ErrorUrl: "https://labass.sa/cardDetails/error",
                  },
                  { headers: { Authorization: `Bearer ${token}` } }
                );
                if (data.IsSuccess && data.Data?.PaymentURL) {
                  localStorage.setItem("temp_lab_order_id", String(labOrderId));
                  setIframeSrc(data.Data.PaymentURL);
                  setShowIframe(true);
                } else {
                  console.error("[Payment] Lab order payment failed:", data);
                  setIsSubmitting(false);
                  router.push("/cardDetails/error");
                }
              }
              // Check if this is a bundle payment
              else if (bundleId) {
                console.log("[Payment] Bundle payment detected, bundleId:", bundleId);

                let paymentUrl: string | null = null;

                if (subscriberType) {
                  // Subscription flow — always has bundleId + subscriberType + isRecurring
                  const surveyRaw = localStorage.getItem("vitamin_survey_answers");
                  const surveyAnswers = surveyRaw ? JSON.parse(surveyRaw) : undefined;
                  const referralCode = localStorage.getItem("referralCode") || undefined;
                  const { data } = await axios.post(
                    `${apiUrl}/execute-subscription-payment`,
                    {
                      bundleId: Number(bundleId),
                      sessionId: newSessionId,
                      invoiceAmount: parseFloat(discountedPrice),
                      callBackUrl: `${window.location.origin}/subscription/success`,
                      errorUrl: `${window.location.origin}/subscription/error`,
                      subscriberType,
                      isRecurring,
                      promoCode,
                      surveyAnswers,
                      referralCode,
                      ...heldAppointmentPayload(),
                    },
                    { headers: { Authorization: `Bearer ${token}` } }
                  );
                  console.log("[Payment] Subscription payment response:", data);
                  paymentUrl = data.data?.paymentURL ?? null;
                  if (paymentUrl) localStorage.setItem('temp_subscription_flow', '1');
                } else {
                  // Org portal one-time bundle payment
                  const { data } = await axios.post(
                    `${apiUrl}/execute-onetime-bundle-payment`,
                    {
                      bundleId: Number(bundleId),
                      sessionId: newSessionId,
                      CallBackUrl: "https://labass.sa/cardDetails/success",
                      ErrorUrl: "https://labass.sa/cardDetails/error",
                    },
                    { headers: { Authorization: `Bearer ${token}` } }
                  );
                  console.log("[Payment] Org bundle payment response:", data);
                  paymentUrl = data.Data?.PaymentURL ?? data.data?.paymentURL ?? data.data?.PaymentURL ?? null;
                }

                if (paymentUrl) {
                  localStorage.setItem("temp_bundle_id", bundleId);
                  setIframeSrc(paymentUrl);
                  setShowIframe(true);
                } else {
                  console.error("[Payment] Bundle payment failed");
                  setIsSubmitting(false);
                  router.push("/cardDetails/error");
                }
              } else {
                // Regular consultation payment (URL param first: the shared key can be cleared by another payment page)
                const consultationType = searchParams.get("consultationType") || localStorage.getItem("consultationType") || undefined;
                const { data } = await axios.post(
                  `${apiUrl}/execute-payment`,
                  {
                    SessionId: newSessionId,
                    DisplayCurrencyIso: "SAR",
                    InvoiceValue: parseFloat(discountedPrice).toFixed(2),
                    PromoCode: promoCode,
                    CallBackUrl: "https://labass.sa/cardDetails/success",
                    ErrorUrl: "https://labass.sa/cardDetails/error",
                    consultationType,
                    ...heldAppointmentPayload(),
                  },
                  {
                    headers: { Authorization: `Bearer ${token}` },
                  }
                );

                console.log("[Payment] Execute payment response:", data);
                if (data.IsSuccess && data.Data.PaymentURL) {
                  const paymentUrl = data.Data.PaymentURL;
                  const consultationId = data.consultation;
                  console.log("[Payment] Opening 3D Secure iframe with URL:", paymentUrl);

                  // Store information before showing 3D-Secure iframe
                  localStorage.setItem("temp_consultation_id", consultationId);
                  if (consultationType) localStorage.setItem("temp_consultation_type", consultationType);
                  else localStorage.removeItem("temp_consultation_type");
                  localStorage.setItem("temp_promo_code", promoCode);
                  const isPromoFromUrl = searchParams.get("promoCode") === promoCode && promoCode !== "";
                  localStorage.setItem("temp_promo_from_url", isPromoFromUrl ? "true" : "false");

                  // Show 3D-Secure iframe
                  setIframeSrc(paymentUrl);
                  setShowIframe(true);
                } else {
                  console.error("[Payment] Execute payment failed:", data);
                  setIsSubmitting(false);
                  router.push("/cardDetails/error");
                }
              }
            } catch (error) {
              console.error("[Payment] Execute payment error:", error);
              setIsSubmitting(false);
              router.push("/cardDetails/error");
            }
          } else if (message.type === 2) {
            console.error("[CardView] Error:", message.data);
            setIsSubmitting(false);
            router.push("/cardDetails/error");
          }
        }
      } catch (err) {
        console.error("[3DSecure] Error parsing message:", err);
        setIsSubmitting(false);
        router.push("/cardDetails/error");
      }
    };

    window.addEventListener("message", handle3DSMessage);
    return () => window.removeEventListener("message", handle3DSMessage);
  }, [router, discountedPrice, promoCode, searchParams, bundleId]);

  // 2) Load and initialize MyFatoorah script after it's loaded
  useEffect(() => {
    console.log("[MyFatoorah Init] Running with:", { isScriptLoaded, sessionId });
    if (!isScriptLoaded) {
      console.log("[MyFatoorah Init] Waiting for script load...");
      return;
    }
    if (!(window as any).myFatoorah) {
      console.error("[MyFatoorah Init] Script loaded but myFatoorah object not found");
      return;
    }
    if (!sessionId) {
      console.error("[MyFatoorah Init] No sessionId available");
      return;
    }

    const config = {
      countryCode,
      sessionId,
      cardViewId: "card-element",
      supportedNetworks: "v,m,md,ae", // Visa, Master, Mada, Amex
    };

    try {
      (window as any).myFatoorah.init(config);
      console.log("[MyFatoorah Init] Payment initialized with config:", config);
      // Optionally verify that the card element has been populated
      setTimeout(() => {
        const cardElement = document.getElementById("card-element");
        if (cardElement) {
          console.log("[MyFatoorah Init] Card element found, children count:", cardElement.children.length);
        } else {
          console.error("[MyFatoorah Init] Card element not found in DOM");
        }
      }, 1000);
    } catch (error) {
      console.error("[MyFatoorah Init] Failed to initialize payment:", error);
      setIsSubmitting(false);
    }
  }, [isScriptLoaded, sessionId, countryCode]);

  // Helper function: Poll for iframe readiness (up to 5 seconds)
  const waitForIframeReady = async (maxWaitMs = 5000): Promise<boolean> => {
    return new Promise((resolve) => {
      const startTime = Date.now();
      const check = () => {
        const cardElement = document.getElementById("card-element");
        const iframe = cardElement?.querySelector("iframe");
        if (iframe && iframe.contentWindow) {
          console.log("[Payment] Iframe is ready");
          resolve(true);
        } else if (Date.now() - startTime > maxWaitMs) {
          resolve(false);
        } else {
          setTimeout(check, 100);
        }
      };
      check();
    });
  };

  // Update handlePaymentSubmit to only trigger the card validation
  const handlePaymentSubmit = async () => {
    console.log("[handlePaymentSubmit] Submitting payment...");
    setIsSubmitting(true);

    const mf = (window as any).myFatoorah;
    if (!mf) {
      console.error("myFatoorah not found on window");
      setIsSubmitting(false);
      alert("Payment system not loaded. Please refresh the page and try again.");
      return;
    }

    // Basic validation checks
    if (!sessionId) {
      console.error("No sessionId available. Cannot process payment.");
      setIsSubmitting(false);
      alert("Payment session expired. Please go back and try again.");
      return;
    }

    const cardElement = document.getElementById("card-element");
    if (!cardElement || cardElement.children.length === 0) {
      console.error("Card element not properly loaded:", cardElement);
      setIsSubmitting(false);
      alert("Payment form not fully loaded. Please refresh and try again.");
      return;
    }

    // Ensure the embedded iframe is ready before submission
    const iframeReady = await waitForIframeReady();
    if (!iframeReady) {
      console.error("[Payment] Iframe not ready for submission");
      setIsSubmitting(false);
      alert("Payment form not ready. Please refresh and try again.");
      return;
    }

    console.log("[Payment] Proceeding with card submission");
    try {
      // Only trigger the submit - the response will be handled by the message listener
      await mf.submit();
    } catch (error) {
      console.error("[Payment] Card submit error:", error);
      setIsSubmitting(false);
      alert("Card validation failed. Please check your card details and try again.");
    }
  };

  // Debug log for iframe state changes
  useEffect(() => {
    console.log("[Iframe] showIframe:", showIframe, "iframeSrc:", iframeSrc);
  }, [showIframe, iframeSrc]);

  // Render the component
  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-3xl mx-auto p-4">
        <h1 className="text-2xl font-bold mb-4 text-center text-black">بوابة الدفع</h1>
        {/* MyFatoorah CardView script */}
        <Script
          src={process.env.NEXT_PUBLIC_MYFATOORAH_CARDVIEW_URL|| "https://demo.myfatoorah.com/cardview/v2/session.js"}
          onLoad={() => {
            console.log("[Script] MyFatoorah script loaded successfully");
            setIsScriptLoaded(true);
          }}
          onError={(e) => {
            console.error("[Script] Error loading MyFatoorah script:", e);
            setTimeout(() => {
              console.log("[Script] Attempting to reload MyFatoorah script...");
              const script = document.createElement("script");
              script.src = process.env.NEXT_PUBLIC_MYFATOORAH_CARDVIEW_URL || "https://demo.myfatoorah.com/cardview/v2/session.js";
              script.onload = () => {
                console.log("[Script] MyFatoorah script reloaded successfully");
                setIsScriptLoaded(true);
              };
              script.onerror = () => console.error("[Script] Failed to reload MyFatoorah script");
              document.head.appendChild(script);
            }, 3000);
          }}
          strategy="afterInteractive"
        />

        {/* Debug Info (remove in production) */}
        {process.env.NODE_ENV !== "production" && (
          <div className="bg-yellow-100 text-xs p-2 mb-4 rounded">
            <p>Debug Info:</p>
            <ul>
              <li>Script Loaded: {isScriptLoaded ? "✅" : "❌"}</li>
              <li>MyFatoorah Object: {(window as any)?.myFatoorah ? "✅" : "❌"}</li>
              <li>Session ID: {sessionId ? `✅ (${sessionId.substring(0, 8)}...)` : "❌"}</li>
            </ul>
          </div>
        )}

        {/* Container for the card input element (populated by MyFatoorah) */}
        <div id="card-element" className="bg-white rounded-lg shadow-lg p-4 mb-4" />

        {/* Payment Submit Button */}
        <button
          onClick={handlePaymentSubmit}
          disabled={isSubmitting}
          className={`w-full bg-custom-green text-white py-3 rounded-lg font-bold relative ${
            isSubmitting ? "opacity-70 cursor-not-allowed" : ""
          }`}
        >
          {isSubmitting ? (
            <>
              <span className="opacity-0">إتمام الدفع</span>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
              </div>
            </>
          ) : (
            "إتمام الدفع"
          )}
        </button>
      </div>

      {/* Iframe overlay for 3D-Secure: This iframe displays the OTP page */}
      {showIframe && iframeSrc && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            backgroundColor: "white",
            zIndex: 9999,
          }}
        >
          <iframe
            src={iframeSrc}
            style={{
              width: "100%",
              height: "100%",
              border: "none",
              position: "fixed",
              top: 0,
              left: 0,
            }}
            title="3D Secure Payment"
          />
        </div>
      )}
    </div>
  );
};

const CardDetailsPage: React.FC = () => (
  <Suspense fallback={<div>Loading...</div>}>
    <CardDetailsContent />
  </Suspense>
);

export default CardDetailsPage;
