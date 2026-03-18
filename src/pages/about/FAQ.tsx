import { useState, useMemo } from "react";
import { Search, X, Truck, Gem, CreditCard, User } from "lucide-react";
import Header from "@/components/header/Header";
import Footer from "@/components/footer/Footer";
import AboutSidebar from "@/components/about/AboutSidebar";
import { Input } from "@/components/ui/input";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";

// ── FAQ Data ──────────────────────────────────────────────────────────────────

type CategoryId = "orders" | "products" | "payments" | "account";

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

interface FaqCategory {
  id: CategoryId;
  label: string;
  icon: React.ElementType;
  items: FaqItem[];
}

const FAQ_CATEGORIES: FaqCategory[] = [
  {
    id: "orders",
    label: "Đơn hàng & Vận chuyển",
    icon: Truck,
    items: [
      {
        id: "orders-1",
        question: "Thời gian giao hàng mất bao lâu?",
        answer:
          "Giao hàng tiêu chuẩn mất 3–5 ngày làm việc trong phạm vi Việt Nam. Giao hàng nhanh (1–2 ngày làm việc) có sẵn với phụ phí. Thời gian giao hàng có thể thay đổi trong mùa cao điểm hoặc ngày lễ.",
      },
      {
        id: "orders-2",
        question: "Tôi có thể theo dõi đơn hàng không?",
        answer:
          "Có, khi đơn hàng được giao đi, bạn sẽ nhận được email với mã theo dõi và liên kết để theo dõi kiện hàng theo thời gian thực. Bạn cũng có thể xem trạng thái đơn hàng từ mục Đơn hàng trong tài khoản của mình.",
      },
      {
        id: "orders-3",
        question: "Bạn có giao hàng quốc tế không?",
        answer:
          "Hiện tại chúng tôi chỉ giao hàng trong phạm vi Việt Nam. Chúng tôi đang mở rộng các tùy chọn giao hàng quốc tế — hãy đăng ký nhận bản tin để cập nhật thông tin mới nhất.",
      },
      {
        id: "orders-4",
        question: "Nếu đơn hàng bị chậm trễ thì sao?",
        answer:
          "Nếu đơn hàng chưa đến trong thời gian dự kiến, vui lòng liên hệ đội ngũ chăm sóc khách hàng qua email hoặc chat trực tuyến. Chúng tôi sẽ xử lý ngay và cập nhật cho bạn trong suốt quá trình.",
      },
    ],
  },
  {
    id: "products",
    label: "Sản phẩm & Chất liệu",
    icon: Gem,
    items: [
      {
        id: "products-1",
        question: "Bạn sử dụng chất liệu gì?",
        answer:
          "Chúng tôi sử dụng vàng 18K, bạc 925 và mạ vàng hồng trong các bộ sưu tập. Tất cả đá quý đều có nguồn gốc đạo đức và được chứng nhận. Sản phẩm không chứa niken và an toàn cho da nhạy cảm.",
      },
      {
        id: "products-2",
        question: "Làm sao để biết size nhẫn của tôi?",
        answer:
          "Truy cập trang Hướng dẫn chọn size để xem hướng dẫn chi tiết cách đo size nhẫn tại nhà, hoặc sử dụng công cụ đo nhẫn có thể in. Bạn cũng có thể đến cửa hàng để được đo chuyên nghiệp.",
      },
      {
        id: "products-3",
        question: "Sản phẩm có chống dị ứng không?",
        answer:
          "Hầu hết sản phẩm được chế tác từ chất liệu chống dị ứng bao gồm bạc 925 và vàng 18K. Chúng tôi khuyên bạn nên tránh các sản phẩm có hợp kim đồng thau nếu bạn có da nhạy cảm. Mô tả sản phẩm ghi rõ chất liệu được sử dụng.",
      },
      {
        id: "products-4",
        question: "Bạn có dịch vụ tùy chỉnh hoặc khắc chữ không?",
        answer:
          "Chúng tôi cung cấp dịch vụ khắc chữ trên một số sản phẩm như vòng tay, mặt dây chuyền và nhẫn. Bạn có thể thêm lời nhắn cá nhân tối đa 20 ký tự khi thanh toán. Đặt hàng thiết kế riêng cũng có sẵn — vui lòng liên hệ để biết chi tiết.",
      },
    ],
  },
  {
    id: "payments",
    label: "Thanh toán",
    icon: CreditCard,
    items: [
      {
        id: "payments-1",
        question: "Bạn chấp nhận phương thức thanh toán nào?",
        answer:
          "Chúng tôi chấp nhận Thanh toán khi nhận hàng (COD), VNPay, chuyển khoản ngân hàng và tất cả thẻ tín dụng, thẻ ghi nợ phổ biến (Visa, Mastercard). Tất cả giao dịch trực tuyến được bảo mật bằng mã hóa SSL.",
      },
      {
        id: "payments-2",
        question: "Thông tin thanh toán của tôi có an toàn không?",
        answer:
          "Hoàn toàn an toàn. Tất cả giao dịch được mã hóa bằng công nghệ SSL tiêu chuẩn ngành. Chúng tôi không bao giờ lưu trữ đầy đủ thông tin thẻ trên máy chủ. Xử lý thanh toán tuân thủ PCI DSS.",
      },
      {
        id: "payments-3",
        question: "Tôi có thể trả góp không?",
        answer:
          "Hiện tại chúng tôi chưa hỗ trợ trả góp. Tuy nhiên, chúng tôi dự kiến ra mắt tùy chọn mua trước trả sau trong tương lai gần. Đăng ký nhận bản tin để được thông báo khi tính năng này ra mắt.",
      },
      {
        id: "payments-4",
        question: "Hoàn tiền được xử lý như thế nào?",
        answer:
          "Hoàn tiền được xử lý trong vòng 5–7 ngày làm việc sau khi chúng tôi nhận và kiểm tra sản phẩm trả lại. Tiền sẽ được hoàn về phương thức thanh toán ban đầu. Đối với đơn hàng COD, hoàn tiền qua chuyển khoản ngân hàng.",
      },
    ],
  },
  {
    id: "account",
    label: "Tài khoản & Đổi trả",
    icon: User,
    items: [
      {
        id: "account-1",
        question: "Làm sao để tạo tài khoản?",
        answer:
          "Nhấn 'Đăng ký' trên thanh điều hướng và điền tên, địa chỉ email và mật khẩu. Bạn cũng có thể đăng ký nhanh bằng tài khoản Google. Email xác minh sẽ được gửi để xác nhận địa chỉ của bạn.",
      },
      {
        id: "account-2",
        question: "Chính sách đổi trả của bạn là gì?",
        answer:
          "Chúng tôi chấp nhận đổi trả trong vòng 30 ngày kể từ ngày giao hàng cho các sản phẩm còn nguyên trạng, chưa sử dụng với đầy đủ bao bì gốc. Sản phẩm khắc chữ riêng không được đổi trả. Vui lòng gửi yêu cầu đổi trả từ trang Chi tiết đơn hàng.",
      },
      {
        id: "account-3",
        question: "Làm sao để đặt lại mật khẩu?",
        answer:
          "Nhấn 'Quên mật khẩu' trên trang Đăng nhập và nhập địa chỉ email đã đăng ký. Bạn sẽ nhận được liên kết đặt lại mật khẩu trong vài phút. Nếu không thấy, hãy kiểm tra thư mục spam.",
      },
      {
        id: "account-4",
        question: "Tôi có thể xóa tài khoản không?",
        answer:
          "Để xóa tài khoản và tất cả dữ liệu liên quan, vui lòng liên hệ đội ngũ chăm sóc khách hàng. Chúng tôi sẽ xử lý yêu cầu xóa trong vòng 7 ngày làm việc theo quy định bảo mật dữ liệu.",
      },
      {
        id: "account-5",
        question: "Làm sao để cập nhật địa chỉ giao hàng?",
        answer:
          "Vào Tài khoản → Địa chỉ của tôi để thêm, chỉnh sửa hoặc xóa địa chỉ giao hàng. Bạn cũng có thể đặt địa chỉ mặc định để thanh toán nhanh hơn. Thay đổi địa chỉ không ảnh hưởng đến đơn hàng đã đặt.",
      },
    ],
  },
];

