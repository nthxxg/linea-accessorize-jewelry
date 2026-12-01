import earringsCollection from "@/assets/earrings-collection.png";
import linkBracelet from "@/assets/link-bracelet.png";
import ArrowRight from "lucide-react/dist/esm/icons/arrow-right";
import { Link } from "react-router-dom";
import { useInViewAnimation } from "@/hooks/useInViewAnimation";

const FiftyFiftySection = () => {
  const { ref, isVisible } = useInViewAnimation();

  return (
    <section
      ref={ref as React.RefObject<HTMLElement>}
      className={`w-full mb-24 px-6 transition-all duration-700 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"}`}
    >
      <div className="grid grid-cols-2 md:grid-cols-2 gap-4 md:gap-6">
        <div>
          <Link to="/danh-muc/bong-tai" className="block group">
            <div className="w-full aspect-[4/5] md:aspect-square mb-3 overflow-hidden relative">
              <img
                src={earringsCollection}
                alt="Bộ sưu tập bông tai"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
              />
            </div>
          </Link>
          <div>
            <h3 className="text-lg md:text-xl font-normal text-foreground mb-1">
              Bô Sưu Tập Bông Tai
            </h3>
            <p className="text-sm font-light text-muted-foreground mb-2">
              Những tác phẩm lấy cảm hứng từ thiên nhiên với chi tiết điêu khắc mềm mại
            </p>
            <Link
              to="/danh-muc/bong-tai"
              className="inline-flex items-center gap-1 text-sm font-light text-foreground hover:text-foreground/70 transition-colors duration-200"
            >
              <span>Khám Phá</span>
              <ArrowRight size={12} />
            </Link>
          </div>
        </div>

        <div>
          <Link to="/danh-muc/vong-tay" className="block group">
            <div className="w-full aspect-[4/5] md:aspect-square mb-3 overflow-hidden relative">
              <img
                src={linkBracelet}
                alt="Vòng tay"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
              />
            </div>
          </Link>
          <div>
            <h3 className="text-lg md:text-xl font-normal text-foreground mb-1">
              Bộ Sưu Tập Vòng Tay
            </h3>
            <p className="text-sm font-light text-muted-foreground mb-2">
              Những thiết kế kết hợp hài hòa giữa hình học và sự tinh tế
            </p>
            <Link
              to="/danh-muc/vong-tay"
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

export default FiftyFiftySection;
