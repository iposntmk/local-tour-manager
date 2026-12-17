import type { QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useTourImport } from '@/hooks/useTourImport';
import { useTourInfoImport } from '@/hooks/useTourInfoImport';
import type { Tour, TourQuery } from '@/types/tour';

type UseTourImportActionsArgs = {
  queryClient: QueryClient;
  baseTourQuery: TourQuery;
  canImportTours: boolean;
};

export const useTourImportActions = ({
  queryClient,
  baseTourQuery,
  canImportTours,
}: UseTourImportActionsArgs) => {
  const { handleImport: handleImportFromHook } = useTourImport(queryClient, baseTourQuery);
  const { importTourInfos } = useTourInfoImport(queryClient);

  const handleImport = (tours: Partial<Tour>[]) => {
    if (!canImportTours) {
      toast.error('Bạn không có quyền nhập tour.');
      return;
    }
    handleImportFromHook(tours);
  };

  // Import từ ảnh: chỉ tạo tour với tab Thông tin (nhanh), ảnh được đính sau.
  const handleImportAsync = (tours: Partial<Tour>[]) => {
    if (!canImportTours) {
      toast.error('Bạn không có quyền nhập tour.');
      return Promise.reject(new Error('Không có quyền nhập tour'));
    }
    return importTourInfos(tours);
  };

  return { handleImport, handleImportAsync };
};
