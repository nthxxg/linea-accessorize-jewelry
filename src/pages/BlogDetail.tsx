import { useParams, Link, useNavigate } from 'react-router-dom';
import Header from '@/components/header/Header';
import Footer from '@/components/footer/Footer';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink,
  BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
// Migrated from useToast to Sonner for consistent toast notifications
import { toast } from "sonner";
import Link2 from 'lucide-react/dist/esm/icons/link-2';
import Facebook from 'lucide-react/dist/esm/icons/facebook';
import Twitter from 'lucide-react/dist/esm/icons/twitter';
import ArrowLeft from 'lucide-react/dist/esm/icons/arrow-left';
import { MOCK_POSTS } from './Blog';

const CATEGORY_LABELS: Record<string, string> = {
  collections: 'Bộ sưu tập',
  'style-tips': 'Mẹo phong cách',
  'behind-the-scenes': 'Hậu trường',
  events: 'Sự kiện',
};

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('vi-VN', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(iso));
}

type ContentBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'h2'; text: string }
  | { type: 'blockquote'; text: string }
  | { type: 'list'; items: string[] };

const ARTICLE_BODIES: Record<string, ContentBlock[]> = {
  'introducing-pantheon-collection': [
    { type: 'paragraph', text: 'Bộ sưu tập Pantheon lấy cảm hứng từ vẻ đẹp bền bỉ của kiến trúc cổ điển — cột, phào chỉ, và sự giao thoa của ánh sáng trên đá. Mỗi sản phẩm là một lễ kỷ niệm lặng lẽ của cấu trúc và sự thanh lịch.' },
    { type: 'h2', text: 'Triết lý Thiết kế' },
    { type: 'paragraph', text: 'Giám đốc sáng tạo Sophie Laurent đã dành nhiều tháng nghiên cứu tỷ lệ của các ngôi đền Hy Lạp cổ đại trước khi chuyển hóa hình học của chúng thành dạng đeo được. Kết quả là một bộ sưu tập vừa hoành tráng vừa gần gũi.' },
    { type: 'blockquote', text: '"Tôi muốn những sản phẩm này mang cảm giác như những mảnh ghép của thời cổ đại — như thể chúng đã luôn tồn tại và chúng tôi chỉ đơn giản khám phá ra chúng." — Sophie Laurent, Giám đốc Sáng tạo' },
    { type: 'h2', text: 'Chế tác & Chất liệu' },
    { type: 'paragraph', text: 'Mỗi sản phẩm được đúc bằng vàng 18k sử dụng phương pháp sáp mất, một kỹ thuật không thay đổi trong hơn 4.000 năm. Bề mặt được hoàn thiện thủ công để tạo ra sự tương phản tinh tế giữa matte và bóng, gợi lên kết cấu của đá cổ.' },
    { type: 'list', items: ['Toàn bộ bằng vàng 18k', 'Hoàn thiện đánh bóng thủ công với chi tiết matte có chủ đích', 'Kim cương không xung đột trong các sản phẩm chọn lọc', 'Bao gồm hộp quà tặng Linea đặc trưng'] },
    { type: 'h2', text: 'Cách đeo' },
    { type: 'paragraph', text: 'Bộ sưu tập Pantheon được thiết kế để đeo như một điểm nhấn hoặc kết hợp với các sản phẩm hiện có. Bông tai cột mạnh mẽ kết hợp tuyệt đẹp với dây chuyền đơn giản, trong khi vòng tay cuff có thể đứng độc lập.' },
  ],
  'how-to-layer-necklaces': [
    { type: 'paragraph', text: 'Phối lớp dây chuyền đã trở thành một trong những phong cách đa dụng nhất trong trang sức cao cấp. Thực hiện đúng cách, nó tạo ra vẻ ngoài được chọn lọc, cá nhân mà không một sản phẩm đơn lẻ nào có thể đạt được.' },
    { type: 'h2', text: 'Bắt đầu với Chiều dài' },
    { type: 'paragraph', text: 'Quy tắc vàng của phối lớp là thay đổi chiều dài. Choker ở 14–16 inch, chiều dài princess ở 18 inch, và matinee ở 20–22 inch tạo ra dòng chảy tự nhiên dẫn mắt xuống.' },
    { type: 'blockquote', text: '"Hãy nghĩ về phối lớp dây chuyền như cách bạn phối đồ — mỗi sản phẩm nên được nhìn thấy và đóng góp điều gì đó độc đáo cho tổng thể." — Mia Chen, Stylist' },
    { type: 'h2', text: 'Kết hợp Kim loại' },
    { type: 'paragraph', text: 'Phong cách hiện đại chào đón sự kết hợp kim loại. Chìa khóa là sự chủ đích — chọn một kim loại chủ đạo và sử dụng kim loại khác làm điểm nhấn. Vàng vàng làm chủ đạo với một sản phẩm vàng trắng mang lại cảm giác nhẹ nhàng và hiện đại.' },
    { type: 'list', items: ['Kết hợp chất liệu: dây chuyền + mặt dây chuyền + vòng cổ', 'Giữ tỷ lệ đa dạng — tinh tế + nổi bật', 'Số lẻ phối lớp đẹp hơn số chẵn', 'Cân nhắc đường viền cổ: cổ chữ V mời gọi lớp dài hơn'] },
  ],
  'behind-the-scenes-ateliers': [
    { type: 'paragraph', text: 'Ẩn sau cánh cửa không biển hiệu trong Phố Cổ Hà Nội, xưởng Linea nhộn nhịp với sự tập trung lặng lẽ. Mười hai nghệ nhân làm việc tại bàn gỗ thấp bao quanh bởi công cụ của nghề thủ công cổ xưa.' },
    { type: 'h2', text: 'Từ Phác thảo đến Sáp' },
    { type: 'paragraph', text: 'Mỗi sản phẩm bắt đầu bằng bản phác thảo bút chì trên giấy mỏng. Khi thiết kế được duyệt, nó được chuyển thành bản chạm khắc sáp — một quá trình tỉ mỉ đòi hỏi sự vững tay hoàn toàn.' },
    { type: 'blockquote', text: '"Chạm khắc sáp là nơi sản phẩm thành công hay thất bại. Bạn không thể giả mạo tỷ lệ ở giai đoạn này." — Thu Nguyễn, Nghệ nhân trưởng' },
    { type: 'h2', text: 'Đúc & Hoàn thiện' },
    { type: 'paragraph', text: 'Sau khi đúc, mỗi sản phẩm trải qua tới tám giai đoạn hoàn thiện: dũa, mài, đánh bóng, đính đá, kiểm tra chất lượng, và làm sạch cuối cùng. Quy trình cho một đôi bông tai có thể mất đến ba ngày.' },
    { type: 'list', items: ['Quy trình đúc sáp mất', 'Tới 8 giai đoạn hoàn thiện mỗi sản phẩm', 'Thời gian sản xuất 3 ngày cho thiết kế phức tạp', 'Mỗi sản phẩm được kiểm tra chất lượng riêng lẻ'] },
  ],
  default: [
    { type: 'paragraph', text: 'Linea Jewelry được xây dựng trên nền tảng của sự sang trọng tinh tế, thiết kế chu đáo, và sự tôn trọng sâu sắc đối với nghề thủ công. Mỗi bài viết chúng tôi chia sẻ phản ánh cam kết này với vẻ đẹp bền bỉ.' },
    { type: 'h2', text: 'Phương pháp của chúng tôi' },
    { type: 'paragraph', text: 'Chúng tôi tin rằng trang sức nên kể một câu chuyện — về nơi nó đến, cách nó được tạo ra, và người đeo nó. Nội dung biên tập của chúng tôi là phần mở rộng của triết lý đó.' },
    { type: 'blockquote', text: '"Trang sức tốt, giống như văn chương hay, đòi hỏi sự kiên nhẫn, chủ đích, và sẵn sàng đi đường dài." — Đội ngũ Biên tập Linea' },
    { type: 'paragraph', text: 'Dù bạn khám phá Linea lần đầu hay quay lại để tìm hiểu bộ sưu tập mới, chúng tôi hy vọng những câu chuyện này giúp bạn thêm gắn bó với những sản phẩm bạn yêu thích.' },
  ],
};

