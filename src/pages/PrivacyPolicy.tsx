import { useEffect } from "react";
import Header from "../components/header/Header";
import Footer from "../components/footer/Footer";

const PrivacyPolicy = () => {
  useEffect(() => {
    document.title = "Chính sách bảo mật - Linea Jewelry";
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="pt-6">
        <div className="max-w-4xl mx-auto px-6 py-12">
          <header className="mb-12 text-center">
            <h1 className="text-4xl font-light text-foreground mb-4">Chính sách bảo mật</h1>
            <p className="text-muted-foreground">Cập nhật lần cuối: 15 tháng 1, 2024</p>
          </header>

          <div className="prose prose-lg max-w-none space-y-8">
            <section>
              <h2 className="text-2xl font-light text-foreground mb-4">Giới thiệu</h2>
              <p className="text-muted-foreground leading-relaxed">
                Tại Linea Jewelry Inc. ("chúng tôi"), chúng tôi tôn trọng quyền riêng tư của bạn và cam kết bảo vệ dữ liệu cá nhân của bạn. Chính sách bảo mật này giải thích cách chúng tôi thu thập, sử dụng, tiết lộ và bảo vệ thông tin của bạn khi bạn truy cập trang web, thực hiện giao dịch mua hàng hoặc tương tác với các dịch vụ của chúng tôi.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-light text-foreground mb-4">Thông tin chúng tôi thu thập</h2>
              <div className="space-y-4">
                <div>
                  <h3 className="text-xl font-light text-foreground mb-2">Thông tin cá nhân</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    Chúng tôi có thể thu thập thông tin cá nhân mà bạn cung cấp trực tiếp cho chúng tôi, bao gồm:
                  </p>
                  <ul className="list-disc list-inside text-muted-foreground mt-2 space-y-1">
                    <li>Họ tên, địa chỉ email và thông tin liên hệ</li>
                    <li>Địa chỉ thanh toán và giao hàng</li>
                    <li>Thông tin thanh toán (được xử lý an toàn qua nhà cung cấp bên thứ ba)</li>
                    <li>Tùy chọn tài khoản và cài đặt liên lạc</li>
                  </ul>
                </div>

                <div>
                  <h3 className="text-xl font-light text-foreground mb-2">Thông tin sử dụng</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    Chúng tôi tự động thu thập một số thông tin về thiết bị và hành vi sử dụng của bạn, bao gồm địa chỉ IP, loại trình duyệt, các trang đã truy cập và dữ liệu tương tác để cải thiện dịch vụ và trải nghiệm người dùng.
                  </p>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-light text-foreground mb-4">Cách chúng tôi sử dụng thông tin của bạn</h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                Chúng tôi sử dụng thông tin thu thập được cho nhiều mục đích, bao gồm:
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1">
                <li>Xử lý và hoàn thành đơn hàng của bạn</li>
                <li>Cung cấp hỗ trợ khách hàng và phản hồi yêu cầu</li>
                <li>Gửi thông tin khuyến mãi (với sự đồng ý của bạn)</li>
                <li>Cải thiện chức năng trang web và trải nghiệm người dùng</li>
                <li>Ngăn chặn gian lận và đảm bảo an ninh</li>
                <li>Tuân thủ các nghĩa vụ pháp lý</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-light text-foreground mb-4">Chia sẻ và tiết lộ thông tin</h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                Chúng tôi không bán, trao đổi hoặc cho thuê thông tin cá nhân của bạn cho bên thứ ba. Chúng tôi chỉ có thể chia sẻ thông tin của bạn trong các trường hợp sau:
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1">
                <li>Với các nhà cung cấp dịch vụ hỗ trợ chúng tôi vận hành kinh doanh</li>
                <li>Khi pháp luật yêu cầu hoặc để bảo vệ quyền lợi của chúng tôi</li>
                <li>Liên quan đến giao dịch kinh doanh (sáp nhập, mua lại, v.v.)</li>
                <li>Với sự đồng ý rõ ràng của bạn</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-light text-foreground mb-4">Bảo mật dữ liệu</h2>
              <p className="text-muted-foreground leading-relaxed">
                Chúng tôi áp dụng các biện pháp kỹ thuật và tổ chức phù hợp để bảo vệ thông tin cá nhân của bạn khỏi truy cập, thay đổi, tiết lộ hoặc phá hủy trái phép. Tuy nhiên, không có phương thức truyền tải qua internet hoặc lưu trữ điện tử nào là an toàn 100%.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-light text-foreground mb-4">Quyền và lựa chọn của bạn</h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                Tùy thuộc vào vị trí của bạn, bạn có thể có một số quyền liên quan đến thông tin cá nhân:
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1">
                <li>Truy cập thông tin cá nhân của bạn</li>
                <li>Chỉnh sửa thông tin không chính xác hoặc không đầy đủ</li>
                <li>Xóa thông tin cá nhân của bạn</li>
                <li>Phản đối hoặc hạn chế việc xử lý</li>
                <li>Chuyển đổi dữ liệu</li>
                <li>Rút lại sự đồng ý (nếu có)</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-light text-foreground mb-4">Cookie và theo dõi</h2>
              <p className="text-muted-foreground leading-relaxed">
                Chúng tôi sử dụng cookie và các công nghệ theo dõi tương tự để nâng cao trải nghiệm duyệt web, phân tích lưu lượng truy cập trang web và cá nhân hóa nội dung. Bạn có thể kiểm soát cài đặt cookie thông qua tùy chọn trình duyệt, mặc dù điều này có thể ảnh hưởng đến chức năng trang web.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-light text-foreground mb-4">Thay đổi chính sách này</h2>
              <p className="text-muted-foreground leading-relaxed">
                Chúng tôi có thể cập nhật Chính sách bảo mật này theo thời gian. Chúng tôi sẽ thông báo cho bạn về bất kỳ thay đổi quan trọng nào bằng cách đăng chính sách mới trên trang web và cập nhật ngày "Cập nhật lần cuối" ở trên.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-light text-foreground mb-4">Liên hệ với chúng tôi</h2>
              <p className="text-muted-foreground leading-relaxed">
                Nếu bạn có bất kỳ câu hỏi nào về Chính sách bảo mật này hoặc các thông lệ bảo mật của chúng tôi, vui lòng liên hệ:
              </p>
              <div className="mt-4 text-muted-foreground">
                <p>Email: privacy@lineajewelry.com</p>
                <p>Điện thoại: +1 (212) 555-0123</p>
                <p>Địa chỉ: 123 Madison Avenue, New York, NY 10016</p>
              </div>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default PrivacyPolicy;
