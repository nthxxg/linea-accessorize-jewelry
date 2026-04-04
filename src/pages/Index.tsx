import Header from "../components/header/Header";
import Footer from "../components/footer/Footer";
import LargeHero from "../components/content/LargeHero";
import FiftyFiftySection from "../components/content/FiftyFiftySection";
import CollectionShowcase from "../components/content/CollectionShowcase";
import ProductCarousel from "../components/content/ProductCarousel";
import TrustSignals from "../components/content/TrustSignals";
import EditorialSection from "../components/content/EditorialSection";
import NewsletterSection from "../components/content/NewsletterSection";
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
        <CollectionShowcase />
        <TrustSignals />
        <EditorialSection />
        <NewsletterSection />
      </main>

      <Footer />
    </div>
  );
};

export default Index;
