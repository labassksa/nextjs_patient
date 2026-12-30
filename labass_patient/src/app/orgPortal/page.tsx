"use client";
import { I18nextProvider } from 'react-i18next';
import * as i18next from '../../utils/i18n';
import { useTranslation } from 'react-i18next';
import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import LabBottomNavBar from "./_components/bottomNavBar";
import LabOrdersView from "./_components/labOrders/LabOrdersView";
import { getLabSummary } from "./_controllers/labPortal";
import WalletSection from "./_components/wallet/WalletSection";
import ConsultationPriceSection from "./_components/ConsultationPriceSection";
import PaymentMethodSection from "./_components/PaymentMethodSection";
import { getOrganization } from "./_controllers/getOrganization";
import { getUserData } from "./_controllers/getUserData";
import { updateMarketer } from "./_controllers/updateMarketer";
import { DealType } from "./_types/dealType";
import { OrganizationTypes } from "./_types/organizationTypes";
import OrgUserRegistrationForm from "./_components/orgUserRegistrationForm";
import { PaymentMethodEnum } from "@/types/paymentMethods";
import { createMagicLink } from "./_controllers/createMagicLink";
import LabPatientCard from "./_components/patientsCard";
import { LabtestType } from "./_types/labTestTypes";
import { Gender } from "./_types/genderType";
import TestTypeSection from "./_components/testType";
import { getMarketerConsultaion, getAllMarketerConsultaions } from "./_controllers/getMarketerConsultaion";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import ProductsList from "./_components/productsList";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorIcon from "@mui/icons-material/Error";
import DoctorTypeSection from "./_components/DoctorTypeSection";
import { DoctorType } from "./_types/doctorTypes";
import BundleSection from "./_components/BundleSection";
import AvailableBundlesSection from "./_components/AvailableBundlesSection";
import { getMySubscription } from "./_controllers/getMySubscription";
import { createBundleConsultation } from "./_controllers/createBundleConsultation";
import { sendMarketingMessage } from "./_controllers/sendMarketingMessage";
import { getReferralCode } from "./_controllers/getReferralCode";
import { generateReferralCode } from "./_controllers/generateReferralCode";
import {
  extractConsultations,
  findMatchingRecentConsultation,
  getRecentConsultationDateRange,
  isAmbiguousConsultationError,
} from "@/utils/consultationReconciliation";


const isSpecialistDoctorType = (type: DoctorType) =>
  type === DoctorType.Obesity || type === DoctorType.Psychiatrist || type === DoctorType.SickLeave;

const getRelevantSubscription = (subs: any[], type: DoctorType) => {
  if (!subs || subs.length === 0) return null;
  const specialist = isSpecialistDoctorType(type);
  return (
    subs.find((s) =>
      Number(s.remainingConsultations) > 0 &&
      (specialist
        ? s.bundle?.type === "specialistConsultations"
        : s.bundle?.type !== "specialistConsultations")
    ) || null
  );
};

type ConsultationBundleType = "gpConsultations" | "specialistConsultations";

const getSubscriptionBundleType = (subscription: any): ConsultationBundleType =>
  subscription.bundle?.type === "specialistConsultations"
    ? "specialistConsultations"
    : "gpConsultations";

interface OrgPatient {
  id: number;
  phoneNumber: string;
  firstName: string | null;
  lastName: string | null;
  createdAt: string;
  role: string[];
  duplicateCount?: number;
}

const OrgPatientsPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const [currentView, setCurrentView] = useState<"patients" | "registration" | "subscription" | "wallet" | "labOrders">(
    "registration"
  );
  const [patients, setPatients] = useState<OrgPatient[]>([]);
  const [fromDate, setFromDate] = useState<Date>(new Date(new Date().setDate(1))); // Default to start of current month
  const [toDate, setToDate] = useState<Date>(new Date()); // Default to today
  const [isLoadingOrg, setIsLoadingOrg] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orgError, setOrgError] = useState("");
  const [orgErrorRequiresLogin, setOrgErrorRequiresLogin] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [dealType, setDealType] = useState<DealType[]>([]);
  const [orgType, setOrgType] = useState<OrganizationTypes | "">("");
  const [orgName, setOrgName] = useState<string>("");
  const [labBadge, setLabBadge] = useState(0);
  const [labInitialSummary, setLabInitialSummary] = useState<{ awaitingResults: number; resultsReady: number } | undefined>(undefined);
  const userPickedView = useRef(false); // a tab tapped before the lab summary arrives wins over the lab default
  const isLabOrg = String(orgType).toLowerCase() === OrganizationTypes.Laboratory;
  const [userData, setUserData] = useState<any>(null);
  const [showEditNameModal, setShowEditNameModal] = useState(false);
  const [editFirstName, setEditFirstName] = useState("");
  const [editLastName, setEditLastName] = useState("");
  const [isUpdatingName, setIsUpdatingName] = useState(false);
  const [showNameUpdateSuccessModal, setShowNameUpdateSuccessModal] = useState(false);
  const [showNameUpdateErrorModal, setShowNameUpdateErrorModal] = useState(false);
  const [showBundlePaymentSuccessModal, setShowBundlePaymentSuccessModal] = useState(false);
  const [consultationSuccessLink, setConsultationSuccessLink] = useState("");
  const [consultationSuccessMessage, setConsultationSuccessMessage] = useState("");
  const [consultationLinkCopied, setConsultationLinkCopied] = useState(false);

  // Confirmation modals for consultations
  const [showSendConsultationConfirm, setShowSendConsultationConfirm] = useState(false);
  const [showOpenConsultationConfirm, setShowOpenConsultationConfirm] = useState(false);
  const [isOpeningConsultation, setIsOpeningConsultation] = useState(false);
  const consultationSubmittingRef = useRef(false);

  // Form fields
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState<Date | null>(null);
  const [nationality, setNationality] = useState("");
  const [gender, setGender] = useState(Gender.Male);
  const [nationalId, setNationalId] = useState("");
  const [testType, settestType] = useState<LabtestType | undefined>(undefined);
  const [pdfFiles, setPdfFiles] = useState<File[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodEnum>(
    PaymentMethodEnum.THROUGH_ORGANIZATION
  );
  const [cashPrice, setCashPrice] = useState<number | null>(null);
  const [selectedPrice, setSelectedPrice] = useState<number | null>(null);
  const [marketerConsultaion, setMarketerConsultaion] = useState<any>(null);
  const [marketers, setMarketers] = useState<string[]>([]);
  const [selectedMarketer, setSelectedMarketer] = useState<string>();
  const [doctorType, setDoctorType] = useState<DoctorType>(DoctorType.General);
  const [subscription, setSubscription] = useState<any[]>([]);
  const [marketingCode, setMarketingCode] = useState("");
  const [marketingSuccess, setMarketingSuccess] = useState(false);
  const [isFetchingCode, setIsFetchingCode] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  const marketerName = orgType === OrganizationTypes.Pharmacy
    ? t('pharmacist')
    : orgType === OrganizationTypes.School
    ? "الموظف"
    : t('employee');
  const possiblePrices =
    doctorType === DoctorType.SickLeave
      ? [49]
      : [80, 70, 50, 35, 25, 15];

  const relevantSubscription = getRelevantSubscription(subscription, doctorType);
  const activeSubscriptions = subscription.filter(
    (item) => Number(item.remainingConsultations) > 0
  );
  const subscribedBundleTypes = new Set<ConsultationBundleType>(
    subscription.map(getSubscriptionBundleType)
  );
  const activeBundleTypes = new Set<ConsultationBundleType>(
    activeSubscriptions.map(getSubscriptionBundleType)
  );
  const exhaustedBundleTypes = Array.from(subscribedBundleTypes).filter(
    (type) => !activeBundleTypes.has(type)
  );
  const showCashMethod = !relevantSubscription;

  const possiblePaymentMethods: PaymentMethodEnum[] =
    doctorType === DoctorType.SickLeave || doctorType === DoctorType.Obesity || doctorType === DoctorType.Psychiatrist
      ? [PaymentMethodEnum.THROUGH_LABASS]
      : showCashMethod
      ? [PaymentMethodEnum.THROUGH_LABASS, PaymentMethodEnum.THROUGH_ORGANIZATION]
      : [PaymentMethodEnum.THROUGH_LABASS];

  const fetchOrg = async () => {
    setIsLoadingOrg(true);
    setOrgError("");
    setOrgErrorRequiresLogin(false);
    try {
      const orgResponse = await getOrganization();
      console.log("Organization Response:", orgResponse);
      if (orgResponse.success && orgResponse.data) {
        console.log("Organization Data:", orgResponse.data);
        setDealType(orgResponse.data.dealType);
        setOrgType(orgResponse.data.type);
        setOrgName(orgResponse.data.name || "");
        if (String(orgResponse.data.type).toLowerCase() === OrganizationTypes.Laboratory) {
          const view = new URLSearchParams(window.location.search).get("view");
          if (view === "labOrders") setCurrentView("labOrders"); // LabOrdersView fetches the summary itself
          else {
            // lab view not mounted yet: fetch once for the badge; default to the lab view only when there is work waiting
            getLabSummary().then((s) => {
              setLabBadge(s.awaitingResults);
              if (!view && !userPickedView.current && s.awaitingResults + s.resultsReady > 0) {
                setLabInitialSummary(s);
                setCurrentView("labOrders");
              }
            }).catch(() => {});
          }
        }
      } else {
        setOrgErrorRequiresLogin(
          "requiresLogin" in orgResponse && orgResponse.requiresLogin === true
        );
        throw new Error(orgResponse.message || "Unknown error occurred.");
      }

      // Fetch user data
      const userResponse = await getUserData();
      console.log("User Response:", userResponse);
      if (userResponse.success && userResponse.data) {
        console.log("User Data:", userResponse.data);
        setUserData(userResponse.data); // Use data directly, not as array
      } else {
        console.log("User fetch failed:", userResponse.message);
        if (
          "requiresLogin" in userResponse &&
          userResponse.requiresLogin === true
        ) {
          setOrgErrorRequiresLogin(true);
          throw new Error(userResponse.message);
        }
      }

    } catch (err: any) {
      const backendMessage =
        err.response?.message || err.message || "Unknown error";
      setOrgError(backendMessage);
    } finally {
      setIsLoadingOrg(false);
    }
  };

  const fetchSubscription = async () => {
    try {
      const subscriptionResponse = await getMySubscription();
      console.log("Subscription Response:", subscriptionResponse);
      if (subscriptionResponse.success && subscriptionResponse.data) {
        console.log("Subscription Data:", subscriptionResponse.data);
        const data = subscriptionResponse.data;
        setSubscription(Array.isArray(data) ? data : [data]);
      } else if (subscriptionResponse.noSubscription) {
        console.log("No active subscription found");
        setSubscription([]);
      } else if (
        "requiresLogin" in subscriptionResponse &&
        subscriptionResponse.requiresLogin === true
      ) {
        setOrgError(subscriptionResponse.message);
        setOrgErrorRequiresLogin(true);
      }
    } catch (err: any) {
      console.error("Error fetching subscription:", err);
      setSubscription([]);
    }
  };

  useEffect(() => {
    fetchOrg();
    fetchSubscription();
    const urlParams = new URLSearchParams(window.location.search);
    if(urlParams.get('lang') && i18n.language !==  urlParams.get('lang')){
      i18n.changeLanguage(urlParams.get('lang')|| 'ar');
    }

    // Check for view parameter and set current view
    const viewParam = urlParams.get('view');
    if (viewParam === 'subscription' || viewParam === 'patients' || viewParam === 'registration' || viewParam === 'wallet') {
      setCurrentView(viewParam);
    }

    // Check for bundle payment success
    if (urlParams.get('bundlePaymentSuccess') === 'true') {
      setShowBundlePaymentSuccessModal(true);
      // Refresh subscription data to show the newly activated subscription
      fetchSubscription();
      // Clean up URL
      urlParams.delete('bundlePaymentSuccess');
      const newUrl = urlParams.toString()
        ? `${window.location.pathname}?${urlParams.toString()}`
        : window.location.pathname;
      window.history.replaceState({}, '', newUrl);
    }
  }, []);

  useEffect(() =>{
    let cancelled = false;
    (async () => {
      const marketerConsultaion = await getAllMarketerConsultaions(fromDate, toDate);
      // Ignore a stale response if the date range changed while pages were loading.
      if (cancelled) return;
      if (marketerConsultaion.success && marketerConsultaion.data.consultations) {
        setMarketerConsultaion(marketerConsultaion.data.consultations);
        const uniqueMarketers: any[] = [...new Set(marketerConsultaion.data.consultations
        .map((p:any) => `${p.marketer.firstName} ${p.marketer.lastName}`))];
        setMarketers(uniqueMarketers);
      } else {
        setOrgError(marketerConsultaion.message || t('unexpectedError'));
        setOrgErrorRequiresLogin(
          "requiresLogin" in marketerConsultaion &&
          marketerConsultaion.requiresLogin === true
        );
      }
      })()
    return () => {
      cancelled = true;
    };
  }, [fromDate, toDate]);

  useEffect(() => {
    console.log("userData state changed:", userData);
  }, [userData]);

  // Fetch referral code when Marketing type is selected
  useEffect(() => {
    if (doctorType !== DoctorType.Marketing) return;
    setMarketingCode("");
    setIsFetchingCode(true);
    getReferralCode()
      .then((code) => { if (code) setMarketingCode(code); })
      .catch(() => {})
      .finally(() => setIsFetchingCode(false));
  }, [doctorType]);

  // Auto-select payment method and price based on consultation type
  useEffect(() => {
    if (doctorType === DoctorType.SickLeave || doctorType === DoctorType.Psychiatrist) {
      setPaymentMethod(relevantSubscription ? PaymentMethodEnum.USE_SUBSCRIPTION : PaymentMethodEnum.THROUGH_LABASS);
      setSelectedPrice(49);
    } else if (doctorType === DoctorType.Obesity) {
      setPaymentMethod(relevantSubscription ? PaymentMethodEnum.USE_SUBSCRIPTION : PaymentMethodEnum.THROUGH_LABASS);
      setSelectedPrice(89);
    } else {
      setSelectedPrice(null);
      setPaymentMethod(
        showCashMethod
          ? PaymentMethodEnum.THROUGH_ORGANIZATION
          : PaymentMethodEnum.USE_SUBSCRIPTION
      );
    }
  }, [doctorType, dealType, subscription]);

  const toggleLanguage = () => {
    const newLang = i18n.language === 'ar' ? 'en' : 'ar';
    const urlParams = new URLSearchParams(window.location.search);
    i18n.changeLanguage(newLang);
    urlParams.set('lang', newLang);
    window.history.replaceState({}, '', `${window.location.pathname}?${urlParams}`);
  };

  const handleEditNameClick = () => {
    setEditFirstName(userData?.firstName || "");
    setEditLastName(userData?.lastName || "");
    setShowEditNameModal(true);
  };

  const handleSaveName = async () => {
    setIsUpdatingName(true);
    try {
      const result = await updateMarketer({
        firstName: editFirstName,
        lastName: editLastName
      });
      
      if (result.success) {
        // Update local state
        setUserData((prev: any) => ({
          ...prev,
          firstName: editFirstName,
          lastName: editLastName
        }));
        
        setShowEditNameModal(false);
        setShowNameUpdateSuccessModal(true);
      } else {
        setShowEditNameModal(false);
        setShowNameUpdateErrorModal(true);
        console.error("Update failed:", result.message);
      }
    } catch (error) {
      console.error("Error updating name:", error);
      setShowEditNameModal(false);
      setShowNameUpdateErrorModal(true);
    } finally {
      setIsUpdatingName(false);
    }
  };

  const handleNameUpdateSuccessModalClose = () => {
    setShowNameUpdateSuccessModal(false);
  };

  const handleNameUpdateErrorModalClose = () => {
    setShowNameUpdateErrorModal(false);
  };

  const handleCopyConsultationLink = async () => {
    try {
      await navigator.clipboard.writeText(consultationSuccessLink);
      setConsultationLinkCopied(true);
    } catch {
      setConsultationLinkCopied(false);
    }
  };

  const handleConsultationSuccessClose = () => {
    setConsultationSuccessLink("");
    setConsultationSuccessMessage("");
    setConsultationLinkCopied(false);
  };

  // Show confirmation modal for send consultation
  const handleSendConsultationClick = () => {
    setShowSendConsultationConfirm(true);
  };

  // Show confirmation modal for open consultation
  const handleOpenConsultationClick = () => {
    setShowOpenConsultationConfirm(true);
  };

  // Map DoctorType to ConsultationType for backend
  const getConsultationType = (type: DoctorType) => {
    switch (type) {
      case DoctorType.Obesity:
        return "obesity";
      case DoctorType.Psychiatrist:
        return "psychiatric";
      case DoctorType.SickLeave:
        return "sickLeave";
      case DoctorType.General:
      default:
        return "quick";
    }
  };

  const refreshAndFindConsultation = async (criteria: Record<string, unknown>) => {
    const { fromDate, toDate } = getRecentConsultationDateRange(
      Number(criteria.startedAt)
    );
    const response = await getMarketerConsultaion(fromDate, toDate, 1, 50, true);
    const recent = extractConsultations(response);
    setMarketerConsultaion(recent);
    return findMatchingRecentConsultation(recent, criteria);
  };

  // Actual send consultation logic (after confirmation)
  const handleSendConsultation = async () => {
    if (consultationSubmittingRef.current) return;
    consultationSubmittingRef.current = true;
    setShowSendConsultationConfirm(false);
    setIsSubmitting(true);
    setSubmitError("");
    const startedAt = Date.now();

    if (!name || !phone || !dateOfBirth || !gender || !nationality) {
      alert(t('formValidation'));
      consultationSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    const patientInfo = {
      firstName: name.trim(),
      lastName: "",
      phoneNumber: phone.startsWith("0")
        ? `+966${phone.slice(1)}`
        : `+966${phone}`,
      role: orgType === OrganizationTypes.School ? ["student"] : ["patient"],
      gender,
      nationality,
      nationalId: nationalId.trim() || "",
      dateOfBirth: dateOfBirth.toISOString().split("T")[0],
      email: ""
    };
    const consultationType = getConsultationType(doctorType);
    const reconciliationCriteria = {
      startedAt,
      ...patientInfo,
      consultationType,
      labConsultationType: testType,
      subscriptionId:
        paymentMethod === PaymentMethodEnum.USE_SUBSCRIPTION
          ? relevantSubscription?.id
          : undefined,
      organizationId: userData?.organizationId ?? userData?.organization?.id,
      organizationName: orgName,
      bundleType:
        paymentMethod === PaymentMethodEnum.USE_SUBSCRIPTION
          ? relevantSubscription?.bundle?.type
          : undefined,
    };

    try {
      if (paymentMethod === PaymentMethodEnum.USE_SUBSCRIPTION) {
        // Subscription (bundle) flow
        if (!relevantSubscription || relevantSubscription.remainingConsultations === 0) {
          setSubmitError("ليس لديك استشارات متبقية، قم بتجديد اشتراكك");
          setIsSubmitting(false);
          return;
        }

        const bundleData = {
          patientInfo,
          consultationType,
          testType,
          pdfFiles: testType === LabtestType.PostTest ? pdfFiles : undefined,
        };

        const result = await createBundleConsultation(bundleData);

        if (result.success && result.data) {
          const resultData = result.data;
          setSubscription((prev: any[]) =>
            prev.map((s) =>
              s.id === relevantSubscription.id
                ? { ...s, remainingConsultations: resultData.remainingConsultations }
                : s
            )
          );
          setConsultationSuccessMessage(
            `تم إرسال الاستشارة وتبقى لديك ${resultData.remainingConsultations} استشارة`
          );
          setConsultationSuccessLink(resultData.magicLink);
          setConsultationLinkCopied(false);
        }
      } else {
        // Revenue share (magic link) flow
        const result = await createMagicLink({
          patientInfo,
          paymentMethod,
          orgType,
          dealType: DealType.REVENUE_SHARE,
          consultationPrice: selectedPrice || cashPrice,
          testType,
          consultationType,
          pdfFiles: testType === LabtestType.PostTest ? pdfFiles : undefined,
        });
        setConsultationSuccessMessage(
          `${t('consultationSuccess')}\n${t('link')}: ${result.link}\n${t('promoCode')}: ${result.promoCode}`
        );
        setConsultationSuccessLink(result.link);
        setConsultationLinkCopied(false);
      }
    } catch (err: any) {
      if (isAmbiguousConsultationError(err)) {
        try {
          const match = await refreshAndFindConsultation(reconciliationCriteria);
          if (match?.id) {
            alert(`تم إنشاء الاستشارة رقم ${match.id}`);
            return;
          }
        } catch {
          // Show the original network error if reconciliation cannot be completed.
        }
      }
      console.error("Error from backend:", err);
      const errorMessage =
        err.response?.data?.error ||
        err.response?.data?.message ||
        err.message ||
        t("unexpectedError");
      setSubmitError(errorMessage);
    } finally {
      consultationSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  // Open consultation logic (creates magic link and opens it immediately)
  const handleOpenConsultation = async () => {
    if (consultationSubmittingRef.current) return;
    consultationSubmittingRef.current = true;
    setShowOpenConsultationConfirm(false);
    setIsOpeningConsultation(true);
    setSubmitError("");
    const startedAt = Date.now();

    if (!name || !phone || !dateOfBirth || !gender || !nationality) {
      alert(t('formValidation'));
      consultationSubmittingRef.current = false;
      setIsOpeningConsultation(false);
      return;
    }

    const patientInfo = {
      firstName: name.trim(),
      lastName: "",
      phoneNumber: phone.startsWith("0")
        ? `+966${phone.slice(1)}`
        : `+966${phone}`,
      role: orgType === OrganizationTypes.School ? ["student"] : ["patient"],
      gender,
      nationality,
      nationalId: nationalId.trim() || "",
      dateOfBirth: dateOfBirth.toISOString().split("T")[0],
      email: ""
    };
    const consultationType = getConsultationType(doctorType);
    const reconciliationCriteria = {
      startedAt,
      ...patientInfo,
      consultationType,
      labConsultationType: testType,
      subscriptionId:
        paymentMethod === PaymentMethodEnum.USE_SUBSCRIPTION
          ? relevantSubscription?.id
          : undefined,
      organizationId: userData?.organizationId ?? userData?.organization?.id,
      organizationName: orgName,
      bundleType:
        paymentMethod === PaymentMethodEnum.USE_SUBSCRIPTION
          ? relevantSubscription?.bundle?.type
          : undefined,
    };

    try {
      if (paymentMethod === PaymentMethodEnum.USE_SUBSCRIPTION) {
        // Subscription (bundle) flow
        if (!relevantSubscription || relevantSubscription.remainingConsultations === 0) {
          setSubmitError("ليس لديك استشارات متبقية، قم بتجديد اشتراكك");
          setIsOpeningConsultation(false);
          return;
        }

        const bundleData = {
          patientInfo,
          consultationType,
          testType,
          pdfFiles: testType === LabtestType.PostTest ? pdfFiles : undefined,
          sendSMS: false,
        };

        const result = await createBundleConsultation(bundleData);

        if (result.success && result.data) {
          const resultData = result.data;
          setSubscription((prev: any[]) =>
            prev.map((s) =>
              s.id === relevantSubscription.id
                ? { ...s, remainingConsultations: resultData.remainingConsultations }
                : s
            )
          );
          window.location.href = resultData.magicLink;
        }
      } else {
        // Revenue share (magic link) flow
        const result = await createMagicLink({
          patientInfo,
          paymentMethod,
          orgType,
          dealType: DealType.REVENUE_SHARE,
          consultationPrice: selectedPrice || cashPrice,
          testType,
          consultationType,
          pdfFiles: testType === LabtestType.PostTest ? pdfFiles : undefined,
          sendSMS: false,
        });
        window.location.href = result.link;
      }
    } catch (err: any) {
      if (isAmbiguousConsultationError(err)) {
        try {
          const match = await refreshAndFindConsultation(reconciliationCriteria);
          if (match?.id) {
            window.location.href = match.magicLink || match.link || `/chat/${match.id}`;
            return;
          }
        } catch {
          // Show the original network error if reconciliation cannot be completed.
        }
      }
      console.error("Error from backend:", err);
      const errorMessage =
        err.response?.data?.error ||
        err.response?.data?.message ||
        err.message ||
        t("unexpectedError");
      setSubmitError(errorMessage);
    } finally {
      consultationSubmittingRef.current = false;
      setIsOpeningConsultation(false);
    }
  };

  const handleGenerateCode = async () => {
    setIsGeneratingCode(true);
    try {
      const code = await generateReferralCode();
      if (code) setMarketingCode(code);
    } catch (err: any) {
      setSubmitError(err?.response?.data?.message || t("unexpectedError"));
    } finally {
      setIsGeneratingCode(false);
    }
  };

  const handleSendMarketing = async () => {
    setSubmitError("");
    if (!phone || !marketingCode.trim()) {
      setSubmitError("يرجى إدخال رقم الجوال والرمز التسويقي");
      return;
    }
    setIsSubmitting(true);
    try {
      const formattedPhone = phone.startsWith("0") ? `+966${phone.slice(1)}` : `+966${phone}`;
      await sendMarketingMessage(formattedPhone, marketingCode.trim());
      setMarketingSuccess(true);
      setPhone("");
    } catch (err: any) {
      const status = err?.response?.status;
      const msg = err?.response?.data?.message || err?.message;
      if (status === 400) setSubmitError(msg || "بيانات غير صحيحة أو الرمز غير نشط");
      else if (status === 403) setSubmitError("هذا الرمز لا ينتمي لحسابك");
      else if (status === 404) setSubmitError("الرمز التسويقي غير موجود");
      else if (status === 500) setSubmitError("فشل إرسال الرسالة، يرجى المحاولة مجدداً");
      else setSubmitError(msg || t("unexpectedError"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <I18nextProvider i18n={i18next.default}>
      <div className="min-h-screen bg-white text-black">
        {/* User Info Section - Compact Design (hidden on subscription view) */}
        {userData && currentView !== "subscription" && currentView !== "wallet" && (
          <div className="mb-4">
            <div className="w-full">
              {/* Compact Header with Language Toggle */}
              <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-2">
                <div className="flex items-center justify-between">
                  <button
                    onClick={toggleLanguage}
                    className="text-white bg-blue-700 bg-opacity-50 rounded px-2 py-1 text-xs font-medium hover:bg-opacity-70"
                  >
                    {i18n.language === 'ar' ? 'English' : 'عربي'}
                  </button>
                  <h3 className="text-sm font-semibold text-white" dir="rtl">
                    بياناتي
                  </h3>
                  <div className="w-12"></div> {/* Spacer for centering */}
                </div>
              </div>

              {/* Compact Content */}
              <div className="bg-white p-3">
                <div className="space-y-2" dir="rtl">
                  {/* Name Section */}
                  <div className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-blue-600 text-xs">👤</span>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">الاسم</p>
                        <p className="text-sm font-medium text-gray-800">
                          {userData.firstName || userData.lastName
                            ? `${userData.firstName || ''} ${userData.lastName || ''}`.trim()
                            : 'غير محدد'}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={handleEditNameClick}
                      className="bg-blue-500 text-white px-2 py-1 rounded text-xs hover:bg-blue-600"
                    >
                      تعديل
                    </button>
                  </div>

                  {/* Phone Section */}
                  <div className="flex items-center gap-2 p-2 bg-green-50 rounded-lg">
                    <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                      <span className="text-green-600 text-xs">📱</span>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">رقم الجوال</p>
                      <p className="text-sm font-medium text-gray-800" dir="ltr">
                        {userData.phoneNumber}
                      </p>
                    </div>
                  </div>

                  {/* Organization Name Section */}
                  {orgName && (
                    <div className="flex items-center gap-2 p-2 bg-purple-50 rounded-lg">
                      <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center">
                        <span className="text-purple-600 text-xs">🏢</span>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">
                          {orgType === OrganizationTypes.School ? "اسم المدرسة" : "اسم المنشأة"}
                        </p>
                        <p className="text-sm font-medium text-gray-800">
                          {orgName}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bundle remaining consultations - shown under personal info */}
        {subscription.length > 0 && currentView !== "subscription" && currentView !== "wallet" && (
          <div className="px-4 pb-2 flex flex-wrap gap-2 justify-end" dir="rtl">
            {subscription.map((sub: any) => (
              <div key={sub.id} className="flex items-center gap-3 bg-custom-green text-white rounded-xl px-4 py-2 shadow-sm">
                <span className="text-xs font-medium opacity-90">
                  {sub.bundle?.type === "specialistConsultations" ? "تخصصية" : "عامة"}
                </span>
                <span className="text-xl font-bold">{sub.remainingConsultations}</span>
              </div>
            ))}
          </div>
        )}

        {/* Subscription Page Header (only shown on subscription view) */}
        {currentView === "subscription" && (
          <div className="mb-4">
            <div className="w-full">
              <div className="bg-gradient-to-r from-custom-green to-green-600 p-4">
                <div className="flex items-center justify-between" dir={i18n.language === 'ar' ? 'rtl' : 'ltr'}>
                  <button
                    onClick={toggleLanguage}
                    className="text-white bg-green-700 bg-opacity-50 rounded px-2 py-1 text-xs font-medium hover:bg-opacity-70"
                  >
                    {i18n.language === 'ar' ? 'English' : 'عربي'}
                  </button>
                  <h3 className="text-lg font-bold text-white">
                    {t('subscription.pageTitle')}
                  </h3>
                  <div className="w-12"></div>
                </div>
              </div>
            </div>
          </div>
        )}
        
        <div
          className={`max-w-screen-lg mx-auto pb-28`}
        >
          {orgError && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[1]">
              <div className="bg-white rounded-lg shadow-lg p-6 text-center mx-4">
                <p className="text-red-500 text-lg mb-4">{orgError}</p>
                <button
                  onClick={
                    orgErrorRequiresLogin
                      ? () => router.push("/login")
                      : fetchOrg
                  }
                  className="bg-custom-green text-white py-2 px-4 rounded-md"
                  disabled={isLoadingOrg}
                >
                  {isLoadingOrg ? (
                    <div className="spinner"></div>
                  ) : orgErrorRequiresLogin ? (
                    t('loginButton')
                  ) : (
                    t('retryButton')
                  )}
                </button>
              </div>
            </div>
          )}

          {currentView === "labOrders" && isLabOrg ? (
            <LabOrdersView initialSummary={labInitialSummary} onSummary={(s) => { setLabBadge(s.awaitingResults); setLabInitialSummary(undefined); }} />
          ) : currentView === "wallet" ? (
            <WalletSection />
          ) : isLoadingOrg ? (
            <div className="flex items-center justify-center min-h-[50vh]">
              <div className="spinner"></div>
            </div>
          ) : (
            /* 2 columns: left for text, right for form/patients */
            <div className="grid grid-cols-1 gap-6">

              {/* Right column fills remaining space */}
              {currentView === "patients" ? (
                <div className="bg-white p-6 rounded-md shadow-sm w-full">
                  <div className="flex flex-wrap gap-4 mb-6 justify-center" dir="rtl">
                    <div className="flex items-center gap-2">
                      <label className="text-gray-600">{t('from')}:</label>
                      <DatePicker
                        selected={fromDate}
                        onChange={(date: Date | null) => {
                          if (date) {
                            setSelectedMarketer("");
                            setFromDate(date);
                          }
                        }}
                        className="border rounded-md p-2 text-right"
                        dateFormat="yyyy/MM/dd"
                        maxDate={toDate}
                        placeholderText={t('chooseDate')}
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="text-gray-600">{t('to')}:</label>
                      <DatePicker
                        selected={toDate}
                        onChange={(date: Date | null) => {
                          if(date){
                            setSelectedMarketer("");
                            setToDate(date);
                          }
                        }}
                        className="border rounded-md p-2 text-right"
                        dateFormat="yyyy/MM/dd"
                        minDate={fromDate}
                        maxDate={new Date()}
                        placeholderText={t('chooseDate')}
                      />
                    </div>
                    {marketers && (
                    <div className="flex items-center gap-2">
                      <label className="text-gray-600">{t('choose')} {marketerName}:</label>
                      <select 
                        value={selectedMarketer || ""}
                        onChange={(e) => setSelectedMarketer(e.target.value)}
                        className="border rounded-md p-2 text-right"
                      >
                        <option value="">{t('all')}</option>
                        {marketers.map((marketer, index) => (
                        <option key={index} value={marketer}>
                          {marketer}
                        </option>
                        ))}
                      </select>
                    </div>)}
                  </div>
                  <h2 dir="rtl" className="text-gray-400 text-xl font-semibold mb-4 text-center">
                    {selectedMarketer ? `${t('consultaionsFor')} ${selectedMarketer}` : t('allConsultaions')}: 
                    <span className="mr-4 inline-block bg-green-100 text-green-700 rounded-full px-3 py-1 text-sm font-semibold">
                      {marketerConsultaion.filter((m:any)=>
                        selectedMarketer ? `${m.marketer.firstName} ${m.marketer.lastName}` === selectedMarketer : true
                      ).length}
                    </span>
                  </h2>
                  {marketerConsultaion.filter((m:any)=>
                        selectedMarketer ? `${m.marketer.firstName} ${m.marketer.lastName}` === selectedMarketer : true
                      ).length === 0 ? (
                    <p className="text-center text-gray-500">
                      {t('noPatients')}
                    </p>
                  ) : (
                    marketerConsultaion.filter((m:any)=>
                      selectedMarketer ? `${m.marketer.firstName} ${m.marketer.lastName}` === selectedMarketer : true
                    ).map((p:any, i:number) => (
                      <LabPatientCard
                        key={i}
                        {...p}
                        orgType={orgType}
                        onSelect={() =>
                          console.log(
                            `Selected patient: ${p?.phoneNumber} (ID ${p?.id})`
                          )
                        }
                      />
                    ))
                  )}
                </div>
              ) : currentView === "subscription" ? (
                <div className="bg-white p-6 rounded-md shadow-sm w-full">
                  {/* Show usable subscriptions and renewal options for exhausted types. */}
                  {activeSubscriptions.length > 0 && (
                    <BundleSection
                      subscriptions={activeSubscriptions}
                      useBundle={false}
                      setUseBundle={() => {}}
                    />
                  )}
                  {(subscription.length === 0 || exhaustedBundleTypes.length > 0) && (
                    <AvailableBundlesSection
                      bundleTypes={
                        subscription.length === 0
                          ? ["gpConsultations", "specialistConsultations"]
                          : exhaustedBundleTypes
                      }
                      onSubscribe={(bundleId) => {
                        // TODO: Connect to backend subscription flow
                        console.log("Subscribe to bundle:", bundleId);
                      }}
                    />
                  )}
                </div>
              ) : (
                <div className="bg-white p-6 rounded-md shadow-sm w-full">
                  {/* Consultation type selector at the TOP */}
                  <DoctorTypeSection
                    doctorType={doctorType}
                    setDoctorType={(type) => { setDoctorType(type); setMarketingSuccess(false); setSubmitError(""); }}
                    hasSubscription={subscription.length > 0}
                  />

                  {doctorType === DoctorType.Marketing ? (
                    /* ── Marketing SMS form ── */
                    <div className="max-w-xl mx-auto mt-4 space-y-4" dir="rtl">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">رقم جوال المريض</label>
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value.replace(/[^\d]/g, ""))}
                          placeholder="05xxxxxxxx"
                          className="w-full border border-gray-300 rounded-md px-3 py-2 text-right"
                          dir="ltr"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">الرمز التسويقي للصيدلي</label>
                        {isFetchingCode ? (
                          <div className="w-full border border-gray-200 rounded-md px-3 py-2 bg-gray-50 flex items-center justify-center">
                            <div className="spinner" />
                          </div>
                        ) : marketingCode ? (
                          <input
                            type="text"
                            value={marketingCode}
                            readOnly
                            className="w-full border border-gray-200 rounded-md px-3 py-2 text-right font-mono tracking-widest bg-gray-50 text-gray-700 cursor-default"
                          />
                        ) : (
                          <button
                            onClick={handleGenerateCode}
                            disabled={isGeneratingCode}
                            className="w-full border border-dashed border-custom-green text-custom-green rounded-md px-3 py-2 flex justify-center items-center hover:bg-green-50 transition-colors disabled:opacity-60"
                          >
                            {isGeneratingCode ? <div className="spinner" /> : "توليد الرمز"}
                          </button>
                        )}
                      </div>
                      <button
                        onClick={handleSendMarketing}
                        disabled={isSubmitting || !marketingCode}
                        className="w-full bg-custom-green text-white py-3 px-4 rounded-md flex justify-center items-center hover:bg-green-600 transition-colors disabled:opacity-60"
                      >
                        {isSubmitting ? <div className="spinner" /> : "إرسال رسالة تسويقية"}
                      </button>
                    </div>
                  ) : (
                    <>
                      <OrgUserRegistrationForm
                        orgType={orgType}
                        doctorType={doctorType}
                        name={name}
                        setName={setName}
                        phone={phone}
                        setPhone={setPhone}
                        age={age}
                        setAge={setAge}
                        dateOfBirth={dateOfBirth}
                        setDateOfBirth={setDateOfBirth}
                        nationality={nationality}
                        setNationality={setNationality}
                        gender={gender}
                        setGender={setGender}
                        nationalId={nationalId}
                        setNationalId={setNationalId}
                        pdfFiles={pdfFiles}
                        setPdfFiles={setPdfFiles}
                      />
                      <TestTypeSection
                        orgType={orgType}
                        testType={testType}
                        setTestType={settestType}
                        pdfFiles={pdfFiles}
                        setPdfFiles={setPdfFiles}
                      />

                      {/* Payment method section — shown for revenue share orgs or when subscription exists */}
                      {(dealType.includes(DealType.REVENUE_SHARE) || dealType.includes(DealType.SUBSCRIPTION) || subscription.length > 0) && (
                        <>
                          <PaymentMethodSection
                            paymentMethod={paymentMethod}
                            setPaymentMethod={setPaymentMethod}
                            possiblePaymentMethods={possiblePaymentMethods}
                            cashPrice={cashPrice}
                            setCashPrice={setCashPrice}
                            subscription={relevantSubscription}
                          />
                          {paymentMethod !== PaymentMethodEnum.USE_SUBSCRIPTION && doctorType !== DoctorType.Obesity && doctorType !== DoctorType.Psychiatrist && doctorType !== DoctorType.SickLeave && (
                            <ConsultationPriceSection
                              selectedPrice={selectedPrice}
                              onChange={(price) => setSelectedPrice(price)}
                              possiblePrices={possiblePrices}
                            />
                          )}
                        </>
                      )}

                      {/* Bottom Buttons for Web (not fixed) */}
                      {orgType === OrganizationTypes.School ? (
                        <div className="flex gap-3 mt-4" dir="rtl">
                          <button
                            onClick={handleSendConsultationClick}
                            className="flex-1 bg-custom-green text-white py-3 px-4 rounded-md flex justify-center items-center hover:bg-green-600 transition-colors"
                            disabled={isSubmitting || isOpeningConsultation}
                          >
                            {isSubmitting ? <div className="spinner" /> : t('sendConsultation')}
                          </button>
                          <button
                            onClick={handleOpenConsultationClick}
                            className="flex-1 bg-blue-500 text-white py-3 px-4 rounded-md flex justify-center items-center hover:bg-blue-600 transition-colors"
                            disabled={isSubmitting || isOpeningConsultation}
                          >
                            {isOpeningConsultation ? <div className="spinner" /> : "فتح الاستشارة"}
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={handleSendConsultation}
                          className="mt-4 w-full bg-custom-green text-white py-3 px-4 rounded-md flex justify-center items-center hover:bg-green-600 transition-colors"
                          disabled={isSubmitting}
                        >
                          {isSubmitting ? <div className="spinner" /> : t('sendConsultation')}
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {submitError && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
            <div className="bg-white rounded-lg shadow-lg p-6 text-center mx-4">
              <p className="text-red-500 text-lg mb-4">{submitError}</p>
              <button
                onClick={() => setSubmitError("")}
                className="bg-gray-300 text-black py-2 px-4 rounded-md"
              >
                {t('ok')}
              </button>
            </div>
          </div>
        )}

        {consultationSuccessLink && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 mx-4 max-w-md w-full" dir="rtl">
              <div className="text-center">
                <CheckCircleIcon className="text-green-500 w-20 h-20 mx-auto mb-4" />
                <p className="text-lg font-semibold text-black mb-3 whitespace-pre-line">
                  {consultationSuccessMessage}
                </p>
                <a
                  href={consultationSuccessLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-sm text-blue-600 underline break-all mb-6"
                  dir="ltr"
                >
                  {consultationSuccessLink}
                </a>
                <div className="flex gap-3">
                  <button
                    onClick={handleCopyConsultationLink}
                    className="flex-1 p-3 text-sm font-bold bg-custom-green text-white rounded-lg hover:bg-green-600"
                  >
                    {consultationLinkCopied ? "تم نسخ الرابط ✓" : "نسخ الرابط"}
                  </button>
                  <button
                    onClick={handleConsultationSuccessClose}
                    className="flex-1 p-3 text-sm font-bold bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
                  >
                    إغلاق
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Edit Name Modal */}
        {showEditNameModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg p-6 mx-4 max-w-md w-full">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 text-center" dir="rtl">
                تعديل الاسم
              </h3>
              
              <div className="space-y-4" dir="rtl">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    الاسم الأول
                  </label>
                  <input
                    type="text"
                    value={editFirstName}
                    onChange={(e) => setEditFirstName(e.target.value)}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-right"
                    placeholder="أدخل الاسم الأول"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    الاسم الأخير
                  </label>
                  <input
                    type="text"
                    value={editLastName}
                    onChange={(e) => setEditLastName(e.target.value)}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-right"
                    placeholder="أدخل الاسم الأخير"
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-6" dir="rtl">
                <button
                  onClick={handleSaveName}
                  disabled={isUpdatingName}
                  className="flex-1 bg-green-500 text-white py-2 px-4 rounded-md hover:bg-green-600 disabled:opacity-50"
                >
                  {isUpdatingName ? "جاري الحفظ..." : "حفظ"}
                </button>
                <button
                  onClick={() => setShowEditNameModal(false)}
                  className="flex-1 bg-gray-300 text-black py-2 px-4 rounded-md hover:bg-gray-400"
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Name Update Success Modal */}
        {showNameUpdateSuccessModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 mx-4 max-w-sm w-full">
              <div className="text-center">
                <CheckCircleIcon className="text-green-500 w-24 h-24 mx-auto mb-4" />
                <p className="text-lg font-semibold text-black mb-2">تم تحديث الاسم بنجاح</p>
                <p className="text-gray-600 text-sm mb-6" dir="rtl">
                  تم تحديث الاسم بنجاح في النظام
                </p>
                
                <button
                  onClick={handleNameUpdateSuccessModalClose}
                  className="p-3 w-full text-sm font-bold bg-green-500 text-white rounded-lg hover:bg-green-600"
                  dir="rtl"
                >
                  موافق
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Name Update Error Modal */}
        {showNameUpdateErrorModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 mx-4 max-w-sm w-full">
              <div className="text-center">
                <ErrorIcon className="text-red-500 w-24 h-24 mx-auto mb-4" />
                <p className="text-lg font-semibold text-black mb-2">لم نتمكن من تحديث الاسم</p>
                <p className="text-gray-600 text-sm mb-6" dir="rtl">
                  حدث خطأ أثناء تحديث الاسم، يرجى المحاولة مرة أخرى
                </p>

                <button
                  onClick={handleNameUpdateErrorModalClose}
                  className="p-3 w-full text-sm font-bold bg-red-500 text-white rounded-lg hover:bg-red-600"
                  dir="rtl"
                >
                  حسناً
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bundle Payment Success Modal */}
        {showBundlePaymentSuccessModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 mx-4 max-w-sm w-full">
              <div className="text-center">
                <CheckCircleIcon className="text-green-500 w-24 h-24 mx-auto mb-4" />
                <p className="text-lg font-semibold text-black mb-2" dir="rtl">
                  تم الاشتراك بنجاح!
                </p>
                <p className="text-gray-600 text-sm mb-6" dir="rtl">
                  تم تفعيل الباقة بنجاح. يمكنك الآن إنشاء استشارات من رصيد الباقة.
                </p>

                <button
                  onClick={() => setShowBundlePaymentSuccessModal(false)}
                  className="p-3 w-full text-sm font-bold bg-green-500 text-white rounded-lg hover:bg-green-600"
                  dir="rtl"
                >
                  موافق
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Send Consultation Confirmation Modal - Only for Schools */}
        {showSendConsultationConfirm && orgType === OrganizationTypes.School && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 mx-4 max-w-md w-full">
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-3xl">📱</span>
                </div>
                <p className="text-lg font-semibold text-black mb-3" dir="rtl">
                  إرسال رابط الاستشارة للطالب
                </p>
                <p className="text-gray-600 text-sm mb-6" dir="rtl">
                  سيتم إرسال رابط الاستشارة إلى رقم جوال الطالب {phone}. هل أنت متأكد؟
                </p>

                <div className="flex gap-3" dir="rtl">
                  <button
                    onClick={handleSendConsultation}
                    disabled={isSubmitting}
                    className="flex-1 p-3 text-sm font-bold bg-custom-green text-white rounded-lg hover:bg-green-600 disabled:opacity-70 disabled:cursor-not-allowed flex justify-center items-center"
                  >
                    {isSubmitting ? <div className="spinner" /> : "نعم، إرسال"}
                  </button>
                  <button
                    onClick={() => setShowSendConsultationConfirm(false)}
                    className="flex-1 p-3 text-sm font-bold bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Open Consultation Confirmation Modal - Only for Schools */}
        {showOpenConsultationConfirm && orgType === OrganizationTypes.School && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 mx-4 max-w-md w-full">
              <div className="text-center">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-3xl">🔗</span>
                </div>
                <p className="text-lg font-semibold text-black mb-3" dir="rtl">
                  فتح الاستشارة مباشرة
                </p>
                <p className="text-gray-600 text-sm mb-6" dir="rtl">
                  سيتم فتح الاستشارة مباشرة الآن على هذا الجهاز. هل أنت متأكد؟
                </p>

                <div className="flex gap-3" dir="rtl">
                  <button
                    onClick={handleOpenConsultation}
                    disabled={isOpeningConsultation}
                    className="flex-1 p-3 text-sm font-bold bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-70 disabled:cursor-not-allowed flex justify-center items-center"
                  >
                    {isOpeningConsultation ? <div className="spinner" /> : "نعم، فتح الآن"}
                  </button>
                  <button
                    onClick={() => setShowOpenConsultationConfirm(false)}
                    className="flex-1 p-3 text-sm font-bold bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

          <LabBottomNavBar
            onToggleView={(v) => { userPickedView.current = true; setLabInitialSummary(undefined); setCurrentView(v); }}
            currentView={currentView}
            showLabOrders={isLabOrg}
            labBadge={labBadge}
          />
      </div>
    </I18nextProvider>
  );
};

export default OrgPatientsPage;
