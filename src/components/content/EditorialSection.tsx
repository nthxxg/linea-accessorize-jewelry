import editorialImage from "@/assets/jewelry-workshop.jpg";
import ArrowRight from "lucide-react/dist/esm/icons/arrow-right";
import { Link } from "react-router-dom";
import { useInViewAnimation } from "@/hooks/useInViewAnimation";

const EditorialSection = () => {
  const { ref, isVisible } = useInViewAnimation();

  return (
    <section
      ref={ref as React.RefObject<HTMLElement>}
      className={`w-full bg-secondary py-20 md:py-28 transition-all duration-700 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"}`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-0 items-center max-w-7xl mx-auto">
        <div className="lg:col-span-3">
          <div className="w-full aspect-[4/3] lg:aspect-[3/2] overflow-hidden">
            <img
              src={editorialImage}
              alt="Linea workshop with artisans crafting jewelry"
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
        </div>

        <div className="lg:col-span-2 p-8 md:p-12 lg:p-16">
          <span className="text-xs uppercase tracking-widest text-muted-foreground">
            Câu Chuyện Của Chúng Tôi
          </span>
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-light text-foreground leading-tight mt-4">
            Trang sức phác họa
          </h2>
          <p className="text-sm md:text-base font-light text-muted-foreground leading-relaxed mt-4">
            Linea ra đời từ sự giao thoa của hai tâm hồn nhìn thấy vẻ đẹp không chỉ trong trang sức
            mà còn trong cấu trúc. Với nền tảng trải dài từ kiến trúc đến mỹ thuật, các nhà sáng lập
            tin rằng trang sức có thể vượt xa sự trang trí — nó có thể là sự mở rộng của không gian,
            ánh sáng và đường nét.
          </p>
          <Link
            to="/gioi-thieu/cau-chuyen"
            className="inline-flex items-center gap-1 text-sm font-light text-foreground hover:text-foreground/70 transition-colors duration-200 mt-6"
          >
            <span>Đọc toàn bộ câu chuyện</span>
            <ArrowRight size={12} />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default EditorialSection;
