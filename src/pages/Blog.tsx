import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Header from '@/components/header/Header';
import Footer from '@/components/footer/Footer';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Pagination, PaginationContent, PaginationItem,
  PaginationLink, PaginationNext, PaginationPrevious,
} from '@/components/ui/pagination';
import ArrowRight from 'lucide-react/dist/esm/icons/arrow-right';

import pantheonImg from '@/assets/pantheon.jpg';
import haloImg from '@/assets/halo.jpg';
import eclipseImg from '@/assets/eclipse.jpg';
import shadowlineImg from '@/assets/shadowline.jpg';
import obliqueImg from '@/assets/oblique.jpg';
import earringsImg from '@/assets/earrings-collection.png';
import heroImg from '@/assets/hero-image.png';
import circularImg from '@/assets/circular-collection.png';
import lintelImg from '@/assets/lintel.jpg';

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: 'collections' | 'style-tips' | 'behind-the-scenes' | 'events';
  heroImageUrl: string;
  author: { name: string; avatarInitials: string; avatarColor: string; title: string };
  tags: string[];
  readTimeMinutes: number;
  publishedAt: string;
  isFeatured?: boolean;
}

export const MOCK_POSTS: BlogPost[] = [
  {
    id: '1',
    slug: 'introducing-pantheon-collection',
    title: 'Ra mắt Bộ sưu tập Pantheon: Vàng vượt thời gian cho phụ nữ hiện đại',
    excerpt:
      'Lấy cảm hứng từ vẻ đẹp kiến trúc vĩ đại của Hy Lạp cổ đại, Bộ sưu tập Pantheon kết hợp hình học mạnh mẽ với sự tinh xảo trong chế tác. Mỗi sản phẩm được hoàn thiện thủ công để tôn lên vẻ ấm áp của vàng 18k.',
    category: 'collections',
    heroImageUrl: pantheonImg,
    author: { name: 'Sophie Laurent', avatarInitials: 'SL', avatarColor: 'bg-amber-200', title: 'Giám đốc Sáng tạo' },
    tags: ['Trang sức vàng', 'Bộ sưu tập mới', 'Cảm hứng kiến trúc'],
    readTimeMinutes: 5,
    publishedAt: '2026-02-15',
    isFeatured: true,
  },
  {
    id: '2',
    slug: 'how-to-layer-necklaces',
    title: 'Nghệ thuật phối lớp dây chuyền: Hướng dẫn phong cách',
    excerpt:
      'Phối lớp dây chuyền là một trong những cách đơn giản nhất để nâng tầm phong cách hàng ngày. Tìm hiểu cách kết hợp chiều dài, chất liệu và kim loại để có đường viền cổ hoàn hảo.',
    category: 'style-tips',
    heroImageUrl: haloImg,
    author: { name: 'Mia Chen', avatarInitials: 'MC', avatarColor: 'bg-rose-200', title: 'Stylist' },
    tags: ['Mẹo phong cách', 'Dây chuyền', 'Phối lớp'],
    readTimeMinutes: 4,
    publishedAt: '2026-02-22',
  },
  {
    id: '3',
    slug: 'behind-the-scenes-ateliers',
    title: 'Bên trong Xưởng Hà Nội: Nơi mỗi tác phẩm bắt đầu',
    excerpt:
      'Bước vào xưởng chế tác yên tĩnh nơi các nghệ nhân bậc thầy của Linea biến bản phác thảo thành nghệ thuật đeo được. Từ chạm khắc sáp đến đánh bóng cuối cùng — một cái nhìn hậu trường.',
    category: 'behind-the-scenes',
    heroImageUrl: eclipseImg,
    author: { name: 'Thu Nguyễn', avatarInitials: 'TN', avatarColor: 'bg-sky-200', title: 'Nghệ nhân trưởng' },
    tags: ['Thủ công mỹ nghệ', 'Xưởng chế tác', 'Hậu trường'],
    readTimeMinutes: 6,
    publishedAt: '2026-03-01',
  },
  {
    id: '4',
    slug: 'spring-events-2026',
    title: 'Cùng chúng tôi mùa Xuân này: Triển lãm & Xem trước độc quyền',
    excerpt:
      'Từ triển lãm thân mật tại TP. Hồ Chí Minh đến buổi xem trước độc quyền tại Hà Nội, khám phá các sự kiện trực tiếp nơi bạn có thể trải nghiệm Linea Jewelry.',
    category: 'events',
    heroImageUrl: shadowlineImg,
    author: { name: 'Linh Trần', avatarInitials: 'LT', avatarColor: 'bg-violet-200', title: 'Quản lý Sự kiện' },
    tags: ['Sự kiện', 'Xuân 2026', 'Triển lãm'],
    readTimeMinutes: 3,
    publishedAt: '2026-03-05',
  },
  {
    id: '5',
    slug: 'caring-for-gold-jewelry',
    title: 'Cách giữ trang sức vàng luôn rạng rỡ qua năm tháng',
    excerpt:
      'Trang sức vàng là một khoản đầu tư. Với quy trình chăm sóc đúng cách — bảo quản phù hợp, vệ sinh nhẹ nhàng, và biết khi nào nên tìm đến chuyên gia — các sản phẩm của bạn sẽ bền đẹp cả đời.',
    category: 'style-tips',
    heroImageUrl: obliqueImg,
    author: { name: 'Mia Chen', avatarInitials: 'MC', avatarColor: 'bg-rose-200', title: 'Stylist' },
    tags: ['Trang sức vàng', 'Mẹo bảo quản', 'Chăm sóc'],
    readTimeMinutes: 5,
    publishedAt: '2026-03-08',
  },
  {
    id: '6',
    slug: 'eclipse-earrings-story',
    title: 'Bông tai Eclipse: Câu chuyện thiết kế đằng sau sản phẩm bán chạy nhất',
    excerpt:
      'Bông tai Eclipse bắt đầu từ một bản phác thảo duy nhất về nhật thực lúc bình minh. Khám phá cách đội ngũ thiết kế biến khoảnh khắc thiên văn thành một trong những dáng trang sức mang tính biểu tượng nhất.',
    category: 'collections',
    heroImageUrl: earringsImg,
    author: { name: 'Sophie Laurent', avatarInitials: 'SL', avatarColor: 'bg-amber-200', title: 'Giám đốc Sáng tạo' },
    tags: ['Câu chuyện thiết kế', 'Bông tai', 'Bán chạy'],
    readTimeMinutes: 4,
    publishedAt: '2026-01-20',
  },
  {
    id: '7',
    slug: 'summer-jewelry-guide-2026',
    title: 'Tủ trang sức Hè 2026: Đeo gì & Khi nào',
    excerpt:
      'Từ vòng tay đi biển đến dây chuyền dạ tiệc trên sân thượng, chúng tôi đã tuyển chọn hướng dẫn tối ưu để phối trang sức cho mọi dịp mùa hè.',
    category: 'style-tips',
    heroImageUrl: heroImg,
    author: { name: 'Mia Chen', avatarInitials: 'MC', avatarColor: 'bg-rose-200', title: 'Stylist' },
    tags: ['Hè 2026', 'Hướng dẫn phong cách', 'Theo mùa'],
    readTimeMinutes: 5,
    publishedAt: '2026-01-10',
  },
  {
    id: '8',
    slug: 'sustainable-sourcing',
    title: 'Cam kết của chúng tôi: Vàng có nguồn gốc đạo đức & Đá quý trách nhiệm',
    excerpt:
      'Linea Jewelry cam kết minh bạch ở mọi giai đoạn chuỗi cung ứng. Tìm hiểu cách chúng tôi tìm nguồn vàng không xung đột và hợp tác với nhà cung cấp đá quý được chứng nhận.',
    category: 'behind-the-scenes',
    heroImageUrl: circularImg,
    author: { name: 'Thu Nguyễn', avatarInitials: 'TN', avatarColor: 'bg-sky-200', title: 'Nghệ nhân trưởng' },
    tags: ['Bền vững', 'Nguồn gốc đạo đức', 'Giá trị thương hiệu'],
    readTimeMinutes: 7,
    publishedAt: '2026-01-05',
  },
  {
    id: '9',
    slug: 'tet-holiday-collection-launch',
    title: 'Ra mắt Tết Nguyên Đán: Bộ sưu tập giới hạn Linea Tết',
    excerpt:
      'Chào đón Năm Tỵ với bộ sưu tập giới hạn lấy cảm hứng từ sơn mài Việt Nam, họa tiết dân gian, và tinh thần rực rỡ của Tết.',
    category: 'events',
    heroImageUrl: lintelImg,
    author: { name: 'Linh Trần', avatarInitials: 'LT', avatarColor: 'bg-violet-200', title: 'Quản lý Sự kiện' },
    tags: ['Tết Nguyên Đán', 'Phiên bản giới hạn', 'Sự kiện'],
    readTimeMinutes: 3,
    publishedAt: '2026-01-25',
  },
];

