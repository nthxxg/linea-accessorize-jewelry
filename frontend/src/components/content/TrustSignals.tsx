import Truck from "lucide-react/dist/esm/icons/truck";
import Shield from "lucide-react/dist/esm/icons/shield";
import RefreshCw from "lucide-react/dist/esm/icons/refresh-cw";
import Lock from "lucide-react/dist/esm/icons/lock";
import { useInViewAnimation } from "@/hooks/useInViewAnimation";

const signals = [
  {
    icon: Truck,
    title: "Giao Hàng Toàn Quốc",
    subtitle: "Vận chuyển nhanh 2-5 ngày",
  },
  {
    icon: Shield,
    title: "Bảo Hành 3 Tháng",
    subtitle: "Cam kết chất lượng",
  },
  {
    icon: RefreshCw,
    title: "Đổi Trả Dễ Dàng",
    subtitle: "Trong vòng 7 ngày",
  },
  {
    icon: Lock,
    title: "Thanh Toán An Toàn",
    subtitle: "Bảo mật 100%",
  },
];

const TrustSignals = () => {
  const { ref, isVisible } = useInViewAnimation();

  return (
    <section
      ref={ref as React.RefObject<HTMLElement>}
      className={`w-full mb-24 border-y border-border py-12 md:py-16 transition-all duration-700 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"}`}
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-5xl mx-auto px-6 text-center">
        {signals.map((signal) => (
          <div
            key={signal.title}
            className="flex flex-col items-center gap-2"
          >
            <signal.icon size={20} className="text-foreground" />
            <span className="text-sm font-normal text-foreground">
              {signal.title}
            </span>
            <span className="text-xs font-light text-muted-foreground">
              {signal.subtitle}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
};

export default TrustSignals;
