import Header from "../components/header/Header";
import Footer from "../components/footer/Footer";
import LargeHero from "../components/content/LargeHero";
import FiftyFiftySection from "../components/content/FiftyFiftySection";
import OneThirdTwoThirdsSection from "../components/content/OneThirdTwoThirdsSection";
import ProductCarousel from "../components/content/ProductCarousel";
import EditorialSection from "../components/content/EditorialSection";
import { useFeaturedProducts } from "@/hooks/useProductQueries";

const Index = () => {
  const { data: featuredData, isLoading } = useFeaturedProducts();

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main>
        <LargeHero />
        <FiftyFiftySection />
        <ProductCarousel
          products={featuredData?.data}
          isLoading={isLoading}
          title="Sản Phẩm Nổi Bật"
        />
        <OneThirdTwoThirdsSection />
        <EditorialSection />
      </main>

      <Footer />
    </div>
  );
};

export default Index;
