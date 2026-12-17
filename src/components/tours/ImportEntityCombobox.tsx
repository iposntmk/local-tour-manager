import { useState } from 'react';
import { TourInfoCombobox } from './TourInfoCombobox';
import type { EntityRef } from '@/types/tour';

interface ImportEntityComboboxProps<T extends { id: string; name: string }> {
  label: string;
  /** Tên OCR/JSON đọc được, hiện cạnh nhãn để đối chiếu. */
  rawName?: string;
  entities: T[];
  selected?: EntityRef;
  onSelect: (entity: T) => void;
  onCreateNew?: () => void;
  placeholder: string;
  required?: boolean;
}

/**
 * Combobox chọn master data trong màn Import Review — dùng chung TourInfoCombobox
 * (Popover + Command có tìm kiếm) như form Thông tin tour, thay cho Radix Select cũ.
 */
export function ImportEntityCombobox<T extends { id: string; name: string }>({
  label, rawName, entities, selected, onSelect, onCreateNew, placeholder, required,
}: ImportEntityComboboxProps<T>) {
  const [open, setOpen] = useState(false);
  const selectedId = selected?.id || '';
  // Bản ghi đã chọn có thể không còn trong danh sách active: vẫn hiện tên đã lưu.
  const items = selectedId && !entities.some((e) => e.id === selectedId)
    ? [{ id: selectedId, name: selected?.nameAtBooking || selectedId }, ...entities]
    : entities;

  return (
    <TourInfoCombobox
      label={rawName ? `${label} (${rawName})` : label}
      required={required}
      items={items}
      selectedId={selectedId}
      onSelect={(id) => {
        const entity = entities.find((e) => e.id === id);
        if (entity) onSelect(entity);
      }}
      open={open}
      onOpenChange={setOpen}
      placeholder={placeholder}
      searchPlaceholder="Tìm..."
      emptyText="Không tìm thấy."
      canCreate={!!onCreateNew}
      onOpenNewDialog={onCreateNew}
      createButtonTitle={`Thêm ${label.toLowerCase()}`}
      modal
    />
  );
}
