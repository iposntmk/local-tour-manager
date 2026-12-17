import { memo } from 'react';
import { Button } from '@/components/ui/button';
import { Edit2, Trash2, Copy, MoreHorizontal } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cn, formatDate } from '@/lib/utils';
import { formatCurrency } from '@/lib/currency-utils';
import { t } from '@/lib/i18n';
import { NumberInputMobile } from '@/components/ui/number-input-mobile';
import { TourRowLabel } from '@/components/tours/TourRowIcon';
import { LineAttachmentsButton } from '@/components/tours/LineAttachmentsButton';
import { STD_TABLE_FONT, STD_ROW_FLAGGED, STD_ROW_ANIM } from '@/lib/tab-styles';
import {
  getExpenseGuestCount,
  getExpenseLineTotal,
  getWaterExpenseDays,
  isWaterExpense,
} from '@/lib/water-expense-utils';
import {
  canEditAnyTourLineField,
  canEditTourLineField,
  canViewTourLineField,
  type Access,
  type TourLineFieldKey,
} from '@/lib/tour-detail-permissions';

interface ExpensesDesktopTableProps {
  displayExpenses: any[];
  readOnly: boolean;
  lineFieldAccess?: Partial<Record<TourLineFieldKey, Access>>;
  onEdit: (originalIndex: number) => void;
  onDuplicate: (originalIndex: number) => void;
  onDelete: (originalIndex: number) => void;
  onGuestsChange: (originalIndex: number, value: number | undefined) => void;
  onWaterDaysChange: (originalIndex: number, value: number | undefined) => void;
  totalAmount: number;
  tourGuests: number;
  tourDays: number;
}

