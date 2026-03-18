/* eslint-disable react/no-unescaped-entities */
import Header from '@/components/header/Header';
import Footer from '@/components/footer/Footer';
import AboutSidebar from '@/components/about/AboutSidebar';
import PageHeader from '@/components/about/PageHeader';
import {
  ShoppingBag, Search, Heart, CreditCard, Gift,
  Wallet, Banknote, Smartphone, Truck, RotateCcw, Sparkles
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger
} from '@/components/ui/accordion';

const STEPS = [
  {
    number: 1,
    icon: Search,
    title: 'Duyệt & Khám phá',
    description: 'Khám phá bộ sưu tập theo danh mục, chất liệu hoặc phong cách.',
  },
  {
    number: 2,
    icon: Heart,
    title: 'Chọn & Tùy chỉnh',
    description: 'Chọn kích cỡ, thêm vào giỏ hàng hoặc lưu vào danh sách yêu thích.',
  },
  {
    number: 3,
    icon: CreditCard,
    title: 'Thanh toán an toàn',
    description: 'Hoàn tất đơn hàng với các tùy chọn thanh toán bảo mật.',
  },
  {
    number: 4,
    icon: Gift,
    title: 'Tận hưởng & Chia sẻ',
    description: 'Nhận trang sức được đóng gói đẹp mắt và sẵn sàng để đeo.',
  },
];

const PAYMENT_OPTIONS = [
  {
    icon: Banknote,
    title: 'Thanh toán khi nhận hàng (COD)',
    description: 'Thanh toán khi đơn hàng đến tay bạn. Có sẵn trên toàn quốc.',
  },
  {
    icon: Smartphone,
    title: 'VNPay',
    description: 'Thanh toán qua ví điện tử VNPay hoặc tài khoản ngân hàng liên kết. Xác nhận tức thì.',
  },
  {
    icon: CreditCard,
    title: 'Thẻ tín dụng / Thẻ ghi nợ',
    description: 'Chấp nhận Visa, Mastercard. Bảo mật bởi Stripe.',
  },
];

const SHIPPING_ROWS = [
  { method: 'Tiêu chuẩn', time: '3–5 ngày làm việc', cost: '₫30.000', freeOver: 'Đơn trên ₫500.000' },
  { method: 'Nhanh', time: '1–2 ngày làm việc', cost: '₫60.000', freeOver: 'Đơn trên ₫1.000.000' },
  { method: 'Trong ngày (chỉ TPHCM)', time: 'Trong ngày', cost: '₫100.000', freeOver: '—' },
];

const RETURN_POLICIES = [
  'Đổi trả trong vòng 30 ngày cho sản phẩm chưa sử dụng với bao bì gốc',
  'Miễn phí đổi trả qua nhãn vận chuyển trả trước',
  'Có thể đổi size khác cho cùng sản phẩm',
  'Hoàn tiền xử lý trong 5–7 ngày làm việc về phương thức thanh toán ban đầu',
  'Sản phẩm tùy chỉnh / khắc chữ không được đổi trả',
];

const CARE_TIPS = [
  {
    value: 'storing',
    trigger: 'Bảo quản trang sức',
    content:
      'Giữ từng món trang sức trong túi vải mềm riêng hoặc hộp quà Linea gốc. Bảo quản tránh ánh nắng trực tiếp và độ ẩm để ngăn xỉn màu. Tránh chồng trang sức lên nhau vì có thể gây trầy xước.',
  },
  {
    value: 'cleaning-gold',
    trigger: 'Vệ sinh trang sức vàng',
    content:
      'Dùng nước ấm với xà phòng nhẹ và bàn chải lông mềm để nhẹ nhàng vệ sinh các món trang sức vàng. Rửa sạch kỹ và lau khô bằng vải không xơ. Tránh hóa chất mạnh, thuốc tẩy hoặc vật liệu mài mòn.',
  },
  {
    value: 'caring-silver',
    trigger: 'Chăm sóc trang sức bạc',
    content:
      'Đánh bóng thường xuyên bằng vải chuyên dụng cho bạc để duy trì độ sáng bóng và ngăn xỉn màu. Bảo quản trong túi chống xỉn khi không sử dụng. Tránh tiếp xúc với nước hoa, keo xịt tóc và sản phẩm tẩy rửa gia dụng.',
  },
  {
    value: 'avoiding-damage',
    trigger: 'Tránh hư hại',
    content:
      'Tháo trang sức trước khi bơi, tắm hoặc tập thể dục. Clo và nước muối có thể làm hỏng kim loại và ổ đá quý. Đeo trang sức sau cùng, sau khi đã xịt nước hoa, thoa kem dưỡng hoặc xịt tóc.',
  },
  {
    value: 'professional-care',
    trigger: 'Khi nào cần chăm sóc chuyên nghiệp',
    content:
      'Nếu viên đá bị lỏng, khóa bị hỏng hoặc sản phẩm bị xỉn nghiêm trọng mà đánh bóng tại nhà không khắc phục được, hãy mang đến thợ kim hoàn chuyên nghiệp. Nên vệ sinh và kiểm tra hàng năm cho các món trang sức quý.',
  },
];

