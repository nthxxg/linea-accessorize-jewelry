import Header from "../../components/header/Header";
import Footer from "../../components/footer/Footer";
import PageHeader from "../../components/about/PageHeader";
import ContentSection from "../../components/about/ContentSection";
import AboutSidebar from "../../components/about/AboutSidebar";

const Sustainability = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="flex">
        <div className="hidden lg:block">
          <AboutSidebar />
        </div>

        <main className="w-full lg:w-[70vw] lg:ml-auto px-6">
        <PageHeader
          title="Phát triển bền vững"
          subtitle="Tạo ra trang sức đẹp đồng thời bảo vệ hành tinh cho các thế hệ tương lai"
        />

        <ContentSection title="Cam kết về môi trường">
          <div className="grid md:grid-cols-2 gap-12 mb-16">
            <div className="space-y-6">
              <h3 className="text-xl font-light text-foreground">Nguồn cung ứng có đạo đức</h3>
              <p className="text-muted-foreground leading-relaxed">
                Chúng tôi chỉ hợp tác với những nhà cung cấp chia sẻ cam kết về đạo đức kinh doanh. Mỗi viên đá quý và kim loại quý trong bộ sưu tập đều được khai thác có trách nhiệm, với sự minh bạch hoàn toàn trong chuỗi cung ứng.
              </p>
            </div>
            <div className="space-y-6">
              <h3 className="text-xl font-light text-foreground">Vật liệu tái chế</h3>
              <p className="text-muted-foreground leading-relaxed">
                Hơn 80% kim loại quý của chúng tôi đến từ nguồn tái chế, giảm thiểu tác động môi trường từ khai thác mỏ trong khi vẫn duy trì tiêu chuẩn chất lượng cao nhất cho trang sức.
              </p>
            </div>
          </div>

          <div className="bg-muted/10 rounded-lg p-8">
            <h3 className="text-2xl font-light text-foreground mb-6">Mục tiêu tác động</h3>
            <div className="grid md:grid-cols-3 gap-8">
              <div>
                <div className="text-3xl font-light text-primary mb-2">100%</div>
                <p className="text-sm text-muted-foreground">Hoạt động trung hòa carbon vào năm 2025</p>
              </div>
              <div>
                <div className="text-3xl font-light text-primary mb-2">90%</div>
                <p className="text-sm text-muted-foreground">Vật liệu đóng gói tái chế</p>
              </div>
              <div>
                <div className="text-3xl font-light text-primary mb-2">Không</div>
                <p className="text-sm text-muted-foreground">Chính sách không rác thải ra bãi chôn lấp</p>
              </div>
            </div>
          </div>
        </ContentSection>

        <ContentSection title="Kinh tế tuần hoàn">
          <div className="space-y-8">
            <p className="text-lg text-muted-foreground leading-relaxed">
              Chúng tôi tin vào sức mạnh của thiết kế tuần hoàn - tạo ra trang sức có thể được nâng niu, sửa chữa và cuối cùng tái chế thành những sản phẩm mới.
            </p>

            <div className="grid md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <h3 className="text-lg font-light text-foreground">Chăm sóc trọn đời</h3>
                <p className="text-muted-foreground">
                  Mỗi sản phẩm đi kèm cam kết chăm sóc trọn đời, bao gồm vệ sinh chuyên nghiệp, sửa chữa và dịch vụ thay đổi kích cỡ.
                </p>
              </div>
              <div className="space-y-4">
                <h3 className="text-lg font-light text-foreground">Chương trình thu hồi</h3>
                <p className="text-muted-foreground">
                  Khi bạn muốn đổi mới, chúng tôi sẽ thu hồi trang sức LINEA của bạn để tái chế thành những sản phẩm mới trong tương lai.
                </p>
              </div>
            </div>
          </div>
        </ContentSection>

        <ContentSection title="Chứng nhận & Đối tác">
          <div className="space-y-8">
            <p className="text-muted-foreground leading-relaxed">
              Cam kết bền vững của chúng tôi được xác nhận thông qua quan hệ đối tác với các tổ chức hàng đầu và các chứng nhận giữ chúng tôi tuân thủ những tiêu chuẩn cao nhất.
            </p>

            <div className="grid md:grid-cols-4 gap-8 items-center">
              <div className="h-16 w-32 bg-muted/10 rounded-lg flex items-center justify-center">
                <span className="text-xs text-muted-foreground">RJC Certified</span>
              </div>
              <div className="h-16 w-32 bg-muted/10 rounded-lg flex items-center justify-center">
                <span className="text-xs text-muted-foreground">B Corp</span>
              </div>
              <div className="h-16 w-32 bg-muted/10 rounded-lg flex items-center justify-center">
                <span className="text-xs text-muted-foreground">SCS Certified</span>
              </div>
              <div className="h-16 w-32 bg-muted/10 rounded-lg flex items-center justify-center">
                <span className="text-xs text-muted-foreground">Fair Trade</span>
              </div>
            </div>
          </div>
        </ContentSection>
        </main>
      </div>

      <Footer />
    </div>
  );
};

export default Sustainability;
