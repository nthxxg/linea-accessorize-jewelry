import Header from "../../components/header/Header";
import Footer from "../../components/footer/Footer";
import PageHeader from "../../components/about/PageHeader";
import ContentSection from "../../components/about/ContentSection";
import StoreMap from "../../components/about/StoreMap";
import { Button } from "../../components/ui/button";
import AboutSidebar from "../../components/about/AboutSidebar";

const StoreLocator = () => {
  const stores = [
    {
      name: "LINEA Madison Avenue",
      address: "789 Madison Avenue, New York, NY 10065",
      phone: "+1 (212) 555-0123",
      hours: "Thứ 2-7: 10:00-20:00, CN: 12:00-18:00",
      services: ["Mua sắm cá nhân", "Thiết kế riêng", "Sửa chữa", "Thẩm định"]
    },
    {
      name: "LINEA Beverly Hills",
      address: "456 Rodeo Drive, Beverly Hills, CA 90210",
      phone: "+1 (310) 555-0456",
      hours: "Thứ 2-7: 10:00-20:00, CN: 12:00-18:00",
      services: ["Mua sắm cá nhân", "Thiết kế riêng", "Phòng VIP", "Sửa chữa"]
    },
    {
      name: "LINEA SoHo",
      address: "123 Spring Street, New York, NY 10012",
      phone: "+1 (212) 555-0789",
      hours: "Thứ 2-7: 11:00-20:00, CN: 12:00-19:00",
      services: ["Xem & Mua", "Sửa chữa", "Gói quà"]
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="flex">
        <div className="hidden lg:block">
          <AboutSidebar />
        </div>

        <main className="w-full lg:w-[70vw] lg:ml-auto px-6">
        <PageHeader
          title="Tìm cửa hàng"
          subtitle="Ghé thăm chúng tôi để trải nghiệm trang sức cá nhân hóa"
        />

        <ContentSection title="Bản đồ cửa hàng">
          <StoreMap />
        </ContentSection>

        <ContentSection title="Địa điểm của chúng tôi">
          <div className="grid gap-8">
            {stores.map((store, index) => (
              <div key={index} className="bg-background rounded-lg p-8 border border-border">
                <div className="grid md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <h3 className="text-xl font-light text-foreground">{store.name}</h3>
                    <div className="space-y-2 text-muted-foreground">
                      <p>{store.address}</p>
                      <p>{store.phone}</p>
                      <p>{store.hours}</p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 pt-4">
                      <Button variant="outline" className="rounded-none">
                        Chỉ đường
                      </Button>
                      <Button className="rounded-none">
                        Đặt lịch hẹn
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="text-lg font-light text-foreground">Dịch vụ sẵn có</h4>
                    <ul className="grid grid-cols-2 gap-2">
                      {store.services.map((service, serviceIndex) => (
                        <li key={serviceIndex} className="text-sm text-muted-foreground flex items-center">
                          <span className="w-2 h-2 bg-primary rounded-full mr-3 flex-shrink-0"></span>
                          {service}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ContentSection>

        <ContentSection title="Lịch hẹn riêng">
          <div className="space-y-6">
            <p className="text-lg text-muted-foreground leading-relaxed">
              Trải nghiệm dịch vụ cá nhân hóa với lịch hẹn riêng. Đội ngũ tư vấn trang sức của chúng tôi sẽ hướng dẫn bạn qua các bộ sưu tập, hỗ trợ thiết kế riêng và cung cấp lời khuyên chuyên môn trong không gian thoải mái, riêng tư.
            </p>

            <div className="grid md:grid-cols-3 gap-8 mt-12">
              <div className="space-y-3">
                <h4 className="text-lg font-light text-foreground">Mua sắm cá nhân</h4>
                <p className="text-muted-foreground text-sm">
                  Tư vấn 1-1 để tìm sản phẩm hoàn hảo cho mọi dịp
                </p>
              </div>
              <div className="space-y-3">
                <h4 className="text-lg font-light text-foreground">Thiết kế riêng</h4>
                <p className="text-muted-foreground text-sm">
                  Làm việc với đội ngũ thiết kế để tạo ra sản phẩm độc nhất dành riêng cho bạn
                </p>
              </div>
              <div className="space-y-3">
                <h4 className="text-lg font-light text-foreground">Dịch vụ chuyên nghiệp</h4>
                <p className="text-muted-foreground text-sm">
                  Thẩm định chuyên nghiệp, sửa chữa và dịch vụ bảo trì
                </p>
              </div>
            </div>

            <div className="pt-8">
              <Button size="lg" className="rounded-none">
                Đặt lịch hẹn
              </Button>
            </div>
          </div>
        </ContentSection>

        <ContentSection title="Tư vấn trực tuyến">
          <div className="bg-muted/10 rounded-lg p-8">
            <h3 className="text-xl font-light text-foreground mb-4">Không thể đến trực tiếp?</h3>
            <p className="text-muted-foreground mb-6">
              Đặt lịch tư vấn trực tuyến với chuyên gia trang sức của chúng tôi. Chúng tôi sẽ giới thiệu sản phẩm qua video call,
              trả lời câu hỏi của bạn và giúp bạn lựa chọn hoàn hảo ngay tại nhà.
            </p>
            <Button variant="outline" className="rounded-none">
              Đặt lịch tư vấn trực tuyến
            </Button>
          </div>
        </ContentSection>
        </main>
      </div>

      <Footer />
    </div>
  );
};

export default StoreLocator;
