import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Image as ImageIcon, ScanLine } from 'lucide-react';
import { toast } from 'sonner';
import { store } from '@/lib/datastore';
import { generateTourImageStoragePath } from '@/lib/tour-image-path';
import { useTourImageOcr } from '@/hooks/useTourImageOcr';
import { EnhancedImportReview } from '@/components/tours/EnhancedImportReview';
import type { Tour } from '@/types/tour';

interface ImportTourFromImageDialogProps {
  /** Tạo tour và trả về danh sách tour đã tạo + danh sách bị bỏ qua. */
  onImportAsync: (tours: Partial<Tour>[]) => Promise<{ imported: Tour[]; skipped: string[] }>;
  trigger?: React.ReactNode;
}

// Ảnh được nén ở client trước khi OCR (xem image-normalize), nên nhận được ảnh chụp lớn.
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;

export const ImportTourFromImageDialog = ({ onImportAsync, trigger }: ImportTourFromImageDialogProps) => {
  const [open, setOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [company, setCompany] = useState('');
  const [nationality, setNationality] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const { file, isAnalyzing, reviewItems, entityCaches, rawOcr, prefetch, analyze, reset } = useTourImageOcr();
  const queryClient = useQueryClient();

  const closeAndReset = () => {
    reset();
    setSelectedFile(null);
    setCompany('');
    setNationality('');
    setOpen(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    if (f && !f.type.startsWith('image/') && f.type !== 'application/pdf') {
      toast.error('Vui lòng chọn ảnh hoặc PDF chương trình tour');
      e.target.value = '';
      return;
    }
    if (f && f.size > MAX_IMAGE_BYTES) {
      toast.error(`${f.name} quá lớn (tối đa 20MB)`);
      e.target.value = '';
      return;
    }
    setSelectedFile(f);
    // Bắt đầu OCR ngay trong lúc người dùng điền năm/công ty/quốc tịch.
    prefetch(f);
  };

  const handleAnalyze = () => {
    if (!selectedFile) {
      toast.error('Vui lòng chọn ảnh chương trình tour');
      return;
    }
    analyze(selectedFile, {
      year: year.trim() || undefined,
      company: company.trim() || undefined,
      nationality: nationality.trim() || undefined,
    });
  };

  // Đính ảnh gốc cho tour vừa tạo; làm mới tab Ảnh chạy nền.
  const attachImage = async (createdTour: Tour, source: File) => {
    try {
      const path = generateTourImageStoragePath(createdTour.id, createdTour.tourCode, source);
      await store.uploadTourImage(createdTour.id, source, path);
      void queryClient.invalidateQueries({ queryKey: ['tourImages', createdTour.id] });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Lỗi không xác định';
      toast.error(`Tour ${createdTour.tourCode} đã lưu nhưng đính ảnh thất bại: ${msg}`, { duration: 8000 });
    }
  };

  const handleConfirm = async (tours: Partial<Tour>[]) => {
    setIsImporting(true);
    try {
      const result = await onImportAsync(tours);
      if (file && result.imported.length === 0) {
        toast.warning('Không có tour nào được tạo nên ảnh chương trình chưa được đính vào tour nào.', { duration: 8000 });
      }
      if (file) await Promise.all(result.imported.map((t) => attachImage(t, file)));
      closeAndReset();
    } catch {
      // Lỗi đã được báo; giữ dialog mở để người dùng sửa.
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : closeAndReset())}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" className="hover-scale">
            <ScanLine className="h-4 w-4 mr-2" />Import từ ảnh
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="w-full sm:w-[95vw] sm:max-w-7xl max-h-[100dvh] sm:max-h-[95vh] overflow-hidden flex flex-col p-3 sm:p-6">
        <DialogHeader className="pb-2 sm:pb-3 shrink-0">
          <DialogTitle className="text-lg">Import tour từ ảnh chương trình (OCR)</DialogTitle>
          <DialogDescription className="text-sm">
            Tải ảnh/PDF chương trình tour, hệ thống OCR và trích xuất <strong>thông tin tour (tab Thông tin)</strong> —
            công ty, HDV, quốc tịch được so khớp với master data để bạn xem lại trước khi lưu.
            Điểm tham quan, bữa ăn và công tác phí nhập trực tiếp trong tour. Ảnh gốc tự động đính vào tab Ảnh sau khi lưu.
          </DialogDescription>
        </DialogHeader>

        {reviewItems.length === 0 ? (
          <div className="overflow-y-auto flex-1 min-h-0 space-y-3 sm:space-y-4">
            <div>
              <Label htmlFor="ocr-image-file" className="flex items-center gap-2 cursor-pointer text-sm">
                <ImageIcon className="h-4 w-4 shrink-0" />Ảnh hoặc PDF chương trình (tối đa 20MB)
              </Label>
              <input
                id="ocr-image-file"
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp,application/pdf"
                onChange={handleFileChange}
                className="mt-1 text-sm w-full"
              />
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div>
                <Label htmlFor="ocr-year" className="text-sm">Năm (cho ngày dạng 15/5)</Label>
                <Input id="ocr-year" inputMode="numeric" value={year}
                  onChange={(e) => setYear(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label htmlFor="ocr-company" className="text-sm">Công ty (nếu OCR không tìm thấy)</Label>
                <Input id="ocr-company" value={company}
                  onChange={(e) => setCompany(e.target.value)} placeholder="Việt Á" className="mt-1" />
              </div>
              <div>
                <Label htmlFor="ocr-nationality" className="text-sm">Quốc tịch (nếu OCR không tìm thấy)</Label>
                <Input id="ocr-nationality" value={nationality}
                  onChange={(e) => setNationality(e.target.value)} className="mt-1" />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:justify-end gap-2">
              <Button variant="outline" onClick={closeAndReset} className="w-full sm:w-auto">Hủy</Button>
              <Button onClick={handleAnalyze} disabled={isAnalyzing || !selectedFile} className="w-full sm:w-auto">
                {isAnalyzing ? 'Đang phân tích...' : 'Phân tích & Xem lại'}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col flex-1 min-h-0">
            <EnhancedImportReview
                items={reviewItems}
                onCancel={reset}
                onConfirm={handleConfirm}
                preloadedEntities={entityCaches ?? undefined}
                imageFile={file}
                rawOcr={rawOcr}
                infoOnly
                isImporting={isImporting}
              />
            </div>
          )}
      </DialogContent>
    </Dialog>
  );
};
