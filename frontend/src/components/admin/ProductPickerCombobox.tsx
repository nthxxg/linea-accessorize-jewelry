import { useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Popover, PopoverTrigger, PopoverContent,
} from "@/components/ui/popover";
import {
  Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem,
} from "@/components/ui/command";
import { useGrnProductPicker } from "@/hooks/useAdminQueries";
import type { InventoryItem } from "@/services/adminService";

interface Props {
  includeDraft: boolean;
  onSelect: (product: InventoryItem) => void;
}

export function ProductPickerCombobox({ includeDraft, onSelect }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const { data, isLoading } = useGrnProductPicker({ search, includeDraft });
  const products = data?.data ?? [];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" className="flex-1 justify-start gap-2 font-normal">
          <Search size={15} className="text-muted-foreground" />
          <span className="text-muted-foreground">Gõ tên sản phẩm để tìm và thêm vào phiếu nhập...</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="p-0 w-[520px]" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Tìm theo tên hoặc SKU..."
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            {isLoading && <CommandEmpty>Đang tải...</CommandEmpty>}
            {!isLoading && products.length === 0 && (
              <CommandEmpty>Không tìm thấy sản phẩm nào</CommandEmpty>
            )}
            {products.length > 0 && (
              <CommandGroup>
                {products.map((p) => (
                  <CommandItem
                    key={p.productId}
                    value={p.productId}
                    onSelect={() => {
                      onSelect(p);
                      setOpen(false);
                      setSearch("");
                    }}
                    className="flex items-center gap-3 cursor-pointer"
                  >
                    {p.imageUrl ? (
                      <img src={p.imageUrl} alt="" className="w-9 h-9 rounded object-cover shrink-0" />
                    ) : (
                      <div className="w-9 h-9 rounded bg-muted shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{p.productName}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.sku || "—"} · Tồn: {p.stockQuantity}
                      </p>
                    </div>
                    {p.hasVariants && (
                      <Badge variant="outline" className="text-xs shrink-0">Biến thể</Badge>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