function ArticleBody({ slug }: { slug: string }) {
  const blocks = ARTICLE_BODIES[slug] ?? ARTICLE_BODIES.default;
  return (
    <div className="max-w-[720px] mx-auto space-y-6">
      {blocks.map((block, i) => {
        if (block.type === 'paragraph') {
          return (
            <p key={i} className="text-lg leading-relaxed font-light text-foreground">
              {block.text}
            </p>
          );
        }
        if (block.type === 'h2') {
          return (
            <h2
              key={i}
              className="font-serif text-2xl font-semibold text-foreground border-l-4 border-[hsl(var(--brand))] pl-4 mt-10"
            >
              {block.text}
            </h2>
          );
        }
        if (block.type === 'blockquote') {
          return (
            <blockquote
              key={i}
              className="italic border-l-4 border-[hsl(var(--brand))] bg-[#FDF8F0] pl-5 pr-4 py-4 text-muted-foreground rounded-r-lg"
            >
              {block.text}
            </blockquote>
          );
        }
        if (block.type === 'list') {
          return (
            <ul key={i} className="space-y-2 ml-2">
              {block.items.map((item, j) => (
                <li key={j} className="flex items-start gap-3 text-foreground">
                  <span className="mt-1 text-[hsl(var(--brand))] font-bold shrink-0">•</span>
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          );
        }
        return null;
      })}
    </div>
  );
}

function SmallArticleCard({ post }: { post: (typeof MOCK_POSTS)[0] }) {
  return (
    <Link to={`/bai-viet/${post.slug}`} className="group block">
      <Card className="rounded-2xl overflow-hidden border border-border shadow-sm hover:shadow-lg transition-shadow h-full flex flex-col">
        <div className="aspect-video overflow-hidden">
          <img
            src={post.heroImageUrl}
            alt={post.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </div>
        <CardContent className="p-4 flex flex-col gap-2 flex-1">
          <Badge variant="outline" className="w-fit text-xs border-[hsl(var(--brand))] text-[hsl(var(--brand))]">
            {CATEGORY_LABELS[post.category]}
          </Badge>
          <h3 className="font-serif text-base font-semibold text-foreground line-clamp-2 leading-snug">
            {post.title}
          </h3>
          <p className="text-xs text-muted-foreground line-clamp-2 flex-1">{post.excerpt}</p>
          <p className="text-xs text-muted-foreground mt-auto pt-2 border-t border-border">
            {formatDate(post.publishedAt)} · {post.readTimeMinutes} phút đọc
          </p>
        </CardContent>
      </Card>
    </Link>
  );
}

export default function BlogDetail() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const post = MOCK_POSTS.find((p) => p.slug === slug);

  if (!post) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex flex-col items-center justify-center py-32 gap-4">
          <p className="text-xl text-muted-foreground">Không tìm thấy bài viết.</p>
          <Button variant="ghost" onClick={() => navigate('/bai-viet')}>
            <ArrowLeft className="h-4 w-4 mr-2" /> Quay lại Tạp chí
          </Button>
        </div>
        <Footer />
      </div>
    );
  }

  const related = MOCK_POSTS.filter((p) => p.category === post.category && p.id !== post.id).slice(0, 3);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      toast.success('Đã sao chép liên kết', { description: 'Chia sẻ bài viết này với bạn bè.' });
    });
  };

  const handleShare = (platform: 'facebook' | 'twitter') => {
    const url = encodeURIComponent(window.location.href);
    const text = encodeURIComponent(post.title);
    const shareUrl =
      platform === 'facebook'
        ? `https://www.facebook.com/sharer/sharer.php?u=${url}`
        : `https://twitter.com/intent/tweet?url=${url}&text=${text}`;
    window.open(shareUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="max-w-4xl mx-auto px-4 md:px-8 py-8">
        {/* Breadcrumb */}
        <Breadcrumb className="mb-8">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to="/bai-viet" className="text-[hsl(var(--brand))] hover:underline">Bài Viết</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="text-[hsl(var(--brand))]" />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link
                  to={`/blog`}
                  className="text-muted-foreground hover:text-foreground"
                  onClick={(e) => { e.preventDefault(); navigate('/bai-viet'); }}
                >
                  {CATEGORY_LABELS[post.category]}
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="text-[hsl(var(--brand))]" />
            <BreadcrumbItem>
              <BreadcrumbPage className="text-foreground truncate max-w-[200px] md:max-w-[400px]">
                {post.title.length > 40 ? post.title.slice(0, 40) + '...' : post.title}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        {/* Article header */}
        <header className="mb-8 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant="outline" className="border-[hsl(var(--brand))] text-[hsl(var(--brand))] text-xs">
              {CATEGORY_LABELS[post.category]}
            </Badge>
            <span className="text-sm text-muted-foreground">{formatDate(post.publishedAt)}</span>
            <span className="text-sm text-muted-foreground">·</span>
            <span className="text-sm text-muted-foreground">{post.readTimeMinutes} phút đọc</span>
          </div>
          <h1 className="font-serif text-3xl md:text-5xl font-light text-foreground leading-tight">
            {post.title}
          </h1>
          {/* Author row */}
          <div className="flex items-center gap-3 pt-2">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold text-foreground ${post.author.avatarColor}`}
            >
              {post.author.avatarInitials}
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">{post.author.name}</p>
              <p className="text-xs text-muted-foreground">{post.author.title}</p>
            </div>
          </div>
        </header>

        {/* Hero image */}
        <div className="mb-12 rounded-2xl overflow-hidden">
          <img
            src={post.heroImageUrl}
            alt={post.title}
            className="w-full object-cover"
            style={{ aspectRatio: '16/7' }}
          />
        </div>

        {/* Article body */}
        <ArticleBody slug={post.slug} />

        {/* Tags */}
        <div className="max-w-[720px] mx-auto mt-12 flex flex-wrap gap-2">
          {post.tags.map((tag) => (
            <Badge key={tag} variant="outline" className="rounded-full text-xs px-3 py-1">
              {tag}
            </Badge>
          ))}
        </div>

        {/* Share buttons */}
        <div className="max-w-[720px] mx-auto mt-10 pt-8 border-t border-border flex flex-wrap items-center gap-3">
          <span className="text-sm font-medium text-foreground mr-2">Chia sẻ bài viết</span>
          <Button
            variant="outline"
            size="sm"
            className="rounded-full gap-2 text-xs"
            onClick={handleCopyLink}
          >
            <Link2 className="h-3.5 w-3.5" /> Sao chép liên kết
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="rounded-full gap-2 text-xs"
            onClick={() => handleShare('facebook')}
          >
            <Facebook className="h-3.5 w-3.5" /> Facebook
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="rounded-full gap-2 text-xs"
            onClick={() => handleShare('twitter')}
          >
            <Twitter className="h-3.5 w-3.5" /> Twitter / X
          </Button>
        </div>

        {/* Related articles */}
        {related.length > 0 && (
          <section className="mt-20">
            <h2 className="font-sans text-2xl md:text-3xl font-light tracking-wide text-foreground mb-8">
              Có thể bạn cũng thích
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {related.map((p) => (
                <SmallArticleCard key={p.id} post={p} />
              ))}
            </div>
          </section>
        )}
      </div>

      <Footer />
    </div>
  );
}