const CATEGORY_LABELS: Record<string, string> = {
  all: 'Tất cả',
  collections: 'Bộ sưu tập',
  'style-tips': 'Mẹo phong cách',
  'behind-the-scenes': 'Hậu trường',
  events: 'Sự kiện',
};

const TABS = ['all', 'collections', 'style-tips', 'behind-the-scenes', 'events'];

const PAGE_SIZE = 9;

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('vi-VN', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(iso));
}

function ArticleCard({ post }: { post: BlogPost }) {
  return (
    <Link to={`/bai-viet/${post.slug}`} className="group block">
      <Card className="rounded-2xl overflow-hidden border border-border shadow-sm hover:shadow-lg transition-shadow duration-300 h-full flex flex-col">
        <div className="aspect-video overflow-hidden">
          <img
            src={post.heroImageUrl}
            alt={post.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </div>
        <CardContent className="p-5 flex flex-col gap-3 flex-1">
          <Badge variant="outline" className="w-fit text-xs border-[hsl(var(--brand))] text-[hsl(var(--brand))]">
            {CATEGORY_LABELS[post.category]}
          </Badge>
          <h3 className="font-serif text-lg font-semibold text-foreground line-clamp-2 leading-snug">
            {post.title}
          </h3>
          <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed flex-1">
            {post.excerpt}
          </p>
          <div className="flex items-center gap-2 mt-auto pt-2 border-t border-border">
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-foreground ${post.author.avatarColor}`}
            >
              {post.author.avatarInitials}
            </div>
            <span className="text-xs text-muted-foreground">
              {post.author.name} · {formatDate(post.publishedAt)} · {post.readTimeMinutes} phút đọc
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export default function Blog() {
  const [activeCategory, setActiveCategory] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const navigate = useNavigate();

  const featured = MOCK_POSTS.find((p) => p.isFeatured) ?? MOCK_POSTS[0];

  const filtered = useMemo(() => {
    const base = activeCategory === 'all' ? MOCK_POSTS : MOCK_POSTS.filter((p) => p.category === activeCategory);
    return base.filter((p) => p.id !== featured.id);
  }, [activeCategory, featured.id]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleCategoryChange = (cat: string) => {
    setActiveCategory(cat);
    setCurrentPage(1);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Page header */}
      <section className="bg-[#FDF8F0] py-16 text-center px-4">
        <h1 className="font-serif text-4xl md:text-5xl font-light text-foreground mb-3">Tạp chí</h1>
        <p className="text-muted-foreground text-lg">Câu chuyện, mẹo phong cách, và những khoảnh khắc hậu trường</p>
      </section>

      <div className="max-w-7xl mx-auto px-4 md:px-8 py-10">
        {/* Category filter */}
        <div className="flex flex-wrap gap-2 mb-10 justify-center">
          {TABS.map((cat) => (
            <button
              key={cat}
              onClick={() => handleCategoryChange(cat)}
              className={`px-5 py-2 rounded-full text-sm font-medium border transition-all ${
                activeCategory === cat
                  ? 'bg-[hsl(var(--brand))] text-white border-[hsl(var(--brand))]'
                  : 'bg-transparent text-foreground border-border hover:border-[hsl(var(--brand))] hover:text-[hsl(var(--brand))]'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        {/* Featured article */}
        {(activeCategory === 'all' || activeCategory === featured.category) && (
          <Link to={`/bai-viet/${featured.slug}`} className="group block mb-12">
            <Card className="rounded-2xl overflow-hidden border border-border shadow-sm hover:shadow-lg transition-shadow duration-300">
              <div className="flex flex-col md:flex-row">
                <div className="md:w-3/5 aspect-video md:aspect-auto overflow-hidden">
                  <img
                    src={featured.heroImageUrl}
                    alt={featured.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="md:w-2/5 p-8 flex flex-col justify-center gap-4">
                  <div className="flex gap-2 flex-wrap">
                    <Badge className="bg-[hsl(var(--brand))] text-white border-0 text-xs">Nổi bật</Badge>
                    <Badge variant="outline" className="text-xs border-[hsl(var(--brand))] text-[hsl(var(--brand))]">
                      {CATEGORY_LABELS[featured.category]}
                    </Badge>
                  </div>
                  <h2 className="font-serif text-2xl md:text-3xl font-semibold text-foreground leading-snug line-clamp-3">
                    {featured.title}
                  </h2>
                  <p className="text-muted-foreground leading-relaxed line-clamp-3">{featured.excerpt}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(featured.publishedAt)} · {featured.readTimeMinutes} phút đọc
                  </p>
                  <span className="inline-flex items-center gap-1 text-sm font-medium text-[hsl(var(--brand))] group-hover:gap-2 transition-all">
                    Đọc thêm <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </Card>
          </Link>
        )}

        {/* Article grid */}
        {paginated.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paginated.map((post) => (
              <ArticleCard key={post.id} post={post} />
            ))}
          </div>
        ) : (
          <p className="text-center text-muted-foreground py-20">Chưa có bài viết nào trong danh mục này.</p>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-12">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => { e.preventDefault(); setCurrentPage((p) => Math.max(1, p - 1)); }}
                    className={currentPage === 1 ? 'pointer-events-none opacity-50' : ''}
                  />
                </PaginationItem>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <PaginationItem key={page}>
                    <PaginationLink
                      href="#"
                      isActive={page === currentPage}
                      onClick={(e) => { e.preventDefault(); setCurrentPage(page); }}
                    >
                      {page}
                    </PaginationLink>
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext
                    href="#"
                    onClick={(e) => { e.preventDefault(); setCurrentPage((p) => Math.min(totalPages, p + 1)); }}
                    className={currentPage === totalPages ? 'pointer-events-none opacity-50' : ''}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}