const SectionHeading = ({
  icon: Icon,
  title,
}: {
  icon: React.ElementType;
  title: string;
}) => (
  <div className="flex items-center gap-3 mb-8">
    <Icon className="h-6 w-6 text-[hsl(var(--brand))]" strokeWidth={1.5} />
    <h2 className="font-serif text-2xl md:text-3xl font-light text-foreground">{title}</h2>
  </div>
);

const ShoppingGuide = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="flex max-w-7xl mx-auto">
        {/* Sidebar */}
        <div className="hidden lg:block shrink-0">
          <AboutSidebar />
        </div>

        {/* Main content */}
        <main className="flex-1 px-6 lg:px-10 py-12 space-y-16">
          <PageHeader
            title="Hướng dẫn mua sắm"
            subtitle="Tất cả những gì bạn cần biết để mua sắm tự tin."
          />

          {/* ── Section 1: How to Shop ── */}
          <section>
            <SectionHeading icon={ShoppingBag} title="Cách mua sắm" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {STEPS.map((step) => {
                const Icon = step.icon;
                return (
                  <Card key={step.number} className="rounded-2xl shadow-sm border border-border">
                    <CardContent className="p-6 flex flex-col gap-4">
                      {/* Gold circle with step number */}
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-[hsl(var(--brand))] flex items-center justify-center shrink-0">
                          <span className="text-white font-bold text-lg leading-none">{step.number}</span>
                        </div>
                        <Icon className="h-6 w-6 text-[hsl(var(--brand))]" strokeWidth={1.5} />
                      </div>
                      <div>
                        <p className="font-semibold text-foreground mb-1">{step.title}</p>
                        <p className="text-sm text-muted-foreground leading-relaxed">{step.description}</p>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>

          {/* ── Section 2: Payment Options ── */}
          <section>
            <SectionHeading icon={Wallet} title="Phương thức thanh toán" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {PAYMENT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                return (
                  <Card key={opt.title} className="rounded-2xl shadow-sm border border-border">
                    <CardContent className="p-6 flex flex-col gap-3">
                      <Icon className="h-8 w-8 text-[hsl(var(--brand))]" strokeWidth={1.5} />
                      <p className="font-semibold text-foreground">{opt.title}</p>
                      <p className="text-sm text-muted-foreground leading-relaxed flex-1">{opt.description}</p>
                      <Badge
                        variant="outline"
                        className="w-fit text-xs border-green-500 text-green-600"
                      >
                        Có sẵn
                      </Badge>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>

          {/* ── Section 3: Shipping Information ── */}
          <section>
            <SectionHeading icon={Truck} title="Thông tin vận chuyển" />
            <Card className="rounded-xl border border-border overflow-hidden shadow-sm">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="font-semibold text-foreground">Phương thức</TableHead>
                    <TableHead className="font-semibold text-foreground">Thời gian giao</TableHead>
                    <TableHead className="font-semibold text-foreground">Chi phí</TableHead>
                    <TableHead className="font-semibold text-foreground">Miễn phí vận chuyển</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {SHIPPING_ROWS.map((row) => (
                    <TableRow key={row.method}>
                      <TableCell className="font-medium">{row.method}</TableCell>
                      <TableCell className="text-muted-foreground">{row.time}</TableCell>
                      <TableCell className="text-muted-foreground">{row.cost}</TableCell>
                      <TableCell className="text-muted-foreground">{row.freeOver}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
            <p className="mt-3 text-sm text-muted-foreground italic">
              Tất cả đơn hàng được đóng gói cẩn thận trong hộp quà đặc trưng của chúng tôi.
            </p>
          </section>

          {/* ── Section 4: Returns & Exchanges ── */}
          <section>
            <SectionHeading icon={RotateCcw} title="Đổi trả & Hoàn tiền" />
            <Card className="rounded-2xl shadow-sm border border-border bg-[#FDF8F0]">
              <CardContent className="p-6 md:p-8">
                <ul className="space-y-3">
                  {RETURN_POLICIES.map((policy) => (
                    <li key={policy} className="flex items-start gap-3 text-sm text-foreground leading-relaxed">
                      <span className="mt-0.5 text-[hsl(var(--brand))] font-bold text-base leading-none shrink-0">•</span>
                      <span>{policy}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </section>

          {/* ── Section 5: Jewelry Care Tips ── */}
          <section>
            <SectionHeading icon={Sparkles} title="Mẹo chăm sóc trang sức" />
            <Accordion type="multiple" className="space-y-2">
              {CARE_TIPS.map((tip) => (
                <AccordionItem
                  key={tip.value}
                  value={tip.value}
                  className="rounded-xl border border-border px-5 data-[state=open]:border-l-4 data-[state=open]:border-l-[hsl(var(--brand))] transition-all"
                >
                  <AccordionTrigger className="font-medium text-foreground hover:no-underline py-4">
                    {tip.trigger}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground leading-relaxed pb-5">
                    {tip.content}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        </main>
      </div>
      <Footer />
    </div>
  );
};

export default ShoppingGuide;
