import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { ringSizes, braceletSizes, necklaceSizes } from "@/data/sizeChartData";

interface SizeChartDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTab?: "nhan" | "vong-tay" | "day-chuyen";
}

type SubView = "table" | "measure";

const SizeChartDialog = ({
  open,
  onOpenChange,
  defaultTab = "nhan",
}: SizeChartDialogProps) => {
  const [subView, setSubView] = useState<SubView>("table");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl rounded-none max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-light">
            Hướng dẫn kích cỡ
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue={defaultTab} onValueChange={() => setSubView("table")}>
          <TabsList className="w-full rounded-none bg-transparent border-b border-border h-auto p-0 gap-0">
            <TabsTrigger
              value="nhan"
              className="rounded-none data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-foreground font-light px-6 py-3"
            >
              Nhẫn
            </TabsTrigger>
            <TabsTrigger
              value="vong-tay"
              className="rounded-none data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-foreground font-light px-6 py-3"
            >
              Vòng tay
            </TabsTrigger>
            <TabsTrigger
              value="day-chuyen"
              className="rounded-none data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-foreground font-light px-6 py-3"
            >
              Dây chuyền
            </TabsTrigger>
          </TabsList>

          {/* Sub-view toggle */}
          <div className="flex gap-2 mt-4">
            <button
              onClick={() => setSubView("table")}
              className={cn(
                "px-4 py-2 text-sm font-light border transition-colors",
                subView === "table"
                  ? "border-foreground bg-foreground text-background"
                  : "border-border text-foreground hover:border-foreground"
              )}
            >
              Bảng kích cỡ
            </button>
            <button
              onClick={() => setSubView("measure")}
              className={cn(
                "px-4 py-2 text-sm font-light border transition-colors",
                subView === "measure"
                  ? "border-foreground bg-foreground text-background"
                  : "border-border text-foreground hover:border-foreground"
              )}
            >
              Cách đo
            </button>
          </div>

          {/* Ring tab */}
          <TabsContent value="nhan">
            {subView === "table" ? (
              <div className="overflow-x-auto mt-4">
                <table className="w-full text-sm font-light">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left p-3 font-light">Size US</th>
                      <th className="text-left p-3 font-light">Size UK</th>
                      <th className="text-left p-3 font-light">Size EU</th>
                      <th className="text-left p-3 font-light">Đường kính (mm)</th>
                      <th className="text-left p-3 font-light">Chu vi (mm)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ringSizes.map((size, i) => (
                      <tr key={i} className={i % 2 === 0 ? "" : "bg-muted/10"}>
                        <td className="p-3">{size.us}</td>
                        <td className="p-3">{size.uk}</td>
                        <td className="p-3">{size.eu}</td>
                        <td className="p-3">{size.diameter}</td>
                        <td className="p-3">{size.circumference}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="mt-4 space-y-6">
                <div className="space-y-4">
                  <h4 className="font-light text-foreground">Cách 1: Sử dụng nhẫn bạn đang có</h4>
                  <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground font-light">
                    <li>Lấy một chiếc nhẫn vừa vặn thoải mái trên ngón tay bạn muốn đeo</li>
                    <li>Đặt nhẫn lên thước và đo đường kính bên trong tính bằng milimét</li>
                    <li>Sử dụng bảng kích cỡ để tìm size của bạn</li>
                  </ol>
                </div>
                <div className="space-y-4">
                  <h4 className="font-light text-foreground">Cách 2: Sử dụng dây hoặc giấy</h4>
                  <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground font-light">
                    <li>Quấn dây hoặc giấy quanh ngón tay nơi nhẫn sẽ đeo</li>
                    <li>Đánh dấu vị trí dây hoặc giấy chồng lên nhau</li>
                    <li>Đo chiều dài tính bằng milimét</li>
                    <li>Chia cho 3,14 để có đường kính</li>
                  </ol>
                </div>
              </div>
            )}
          </TabsContent>

          {/* Bracelet tab */}
          <TabsContent value="vong-tay">
            {subView === "table" ? (
              <div className="overflow-x-auto mt-4">
                <table className="w-full text-sm font-light">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left p-3 font-light">Size US</th>
                      <th className="text-left p-3 font-light">Size UK</th>
                      <th className="text-left p-3 font-light">Size EU</th>
                      <th className="text-left p-3 font-light">ĐK trong (mm)</th>
                      <th className="text-left p-3 font-light">CV trong (mm)</th>
                      <th className="text-left p-3 font-light">CV ngón (mm)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {braceletSizes.map((size, i) => (
                      <tr key={i} className={i % 2 === 0 ? "" : "bg-muted/10"}>
                        <td className="p-3">{size.us}</td>
                        <td className="p-3">{size.uk}</td>
                        <td className="p-3">{size.eu}</td>
                        <td className="p-3">{size.internalDiameter}</td>
                        <td className="p-3">{size.internalCircumference}</td>
                        <td className="p-3">{size.fingerCircumference}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <h4 className="font-light text-foreground">Cách đo cổ tay</h4>
                <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground font-light">
                  <li>Dùng thước dây hoặc sợi dây quấn quanh cổ tay tại vị trí bạn muốn đeo</li>
                  <li>Đánh dấu chỗ giao nhau và đo chiều dài bằng milimét</li>
                  <li>Thêm 10–15 mm cho độ thoải mái</li>
                  <li>So sánh với bảng kích cỡ để chọn size phù hợp</li>
                </ol>
              </div>
            )}
          </TabsContent>

          {/* Necklace tab */}
          <TabsContent value="day-chuyen">
            {subView === "table" ? (
              <div className="overflow-x-auto mt-4">
                <table className="w-full text-sm font-light">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left p-3 font-light">Kiểu</th>
                      <th className="text-left p-3 font-light">Chiều dài</th>
                    </tr>
                  </thead>
                  <tbody>
                    {necklaceSizes.map((size, i) => (
                      <tr key={i} className={i % 2 === 0 ? "" : "bg-muted/10"}>
                        <td className="p-3">{size.label}</td>
                        <td className="p-3">{size.length}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <h4 className="font-light text-foreground">Cách chọn chiều dài dây chuyền</h4>
                <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground font-light">
                  <li>Dùng thước dây đo quanh cổ tại vị trí bạn muốn dây chuyền nằm</li>
                  <li>Thêm 2–4 inch tuỳ theo độ rộng mong muốn</li>
                  <li>Choker (14–16"): ôm sát cổ; Princess (17–19"): nằm dưới xương quai xanh</li>
                  <li>Matinee (20–24"): ngang ngực; Opera (28–36"): dài qua ngực</li>
                </ol>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default SizeChartDialog;
