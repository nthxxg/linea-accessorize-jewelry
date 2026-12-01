import shadowline from "@/assets/shadowline.jpg";
import ringsCollection from "@/assets/rings-collection.png";
import pantheon from "@/assets/pantheon.jpg";
import ArrowRight from "lucide-react/dist/esm/icons/arrow-right";
import { Link } from "react-router-dom";
import { useInViewAnimation } from "@/hooks/useInViewAnimation";

const CollectionShowcase = () => {
  const { ref, isVisible } = useInViewAnimation();

  return (
    <section className="w-full mb-24">
      {/* Full-width cinematic hero */}
      <div className="relative w-full h-[40vh] md:h-[50vh] overflow-hidden">
        <img
          src={shadowline}
          alt="Bộ sưu tập trang sức Linea"
          className="w-full h-full object-cover"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
        <div className="absolute bottom-8 left-6 md:bottom-12 md:left-12 max-w-md">
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-light text-white mb-2 leading-tight">
            Bộ Sưu Tập Mới
          </h2>
          <p className="text-sm md:text-base font-light text-white/85 mb-4">
            Khám phá những thiết kế mới nhất lấy cảm hứng từ kiến trúc và ánh sáng
          </p>
          <Link
            to="/danh-muc/cua-hang"
            className="inline-flex items-center gap-2 px-6 py-3 border border-white text-white text-sm font-light hover:bg-white hover:text-black transition-all duration-300"
          >
            <span>Khám Phá Ngay</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      {/* Two-column collection grid */}
      <div
        ref={ref as React.RefObject<HTMLDivElement>}
        className={`grid grid-cols-1 md:grid-cols-2 gap-6 mt-8 px-6 transition-all duration-700 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"}`}
      >
        <div>
          <Link to="/danh-muc/nhan" className="block group">
            <div className="w-full aspect-[4/3] overflow-hidden">
              <img
                src={ringsCollection}
                alt="Bộ sưu tập nhẫn"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
              />
            </div>
          </Link>
          <div className="mt-3">
            <h3 className="text-lg md:text-xl font-normal text-foreground mb-1">
              Bộ Sưu Tập Nhẫn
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

        <div>
          <Link to="/danh-muc/day-chuyen" className="block group">
            <div className="w-full aspect-[4/3] overflow-hidden">
              <img
                src={pantheon}
                alt="Bộ sưu tập dây chuyền"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
              />
            </div>
          </Link>
          <div className="mt-3">
            <h3 className="text-lg md:text-xl font-normal text-foreground mb-1">
              Dây Chuyền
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

export default CollectionShowcase;