function ExpensesDesktopTableImpl({
  displayExpenses,
  readOnly,
  lineFieldAccess,
  onEdit,
  onDuplicate,
  onDelete,
  onGuestsChange,
  onWaterDaysChange,
  totalAmount,
  tourGuests,
  tourDays,
}: ExpensesDesktopTableProps) {
  const showName = canViewTourLineField(lineFieldAccess, 'name');
  const showPrice = canViewTourLineField(lineFieldAccess, 'price');
  const showQuantity = canViewTourLineField(lineFieldAccess, 'quantity');
  const showDate = canViewTourLineField(lineFieldAccess, 'date');
  const showFiles = canViewTourLineField(lineFieldAccess, 'evidence');
  const showTotal = showPrice && showQuantity;
  const showWaterDays = showQuantity && displayExpenses.some(isWaterExpense);
  const canEditQuantity = !readOnly && canEditTourLineField(lineFieldAccess, 'quantity');
  const canUseActions = !readOnly && canEditAnyTourLineField(lineFieldAccess);

  return (
    <>
      <Table className={STD_TABLE_FONT}>
        <TableHeader>
          <TableRow>
            <TableHead className="w-8 sm:w-[50px] p-1 sm:p-4">#</TableHead>
            {showName && (
            <TableHead className="min-w-[80px] sm:min-w-[120px] p-1 sm:p-4">
              <span className="sm:hidden">CP</span>
              <span className="hidden sm:inline">Chi phí</span>
            </TableHead>
            )}
            {showPrice && (
            <TableHead className="min-w-[60px] sm:min-w-[80px] p-1 sm:p-4">Giá</TableHead>
            )}
            {showQuantity && (
            <TableHead className="w-16 sm:w-[80px] p-1 sm:p-4">
              <span className="sm:hidden">Khách</span>
              <span className="hidden sm:inline">Tổng khách</span>
            </TableHead>
            )}
            {showWaterDays && (
            <TableHead className="w-16 sm:w-[80px] p-1 sm:p-4">Số ngày</TableHead>
            )}
            {showTotal && (
            <TableHead className="min-w-[60px] sm:min-w-[80px] p-1 sm:p-4">
              <span className="sm:hidden">Tổng</span>
              <span className="hidden sm:inline">Thành tiền</span>
            </TableHead>
            )}
            {showDate && (
            <TableHead className="min-w-[70px] sm:min-w-[90px] p-1 sm:p-4">Ngày</TableHead>
            )}
            {showFiles && (
            <TableHead className="min-w-[70px] sm:min-w-[90px] p-1 sm:p-4">{t('tourEvidence.files')}</TableHead>
            )}
            {canUseActions && (
            <TableHead className="text-right w-8 sm:w-[50px] p-1 sm:p-4">
              <span className="sm:hidden">...</span>
              <span className="hidden sm:inline">Thao tác</span>
            </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {displayExpenses.map((expense: any, rowIndex: number) => {
            const waterExpense = isWaterExpense(expense);
            const expenseGuests = getExpenseGuestCount(expense, tourGuests);
            const waterDays = getWaterExpenseDays(expense, tourGuests, tourDays);
            const totalAmt = getExpenseLineTotal(expense, tourGuests, tourDays);
            const isZeroPrice = (expense.price ?? 0) === 0;
            return (
              <TableRow
                key={`${expense.originalIndex}-${expense.date}-row`}
                className={cn(STD_ROW_ANIM, isZeroPrice && STD_ROW_FLAGGED)}
              >
                <TableCell className="font-medium">{rowIndex + 1}</TableCell>
                {showName && (
                <TableCell className="font-medium">
                  <TourRowLabel kind="expense" label={expense.name} />
                </TableCell>
                )}
                {showPrice && (
                <TableCell className={expense.price === 0 ? 'text-destructive font-semibold' : ''}>
                  {formatCurrency(expense.price)}
                  {expense.price === 0 && <span className="ml-2 text-destructive" title="Giá bằng 0">⚑</span>}
                </TableCell>
                )}
                {showQuantity && (
                <TableCell>
                  <NumberInputMobile
                    value={expenseGuests}
                    onChange={(val) => {
                      if (!canEditQuantity || waterExpense) return;
                      onGuestsChange(expense.originalIndex, val);
                    }}
                    min={0}
                    max={waterExpense || !tourGuests ? undefined : tourGuests}
                    disabled={!canEditQuantity || waterExpense}
                    className="w-16 sm:w-24"
                    size="sm"
                  />
                </TableCell>
                )}
                {showWaterDays && (
                <TableCell>
                  {waterExpense ? (
                    <NumberInputMobile
                      value={waterDays}
                      onChange={(val) => onWaterDaysChange(expense.originalIndex, val)}
                      min={0}
                      step={0.5}
                      disabled={!canEditQuantity}
                      className="w-16 sm:w-24"
                      size="sm"
                    />
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </TableCell>
                )}
                {showTotal && (
                <TableCell className="font-semibold">{formatCurrency(totalAmt)}</TableCell>
                )}
                {showDate && (
                <TableCell>{formatDate(expense.date)}</TableCell>
                )}
                {showFiles && (
                <TableCell>
                  <LineAttachmentsButton attachments={expense.attachments} />
                </TableCell>
                )}
                {canUseActions && (
                <TableCell className="text-right">
                  {canUseActions && (
                    <div className="sm:hidden">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <span className="sr-only">Mở menu</span>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => onEdit(expense.originalIndex)}>
                            <Edit2 className="mr-2 h-4 w-4" />Sửa
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onDuplicate(expense.originalIndex)}>
                            <Copy className="mr-2 h-4 w-4" />Nhân bản
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onDelete(expense.originalIndex)} className="text-destructive">
                            <Trash2 className="mr-2 h-4 w-4" />Xóa
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  )}
                  {canUseActions && (
                    <div className="hidden sm:flex sm:gap-2 sm:justify-end">
                      <Button variant="ghost" size="sm" onClick={() => onEdit(expense.originalIndex)} className="hover-scale" title="Sửa">
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => onDuplicate(expense.originalIndex)} className="hover-scale" title="Nhân bản">
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => onDelete(expense.originalIndex)} className="hover-scale text-destructive hover:text-destructive" title="Xóa">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </TableCell>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <div className="mt-4 p-4 bg-muted/50 rounded-lg flex justify-end">
        <div className="text-lg font-semibold">Total: {formatCurrency(totalAmount)}</div>
      </div>
    </>
  );
}

/** Memo: chỉ vẽ lại khi dữ liệu dòng đổi, không vẽ lại khi gõ form của tab. */
export const ExpensesDesktopTable = memo(ExpensesDesktopTableImpl);
