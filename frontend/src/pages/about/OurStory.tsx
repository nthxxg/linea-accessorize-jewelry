import Header from "../../components/header/Header";
import Footer from "../../components/footer/Footer";
import PageHeader from "../../components/about/PageHeader";
import ContentSection from "../../components/about/ContentSection";
import ImageTextBlock from "../../components/about/ImageTextBlock";
import AboutSidebar from "../../components/about/AboutSidebar";
import jewelryWorkshop from "@/assets/jewelry-workshop.jpg";

const OurStory = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="flex">
        <div className="hidden lg:block">
          <AboutSidebar />
        </div>

        <main className="w-full lg:w-[70vw] lg:ml-auto px-6">
          <PageHeader
            title="Câu chuyện của chúng tôi"
            subtitle="Hành trình của đam mê, nghệ thuật thủ công và vẻ đẹp vượt thời gian"
          />

          <ContentSection>
            <ImageTextBlock
              image={jewelryWorkshop}
              imageAlt="Linea workshop with artisans crafting jewelry"
              title="Khởi nguồn từ đam mê"
              content="LINEA Jewelry ra đời từ tầm nhìn chung về việc tạo ra những tác phẩm vượt thời gian, không chạy theo xu hướng nhất thời. Những người sáng lập, được kết nối bởi niềm đam mê với nghệ thuật thủ công tinh xảo và các phương pháp bền vững, đã xây dựng thương hiệu với cam kết tạo ra những món trang sức kể một câu chuyện - câu chuyện của bạn."
              imagePosition="left"
            />
          </ContentSection>

          <ContentSection title="Di sản của chúng tôi">
            <div className="grid md:grid-cols-2 gap-12">
              <div className="space-y-6">
                <h3 className="text-xl font-light text-foreground">Nghệ thuật thủ công truyền thống</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Mỗi sản phẩm trong bộ sưu tập đều được chế tác tỉ mỉ bởi những nghệ nhân lành nghề đã trau dồi kỹ năng qua nhiều thế hệ. Chúng tôi tôn vinh kỹ thuật truyền thống đồng thời đón nhận sự đổi mới hiện đại, đảm bảo mỗi sản phẩm đều đạt tiêu chuẩn khắt khe về chất lượng và vẻ đẹp.
                </p>
              </div>
              <div className="space-y-6">
                <h3 className="text-xl font-light text-foreground">Tương lai bền vững</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Chúng tôi tin rằng sự sang trọng và bền vững có thể song hành một cách hoàn hảo. Cam kết của chúng tôi về nguồn nguyên liệu có đạo đức, vật liệu tái chế và quy trình sản xuất có trách nhiệm đảm bảo rằng mỗi sản phẩm bạn đeo góp phần vào một tương lai bền vững hơn.
                </p>
              </div>
            </div>
          </ContentSection>

          <ContentSection title="Giá trị cốt lõi">
            <div className="grid md:grid-cols-3 gap-8">
              <div className="space-y-4">
                <h3 className="text-lg font-light text-foreground">Xuất sắc</h3>
                <p className="text-muted-foreground">
                  Chúng tôi theo đuổi sự hoàn hảo trong từng chi tiết, từ ý tưởng thiết kế ban đầu đến bước đánh bóng cuối cùng.
                </p>
              </div>
              <div className="space-y-4">
                <h3 className="text-lg font-light text-foreground">Chân thực</h3>
                <p className="text-muted-foreground">
                  Mỗi sản phẩm phản ánh nghệ thuật thủ công chân thực và kể một câu chuyện đích thực về sự sáng tạo và tâm huyết.
                </p>
              </div>
              <div className="space-y-4">
                <h3 className="text-lg font-light text-foreground">Đổi mới</h3>
                <p className="text-muted-foreground">
                  Chúng tôi không ngừng phát triển thiết kế và kỹ thuật trong khi vẫn tôn trọng những nguyên tắc thẩm mỹ vượt thời gian.
                </p>
              </div>
            </div>
          </ContentSection>
        </main>
      </div>

      <Footer />
    </div>
  );
};

export default OurStory;
