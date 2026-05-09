import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Header from '@/components/header/Header';
import Footer from '@/components/footer/Footer';
import CouponCard from '@/components/content/CouponCard';
import { orderService } from '@/services/orderService';
import type { VoucherType } from '@/types/api.types';

type FilterType = 'ALL' | VoucherType;

const FILTERS: { label: string; value: FilterType }[] = [
  { label: 'Tất cả', value: 'ALL' },
  { label: 'Phần trăm', value: 'PERCENTAGE' },
  { label: 'Cố định', value: 'FIXED_AMOUNT' },
  { label: 'Freeship', value: 'FREE_SHIPPING' },
];

export default function Coupons() {
  const [activeFilter, setActiveFilter] = useState<FilterType>('ALL');

  const { data: vouchers, isLoading } = useQuery({
    queryKey: ['publicVouchers'],
    queryFn: () => orderService.getPublicVouchers(),
    staleTime: 5 * 60 * 1000,
  });

  const filtered = vouchers?.filter(
    (v) => activeFilter === 'ALL' || v.type === activeFilter
  ) ?? [];

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="max-w-5xl mx-auto px-4 py-10">
        {/* Breadcrumb */}
        <nav className="text-[11px] text-muted-foreground mb-6 flex items-center gap-1.5">
          <Link to="/" className="hover:text-foreground transition-colors">Trang chủ</Link>
          <span>›</span>
          <span className="text-foreground">Ưu đãi</span>
        </nav>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight mb-1">Mã giảm giá</h1>
          <p className="text-sm text-muted-foreground">
            Tất cả mã ưu đãi đang áp dụng — sao chép và dùng ngay khi thanh toán
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 mb-8">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setActiveFilter(f.value)}
              className={`text-[11px] px-3 py-1.5 rounded-full border transition-colors ${
                activeFilter === f.value
                  ? 'bg-foreground text-primary-foreground border-foreground'
                  : 'bg-background text-muted-foreground border-border hover:border-foreground/40'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="border-dashed border border-border rounded-md h-48 animate-pulse bg-muted/30" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-sm text-muted-foreground">
              {activeFilter === 'ALL'
                ? 'Hiện chưa có mã giảm giá nào đang áp dụng.'
                : 'Không có mã giảm giá nào cho bộ lọc này.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((v) => (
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
        )}
      </main>

      <Footer />
    </div>
  );
}
