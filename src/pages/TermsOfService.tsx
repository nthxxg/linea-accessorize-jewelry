import { useEffect } from "react";
import Header from "../components/header/Header";
import Footer from "../components/footer/Footer";

const TermsOfService = () => {
  useEffect(() => {
    document.title = "Điều khoản dịch vụ - Linea Jewelry";
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="pt-6">
        <div className="max-w-4xl mx-auto px-6 py-12">
          <header className="mb-12 text-center">
            <h1 className="text-4xl font-light text-foreground mb-4">Điều khoản dịch vụ</h1>
            <p className="text-muted-foreground">Cập nhật lần cuối: 15 tháng 1, 2024</p>
          </header>

          <div className="prose prose-lg max-w-none space-y-8">
            <section>
              <h2 className="text-2xl font-light text-foreground mb-4">Đồng ý với điều khoản</h2>
              <p className="text-muted-foreground leading-relaxed">
                Bằng việc truy cập và sử dụng trang web và dịch vụ của Linea Jewelry Inc., bạn chấp nhận và đồng ý tuân theo các điều khoản và điều kiện của thỏa thuận này. Các Điều khoản dịch vụ này chi phối việc sử dụng trang web, sản phẩm và dịch vụ của chúng tôi.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-light text-foreground mb-4">Giấy phép sử dụng</h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                Bạn được phép tạm thời tải xuống một bản sao tài liệu trên trang web của Linea Jewelry Inc. chỉ để xem cá nhân, phi thương mại. Đây là việc cấp giấy phép, không phải chuyển nhượng quyền sở hữu, và theo giấy phép này bạn không được:
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1">
                <li>Sửa đổi hoặc sao chép tài liệu</li>
                <li>Sử dụng tài liệu cho mục đích thương mại hoặc trưng bày công khai</li>
                <li>Cố gắng dịch ngược bất kỳ phần mềm nào trên trang web</li>
                <li>Xóa bất kỳ ghi chú bản quyền hoặc quyền sở hữu nào khỏi tài liệu</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-light text-foreground mb-4">Thông tin và tình trạng sản phẩm</h2>
              <p className="text-muted-foreground leading-relaxed">
                Chúng tôi nỗ lực cung cấp thông tin sản phẩm chính xác, bao gồm mô tả, giá cả và tình trạng còn hàng. Tuy nhiên, chúng tôi không đảm bảo rằng mô tả sản phẩm hoặc nội dung khác là chính xác, đầy đủ, đáng tin cậy hoặc không có lỗi. Chúng tôi có quyền thay đổi hoặc ngừng sản phẩm mà không cần thông báo trước.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-light text-foreground mb-4">Đơn hàng và thanh toán</h2>
              <div className="space-y-4">
                <div>
                  <h3 className="text-xl font-light text-foreground mb-2">Chấp nhận đơn hàng</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    Tất cả đơn hàng đều phụ thuộc vào việc chấp nhận và tình trạng còn hàng. Chúng tôi có quyền từ chối hoặc hủy bất kỳ đơn hàng nào vì bất kỳ lý do gì, bao gồm nhưng không giới hạn ở tình trạng sản phẩm, lỗi thông tin sản phẩm hoặc nghi ngờ gian lận.
                  </p>
                </div>

                <div>
                  <h3 className="text-xl font-light text-foreground mb-2">Điều khoản thanh toán</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    Thanh toán được yêu cầu tại thời điểm mua hàng. Chúng tôi chấp nhận các thẻ tín dụng chính và các phương thức thanh toán khác được hiển thị trong quá trình thanh toán. Tất cả giá được tính bằng VND trừ khi có quy định khác.
                  </p>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-light text-foreground mb-4">Vận chuyển và giao hàng</h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                Chúng tôi sẽ nỗ lực hết sức để giao hàng trong thời gian quy định. Tuy nhiên, ngày giao hàng chỉ là ước tính và chúng tôi không chịu trách nhiệm về các trường hợp chậm trễ do đơn vị vận chuyển hoặc các tình huống ngoài tầm kiểm soát.
              </p>
              <p className="text-muted-foreground leading-relaxed">
                Rủi ro mất mát và quyền sở hữu sản phẩm được chuyển cho bạn khi giao cho đơn vị vận chuyển. Chúng tôi không chịu trách nhiệm về các gói hàng bị mất, bị đánh cắp hoặc hư hỏng sau khi đã giao đến địa chỉ được cung cấp.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-light text-foreground mb-4">Đổi trả hàng</h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                Chúng tôi mong muốn bạn hoàn toàn hài lòng với sản phẩm đã mua. Việc đổi trả hàng được chấp nhận trong vòng 30 ngày kể từ ngày giao hàng, với các điều kiện sau:
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1">
                <li>Sản phẩm phải còn nguyên trạng và bao bì gốc</li>
                <li>Sản phẩm tùy chỉnh hoặc cá nhân hóa không được đổi trả</li>
                <li>Chi phí vận chuyển đổi trả do khách hàng chịu</li>
                <li>Hoàn tiền sẽ được xử lý qua phương thức thanh toán ban đầu</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-light text-foreground mb-4">Bảo hành và bảo quản</h2>
              <p className="text-muted-foreground leading-relaxed">
                Trang sức của chúng tôi được bảo hành giới hạn đối với lỗi sản xuất. Bảo hành không bao gồm hư hỏng do sử dụng bình thường, bảo quản không đúng cách hoặc tai nạn. Hướng dẫn bảo quản phù hợp được cung cấp kèm theo mỗi sản phẩm và trên trang web của chúng tôi.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-light text-foreground mb-4">Sở hữu trí tuệ</h2>
              <p className="text-muted-foreground leading-relaxed">
                Tất cả nội dung trên trang web này, bao gồm nhưng không giới hạn ở văn bản, đồ họa, logo, hình ảnh và phần mềm, là tài sản của Linea Jewelry Inc. và được bảo vệ bởi luật bản quyền, nhãn hiệu và các luật sở hữu trí tuệ khác. Việc sử dụng trái phép bị nghiêm cấm.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-light text-foreground mb-4">Giới hạn trách nhiệm</h2>
              <p className="text-muted-foreground leading-relaxed">
                Trong mọi trường hợp, Linea Jewelry Inc. hoặc các nhà cung cấp của chúng tôi sẽ không chịu trách nhiệm về bất kỳ thiệt hại nào (bao gồm, không giới hạn, thiệt hại do mất dữ liệu hoặc lợi nhuận, hoặc do gián đoạn kinh doanh) phát sinh từ việc sử dụng hoặc không thể sử dụng tài liệu trên trang web hoặc sản phẩm của chúng tôi, ngay cả khi chúng tôi đã được thông báo về khả năng xảy ra thiệt hại đó.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-light text-foreground mb-4">Chính sách bảo mật</h2>
              <p className="text-muted-foreground leading-relaxed">
                Quyền riêng tư của bạn rất quan trọng với chúng tôi. Vui lòng xem Chính sách bảo mật của chúng tôi, cũng chi phối việc sử dụng trang web và dịch vụ, để hiểu các thông lệ của chúng tôi liên quan đến thông tin cá nhân của bạn.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-light text-foreground mb-4">Luật áp dụng</h2>
              <p className="text-muted-foreground leading-relaxed">
                Các điều khoản và điều kiện này được điều chỉnh và giải thích theo luật pháp của Bang New York, và bạn đồng ý tuân theo thẩm quyền xét xử độc quyền của tòa án tại bang hoặc địa phương đó.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-light text-foreground mb-4">Thay đổi điều khoản</h2>
              <p className="text-muted-foreground leading-relaxed">
                Chúng tôi có quyền sửa đổi các Điều khoản dịch vụ này bất cứ lúc nào mà không cần thông báo. Bằng việc sử dụng trang web này, bạn đồng ý tuân theo phiên bản hiện hành của các Điều khoản dịch vụ này.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-light text-foreground mb-4">Thông tin liên hệ</h2>
              <p className="text-muted-foreground leading-relaxed">
                Nếu bạn có bất kỳ câu hỏi nào về các Điều khoản dịch vụ này, vui lòng liên hệ:
              </p>
              <div className="mt-4 text-muted-foreground">
                <p>Email: legal@lineajewelry.com</p>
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

export default TermsOfService;
