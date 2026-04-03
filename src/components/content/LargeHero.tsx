import heroImage from "@/assets/hero-image.png";
import { Link } from "react-router-dom";
import ArrowRight from "lucide-react/dist/esm/icons/arrow-right";

const LargeHero = () => {
  return (
    <section className="w-full mb-24">
      <div className="relative w-full h-[80vh] overflow-hidden">
        <img
          src={heroImage}
          alt="Bộ sưu tập trang sức hiện đại"
          className="w-full h-full object-cover"
          fetchpriority="high"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent" />
        <div className="absolute bottom-12 left-6 md:bottom-16 md:left-12 max-w-lg">
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-light text-white mb-3 leading-tight">
            Di Sản Hiện Đại
          </h2>
          <p className="text-base md:text-lg font-light text-white/90 mb-6">
            Trang sức đương đại được chế tác với sự thanh lịch vượt thời gian
          </p>
          <Link
            to="/danh-muc/cua-hang"
            className="inline-flex items-center gap-2 px-6 py-3 border border-white text-white text-sm font-light hover:bg-white hover:text-black transition-all duration-300"
          >
            <span>Khám Phá Bộ Sưu Tập</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default LargeHero;
