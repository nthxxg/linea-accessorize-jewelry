import founders from "@/assets/founders.png";
import ArrowRight from "lucide-react/dist/esm/icons/arrow-right";
import { Link } from "react-router-dom";
import { useInViewAnimation } from "@/hooks/useInViewAnimation";

const EditorialSection = () => {
  const { ref, isVisible } = useInViewAnimation();

  return (
    <section
      ref={ref as React.RefObject<HTMLElement>}
      className={`w-full mb-24 px-6 transition-all duration-700 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"}`}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
        <div className="space-y-4 max-w-[630px]">
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-light text-foreground leading-tight">
            Trang Sức Phác Họa Từ Bóng Tối Và Đường Nét
          </h2>
          <p className="text-sm md:text-base font-light text-muted-foreground leading-relaxed">
            Linea ra đời từ sự giao thoa của hai tâm hồn nhìn thấy vẻ đẹp không chỉ trong trang sức
            mà còn trong cấu trúc. Với nền tảng trải dài từ kiến trúc đến mỹ thuật, các nhà sáng lập
            tin rằng trang sức có thể vượt xa sự trang trí — nó có thể là sự mở rộng của không gian,
            ánh sáng và đường nét.
          </p>
          <Link
            to="/gioi-thieu/cau-chuyen"
            className="inline-flex items-center gap-1 text-sm font-light text-foreground hover:text-foreground/70 transition-colors duration-200"
          >
            <span>Đọc toàn bộ câu chuyện</span>
            <ArrowRight size={12} />
          </Link>
        </div>

        <div className="md:order-last">
          <div className="w-full aspect-square overflow-hidden">
            <img
              src={founders}
              alt="Linea founders - two women in minimalist jewelry"
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default EditorialSection;
