import type { QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { store } from '@/lib/datastore';
import { invalidateTourAggregateCaches } from '@/lib/query-cache';
import type { Tour, TourInput } from '@/types/tour';

export interface TourInfoImportResult {
  imported: Tour[];
  skipped: string[];
}

const DUPLICATE_CODE = 'already exists';

/** Chỉ lấy các trường của tab Thông tin — bỏ mọi dòng chi tiết / tổng kết. */
const toTourInfoInput = (tour: Partial<Tour>): TourInput => ({
  tourCode: (tour.tourCode ?? '').trim(),
  companyRef: tour.companyRef!,
  landOperatorRef: tour.landOperatorRef?.id ? tour.landOperatorRef : undefined,
  guideRef: tour.guideRef!,
  clientNationalityRef: tour.clientNationalityRef!,
  clientName: tour.clientName ?? '',
  adults: Number(tour.adults) || 0,
  children: Number(tour.children) || 0,
  driverName: tour.driverName ?? '',
  clientPhone: tour.clientPhone ?? '',
  startDate: tour.startDate ?? '',
  endDate: tour.endDate ?? '',
  notes: tour.notes ?? '',
});

/**
 * Import nhanh cho luồng ảnh chương trình: tạo tour song song chỉ với thông tin
 * chung, không tải master data dòng chi tiết. `createTour` tự kiểm tra trùng mã.
 * Làm mới danh sách tour chạy nền, không chặn người dùng.
 */
export function useTourInfoImport(queryClient: QueryClient) {
  const importTourInfos = async (tours: Partial<Tour>[]): Promise<TourInfoImportResult> => {
    const results = await Promise.allSettled(tours.map((t) => store.createTour(toTourInfoInput(t))));
    const imported: Tour[] = [];
    const skipped: string[] = [];
    const errors: string[] = [];

    results.forEach((result, i) => {
      if (result.status === 'fulfilled') {
        imported.push(result.value);
        return;
      }
      const code = tours[i].tourCode || `Tour ${i + 1}`;
      const msg = result.reason instanceof Error ? result.reason.message : String(result.reason);
      if (msg.includes(DUPLICATE_CODE)) skipped.push(code);
      else errors.push(`${code}: ${msg}`);
    });

    if (imported.length > 0) void invalidateTourAggregateCaches(queryClient);
    if (skipped.length > 0) toast.warning(`Bỏ qua tour đã tồn tại: ${skipped.join(', ')}`, { duration: 8000 });
    if (errors.length > 0) {
      toast.error(errors.join('\n'), { duration: 8000 });
      if (imported.length === 0) throw new Error(errors.join('\n'));
    }
    if (imported.length > 0) toast.success(`Đã tạo ${imported.length} tour`);
    return { imported, skipped };
  };

  return { importTourInfos };
}