const ALL_TAB = { id: "all", label: "Tất cả" };
const TABS = [ALL_TAB, ...FAQ_CATEGORIES.map((c) => ({ id: c.id, label: c.label }))];

// ── Component ─────────────────────────────────────────────────────────────────

export default function FAQ() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<"all" | CategoryId>("all");

  const filtered = useMemo(() => {
    return FAQ_CATEGORIES.filter(
      (cat) => activeCategory === "all" || cat.id === activeCategory,
    )
      .map((cat) => ({
        ...cat,
        items: cat.items.filter(
          (item) =>
            !searchQuery ||
            item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
            item.answer.toLowerCase().includes(searchQuery.toLowerCase()),
        ),
      }))
      .filter((cat) => cat.items.length > 0);
  }, [searchQuery, activeCategory]);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="flex max-w-7xl mx-auto">
        {/* Sidebar */}
        <div className="hidden lg:block shrink-0">
          <AboutSidebar />
        </div>

        {/* Main content */}
        <main className="flex-1 px-6 lg:px-10 py-12 min-w-0">
          {/* Page header */}
          <div className="mb-8">
            <h1 className="font-serif text-3xl text-foreground mb-2">
              Câu hỏi thường gặp
            </h1>
            <p className="text-muted-foreground text-sm">
              Tìm câu trả lời cho các câu hỏi phổ biến về sản phẩm và dịch vụ của chúng tôi
            </p>
          </div>

          {/* Search bar */}
          <div className="relative mb-4">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
            />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm câu hỏi..."
              className="pl-9 pr-9 rounded-xl h-11 focus-visible:ring-[hsl(var(--brand))]"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Category tabs */}
          <div className="flex gap-0.5 flex-wrap mb-8 border-b border-border">
            {TABS.map((tab) => {
              const isActive = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveCategory(tab.id as "all" | CategoryId)}
                  className={cn(
                    "px-4 py-2.5 text-sm transition-colors border-b-2 -mb-px whitespace-nowrap font-sans",
                    isActive
                      ? "border-[hsl(var(--brand))] text-[hsl(var(--brand))] font-medium"
                      : "border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Accordion sections */}
          {filtered.length > 0 ? (
            filtered.map((cat) => {
              const Icon = cat.icon;
              return (
                <div key={cat.id} className="mb-10">
                  <div className="flex items-center gap-2.5 mb-5">
                    <Icon size={18} className="text-[hsl(var(--brand))] shrink-0" />
                    <h3 className="font-serif text-xl text-foreground">{cat.label}</h3>
                  </div>
                  <Accordion type="multiple" className="space-y-1">
                    {cat.items.map((item) => (
                      <AccordionItem
                        key={item.id}
                        value={item.id}
                        className="border rounded-xl px-4 data-[state=open]:border-l-4 data-[state=open]:border-l-[hsl(var(--brand))] data-[state=open]:pl-3 transition-all bg-card"
                      >
                        <AccordionTrigger className="text-left font-medium text-sm hover:no-underline py-4">
                          {item.question}
                        </AccordionTrigger>
                        <AccordionContent className="text-muted-foreground text-sm leading-relaxed pb-4">
                          {item.answer}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </div>
              );
            })
          ) : (
            <div className="text-center py-16">
              <p className="text-foreground font-medium">
                Không tìm thấy câu hỏi phù hợp với &ldquo;{searchQuery}&rdquo;
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Thử từ khóa khác hoặc duyệt các danh mục phía trên
              </p>
            </div>
          )}
        </main>
      </div>

      <Footer />
    </div>
  );
}
