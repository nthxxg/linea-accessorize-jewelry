import { useState } from "react";
import { useInViewAnimation } from "@/hooks/useInViewAnimation";

const NewsletterSection = () => {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const { ref, isVisible } = useInViewAnimation();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setSubmitted(true);
      setEmail("");
    }
  };

  return (
    <section
      ref={ref as React.RefObject<HTMLElement>}
      className={`w-full bg-secondary py-16 md:py-24 transition-all duration-700 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"}`}
    >
      <div className="max-w-lg mx-auto px-6 text-center">
        <h2 className="text-2xl md:text-3xl font-light text-foreground">
          Tham Gia Linea
        </h2>
        <p className="text-sm font-light text-muted-foreground mt-3">
          Đăng ký nhận tin để nhận ưu đãi 10% cho đơn hàng đầu tiên
        </p>

        {submitted ? (
          <p className="text-sm font-light text-foreground mt-8">
            Cảm ơn bạn đã đăng ký! Kiểm tra email để nhận mã ưu đãi.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="flex mt-8">
            <label htmlFor="newsletter-email" className="sr-only">
              Địa chỉ email
            </label>
            <input
              id="newsletter-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Địa chỉ email"
              required
              className="flex-1 border border-border bg-background px-4 py-3 text-sm font-light text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
            />
            <button
              type="submit"
              className="bg-foreground text-background px-6 py-3 text-sm font-light hover:bg-foreground/90 transition-colors duration-200"
            >
              Đăng Ký
            </button>
          </form>
        )}

        <p className="text-xs text-muted-foreground mt-4">
          Chúng tôi tôn trọng quyền riêng tư của bạn
        </p>
      </div>
    </section>
  );
};

export default NewsletterSection;
