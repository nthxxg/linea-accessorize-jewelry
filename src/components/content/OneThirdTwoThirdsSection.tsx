import circularCollection from "@/assets/circular-collection.png";
import organicEarring from "@/assets/organic-earring.png";
import ArrowRight from "lucide-react/dist/esm/icons/arrow-right";
import { Link } from "react-router-dom";
import { useInViewAnimation } from "@/hooks/useInViewAnimation";

const OneThirdTwoThirdsSection = () => {
  const { ref, isVisible } = useInViewAnimation();

  return (
    <section
      ref={ref as React.RefObject<HTMLElement>}
      className={`w-full mb-24 px-6 transition-all duration-700 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"}`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <Link to="/danh-muc/nhan" className="block group">
            <div className="w-full aspect-[3/4] mb-3 overflow-hidden relative">
              <img
                src={organicEarring}
                alt="Trang sức thủ công nghệ nhân"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
              />
            </div>
          </Link>
          <div>
            <h3 className="text-lg md:text-xl font-normal text-foreground mb-1">
              Nghệ Nhân Thủ Công
            </h3>
            <p className="text-sm font-light text-muted-foreground mb-2">
              Sản phẩm thủ công với sự chú trọng tỉ mỉ đến từng chi tiết
            </p>
            <Link
              to="/danh-muc/nhan"
              className="inline-flex items-center gap-1 text-sm font-light text-foreground hover:text-foreground/70 transition-colors duration-200"
            >
              <span>Khám Phá</span>
              <ArrowRight size={12} />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-2">
          <Link to="/danh-muc/day-chuyen" className="block group">
            <div className="w-full aspect-[3/4] lg:aspect-[4/3] mb-3 overflow-hidden relative">
              <img
                src={circularCollection}
                alt="Bộ sưu tập trang sức hình tròn"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
              />
            </div>
          </Link>
          <div>
            <h3 className="text-lg md:text-xl font-normal text-foreground mb-1">
              Hình Tròn Đặc Trưng
            </h3>
            <p className="text-sm font-light text-muted-foreground mb-2">
              Sự hoàn hảo hình học giao hòa cùng phong cách tối giản đương đại
            </p>
            <Link
              to="/danh-muc/day-chuyen"
              className="inline-flex items-center gap-1 text-sm font-light text-foreground hover:text-foreground/70 transition-colors duration-200"
            >
              <span>Khám Phá</span>
              <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default OneThirdTwoThirdsSection;
