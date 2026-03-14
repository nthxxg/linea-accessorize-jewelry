import Header from "../../components/header/Header";
import Footer from "../../components/footer/Footer";
import PageHeader from "../../components/about/PageHeader";
import ContentSection from "../../components/about/ContentSection";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Textarea } from "../../components/ui/textarea";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../../components/ui/accordion";
import AboutSidebar from "../../components/about/AboutSidebar";

const CustomerCare = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="flex">
        <div className="hidden lg:block">
          <AboutSidebar />
        </div>

        <main className="w-full lg:w-[70vw] lg:ml-auto px-6">
        <PageHeader
          title="Chăm sóc khách hàng"
          subtitle="Chúng tôi luôn sẵn sàng hỗ trợ mọi nhu cầu trang sức của bạn"
        />

        <ContentSection title="Thông tin liên hệ">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="space-y-4">
              <h3 className="text-lg font-light text-foreground">Điện thoại</h3>
              <p className="text-muted-foreground">+1 (555) 123-4567</p>
              <p className="text-sm text-muted-foreground">Thứ 2-6: 9:00-18:00<br />Thứ 7: 10:00-16:00</p>
            </div>
            <div className="space-y-4">
              <h3 className="text-lg font-light text-foreground">Email</h3>
              <p className="text-muted-foreground">care@lineajewelry.com</p>
              <p className="text-sm text-muted-foreground">Phản hồi trong vòng 24 giờ</p>
            </div>
            <div className="space-y-4">
              <h3 className="text-lg font-light text-foreground">Chat trực tuyến</h3>
              <Button variant="outline" className="rounded-none">
                Bắt đầu chat
              </Button>
              <p className="text-sm text-muted-foreground">Hoạt động trong giờ làm việc</p>
            </div>
          </div>
        </ContentSection>

        <ContentSection title="Câu hỏi thường gặp">
          <Accordion type="single" collapsible className="space-y-4">
            <AccordionItem value="shipping" className="border border-border rounded-lg px-6">
              <AccordionTrigger className="text-left hover:no-underline">
                Các tùy chọn và thời gian giao hàng của bạn là gì?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                Chúng tôi cung cấp giao hàng tiêu chuẩn miễn phí (3-5 ngày làm việc) cho đơn hàng trên 500$. Giao hàng nhanh (1-2 ngày làm việc) có phí 25$. Tất cả đơn hàng đều được bảo hiểm đầy đủ và yêu cầu xác nhận chữ ký.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="returns" className="border border-border rounded-lg px-6">
              <AccordionTrigger className="text-left hover:no-underline">
                Chính sách đổi trả của bạn là gì?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                Chúng tôi có chính sách đổi trả trong 30 ngày cho các sản phẩm chưa sử dụng, còn nguyên trạng. Các sản phẩm đặt riêng và khắc chữ không được đổi trả. Đổi trả miễn phí với nhãn gửi trả trả trước.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="warranty" className="border border-border rounded-lg px-6">
              <AccordionTrigger className="text-left hover:no-underline">
                Bạn cung cấp bảo hành gì cho trang sức?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                Tất cả trang sức LINEA đều có bảo hành trọn đời đối với lỗi sản xuất. Bao gồm sửa chữa miễn phí cho hao mòn thông thường, siết chặt đá và vệ sinh chuyên nghiệp.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="sizing" className="border border-border rounded-lg px-6">
              <AccordionTrigger className="text-left hover:no-underline">
                Tôi có thể thay đổi kích cỡ trang sức sau khi mua không?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                Có, chúng tôi cung cấp dịch vụ thay đổi kích cỡ nhẫn miễn phí trong vòng 60 ngày sau khi mua (tối đa 2 size). Thay đổi thêm sẽ có phí dịch vụ. Một số thiết kế không thể thay đổi kích cỡ do cấu trúc đặc biệt.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="care" className="border border-border rounded-lg px-6">
              <AccordionTrigger className="text-left hover:no-underline">
                Tôi nên chăm sóc trang sức LINEA như thế nào?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                Bảo quản riêng từng món trong túi mềm, tránh tiếp xúc với hóa chất và mỹ phẩm, vệ sinh nhẹ nhàng bằng vải mềm. Chúng tôi khuyến nghị vệ sinh chuyên nghiệp mỗi 6-12 tháng.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="authentication" className="border border-border rounded-lg px-6">
              <AccordionTrigger className="text-left hover:no-underline">
                Làm thế nào để xác minh tính xác thực của trang sức?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                Mỗi sản phẩm LINEA đều có giấy chứng nhận xác thực và được đánh dấu. Bạn có thể xác minh tính xác thực trên trang web của chúng tôi bằng mã số sản phẩm duy nhất hoặc liên hệ đội ngũ chăm sóc khách hàng.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </ContentSection>

        <ContentSection title="Biểu mẫu liên hệ">
          <div>
            <form className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-light text-foreground">Họ</label>
                  <Input className="rounded-none" placeholder="Nhập họ của bạn" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-light text-foreground">Tên</label>
                  <Input className="rounded-none" placeholder="Nhập tên của bạn" />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-light text-foreground">Email</label>
                <Input type="email" className="rounded-none" placeholder="Nhập email của bạn" />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-light text-foreground">Mã đơn hàng (Không bắt buộc)</label>
                <Input className="rounded-none" placeholder="Nhập mã đơn hàng nếu có" />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-light text-foreground">Chúng tôi có thể giúp gì cho bạn?</label>
                <Textarea
                  className="rounded-none min-h-[120px]"
                  placeholder="Vui lòng mô tả chi tiết yêu cầu của bạn"
                />
              </div>

              <Button type="submit" className="w-full rounded-none">
                Gửi tin nhắn
              </Button>
            </form>
          </div>
        </ContentSection>
        </main>
      </div>

      <Footer />
    </div>
  );
};

export default CustomerCare;
