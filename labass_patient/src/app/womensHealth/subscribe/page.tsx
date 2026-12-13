import { Suspense } from "react";
import WomensHealthFlow from "../_components/WomensHealthFlow";

export const metadata = {
  title: "صحة المرأة مع د. سارة الشهري · الحجز والتقييم | لاباس",
};

export default function WomensHealthSubscribe() {
  return (
    <Suspense fallback={null}>
      <WomensHealthFlow />
    </Suspense>
  );
}
