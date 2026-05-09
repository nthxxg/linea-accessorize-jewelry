import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { orderService } from '@/services/orderService';
import CouponCard from './CouponCard';

function SkeletonCard() {
  return (
    <div className="border-dashed border border-border rounded-md overflow-hidden animate-pulse">
      <div className="px-4 pt-4 pb-3 border-b border-dashed border-border">
        <div className="h-2.5 w-16 bg-muted rounded mb-2" />
        <div className="h-8 w-20 bg-muted rounded mb-2" />
        <div className="h-2.5 w-32 bg-muted rounded" />
      </div>
      <div className="px-4 py-3">
        <div className="flex justify-between mb-2">
          <div className="h-6 w-24 bg-muted rounded" />
          <div className="h-6 w-20 bg-muted rounded" />
        </div>
        <div className="h-2.5 w-28 bg-muted rounded mb-3" />
        <div className="h-8 w-full bg-muted rounded" />
      </div>
    </div>
  );
}

export default function CouponSection() {
  const { data: vouchers, isLoading } = useQuery({
    queryKey: ['publicVouchers'],
    queryFn: () => orderService.getPublicVouchers(),
    staleTime: 5 * 60 * 1000,
  });

  if (!isLoading && (!vouchers || vouchers.length === 0)) return null;

  const displayed = vouchers?.slice(0, 3) ?? [];

  return (
    <section className="py-10 px-4 border-t border-border bg-background">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-7">
          <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-1.5">
            Ưu đãi dành cho bạn
          </p>
          <h2 className="text-xl font-semibold tracking-tight">Mã giảm giá đang áp dụng</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {isLoading
            ? Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)
            : displayed.map((v) => (
                <CouponCard
                  key={v.id}
                  code={v.code}
                  type={v.type}
                  value={v.value}
                  minOrderValue={v.minOrderValue}
                  maxDiscount={v.maxDiscount}
                  validTo={v.validTo}
                />
              ))}
        </div>

        {vouchers && vouchers.length > 0 && (
          <div className="text-center mt-6">
            <Link
              to="/uu-dai"
              className="text-sm text-foreground border-b border-border pb-px hover:border-foreground transition-colors"
            >
              Xem tất cả ưu đãi →
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
