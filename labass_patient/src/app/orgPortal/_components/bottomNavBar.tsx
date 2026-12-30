"use client";
import React from "react";
import {
  Home as HomeIcon,
  Assignment as PatientsIcon,
  PersonAdd as RegistrationIcon,
  CardMembership as SubscriptionIcon,
  Science as ScienceIcon,
} from "@mui/icons-material";
import { useTranslation } from "react-i18next";

interface LabBottomNavBarProps {
  onToggleView: React.Dispatch<
    React.SetStateAction<"patients" | "registration" | "subscription" | "wallet" | "labOrders">
  >;
  currentView: "patients" | "registration" | "subscription" | "wallet" | "labOrders";
  showLabOrders?: boolean;
  labBadge?: number;
  className?: string;
}

const LabBottomNavBar: React.FC<LabBottomNavBarProps> = ({
  onToggleView,
  currentView,
  showLabOrders,
  labBadge,
}) => {
  const {t} = useTranslation();
  return (
    <nav className="flex fixed inset-x-0 bottom-0 bg-white shadow-md px-4 py-2 justify-around items-center text-sm text-gray-800 border-t">
      {showLabOrders && (
        <button
          className={`relative flex flex-col items-center ${
            currentView === "labOrders" ? "text-blue-500" : "text-gray-500"
          }`}
          onClick={() => onToggleView("labOrders")}
        >
          <ScienceIcon fontSize="small" />
          <span>{t('labOrders')}</span>
          {!!labBadge && labBadge > 0 && (
            <span className="absolute -top-1 -right-2 min-w-[18px] rounded-full bg-red-500 px-1 text-center text-xs leading-[18px] text-white">
              {labBadge}
            </span>
          )}
        </button>
      )}
      <button
        className={`flex flex-col items-center ${
          currentView === "patients" ? "text-blue-500" : "text-gray-500"
        }`}
        onClick={() => onToggleView("patients")}
      >
        <PatientsIcon fontSize="small" />
        <span>{t('patient')}</span>
      </button>
      <button
        className={`flex flex-col items-center ${
          currentView === "registration" ? "text-blue-500" : "text-gray-500"
        }`}
        onClick={() => onToggleView("registration")}
      >
        <RegistrationIcon fontSize="small" />
        <span>{t('registration')}</span>
      </button>
      <button
        className={`flex flex-col items-center ${
          currentView === "subscription" ? "text-blue-500" : "text-gray-500"
        }`}
        onClick={() => onToggleView("subscription")}
      >
        <SubscriptionIcon fontSize="small" />
        <span>{t('subscription.tabLabel')}</span>
      </button>
    </nav>
  );
};

export default LabBottomNavBar;
